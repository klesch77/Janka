"""Платные таблицы (решение автора 05.12.2026): реестр data/tablicy.json для сервера.

Таблица — один раздел: крещения, браки, погребения (обыски, присоединения) храма, список прихожан одного года
или документ (ревизия, инвентарь, перепись…). Цена (pr) — 1/5 начисления за загрузку: строки/15 вручную, строки/50 ИИ
(не меньше 1; решение автора 05.12.2026); все метрические разделы храма вместе — сумма −25 % (за купленные разделы — зачёт). Покупка одна на человека — потом бесплатно, Excel и txt для ИИ.
Бесплатно: приславшие, держатели мест, великий князь (проверяет сервер).
Плата — приславшим (поровну); нет приславших — Janka; держатели получают долю по налогу (2 / 1 / 0,5 %) сами.

Запись: id → {k: p|l|d, t: {ru,be,en} заголовок, s: {ru,be,en} раздел, n: строк, csv, sheet, pre: начало ID,
year, place: p:/v: для долей, to: [uid получателей], b: ключ набора храма (только метрики)}.
Публикации Е. К. Анищенко (ani-…) не продаются. Запускается из added.py.
"""
import collections, csv, glob, json, os, re

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
JANKA = 'M0fc9tsXfKdE1h4x5zlXLitss4X2'
SEC = {'kreshchenija': ('k', 'Крещения', 'Хрышчэнні', 'Baptisms'), 'braki': ('b', 'Браки', 'Шлюбы', 'Marriages'),
       'pogrebenija': ('d', 'Погребения', 'Пахаванні', 'Burials'), 'obyski': ('o', 'Брачные обыски', 'Шлюбныя вобыскі', 'Marriage inquiries'),
       'prisoedinenija': ('j', 'Присоединения', 'Далучэнні', 'Conversions'), 'rozhdenija': ('r', 'Рождения', 'Нараджэнні', 'Births')}
L3 = lambda ru, be, en: {'ru': ru, 'be': be, 'en': en}


def rows_of(path):
    try:
        with open(R + path, encoding='utf-8') as f: return list(csv.DictReader(f))
    except Exception: return None


def prefix(rows):
    c = collections.Counter(m.group(1) for m in (re.match(r'^(.*?)\d+$', str(r.get('ID') or '')) for r in rows) if m)
    return c.most_common(1)[0][0] if c else ''


def uids(ss, sec=None):
    out = [s['uid'] for s in ss or [] if s.get('uid') and (sec is None or s.get('sec') == sec)]
    return list(dict.fromkeys(out)) or [JANKA]


AIRX = re.compile(r'помощью ИИ|дапамогай ШІ|with AI|ИИ-индекс|сделан ИИ')


def cena(rows, n, text):
    """цена (решение автора 05.12.2026): 1/5 начисления за загрузку — строки/3 вручную, строки/10 ИИ → n/15 или n/50, не меньше 1.
    Вручную — если в CSV «Проверено = да» у большинства строк; иначе ИИ, если в описании сказано «с помощью ИИ»; иначе (старые индексы) — вручную."""
    rs = rows or []
    if rs and 'Проверено' in rs[0] and sum(1 for r in rs if str(r.get('Проверено') or '').strip().lower() in ('да', 'yes', '1', '✓')) * 2 >= len(rs): ai = False
    else: ai = bool(AIRX.search(json.dumps(text or '', ensure_ascii=False)))
    return max(1, n // (50 if ai else 15)), ai


T = {}
ST = {x['id']: x.get('stats') or {} for x in json.load(open(R + 'data/places.json', encoding='utf-8'))}
SK = {'kreshchenija': 'b', 'braki': 'm', 'pogrebenija': 'd'}   # stats храма: крещения b, браки m, погребения d
for f in sorted(glob.glob(R + 'data/parishes/*.json')):
    p = json.load(open(f, encoding='utf-8')); pid = p['id']; nm = p.get('name') or {}
    rec = p.get('records') if isinstance(p.get('records'), dict) else {}
    for key, path in rec.items():
        if key not in SEC or not isinstance(path, str): continue
        rs = rows_of(path)
        n = len(rs or []) if not p.get('sheet') else max(len(rs or []), int(ST.get(pid, {}).get(SK.get(key), 0) or 0))   # храм с таблицей: строки и на сервере
        if not n: continue
        k, ru, be, en = SEC[key]
        pr, ai = cena(rs, n, p.get('description'))
        T[f'p:{pid}:{k}'] = {'pr': pr, 'ai': ai, 'sec': key, 'k': 'p', 't': nm, 's': L3(ru, be, en), 'n': n, 'csv': path, 'sheet': p.get('sheet') or '', 'pre': prefix(rs or []),
                             'place': 'p:' + pid, 'to': uids(p.get('senders'), 'records'), 'b': 'p:' + pid}
    for i, l in enumerate(p.get('lists') or []):
        rs = rows_of(l.get('csv') or '')
        if not rs: continue
        y = str(l.get('year') or '')
        lab = {k: f'{v} {y}'.strip() for k, v in l['label'].items()} if isinstance(l.get('label'), dict) else L3(f'Список прихожан {y}', f'Спіс парафіян {y}', f'Parishioners {y}')
        pr, ai = cena(rs, len(rs), [l.get('description'), l.get('note'), l.get('label'), p.get('description')])
        T[f'l:{pid}:{y or i}'] = {'pr': pr, 'ai': ai, 'k': 'l', 't': nm, 's': lab, 'n': len(rs), 'csv': l['csv'], 'sheet': p.get('sheet') if l.get('sheet') and not l.get('local') else '',
                                  'pre': prefix(rs), 'year': y, 'place': 'p:' + pid, 'to': uids(p.get('senders'), 'lists')}
for f in sorted(glob.glob(R + 'data/docs/meta/*.json')):
    m = json.load(open(f, encoding='utf-8'))
    if m['id'].startswith('ani-'): continue
    path = (m.get('csv') or {}).get('zhiteli') or (m.get('csv') or {}).get('zapisi')
    rs = rows_of(path or '')
    if not rs: continue
    y = str((m.get('filter') or {}).get('year') or '')
    if y and rs and 'Год' in rs[0]: rs = [r for r in rs if str(r.get('Год')) == y]
    if not rs: continue
    pl = (m.get('places') or [{}])[0].get('id')
    pr, ai = cena(rs, len(rs), m.get('description'))
    T['d:' + m['id']] = {'pr': pr, 'ai': ai, 'k': 'd', 't': m.get('title') or {}, 's': L3(str(m.get('year') or ''), str(m.get('year') or ''), str(m.get('year') or '')), 'n': len(rs),
                         'csv': path, 'sheet': m.get('sheet') or '', 'pre': prefix(rs), 'year': y, 'place': ('v:' + pl) if pl else '',
                         'to': list(dict.fromkeys(m.get('owners') or [])) or uids((m.get('senders') or []))}
json.dump(T, open(R + 'data/tablicy.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
print('tablicy:', len(T), collections.Counter(v['k'] for v in T.values()))
