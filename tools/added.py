"""Блок «Недавно добавлено» на главной: data/added.json строится сам из данных сайта.
Запускать перед каждой выкладкой: python3 tools/added.py
Дата появления — из прежнего added.json, иначе дата первого коммита файлов (git), иначе сегодня."""
import json, os, re, glob, subprocess, datetime, collections
short = lambda s: (s or '').split(' (')[0].strip()  # без пояснений в скобках
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
J = lambda p: json.load(open(R + p, encoding='utf-8'))
def list_title(nm, L):
    """строка списка прихожан в «Недавно добавлено» и у Возного; своё название списка (lists[].label) — вместо «список прихожан» (06.12.2026: Дисна — список литовцев)"""
    lb, y = L.get('label') or {}, L.get('year', '')
    low = lambda t: t[:1].lower() + t[1:] if t else t
    return {'ru': f"{nm['ru']} — {low(lb.get('ru')) or 'список прихожан'} {y}", 'be': f"{nm['be']} — {low(lb.get('be')) or 'спіс парафіян'} {y}",
            'en': f"{nm['en']} — {low(lb.get('en')) or 'list of parishioners'}, {y}"}


def first_date(path):
    try:
        out = subprocess.run(['git', '-C', R, 'log', '--diff-filter=A', '--format=%cI', '--', path], capture_output=True, text=True).stdout.split()
        return out[-1] if out else None
    except Exception: return None
old = {x['key']: x for x in (J('data/added.json') if os.path.exists(R + 'data/added.json') else [])}
# поправки дат вестей руками (06.12.2026): data/added.json собирается заново при каждой выкладке и правки в нём не держатся —
# дата здесь главнее; ключ «d:<документ>#<место>» здесь — весть о деревне сборного документа будет, даже если деревня уже учтена
F = J('data/spravochnik/vesti-daty.json') if os.path.exists(R + 'data/spravochnik/vesti-daty.json') else {}
F = {k: v for k, v in F.items() if not k.startswith('_')}
now = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
def num(n): return f'{n:,}'.replace(',', ' ')
def forms(n, ru, be, en):
    k = 0 if n % 10 == 1 and n % 100 != 11 else 1 if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else 2
    return {'ru': f'{num(n)} {ru[k]}', 'be': f'{num(n)} {be[k]}', 'en': f'{num(n)} {en[0 if n == 1 else 1]}'}
REC = (('запись', 'записи', 'записей'), ('запіс', 'запісы', 'запісаў'), ('entry', 'entries'))
PL = (('место', 'места', 'мест'), ('месца', 'месцы', 'месцаў'), ('place', 'places'))
items = []
# приходы: метрические книги и списки прихожан
for p in J('data/places.json'):
    if not p.get('page') or not os.path.exists(R + f"data/parishes/{p['id']}.json"): continue
    d = J(f"data/parishes/{p['id']}.json"); n = sum((p.get('stats') or {}).values()) if p.get('stats') else 0
    nm = d.get('name') or p['name']
    if not n and not d.get('lists'): continue
    metr = n > 0   # есть метрики (n ниже может стать числом людей списка)   # храм без метрик и списков (Погост — только ревизии мест) — строку даёт документ места
    if n:
        if set((d.get('records') or {}).keys()) == {'obyski'}:   # только брачные обыски — отдельный документ
            title = {'ru': f"{nm['ru']} — брачные обыски {p['years']}", 'be': f"{nm['be']} — шлюбныя вобыскі {p['years']}", 'en': f"{nm['en']} — marriage inquiries, {p['years']}"}
        else:
            title = {'ru': f"{nm['ru']} — метрические книги {p['years']}", 'be': f"{nm['be']} — метрычныя кнігі {p['years']}", 'en': f"{nm['en']} — parish registers, {p['years']}"}
    else:
        LS = d.get('lists') or [{}]; L = LS[0]
        if len(LS) > 1:   # храм только со списками, их несколько (Свислочь: ИВ 1869–1878) — одна весть за все, с общим числом записей (07.12.2026)
            tot = 0
            for L_ in LS:
                try: tot += sum(1 for _ in __import__('csv').DictReader(open(R + L_['csv'], encoding='utf-8')))
                except Exception: pass
            ys = [str(x.get('year', '')) for x in LS if x.get('year')]
            lb = ((LS[0].get('label') or {}).get('ru') or '').lower()
            pl = (('исповедные ведомости', 'споведныя ведамасці', 'confession lists') if lb.startswith('исповедн')
                  else ('списки прихожан', 'спісы парафіян', 'lists of parishioners'))
            y = f"{ys[0]}–{ys[-1]}" if ys else ''
            n = tot
            title = {'ru': f"{nm['ru']} — {pl[0]} {y}", 'be': f"{nm['be']} — {pl[1]} {y}", 'en': f"{nm['en']} — {pl[2]}, {y}"}
        else:
            try: n = sum(1 for _ in __import__('csv').DictReader(open(R + L['csv'], encoding='utf-8')))   # по CSV списка (04.12.2026: у храмов без listStats в вестях не было числа душ)
            except Exception: n = (p.get('listStats') or {}).get('people', 0)
            title = list_title(nm, L)
    code = short((d.get('sources') or [{}])[0].get('code', ''))
    cnt = forms(n, *REC)
    items.append({'key': 'p:' + p['id'], 'title': title, 'code': {l: ' · '.join(x for x in [code, cnt[l]] if x) for l in cnt}, 'href': f"prihod.html?p={p['id']}", 'path': f"data/parishes/{p['id']}.json"})
    if metr and d.get('lists'):   # у храма с метриками список прихожан — отдельной строкой; храм только со списком — одна строка (03.12.2026: Орша)   # у храма с метриками список прихожан — отдельной строкой (03.12.2026: Койданово 1891)
        for L in d['lists']:
            try:
                import csv as _c
                k = sum(1 for _ in _c.DictReader(open(R + L['csv'], encoding='utf-8')))
            except Exception: k = 0
            src = next((s for s in d.get('sources') or [] if 'прихож' in str(s.get('records', ''))), {})
            c2 = forms(k, *REC)
            items.append({'key': f"p:{p['id']}#list-{L['year']}",
                          'title': list_title(nm, L),
                          'code': {l: ' · '.join(x for x in [short(src.get('code', '')), c2[l]] if x) for l in c2}, 'href': f"prihod.html?p={p['id']}", 'path': L['csv']})
# дела о переходе без мест (только приходы, напр. «Ракаў Архіў» 1905, 03.12.2026) — строкой храма, куда переходили: «p:<храм>#conv-<ключ>»
import csv as _pc
for e in J('data/docs/per/index.json'):
    try: _rows = list(_pc.DictReader(open(R + e['csv'], encoding='utf-8')))
    except Exception: continue
    if any(r.get('Место (id)') for r in _rows): continue   # с местами — в общей строке «Дела о переходе»
    _to = collections.Counter(x for r in _rows for x in (r.get('Приход в (id)') or '').split() if x)
    if not _to: continue
    pid = _to.most_common(1)[0][0]
    try: nm = json.load(open(R + f'data/parishes/{pid}.json', encoding='utf-8'))['name']
    except Exception: continue
    nm = nm if isinstance(nm, dict) else {'ru': nm, 'be': nm, 'en': nm}
    c2 = forms(len(_rows), *REC); kat = e.get('dir') == 'kat'
    items.append({'key': f"p:{pid}#conv-{e['key']}",
                  'title': {'ru': f"{nm['ru']} — " + ('переход в католичество' if kat else 'переход в православие') + f", {e['years']}",
                            'be': f"{nm['be']} — " + ('пераход у каталіцтва' if kat else 'пераход у праваслаўе') + f", {e['years']}",
                            'en': f"{nm['en']} — " + ('conversion to Catholicism' if kat else 'conversion to Orthodoxy') + f", {e['years']}"},
                  'code': {l: ' · '.join(x for x in [short(e['source']['code']), c2[l]] if x) for l in c2}, 'href': f"prihod.html?p={pid}#doc=conv", 'path': e['csv']})
# выписки из дел по нескольким храмам (data/docs/vyp, 04.12.2026) — строкой храма с наибольшим числом строк: «p:<храм>#vyp-<ключ>»
try: _vx = J('data/docs/vyp/index.json')
except Exception: _vx = []
for e in _vx:
    _rows = list(_pc.DictReader(open(R + e['csv'], encoding='utf-8')))
    _c = collections.Counter(x for r in _rows for x in (r.get('Храм (id)') or '').split() if x)
    if not _c: continue
    pid = _c.most_common(1)[0][0]; c2 = forms(len(_rows), *REC)
    items.append({'key': f"p:{pid}#vyp-{e['key']}", 'title': e['title'], 'code': {l: ' · '.join(x for x in [e['shifr'], c2[l]] if x) for l in c2},
                  'href': f"prihod.html?p={pid}#doc=vyp", 'path': e['csv']})
# истории храмов (04.12.2026, решение автора): каждая история из data.history — своя весть «поделились историей»
for p in J('data/places.json'):
    if not p.get('page') or not os.path.exists(R + f"data/parishes/{p['id']}.json"): continue
    d = J(f"data/parishes/{p['id']}.json")
    for h in d.get('history') or []:
        nm = d.get('name') or p['name']
        items.append({'key': f"p:{p['id']}#hist-{h['id']}", 'kind': 'story',
                      'title': {l: f"{nm[l]} — «{h['title'][l].strip('«»“”')}»" for l in ('ru', 'be', 'en')},
                      'code': {l: short(h.get('source', '')) + ' · ' + h.get('date', '') for l in ('ru', 'be', 'en')},
                      'href': f"prihod.html?p={p['id']}#hist-{h['id']}", 'path': f"data/parishes/{p['id']}.json"})
# истории деревень (06.12.2026, решение Артёма): v.history — как у храмов, весть «поделились историей»
for f in sorted(glob.glob(R + 'data/villages/*.json')):
    j = json.load(open(f, encoding='utf-8'))
    for h in j.get('history') or []:
        nm = j['name']
        items.append({'key': f"v:{j['id']}#hist-{h['id']}", 'kind': 'story',
                      'title': {l: f"{nm[l]} — «{h['title'][l].strip('«»“”')}»" for l in ('ru', 'be', 'en')},
                      'code': {l: short(h.get('source', '')) + ' · ' + h.get('date', '') for l in ('ru', 'be', 'en')},
                      'href': f"derevnja.html?v={j['id']}#hist-{h['id']}", 'path': f"data/villages/{j['id']}.json"})
# документы мест: группа = одинаковое название документа (папка data/docs/<ключ>)
V = {v['id']: v for v in J('data/villages.json')}
try: DOCS = {x['id'] for x in J('data/dokumenty.json')}   # страницы документов (tools/dokumenty.py)
except Exception: DOCS = set()
G = collections.OrderedDict()
for f in sorted(glob.glob(R + 'data/villages/*.json')):
    j = json.load(open(f, encoding='utf-8'))
    for d in j.get('docs', []):
        folder = d['csv']['zhiteli'].split('/')[2]
        g = folder if folder in ('ani', 'per') else d['title']['ru']
        e = G.setdefault(g, {'folders': set(), 'title': d['title'], 'years': set(), 'places': {}, 'n': 0, 'code': (d.get('sources') or [{}])[0].get('code', '')})
        e['folders'].add(folder); e['years'].add(str(d['year'])); e.setdefault('keys', set()).add(d['key'])
        rv = next((r for r in V.get(j['id'], {}).get('revisions', []) if r.get('key') == d['key'] or (r.get('key', '').startswith(d['key']) and str(r.get('year')) == str(d['year']))), None)
        k = rv.get('n', 0) if rv and not rv.get('dup') else 0
        if not rv and d.get('sheet'):   # документ из своей Google-таблицы без строки в revisions (02.12.2026): считаем по запасной копии CSV
            try:
                import csv
                rows = list(csv.DictReader(open(R + d['csv']['zhiteli'], encoding='utf-8')))
                flt = d.get('filter') or {}
                k = sum(1 for r in rows if not flt or r.get(flt.get('col', ''), '') in flt.get('vals', []))
            except Exception: k = 0
        e['n'] += k or 0; e['places'][j['id']] = e['places'].get(j['id'], 0) + (k or 0)
        e.setdefault('vcode', {}).setdefault(j['id'], (d.get('sources') or [{}])[0].get('code', ''))   # шифр дела этой деревни — для вести о новой деревне
for g, e in G.items():
    ys = sorted(e['years']); yr = ys[0] if len(ys) == 1 else f'{ys[0]}–{ys[-1]}'
    if g == 'ani':
        # с 02.12.2026 на сайте все документы Анищенко (и без точного места): записи — все строки поиска, документы — все страницы
        import csv as _csv
        _ids = {r['ID']: r['Документ'] for r in _csv.DictReader(open(R + 'data/docs/ani/poisk.csv', encoding='utf-8'))}
        e['n'] = len(_ids); e['docs'] = len(set(_ids.values()))
        title = {'ru': 'Публикации Е. К. Анищенко: инвентари и списки', 'be': 'Публікацыі Я. К. Анішчанкі: інвентары і спісы', 'en': 'Publications by Yevgeny Anishchenko: inventories and lists'}
        href = 'dokument.html?pub=ani'; code = {'ru': 'НИАБ, ЛГИА', 'be': 'НГАБ, ЛДГА', 'en': 'NHAB, LSHA'}
    elif g == 'per':
        title = {'ru': f'Дела о переходе в православие и католичество, {yr}', 'be': f'Справы аб пераходзе ў праваслаўе і каталіцтва, {yr}', 'en': f'Files on conversion to Orthodoxy and Catholicism, {yr}'}
        href = 'derevnja.html?v=' + max(e['places'], key=e['places'].get); code = {'ru': 'НИАБ', 'be': 'НГАБ', 'en': 'NHAB'}
    else:
        t = e['title']; title = {l: f'{short(t[l])}, {yr}' for l in t}
        href = 'derevnja.html?v=' + max(e['places'], key=e['places'].get); code = {l: short(e['code']) for l in t}
        # весть о документе целиком — ссылка на страницу документа, если она есть (решение автора 06.12.2026), а не на одну его деревню
        dk = [k for k in sorted(e.get('keys', ())) if k in DOCS]
        if len(dk) == 1: href = 'dokument.html?d=' + dk[0]
    pl, rc = forms(len(e['places']), *PL), forms(e['n'], *REC)
    dc = forms(e['docs'], ('документ', 'документа', 'документов'), ('дакумент', 'дакументы', 'дакументаў'), ('document', 'documents')) if e.get('docs') else {}
    items.append({'key': 'd:' + g, 'title': title, 'code': {l: ' · '.join(x for x in [code[l], dc.get(l), pl[l], rc[l]] if x) for l in pl}, 'href': href,
                  'path': ['data/docs/' + x for x in sorted(e['folders'])], 'places': sorted(e['places'])})
    # новая деревня в сборном документе (решение Артёма 06.12.2026): людям важно, что обновилась деревня, а не в каком она деле, —
    # своя весть «<деревня> — <документ>» (ключ «d:<документ>#<id места>»), какой бы малой ни была прибавка. Деревни документа
    # помнятся в added.json (places); новый документ целиком — одна весть документа, без вестей по деревням.
    # Церковные документы (метрики, списки прихожан) — по-прежнему: пополнение — весть только при 200+ записях.
    og = old.get('d:' + g)
    if g != 'ani' and og and 'places' in og:
        for vid in sorted(e['places']):
            vk = f'd:{g}#{vid}'
            if vk not in old and vk not in F and vid in og['places']: continue
            vn = (V.get(vid) or {}).get('name') or {}
            if not vn: continue
            t = e['title']; low = lambda x: x[:1].lower() + x[1:] if x else x
            vc = forms(e['places'][vid], *REC)
            items.append({'key': vk, 'title': {l: f"{vn.get(l, vn.get('ru', ''))} — {low(short(t[l]))}, {yr}" for l in t},
                          'code': {l: ' · '.join(x for x in [short(e['vcode'].get(vid) or e['code']), vc[l]] if x) for l in t},
                          'href': 'derevnja.html?v=' + vid, 'path': ['data/docs/' + x for x in sorted(e['folders'])]})
OT = {x['title']['ru']: x for x in old.values()}
CUR = {it['title']['ru'] for it in items}
out = []
for it in items:
    paths = it.pop('path'); paths = paths if isinstance(paths, list) else [paths]
    n = 0 if it.get('kind') == 'story' else int(re.sub(r'\D', '', it['code']['ru'].split(' · ')[-1]) or 0)
    # прежняя весть — сначала по тому же названию, потом по ключу, если её название не забрал другой документ
    # (06.12.2026, Порозово: у храма со списком прихожан появились метрики — ключ «p:<храм>» перешёл к метрикам, список ушёл в
    # «p:<храм>#list-1894» и всплыл новой вестью, а новая вкладка — нет. Теперь новая вкладка храма — новая весть, старая — со старой датой)
    o = OT.get(it['title']['ru']) or (old.get(it['key']) if (old.get(it['key']) or {}).get('title', {}).get('ru') not in CUR else None)
    if o: date = o['date']
    elif old: date = now   # новое в уже собранном списке — сегодня (а не дата первого коммита старого файла)
    else: date = min([d for d in (first_date(p) for p in paths) if d] or [now])
    # большое пополнение (≥ 100 записей; решение автора 01.12) — снова в «Вести» с сегодняшней датой
    if o and o.get('n') and n - o['n'] >= 200: date = now   # обновление документа — весть, если прибавилось 200+ записей (решение автора 03.12.2026)
    if it['key'] in F: date = F[it['key']]
    out.append(dict(it, date=date, n=n))
out.sort(key=lambda x: x['date'], reverse=True)
# у каждого документа должен быть указан, кто прислал (решение автора 05.12.2026: иначе «Возный» пишет «привезено» без имени
# Без подписи — не страшно (вести без имени); выдумывать отправителя нельзя. Новая весть без подписи — просто сообщение в выводе.
def _podpis(x):
    m = re.search(r'derevnja\.html\?v=([^&#]+)', x.get('href', '')); tk = x['key'][2:].split('#')[0] if x['key'].startswith('d:') else ''
    try:
        if m:
            w = json.load(open(R + f'data/villages/{m.group(1)}.json', encoding='utf-8'))
            return any(d.get('senders') and (not tk or (d.get('title') or {}).get('ru', '').startswith(tk)) for d in w.get('docs', []))
        md = re.search(r'dokument\.html\?d=([^&#]+)', x.get('href', ''))   # весть о документе целиком (06.12.2026) — подпись у документа в его местах
        if md:
            for pid in x.get('places') or []:
                f = R + f'data/villages/{pid}.json'
                if os.path.exists(f) and any(d.get('key') == md.group(1) and d.get('senders') for d in json.load(open(f, encoding='utf-8')).get('docs', [])): return True
            return False
        m = re.search(r'prihod\.html\?p=([^&#]+)', x.get('href', ''))
        if m: return bool(json.load(open(R + f'data/parishes/{m.group(1)}.json', encoding='utf-8')).get('senders'))
    except Exception: return True
    return True
_bez = [x['title']['ru'] for x in out if x['date'] == now and not _podpis(x)]
if _bez: print('(для сведения) новые документы без подписи «Индекс прислал» — в «Возном» будут без имени:', '; '.join(_bez))
json.dump(out, open(R + 'data/added.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out)); [print(x['date'][:16], x['title']['ru'], '|', x['code']['ru']) for x in out[:6]]

# указатель документов мест для поиска (один файл вместо ~190 JSON мест)
import subprocess, sys
for t in ('mesta_ruchnye.py', 'poisk_index.py', 'uezdy.py', 'dokumenty.py', 'revizii_svod.py', 'tablicy.py', 'mesta_vybor.py'): subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), t)])
# указатель поиска data/poisk/idx.json — последним (нужны все запасные копии); без Chrome/playwright — пропускаем с предупреждением
# 06.12.2026: указатель больше не хранится в репозитории (перерос 100 МБ — предел GitHub); поиск на сайте строит сервер из своей базы
# (server/poisk/stroit.py). Собирать его здесь нужно только для проверки поиска на своём компьютере (JANKA_LOCAL): JANKA_POISK=1.
try:
    if os.environ.get('JANKA_POISK') != '1': raise RuntimeError('не нужен — поиск строит сервер; для локальной проверки JANKA_POISK=1')
    import playwright  # noqa: F401
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'poisk_build.py')], check=True)
except Exception as e:
    print('указатель поиска не собирается: ' + str(e))
