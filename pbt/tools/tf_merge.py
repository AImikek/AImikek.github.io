# PB Tourney: merges a small patch into pbt/tournaments.json (the Tournament Finder list) and checks the result.
# Used by the daily refresh. Nothing here writes anywhere; the caller commits the returned text.
#
#   cur = load()                                   # the live list
#   new, rep = merge(cur, patch, today)            # today = 'YYYY-MM-DD' in America/New_York
#   check(new, cur, today)                         # raises ValueError when the result looks wrong
#   text = dumps(new)                              # commit this as pbt/tournaments.json
#
# patch = {
#   "upsert":  [ event, ... ],     # new or changed events (fields below). Add "replaces": "<old id>" when a date moved.
#   "remove":  [ "<id>", ... ],    # cancelled for good, duplicates, or listed by mistake
#   "checked": [ "<id>", ... ],    # events you looked at today that did not change
#   "venues":  [ venue, ... ]      # South Florida venues that host tournaments: {n, a, c, z, lat, lng, u, ct, io, h, p}
# }
# event = { name*, start* (YYYY-MM-DD), end, city*, area*, url* (https), venue, address, time, org, contact (a name only),
#           fee, feeMin, status (open|closed|postponed|cancelled), regEnds, dupr (true/false/null), money, prizeTop, prizeNote,
#           format, notes, src, flyer (https image), court (Court Finder name when it differs from venue),
#           divs: [ { g* (men|women|mixed|open), t* (doubles|singles), label*, lo, hi, cap, n, imax, mb, fee, p1, p2 } ] }
#   cap = the teammates' DUPR ratings ADDED together ("Team 8.5", "16.0 combined"); n = players per team when it is not 2.
#   Phone numbers and email addresses are stripped everywhere: the file is public.
import json, re, urllib.request

RAW = 'https://raw.githubusercontent.com/AImikek/AImikek.github.io/main/pbt/tournaments.json'
SOFL = ('Miami-Dade', 'Broward', 'Palm Beach')
AREAS = SOFL + ('Treasure Coast', 'Keys', 'Southwest FL', 'Elsewhere in Florida')
STATUS = ('open', 'closed', 'postponed', 'cancelled')
YMD = re.compile(r'^\d{4}-\d\d-\d\d$')
PHONE = re.compile(r'(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b')
EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
LIMITS = dict(name=120, city=60, area=30, venue=90, address=140, time=90, org=90, contact=60, fee=170, regEnds=10, prizeNote=320,
              format=170, notes=420, src=140, court=90)

def load(url=RAW):
    req = urllib.request.Request(url, headers={'User-Agent': 'pbt-daily-refresh'})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))

def _txt(v, n):
    s = '' if v is None else str(v)
    s = EMAIL.sub('', PHONE.sub('', s))
    s = re.sub(r'[<>]', '', re.sub(r'<[^<>]*>', '', s))
    return re.sub(r'\s+', ' ', s).strip(' ,;:-')[:n].strip() if s else ''

def _num(v):
    try:
        f = float(v)
        return (int(f) if f == int(f) else round(f, 2)) if f == f and abs(f) < 1e7 else None
    except Exception:
        return None

def _https(v):
    s = str(v or '').strip()
    return s if re.match(r'^https://[^\s/]+\.[^\s]+$', s) and len(s) <= 400 and not re.search(r'[<>"]', s) else ''

def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', str(name).lower()).strip('-')[:48]

def clean_div(d):
    if not isinstance(d, dict) or d.get('g') not in ('men', 'women', 'mixed', 'open') or d.get('t') not in ('doubles', 'singles'):
        return None
    x = dict(g=d['g'], t=d['t'], label=_txt(d.get('label'), 120) or 'Division')
    for k in ('lo', 'hi', 'cap', 'imax', 'fee', 'p1', 'p2'):
        v = _num(d.get(k))
        if v is not None and (v > 0 or (k == 'lo' and v == 0)): x[k] = v
    n = _num(d.get('n'))
    if n and n > 2 and 'cap' in x: x['n'] = int(n)
    if d.get('mb'): x['mb'] = True
    return x

def clean_event(e, today):
    if not isinstance(e, dict): raise ValueError('event is not an object')
    name, start = _txt(e.get('name'), LIMITS['name']), str(e.get('start') or '')
    if not name or not YMD.match(start): raise ValueError('event needs a name and a start date: %r' % (e.get('name'),))
    end = str(e.get('end') or start)
    if not YMD.match(end) or end < start: end = start
    area = e.get('area') if e.get('area') in AREAS else None
    url = _https(e.get('url'))
    if not area or not url or not _txt(e.get('city'), 60): raise ValueError('%s: needs city, area (%s) and an https link' % (name, ', '.join(AREAS)))
    out = dict(id=str(e.get('id') or '') or (start + '-' + slug(name)), name=name, start=start, end=end, city=_txt(e.get('city'), 60), area=area,
               region='sofl' if area in SOFL else 'near', url=url)
    if not re.match(r'^[a-z0-9-]{6,80}$', out['id']): out['id'] = start + '-' + slug(name)
    for k in ('venue', 'address', 'time', 'org', 'fee'): out[k] = _txt(e.get(k), LIMITS[k])
    out['feeMin'] = _num(e.get('feeMin'))
    out['status'] = e.get('status') if e.get('status') in STATUS else 'open'
    out['regEnds'] = e.get('regEnds') if YMD.match(str(e.get('regEnds') or '')) else ''
    out['dupr'] = e.get('dupr') if e.get('dupr') in (True, False) else None
    out['money'] = bool(e.get('money'))
    out['prizeTop'] = _num(e.get('prizeTop')) if out['money'] else None
    out['prizeNote'] = _txt(e.get('prizeNote'), LIMITS['prizeNote']) if out['money'] else ''
    out['format'] = _txt(e.get('format'), LIMITS['format'])
    out['divs'] = [x for x in (clean_div(d) for d in (e.get('divs') or [])[:40]) if x]
    out['notes'] = _txt(e.get('notes'), LIMITS['notes'])
    out['src'] = _txt(e.get('src'), LIMITS['src'])
    out['checked'] = e.get('checked') if YMD.match(str(e.get('checked') or '')) else today
    contact = _txt(e.get('contact'), LIMITS['contact'])
    if contact and not re.search(r'\d|@|https?:', contact): out['contact'] = contact
    out['flyer'] = _https(e.get('flyer'))
    court = _txt(e.get('court'), LIMITS['court'])
    if court: out['court'] = court
    return out

def clean_venue(v):
    if not isinstance(v, dict): return None
    n, c = _txt(v.get('n'), 70), _txt(v.get('c'), 40)
    lat, lng = _num(v.get('lat')), _num(v.get('lng'))
    if len(n) < 3 or not c or lat is None or lng is None: return None
    if not (25.0 < float(v['lat']) < 27.05 and -80.95 < float(v['lng']) < -79.95): return None    # Miami-Dade, Broward, Palm Beach only
    x = dict(n=n, a=_txt(v.get('a'), 80), c=c, z=_txt(v.get('z'), 10), lat=round(float(v['lat']), 4), lng=round(float(v['lng']), 4))
    for k, lim in (('ct', 40), ('io', 30), ('h', 70), ('p', 60)):
        t = _txt(v.get(k), lim)
        if t: x[k] = t
    if _https(v.get('u')): x['u'] = _https(v.get('u'))
    return x

def _norm(s):
    return re.sub(r'[^a-z0-9]+', '', str(s or '').lower().replace('&', 'and'))

def merge(cur, patch, today):
    assert YMD.match(today), 'today must be YYYY-MM-DD'
    patch = patch or {}
    rep = dict(added=[], updated=[], removed=[], pruned=0, venues_added=[], skipped=[])
    events = []
    for e in cur.get('events') or []:
        if (e.get('end') or e.get('start') or '') < today: rep['pruned'] += 1
        else: events.append(dict(e))
    by_id = {e['id']: e for e in events}
    for pid in patch.get('checked') or []:
        if pid in by_id: by_id[pid]['checked'] = today
    for raw in patch.get('upsert') or []:
        try:
            old = by_id.get(raw.get('id')) or by_id.get(raw.get('replaces'))
            if not old:
                key = (_norm(raw.get('name')), raw.get('start'))
                old = next((e for e in events if (_norm(e['name']), e['start']) == key), None)
            merged = dict(old or {})
            merged.update({k: v for k, v in raw.items() if v is not None and k != 'replaces'})
            merged['checked'] = today
            if old and (raw.get('start') and raw['start'] != old['start']): merged.pop('id', None)      # a new date gets a new id
            new = clean_event(merged, today)
            if (new['end'] or new['start']) < today: rep['skipped'].append(new['name'] + ' (already over)'); continue
            if old:
                events[events.index(old)] = new; by_id.pop(old['id'], None); rep['updated'].append(new['name'] + ' ' + new['start'])
            else:
                if new['id'] in by_id: new['id'] = (new['id'] + '-2')[:80]
                events.append(new); rep['added'].append(new['name'] + ' ' + new['start'])
            by_id[new['id']] = new
        except Exception as ex:
            rep['skipped'].append(str(ex)[:160])
    gone = set(patch.get('remove') or [])
    for e in list(events):
        if e['id'] in gone: events.remove(e); rep['removed'].append(e['name'] + ' ' + e['start'])
    events.sort(key=lambda e: (e['start'], e['name']))
    venues = [dict(v) for v in (cur.get('venues') or [])]
    have = {_norm(v.get('n')) for v in venues}
    for raw in patch.get('venues') or []:
        v = clean_venue(raw)
        if not v: rep['skipped'].append('venue %r (needs a name, city and coordinates inside Miami-Dade, Broward or Palm Beach)' % (raw.get('n') if isinstance(raw, dict) else raw,)); continue
        if _norm(v['n']) in have: continue
        venues.append(v); have.add(_norm(v['n'])); rep['venues_added'].append(v['n'])
    new = dict(cur); new['updated'] = today; new['events'] = events; new['venues'] = venues
    rep['total'] = len(events); rep['south_florida'] = sum(1 for e in events if e.get('region') == 'sofl')
    return new, rep

def check(new, cur, today, max_removed=6):
    ev = new.get('events') or []
    ids = [e.get('id') for e in ev]
    if len(set(ids)) != len(ids): raise ValueError('duplicate ids')
    if not (1 <= len(ev) <= 400): raise ValueError('unexpected number of events: %d' % len(ev))
    before = [e for e in (cur.get('events') or []) if (e.get('end') or e.get('start') or '') >= today]
    kept = {e['id'] for e in ev}
    lost = [e['name'] for e in before if e['id'] not in kept and not any(_norm(x['name']) == _norm(e['name']) for x in ev)]
    if len(lost) > max_removed: raise ValueError('too many upcoming events would disappear (%d): %s' % (len(lost), ', '.join(lost[:8])))
    b = sum(1 for e in before if e.get('region') == 'sofl'); a = sum(1 for e in ev if e.get('region') == 'sofl')
    if b >= 5 and a < 0.6 * b: raise ValueError('South Florida list would shrink from %d to %d' % (b, a))
    for e in ev:
        if not (YMD.match(e.get('start', '')) and e['start'] <= e.get('end', '') and str(e.get('url', '')).startswith('https://')): raise ValueError('bad event: %r' % e.get('name'))
        if e.get('area') not in AREAS or e.get('region') not in ('sofl', 'near'): raise ValueError('bad area: %r' % e.get('name'))
        if e.get('flyer') and not str(e['flyer']).startswith('https://'): raise ValueError('bad flyer link: %r' % e.get('name'))
        blob = json.dumps({k: v for k, v in e.items() if k not in ('url', 'flyer', 'id')}, ensure_ascii=False)
        if PHONE.search(blob) or EMAIL.search(blob): raise ValueError('phone number or email left in: %r' % e.get('name'))
        for d in e.get('divs') or []:
            if d.get('g') not in ('men', 'women', 'mixed', 'open') or d.get('t') not in ('doubles', 'singles'): raise ValueError('bad division in %r' % e.get('name'))
    if len(new.get('venues') or []) < len(cur.get('venues') or []): raise ValueError('venues were lost')
    size = len(dumps(new).encode('utf-8'))
    if size > 400000: raise ValueError('file too large: %d bytes' % size)
    return dict(events=len(ev), south_florida=a, venues=len(new.get('venues') or []), bytes=size)

def dumps(new):
    return json.dumps(new, ensure_ascii=False, indent=1)
