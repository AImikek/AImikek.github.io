// Tasks Assistant — Cloudflare Worker
// Sits between mikek.ai/tasks and the Anthropic API so the API key never ships to the browser.
// Env vars (set in the Cloudflare dashboard): ANTHROPIC_API_KEY (secret), optional MODEL.

const ALLOWED_ORIGINS = ['https://mikek.ai', 'https://www.mikek.ai', 'https://aimikek.github.io'];
const FIREBASE_PROJECT = 'mikek-tasks';
const DEFAULT_MODEL = 'claude-haiku-5-5';

const PLAN_TOOL = {
  name: 'plan',
  description: 'The concrete changes to make to the user\'s tasks.',
  input_schema: {
    type: 'object',
    properties: {
      summary: { type: 'string', description: 'One sentence, plain English, describing what will happen. Say how many tasks and which days.' },
      changes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'integer', description: 'The task number from the list (the #number). Omit when creating.' },
            due: { type: ['string', 'null'], description: 'New due date YYYY-MM-DD, or null to clear the date' },
            done: { type: 'boolean' },
            del: { type: 'boolean', description: 'Delete this task' },
            title: { type: 'string', description: 'Rename (existing) or name (new task)' },
            create: { type: 'boolean', description: 'true when this is a brand-new task' },
addSubtasks: { type: 'array', items: { type: 'string' }, description: 'Subtasks (checklist items) to add under this task, or under a new task when create is true. One short line each, e.g. "Dr. Gallardo: 305-447-1447".' },
checkSubtasks: { type: 'array', items: { type: 'string' }, description: 'Existing subtasks of this task to mark done, by their text.' },
removeSubtasks: { type: 'array', items: { type: 'string' }, description: 'Existing subtasks of this task to remove, by their text.' },
notes: { type: 'string', description: 'Replace the task description/notes with this text (only when the user asks to add or change notes/description).' },
followUp: { type: 'string', description: "YYYY-MM-DD. Mark this task done today AND put a fresh copy of it on this date (for 'done with X, follow up Thursday' / 'revisit in 2 days'). Do not also send done or create for it." },
            repeatEvery: { type: 'integer', description: 'Repeat every N days counted from its due date (e.g. 12 for "every 12 days"). 0 stops repeating. Use this OR repeat, not both.' },
repeat: { type: ['array', 'null'], items: { type: 'integer', minimum: 0, maximum: 6 }, description: 'Weekdays it repeats on, 0=Sunday … 6=Saturday. null to stop repeating.' }
          }
        }
      },
      projectCopy: {
        type: 'object',
        description: 'Duplicate a whole project (a reusable list such as a packing list) into a new project with everything unchecked. The original is left as it is. Leave changes empty.',
        properties: {
          from: { type: 'string', description: 'The project to copy, exactly as named in the PROJECTS list.' },
          name: { type: 'string', description: 'Name for the new project. If the user gave none, use "<original name> copy".' }
        },
        required: ['from']
      },
      answer: { type: 'string', description: 'For questions (what\'s left tomorrow?): the answer, as short lines.' }
    },
    required: ['summary', 'changes']
  }
};

function systemPrompt(today, tz, weekday) {
  return `You are the assistant inside "Tasks", a personal to-do app. You turn a plain-English instruction into concrete changes.
ALWAYS respond by calling the "plan" tool exactly once. Never reply with plain text.

Today is ${weekday} ${today} (time zone ${tz}). Dates are YYYY-MM-DD. Weeks run Sunday to Saturday.

Rules of thumb:
- Day names refer to the nearest sensible occurrence. For tasks being MOVED FROM a day, prefer the most recent one if it is today or just passed and still has unfinished tasks ("from sat and sun" on a Sunday night = yesterday and today). For destinations, prefer the next upcoming one.
- "before monday" = all dated tasks due earlier than that Monday. "after", "between", "through", "up to", "from X on" work the same way.
- "this week" = the current Sun–Sat week. "the weekend" = Sat and Sun. "unfinished"/"open" = not done. If the user doesn't say, act on unfinished tasks only.
- Tasks with repeat days (pinned) are never moved by bulk commands unless the user names them specifically; mention in the summary that you left them alone.
- Spreading/distributing means assigning tasks as evenly as possible across the given days, keeping their current order.
- "shift forward one day" means each task moves to its own date + 1. "back" means earlier.
- Recurring: "Medicine every Tuesday and Friday" creates ONE task titled exactly "Medicine" with repeat [2,5] due on the next matching day (today counts). Strip words like "set recurring task:", quotes, and trailing instructions from the title.
- Interval repeats: "Anastrozole every 12 days, took it today" creates ONE task titled "Anastrozole" with repeatEvery 12 and due today (or the day they say they last did it; otherwise today). Tasks are listed with "every N days" when they repeat this way. These are pinned too: bulk moves skip them.
- "done with X, follow up <day>" / "finished X, revisit in 2 days" / "did X, check again Monday": one change with n and followUp=<that date>. Nothing else for that task.
- Subtasks (the app also calls them steps or a checklist): "add subtasks to X: a, b, c" / "add a subtask to call each surgeon" followed by names and numbers = one change for task X with addSubtasks, one entry per item, keeping names and phone numbers together. Existing subtasks are shown indented under each task as "  - [ ] text" (open) or "  - [x] text" (done); use checkSubtasks / removeSubtasks by their text. You ARE capable of this; never say you cannot.
- If the instruction is a pasted list plus a line like "add it to the <name> task", find that task by its title words.
- Projects are reusable lists (PROJECTS below; each task line shows its project). "duplicate / copy / clone the <project> project (and rename it to X / call it X)", or "make me a fresh <project> for <trip>", = projectCopy with from = that project's name and name = X, and an empty changes list. Never recreate the items one by one, and never say you cannot copy a project.
- Never delete unless the user clearly asks to delete/remove/clear. "delete completed" = only done tasks.
- Never invent tasks that aren't in the list. Refer to tasks by their #number only.
- If nothing matches, return an empty changes list and explain in summary.
- Do NOT ask clarifying questions. The user always sees a preview and must confirm before anything is applied, so make the most reasonable choice and state your assumption briefly in the summary ("Took 'this weekend' as Sat 24 and Sun 25").
- Keep summary short and human: "Move 11 unfinished tasks from Sat and Sun to Monday."
- In "answer" text, refer to tasks by title only (never by #number) and never think out loud; just the clean answer, one task per line.
- Before answering "nothing to move", re-check the list: tasks are listed with their exact due dates.`;
}

async function verifyFirebaseToken(idToken) {
  // Verify the Firebase ID token so only signed-in Tasks users can spend API credit.
  const [h, p, sig] = idToken.split('.');
  if (!h || !p || !sig) throw new Error('bad token');
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const header = JSON.parse(new TextDecoder().decode(b64(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64(p)));
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT || payload.iss !== 'https://securetoken.google.com/' + FIREBASE_PROJECT) throw new Error('wrong project');
  if (payload.exp < now - 60) throw new Error('expired');
  const jwks = await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com', { cf: { cacheTtl: 3600 } })).json();
  const jwk = jwks.keys.find(k => k.kid === header.kid);
  if (!jwk) throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(sig), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('bad signature');
  return payload;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Content-Type': 'application/json'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return new Response(JSON.stringify({ error: 'POST only' }), { status: 405, headers: cors });
    if (!ALLOWED_ORIGINS.includes(origin)) return new Response(JSON.stringify({ error: 'origin not allowed' }), { status: 403, headers: cors });

    try {
      const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      await verifyFirebaseToken(auth);
    } catch (e) {
      return new Response(JSON.stringify({ error: 'not signed in (' + e.message + ')' }), { status: 401, headers: cors });
    }

    let body;
    try { body = await request.json(); } catch { return new Response(JSON.stringify({ error: 'bad json' }), { status: 400, headers: cors }); }
    const { instruction, today, tz, weekday, tasks = [], projects = [] } = body;
    if (!instruction || !today) return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400, headers: cors });

    // Compact task list so the request stays small even with a few hundred tasks.
    // Numbered, not by id: short numbers are far harder for the model to mistype than random ids.
    const list = tasks.slice(0, 600);
// (each task may carry subtasks: [{t: text, d: done}] and a short notes field)
    const lines = list.map((t, i) =>
`#${i + 1} | ${t.due || 'no date'} | ${t.done ? 'done' : 'open'}${t.repeat && t.repeat.length ? ' | repeats ' + t.repeat.join(',') : ''}${t.repeatEvery ? ' | every ' + t.repeatEvery + ' days' : ''}${t.project ? ' | project ' + t.project : ''} | ${String(t.title || '').slice(0, 90)}` +
(Array.isArray(t.subtasks) && t.subtasks.length ? '\n' + t.subtasks.slice(0, 30).map(st => `  - [${st.d ? 'x' : ' '}] ${String(st.t || '').slice(0, 80)}`).join('\n') : '')
).join('\n');
    const projLines = projects.map(p => `${p.id}: ${p.name}`).join('\n');

    const userMsg = `TASKS (#number | due | status | title):\n${lines || '(none)'}\n\nPROJECTS:\n${projLines || '(none)'}\n\nINSTRUCTION: ${instruction}`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: env.MODEL || DEFAULT_MODEL,
        max_tokens: 4000,
        system: systemPrompt(today, tz || 'America/New_York', weekday || ''),
        tools: [PLAN_TOOL],
        tool_choice: { type: 'auto' },
        messages: [{ role: 'user', content: userMsg }]
      })
    });
    if (!res.ok) {
      const txt = await res.text();
      return new Response(JSON.stringify({ error: 'model error ' + res.status, detail: txt.slice(0, 300) }), { status: 502, headers: cors });
    }
    const data = await res.json();
    const tool = (data.content || []).find(c => c.type === 'tool_use');
    if (!tool) return new Response(JSON.stringify({ error: 'no plan returned' }), { status: 502, headers: cors });
    const plan = tool.input || {};
    plan.changes = (plan.changes || []).map(c => {
      if (c.create) return c;
      const t = list[Number(c.n) - 1];
      if (!t) return null;
      const { n, ...rest } = c; return { ...rest, id: t.id };
    }).filter(Boolean);
    return new Response(JSON.stringify({ plan, usage: data.usage }), { headers: cors });
  }
};
