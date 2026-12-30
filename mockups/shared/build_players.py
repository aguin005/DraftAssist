"""Turns DynastyProcess open data into the small player file the mocks use.

usage: build_players.py db_fpecr_latest.csv values-players.csv players.js
Source: https://github.com/dynastyprocess/data (files/ folder)
"""
import csv, json, sys

ecr, vals, out = sys.argv[1:4]
year = {r['fp_id']: r['draft_year'] for r in csv.DictReader(open(vals))}
rows = [r for r in csv.DictReader(open(ecr)) if r['page_type'] == 'dynasty-overall' and r['pos'] in ('QB', 'RB', 'WR', 'TE')]
rows.sort(key=lambda r: float(r['ecr']))
res = [[r['player'], r['pos'], r['tm'], float(r['sd']), int(r['best']), int(r['worst']), int(year[r['id']]) if year.get(r['id'], '').isdigit() else 0] for r in rows[:240]]
with open(out, 'w') as f:
    f.write('// Sample player pool for the mocks: FantasyPros expert consensus (dynasty), via DynastyProcess open data.\n')
    f.write('// https://github.com/dynastyprocess/data\n')
    f.write('// [name, position, team, spread between experts, best rank, worst rank, NFL draft year]\n')
    f.write(f"const PLAYERS_DATE = '{rows[0]['scrape_date']}';\nconst PLAYERS = [\n" + ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in res) + '\n];\n')
print(len(res), rows[0]['scrape_date'])
