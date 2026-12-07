#!/usr/bin/env python3
"""Ревизские сказки 1795 Данюшевской и Кобыльникской парафий (LVIA 515-15-41) — доводка после rs_import (07.12.2026).
Первая РС «одно архивное дело = один документ» (решение Артёма 07.12.2026): все 107 мест берут строки из data/docs/dan-rev/zhiteli.csv.

  python3 tools/zagruzka.py vnesti ФАЙЛ --vid rs --cfg tools/rs/dan-rev.json --sender … --uid … --ai "Claude Opus 5.5"
  python3 tools/odnorazovye/dan_rev_2026-12-07.py ФАЙЛ

1. Пол — по имени (польские имена на -a — женские; rs_import узнаёт только кириллицу). Итог сходится с листом «Источники»: м. 2938, ж. 2925.
2. «Пометки» (кадр, сословие, пометки индексатора) — колонкой перед «Лист» → подсказка у имени. «Сверка: погребения Кобыльника» — рабочая, не вносится.
3. Документ: листы — «л.»; регион — с губернией; места без волости 1909 — только уезд (по документу — Свенцянский).
4. Находки — с листа «Находки» (tools/odnorazovye/dan_rev_nachodki.py) — у своих мест.
5. Счётчики м./ж. в villages.json и itogi.csv — заново."""
import csv, collections, json, os, re, sys
import openpyxl

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda *a: os.path.join(R, *a)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dan_rev_nachodki import F

KEY, DK = 'dan-rev', 'dan-rev-1795'
CODE = 'LVIA, ф. 515, оп. 15, д. 41'
C = json.load(open(P('tools/rs', KEY + '.json'), encoding='utf-8'))
PL = {p['id']: p for p in C['places']}

# --- 1–2. zhiteli.csv
wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
grid = list(wb.worksheets[0].iter_rows(values_only=True)); H = [str(h or '').strip() for h in grid[0]]
iF, iN, iM = H.index('Фамилия'), H.index('Имя, отчество'), H.index('Пометки')
S = lambda v: '' if v is None else re.sub(r'\.0$', '', str(v)).strip()
src = [r for r in grid[1:] if sum(1 for x in r if x not in (None, '')) >= 2]
zp = P('data/docs', KEY, 'zhiteli.csv')
rows = list(csv.DictReader(open(zp, encoding='utf-8')))
assert len(rows) == len(src), (len(rows), len(src))
MALE_A = {'Kuźma', 'Kuzma', 'Kozma', 'Kosma', 'Barnaba', 'Bonawentura', 'Jarema', 'Sawa', 'Saba', 'Foma', 'Nikita', 'Ilja', 'Łuka', 'Mina', 'Zosima', 'Władyka'}
FEM_NO_A = {'Auchimi'}   # «невестка» — так в сказке
head = [h for h in rows[0].keys() if h != 'Пометки']; head.insert(head.index('Лист'), 'Пометки')
for x, r in zip(rows, src):
    assert x['Фамилия (как в сказке)'] == S(r[iF]) and (x['Имя'] + (' ' + x['Отчество'] if x['Отчество'] else '')) == S(r[iN]), x['ID']
    n = re.sub(r'[^\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ]', '', x['Имя'])
    if n in FEM_NO_A: x['Пол'] = 'Ж'
    elif n and n not in MALE_A: x['Пол'] = 'Ж' if n.lower().endswith('a') else 'М'
    elif n in MALE_A: x['Пол'] = 'М'
    x['Пометки'] = S(r[iM])
with open(zp, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, head); w.writeheader(); w.writerows(rows)
sx = collections.Counter(x['Пол'] for x in rows)

# --- 5. итоги и счётчики
by = collections.defaultdict(list)
for x in rows: by[x['Населённый пункт']].append(x)
ip = P('data/docs', KEY, 'itogi.csv'); it = list(csv.DictReader(open(ip, encoding='utf-8')))
present = lambda x: x['Лет ныне'] and not x['Выбыл']
for t in it:
    rs = by[t['Населённый пункт']]
    t['М'] = sum(1 for x in rs if present(x) and x['Пол'] == 'М'); t['Ж'] = sum(1 for x in rs if present(x) and x['Пол'] == 'Ж')
with open(ip, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, list(it[0].keys())); w.writeheader(); w.writerows(it)

# --- 3–4. места
U = json.load(open(P('data/spravochnik/uezdy.json'), encoding='utf-8')); VOLS = json.load(open(P('data/spravochnik/volosti.json'), encoding='utf-8'))
def region(p):
    if p.get('noVolost'):
        u = U['sviencianski']; return {l: f"{u[l]}, {u['gub'][l]}" for l in ('ru', 'be', 'en')}
    w = VOLS[p['volost']]; u = U[w['uezd']]; return {l: f"{w[l]}, {u[l]}, {u['gub'][l]}" for l in ('ru', 'be', 'en')}
FD = collections.defaultdict(list)
for ids, leaf, kadr, tag, text in F:
    for i in ids:
        assert i in PL, i
        FD[i].append({'kind': 'fact', 'date': '1795', 'source': f'{CODE}, л. {leaf} (кадр {kadr})', 'tag': dict(zip(('ru', 'be', 'en'), tag)),
                      'text': dict(zip(('ru', 'be', 'en'), text)), 'long': {'ru': '', 'be': '', 'en': ''}})
VP = P('data/villages.json'); V = json.load(open(VP, encoding='utf-8'))
for v in V:
    if v['id'] not in PL: continue
    p = PL[v['id']]
    for rev in v.get('revisions', []):
        if rev.get('key') == DK:
            rs = by[p['ru']]; rev['m'] = sum(1 for x in rs if x['Пол'] == 'М'); rev['f'] = sum(1 for x in rs if x['Пол'] == 'Ж')
    if v['id'] != 'hiryny': v['region'] = region(p)
    vf = P('data/villages', v['id'] + '.json'); j = json.load(open(vf, encoding='utf-8'))
    if v['id'] != 'hiryny': j['region'] = v['region']
    for d in j['docs']:
        if d['key'] == DK:
            d['leavesWord'] = {'ru': 'л.', 'be': 'арк.', 'en': 'f.'}
            d['finds'] = FD.get(v['id'], [])
    json.dump(j, open(vf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(V, open(VP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{DK}: строк {len(rows)}, м. {sx["М"]}, ж. {sx["Ж"]}; пометок {sum(1 for x in rows if x["Пометки"])}; находок {len(F)} у {len(FD)} мест')
