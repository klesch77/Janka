"""Действия Apps Script «Янки» на сервере (03.12.2026, этап Э3, шаг «чтение»).

Перенос почти построчно из Apps Script (tools/pravki-apps-script.gs) поверх прослойки «лист» (listy.py):
me (кошелёк, скарбовая книга), person, vesti, okrecs, rating, admin, queue, appointInfo.
Пока только чтение: таблицу правок пишет по-прежнему Apps Script, сервер видит её через зеркало (5 минут).
Справочники сайта (uezd-map, ruchnye, docs/meta, vnesli) — из копии репозитория /srv/janka/repo
(Apps Script берёт те же файлы с jankaby.com).

Отличия от Apps Script — только там, где Apps Script пишет: me не отмечает заход (seen) и не выдаёт
назначения по почте (pendApply) — это сделает перенос записи.
"""
import datetime as dt, json, math, os, re, time
from zoneinfo import ZoneInfo
import listy as LS

REPO = '/srv/janka/repo'
UTC = dt.timezone.utc
MINSK = ZoneInfo('Europe/Minsk')
GK = 'великий князь'
HOLDERS = ['шляхтич', 'державца', 'староста']
NEW = 'новая запись'
OVER = 'поверх запасной копии сайта'
PF = {'ru': 'название ru', 'be': 'название be', 'en': 'название en', 'pt': 'точка', 'merge': 'объединить', 'link': 'привязка'}
LAND = {'d': 10, 'k': 20, 'w': 25, 'u': 50, 'all': 100}
SHARE = {'d': 2, 'k': 0.5, 'w': 1, 'u': 0.5, 'all': 0.1}
EDITS_URL = f'https://docs.google.com/spreadsheets/d/{LS.PRAVKI}/edit'


# ---------- как в JavaScript ----------
def isd(v): return isinstance(v, dt.datetime)


def S(v):
    """String(v)"""
    if v is None: return ''
    if isd(v): return v.isoformat()
    return str(v)


def ms(d): return int(round(d.timestamp() * 1000))


def keypart(v): return str(ms(v)) if isd(v) else S(v)


def fd(v):
    """fd(): дата → 'yyyy-MM-dd' по Гринвичу, иначе String(v || '')"""
    return v.astimezone(UTC).strftime('%Y-%m-%d') if isd(v) else S(v)


def pint(v):
    """parseInt(v, 10) || 0"""
    m = re.match(r'\s*([+-]?\d+)', S(v))
    return int(m.group(1)) if m else 0


def jnum(v):
    """+v (NaN → None)"""
    t = S(v).strip()
    if t == '': return 0.0
    try:
        f = float(t)
        return f if math.isfinite(f) else None
    except ValueError:
        return None


def jdate(v):
    """new Date(v): дата — как есть; 'yyyy-MM-dd' — полночь по Гринвичу; иначе None (Invalid Date)"""
    if isd(v): return v
    t = S(v).strip()
    if re.fullmatch(r'\d{4}-\d\d-\d\d', t):
        try: return dt.datetime.fromisoformat(t).replace(tzinfo=UTC)
        except ValueError: return None
    return None


def split_lands(v): return [x.strip() for x in S(v).split(',') if x.strip()]


def norm_rank(v):
    v = S(v).strip()
    if v in (GK, 'князь', 'составитель'): return GK
    if v in ('староста', 'державца'): return v
    if v in ('шляхтич', 'доверенный'): return 'шляхтич'
    return 'крестьянин'


def page_target(page):
    m = re.search(r'[?&]([pv])=([a-z0-9-]+)', S(page))
    return m.group(1) + ':' + m.group(2) if m else ''


def doc_of(page):
    from urllib.parse import unquote
    m = re.search(r'[?&#](?:d|doc)=([^&#]+)', S(page))
    if not m: return ''
    try: return unquote(m.group(1), errors='strict')
    except Exception: return ''


def mask_email(e):
    m = re.match(r'^(.)([^@]*)(@.*)$', e)
    return m.group(1) + '•••' + m.group(3) if m else '•••'


# ---------- справочники сайта (копия репозитория, перечитываются при изменении файла) ----------
_files = {}


def site_json(rel, default):
    p = os.path.join(REPO, rel)
    try: mt = os.path.getmtime(p)
    except OSError: return default
    hit = _files.get(p)
    if hit and hit[0] == mt: return hit[1]
    try: v = json.load(open(p, encoding='utf-8'))
    except Exception: v = default
    _files[p] = (mt, v)
    return v


def site_maps():
    j = site_json('data/uezd-map.json', {})
    return {'u': j.get('m') or {}, 'w': j.get('mw') or {}, 'wu': {k: (x or {}).get('uezd', '') for k, x in (j.get('w') or {}).items()}, 'pv': j.get('pv') or {}}


def manual_set(): return set((site_json('data/ruchnye.json', {}) or {}).get('t') or [])


def doc_meta(i):
    i = S(i).strip()
    if not re.fullmatch(r'[\w.@-]{1,120}', i): return None
    j = site_json(f'data/docs/meta/{i}.json', None)
    if not isinstance(j, dict): return {'places': [], 'owners': []}
    return {'places': ['v:' + S(p.get('id')) for p in (j.get('places') or [])], 'owners': [S(x) for x in (j.get('owners') or [])]}


class Z:
    """одно состояние таблицы правок (снимок) и все расчёты над ним"""

    def __init__(self, snap):
        self.s, self.R = snap, snap.rows
        self.M = site_maps()

    def m(self, k, fn): return self.s.m(k, fn)

    # ---------- люди ----------
    def people_first(self):
        def f():
            d = {}
            for r in self.R('Люди'): d.setdefault(S(r[0]), r)
            return d
        return self.m('pf', f)

    def rank(self, uid):
        r = self.people_first().get(uid)
        return norm_rank(r[5] if r else '')

    def role(self, uid):
        r = self.rank(uid); return '' if r == 'крестьянин' else r

    def lands(self, uid):
        r = self.people_first().get(uid)
        return split_lands(r[6]) if r else []

    def names_last(self):
        return self.m('nl', lambda: {S(r[0]): S(r[1]) for r in self.R('Люди')})

    # ---------- места ----------
    def new_places(self):
        def f():
            by, osm = {}, {}
            for r in self.R('Новые места'):
                o, v = re.sub('^o:', '', S(r[1])), re.sub('^v:', '', S(r[2]))
                if (o and not re.fullmatch(r'\d+', o)) or not re.fullmatch('[a-z0-9-]+', v): continue
                by[v] = {'osm': o, 'ru': S(r[3]), 'be': S(r[4]), 'en': S(r[5]), 'lat': jnum(r[6]) or None, 'lng': jnum(r[7]) or None, 'why': S(r[10])}
                if o: osm[o] = v
            return {'by': by, 'osm': osm}
        return self.m('np', f)

    def toV(self, t):   # как toV в Apps Script (04.12.2026): узел OSM — место сайта; двойник (новое место, чей узел стал местом сайта) — тем местом
        import vladenija as VL
        OS = VL.osm_site(); np = self.new_places(); t = S(t)
        m = re.fullmatch(r'o:(\d+)', t)
        if m:
            if OS.get(m.group(1)): return 'v:' + OS[m.group(1)]
            v = np['osm'].get(m.group(1)); return self.toV('v:' + v) if v else t
        m = re.fullmatch(r'v:([a-z0-9-]+)', t); n = np['by'].get(m.group(1)) if m else None
        if n and n.get('osm') and OS.get(n['osm']) and OS[n['osm']] != m.group(1): return 'v:' + OS[n['osm']]
        return t

    def volost_map(self):
        def f():
            last, ok = {}, {}
            for i, r in enumerate(self.R('Состав волостей')):
                w, t = re.sub('^w:', '', S(r[1])), self.toV(S(r[3]))
                if not (w and t): continue
                if S(r[2]).strip() == 'проверена': ok[t] = w; continue
                last[w + '|' + t] = [i, S(r[2]).strip(), S(r[4])]
            m = {'add': {}, 'del': {}, 'names': {}, 'ok': ok}
            for k in sorted(last, key=lambda k: last[k][0]):
                w, t = k.split('|', 1); _, op, nm = last[k]
                if op == 'убрана':
                    if m['add'].get(t) == w: del m['add'][t]
                    m['del'][t] = w
                else:
                    m['add'][t] = w
                    if m['del'].get(t) == w: del m['del'][t]
                    if nm: m['names'][t] = nm
            return m
        return self.m('vm', f)

    def volost_of(self, target):
        target = self.toV(target)
        if not target: return ''
        c = self.m('vo', dict)
        if target in c: return c[target]
        M, ov = self.M, self.volost_map()
        if ov['add'].get(target): res = 'w:' + ov['add'][target]
        else:
            w = M['w'].get(target)
            if w and ov['del'].get(target) != w: res = 'w:' + w
            elif target.startswith('p:') and M['pv'].get(target) and not (w and ov['del'].get(target) == w): res = self.volost_of(M['pv'][target])
            else: res = ''
        c[target] = res
        return res

    def uezd_of(self, target):
        target = self.toV(target)
        c = self.m('uo', dict)
        if target in c: return c[target]
        M = self.M
        if M['u'].get(target): res = 'u:' + M['u'][target]
        else:
            w = self.volost_of(target); uz = M['wu'].get(w[2:], '') if w else ''
            res = 'u:' + uz if uz else ''
        c[target] = res
        return res

    def covers(self, uid, r, my, target):
        if S(target).startswith('r:'): target = S(target).split('|')[-1]   # привязка деревни документа (05.12.2026)
        target = self.toV(target)
        return bool(target) and (target in my or (r == 'староста' and self.uezd_of(target) in my)
                                 or (r in ('державца', 'староста') and self.volost_of(target) in my))

    def can_apply(self, uid, target):
        r = self.rank(uid)
        return r == GK or (r in HOLDERS and self.covers(uid, r, self.lands(uid), target))

    def doc_trusted(self, uid, i):
        m = doc_meta(i)
        if not m: return False
        if uid in m['owners']: return True
        r = self.rank(uid)
        if r == GK: return True
        if r not in HOLDERS: return False
        my = self.lands(uid)
        return any(self.covers(uid, r, my, t) for t in m['places'])

    # ---------- правки ----------
    @staticmethod
    def gkey(r): return '|'.join([keypart(r[0]), S(r[3]), S(r[11])])

    @staticmethod
    def rowkey(r): return '|'.join([keypart(r[0]), S(r[3]), S(r[6]), S(r[11])])

    def edit_groups(self):
        def f():
            by, lst = {}, []
            for r in self.R('Правки'):
                k = self.gkey(r); g = by.get(k)
                if g is None: g = by[k] = {'key': k, 'rows': []}; lst.append(g)
                g['rows'].append(r)
            for g in lst:
                st = [S(r[1]).strip() or 'новая' for r in g['rows']]
                g['st'] = 'внесено' if 'внесено' in st else 'новая' if ('новая' in st or 'внести' in st) else 'сомнительно' if 'сомнительно' in st else 'отклонено'
                g['r'] = next((r for r in g['rows'] if S(r[1]).strip() == 'внесено'), g['rows'][0])
                g['uid'] = S(g['r'][11])
                g['revs'] = {}
                for r in g['rows']:
                    if S(r[14]): g['revs'][S(r[14])] = 1
                g['chk'] = any(S(r[15]).strip() for r in g['rows'])
            return lst
        return self.m('eg', f)

    def accepted_by(self):
        def f():
            acc = {}
            for g in self.edit_groups():
                if g['st'] == 'внесено': acc[g['uid']] = acc.get(g['uid'], 0) + 1
            return acc
        return self.m('acc', f)

    def reviewed_edits(self, uid):
        def f():
            n = {}
            for g in self.edit_groups():
                for by in g['revs']: n[by] = n.get(by, 0) + 1
            return n
        return self.m('rev', f).get(uid, 0)

    def mem_count(self, uid):
        def f():
            n = {}
            for r in self.R('Воспоминания'): n[S(r[6])] = n.get(S(r[6]), 0) + 1
            return n
        return self.m('memc', f).get(uid, 0)

    def place_stats(self):
        def f():
            rv, ac = {}, {}
            for r in self.R('Места'):
                req = S(r[9])
                if not req: continue
                if S(r[8]): rv.setdefault(S(r[8]), {})[req] = 1
                if S(r[7]).strip() == 'внесено': ac.setdefault(S(r[6]), {})[req] = 1
            st = {}
            for u, x in rv.items(): st.setdefault(u, {})['rev'] = len(x)
            for u, x in ac.items(): st.setdefault(u, {})['acc'] = len(x)
            return st
        return self.m('ps', f)

    def place_count(self, uid): return self.place_stats().get(uid, {}).get('rev', 0)

    def prices(self):
        def f():
            p = {'month': 240, 'item': 60, 'edit': 1, 'review': 1, 'table': 20, 'tableOff': 25, 'myto': 30}
            for r in self.R('Цены'):
                k, v = S(r[0]).strip(), max(0, pint(r[1]))
                if k == 'месяц': p['month'] = v
                elif k == 'таблица': p['table'] = v
                elif k == 'мыто, %': p['myto'] = min(v, 90)
                elif k == 'скидка за все разделы, %': p['tableOff'] = min(v, 90)
                elif k == 'храм или место': p['item'] = v
                elif k == 'за правку': p['edit'] = v
                elif k == 'за 10 разборов': p['review'] = v
            return p
        return dict(self.m('pr', f))

    def checked_info(self):
        def f():
            free, minus, rec_by, last = {}, {}, {}, {}
            for g in self.edit_groups():
                if g['st'] != 'внесено': continue
                r = g['r']; rec = '|'.join([S(r[5]), S(r[4]), S(r[3])]); a = g['uid']
                acc = [x for x in g['rows'] if S(x[1]).strip() == 'внесено']
                if g['chk']:
                    if rec_by.get(rec, {}).get(a): free[g['key']] = 1
                    else:
                        lost = {}
                        for x in acc:
                            l = last.get(rec + '|' + S(x[6]))
                            if l and l != a: lost[l] = 1
                        for l in lost: minus[l] = minus.get(l, 0) + 1
                rec_by.setdefault(rec, {})[a] = 1
                for x in acc: last[rec + '|' + S(x[6])] = a
            return {'free': free, 'minus': minus}
        return self.m('chk', f)

    def edit_pays(self, r):
        man = self.m('man', manual_set)
        return not ((re.match('внесено сразу', S(r[13])) and page_target(r[2]) in man) or self.gkey(r) in self.checked_info()['free'])

    def events(self):
        def f():
            ev = []
            for g in self.edit_groups():
                if g['st'] in ('внесено', 'отклонено') and not g['chk']:
                    ev.append({'t': page_target(g['r'][2]), 'a': g['uid'], 'k': 'e', 'ok': g['st'] == 'внесено'})
            seen = {}
            for r in self.R('Места'):
                q, st = S(r[9]), S(r[7]).strip()
                if not q or q in seen or st not in ('внесено', 'отклонено'): continue
                seen[q] = 1; ev.append({'t': S(r[1]), 'a': S(r[6]), 'k': 'p', 'ok': st == 'внесено'})
            for r in self.R('Воспоминания'):
                act = S(r[3]).strip()
                if act == 'подтверждено' or act.startswith('удалено'):
                    ev.append({'t': S(r[2]), 'a': S(r[7]), 'k': 'm', 'ok': act == 'подтверждено'})
            return ev
        return self.m('ev', f)

    def land_income(self, uid, r=None, ls=None):
        r = r or self.rank(uid); my = set(ls if ls is not None else self.lands(uid))
        c = {'d': 0, 'k': 0, 'w': 0, 'u': 0, 'all': 0, 'coins': 0}
        if r != GK and not my: return c
        for e in self.events():
            if e['a'] == uid or not e['t']: continue
            t = self.toV(e['t'])
            if t in my:
                if t[0] == 'p': c['k'] += 1
                else: c['d'] += 1
            if r in ('державца', 'староста') and self.volost_of(t) in my: c['w'] += 1
            if r == 'староста' and self.uezd_of(t) in my: c['u'] += 1
            if r == GK: c['all'] += 1
        c['coins'] = sum(c[x] // LAND[x] for x in ['d', 'k', 'w', 'u', 'all'])
        return c

    def doc_share(self, uid, r=None, ls=None):
        r = r or self.rank(uid); my = {self.toV(x) for x in (ls if ls is not None else self.lands(uid))}
        c = {'n': 0, 'frac': 0, 'coins': 0, 'list': []}
        if r != GK and (r == 'крестьянин' or not my): return c
        for o in self.R('Операции'):
            t = self.toV(S(o[6]).strip()); coins = pint(o[3])
            if not t or coins <= 0 or S(o[1]) == uid: continue
            pct = 0
            if r == GK: pct = SHARE['all']
            else:
                if t in my: pct += SHARE['k'] if t[0] == 'p' else SHARE['d']
                if r in ('державца', 'староста') and self.volost_of(t) in my: pct += SHARE['w']
                if r == 'староста' and self.uezd_of(t) in my: pct += SHARE['u']
            if not pct: continue
            g = coins * pct / 100; c['n'] += 1; c['frac'] += g
            c['list'].append({'date': o[0], 't': t, 'pct': pct, 'g': round(g * 100) / 100, 'coins': coins})
        c['coins'] = math.floor(c['frac'] + 1e-9)
        return c

    def table_sales(self, uid, r=None, ls=None):
        """продажи таблиц (05.12.2026), как tableSales в Apps Script: мыто сгорает; державца 1 %, староста 0,5 %; вкладчикам — остаток поровну"""
        r = r or self.rank(uid); my = {self.toV(x) for x in (ls if ls is not None else self.lands(uid))}
        T = site_json('data/tablicy.json', {}) or {}; p = self.prices(); vk = max(0, 100 - p.get('myto', 30) - SHARE['w'] - SHARE['u'])
        c = {'n': 0, 'frac': 0, 'coins': 0}
        for a in self.R('Доступ'):
            what, coins = S(a[3]), pint(a[5])
            if not what.startswith('t:') or coins <= 0 or S(a[1]) == uid: continue
            i = what[2:]
            mem = [k for k, e in T.items() if e.get('b') == i[4:]] if i.startswith('vse:') else ([i] if i in T else [])
            if not mem: continue
            g = 0
            for k in mem:
                e = T[k]; part = coins / len(mem); t = self.toV(e.get('place') or ''); to = e.get('to') or []
                pct = vk / len(to) if uid in to else 0
                if t and r in ('державца', 'староста') and self.volost_of(t) in my: pct += SHARE['w']
                if t and r == 'староста' and self.uezd_of(t) in my: pct += SHARE['u']
                g += part * pct / 100
            if g > 0: c['n'] += 1; c['frac'] += g
        c['coins'] = math.floor(c['frac'] + 1e-9)
        return c

    def vol_added(self, uid):
        def f():
            last, n = {}, {}
            for r in self.R('Состав волостей'):
                if S(r[1]) and S(r[3]) and S(r[2]).strip() != 'проверена': last[S(r[1]) + '|' + S(r[3])] = [S(r[2]).strip(), S(r[7])]
            for op, u in last.values():
                if op == 'добавлена': n[u] = n.get(u, 0) + 1
            return n
        return self.m('va', f).get(uid, 0)

    def by_uid(self, sheet):
        def f():
            d = {}
            for r in self.R(sheet): d.setdefault(S(r[1]), []).append(r)
            return d
        return self.m('bu_' + sheet, f).get

    def ed_stats(self):
        """по людям за один проход: ed (как в wallet) и разобранные правки"""
        def f():
            st = {}
            for g in self.edit_groups():
                x = st.setdefault(g['uid'], {'new': 0, 'accepted': 0, 'doubt': 0, 'rejected': 0})
                s = g['st']
                if s == 'внесено':
                    x['accepted'] += 1
                    if not self.edit_pays(g['r']): x['free'] = x.get('free', 0) + 1
                elif s == 'отклонено': x['rejected'] += 1
                elif s == 'сомнительно': x['doubt'] += 1
                else: x['new'] += 1
            return st
        return self.m('eds', f)

    def wallet(self, uid):
        p = self.prices()
        ed = dict(self.ed_stats().get(uid) or {'new': 0, 'accepted': 0, 'doubt': 0, 'rejected': 0})
        reviewed = self.mem_count(uid) + self.place_count(uid) + self.reviewed_edits(uid)
        ed['accepted'] += self.place_stats().get(uid, {}).get('acc', 0)
        ops = [{'date': r[0], 'coins': pint(r[3]), 'why': S(r[4]), 'from': S(r[5])} for r in (self.by_uid('Операции')(uid) or [])]
        acc = [{'date': r[0], 'what': S(r[3]), 'until': r[4] if (isd(r[4]) or S(r[4])) else None, 'coins': pint(r[5])} for r in (self.by_uid('Доступ')(uid) or [])]
        mems = sum(1 for e in self.events() if e['k'] == 'm' and e['ok'] and e['a'] == uid)
        land = self.land_income(uid)
        vols = self.vol_added(uid)
        share = self.doc_share(uid)
        sales = self.table_sales(uid)
        minus = self.checked_info()['minus'].get(uid, 0)
        earned = (ed['accepted'] - ed.get('free', 0) - minus + mems + vols) * p['edit'] + land['coins'] + share['coins'] + sales['coins']
        ops_sum = sum(o['coins'] for o in ops); spent = sum(a['coins'] for a in acc)
        now = dt.datetime.now(UTC)
        all_until, items = None, []
        for a in acc:
            if a['what'] == 'всё':
                t = jdate(a['until']) if a['until'] else None
                if t and t > now and (not all_until or t > all_until): all_until = t
            elif not a['until'] or ((jdate(a['until']) or now) > now): items.append(a['what'])
        return {'p': p, 'ed': ed, 'ops': ops, 'acc': acc, 'reviewed': reviewed, 'mems': mems, 'vols': vols, 'land': land, 'share': share, 'sales': sales,
                'minus': minus, 'earned': earned, 'balance': earned + ops_sum - spent, 'allUntil': all_until, 'items': items}

    # ---------- заявки ----------
    def claim_list(self, uid=None):
        v = [{'row': i + 2, 'date': fd(r[0]), 'target': S(r[1]), 'name': S(r[2]), 'uid': S(r[3]), 'email': S(r[4]),
              'why': S(r[5]), 'status': S(r[6]).strip(), 'note': S(r[8])} for i, r in enumerate(self.R('Заявки'))]
        if uid:
            return [{'date': x['date'], 'target': x['target'], 'status': x['status'], 'note': x['note']} for x in [x for x in v if x['uid'] == uid][::-1][:20]]
        return [x for x in v if x['status'] == 'новая'] + [x for x in v if x['status'] != 'новая'][::-1][:20]

    # ---------- действия ----------
    def me(self, uid):
        w = self.wallet(uid)
        g2 = lambda d: d.astimezone(UTC).strftime('%Y-%m-%d')
        by_day = {}
        for g in self.edit_groups():
            r = g['r']
            if g['uid'] != uid or g['st'] != 'внесено' or not (isd(r[0]) or S(r[0])) or not self.edit_pays(r): continue
            d0 = jdate(r[0])
            if not d0: continue
            k = g2(d0); x = by_day.setdefault(k, {'n': 0, 'from': {}}); x['n'] += 1
            for by in g['revs']: x['from'][by] = 1
        names = self.names_last()
        edits = [{'date': k, 'coins': x['n'] * w['p']['edit'], 'why': 'edits:' + str(x['n']),
                  'from': ', '.join(n for n in (names.get(b, '') for b in x['from']) if n)} for k, x in by_day.items()]
        hist = ([{'date': o['date'], 'coins': o['coins'], 'why': o['why'], 'from': o['from']} for o in w['ops']]
                + [{'date': a['date'], 'coins': -a['coins'], 'why': 'buy:month' if a['what'] == 'всё' else 'buy:' + a['what'], 'from': ''} for a in w['acc']]
                + edits)
        far = -10 ** 18
        hist = sorted(hist, key=lambda h: -(ms(jdate(h['date'])) if jdate(h['date']) else far))[:60]
        hist = [{'date': g2(jdate(h['date'])) if jdate(h['date']) else '', 'coins': h['coins'], 'why': h['why'], 'from': h['from'] or ''} for h in hist]
        L = w['land']
        if L['coins']: hist.append({'date': '', 'coins': L['coins'], 'why': 'land:' + ','.join(x + str(L[x]) for x in ['d', 'k', 'w', 'u', 'all'] if L[x]), 'from': ''})
        if w['mems']: hist.append({'date': '', 'coins': w['mems'] * w['p']['edit'], 'why': 'mems:' + str(w['mems']), 'from': ''})
        pa = self.place_stats().get(uid, {}).get('acc', 0)
        if pa: hist.append({'date': '', 'coins': pa * w['p']['edit'], 'why': 'places:' + str(pa), 'from': ''})
        if w['vols']: hist.append({'date': '', 'coins': w['vols'] * w['p']['edit'], 'why': 'vols:' + str(w['vols']), 'from': ''})
        if w['minus']: hist.append({'date': '', 'coins': -w['minus'] * w['p']['edit'], 'why': 'fixed:' + str(w['minus']), 'from': ''})
        if w['share']['coins']: hist.append({'date': '', 'coins': w['share']['coins'], 'why': 'share:' + str(w['share']['n']), 'from': ''})
        if w.get('sales', {}).get('coins'): hist.append({'date': '', 'coins': w['sales']['coins'], 'why': 'sale:' + str(w['sales']['n']), 'from': ''})
        pr = self.people_first().get(uid)
        no_r = bool(S(pr[8]).strip()) if pr else False
        # счётчики присланных документов для ачивок (как в старом Apps Script; 06.12.2026 — после переезда их не было,
        # «Число зверя», «Трилогия», «Обоих народов» никому не выдавались): только операции со «Строк» > 0
        ops_ = [r for r in (self.by_uid('Операции')(uid) or []) if len(r) > 7 and pint(r[7]) > 0]
        docs = [(S(r[4]), pint(r[7])) for r in ops_]
        joint = lambda w: bool(re.search(r'прислали|пополам', w, re.I))
        solo = [(w, n) for w, n in docs if not joint(w)]
        hand = [(w, n) for w, n in solo if not re.search(r'\(ИИ|1 за 10', w)]   # «Число зверя» — только ручные строки (решение автора 06.12.2026)
        cnt = {'rowsSolo': sum(n for _, n in solo), 'docsSolo': len(solo), 'docsJoint': sum(1 for w, _ in docs if joint(w)), 'rowsSoloHand': sum(n for _, n in hand),
               # «Темник» (07.12.2026): самый большой одиночный взнос, только с 07.12.2026 (как в pravki-apps-script.gs)
               'rowsOneDoc': max((pint(r[7]) for r in ops_ if not joint(S(r[4])) and (jdate(r[0]) or '') and ms(jdate(r[0])) >= ms(jdate('2026-12-07'))), default=0)}
        return {'ok': True, **cnt, 'noRating': no_r, 'claims': self.claim_list(uid), 'role': self.role(uid), 'rank': self.rank(uid), 'lands': self.lands(uid),
                'reviewed': w['reviewed'], 'balance': w['balance'], 'earned': w['earned'], 'edits': w['ed'], 'prices': w['p'],
                'all': g2(w['allUntil']) if w['allUntil'] else None, 'items': w['items'], 'hist': hist}

    def person(self, d):
        want = [x for x in (S(x) for x in (d.get('uids') or [] if isinstance(d.get('uids'), list) else [])) if re.fullmatch(r'[A-Za-z0-9]{10,40}', x)][:20]
        people = {}
        if not want: return {'ok': True, 'people': people}
        acc = self.accepted_by()
        for r in self.R('Люди'):
            uid = S(r[0])
            if uid not in want or uid in people: continue
            people[uid] = {'name': S(r[1])[:80], 'rank': norm_rank(r[5]), 'sex': S(r[7]), 'lands': list(dict.fromkeys(self.toV(x) for x in split_lands(r[6]))),   # двойники — одной строкой (05.12.2026)
                           'accepted': acc.get(uid, 0), 'since': fd(r[3]) if isd(r[3]) else ''}
        return {'ok': True, 'people': people}

    def vesti(self):
        P = {S(r[0]): {'name': S(r[1])[:80], 'sex': S(r[7]), 'rank': norm_rank(r[5])} for r in self.R('Люди')}
        v, out = self.R('Вести'), []
        for r in reversed(v):
            if len(out) >= 40: break
            if S(r[7]).strip() == 'нет': continue
            kind, p = S(r[1]).strip(), P.get(S(r[2]), {})
            if kind != 'text' and not p.get('name'): continue
            date = r[0].astimezone(MINSK).isoformat(timespec='seconds') if isd(r[0]) else S(r[0])[:10]
            out.append({'date': date, 'kind': kind, 'uid': S(r[2]), 'name': p.get('name', ''), 'sex': p.get('sex', ''), 'rank': p.get('rank', ''),
                        'what': S(r[3]), 'ru': S(r[4]), 'be': S(r[5]), 'en': S(r[6])})
        return {'ok': True, 'vesti': out}

    def okrecs(self):
        def f():
            N = {S(r[0]): S(r[1])[:60] for r in self.R('Люди')}
            m, vals = {}, {}
            for r in self.R('Правки'):
                if S(r[1]).strip() != 'внесено': continue
                i = S(r[3]).strip()
                if i and S(r[6]) and OVER in S(r[13]): vals.setdefault(i, {})[S(r[6])] = S(r[8])
                if not i or i.startswith('ИСТ-'): continue
                by = S(r[14]); auto = bool(re.search('внесено сразу', S(r[13]))) or not by or by == S(r[11])
                m[i] = [r[0].astimezone(MINSK).strftime('%Y-%m-%d') if isd(r[0]) else S(r[0])[:10],
                        (S(r[10]) or N.get(S(r[11]), ''))[:60], '' if auto else N.get(by, '')]
            return {'ok': True, 'recs': m, 'vals': vals}
        return self.m('okrecs', f)

    def rating(self):
        def f():
            people = {}
            for r in self.R('Люди'):
                uid = S(r[0])
                if not uid or norm_rank(r[5]) == GK or S(r[8]).strip(): continue
                people[uid] = {'name': (S(r[1]).strip().split() or [''])[0][:40], 'rank': norm_rank(r[5]), 'sex': S(r[7]), 'lands': split_lands(r[6])}
            ed, uniq = {}, {}
            for g in self.edit_groups():
                uid, r = g['uid'], g['r']
                if uid not in people or g['st'] != 'внесено': continue
                ed[uid] = ed.get(uid, 0) + 1; uniq.setdefault(uid, {})['|'.join([S(r[5]), S(r[4]), S(r[3])])] = 1
            vn = site_json('data/vnesli.json', {}) or {}

            def best(score):
                top, v = '', 0
                for uid in people:
                    x = score(uid)
                    if x > v: v, top = x, uid
                return dict({'uid': top}, **people[top]) if top else None

            # богатство: кошелёк считается только у тех, у кого есть хоть что-то (06.12.2026: раньше — у всех ~7 тыс.,
            # рейтинг считался до минуты). Без операций, владений, правок и воспоминаний баланс 0 — такие первыми не будут.
            act = set()
            act |= {u for u in people if self.by_uid('Операции')(u) or self.by_uid('Доступ')(u) or people[u]['lands']}
            act |= {u for u in (self.ed_stats() or {}) if u in people}
            act |= {e['a'] for e in self.events() if e.get('a') in people}

            def rich(uid):
                if uid not in act: return 0
                try: return self.wallet(uid)['balance']
                except Exception: return 0
            return {'ok': True, 'edits': best(lambda u: ed.get(u, 0)), 'rows': best(lambda u: len(uniq.get(u, {}))),
                    'fresh': best(lambda u: vn.get(u, 0) if isinstance(vn.get(u, 0), (int, float)) else 0), 'rich': best(rich),
                    'lands': best(lambda u: len([x for x in people[u]['lands'] if x[0] in 'vo']))}
        return self.m('rating', f)

    def reviewer(self, uid):
        r, my = self.rank(uid), self.lands(uid)
        if r == GK: return {'all': True, 'my': my, 'r': r}
        if r in HOLDERS and my: return {'all': False, 'my': my, 'r': r}
        return None

    def place_reviewer(self, uid):
        r = self.rank(uid)
        return {'r': r, 'my': self.lands(uid), 'all': r == GK} if r in (GK, 'державца', 'староста') else None

    def place_queue(self, uid):
        P = self.place_reviewer(uid)
        if not P or not self.s.has('Места'): return []
        g, order = {}, []
        for r in self.R('Места'):
            if S(r[7]).strip() != 'новая' or S(r[6]) == uid: continue
            t = S(r[1])
            if not (P['all'] or self.covers(uid, P['r'], P['my'], t)): continue
            k = S(r[9]) or fd(r[0]) + t + S(r[6])
            if k not in g: g[k] = {'req': k, 'date': fd(r[0]), 'target': t, 'who': S(r[5]), 'fields': []}; order.append(k)
            f = next((x for x in PF if PF[x] == S(r[2])), S(r[2]))
            g[k]['fields'].append({'f': f, 'old': S(r[3]), 'now': S(r[4])})
        return [g[k] for k in order[::-1][:100]]

    def queue(self, uid):
        R = self.reviewer(uid)
        if not R: return {'ok': False, 'err': 'forbidden'}
        v = self.R('Правки')
        reviewed = self.reviewed_edits(uid) + self.mem_count(uid) + self.place_count(uid)
        by, lst = {}, []
        for i in range(len(v) - 1, -1, -1):
            r = v[i]; st = S(r[1]).strip() or 'новая'; t = page_target(r[2])
            if st != 'новая' or S(r[11]) == uid: continue
            dc = doc_of(r[2])
            if not (R['all'] or self.covers(uid, R['r'], R['my'], t) or (dc and self.doc_trusted(uid, dc))): continue
            k = self.gkey(r)
            if k not in by:
                if len(lst) >= 100: continue
                by[k] = {'group': 1, 'key': k, 'date': fd(r[0]), 'target': t, 'page': S(r[2]), 'recId': S(r[3]), 'sheet': S(r[4]), 'table': S(r[5]),
                         'why': S(r[9]), 'who': S(r[10]), 'note': S(r[13]), 'fields': []}
                lst.append(by[k])
            by[k]['fields'].insert(0, {'row': i + 2, 'key': self.rowkey(r), 'col': S(r[6]), 'old': S(r[7]), 'now': S(r[8])})
        return {'ok': True, 'list': lst, 'places': self.place_queue(uid), 'reviewed': reviewed, 'all': R['all'], 'lands': R['my'], 'prices': self.prices()}

    def starosta_uezds(self, uid):
        r = self.rank(uid)
        return ['*'] if r == GK else [x for x in self.lands(uid) if x.startswith('u:')] if r == 'староста' else []

    def land_uezd(self, t):
        if t.startswith('w:'):
            uz = self.M['wu'].get(t[2:]); return 'u:' + uz if uz else ''
        return self.uezd_of(t)

    def appoint_info(self, uid):
        my = self.starosta_uezds(uid)
        if not my: return {'ok': False, 'err': 'forbidden'}
        mine = lambda x: my[0] == '*' or self.land_uezd(x) in my
        people = []
        for r in self.R('Люди'):
            if not S(r[0]): continue
            rk = norm_rank(r[5])
            if rk == GK: continue
            ls = [self.toV(x.strip()) for x in S(r[6]).split(',')]
            people.append({'uid': S(r[0]), 'name': S(r[1])[:80] or '—', 'rank': rk, 'sex': S(r[7]),
                           'lands': [x for x in ls if x and not x.startswith('u:') and mine(x)]})
        pend = [{'email': mask_email(S(r[1])), 'land': S(r[2]), 'row': i + 2} for i, r in enumerate(self.R('Назначения по почте'))
                if not S(r[4]).strip() and mine(S(r[2]))]
        return {'ok': True, 'uezds': my, 'me': uid, 'people': people, 'pending': pend}

    def admin(self):
        p = self.prices()
        G = self.edit_groups()
        per = {}
        get = lambda u: per.setdefault(u, {'accepted': 0, 'pending': 0, 'rejected': 0, 'ops': 0, 'spent': 0, 'reviewed': 0})
        for g in G:
            st, x = g['st'], get(g['uid'])
            if st == 'внесено':
                x['accepted'] += 1
                if not self.edit_pays(g['r']): x['free'] = x.get('free', 0) + 1
            elif st == 'отклонено': x['rejected'] += 1
            else: x['pending'] += 1
            for by in g['revs']: get(by)['reviewed'] += 1
        for r in self.R('Операции'): get(S(r[1]))['ops'] += pint(r[3])
        for r in self.R('Доступ'): get(S(r[1]))['spent'] += pint(r[5])
        for r in self.R('Воспоминания'):
            if S(r[6]): get(S(r[6]))['reviewed'] += 1
        for u, x in self.place_stats().items():
            get(u)['reviewed'] += x.get('rev', 0); get(u)['accepted'] += x.get('acc', 0)
        MM = {}
        for e in self.events():
            if e['k'] == 'm' and e['ok']: MM[e['a']] = MM.get(e['a'], 0) + 1
        minus = self.checked_info()['minus']
        people = []
        for r in self.R('Люди'):
            if not S(r[0]): continue
            u = S(r[0]); x = get(u); rk = norm_rank(r[5]); ls = split_lands(r[6])
            people.append({'uid': u, 'name': S(r[1]), 'email': S(r[2]), 'first': fd(r[3]), 'last': fd(r[4]), 'rank': rk, 'sex': S(r[7]), 'lands': ls,
                           'accepted': x['accepted'], 'pending': x['pending'], 'rejected': x['rejected'], 'reviewed': x['reviewed'],
                           'balance': (x['accepted'] - x.get('free', 0) - minus.get(u, 0) + MM.get(u, 0)) * p['edit']
                           + self.land_income(u, rk, ls)['coins'] + self.doc_share(u, rk, ls)['coins'] + x['ops'] - x['spent']})
        people.sort(key=lambda a: a['last'], reverse=True)
        cnt = {'новая': 0, 'внести': 0, 'сомнительно': 0, 'внесено': 0, 'отклонено': 0}
        for g in G: cnt[g['st']] = cnt.get(g['st'], 0) + 1
        recent = []
        for g in G[-300:][::-1]:
            r = g['rows'][0]; notes = []
            for x in g['rows']:
                n = S(x[13])
                if n and n not in notes: notes.append(n)
            recent.append({'date': fd(r[0]), 'status': g['st'], 'page': S(r[2]), 'recId': S(r[3]), 'sheet': S(r[4]), 'table': S(r[5]),
                           'fields': [{'col': S(x[6]), 'old': S(x[7]), 'now': S(x[8]), 'status': S(x[1])} for x in g['rows'] if S(x[6])],
                           'col': S(r[6]), 'old': S(r[7]), 'now': S(r[8]), 'why': S(r[9]), 'who': S(r[10]), 'note': '; '.join(notes)})
        return {'ok': True, 'people': people, 'edits': cnt, 'recent': recent, 'claims': self.claim_list(), 'prices': p, 'editsUrl': EDITS_URL}


def z(db): return Z(LS.load(db))
