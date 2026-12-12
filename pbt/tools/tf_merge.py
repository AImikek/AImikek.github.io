# PB Tourney: merges a small patch into pbt/tournaments.json (tournaments, leagues and venues) and pbt/news.json (headlines),
# and checks the result. Used by the daily refresh. Nothing here writes anywhere; the caller commits the returned text.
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
#   "venues":  [ venue, ... ],     # South Florida venues that host tournaments or leagues: {n, a, c, z, lat, lng, u, ct, io, h, p}
#   "leagues": [ league, ... ],    # new or changed leagues (fields below); send "id" plus the changed fields for one already listed
#   "leagues_remove":  [ "<id>", ... ],
#   "leagues_checked": [ "<id>", ... ]   # leagues you looked at today that did not change (ongoing ones drop off after 45 days unchecked)
# }
# league = { name*, days* (list of Mon Tue Wed Thu Fri Sat Sun), city*, area*, url* (https), org, venue, address, time, start, end
#            (YYYY-MM-DD, leave both out for a league that runs all the time), weeks, regEnds, fee, feeMin,
#            status (open|full|closed|cancelled), kind (team|partner|rotating|ladder), format, levels (in words), lo, hi (rating range),
#            dupr (true/false/null), notes, src, court (Court Finder name when it differs from venue) }
#
# News (pbt/news.json):
#   cur = load_news(); new, rep = merge_news(cur, items, today); check_news(new, cur, today); text = dumps(new)
#   item = { title* (your own words, 90 characters at most), summary* (your own words, 200 at most), url* (https, the original story),
#            source* (site name), date* (the story's publish date, YYYY-MM-DD), tag* (local|pro|gear|tips) }
# event = { name*, start* (YYYY-MM-DD), end, city*, area*, url* (https), venue, address, time, org, contact (a name only),
#           fee, feeMin, status (open|closed|postponed|cancelled), regEnds, dupr (true/false/null), money, prizeTop, prizeNote,
#           format, notes, src, flyer (https image), court (Court Finder name when it differs from venue),
#           divs: [ { g* (men|women|mixed|open), t* (doubles|singles), label*, lo, hi, cap, n, imax, mb, fee, p1, p2 } ] }
#   cap = the teammates' DUPR ratings ADDED together ("Team 8.5", "16.0 combined"); n = players per team when it is not 2.
#   Phone numbers and email addresses are stripped everywhere: the file is public.
import json, re, urllib.request

import hashlib, datetime
RAW = 'https://raw.githubusercontent.com/AImikek/AImikek.github.io/main/pbt/tournaments.json'
RAW_NEWS = 'https://raw.githubusercontent.com/AImikek/AImikek.github.io/main/pbt/news.json'
DAYS = ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')
LG_STATUS = ('open', 'full', 'closed', 'cancelled')
LG_KINDS = ('team', 'partner', 'rotating', 'ladder')
NEWS_TAGS = ('local', 'pro', 'gear', 'tips')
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

def _shift(ymd, days):
    return (datetime.date.fromisoformat(ymd) + datetime.timedelta(days=days)).isoformat()

def load_news(url=RAW_NEWS):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'pbt-daily-refresh'})
        d = json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
        return d if isinstance(d, dict) and isinstance(d.get('items'), list) else {'updated': '', 'items': []}
    except Exception:
        return {'updated': '', 'items': []}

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
    if YMD.match(str(e.get('added') or '')): out['added'] = e['added']
    return out

def clean_league(l, today):
    if not isinstance(l, dict): raise ValueError('league is not an object')
    name = _txt(l.get('name'), 120)
    days = [d for d in DAYS if d in (l.get('days') or [])]
    area = l.get('area') if l.get('area') in AREAS else None
    url = _https(l.get('url'))
    if not name or not days or not area or not url or not _txt(l.get('city'), 60):
        raise ValueError('%s: a league needs a name, play days, city, area and an https link' % (name or l.get('name'),))
    start = l.get('start') if YMD.match(str(l.get('start') or '')) else ''
    end = l.get('end') if YMD.match(str(l.get('end') or '')) and (not start or l['end'] >= start) else ''
    out = dict(id=str(l.get('id') or ''), name=name, days=days, city=_txt(l.get('city'), 60), area=area, region='sofl' if area in SOFL else 'near', url=url,
               org=_txt(l.get('org'), 90), venue=_txt(l.get('venue'), 90), address=_txt(l.get('address'), 140), time=_txt(l.get('time'), 90), start=start, end=end,
               regEnds=l.get('regEnds') if YMD.match(str(l.get('regEnds') or '')) else '', fee=_txt(l.get('fee'), 170),
               status=l.get('status') if l.get('status') in LG_STATUS else 'open', kind=l.get('kind') if l.get('kind') in LG_KINDS else '',
               format=_txt(l.get('format'), 170), levels=_txt(l.get('levels'), 120), dupr=l.get('dupr') if l.get('dupr') in (True, False) else None,
               notes=_txt(l.get('notes'), 420), src=_txt(l.get('src'), 140), checked=l.get('checked') if YMD.match(str(l.get('checked') or '')) else today)
    if not re.match(r'^[a-z0-9-]{6,80}$', out['id']): out['id'] = (start or 'ongoing') + '-' + slug(name)
    for k in ('lo', 'hi', 'weeks', 'feeMin'):
        v = _num(l.get(k))
        if v is not None and (v > 0 or (k == 'lo' and v == 0)): out[k] = v
    court = _txt(l.get('court'), 90)
    if court: out['court'] = court
    if YMD.match(str(l.get('added') or '')): out['added'] = l['added']
    return out

def league_over(l, today):
    if l.get('end'): return l['end'] < today
    if l.get('start'): return _shift(l['start'], 7 * int(l.get('weeks') or 10)) < today
    return (l.get('checked') or '') < _shift(today, -45)          # an ongoing league nobody has re-checked in 45 days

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
                new['added'] = today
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
        v['added'] = today
        venues.append(v); have.add(_norm(v['n'])); rep['venues_added'].append(v['n'])
    # leagues
    rep.update(leagues_added=[], leagues_updated=[], leagues_removed=[], leagues_pruned=0)
    leagues = []
    for l in cur.get('leagues') or []:
        if league_over(l, today): rep['leagues_pruned'] += 1
        else: leagues.append(dict(l))
    lby = {l['id']: l for l in leagues}
    for pid in patch.get('leagues_checked') or []:
        if pid in lby: lby[pid]['checked'] = today
    for raw in patch.get('leagues') or []:
        try:
            old = lby.get(raw.get('id'))
            if not old:
                key = (_norm(raw.get('name')), raw.get('start') or '', _norm(raw.get('venue')))
                old = next((l for l in leagues if (_norm(l['name']), l.get('start') or '', _norm(l.get('venue'))) == key), None)
            merged = dict(old or {}); merged.update({k: v for k, v in raw.items() if v is not None}); merged['checked'] = today
            if old: merged['id'] = old['id']
            new_l = clean_league(merged, today)
            if league_over(new_l, today): rep['skipped'].append(new_l['name'] + ' (league already over)'); continue
            if old:
                leagues[leagues.index(old)] = new_l; rep['leagues_updated'].append(new_l['name'])
            else:
                if new_l['id'] in lby: new_l['id'] = (new_l['id'] + '-2')[:80]
                new_l['added'] = today
                leagues.append(new_l); rep['leagues_added'].append(new_l['name'])
            lby[new_l['id']] = new_l
        except Exception as ex:
            rep['skipped'].append(str(ex)[:160])
    lgone = set(patch.get('leagues_remove') or [])
    for l in list(leagues):
        if l['id'] in lgone: leagues.remove(l); rep['leagues_removed'].append(l['name'])
    leagues.sort(key=lambda l: (l.get('start') or '9999', l['name']))
    new = dict(cur); new['updated'] = today; new['events'] = events; new['venues'] = venues; new['leagues'] = leagues
    rep['leagues'] = len(leagues)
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
    lg = new.get('leagues') or []
    if len({l.get('id') for l in lg}) != len(lg): raise ValueError('duplicate league ids')
    lbefore = [l for l in (cur.get('leagues') or []) if not league_over(l, today)]
    llost = [l['name'] for l in lbefore if l['id'] not in {x['id'] for x in lg}]
    if len(llost) > 4: raise ValueError('too many leagues would disappear (%d): %s' % (len(llost), ', '.join(llost[:6])))
    for l in lg:
        if not l.get('name') or not l.get('days') or any(d not in DAYS for d in l['days']) or not str(l.get('url', '')).startswith('https://') or l.get('area') not in AREAS:
            raise ValueError('bad league: %r' % l.get('name'))
        blob = json.dumps({k: v for k, v in l.items() if k not in ('url', 'id')}, ensure_ascii=False)
        if PHONE.search(blob) or EMAIL.search(blob): raise ValueError('phone number or email left in league: %r' % l.get('name'))
    size = len(dumps(new).encode('utf-8'))
    if size > 400000: raise ValueError('file too large: %d bytes' % size)
    return dict(events=len(ev), south_florida=a, venues=len(new.get('venues') or []), leagues=len(lg), bytes=size)

def dumps(new):
    return json.dumps(new, ensure_ascii=False, indent=1)


# ---------- news ----------
def clean_news(x, today):
    if not isinstance(x, dict): raise ValueError('news item is not an object')
    title, summary, source = _txt(x.get('title'), 90), _txt(x.get('summary'), 200), _txt(x.get('source'), 40)
    url, date, tag = _https(x.get('url')), str(x.get('date') or ''), x.get('tag')
    if not title or not summary or not source or not url or tag not in NEWS_TAGS or not YMD.match(date):
        raise ValueError('news item needs title, summary, source, https url, date and a tag (%s): %r' % ('|'.join(NEWS_TAGS), x.get('title')))
    if date > today: raise ValueError('news item dated in the future: %r' % title)
    out = dict(id='n' + hashlib.md5(url.encode('utf-8')).hexdigest()[:10], tag=tag, date=date, source=source, url=url, title=title, summary=summary)
    if YMD.match(str(x.get('added') or '')): out['added'] = x['added']
    return out

def _nurl(u):
    return re.sub(r'[?#].*$', '', str(u or '')).rstrip('/').lower()

def merge_news(cur, items, today, keep_days=30, max_items=40, max_new=10, max_age_new=14):
    assert YMD.match(today), 'today must be YYYY-MM-DD'
    rep = dict(added=[], dropped_old=0, skipped=[])
    kept = []
    for x in (cur or {}).get('items') or []:
        if not isinstance(x, dict) or (x.get('date') or '') < _shift(today, -keep_days): rep['dropped_old'] += 1
        else: kept.append(dict(x))
    urls = {_nurl(x.get('url')) for x in kept}; titles = {_norm(x.get('title')) for x in kept}
    for raw in items or []:
        try:
            n = clean_news(raw, today)
            if n['date'] < _shift(today, -max_age_new): rep['skipped'].append(n['title'] + ' (older than %d days)' % max_age_new); continue
            if _nurl(n['url']) in urls or _norm(n['title']) in titles: continue
            if len(rep['added']) >= max_new: rep['skipped'].append(n['title'] + ' (over %d new items in one run)' % max_new); continue
            n['added'] = today
            kept.append(n); urls.add(_nurl(n['url'])); titles.add(_norm(n['title'])); rep['added'].append(n['title'])
        except Exception as ex:
            rep['skipped'].append(str(ex)[:160])
    kept.sort(key=lambda x: (x.get('date') or '', x.get('added') or '', x.get('id') or ''), reverse=True)
    rep['dropped_old'] += max(0, len(kept) - max_items)
    new = dict(cur or {}); new['updated'] = today; new['items'] = kept[:max_items]
    new.setdefault('note', 'Headlines and summaries are written for PB Tourney. Each one links to the original story.')
    rep['total'] = len(new['items'])
    return new, rep

def check_news(new, cur, today):
    items = new.get('items') or []
    if not (1 <= len(items) <= 60): raise ValueError('unexpected number of news items: %d' % len(items))
    if len({x.get('id') for x in items}) != len(items): raise ValueError('duplicate news ids')
    before = len([x for x in (cur or {}).get('items') or [] if (x.get('date') or '') >= _shift(today, -30)])
    if before >= 6 and len(items) < before - 12: raise ValueError('news would shrink from %d to %d' % (before, len(items)))
    for x in items:
        if not (x.get('title') and x.get('summary') and x.get('source') and str(x.get('url', '')).startswith('https://') and YMD.match(x.get('date', '')) and x.get('tag') in NEWS_TAGS):
            raise ValueError('bad news item: %r' % x.get('title'))
        if len(x['title']) > 90 or len(x['summary']) > 200 or x['date'] > today: raise ValueError('news item too long or dated ahead: %r' % x['title'])
        blob = x['title'] + ' ' + x['summary'] + ' ' + x['source']
        if re.search(r'[<>]', blob) or PHONE.search(blob) or EMAIL.search(blob): raise ValueError('markup, phone or email in news item: %r' % x['title'])
    return dict(items=len(items), newest=items[0]['date'], bytes=len(dumps(new).encode('utf-8')))
