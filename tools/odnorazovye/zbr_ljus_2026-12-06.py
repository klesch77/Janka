"""Дело о люстрации казённого имения Збироги (НИАБ в Гродно, 31-2-2529), 06.12.2026: входы шаблона РС за 1859 (сведения, л. 3)
и ок. 1868 (именной список домохозяев, л. 35–38) + выкупной акт (л. 19) — в «Хозяйство» глав дворов. Данные — zbr_ljus_dannye.py.
Запуск: python3 tools/odnorazovye/zbr_ljus_2026-12-06.py vhod   → /tmp/zbr/zbr-1859.xlsx, /tmp/zbr/zbr-1868.xlsx
        python3 tools/odnorazovye/zbr_ljus_2026-12-06.py posle  → «Пометки» в zhiteli.csv, листы «л.», описание источников"""
import csv, io, json, os, sys, re
import openpyxl
R = '/home/claude/janka'; sys.path.insert(0, os.path.join(R, 'tools')); sys.path.insert(0, os.path.join(R, 'tools', 'odnorazovye'))
from orfografija import sovr
from zbr_ljus_dannye import L, S59, VYKUP, VYKUP_NAME

def vhod():
    os.makedirs('/tmp/zbr', exist_ok=True)
    wb = openpyxl.Workbook(); ws = wb.active
    ws.append(['Населённый пункт', 'Имение', 'Двор', 'Фамилия', 'Имя', 'Родство', 'Лист', 'Хозяйство'])
    for np, n, cat, f, nm, rel, hoz in S59: ws.append([np, cat, n, sovr(f), sovr(nm), sovr(rel), '3', hoz])
    wb.save('/tmp/zbr/zbr-1859.xlsx')
    wb = openpyxl.Workbook(); ws = wb.active
    ws.append(['Населённый пункт', 'Имение', 'Двор', 'Прежн. № (№ сказок)', 'Фамилия', 'Имя', 'Родство', 'Лета последней ревизии', 'Лет ныне', 'Выбыл', 'Лист', 'Хозяйство'])
    n = 0; done = set()
    for x in L:
        if not x['np']: continue
        head = x['dvor'] in VYKUP and x['dvor'] not in done and x['name'] == VYKUP_NAME[x['dvor']].split()[0].replace('Іо', 'Іо')   # глава двора в выкупном акте — по имени
        if head: done.add(x['dvor'])
        nm = ' '.join(t for t in [sovr(x['name']), sovr(x['otch'])] if t)
        ws.append([x['np'], sovr(x['cat']), x['dvor'], x['sk'], sovr(x['fam']), nm, sovr(x['rel']), x['a1'], x['a2'], sovr(x['out']), x['list'],
                   ('Выкупной акт (л. 19): ' + VYKUP[x['dvor']]) if head else '']); n += 1
    wb.save('/tmp/zbr/zbr-1868.xlsx'); print('1859:', len(S59), ' 1868:', n)

def posle():
    """«Пометки» (пометки документа: родился после ревизии, прибыла, в отлучке…) — колонкой перед «Листом»; лист — «35об» как есть."""
    p = os.path.join(R, 'data/docs/zbr-ljus/zhiteli.csv'); rows = list(csv.DictReader(open(p, encoding='utf-8')))
    H = list(rows[0].keys())
    if 'Пометки' not in H: H.insert(H.index('Лист'), 'Пометки')
    pm = [sovr(x['pm']) for x in L if x['np']]
    r68 = [r for r in rows if r['Ревизия'] == '1868']; assert len(r68) == len(pm), (len(r68), len(pm))
    for r, t in zip(r68, pm): r['Пометки'] = t
    for r in rows: r.setdefault('Пометки', r.get('Пометки') or '')
    # пол: шаблон РС берёт его по родству, иначе по окончанию имени — «Фекла» и имена с «(?)» выходят мужскими; правим по имени
    def pol(r):
        rel = r['Родство'].lower()
        if re.search(r'жена|дочь|дочер|доч\.|сестр|мать|свояченица|вдова', rel): return 'Ж'
        if re.search(r'сын|брат|дядя|приемыш|родственник|племян', rel): return 'М'
        n = re.sub(r'\(\?\)', '', r['Имя']).strip()
        if n in ('Кузьма', 'Фома', 'Данило', 'Кирило'): return 'М'
        return 'Ж' if re.search(r'[ая]$', n) else 'М'
    fixed = 0
    for r in rows:
        s_ = pol(r)
        if s_ != r['Пол']: fixed += 1; r['Пол'] = s_
    print('пол поправлен', fixed)
    s = io.StringIO(); w = csv.DictWriter(s, H, lineterminator='\n'); w.writeheader(); w.writerows(rows); open(p, 'w', encoding='utf-8', newline='').write(s.getvalue())
    print('пометок', sum(1 for t in pm if t))
    # итоги и счётчики мест — по исправленному полу
    ip = os.path.join(R, 'data/docs/zbr-ljus/itogi.csv'); it = list(csv.DictReader(open(ip, encoding='utf-8')))
    pres = lambda x: x['Лет ныне'] and not x['Выбыл']
    for t in it:
        rs = [x for x in rows if x['Ревизия'] == t['Ревизия'] and x['Населённый пункт'] == t['Населённый пункт']]
        t['М'] = sum(1 for x in rs if pres(x) and x['Пол'] == 'М'); t['Ж'] = sum(1 for x in rs if pres(x) and x['Пол'] == 'Ж')
        if t['Ревизия'] == '1868': t['Итог в сказке'] = 'итоги каждой семьи на листах'; t['Сходится с индексом'] = 'да, по всем семьям'
    s = io.StringIO(); w = csv.DictWriter(s, list(it[0].keys()), lineterminator='\n'); w.writeheader(); w.writerows(it); open(ip, 'w', encoding='utf-8', newline='').write(s.getvalue())
    vp = os.path.join(R, 'data/villages.json'); V = json.load(open(vp, encoding='utf-8'))
    NP = {'charytony-zbirohauskaja': 'Харитоны', 'valoski-zbirohauskaja': 'Волоски'}
    for v in V:
        if v['id'] in NP:
            for rv in v.get('revisions', []):
                if rv['key'].startswith('zbr-ljus-'):
                    y = rv['key'].rsplit('-', 1)[1]; rs = [x for x in rows if x['Ревизия'] == y and x['Населённый пункт'] == NP[v['id']]]
                    rv['m'] = sum(1 for x in rs if x['Пол'] == 'М'); rv['f'] = sum(1 for x in rs if x['Пол'] == 'Ж')
                    rv['label'] = {'1859': {'ru': 'сведения 1859', 'be': 'звесткі 1859', 'en': 'records 1859'}, '1868': {'ru': 'список ок. 1868', 'be': 'спіс каля 1868', 'en': 'list c. 1868'}}[y]
            for d in [os.path.join(R, 'data/villages', v['id'] + '.json')]:
                j = json.load(open(d, encoding='utf-8'))
                for doc in j['docs']:
                    if doc['key'].startswith('zbr-ljus-'): doc['leavesWord'] = {'ru': 'л.', 'be': 'арк.', 'en': 'ff.'}
                json.dump(j, open(d, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(V, open(vp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)



def bez_mesta():
    """28 строк, где селение на листе не указано (л. 41 — семьи 24–27; л. 35 — конец семьи с л. 34): решение Артёма 06.12.2026 —
    «деревня не определена», только на странице документа, ни к какой деревне не привязывать. Дописываются в конец 1868 года."""
    p = os.path.join(R, 'data/docs/zbr-ljus/zhiteli.csv'); rows = list(csv.DictReader(open(p, encoding='utf-8'))); H = list(rows[0].keys())
    rows = [r for r in rows if r['Населённый пункт'] != 'деревня не определена']
    n0 = sum(1 for r in rows if r['Ревизия'] == '1868'); k = 0
    for x in L:
        if x['np']: continue
        k += 1; nm = sovr(x['name']); a1, a2 = x['a1'], x['a2']
        born = str(1868 - int(a2)) if a2.isdigit() else (str(1858 - int(a1)) if a1.isdigit() else '')
        r = {h: '' for h in H}
        r.update({'ID': f'ZBR-R1868-{n0 + k:04d}', 'Ревизия': '1868', 'Год': '1868', '№': str(k), 'Населённый пункт': 'деревня не определена',
                  'Категория': ' · '.join(t for t in [sovr(x['cat']) or 'конец семьи с л. 34 (селение и фамилия — на л. 34, его нет)', 'деревня не определена'] if t),
                  'Двор': x['dvor'], 'Прежн. №': x['sk'], 'Фамилия (как в сказке)': sovr(x['fam']), 'Фамилия (норм.)': sovr(x['fam']), 'Имя': nm, 'Отчество': sovr(x['otch']),
                  'Родство': sovr(x['rel']), 'Лет прежн.': a1, 'Выбыл': sovr(x['out']), 'Лет ныне': a2, 'Год рожд. (расч.)': born, 'Пометки': sovr(x['pm']), 'Лист': x['list']})
        rel = r['Родство'].lower(); n = re.sub(r'\(\?\)', '', nm).strip()
        r['Пол'] = 'Ж' if re.search(r'жена|дочь|дочер|доч\.|сестр|мать', rel) else 'М' if re.search(r'сын|брат|дядя', rel) else ('М' if n in ('Кузьма', 'Данило', 'Кирило') or not re.search(r'[ая]$', n) else 'Ж')
        rows.append(r)
    s = io.StringIO(); w = csv.DictWriter(s, H, lineterminator='\n'); w.writeheader(); w.writerows(rows); open(p, 'w', encoding='utf-8', newline='').write(s.getvalue())
    print('дописано без места', k)

{'vhod': vhod, 'posle': posle, 'bez_mesta': bez_mesta}[sys.argv[1]]()
