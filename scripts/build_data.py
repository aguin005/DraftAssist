#!/usr/bin/env python3
"""Collects draft prices and rankings into data/players.json for the app.

    python3 scripts/build_data.py                  # the season Sleeper is opening leagues for
    python3 scripts/build_data.py --season 2026 --out /tmp/test.json

Uses only the standard library. A source that fails keeps the numbers it had in
the last file for the same season, so one site being down never empties the app.

Sources
  sleeper  draft prices (average pick) by scoring format, last season's stats, injuries
  experts  FantasyPros expert consensus, through the DynastyProcess open data project
  ffc      Fantasy Football Calculator average draft position
  espn     ESPN average draft position (unofficial feed)
  fpi      ESPN Football Power Index, for how strong each club is (unofficial feed)
"""
import argparse, csv, io, json, os, re, sys, urllib.parse, urllib.request
from datetime import date, datetime, timezone

SLEEPER = 'https://api.sleeper.app'
OPEN_DATA = 'https://raw.githubusercontent.com/dynastyprocess/data/master/files/'
FFC = 'https://fantasyfootballcalculator.com/api/v1/adp/'
ESPN = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/%d/segments/0/leaguedefaults/3?view=kona_player_info'
FPI = 'https://site.api.espn.com/apis/fitt/v3/sports/football/nfl/powerindex?limit=40'
POS = ('QB', 'RB', 'WR', 'TE', 'K', 'DEF')
# Other sites' team codes, written the way Sleeper writes them.
TEAM = {'ARZ': 'ARI', 'GBP': 'GB', 'JAC': 'JAX', 'KCC': 'KC', 'LVR': 'LV', 'NEP': 'NE', 'NOS': 'NO', 'SFO': 'SF', 'TBB': 'TB', 'WSH': 'WAS', 'LA': 'LAR'}
KEEP = 420
# The app shows these starters for every club, so each club needs at least this many players in the file.
STARTERS = {'QB': 1, 'RB': 2, 'WR': 2, 'TE': 1, 'K': 1, 'DEF': 1}


def get(url, headers=None):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; draft-data-job)', **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8')


def norm(name):
    name = re.sub(r"[.'’]", '', name.lower())
    return re.sub(r'\s+(jr|sr|ii|iii|iv|v)$', '', name.replace('-', ' ')).strip()


def adp(v):
    return round(float(v), 1) if v and float(v) < 900 else None


# ---------- sources: each returns ({sleeper id: value}, info) ----------
def sleeper_feed(kind, season):
    q = [('season_type', 'regular')] + [('position[]', p) for p in POS]
    return json.loads(get(f'{SLEEPER}/{kind}/nfl/{season}?{urllib.parse.urlencode(q)}'))


def sleeper(season, people):
    out, newest = {}, 0
    for r in sleeper_feed('projections', season):
        s, p = r.get('stats') or {}, r['player']
        if p.get('position') not in POS:
            continue
        prices = [adp(s.get(k)) for k in ('adp_std', 'adp_half_ppr', 'adp_ppr', 'adp_2qb')]
        people[r['player_id']] = {
            'id': r['player_id'], 'name': f"{p['first_name']} {p['last_name']}", 'pos': p['position'], 'team': r.get('team') or p.get('team') or 'FA',
            'exp': p.get('years_exp'), 'inj': ', '.join(x for x in (p.get('injury_status'), (p.get('injury_body_part') or '').lower()) if x and x != 'NA') or None}
        if any(prices):
            out[r['player_id']] = prices
            newest = max(newest, r.get('updated_at') or 0)
    if len(out) < 100:
        raise ValueError(f'no {season} prices yet')
    return out, {'date': datetime.fromtimestamp(newest / 1000, timezone.utc).date().isoformat() if newest else None}


def last_season(season):
    out = {}
    for r in sleeper_feed('stats', season - 1):
        s = r.get('stats') or {}
        if s.get('gp') and s.get('pts_ppr'):
            out[r['player_id']] = [int(s['gp']), round(s.get('pts_std') or 0, 1), int(s.get('rec') or 0), int(s.get('pass_td') or 0)]
    return out


def experts(season, by_fp, names):
    rows = list(csv.DictReader(io.StringIO(get(OPEN_DATA + 'db_fpecr_latest.csv'))))
    day = rows[0]['scrape_date']
    # Draft rankings for the coming season sit on the "cheatsheets" pages. Until those
    # turn over, the long-term (dynasty) list is the only one that looks ahead.
    draft = [r for r in rows if r['page_type'] == 'redraft-overall' and 'cheatsheet' in r['fp_page']]
    ready = len(draft) > 150 and day >= f'{season}-02-01'
    one, two = ('redraft-overall', 'redraft-op') if ready else ('dynasty-overall', 'dynasty-op')
    out = {}
    for page, at in ((one, 0), (two, 1)):
        for r in rows:
            if r['page_type'] != page or r['pos'] not in ('QB', 'RB', 'WR', 'TE'):
                continue
            pid = by_fp.get(r['id']) or names.get((norm(r['player']), r['pos']))
            if not pid:
                continue
            v = out.setdefault(pid, [None, None, None, None, None])
            v[at] = float(r['ecr'])
            if at == 0:
                v[2:] = [float(r['sd']), int(float(r['best'])), int(float(r['worst']))]
    return out, {'date': day, 'kind': 'draft' if ready else 'long'}


def ffc(season, names):
    out, info = {}, {}
    for i, fmt in enumerate(('standard', 'half-ppr', 'ppr', '2qb')):
        d = json.loads(get(f'{FFC}{fmt}?teams=12&year={season}'))
        if d.get('status') != 'Success':
            raise ValueError(f'no {season} prices yet')
        info = {'date': max(info.get('date', ''), d['meta']['end_date'])}
        for p in d['players']:
            pos = 'K' if p['position'] == 'PK' else p['position']
            pid = TEAM.get(p['team'], p['team']) if pos == 'DEF' else names.get((norm(p['name']), pos))
            if pid:
                out.setdefault(pid, [None] * 4)[i] = p['adp']
    return out, info


def espn(season, by_espn, names):
    want = {'players': {'limit': 500, 'sortDraftRanks': {'sortPriority': 1, 'sortAsc': True, 'value': 'PPR'}}}
    d = json.loads(get(ESPN % season, {'X-Fantasy-Filter': json.dumps(want)}))
    out, spot = {}, {1: 'QB', 2: 'RB', 3: 'WR', 4: 'TE', 5: 'K', 16: 'DEF'}
    for row in d['players']:
        p = row['player']
        pos, price = spot.get(p.get('defaultPositionId')), (p.get('ownership') or {}).get('averageDraftPosition')
        ranks = p.get('draftRanksByRankType') or {}
        pid = by_espn.get(str(p['id'])) or names.get((norm(p['fullName']), pos))
        if pid and pos:
            spots = [(ranks.get(k) or {}).get('rank') for k in ('STANDARD', 'PPR', 'SUPERFLEX')]
            out[pid] = [r if r and r <= 500 else None for r in spots] + [round(price, 1) if price and price < 170 else None]
    # Outside draft season the average pick is a placeholder for nearly everyone. Then ESPN's own ranks are the price.
    if sum(1 for v in out.values() if v[3]) < 100:
        for v in out.values():
            v[3] = None
    if sum(1 for v in out.values() if v[1]) < 100:
        raise ValueError(f'no {season} ranks yet')
    return out, {'date': date.today().isoformat()}


def strength():
    """Each club's place, its rating in points above an average team, and the rank of its offense."""
    d = json.loads(get(FPI))
    at = {c['name']: c['names'] for c in d['categories']}
    out = {}
    for t in d['teams']:
        v = {c['name']: dict(zip(at[c['name']], c['values'])) for c in t['categories']}
        code = t['team']['abbreviation']
        out[TEAM.get(code, code)] = [v['fpi']['fpi'], int(v['efficiencies']['offefficiencyrank'])]
    if len(out) != 32:
        raise ValueError(f'{len(out)} clubs instead of 32')
    if len({v[0] for v in out.values()}) < 16:
        raise ValueError('ratings not posted yet')
    order = sorted(out, key=lambda k: -out[k][0])
    return {k: [i + 1, round(out[k][0], 1), out[k][1]] for i, k in enumerate(order)}, {'date': d['lastUpdated'][:10], 'season': d['requestedSeason']['year']}


def starters(rows, people):
    """Players nobody drafts yet, from the depth charts, for clubs that would show a gap."""
    have = {}
    for r in rows:
        have[r['team'], r['pos']] = have.get((r['team'], r['pos']), 0) + 1
    clubs = {p['team'] for p in people.values()} - {'FA'}
    gaps = {(t, pos): n - have.get((t, pos), 0) for t in clubs for pos, n in STARTERS.items() if have.get((t, pos), 0) < n}
    if not gaps:
        return []
    charts, known, out = json.loads(get(f'{SLEEPER}/v1/players/nfl')), {r['id'] for r in rows}, []
    for (t, pos), n in sorted(gaps.items()):
        list_ = [p for p in people.values() if p['team'] == t and p['pos'] == pos and p['id'] not in known]
        out += sorted(list_, key=lambda p: (charts.get(p['id']) or {}).get('depth_chart_order') or 99)[:n]
    return out


# ---------- put it together ----------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--season', type=int)
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'data', 'players.json'))
    a = ap.parse_args()
    season = a.season or int(json.loads(get(f'{SLEEPER}/v1/state/nfl'))['league_create_season'])
    try:
        last = json.load(open(a.out))
        old = last if last['season'] == season else None
    except (OSError, ValueError, KeyError):
        last, old = {}, None

    people, found, info = {}, {}, {}
    NAMES = {'sleeper': 'Sleeper', 'espn': 'ESPN', 'ffc': 'Fantasy Football Calculator', 'experts': 'FantasyPros experts'}

    def run(key, f):
        try:
            found[key], more = f()
            info[key] = {'name': NAMES[key], 'kind': 'price', **more}
            print(f'{key}: {len(found[key])} players, {info[key]}')
        except Exception as e:  # a source being down must not stop the others
            before = old and old['sources'].get(key)
            if before and before.get('date'):
                info[key] = before
                found[key] = {p['id']: p[key] for p in old['players'] if key in p}
                print(f'{key}: kept the numbers from {before["date"]} ({e})')
            else:
                info[key] = {'name': NAMES[key], 'kind': 'price', 'date': None}
                print(f'{key}: not available ({e})')

    run('sleeper', lambda: sleeper(season, people))
    if len(people) < 500:
        sys.exit('Sleeper did not return its player list, so the old file stays.')
    names = {}
    for p in people.values():
        k = (norm(p['name']), p['pos'])
        # Two players can share a name: prefer the one people are drafting.
        if k not in names or (p['id'] in found.get('sleeper', {}) and names[k] not in found.get('sleeper', {})):
            names[k] = p['id']
    ids = []
    try:
        ids = list(csv.DictReader(io.StringIO(get(OPEN_DATA + 'db_playerids.csv'))))
    except Exception as e:
        print(f'id table not available, matching by name ({e})')
    table = lambda col: {r[col]: r['sleeper_id'] for r in ids if r[col] not in ('', 'NA') and r['sleeper_id'] in people}
    run('experts', lambda: experts(season, table('fantasypros_id') if ids else {}, names))
    run('ffc', lambda: ffc(season, names))
    run('espn', lambda: espn(season, table('espn_id') if ids else {}, names))
    # Between seasons nobody has prices yet, and without prices there is no advice to give.
    if not any(info[k]['date'] for k in ('sleeper', 'ffc', 'espn')):
        sys.exit(f'No {season} prices yet, so the old file stays.')
    try:
        stats = last_season(season)
    except Exception as e:
        stats = {p['id']: p['last'] for p in old['players'] if 'last' in p} if old else {}
        print(f'last season: kept the old numbers ({e})')

    def best(pid):
        vals = [v for v in (found.get('sleeper', {}).get(pid) or []) if v]
        for key, cut in (('experts', 2), ('ffc', 4), ('espn', 3)):
            vals += [v for v in (found.get(key, {}).get(pid) or [])[:cut] if v]
        return min(vals, default=999)
    ranked = sorted((pid for pid in people if best(pid) < 999), key=best)
    players = []
    # Every kicker and defense with a price stays, whatever the cut-off for the others.
    for pid in [p for i, p in enumerate(ranked) if i < KEEP or people[p]['pos'] in ('K', 'DEF')]:
        row = {k: v for k, v in people[pid].items() if v is not None}
        for key in ('sleeper', 'experts', 'ffc', 'espn'):
            if pid in found.get(key, {}):
                row[key] = found[key][pid]
        if pid in stats:
            row['last'] = stats[pid]
        players.append(row)
    try:
        more = starters(players, people)
        players += [{k: v for k, v in p.items() if v is not None} for p in more]
        print('added from depth charts:', ', '.join(f"{p['name']} ({p['team']} {p['pos']})" for p in more) or 'nobody')
    except Exception as e:
        print(f'depth charts not available ({e})')

    # ESPN's player number, which is also the name of the player's photo there.
    pics = {r['sleeper_id']: r['espn_id'] for r in ids if r['espn_id'] not in ('', 'NA')} or {p['id']: p['pic'] for p in last.get('players', []) if 'pic' in p}
    for p in players:
        if p['id'] in pics:
            p['pic'] = pics[p['id']]
    try:
        clubs, power = strength()
        print(f"fpi: {', '.join(list(clubs)[:5])} on top, {power}")
    except Exception as e:
        clubs, power = last.get('clubs') or {}, last.get('power')
        print(f'fpi: kept the old order ({e})')

    count = sum(1 for p in players if p['pos'] not in ('K', 'DEF'))
    if count < 200:
        sys.exit(f'Only {count} players found, so the old file stays.')
    doc = {'season': season, 'built': datetime.now(timezone.utc).date().isoformat(), 'sources': info, 'power': power, 'clubs': clubs}
    text = json.dumps(doc, ensure_ascii=False)[:-1] + ', "players": [\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in players) + '\n]}\n'
    json.loads(text)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'w') as f:
        f.write(text)
    print(f'{len(players)} players for {season}, {len(text) // 1024} KB')


if __name__ == '__main__':
    main()
