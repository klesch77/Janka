#!/usr/bin/env python3
"""Единая загрузка присланных документов (02.12.2026): тред запускает скрипт и не читает строки файла в контекст.

  python3 tools/zagruzka.py vnesti ФАЙЛ.xlsx --vid ВИД --sender "Имя на сайте" --uid UID [--sex f] [--ai] [--delo "шифр"] ...
      ВИД и что ещё нужно:
        metriki     церковные: метрические книги (листы крещений/браков/погребений узнаются по названиям) --prihod <храм> [--razdel]
        obyski      церковные: брачные обыски                                                           --prihod <храм>
        prihozhane  церковные: списки прихожан, исповедные ведомости                                    --prihod <храм> --god ГОД
        rs          ревизская сказка (шаблон РС)                                                         --cfg tools/rs/<key>.json
        inv         инвентарь по шаблону РС                                                              --cfg tools/rs/<key>.json
        perepis     другая перепись по шаблону РС                                                        --cfg tools/rs/<key>.json
        sd1926      список домохозяев 1926                                                               --mesto <id> --as "Как в документе"
        sx1925      список хозяйств 1925                                                                 --mesto <id> --as "Как в документе"
        sh1927      школьная перепись 1927 (ведомость учащихся)                                          --mesto <id> --as "Школа" [--razdel Лист]
        sx1925r     сельхозперепись 1925 по району: одно дело = один документ на все деревни             --mesta "Как в деле=<id>" (сколько нужно)
        sx1916r     сельхозперепись 1916 по делу (волости): вход как у sx1925r (23 графы), «Семья и прочее» — графа 5     --mesta … --rajon "<род. п.>" --rajon-ru/-be/-en "<им. п.>"
        p1897       перепись 1897 (обложка формы I + переписные листы формы А)                           --mesto <id> --as "деревня X" [--volost <id>]
      Лист с несколькими деревнями (1925/1926) сначала разбить: tools/razdely.py ФАЙЛ --list Лист --mesto "д. X=<id>".
      Пишет запасную копию, места и описание документа, считает гроши (вручную 1 за 3 уникальные строки, --ai 1 за 10),
      собирает .xlsx для Google-таблицы и /tmp/zagruzka/<ключ>.json: строки для листов «Операции» и «Вести»,
      места для дедичества, папку на Диске и что делать с таблицей. Печатает 3–6 строк.
  python3 tools/zagruzka.py tablica КЛЮЧ ID   — прописать id новой Google-таблицы документу (без «local»)
  python3 tools/zagruzka.py vypusk            — перед выкладкой: новая версия ?v= и var V во всех HTML, version.txt,
                                                tools/added.py (страницы документов, поиск)
Порядок шагов — в памятке проекта claude/pamjatka.md; выкладка — только vylozhit (vypusk сам не запускать)."""
import argparse, csv, datetime, glob, json, os, re, subprocess, sys
import openpyxl

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(R, *a)
T = lambda *a: os.path.join(R, 'tools', *a)
PY = sys.executable


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=R)
    if r.returncode: sys.exit((r.stdout[-1500:] + r.stderr[-1500:]).strip())
    return r.stdout


def find_doc(key):
    for f in sorted(glob.glob(P('data/villages/*.json'))):
        j = json.load(open(f, encoding='utf-8'))
        for d in j.get('docs', []):
            if d['key'] == key: return j, d
    return None, None


def google_xlsx(key, out):
    """Новая Google-таблица документа места в формате сайта — из запасной копии (все ячейки — текст)."""
    v, d = find_doc(key)
    if not d: sys.exit(f'нет документа {key} в data/villages/*.json')
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Как пользоваться'
    rec = str(d.get('year')) if d.get('sheetByYear') else 'Жители'
    for line in [f"{d['title']['ru']} · {d.get('year', '')} — индекс для сайта «Янка | Janka»",
                 'Эта таблица — главная копия данных сайта. Что исправлено здесь, через несколько минут появляется на сайте.', '',
                 'Листы', f'{rec} — записи, как в источнике. Колонку ID не менять: по ней правки от посетителей находят нужную строку. «(?)» — неуверенное чтение.',
                 'Проверено — после сверки записи со сканом поставьте «да».', 'Находки — интересные записи и факты. «Показывать»: да / нет.',
                 'Описание — подзаголовок и описание документа на трёх языках.', 'Источники — архивное дело (одно дело — одна строка), годы, листы, ссылка на сканы.', '',
                 'Правила', 'Не переименовывать листы и не менять заголовки колонок — сайт читает их по названиям.']:
        ws.append([line])
    sheets = [(rec, d['csv']['zhiteli'])] + [(n, d['csv'][k]) for k, n in (('itogi', 'Итоги'), ('familii', 'Фамилии'), ('dvory', 'Дворы'), ('mesta', 'Места')) if d['csv'].get(k)]
    for name, path in sheets:
        w = wb.create_sheet(name[:31]); rows = list(csv.reader(open(P(path), encoding='utf-8')))
        for r in rows: w.append(r)
    w = wb.create_sheet('Находки'); w.append(['ID', 'Показывать', 'Вид', 'Дата', 'Источник', 'Ярлык RU', 'Ярлык BE', 'Ярлык EN', 'Текст RU', 'Текст BE', 'Текст EN', 'Полный текст RU', 'Полный текст BE', 'Полный текст EN'])
    w = wb.create_sheet('Описание'); w.append(['Поле', 'RU', 'BE', 'EN'])
    for k, n in (('subtitle', 'Подзаголовок'), ('description', 'Описание')):
        if d.get(k): w.append([n, d[k].get('ru', ''), d[k].get('be', ''), d[k].get('en', '')])
    w = wb.create_sheet('Источники'); w.append(['Архив, шифр', 'Документ', 'Годы', 'Листы / кадры', 'Записей в индексе', 'Сканы онлайн'])
    for s in d.get('sources', []): w.append([s.get('code', ''), s.get('doc', ''), s.get('years', ''), s.get('leaves', ''), s.get('records', ''), s.get('link', '')])
    for w in wb.worksheets:
        for row in w.iter_rows():
            for c in row: c.number_format = '@'
    os.makedirs(out, exist_ok=True)
    import unicodedata
    en = (v.get('name', {}).get('en') or v['id']).replace('ł', 'l').replace('Ł', 'L')
    name = re.sub(r'[^A-Za-z0-9-]+', '-', unicodedata.normalize('NFKD', en).encode('ascii', 'ignore').decode()).strip('-') + f"-{d.get('year', '')}-dlya-Google"
    xp = os.path.join(out, name + '.xlsx'); wb.save(xp)
    reg = (v.get('region') or {}).get('ru', '')
    return xp, name, reg


def vnesti(a):
    os.makedirs(a.out, exist_ok=True)
    common = ['--sender', a.sender, '--sex', a.sex] + (['--uid', a.uid] if a.uid else [])
    if a.vid in ('metriki', 'obyski', 'prihozhane'):
        if not a.prihod: sys.exit('нужен --prihod <храм>')
        cmd = [PY, T('cerkov_import.py'), a.file, '--prihod', a.prihod, '--vid', a.vid, '--out', a.out] + common
        for k in ('razdel', 'god', 'delo', 'link', 'list'):
            if getattr(a, k): cmd += ['--' + k, getattr(a, k)]
        for x in a.map: cmd += ['--map', x]
        for x in a.skip: cmd += ['--skip', x]
        for x in a.also: cmd += ['--also', x]
        if a.ai: cmd += ['--ai']
        if a.start: cmd += ['--start', str(a.start)]
        o = run(cmd).strip().split('\n'); info = json.loads(o[-1]); colmap = o[0]
        info['google'] = {'mode': 'append', 'sheet': info['sheet'], 'xlsx': info['xlsx'], 'tabs': info.pop('append')}
        dedich = []
    elif a.vid in ('rs', 'inv', 'perepis'):
        if not a.cfg: sys.exit('нужен --cfg tools/rs/<key>.json (места «как в документе» → места сайта)')
        o = run([PY, T('rs_import.py'), a.file, a.cfg, '--vid', a.vid] + common + (['--list', a.list] if a.list else []) + (['--ai'] if a.ai else []) + (['--mesta-ok'] if a.mesta_ok else []) + [y for x in a.also for y in ('--also', x)])
        m = re.search(r'^(\S+): (\d+) строк.*уникальных строк файла (\d+)', o, re.M)
        key, n, u = m.group(1), int(m.group(2)), int(m.group(3))
        dedich = (re.search(r'^дедичество: (.*)$', o, re.M).group(1) or '').split(', ')
        colmap = ''
        info = {'key': key, 'rows': n, 'uniq': u, 'place': dedich[0] if dedich and dedich[0] else '', 'what': {'rs': 'ревизская сказка', 'inv': 'инвентарь', 'perepis': 'перепись'}[a.vid]}
    elif a.vid in ('sd1926', 'sx1925'):
        if not (a.mesto and a.as_): sys.exit('нужны --mesto <id> и --as "Как в документе"')
        cmd = [PY, T('spisok1926.py'), a.file, '--mesto', a.mesto, '--as', a.as_, '--form', a.vid[2:]] + common + (['--delo', a.delo] if a.delo else []) + (['--list', a.list] if a.list else [])
        o = run(cmd); m = re.search(r'^(\S+): (\d+) хозяйств, (\d+) человек', o, re.M)
        key, n = m.group(1), int(m.group(2)); dedich = ['v:' + a.mesto]; colmap = ''
        info = {'key': key, 'rows': n, 'uniq': n, 'place': 'v:' + a.mesto, 'what': 'список хозяйств 1925' if a.vid == 'sx1925' else 'список домохозяев 1926'}
        # дело по району (решение автора 04.12.2026): список с шифром НАРБ сразу ложится в документ дела (tools/sx1925_sobrat.py)
        if re.search(r'ф\.\s*\d+,\s*оп\.\s*\d+,\s*д\.\s*\d+', a.delo or ''):
            frm = a.vid[2:]; sh = '-'.join(re.findall(r'\d+', a.delo.split(',', 1)[1])[:3])
            mp = P('data/docs', 'sd1926r' if frm == '1926' else 'sx1925r', sh + '.json')
            raj = a.rajon or (json.load(open(mp, encoding='utf-8'))['rajon'].get('gen', '') if os.path.exists(mp) else '')
            if not raj: sys.exit(f'дело {a.delo} ещё не заведено — дайте --rajon "Ветринского района Полоцкого округа" (+ --rajon-be/--rajon-en)')
            cmd = [PY, T('sx1925_sobrat.py'), '--form', frm, '--delo', a.delo, '--rajon', raj, '--mesto', a.mesto] + \
                  (['--rajon-be', a.rajon_be] if a.rajon_be else []) + (['--rajon-en', a.rajon_en] if a.rajon_en else [])
            print(run(cmd).strip().split('\n')[-1]); info['key'] = f"{'sd1926' if frm == '1926' else 'sx1925'}-{sh}"
    elif a.vid == 'sh1927':
        if not (a.mesto and a.as_): sys.exit('нужны --mesto <id> и --as "Название школы, как в ведомости"')
        cmd = [PY, T('shkola1927.py'), a.file, '--shkola', f'{a.as_}={a.mesto}'] + common + (['--list', a.razdel] if a.razdel else [])
        o = run(cmd); m = re.search(r'^(\S+): (\d+) учеников, (\d+) уникальных', o, re.M)
        key, n, u = m.group(1), int(m.group(2)), int(m.group(3)); dedich = ['v:' + a.mesto]; colmap = ''
        info = {'key': key, 'rows': n, 'uniq': u, 'place': 'v:' + a.mesto, 'what': 'школьная перепись 1927'}
    elif a.vid in ('sx1925r', 'sx1916r'):   # «Списки крестьянских хозяйств … на 1.01.1925» по району (решение автора 04.12.2026)
        cmd = [PY, T('sx1925_rajon.py'), a.file] + common + (['--delo', a.delo] if a.delo else []) + (['--ai'] if a.ai else []) + (['--form', '1916'] if a.vid == 'sx1916r' else [])
        for x in a.mesta: cmd += ['--mesto', x]
        for k in ('rajon', 'rajon_ru', 'rajon_be', 'rajon_en'):
            if getattr(a, k, ''): cmd += ['--' + k.replace('_', '-'), getattr(a, k)]
        o = run(cmd); m = re.search(r'^(\S+): (\d+) хозяйств, (\d+) новых; мест (\d+)', o, re.M)
        key, n, u = m.group(1), int(m.group(2)), int(m.group(3)); dedich = ['v:' + x.split('=', 1)[1] for x in a.mesta]; colmap = ''
        print(o.strip().split('\n')[-1])
        info = {'key': key, 'rows': n, 'uniq': u, 'place': dedich[0] if dedich else '', 'what': 'сельхозперепись 1916' if a.vid == 'sx1916r' else 'список хозяйств 1925'}
    elif a.vid == 'p1897':
        if not (a.mesto and a.as_): sys.exit('нужны --mesto <id> и --as "Поселение, как в листе"')
        cmd = [PY, T('perepis1897.py'), a.file, '--mesto', a.mesto, '--as', a.as_] + common + (['--delo', a.delo] if a.delo else []) + (['--volost', a.volost] if a.volost else []) + (['--ai'] if a.ai else [])
        o = run(cmd); m = re.search(r'^(\S+): (\d+) человек, (\d+) уникальных', o, re.M)
        key, n, u = m.group(1), int(m.group(2)), int(m.group(3)); dedich = ['v:' + a.mesto]; colmap = ''
        info = {'key': key, 'rows': n, 'uniq': u, 'place': 'v:' + a.mesto, 'what': 'перепись 1897'}
    else: sys.exit('неизвестный --vid')
    if a.vid not in ('metriki', 'obyski', 'prihozhane'):
        xp, name, reg = google_xlsx(info['key'], a.out)
        parts = [x.strip() for x in reg.split(',') if x.strip()]
        info['google'] = {'mode': 'new', 'xlsx': xp, 'title': name, 'folder': parts,
                          'hint': 'папка волости (последняя существующая из списка: губерния → уезд → волость); нет волости — папка губернии'}
    rate = 10 if a.ai else 3
    coins = info['uniq'] // rate
    today = datetime.date.today().isoformat()
    model = a.ai if a.ai and a.ai != 'ИИ' else ''
    why = f"{info['what']} ({('ИИ: ' + model) if model else 'ИИ' if a.ai else 'вручную'}): {info['uniq']} уникальных строк, 1 за {rate}"
    # индекс прислали несколько человек (--also "Имя|uid|f"): гроши и «Строк» поровну, остаток — первым по порядку
    who = [(a.sender, a.uid)] + [tuple((x.split('|') + [''])[:2]) for x in a.also]
    k = len(who); part = lambda tot, i: tot // k + (1 if i < tot % k else 0)
    why_k = why + (f"; прислали вдвоём, поровну" if k == 2 else f"; прислали {k}, поровну" if k > 2 else '')
    ops = [[today, uid.strip(), nm.strip(), part(coins, i), why_k, '', info.get('place', ''), part(info['uniq'], i)] for i, (nm, uid) in enumerate(who)]
    info.update({'coins': coins, 'rate': rate,
                 'operacii': ops[0] if k == 1 else ops,   # H «Строк» — для «Больше всего новых записей» (02.12.2026); при нескольких — список строк
                 'dedich': [x for x in dedich if x],
                 'vesti': [today, 'land', a.uid, ','.join(x for x in dedich if x), '', '', '', ''] if [x for x in dedich if x] else None})
    jp = os.path.join(a.out, info['key'] + '.json')
    json.dump(info, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # начисления и назначения проводит сам сервер после выкладки (04.12.2026): data/operacii/<ключ>-<время>.json, каждый файл — один раз
    opf = operacii_fajl(a, info, ops, who)
    ishodnik(info['key'], [a.file])
    if a.ai: ai_model_v_istochnik(a, model)
    print(f"{info['key']}: {info['rows']} строк ({info['uniq']} уникальных) → {coins} грошей (1 за {rate})")
    if colmap: print(colmap)
    g = info['google']
    print('Google: ' + (f"дописать в таблицу {g['sheet']} листы " + ', '.join(f"{t['sheet']} +{t['rows']} (с {t['first_id']}{', новый лист' if t['newSheet'] else ''}{', в заголовок дописать: ' + ' | '.join(t['newCols']) if t.get('newCols') else ''})" for t in g['tabs']) if g['mode'] == 'append'
                        else f"новая таблица «{g['title']}» в папку {' / '.join(g['folder']) or 'губернии'}") + f" — файл {g['xlsx']}")
    if info['dedich']: print('дедичество (если места свободны): ' + ', '.join(info['dedich']))
    print('гроши и назначения проведёт сервер через ~5 мин после выкладки: ' + os.path.relpath(opf, R) + ' (поправить файл до vylozhit, если нужно)')


def ai_model_v_istochnik(a, model):
    """Какая ИИ читала — в строку источника храма (последнюю, без пометки) и в напоминание (решение Артёма 05.12.2026)."""
    if not model:
        print('!! модель ИИ не указана (--ai Gemini / --ai Claude …) — спросить у Артёма и вписать в источник и описание'); return
    p = os.path.join(R, 'data', 'parishes', a.prihod + '.json') if a.prihod else ''
    if p and os.path.isfile(p):
        s = open(p, encoding='utf-8').read(); d = json.loads(s); src = d.get('sources') or []
        for x in reversed(src):
            if 'ИИ-индекс' not in (x.get('records') or ''):
                x['records'] = ((x.get('records') or '') + f' · ИИ-индекс ({model})').lstrip(' ·'); break
        open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
        print(f'ИИ ({model}) — записано в источник храма; в описании указать «Индекс составлен ИИ ({model})»')
    else:
        print(f'ИИ ({model}): вписать в источник и описание документа вручную («ИИ-индекс ({model})»)')


# кого не назначать калятаром/дедичем (памятка): Артём (Janka) — и всех при его совместных индексах (с Ольгой); Jan Kabay
NE_NAZNACHAT = {'M0fc9tsXfKdE1h4x5zlXLitss4X2', '3xiWjUOjSCfhy2D3j0YLjOeH9dJ3'}


# исходные файлы — в закрытый репозиторий artemray/janka-originaly (решение автора 04.12.2026): клон рядом с репозиторием сайта
ORIG = os.environ.get('JANKA_ORIGINALY') or os.path.join(os.path.dirname(R), 'janka-originaly')


def ishodnik(key, files):
    """Копирует файлы как есть в <ORIG>/ГГГГ-ММ/<ключ>__<имя>; выкладываются командой vylozhit (закрытый репозиторий)."""
    import shutil
    if not os.path.isdir(os.path.join(ORIG, '.git')):
        print('!! исходник НЕ сохранён: нет клона artemray/janka-originaly рядом с репозиторием (add_repo + git clone, см. памятку)'); return []
    d = os.path.join(ORIG, datetime.date.today().strftime('%Y-%m')); os.makedirs(d, exist_ok=True); out = []
    for f in files:
        if not os.path.isfile(f): continue
        if os.path.getsize(f) > 95 * 1024 * 1024: print(f'!! {os.path.basename(f)} больше 95 МБ — в репозиторий не кладётся (сканы не храним)'); continue
        t = os.path.join(d, f"{key}__{os.path.basename(f)}"); shutil.copy2(f, t); out.append(os.path.relpath(t, ORIG))
    if out: print('исходник сохранён (выложится с vylozhit): ' + ', '.join(out))
    return out


def operacii_fajl(a, info, ops, who):
    """data/operacii/<ключ>-<ГГГГММДД-ЧЧММСС>.json: {"key", "credit": [...], "appoint": [...]} — проводит сервер (server/zapis/operacii.js)."""
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    key = f"{info['key']}-{stamp}"
    credit = [{'uid': o[1], 'coins': o[3], 'why': o[4], 'place': o[6], 'rows': o[7]} for o in ops if o[1] and o[3]]
    uids = {u.strip() for _, u in who}
    appoint = []
    if a.naznachat and a.uid and not (uids & NE_NAZNACHAT):
        lands = (['p:' + a.prihod] if a.vid in ('metriki', 'obyski', 'prihozhane') and a.prihod else []) + [x for x in info.get('dedich', []) if x]
        appoint = [{'land': x, 'uid': a.uid} for x in dict.fromkeys(lands)]
    d = {'key': key, 'doc': info['key'], 'credit': credit, 'appoint': appoint}
    os.makedirs(os.path.join(R, 'data', 'operacii'), exist_ok=True)
    f = os.path.join(R, 'data', 'operacii', key + '.json')
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return f


def vylozhit_ishodniki(msg, tr):
    """Закрытый репозиторий исходников: всё новое — одним коммитом (кто-то успел раньше — pull --rebase и повтор)."""
    if not os.path.isdir(os.path.join(ORIG, '.git')): return
    g = lambda *x, ok=False: subprocess.run(['git', '-C', ORIG] + list(x), capture_output=True, text=True)
    if not g('status', '--porcelain').stdout.strip(): return
    g('add', '-A'); g('commit', '-q', '-m', 'Исходники: ' + msg + ('\n\n' + tr if tr else ''))
    for _ in range(3):
        if g('-c', 'push.negotiate=true', 'push', '-q', 'origin', 'HEAD:main').returncode == 0:
            print('исходники выложены: ' + g('log', '--oneline', '-1').stdout.strip()); return
        g('pull', '-q', '--rebase', 'origin', 'main')
    print('!! исходники не выложены — повторить vylozhit')


def tablica(a):
    n = 0
    for f in sorted(glob.glob(P('data/villages/*.json'))):
        s = open(f, encoding='utf-8').read(); j = json.loads(s); ch = False
        for d in j.get('docs', []):
            if d['key'] == a.key: d['sheet'] = a.id; d.pop('local', None); ch = True; n += 1
        if ch: open(f, 'w', encoding='utf-8').write(json.dumps(j, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
    pj = P('data/parishes', a.key + '.json')
    if not n and os.path.exists(pj):
        s = open(pj, encoding='utf-8').read(); j = json.loads(s); j['sheet'] = a.id; n = 1
        open(pj, 'w', encoding='utf-8').write(json.dumps(j, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
    print(f'{a.key}: таблица {a.id} прописана в {n} местах' if n else f'документ {a.key} не найден')


def vypusk(a):
    old = open(P('version.txt'), encoding='utf-8').read().strip()
    day = datetime.date.today().strftime('%Y%m%d')
    if old.startswith(day):
        suf = old[len(day):] or ''
        nxt = (suf[:-1] + chr(ord(suf[-1]) + 1)) if suf and suf[-1] < 'z' else suf + 'a'
        new = day + nxt
    else: new = day + 'a'
    n = 0
    for f in glob.glob(P('*.html')):
        s = open(f, encoding='utf-8').read(); t = re.sub(r'\?v=\d{8}[a-z]*', '?v=' + new, s); t = re.sub(r"var V='[^']*'", f"var V='{new}'", t)
        if t != s: open(f, 'w', encoding='utf-8').write(t); n += 1
    open(P('version.txt'), 'w', encoding='utf-8').write(new + '\n')
    o = run([PY, T('added.py')])
    warn = [l for l in o.split('\n') if 'ВНИМАНИЕ' in l]
    print(f'версия {old} → {new} ({n} HTML); added.py, dokumenty, поиск — готово' + ('; ' + ' '.join(warn) if warn else ''))


# ---------- выкладка из нескольких чатов сразу (03.12.2026) ----------
# Чат работает без своих коммитов и не запускает vypusk сам: всё лежит незакоммиченным, «vylozhit» делает остальное.
# Свои изменения откладываются (stash), берётся свежий main, свои изменения ложатся сверху:
#   data/places.json и справочники-словари — по записям (свои id/ключи поверх чужих), остальное — заплаткой (3-way);
# потом vypusk (версия, поиск, «Недавно добавлено», уезды), commit, push. Успел выложить другой чат — повтор.
MERGE_LIST = {'data/places.json': 'id'}                      # список записей с id
MERGE_DICT = ['data/spravochnik/prihod-uezd.json']           # словари: ключ → значение
GEN = re.compile(r'^(data/poisk/|version\.txt$|data/added\.json$|data/uezd-map\.json$|data/schetchik\.json$|data/dokumenty\.json$|data/otpraviteli\.json$|data/docs/meta/)')


def git(*a, ok=False):
    r = subprocess.run(['git'] + list(a), capture_output=True, text=True, cwd=R)
    if r.returncode and not ok: sys.exit('git ' + ' '.join(a[:3]) + ': ' + (r.stderr or r.stdout).strip()[-800:])
    return r


def jload(txt): return json.loads(txt) if txt.strip() else None


def jdump(path, obj):
    old = open(P(path), encoding='utf-8').read()
    open(P(path), 'w', encoding='utf-8').write(json.dumps(obj, ensure_ascii=False, indent=1) + ('\n' if old.endswith('\n') else ''))


# ---------- очередь выкладки (06.12.2026) ----------
# Выпуск (поиск, «Недавно добавлено») собирается несколько минут; за это время другой чат успевал выложить своё,
# GitHub отклонял выпуск, и всё начиналось заново (бывало 5 попыток подряд впустую). Теперь выкладывают по очереди:
# замок — ветка vylozhit-lock на GitHub: «занято» (vylozhit-lock …) или «свободно» (vylozhit-free). Взять — push с
# --force-with-lease на то значение, которое видели (атомарно: из двух успеет один); отпустить — вернуть «свободно».
# Удалять ветки прокси не даёт, поэтому замок не удаляется, а переписывается. Замок старше 15 минут (чат упал
# посреди выкладки) — считается свободным. Сайт (Pages) строится только из main — ветка замка на него не влияет.
LOCK = 'refs/heads/vylozhit-lock'


def _lock_commit(msg):
    tree = git('hash-object', '-t', 'tree', '-w', '/dev/null').stdout.strip()
    return git('commit-tree', tree, '-m', msg).stdout.strip()


def lock_take():
    import time
    said = False
    for _ in range(90):                                                        # до ~30 минут ожидания
        cur = (git('ls-remote', 'origin', LOCK, ok=True).stdout.split() or [''])[0]
        free = not cur
        if cur and git('fetch', '-q', 'origin', LOCK, ok=True).returncode == 0:
            m, t = (git('log', '-1', f'--format={x}', 'FETCH_HEAD', ok=True).stdout.strip() for x in ('%s', '%ct'))
            free = m.startswith('vylozhit-free') or (t.isdigit() and time.time() - int(t) > 900)
            if free and not m.startswith('vylozhit-free'): print('прежний замок выкладки завис (>15 мин) — снимаю')
        if free:
            sha = _lock_commit(f'vylozhit-lock {int(time.time())}')
            if git('push', '-q', f'--force-with-lease={LOCK}:{cur}', 'origin', f'{sha}:{LOCK}', ok=True).returncode == 0: return sha
        if not said: print('выкладывает другой чат — жду очереди…'); said = True
        time.sleep(20)
    sys.exit('очередь выкладки не дошла за 30 минут — повторить vylozhit')


def lock_free(sha):
    if sha: git('push', '-q', f'--force-with-lease={LOCK}:{sha}', 'origin', f'{_lock_commit("vylozhit-free")}:{LOCK}', ok=True)


def vylozhit(a):
    if git('status', '--porcelain').stdout.strip() == '': vylozhit_ishodniki(a.msg, os.environ.get('JANKA_TRAILER', '')); sys.exit('на сайте нечего выкладывать')
    lk = lock_take()
    try: vylozhit_v_ocheredi(a)
    finally: lock_free(lk)


def vylozhit_v_ocheredi(a):
    for attempt in range(5):
        if git('status', '--porcelain').stdout.strip() == '': vylozhit_ishodniki(a.msg, os.environ.get('JANKA_TRAILER', '')); sys.exit('на сайте нечего выкладывать')
        if git('rev-list', '--count', 'origin/main..HEAD', ok=True).stdout.strip() not in ('', '0'):
            sys.exit('есть свои коммиты, не выложенные на GitHub — vylozhit работает с незакоммиченными изменениями')
        git('stash', 'push', '-u', '-q', '-m', 'vylozhit')
        try:
            git('pull', '-q', '--rebase')
            base, st = 'stash@{0}^1', 'stash@{0}'
            files = git('diff', '--name-only', base, st).stdout.split()
            new = git('ls-tree', '-r', '--name-only', 'stash@{0}^3', ok=True).stdout.split()
            bad = []
            vb, vo = (git('show', f'{x}:version.txt', ok=True).stdout.strip() for x in (base, st))
            for f in files:
                if GEN.match(f): continue
                if f in MERGE_LIST or f in MERGE_DICT:
                    b, o, h = (jload(git('show', f'{x}:{f}', ok=True).stdout) for x in (base, st, 'HEAD'))
                    if f in MERGE_LIST:
                        k = MERGE_LIST[f]; bi = {x[k]: x for x in b}; hi = {x[k]: i for i, x in enumerate(h)}
                        for x in o:
                            if bi.get(x[k]) == x: continue                      # не меняли
                            if x[k] in hi: h[hi[x[k]]] = x
                            else: h.append(x)
                    else:
                        for kk, v in o.items():
                            if b.get(kk) != v: h[kk] = v
                    jdump(f, h); continue
                show = lambda x: subprocess.run(['git', 'show', f'{x}:{f}'], capture_output=True, cwd=R).stdout
                if git('cat-file', '-e', f'{st}:{f}', ok=True).returncode:   # файл удалён у себя
                    if os.path.exists(P(f)): git('rm', '-q', '--', f)
                    continue
                b, o = show(base), show(st)
                if vb and vo and vb != vo: o = o.replace(vo.encode(), vb.encode())   # своя версия ?v= от прежнего vypusk — не изменение
                if o == b: continue
                cur = open(P(f), 'rb').read() if os.path.exists(P(f)) else b''
                if cur == b: open(P(f), 'wb').write(o); continue                     # другие чаты файл не трогали
                if b'\0' in o + b + cur: bad.append(f); continue                    # двоичный файл поменяли оба
                import tempfile
                with tempfile.TemporaryDirectory() as td:
                    for n, c in (('cur', cur), ('base', b), ('our', o)): open(os.path.join(td, n), 'wb').write(c)
                    r = subprocess.run(['git', 'merge-file', '-p', os.path.join(td, 'cur'), os.path.join(td, 'base'), os.path.join(td, 'our')], capture_output=True)
                if r.returncode: bad.append(f); continue
                open(P(f), 'wb').write(r.stdout)
            for f in new:
                if GEN.match(f): continue
                if os.path.exists(P(f)) and git('ls-files', '--error-unmatch', f, ok=True).returncode == 0: bad.append(f + ' (уже есть на GitHub)'); continue
                os.makedirs(os.path.dirname(P(f)) or R, exist_ok=True)
                open(P(f), 'wb').write(subprocess.run(['git', 'show', f'stash@{{0}}^3:{f}'], capture_output=True, cwd=R).stdout)
            if bad:
                sys.exit('конфликт с выложенным другим чатом: ' + ', '.join(bad) + '. Свои изменения — в git stash (vylozhit); спросить Артёма.')
        except SystemExit:
            raise
        git('stash', 'drop', '-q')
        vypusk(a)
        git('add', '-A')
        tr = os.environ.get('JANKA_TRAILER', '')
        git('commit', '-q', '-m', a.msg + ('\n\n' + tr if tr else ''))
        if git('push', '-q', ok=True).returncode == 0:
            print('выложено: ' + git('log', '--oneline', '-1').stdout.strip()); vylozhit_ishodniki(a.msg, tr); return
        git('reset', '-q', '--soft', 'HEAD~1'); git('reset', '-q')   # кто-то успел раньше — свои изменения обратно в рабочую копию, повтор
        print(f'GitHub уже ушёл вперёд — повтор {attempt + 2}')
    sys.exit('не удалось выложить за 5 попыток')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    v = sp.add_parser('vnesti'); v.add_argument('file'); v.add_argument('--vid', required=True, choices=['metriki', 'obyski', 'prihozhane', 'rs', 'inv', 'perepis', 'sd1926', 'sx1925', 'sh1927', 'p1897', 'sx1925r', 'sx1916r'])
    v.add_argument('--sender', required=True); v.add_argument('--uid', default=''); v.add_argument('--sex', default='m', choices=['m', 'f'])
    v.add_argument('--ai', nargs='?', const='ИИ', default=None, metavar='МОДЕЛЬ', help='ИИ-индексация: 1 грош за 10 строк, без «Проверено»; модель — какая ИИ читала (--ai Gemini, --ai Claude): пишется в источник и в причину грошей (решение Артёма 05.12.2026)')
    v.add_argument('--prihod', default=''); v.add_argument('--razdel', default=''); v.add_argument('--god', default='')
    v.add_argument('--cfg', default=''); v.add_argument('--mesto', default=''); v.add_argument('--volost', default=''); v.add_argument('--mesta', action='append', default=[]); v.add_argument('--rajon', default=''); v.add_argument('--rajon-ru', default=''); v.add_argument('--rajon-be', default=''); v.add_argument('--rajon-en', default=''); v.add_argument('--as', dest='as_', default='')
    v.add_argument('--delo', default=''); v.add_argument('--link', default=''); v.add_argument('--list', default='')
    v.add_argument('--map', action='append', default=[]); v.add_argument('--skip', action='append', default=[]); v.add_argument('--start', type=int, default=0)
    v.add_argument('--also', action='append', default=[], help='ещё отправитель «Имя|uid|f»: гроши и «Строк» делятся поровну')
    v.add_argument('--out', default='/tmp/zagruzka')
    v.add_argument('--mesta-ok', action='store_true', help='замечания проверки мест приняты (спросили Артёма)')
    v.add_argument('--bez-naznachenij', dest='naznachat', action='store_false', help='не назначать калятара/дедича (Артём сказал не назначать)')
    t = sp.add_parser('tablica'); t.add_argument('key'); t.add_argument('id')
    ih = sp.add_parser('ishodnik', help='сохранить файлы как есть в закрытый репозиторий исходников (сырой результат ИИ-индексации и т. п.)'); ih.add_argument('key'); ih.add_argument('files', nargs='+')
    sp.add_parser('vypusk')
    y = sp.add_parser('vylozhit'); y.add_argument('msg', help='описание коммита по-русски')
    a = ap.parse_args()
    {'vnesti': vnesti, 'tablica': tablica, 'vypusk': vypusk, 'vylozhit': vylozhit, 'ishodnik': lambda a: ishodnik(a.key, a.files)}[a.cmd](a)


if __name__ == '__main__':
    main()
