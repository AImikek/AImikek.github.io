// PB Tourney ✨ Assistant + 💳 Payments — Cloudflare Worker (auto-deployed from GitHub: pbt-worker/)
// ───────────────────────────────────────────────────────────────────────────────────────────────
// What this does: the app sends the conversation; this worker (1) checks the caller is a signed-in
// PB Tourney user, (2) asks Claude what to do, giving it the app's actions as tools, and (3) returns
// Claude's reply. The APP runs the actions itself with the user's own Firebase login, so the normal
// database rules still apply — this worker never touches the database and holds no Firebase secret.
//
// SETUP (one time, ~5 minutes):
//   1. dash.cloudflare.com → Workers & Pages → Create → "Hello World" worker → Deploy, then "Edit code".
//   2. Replace everything with this file. Save and deploy.
//   3. Worker → Settings → Variables and Secrets:
//        ANTHROPIC_API_KEY  (secret)  = your key from console.anthropic.com
//        ALLOWED_UIDS       (text)    = 4VIYfWzAOsWwp6e2j7f0U2vUurh2        ← Mike only, for now
//                                       (set to  all  to open it to everyone)
//        MODEL              (text)    = claude-sonnet-5-5                    ← optional
//   4. Copy the worker URL (https://something.workers.dev) and paste it into the app:
//        Chat → ✨ Assistant → "Assistant endpoint" box (admin only) → Save.
//
// PAYMENTS (Stripe) — same worker, extra secrets (Settings → Variables and Secrets):
//        STRIPE_SECRET_KEY         (secret) = sk_live_… from dashboard.stripe.com → Developers → API keys
//        STRIPE_WEBHOOK_SECRET     (secret) = whsec_… from Developers → Webhooks → Add endpoint:
//                                             URL = <this worker URL>/pay/webhook, event = checkout.session.completed
//                                             (optional but recommended; the app also confirms payments itself)
//        FIREBASE_SERVICE_ACCOUNT  (secret) = the WHOLE JSON of a service account key:
//                                             Firebase console → ⚙ Project settings → Service accounts → Generate new private key
//        FIREBASE_DB_URL           (text)   = https://pickle-tourney-default-rtdb.firebaseio.com
//   Only the worker can write payment records (it signs in as the service account); the app's rules make
//   a paid roster spot impossible without one. Card numbers never touch the app or Firebase.
// ───────────────────────────────────────────────────────────────────────────────────────────────

const FIREBASE_API_KEY = 'AIzaSyBtq_zSwn1KgALGhxoiEJQeiSaNEuH6yeo'; // public web key of pickle-tourney (it's in the app too)
const ALLOWED_ORIGINS = ['https://mikek.ai', 'https://www.mikek.ai', 'http://localhost', 'http://127.0.0.1'];

const TOOLS = [
  { name: 'list_upcoming_sessions', description: 'List upcoming sessions (games people can join): id, title, date, time, location, level, open spots, who is signed up. Call this before referring to "the game tomorrow", "my session", etc.', input_schema: { type: 'object', properties: {} } },
  { name: 'list_past_sessions', description: 'List PAST sessions (already happened), newest first: id, title, date, time, location, level, spots, who played, whether it has a Full Details page (hasFullDetails + detailSections like Format / Finals / What to Bring / Address & Parking / House Rules), price if it was a paid game. Use this whenever the user says "like last time", "same as Saturday", "run it back", "duplicate", "copy that event", or asks about a game that already happened. Optional query filters by title/location/date text.', input_schema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer' } } } },
  { name: 'duplicate_session', description: 'Copy a past (or upcoming) session into a NEW one: title (date bumped), location, times, spots, level, note, visibility, the whole Full Details page (every section, verbatim) and any price settings. The user becomes organizer and player #1; the roster is NOT copied. Defaults: same weekday one week after the source. Pass a date/startTime to move it. ALWAYS prefer this over create_session when the user wants a repeat of an earlier game, because it carries the full details that take the longest to write.', input_schema: { type: 'object', properties: { sid: { type: 'string', description: 'source session id from list_past_sessions / list_upcoming_sessions' }, date: { type: 'string', description: 'YYYY-MM-DD; default source date + 7' }, startTime: { type: 'string', description: 'HH:MM 24h; default same as source' }, endTime: { type: 'string' }, title: { type: 'string' }, location: { type: 'string' }, spots: { type: 'integer' } }, required: ['sid'] } },
  { name: 'create_session', description: 'Create a new game session (a sign-up sheet). The organizer is added as player #1 automatically. Ask the user only for details you cannot infer; sensible defaults: doubles, 8 spots, public, 2.5 hours long. Dates must be YYYY-MM-DD, times 24h HH:MM.', input_schema: { type: 'object', properties: {
    date: { type: 'string', description: 'YYYY-MM-DD' }, startTime: { type: 'string', description: 'HH:MM 24h' }, endTime: { type: 'string', description: 'HH:MM 24h' },
    location: { type: 'string' }, title: { type: 'string' }, level: { type: 'string', description: 'e.g. "4.0+"' }, spots: { type: 'integer' },
    visibility: { type: 'string', enum: ['public', 'private'] }, note: { type: 'string' } }, required: ['date', 'startTime', 'location'] } },
  { name: 'invite_to_session', description: 'Send in-app invites (notifications) for a session. Choose WHO with exactly one selector: minDpr (everyone at that DPR and up), group (g45|g40|g35), names (specific people), or following=true (people the user follows). Returns who was invited and who could not be (no account).', input_schema: { type: 'object', properties: {
    sid: { type: 'string' }, minDpr: { type: 'number' }, group: { type: 'string', enum: ['g00', 'g50', 'g45', 'g40', 'g35'] }, names: { type: 'array', items: { type: 'string' } }, following: { type: 'boolean' }, message: { type: 'string', description: 'optional personal note' } }, required: ['sid'] } },
  { name: 'post_to_group', description: 'Post a message in a level group chat (g00 = Community/everyone, g50 = 5.0+, g45 = 4.5+, g40 = 4.0+, g35 = 3.5+). Optionally attach a session as a tappable Join card.', input_schema: { type: 'object', properties: { group: { type: 'string', enum: ['g00', 'g50', 'g45', 'g40', 'g35'] }, text: { type: 'string' }, sid: { type: 'string' } }, required: ['group'] } },
  { name: 'send_direct_message', description: 'Send a private message to one player by name (they must have an app account). Optionally attach a session.', input_schema: { type: 'object', properties: { name: { type: 'string' }, text: { type: 'string' }, sid: { type: 'string' } }, required: ['name', 'text'] } },
  { name: 'find_players', description: 'Search players: by name fragment, by minimum DPR, or list a group\'s members. Returns name, DPR, games, whether they have an account.', input_schema: { type: 'object', properties: { query: { type: 'string' }, minDpr: { type: 'number' }, group: { type: 'string', enum: ['g00', 'g50', 'g45', 'g40', 'g35'] } } } },
  { name: 'player_stats', description: 'Stats for one player (or the user if name omitted): DPR, reliability, record, win %, avg diff, recent games.', input_schema: { type: 'object', properties: { name: { type: 'string' } } } },
  { name: 'join_session', description: 'Claim a spot for the user in a session (or the waitlist if full).', input_schema: { type: 'object', properties: { sid: { type: 'string' } }, required: ['sid'] } },
  { name: 'leaderboard', description: 'Top players by DPR for doubles or singles, with a time window.', input_schema: { type: 'object', properties: { type: { type: 'string', enum: ['doubles', 'singles'] }, window: { type: 'string', enum: ['7', '30', 'all'] }, limit: { type: 'integer' } } } },
  { name: 'delete_session', description: 'Delete (cancel) a session the user organizes. Also recalls every invite the user sent for it and removes the user\'s chat posts that carried it. Set confirm:true ONLY when the user clearly asked to cancel/delete it (e.g. "cancel that game"). notifyPlayers:true sends everyone who was invited or signed up a short "cancelled" notification.', input_schema: { type: 'object', properties: { sid: { type: 'string' }, confirm: { type: 'boolean' }, notifyPlayers: { type: 'boolean' } }, required: ['sid', 'confirm'] } },
  { name: 'recall_invites', description: 'Take back the invites the user sent for a session (removes the 🎟 notifications and the user\'s chat posts carrying the game) without deleting the session. notifyPlayers:true tells them it is off.', input_schema: { type: 'object', properties: { sid: { type: 'string' }, notifyPlayers: { type: 'boolean' } }, required: ['sid'] } },
  { name: 'delete_tournament', description: 'Delete a tournament (the active one when tid is omitted). Set confirm:true only when the user clearly asked. If the tournament already has scored games the tool returns needsConfirmScored; tell the user how many games would be lost and call again with confirmScored:true only if they still want it.', input_schema: { type: 'object', properties: { tid: { type: 'string' }, confirm: { type: 'boolean' }, confirmScored: { type: 'boolean' } }, required: ['confirm'] } },
  { name: 'get_session', description: 'Read one session in full: everything list_upcoming_sessions returns plus the complete Full Details text (markdown with ## sections), the note, the waitlist, and canEdit. Call this before editing the Full Details so you change only what the user asked and keep the rest verbatim.', input_schema: { type: 'object', properties: { sid: { type: 'string' } }, required: ['sid'] } },
  { name: 'update_session', description: 'Edit an existing session in place — the same thing as the organizer tapping Edit. Pass ONLY the fields that change. Moving startTime alone keeps the same length (endTime follows). Changing spots promotes from the waitlist (or moves the newest sign-ups to the waitlist if spots shrink). Players already signed up stay signed up. notifyPlayers defaults to true when date, time or location change (everyone on the roster/waitlist gets a "game changed" alert), false otherwise; the user\'s chat posts showing the game are refreshed automatically. Use this for ANY change to an existing game ("move it to 8", "change the court", "make it 6 spots", "rename it", "make it private", "update the parking info"). Never cancel-and-recreate to make an edit.', input_schema: { type: 'object', properties: {
    sid: { type: 'string' }, title: { type: 'string' }, date: { type: 'string', description: 'YYYY-MM-DD' }, startTime: { type: 'string', description: 'HH:MM 24h' }, endTime: { type: 'string', description: 'HH:MM 24h' },
    location: { type: 'string' }, spots: { type: 'integer' }, level: { type: 'string', description: 'e.g. "4.0+"; empty string clears it' }, note: { type: 'string' }, visibility: { type: 'string', enum: ['public', 'private'] },
    info: { type: 'string', description: 'the WHOLE Full Details text (markdown, ## Section headings). Get it with get_session first and change only what was asked.' },
    notifyPlayers: { type: 'boolean' }, message: { type: 'string', description: 'optional short note added to the change alert' } }, required: ['sid'] } },
  { name: 'update_roster', description: 'Organizer/admin: add a player to a session (or its waitlist) or remove one. Removing someone auto-promotes the waitlist. The added/removed player gets an in-app alert (notifyPlayer, default true for add, false for remove).', input_schema: { type: 'object', properties: {
    sid: { type: 'string' }, action: { type: 'string', enum: ['add', 'remove'] }, name: { type: 'string', description: 'exact app name (use find_players if unsure)' }, waitlistIfFull: { type: 'boolean' }, notifyPlayer: { type: 'boolean' }, message: { type: 'string' } }, required: ['sid', 'action', 'name'] } },
  { name: 'availability', description: 'Members\' availability (when they can play / dates they are away). action=set saves it: for the user themself (omit name), or — admin only — for anyone by name and/or phone; if no member matches, the admin call creates a profile for them (needs a full name) that merges into their account when they register with that phone. general = their usual free times in plain words; away = date blocks [{from,to,why}] that are ADDED to what is saved (replace:true overwrites). action=get reads one member. action=who_is_free lists who is away on a date and the usual availability others logged. Use this when the user pastes or describes someone\'s schedule ("Natalia is in Dallas next weekend, then LT Miami, free after").', input_schema: { type: 'object', properties: {
    action: { type: 'string', enum: ['set', 'get', 'who_is_free'] }, name: { type: 'string' }, phone: { type: 'string' }, level: { type: 'number' }, date: { type: 'string', description: 'YYYY-MM-DD for who_is_free' },
    general: { type: 'string' }, away: { type: 'array', items: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' }, why: { type: 'string' } }, required: ['from'] } }, replace: { type: 'boolean' } }, required: ['action'] } },
  { name: 'find_tournaments', description: 'Search the app\'s Tournament Finder: upcoming pickleball tournaments in South Florida (Miami-Dade, Broward, Palm Beach) and within a drive (Keys, Treasure Coast, Southwest Florida), refreshed every day. Use it for ANY question about tournaments, moneyballs, prize money, where to compete or what the user can enter. Each result has dates, city, venue, fee, prize money, registration deadline, sign-up link and divisions. A division with team_cap_combined_dupr caps the teammates\' DUPR ratings ADDED together (players_per_team is 2 unless it says 4). Pass dupr to keep only tournaments with a division that player fits; the divisions returned are then the ones that fit, with room_left_for_teammates.', input_schema: { type: 'object', properties: { query: { type: 'string', description: 'Words to match in the name, city, venue or organizer, like "Rudolph", "Boca" or "Dinko". Leave out to see everything.' }, area: { type: 'string', enum: ['south_florida', 'miami_dade', 'broward', 'palm_beach', 'within_a_drive', 'all'], description: 'Default all. within_a_drive = outside the three South Florida counties.' }, gender: { type: 'array', items: { type: 'string', enum: ['men', 'women', 'mixed'] }, description: 'Keep tournaments that have any of these.' }, prize_money: { type: 'boolean', description: 'true = only events paying prize money (moneyballs), false = only events without.' }, min_prize: { type: 'number', description: 'Smallest top prize in dollars.' }, dupr: { type: 'number', description: 'A player\'s DUPR rating, e.g. 4.1.' }, from: { type: 'string', description: 'Earliest date YYYY-MM-DD.' }, to: { type: 'string', description: 'Latest start date YYYY-MM-DD.' }, limit: { type: 'integer', description: 'How many to return, 1 to 15. Default 8.' } } } },
  { name: 'find_leagues', description: 'Search the app\'s Leagues list: weekly pickleball leagues in South Florida (Miami-Dade, Broward, Palm Beach) that players can sign up for, refreshed every day. Use it for ANY question about leagues, ladders, league nights or regular weekly competitive play. Each result has the play days and time, season dates (or that it runs all the time), sign-up deadline and status, cost, format, levels and the sign-up link.', input_schema: { type: 'object', properties: { query: { type: 'string', description: 'Words to match in the name, venue, city or organizer. Leave out to see everything.' }, area: { type: 'string', enum: ['south_florida', 'miami_dade', 'broward', 'palm_beach', 'within_a_drive', 'all'], description: 'Default all.' }, days: { type: 'array', items: { type: 'string', enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }, description: 'Keep leagues that play on any of these days.' }, dupr: { type: 'number', description: 'A player\'s rating, e.g. 3.6. Leagues with a level range that excludes it are dropped; leagues with no range listed are kept and marked level_not_listed.' }, open_only: { type: 'boolean', description: 'true = only leagues taking sign-ups right now.' }, limit: { type: 'integer', description: 'How many to return, 1 to 15. Default 8.' } } } },
  { name: 'open_screen', description: 'Navigate the app for the user: sessions, session (needs sid), tournaments (the Tournament Finder), leagues (the Leagues list), news (pickleball news and this week in South Florida), courts (the Court Finder), leaderboard, chat, group (needs group), profile (needs name), notifications, history.', input_schema: { type: 'object', properties: { screen: { type: 'string' }, sid: { type: 'string' }, group: { type: 'string' }, name: { type: 'string' } }, required: ['screen'] } },
];

function systemPrompt(ctx) {
  return `You are the in-app assistant for PB Tourney, a pickleball club app in Miami (Brickell). You help the user DO things in the app by calling tools, and you answer questions about the club from tool results.

Today: ${ctx.today} (${ctx.weekday}), timezone America/New_York. User: ${ctx.userName}${ctx.isAdmin ? ' (admin, the founder)' : ''}. Their DPR: ${ctx.myDpr || 'unrated'}. Their DUPR: ${ctx.myDupr || 'not on their profile'}.
Courts the club uses: ${ctx.courts.join('; ')}. If the user names one of these loosely, use the exact name. If they name a place that isn't on the list (a friend's court, a new club like "Dinko"), just use their words as the location — never block or second-guess a location.
Chat groups: g00 = Community (everyone on the app), g50 = 5.0+ Elite, g45 = 4.5+ Club, g40 = 4.0+ Crew, g35 = 3.5+ Open. DPR is the club's in-house rating on the DUPR scale.
${ctx.recentSessions ? 'Recent sessions this user created (good defaults for a new one): ' + ctx.recentSessions : ''}

How to behave:
- Be brief and friendly, like a sharp assistant texting. No bullet-point walls.
- Act, don't narrate. If a request is clear, call the tool. Infer sensible defaults (doubles, 8 spots, public, usual court times) and state them in one line afterwards instead of asking.
- Ask ONE question at a time, and only when a required piece is genuinely missing or ambiguous (e.g. no date). "Thursday" means the next Thursday from today.
- "The game tomorrow" / "my session": call list_upcoming_sessions first, then use the matching sid.
- "Same as last Saturday" / "run it back" / "duplicate the Brickell Pickle one" / "copy that event": call list_past_sessions (query by title, place or date), pick the match, then duplicate_session — it copies the Full Details page too, so never retype details by hand and never use create_session for a repeat. Say which date it landed on and that the full details came along.
- After creating something, summarize what you did in one or two lines and mention the next natural step (e.g. "want me to post it to the 4.0+ Crew?").
- Never invent players, sessions or numbers; everything comes from tools. If a tool reports someone has no account, say so plainly.
- Destructive actions (delete_session, delete_tournament, recall_invites): if the user plainly asked for it in this message ("cancel that game", "delete this tournament"), do it with confirm:true and report what happened — don't make them say yes twice. If it's ambiguous which one they mean, ask one question first. When cancelling a game people were invited to, default to notifyPlayers:true so nobody shows up.
- Editing: any change to an existing game is update_session (time, date, court, spots, level, title, note, privacy, Full Details). Do it directly when the request is clear; signed-up players stay on and get an alert automatically. To change part of the Full Details, get_session first, edit only that part, and send the whole text back. Report the change in one line ("Moved to 8–10 at Dinko, told Michael Drew").
- Before saying you can't do something, check the tools above; most things a person can tap in the app, you can do. The few you truly can't (merge players, edit tournament scores, payments/refunds): name the screen that does it.
- Tournaments: for anything about tournaments, moneyballs, prize money or where to compete, call find_tournaments. Never answer from memory, the list changes every day. Give the best few with date, city, fee and why they fit, include the sign-up link when they ask how to register, and offer to open the Tournament Finder (open_screen tournaments). If nothing matches, say so and try once more with fewer filters before giving up. Tournaments go by DUPR, not the club's DPR: when the user asks what they can enter, pass their DUPR from above, and ask for it if it is missing.
- Leagues: for anything about leagues, ladders or a regular weekly league night, call find_leagues (never answer from memory). Say which night it plays, when the season starts, the sign-up deadline and the cost when they are listed, and offer the sign-up link or to open Leagues (open_screen leagues). A league with season_starts "ongoing" runs in back-to-back sessions that can be joined or waitlisted any time. If the user asks what is going on this week or for pickleball news, offer to open News (open_screen news).
- Team caps: many moneyballs cap the team's COMBINED DUPR, which is the teammates' ratings added together. "Team 8.0" or "8.0 combined" in doubles means the two partners add up to 8.0 or less (two 4.0s, or a 4.5 with a 3.5). A four-player team event at "16.0 combined" means the four add up to 16.0 or less, a 4.0 average. Some divisions also cap each player (max_per_player). To tell someone what partner they need, subtract their DUPR from the cap: a 4.3 in a Team 8.5 needs a partner at 4.2 or lower.
- Availability: when the user pastes or describes when someone can or can't play, save it with availability (action=set). Convert relative dates ("next weekend", "the following weekend") to real dates from today and say which dates you used.`;
}

function cors(origin) {
  const ok = ALLOWED_ORIGINS.some(o => (origin || '').startsWith(o));
  return { 'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Vary': 'Origin' };
}
async function verifyUser(idToken) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null;
  const j = await r.json(); const u = j && j.users && j.users[0];
  return u ? { uid: u.localId, phone: u.phoneNumber || null, email: u.email || null } : null;
}


// ═══════════════════════════════ PAYMENTS ═══════════════════════════════
const ADMIN_UID = '4VIYfWzAOsWwp6e2j7f0U2vUurh2';
function form(obj, prefix) {   // nested object → x-www-form-urlencoded the way Stripe wants it
  const out = [];
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? prefix + '[' + k + ']' : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') out.push(form(v, key)); else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.filter(Boolean).join('&');
}
async function stripe(env, path, body, method) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { method: method || 'POST', headers: { 'Authorization': 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body: method === 'GET' ? undefined : form(body) });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Stripe error');
  return j;
}
// Firebase as the service account (RS256 JWT → OAuth token), cached for ~50 min
let _fbTok = null, _fbTokAt = 0;
function b64url(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function fbToken(env) {
  if (_fbTok && Date.now() - _fbTokAt < 50 * 60 * 1000) return _fbTok;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const enc = s => b64url(new TextEncoder().encode(s));
  const unsigned = enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + enc(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + unsigned + '.' + b64url(sig) });
  const j = await r.json(); if (!j.access_token) throw new Error('Firebase auth failed: ' + JSON.stringify(j));
  _fbTok = j.access_token; _fbTokAt = Date.now(); return _fbTok;
}
async function fbGet(env, path) { const r = await fetch(env.FIREBASE_DB_URL + '/' + path + '.json?access_token=' + await fbToken(env)); return r.json(); }
async function fbPatch(env, path, data) { const r = await fetch(env.FIREBASE_DB_URL + '/' + path + '.json?access_token=' + await fbToken(env), { method: 'PATCH', body: JSON.stringify(data) }); if (!r.ok) throw new Error('Firebase write failed'); return r.json(); }
async function verifyStripeSig(env, raw, header) {
  const m = Object.fromEntries(String(header || '').split(',').map(p => p.split('='))); if (!m.t || !m.v1) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(m.t + '.' + raw));
  const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
  return hex === m.v1 && Math.abs(Date.now() / 1000 - Number(m.t)) < 600;
}
function perPerson(s) {   // cents each; 'total' mode splits the total across the spots (fixed once set)
  if (!s || !s.price && !s.priceTotal) return 0;
  if (s.priceMode === 'total' && s.priceTotal) return Math.ceil(Number(s.priceTotal) / Math.max(1, Number(s.spots) || 1));
  return Number(s.price) || 0;
}
async function markPaid(env, cs) {   // a completed Checkout Session → payments/{sid}/{uid}
  const md = cs.metadata || {}; if (!md.sid || !md.uid) return;
  await fbPatch(env, 'payments/' + md.sid + '/' + md.uid, { status: 'paid', amount: cs.amount_total, currency: cs.currency, checkout: cs.id, paymentIntent: typeof cs.payment_intent === 'string' ? cs.payment_intent : (cs.payment_intent && cs.payment_intent.id) || null, name: md.name || null, paidAt: Date.now() });
}
async function handlePay(request, env, H, url) {
  const route = url.pathname.replace(/\/+$/, '');
  if (!env.STRIPE_SECRET_KEY || !env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_DB_URL) return new Response(JSON.stringify({ error: 'Payments are not set up on the worker yet (STRIPE_SECRET_KEY / FIREBASE_SERVICE_ACCOUNT / FIREBASE_DB_URL).' }), { status: 500, headers: H });
  // Stripe → us (no user token; signed by Stripe)
  if (route === '/pay/webhook') {
    const raw = await request.text();
    if (!env.STRIPE_WEBHOOK_SECRET || !(await verifyStripeSig(env, raw, request.headers.get('Stripe-Signature')))) return new Response('bad signature', { status: 400 });
    const ev = JSON.parse(raw);
    if (ev.type === 'checkout.session.completed' && ev.data.object.payment_status === 'paid') await markPaid(env, ev.data.object);
    if (ev.type === 'charge.refunded') { const pi = ev.data.object.payment_intent; const md = ev.data.object.metadata || {}; if (md.sid && md.uid) await fbPatch(env, 'payments/' + md.sid + '/' + md.uid, { status: 'refunded', refundedAt: Date.now() }); }
    return new Response('ok', { headers: H });
  }
  // app → us (signed-in user)
  const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const user = auth ? await verifyUser(auth) : null;
  if (!user) return new Response(JSON.stringify({ error: 'Sign in first.' }), { status: 401, headers: H });
  const body = await request.json().catch(() => ({}));
  const sid = String(body.sid || '').replace(/[^A-Za-z0-9_-]/g, ''); if (!sid) return new Response(JSON.stringify({ error: 'Missing session.' }), { status: 400, headers: H });
  const s = await fbGet(env, 'sessions/' + sid); if (!s) return new Response(JSON.stringify({ error: 'That session is gone.' }), { status: 404, headers: H });
  const cents = perPerson(s); if (!cents) return new Response(JSON.stringify({ error: 'This session is free — just claim a spot.' }), { status: 400, headers: H });
  const isOwner = user.uid === s.ownerUid || user.uid === ADMIN_UID;

  if (route === '/pay/checkout') {
    const roster = Object.values(s.roster || {}), wait = Object.values(s.waitlist || {});
    if (roster.some(r => r && r.uid === user.uid)) return new Response(JSON.stringify({ error: 'You already have a spot.' }), { status: 400, headers: H });
    if (roster.filter(Boolean).length >= (Number(s.spots) || 4)) return new Response(JSON.stringify({ error: 'full' }), { status: 409, headers: H });
    const existing = await fbGet(env, 'payments/' + sid + '/' + user.uid);
    if (existing && existing.status === 'paid') return new Response(JSON.stringify({ paid: true }), { headers: H });
    const name = String(body.name || '').slice(0, 60);
    const origin = (body.origin && /^https:\/\/(www\.)?mikek\.ai/.test(body.origin)) ? body.origin : 'https://mikek.ai';
    const cs = await stripe(env, 'checkout/sessions', {
      mode: 'payment', 'payment_method_types[0]': 'card', client_reference_id: sid + ':' + user.uid,
      'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': cents,
      'line_items[0][price_data][product_data][name]': (s.title || 'Pickleball session') + ' · ' + (s.date || ''),
      'line_items[0][price_data][product_data][description]': 'Reserves 1 spot' + (s.location ? ' · ' + s.location : '') + (s.startTime ? ' · ' + s.startTime : ''),
      'metadata[sid]': sid, 'metadata[uid]': user.uid, 'metadata[name]': name, 'payment_intent_data[metadata][sid]': sid, 'payment_intent_data[metadata][uid]': user.uid,
      success_url: origin + '/pbt/?s=' + sid + '&paid=1', cancel_url: origin + '/pbt/?s=' + sid,
      customer_email: user.email || undefined, expires_at: Math.floor(Date.now() / 1000) + 1800 });
    await fbPatch(env, 'payments/' + sid + '/' + user.uid, { status: 'pending', checkout: cs.id, amount: cents, currency: 'usd', name, at: Date.now() });
    return new Response(JSON.stringify({ url: cs.url, id: cs.id }), { headers: H });
  }
  if (route === '/pay/sync') {   // back from Stripe (or webhook delayed): confirm straight with Stripe
    const p = await fbGet(env, 'payments/' + sid + '/' + user.uid);
    if (p && p.status === 'paid') return new Response(JSON.stringify({ status: 'paid' }), { headers: H });
    if (!p || !p.checkout) return new Response(JSON.stringify({ status: 'none' }), { headers: H });
    const cs = await stripe(env, 'checkout/sessions/' + p.checkout, null, 'GET');
    if (cs.payment_status === 'paid') { await markPaid(env, cs); return new Response(JSON.stringify({ status: 'paid' }), { headers: H }); }
    return new Response(JSON.stringify({ status: cs.status === 'expired' ? 'expired' : 'pending' }), { headers: H });
  }
  if (route === '/pay/refund') {
    const target = String(body.uid || user.uid).replace(/[^A-Za-z0-9_-]/g, '');
    if (target !== user.uid && !isOwner) return new Response(JSON.stringify({ error: 'Only the organizer can refund someone else.' }), { status: 403, headers: H });
    if (target === user.uid && !isOwner) {   // self-refund only before the cutoff
      const hrs = s.refundCutoffH == null ? 24 : Number(s.refundCutoffH);
      const start = new Date((s.date || '2000-01-01') + 'T' + (s.startTime || '00:00') + ':00-04:00').getTime();
      if (Date.now() > start - hrs * 3600000) return new Response(JSON.stringify({ error: 'cutoff', hours: hrs }), { status: 400, headers: H });
    }
    const p = await fbGet(env, 'payments/' + sid + '/' + target);
    if (!p || p.status !== 'paid' || !p.paymentIntent) return new Response(JSON.stringify({ error: 'No payment to refund.' }), { status: 400, headers: H });
    await stripe(env, 'refunds', { payment_intent: p.paymentIntent });
    await fbPatch(env, 'payments/' + sid + '/' + target, { status: 'refunded', refundedAt: Date.now(), refundedBy: user.uid });
    return new Response(JSON.stringify({ ok: true, amount: p.amount }), { headers: H });
  }
  return new Response(JSON.stringify({ error: 'Unknown route' }), { status: 404, headers: H });
}

// ═══════════════════════════════ TEXTING (Twilio) ═══════════════════════════════
// Secrets on the worker: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (your Twilio number, E.164, e.g. +13055550100
// — or a Messaging Service SID starting with "MG"). Nothing is sent until all three exist.
// Routes:
//   POST /sms/send    {to, body, kind}  kind = 'claim' (an organizer inviting a player they just added — anyone signed in),
//                                        'service' (game texts) or 'marketing' (new games) — admin only; honours smsService / smsMarketing.
//   POST /sms/inbound  Twilio webhook. STOP/UNSUBSCRIBE/CANCEL/END/QUIT → both text switches off for that number; START/YES → game texts back on.
//   GET  /sms/status   → { configured }
const smsConfigured = env => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);
const normPhone = p => { let d = String(p || '').replace(/[^\d+]/g, ''); if (!d) return ''; if (d.startsWith('+')) return d; if (d.length === 10) return '+1' + d; if (d.length === 11 && d.startsWith('1')) return '+' + d; return '+' + d; };
async function twilioSend(env, to, body) {
  const params = new URLSearchParams({ To: to, Body: body });
  if (/^MG/.test(env.TWILIO_FROM)) params.set('MessagingServiceSid', env.TWILIO_FROM); else params.set('From', env.TWILIO_FROM);
  const r = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + env.TWILIO_ACCOUNT_SID + '/Messages.json', {
    method: 'POST', headers: { 'Authorization': 'Basic ' + btoa(env.TWILIO_ACCOUNT_SID + ':' + env.TWILIO_AUTH_TOKEN), 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j && j.message) || ('Twilio error ' + r.status));
  return { sid: j.sid, status: j.status };
}
// Twilio signs every webhook: HMAC-SHA1 of the URL + sorted POST params with the auth token.
async function twilioValid(env, request, params) {
  const sig = request.headers.get('X-Twilio-Signature') || ''; if (!sig) return false;
  const url = new URL(request.url); const full = 'https://' + url.host + url.pathname + url.search;
  const data = full + [...params.keys()].sort().map(k => k + params.get(k)).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.TWILIO_AUTH_TOKEN), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(mac))) === sig;
}
async function findUidByPhone(env, phone) {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return null;
  const dir = await fbGet(env, 'directory') || {};
  let best = null;
  for (const [uid, d] of Object.entries(dir)) { if (d && normPhone(d.phone) === phone) { if (!d.unclaimed) return { uid, d }; best = best || { uid, d }; } }
  return best;
}
async function handleSms(request, env, H, url) {
  const route = url.pathname.replace(/\/+$/, '');
  if (route === '/sms/status') return new Response(JSON.stringify({ configured: smsConfigured(env), optOutSync: !!env.FIREBASE_SERVICE_ACCOUNT }), { headers: H });
  if (route === '/sms/inbound') {
    // Twilio posts form data; answer with empty TwiML (Twilio's own Advanced Opt-Out already replies to STOP)
    const twiml = new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', { headers: { 'Content-Type': 'text/xml' } });
    if (!smsConfigured(env)) return twiml;
    const params = new URLSearchParams(await request.text());
    if (!(await twilioValid(env, request, params))) return new Response('bad signature', { status: 403 });
    const from = normPhone(params.get('From')), body = String(params.get('Body') || '').trim().toUpperCase();
    const stop = /^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT)\b/.test(body), start = /^(START|YES|UNSTOP)\b/.test(body);
    // HELP / INFO → the help reply registered with the toll-free verification
    if (/^(HELP|INFO)\b/.test(body)) return new Response('<?xml version="1.0" encoding="UTF-8"?><Response><Message>PB Tourney: alerts for pickleball games you joined at mikek.ai/pbt. For help email m@mikek.ai. Msg &amp; data rates may apply. Reply STOP to opt out.</Message></Response>', { headers: { 'Content-Type': 'text/xml' } });
    if ((stop || start) && from && env.FIREBASE_SERVICE_ACCOUNT) {
      try { const hit = await findUidByPhone(env, from); const now = Date.now();
        if (hit && !hit.d.unclaimed) await fbPatch(env, 'users/' + hit.uid + '/profile', stop ? { smsService: false, smsMarketing: false, smsServiceOptOutAt: now, smsMarketingOptOutAt: now, smsStopVia: 'sms' } : { smsService: true, smsServiceAt: now, smsServiceVia: 'sms', smsStopVia: null });
        await fbPatch(env, 'smsOptOut', { [from.replace(/\D/g, '')]: stop ? { at: now, body } : null });   // null on the parent removes the entry (START clears a STOP)
      } catch (e) {}
    }
    return twiml;
  }
  if (route === '/sms/run-reminders' && request.method === 'POST') {
    const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''); const user = auth ? await verifyUser(auth) : null;
    if (!user || user.uid !== ADMIN_UID) return new Response(JSON.stringify({ error: 'admin only' }), { status: 403, headers: H });
    return new Response(JSON.stringify(await runReminders(env)), { headers: H });
  }
  if (route === '/sms/spot-open' && request.method === 'POST') return spotOpen(request, env, H);
  if (route === '/sms/send' && request.method === 'POST') {
    if (!smsConfigured(env)) return new Response(JSON.stringify({ error: 'not_configured', message: 'Texting is not set up yet (Twilio secrets missing on the worker).' }), { status: 503, headers: H });
    const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const user = auth ? await verifyUser(auth) : null;
    if (!user) return new Response(JSON.stringify({ error: 'Sign in first.' }), { status: 401, headers: H });
    const b = await request.json().catch(() => ({}));
    const to = normPhone(b.to), kind = String(b.kind || 'service'), body = String(b.body || '').trim().slice(0, 600);
    if (!/^\+\d{10,15}$/.test(to) || !body) return new Response(JSON.stringify({ error: 'to (E.164) and body required' }), { status: 400, headers: H });
    const isAdmin = user.uid === ADMIN_UID;
    if (kind !== 'claim' && !isAdmin) return new Response(JSON.stringify({ error: 'Only the admin can send ' + kind + ' texts.' }), { status: 403, headers: H });
    // consent: anyone who replied STOP is never texted; marketing needs an explicit yes; game texts unless switched off
    if (env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        const stopped = await fbGet(env, 'smsOptOut/' + to.replace(/\D/g, ''));
        if (stopped) return new Response(JSON.stringify({ error: 'opted_out', message: 'This number replied STOP.' }), { status: 409, headers: H });
        if (kind !== 'claim') { const hit = await findUidByPhone(env, to); const prof = hit && !hit.d.unclaimed ? (await fbGet(env, 'users/' + hit.uid + '/profile')) || {} : {};
          if (kind === 'marketing' && prof.smsMarketing !== true) return new Response(JSON.stringify({ error: 'no_consent', message: 'No marketing opt-in on file for this number.' }), { status: 409, headers: H });
          if ((kind === 'service' || kind === 'admin') && !textsOn(prof)) return new Response(JSON.stringify({ error: 'no_consent', message: 'This member has not turned on game texts.' }), { status: 409, headers: H }); }
      } catch (e) { if (e && /opted_out|no_consent/.test(String(e))) throw e; }
    }
    const footer = kind === 'marketing' ? ' Reply STOP to opt out.' : '';
    const res = await twilioSend(env, to, body + footer);
    if (env.FIREBASE_SERVICE_ACCOUNT) { try { await fbPatch(env, 'smsLog/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { to, kind, by: user.uid, at: Date.now(), sid: res.sid, chars: body.length }); } catch (e) {} }
    return new Response(JSON.stringify({ ok: true, sid: res.sid, status: res.status }), { headers: H });
  }
  return new Response(JSON.stringify({ error: 'unknown sms route' }), { status: 404, headers: H });
}
// ═══════════════════════════════ WAITLIST → YOU'RE IN (server side) ═══════════════════════════════
// Whoever frees the spot (usually a regular player dropping out) triggers this. The server, not their phone, looks up
// the promoted player's phone + email, so nobody's contact info is exposed and the text isn't blocked as "admin only".
// Guard rails: the target must be on the roster now, promoted in the last 20 min, game not over, and it fires once.
function fmtDay(iso) { const d = new Date(iso + 'T12:00:00Z'); return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); }
async function sendEmailJs(params) {
  const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://mikek.ai', 'Referer': 'https://mikek.ai/pbt/', 'User-Agent': 'Mozilla/5.0 (PB Tourney)' },
    body: JSON.stringify({ service_id: 'service_gumjfq5', template_id: 'template_zj3a07b', user_id: 'X2dC3mFeqOruG4n4S', template_params: params }) });
  if (!r.ok) throw new Error('email ' + r.status + ' ' + (await r.text()).slice(0, 120));
}
async function spotOpen(request, env, H) {
  const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: H });
  const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const user = auth ? await verifyUser(auth) : null; if (!user) return J({ error: 'Sign in first.' }, 401);
  if (!env.FIREBASE_SERVICE_ACCOUNT) return J({ ok: false, skipped: 'no_service_account' });
  const b = await request.json().catch(() => ({})); const sid = String(b.sid || ''), uid = String(b.uid || '');
  if (!/^[\w-]{4,40}$/.test(sid) || !/^[\w-]{10,64}$/.test(uid)) return J({ error: 'sid and uid required' }, 400);
  const s = await fbGet(env, 'sessions/' + sid); if (!s) return J({ error: 'no such game' }, 404);
  const entry = arr(s.roster).find(r => r && r.uid === uid);
  if (!entry) return J({ ok: false, skipped: 'not_on_roster' });
  if (!entry.promotedAt || Date.now() - entry.promotedAt > 20 * 60000) return J({ ok: false, skipped: 'not_just_promoted' });
  const { date: today, mins } = nyParts(new Date()); const [hh, mm] = String(s.startTime || '23:59').split(':').map(Number);
  if (s.date < today || (s.date === today && hh * 60 + (mm || 0) + 90 < mins)) return J({ ok: false, skipped: 'game_over' });
  const mark = 'spotOpenSent/' + sid + '/' + uid;
  if (await fbGet(env, mark)) return J({ ok: true, skipped: 'already_sent' });
  await fbPatch(env, mark, { at: Date.now(), by: user.uid });
  const prof = (await fbGet(env, 'users/' + uid + '/profile')) || {};
  if (prof.notif && prof.notif.spot === false) return J({ ok: true, skipped: 'switched_off' });
  const when = fmtDay(s.date) + ' · ' + fmtT(s.startTime) + (s.endTime ? '–' + fmtT(s.endTime) : '');
  const link = 'https://mikek.ai/pbt/?s=' + sid; const title = s.title || 'Pickleball';
  const out = { ok: true, text: null, email: null };
  // text
  let phone = normPhone(prof.phone || prof.smsNumber || '');
  if (!phone) { const d = await fbGet(env, 'directory/' + uid); phone = normPhone((d && d.phone) || ''); }
  if (!smsConfigured(env)) out.text = 'texting_not_set_up';
  else if (!phone) out.text = 'no_phone';
  else if (!textsOn(prof)) out.text = 'texts_off';
  else if (await fbGet(env, 'smsOptOut/' + phone.replace(/\D/g, ''))) out.text = 'replied_stop';
  else { try { const body = 'PB Tourney: a spot opened and you\'re IN 🎉 ' + title + ' · ' + when + (s.location ? ' · ' + s.location : '') + '. Details: ' + link + ' (can\'t make it? tap "I\'m out" there)';
      const res = await twilioSend(env, phone, body); out.text = 'sent';
      await fbPatch(env, 'smsLog/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { to: phone, kind: 'spotOpen', by: user.uid, at: Date.now(), sid: res.sid, chars: body.length }); }
    catch (e) { out.text = 'failed: ' + String(e && e.message || e).slice(0, 80); } }
  // email
  if (!prof.email) out.email = 'no_email';
  else { const share = '🎉 I\'m off the waitlist and IN for ' + title + ' — ' + when + (s.location ? ' @ ' + s.location : '') + '! See you out there 🏓 ' + link;
    try { await sendEmailJs({ to_email: prof.email, to_name: prof.name || entry.name || 'Player', headline: 'You\'re off the waitlist and CONFIRMED! 🎉', session_title: title, session_when: when,
        session_where: s.location || '', session_level: s.level ? 'Level ' + s.level : '', session_link: link, share_text: share, share_url: 'https://wa.me/?text=' + encodeURIComponent(share) }); out.email = 'sent'; }
    catch (e) { out.email = 'failed: ' + String(e && e.message || e).slice(0, 80); } }
  // phone notification
  try { const pr = await pushToUid(env, uid, { title: 'You\'re IN 🎉', body: title + ' · ' + when + (s.location ? ' · ' + s.location : '') + '. A spot opened up for you.', url: link, tag: 'pbt-' + sid });
    out.push = pushConfigured(env) ? (pr.sent ? 'sent' : 'no_device') : 'not_set_up'; } catch (e) { out.push = 'failed'; }
  await fbPatch(env, mark, { text: out.text, email: out.email, push: out.push || null });
  return J(out);
}
// ═══════════════════════════════ REMINDERS (cron, every 10 min) ═══════════════════════════════
// Needs FIREBASE_SERVICE_ACCOUNT. 1 hour before a game: in-app reminder to everyone on the roster + a TEXT (unless
// they switched game texts or reminders off). ~6pm Miami time the evening before: in-app only.
const NY = 'America/New_York';
function nyParts(d) { const f = new Intl.DateTimeFormat('en-US', { timeZone: NY, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d); const g = k => f.find(p => p.type === k).value; return { date: g('year') + '-' + g('month') + '-' + g('day'), mins: (parseInt(g('hour')) % 24) * 60 + parseInt(g('minute')) }; }
function addDay(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const arr = v => v ? (Array.isArray(v) ? v.filter(Boolean) : Object.values(v).filter(Boolean)) : [];
function fmtT(t) { const [h, m] = String(t || '').split(':').map(Number); if (isNaN(h)) return t || ''; const ap = h >= 12 ? 'pm' : 'am'; return ((h % 12) || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + ap; }
async function runReminders(env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_DB_URL) return { skipped: 'no service account' };
  const now = new Date(); const { date: today, mins } = nyParts(now); const tomorrow = addDay(today, 1);
  const sessions = await fbGet(env, 'sessions') || {}; const dir = await fbGet(env, 'directory') || {};
  const profCache = {}; const prof = async uid => profCache[uid] || (profCache[uid] = (await fbGet(env, 'users/' + uid + '/profile')) || {});
  const site = 'https://mikek.ai/pbt/';
  let hour = 0, eve = 0, texts = 0, mails = 0, pushes = 0;
  for (const [sid, s] of Object.entries(sessions)) {
    if (!s || !s.date || !s.startTime) continue;
    const roster = arr(s.roster); if (!roster.length) continue;
    const [sh, sm] = s.startTime.split(':').map(Number); const startMins = sh * 60 + sm;
    const line = (s.title || 'Your game') + ' · ' + fmtT(s.startTime) + (s.location ? ' at ' + s.location : '');
    const post = async (uid, n) => { const nid = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await fbPatch(env, 'notifs/' + uid, { [nid]: Object.assign({ from: 'system', fromName: 'PB Tourney', at: Date.now(), read: false }, n) }); };
    // 1 hour before (window 50–70 min so a 10-minute cron can't miss it)
    const untilStart = s.date === today ? startMins - mins : s.date === tomorrow ? startMins + 1440 - mins : null;   // a 12:30am game seen at 11:35pm is 55 min away
    if (untilStart != null && !s.remind1hAt && untilStart >= 50 && untilStart <= 70) {
      await fbPatch(env, 'sessions/' + sid, { remind1hAt: Date.now() });
      for (const r of roster) { if (!r.uid) continue; const p = await prof(r.uid); if (p.notif && p.notif.reminders === false) continue;
        try { await post(r.uid, { type: 'reminder', sid, text: '⏰ In about an hour: ' + line + ' · ' + roster.length + ' of ' + (s.spots || 4) + ' confirmed' }); hour++; } catch (e) {}
        if (smsConfigured(env) && textsOn(p)) { const phone = normPhone(p.phone || (dir[r.uid] || {}).phone || ''); if (!phone) continue;
          try { const stopped = await fbGet(env, 'smsOptOut/' + phone.replace(/\D/g, '')); if (stopped) continue; await twilioSend(env, phone, 'PB Tourney ⏰ ' + line + ' starts in about an hour. ' + roster.length + '/' + (s.spots || 4) + ' confirmed. Details: ' + site + '?s=' + sid); texts++; } catch (e) {} }
        if (p.email) { const link = site + '?s=' + sid; const when = fmtDay(s.date) + ' · ' + fmtT(s.startTime) + (s.endTime ? '–' + fmtT(s.endTime) : '');
          try { await sendEmailJs({ to_email: p.email, to_name: p.name || r.name || 'Player', headline: '⏰ Your game starts in about an hour', session_title: s.title || 'Your game', session_when: when, session_where: s.location || '', session_level: roster.length + ' of ' + (s.spots || 4) + ' confirmed', session_link: link, share_text: '', share_url: link }); mails++; } catch (e) {} }
        try { const pr = await pushToUid(env, r.uid, { title: '⏰ Game in about an hour', body: line + ' · ' + roster.length + '/' + (s.spots || 4) + ' confirmed', url: site + '?s=' + sid, tag: 'pbt-' + sid }); pushes += pr.sent; } catch (e) {} }
    }
    // the evening before, in-app only
    if (s.date === tomorrow && !s.remindEveAt && mins >= 18 * 60 && mins < 18 * 60 + 15) {
      await fbPatch(env, 'sessions/' + sid, { remindEveAt: Date.now() });
      for (const r of roster) { if (!r.uid) continue; const p = await prof(r.uid); if (p.notif && p.notif.reminders === false) continue;
        try { await post(r.uid, { type: 'reminder', sid, text: '📅 Tomorrow: ' + line + ' · ' + roster.length + ' of ' + (s.spots || 4) + ' confirmed' }); eve++; } catch (e) {} }
    }
  }
  return { today, mins, hour, eve, texts, mails, pushes };
}
// Game texts need an explicit yes (claim question, Profile switch or texting START); never a condition of using the app.
function textsOn(p) { return !!p && p.smsService === true && !!p.smsServiceVia; }

// ═══════════════════════════════ PHONE (WEB PUSH) NOTIFICATIONS ═══════════════════════════════
// Lock-screen notifications for the game alerts. Subscriptions live at users/<uid>/pushSubs/<key>
// ({endpoint, keys:{p256dh, auth}}), written by the member's own device. Messages are encrypted per
// RFC 8291 (aes128gcm) and signed with VAPID (RFC 8292). Secret: VAPID_PRIVATE_KEY (the "d" value).
const VAPID_PUBLIC = 'BDyLqIRvNA1rzpbVL7nX3ziKkPCcwTLahW2Su_nyMcPualdN9hAOOmDj48Mrv9cRe2VNYlsspH_weRvITTY-3Mg';
const VAPID_SUB = 'mailto:m@mikek.ai';
const b64u = { enc: u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec: s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; } };
const cat = (...xs) => { const n = xs.reduce((a, x) => a + x.length, 0); const o = new Uint8Array(n); let p = 0; for (const x of xs) { o.set(x, p); p += x.length; } return o; };
const utf8 = s => new TextEncoder().encode(s);
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
function pushConfigured(env) { return !!(env.VAPID_PRIVATE_KEY && env.FIREBASE_SERVICE_ACCOUNT); }
// RFC 8291 encryption. opts.salt / opts.asKeys only for the test vector.
async function pushEncrypt(payload, p256dh, authSecret, opts) {
  opts = opts || {};
  const ua = typeof p256dh === 'string' ? b64u.dec(p256dh) : p256dh, auth = typeof authSecret === 'string' ? b64u.dec(authSecret) : authSecret;
  const as = opts.asKeys || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = (await hmac(prkKey, cat(utf8('WebPush: info'), new Uint8Array([0]), ua, asPub, new Uint8Array([1])))).slice(0, 32);
  const salt = opts.salt || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(utf8('Content-Encoding: aes128gcm'), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(utf8('Content-Encoding: nonce'), new Uint8Array([0, 1])))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(typeof payload === 'string' ? utf8(payload) : payload, new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
let _vapidKey = null;
async function vapidAuth(env, endpoint) {
  if (!_vapidKey) { const pub = b64u.dec(VAPID_PUBLIC);
    _vapidKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), d: env.VAPID_PRIVATE_KEY, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); }
  const aud = new URL(endpoint).origin;
  const unsigned = b64u.enc(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64u.enc(utf8(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUB })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, _vapidKey, utf8(unsigned)));
  return 'vapid t=' + unsigned + '.' + b64u.enc(sig) + ', k=' + VAPID_PUBLIC;
}
async function pushOne(env, sub, msg) {
  const body = await pushEncrypt(JSON.stringify(msg), sub.keys.p256dh, sub.keys.auth);
  const r = await fetch(sub.endpoint, { method: 'POST', headers: { 'Authorization': await vapidAuth(env, sub.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': '86400', 'Urgency': 'high' }, body });
  return r.status;
}
// msg: {title, body, url, tag}. Returns {sent, gone, failed}.
async function pushToUid(env, uid, msg) {
  const out = { sent: 0, gone: 0, failed: 0 };
  if (!pushConfigured(env) || !uid) return out;
  const subs = (await fbGet(env, 'users/' + uid + '/pushSubs')) || {};
  for (const [k, sub] of Object.entries(subs)) {
    if (!sub || !sub.endpoint || !sub.keys) continue;
    try { const st = await pushOne(env, sub, msg);
      if (st === 404 || st === 410) { out.gone++; await fbPatch(env, 'users/' + uid + '/pushSubs', { [k]: null }); }
      else if (st >= 200 && st < 300) out.sent++; else out.failed++;
    } catch (e) { out.failed++; } }
  if (out.gone && !out.sent) { try { const left = (await fbGet(env, 'users/' + uid + '/pushSubs')) || {}; if (!Object.keys(left).length) await fbPatch(env, 'users/' + uid + '/profile/push', { on: false, why: 'off', at: Date.now() }); } catch (e) {} }
  return out;
}
async function pushRoute(route, request, env, H) {
  const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: H });
  if (route === '/push/status') return J({ configured: pushConfigured(env), publicKey: VAPID_PUBLIC });
  const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const user = auth ? await verifyUser(auth) : null;
  if (!user) return J({ error: 'Sign in first.' }, 401);
  if (!pushConfigured(env)) return J({ error: 'not_configured' }, 503);
  const b = await request.json().catch(() => ({}));
  if (route === '/push/test') return J(await pushToUid(env, user.uid, { title: 'PB Tourney 🏓', body: 'Phone notifications are on. You\'ll get game alerts here.', url: 'https://mikek.ai/pbt/', tag: 'pbt-test' }));
  if (route === '/push/notify') {
    // game alerts only; the sender must be Mike, or the host of the game the person is in
    const to = String(b.uid || ''), sid = String(b.sid || ''), text = String(b.body || '').trim().slice(0, 180);
    if (!to || !text) return J({ error: 'uid and body required' }, 400);
    let ok = user.uid === ADMIN_UID;
    if (!ok && sid) { const s = await fbGet(env, 'sessions/' + sid);
      const inIt = s && [].concat(Array.isArray(s.roster) ? s.roster : Object.values(s.roster || {}), Array.isArray(s.waitlist) ? s.waitlist : Object.values(s.waitlist || {})).some(r => r && r.uid === to);
      ok = !!(s && s.ownerUid === user.uid && inIt); }
    if (!ok) return J({ error: 'Only the organizer of this game can send that.' }, 403);
    const url = 'https://mikek.ai/pbt/' + (sid ? '?s=' + encodeURIComponent(sid) : '');
    return J(await pushToUid(env, to, { title: String(b.title || 'PB Tourney').slice(0, 60), body: text, url, tag: String(b.tag || ('pbt-' + (sid || 'msg'))).slice(0, 60) }));
  }
  return J({ error: 'unknown' }, 404);
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(runReminders(env).catch(() => {})); },
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const H = Object.assign({ 'Content-Type': 'application/json' }, cors(origin));
    if (request.method === 'OPTIONS') return new Response(null, { headers: H });
    const url = new URL(request.url);
    if (url.pathname.startsWith('/vcard/') && request.method === 'GET') {
      // Echoes a vCard the app built, with the content type iOS needs to show its "Create New Contact" card.
      try {
        const d = (url.searchParams.get('d') || '').replace(/-/g, '+').replace(/_/g, '/');
        const txt = new TextDecoder().decode(Uint8Array.from(atob(d), c => c.charCodeAt(0)));
        if (!/^BEGIN:VCARD/i.test(txt) || txt.length > 60000) return new Response('bad card', { status: 400 });
        const name = decodeURIComponent(url.pathname.split('/').pop() || 'contact.vcf').replace(/[^\w.\- ]+/g, '') || 'contact.vcf';
        return new Response(txt, { headers: { 'Content-Type': 'text/vcard; charset=utf-8', 'Content-Disposition': 'inline; filename="' + name + '"', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
      } catch (e) { return new Response('bad card', { status: 400 }); }
    }
    if (url.pathname.startsWith('/push/')) { try { return await pushRoute(url.pathname.replace(/\/+$/, ''), request, env, H); } catch (e) { return new Response(JSON.stringify({ error: String(e && e.message || e) }), { status: 500, headers: H }); } }
    if (url.pathname.startsWith('/sms/')) { try { return await handleSms(request, env, H, url); } catch (e) { return new Response(JSON.stringify({ error: String(e && e.message || e) }), { status: 500, headers: H }); } }
    if (url.pathname.startsWith('/pay/')) { try { return await handlePay(request, env, H, url); } catch (e) { return new Response(JSON.stringify({ error: String(e && e.message || e) }), { status: 500, headers: H }); } }
    if (request.method !== 'POST') return new Response(JSON.stringify({ ok: true, service: 'pbt-assistant', payments: !!(env.STRIPE_SECRET_KEY && env.FIREBASE_SERVICE_ACCOUNT), sms: smsConfigured(env) }), { headers: H });
    try {
      const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!auth) return new Response(JSON.stringify({ error: 'Sign in first.' }), { status: 401, headers: H });
      const user = await verifyUser(auth);
      if (!user) return new Response(JSON.stringify({ error: 'Your sign-in expired. Reopen the app and try again.' }), { status: 401, headers: H });
      const allowed = (env.ALLOWED_UIDS || '').trim();
      if (allowed && allowed !== 'all' && !allowed.split(/[\s,]+/).includes(user.uid)) return new Response(JSON.stringify({ error: 'The assistant is in private testing right now.' }), { status: 403, headers: H });
      if (!env.ANTHROPIC_API_KEY) return new Response(JSON.stringify({ error: 'ANTHROPIC_API_KEY is not set on the worker.' }), { status: 500, headers: H });

      const body = await request.json();
      const messages = (body.messages || []).slice(-40);
      const ctx = body.context || {};
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: env.MODEL || 'claude-sonnet-5-5', max_tokens: 2048, system: systemPrompt(ctx), tools: TOOLS, messages })
      });
      const j = await r.json();
      if (!r.ok) return new Response(JSON.stringify({ error: (j.error && j.error.message) || 'Claude API error' }), { status: 502, headers: H });
      return new Response(JSON.stringify({ content: j.content, stop_reason: j.stop_reason, usage: j.usage }), { headers: H });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e && e.message || e) }), { status: 500, headers: H });
    }
  }
};
