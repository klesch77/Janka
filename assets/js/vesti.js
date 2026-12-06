/* пол: из таблицы «Люди» (m/f); если не указан — по имени: -а/-я/-a — женский, кроме мужских имён на -а (решение автора 01.12.2026) */
const MALE_A = new Set(['никита', 'кузьма', 'илья', 'фома', 'лука', 'савва', 'данила', 'гаврила', 'иона', 'миша', 'саша', 'паша', 'женя', 'ваня', 'дима', 'гена', 'нікіта', 'кузьма', 'ілля', 'nikita', 'kuzma', 'ilya', 'illia', 'ilja', 'luka', 'sasha', 'misha', 'kostya', 'jarema', 'barnaba', 'kosma', 'mikola', 'mykola', 'micha', 'andrea']);
function femOf(sex, name) {
  if (sex === 'f') return true;
  if (sex === 'm') return false;
  const w = String(name || '').trim().split(/[\s.·_]+/)[0].toLowerCase().replace(/[^a-zа-яёіўłńśćźżąę-]/g, '');
  if (w.length < 3 || MALE_A.has(w)) return false;
  return /[аяa]$/.test(w);
}
/* «Возный оглашает» (решение автора 30.11.2026): вести на главной — кто стал дедичем, калятаром, державцей, старостой,
   кто пожалован в сословие, какие документы прибыли (data/added.json), и вести, вписанные автором руками.
   Текст — в духе объявлений канцелярии ВКЛ (как привилей), английский — перевод. Данные — action «vesti» таблицы правок
   (лист «Вести»; см. tools/pravki-apps-script.gs). */
(function () {
  if (!document.getElementById('recent')) return;
  const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  window.JankaVestiOwn = true;   /* колонку рисует возный — map.js её не трогает (заголовок — сразу, без «Недавно добавлено») */
  { const h0 = document.getElementById('recent-title'); if (h0) h0.textContent = L3('Возный оглашает', 'Возны абвяшчае', 'The woźny proclaims'); }
  /* месяцы — как в листах канцелярии ВКЛ («месеца генвара …»), стилизованно (решение автора 01.12.2026) */
  const MON = ['генвара', 'фебраля', 'марца', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентебра', 'октебра', 'ноябра', 'декабра'];
  const MON_BE = ['генвара', 'фебраля', 'марца', 'апрэля', 'мая', 'іюня', 'іюля', 'аўгуста', 'сентэбра', 'актэбра', 'наябра', 'дзекабра'];
  const MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ord = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  const N = 8;   /* до восьми вестей; сколько влезет до нижней линии «Почему „Янка“» (решение автора 30.11.2026) */

  /* день — по центральноевропейскому времени (CET/CEST; решение автора 01.12.2026) */
  const TZ = 'Europe/Madrid';
  const cetDay = (iso) => { const s = String(iso || ''); if (s.length <= 10) return s;
    const t = Date.parse(s); if (!t) return s.slice(0, 10);
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); } catch (e) { return s.slice(0, 10); } };
  const day = (iso) => { const d = new Date(cetDay(iso) + 'T12:00:00');
    return LANG === 'en' ? `The ${ord(d.getDate())} day of ${MON_EN[d.getMonth()]}` : LANG === 'be' ? `Месяца ${MON_BE[d.getMonth()]}, ${d.getDate()} дня` : `Месеца ${MON[d.getMonth()]}, ${d.getDate()} дня`; };
  const list = (a, and) => (a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1]);

  async function names(keys) {
    const [V, P, U] = await Promise.all([loadJSON('data/villages.json').catch(() => []), loadJSON('data/places.json').catch(() => []), loadUezd().catch(() => ({ u: {}, w: {} }))]);
    const vm = Object.fromEntries(V.map((v) => [v.id, v.name])), pm = Object.fromEntries(P.map((p) => [p.id, p.name]));
    const om = keys.some((k) => k[0] === 'o') ? await osmNames(keys.filter((k) => k[0] === 'o')).catch(() => ({})) : {};
    const M = {};
    keys.forEach((l) => { const k = l[0], id = l.slice(2); const n = k === 'v' ? vm[id] : k === 'p' ? pm[id] : k === 'o' ? om[l] : k === 'w' ? (U.w || {})[id] : (U.u || {})[id]; if (n) M[l] = n; });
    return M;
  }
  const link = (k, label) => (k[0] === 'u' || k[0] === 'w' ? esc(label) : `<a href="${targetHref(k)}">${esc(label)}</a>`);

  /* весть о владениях: если в одной строке листа разные виды (первая выгрузка) — по предложению на вид */
  function landText(v, M) {
    const all = v.what.split(',').map((x) => x.trim()).filter((x) => M[x]); if (!all.length) return '';
    const by = {}; all.forEach((x) => { const k = x[0] === 'o' ? 'v' : x[0]; (by[k] = by[k] || []).push(x); });
    const order = ['u', 'w', 'p', 'v'].filter((k) => by[k]);
    return order.map((k, i) => landPart(v, M, by[k], i > 0)).join(' ');
  }
  function landPart(v, M, ks, more) {
    const f = femOf(v.sex, v.name), k = ks[0][0], one = ks.length === 1;
    const nm = (x) => (LANG === 'be' ? M[x].be || M[x].ru : LANG === 'en' ? M[x].en || M[x].ru : M[x].ru);
    const who = more ? L3(f ? 'Она же' : 'Он же', f ? 'Яна ж' : 'Ён жа', f ? 'She' : 'He') : `<b>${esc(v.name)}</b>`;
    if (LANG === 'en') {
      const items = list(ks.map((x) => link(x, nm(x))), 'and');
      if (k === 'p') return `${who} has been made kolator of ${one ? 'the church at ' : 'the churches at '}${items}.`;
      if (k === 'w') return `${who} has received ${items} to hold as dzierżawca.`;
      if (k === 'u') return `${who} has been made starosta of ${items}.`;
      return `${who} has received ${one ? 'the village of ' : 'the villages of '}${items} to hold as ${f ? 'dziedziczka' : 'dziedzic'}.`;
    }
    /* стилизованный старобелорусский канцелярский язык ВКЛ (решение автора 01.12.2026), без «ъ» */
    const be = LANG === 'be', and = be ? 'і' : 'и';
    const took = be ? (f ? 'узяла' : 'узяў') : (f ? 'взяла' : 'взял'), made = be ? (f ? 'учынена' : 'учынены') : (f ? 'учинена' : 'учинен');
    const items = (fn) => list(ks.map((x) => link(x, fn ? fn(nm(x)) : nm(x))), and);
    if (k === 'p') return `${who} ${made} ${be ? (f ? 'калятаркаю' : 'калятарам') : (f ? 'калятаркою' : 'калятором')} ${one ? 'храма' : be ? 'храмаў' : 'храмов'} ${items()}.`;
    if (k === 'w') return `${who} ${took} ${be ? 'у дзяржаву' : 'в державу'} ${items((n) => n.replace(/ая(\s)/, 'ую$1'))}.`;   /* «Дудичская волость» → «Дудичскую волость» */
    if (k === 'u') return `${who} ${made} ${be ? 'старастою' : 'старостою'}: ${items()}.`;
    return `${who} ${took} ${be ? 'у дзедзічнае дзяржанне' : 'в дедичное держанье'} ${one ? (be ? 'вёску' : 'деревню') : (be ? 'вёскі' : 'деревни')} ${items()}.`;
  }
  function rankText(v) {
    const f = femOf(v.sex, v.name), who = `<b>${esc(v.name)}</b>`, r = v.what;
    if (LANG === 'en') return `${who} has been raised to the rank of ${r === 'староста' ? 'starosta' : r === 'державца' ? 'dzierżawca' : f ? 'szlachcianka (noblewoman)' : 'szlachcic (nobleman)'}.`;
    if (LANG === 'be') return `${who} ${f ? 'пажалавана' : 'пажалаваны'} ${r === 'староста' ? 'у старасты' : r === 'державца' ? 'у дзяржаўцы' : 'да стану шляхецкага'}.`;
    return `${who} ${f ? 'пожалована' : 'пожалован'} ${r === 'староста' ? 'в старосты' : r === 'державца' ? 'в державцы' : 'до стану шляхетского'}.`;
  }
  /* вести о документах — тем же видом, только крупнее; три подачи (VAR, выбирает автор) */
  const VAR = +(new URLSearchParams(location.search).get('vs') || 2);
  const numOf = (a) => { const m = String((a.code || {}).ru || '').match(/([\d\s ]+)\s+запис/); return m ? +m[1].replace(/\D/g, '') : 0; };
  const fmtN = (n) => n.toLocaleString(LANG === 'en' ? 'en-GB' : 'ru-RU');
  const souls = (a) => /список|ревиз|инвентар|перепис|визитац/i.test((a.title || {}).ru || '');
  const duszy = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'душа' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? (LANG === 'be' ? 'душы' : 'души') : 'душ'; };
  const zap = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'запись' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'записи' : 'записей'; };
  function docText(a, snd) {
    if (a.kind === 'story') return storyText(a, snd);
    const t = `<a href="${esc(a.href)}"><b>${esc(pick(a.title))}</b></a>`, n = numOf(a), so = souls(a);
    const who = snd ? `<b>${esc(snd.name)}</b>` : '';
    const f = snd ? femOf(snd.sex, snd.name) : false, pl = !!(snd && snd.pl);   /* pl — индекс прислали вдвоём (и больше) */
    if (LANG === 'en') {
      const cnt = n ? ` — ${fmtN(n)} ${so ? 'souls' : 'entries'}` : '';
      if (VAR === 1) return `Brought to the chancery and entered in the books: ${t}${cnt}.`;
      if (VAR === 3) return `${t}: ${n ? `${fmtN(n)} ${so ? 'souls written down' : 'entries written down'}` : 'entered in the books'}${who ? `, sent by ${who}` : ''}.`;
      return who ? `${who} ${pl ? 'have' : 'has'} delivered to the chancery ${t}${cnt}.` : `Brought to the chancery: ${t}${cnt}.`;
    }
    if (LANG === 'be') {
      const zb = (x) => { const a = x % 10, b = x % 100; return a === 1 && b !== 11 ? 'запіс' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'запісы' : 'запісаў'; };
      const cb = n ? ` — ${fmtN(n)} ${so ? duszy(n) : zb(n)}` : '';
      if (VAR === 1) return `Да канцылярыі прывезена і да кніг упісана: ${t}${cb}.`;
      if (VAR === 3) return `${t}: ${n ? (so ? `перапісана ${fmtN(n)} ${duszy(n)}` : `упісана ${fmtN(n)} ${zb(n)}`) : 'упісана да кніг'}${who ? `, ${pl ? 'даслалі' : f ? 'даслала' : 'даслаў'} ${who}` : ''}.`;
      return who ? `${who} ${pl ? 'падалі' : f ? 'падала' : 'падаў'} да канцылярыі: ${t}${cb}.` : `Да канцылярыі прывезена: ${t}${cb}.`;
    }
    const cnt = n ? ` — ${fmtN(n)} ${so ? duszy(n) : zap(n)}` : '';
    if (VAR === 1) return `До канцелярыи привезено и до книг вписано: ${t}${cnt}.`;
    if (VAR === 3) return `${t}: ${n ? (so ? `переписано ${fmtN(n)} ${duszy(n)}` : `вписано ${fmtN(n)} ${zap(n)}`) : 'вписано до книг'}${who ? `, ${pl ? 'прислали' : f ? 'прислала' : 'прислал'} ${who}` : ''}.`;
    return who ? `${who} ${pl ? 'подали' : f ? 'подала' : 'подал'} до канцелярыи: ${t}${cnt}.` : `До канцелярыи привезено: ${t}${cnt}.`;
  }
  /* история храма (04.12.2026): «такие-то поделились историей» — тем же канцелярским слогом */
  function storyText(a, snd) {
    const t = `<a href="${esc(a.href)}"><b>${esc(pick(a.title))}</b></a>`, who = snd ? `<b>${esc(snd.name)}</b>` : '';
    const f = snd ? femOf(snd.sex, snd.name) : false, pl = !!(snd && snd.pl);
    if (LANG === 'en') return who ? `${who} ${pl ? 'have' : 'has'} told the chancery an old story, now written into the books: ${t}.` : `An old story has been written into the books: ${t}.`;
    if (LANG === 'be') return who ? `${who} ${pl ? 'падзяліліся' : f ? 'падзялілася' : 'падзяліўся'} з канцылярыяй даўняю гісторыяй, і тая ўпісана да кніг: ${t}.` : `Да кніг упісана даўняя гісторыя: ${t}.`;
    return who ? `${who} ${pl ? 'поделились' : f ? 'поделилась' : 'поделился'} с канцелярыею давнею историею, и та вписана до книг: ${t}.` : `До книг вписана давняя история: ${t}.`;
  }
  /* индекс прислали вдвоём (и больше): все отправители с тем же «что», что у первого, — одной вестью «Ирина и Игорь подали» (02.12.2026) */
  const joint = (ss) => { if (!ss || !ss.length) return null; const k = JSON.stringify(ss[0].what || ''), g = ss.filter((x) => JSON.stringify(x.what || '') === k && (x.sec || '') === (ss[0].sec || ''));
    return g.length > 1 ? { name: g.map((x) => x.name).join(L3(' и ', ' і ', ' and ')), pl: true } : ss[0]; };
  /* имена отправителей — нынешние, из листа «Люди» по UID (в JSON документа — имя на момент присылки), 02.12.2026 */
  const liveJoint = async (ss) => joint(ss && ss.length ? await liveNames(ss.map((x) => ({ ...x })), 'uid', 'name') : ss);
  async function senderOf(a) {   /* кто прислал — из JSON прихода (senders) */
    const m = /derevnja\.html\?v=([^&#]+)/.exec(a.href || '');   /* документы мест — senders у документа места (с 01.12.2026) */
    if (m) { try { const j = await loadJSON(`data/villages/${m[1]}.json`); const tk = /^d:/.test(a.key || '') ? a.key.slice(2).split('#')[0] : ''   /* «d:<документ>#<место>» — новая деревня сборного документа (06.12.2026) */, ds = (j.docs || []).filter((x) => x.senders && x.senders.length); const d = tk ? ds.find((x) => ((x.title || {}).ru || '') === tk) : ds[0]; return d ? await liveJoint(d.senders) : null;   /* 05.12.2026: подписи у документа нет — без имени, но не чужое (Сорога приписывалась Телюку) */   /* документ — по названию из ключа «d:…», а не первый попавшийся (01.12.2026: инвентарь Старинок приписывался Миките) */ } catch (e) { return null; } }
    /* весть о документе целиком ведёт на его страницу (dokument.html?d=<ключ>, 06.12.2026) — подпись берём у этого документа в JSON его мест (Харитоны, Кошелево: «привезено» без имени) */
    const md = /dokument\.html\?d=([^&#]+)/.exec(a.href || '');
    if (md) { const key = decodeURIComponent(md[1]);
      for (const pid of a.places || []) { try { const j = await loadJSON(`data/villages/${pid}.json`), d = (j.docs || []).find((x) => x.key === key && x.senders && x.senders.length); if (d) return await liveJoint(d.senders); } catch (e) { /* следующее место */ } }
      return null; }
    if (!/^p:/.test(a.key || '')) return null;
    /* «p:<храм>#list-<год>» — список прихожан храма с метриками (03.12.2026): отправители списка; у строки метрик — сначала отправители записей */
    const [pid, part] = a.key.slice(2).split('#');
    try { const j = await loadJSON(`data/parishes/${pid}.json`), ss = j.senders || [];
      const sec = part && /^(conv|vyp|hist)/.test(part) ? part.replace(/-.*/, '') : part ? 'lists' : '', rec = ss.filter((x) => !['lists', 'conv', 'vyp', 'hist'].includes(x.sec));   /* «#conv-…» — дело о переходе (03.12.2026) */
      const pick = sec ? ss.filter((x) => x.sec === sec) : (rec.length ? rec : ss);
      return await liveJoint(pick); } catch (e) { return null; }
  }

  (async () => {
    const tip = L3('Возный — служебный человек суда в Великом Княжестве Литовском: вручал позвы, вводил во владение имениями и оглашал решения. Здесь он оглашает, кто чем пожалован на сайте, какие документы прибыли и какие важные перемены случились на сайте.',
      'Возны — службовы чалавек суда ў Вялікім Княстве Літоўскім: уручаў позвы, уводзіў у валоданне маёнткамі і абвяшчаў рашэнні. Тут ён абвяшчае, хто чым пажалаваны на сайце, якія дакументы прыбылі і якія важныя змены адбыліся на сайце.',
      'The woźny was a court officer in the Grand Duchy of Lithuania: he served summonses, put people in possession of estates and proclaimed decisions. Here he proclaims who has been granted what on the site, which documents have arrived and what important changes the site has seen.');
    /* быстро (02.12.2026): прежний блок «Недавно добавлено» (map.js) больше не мелькает, пока сервер отвечает. Сразу рисуем
       вести из прошлого ответа (localStorage этого устройства; в первый раз — только документы), потом — свежие с сервера. */
    const added = await loadJSON('data/added.json').catch(() => []);
    const CK = 'janka-vesti-srv';
    let cached = null; try { cached = JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) {}
    let headDone = false, shownKey = null, fitNow = () => {};
    const freshP = (async () => {
      for (let i = 0; i < 40 && !window.JANKA_EDITS; i++) await new Promise((r) => setTimeout(r, 100));   /* адрес скрипта — из firebase-config.js */
      return window.JANKA_EDITS ? fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"action":"vesti"}' }).then((r) => r.json()).catch(() => null) : null;
    })();
    await show(cached, false);
    const srv = await freshP;
    if (srv && srv.vesti) { try { localStorage.setItem(CK, JSON.stringify({ vesti: srv.vesti })); } catch (e) {} }
    await show(srv || cached, true);

  async function show(srv, last) {
    const key = JSON.stringify((srv && srv.vesti) || []); if (key === shownKey) return; shownKey = key;
    const items = [];
    /* одна весть на человека за день (решение автора 01.12.2026): пожалование в сословие и все владения этого дня — одной строкой */
    const byDay = new Map();
    /* владение, которое человек уже получал раньше, второй раз не оглашается (01.12.2026) */
    const seenL = new Map(), tOf = (d) => Date.parse(String(d).length > 10 ? d : d + 'T12:00:00') || 0;
    const V0 = ((srv && srv.vesti) || []).slice().sort((x, y) => tOf(x.date) - tOf(y.date)).map((v) => {
      if (v.kind !== 'land' || !v.uid) return v;
      const S = seenL.get(v.uid) || new Set(); seenL.set(v.uid, S);
      const fresh = String(v.what || '').split(',').map((x) => x.trim()).filter((x) => x && !S.has(x));
      fresh.forEach((x) => S.add(x));
      return fresh.length ? Object.assign({}, v, { what: fresh.join(', ') }) : null;
    }).filter(Boolean);
    V0.forEach((v) => {
      if ((v.kind !== 'land' && v.kind !== 'rank') || !v.uid) { items.push({ date: v.date, v }); return; }
      /* вместе — только близкие по времени (≤ 3 ч от последней вести этого человека) и в один день по CET; старое не «всплывает» к новому */
      const k = v.uid + '|' + cetDay(v.date);
      let g = byDay.get(k);
      const tv = Date.parse(String(v.date).length > 10 ? v.date : v.date + 'T12:00:00') || 0, tg = g ? (Date.parse(String(g.date).length > 10 ? g.date : g.date + 'T12:00:00') || 0) : 0;
      if (g && Math.abs(tv - tg) > 3 * 3600 * 1000) g = null;
      if (!g) { g = { date: v.date, v: Object.assign({}, v, { kind: 'day', rankV: null, landV: null }) }; byDay.set(k, g); items.push(g); }
      if (v.kind === 'rank') g.v.rankV = g.v.rankV || v;
      else g.v.landV = g.v.landV ? Object.assign({}, g.v.landV, { what: [...new Set((g.v.landV.what + ', ' + v.what).split(',').map((s) => s.trim()).filter(Boolean))].join(', ') }) : v;   /* одно и то же владение дважды — один раз */
      if (String(v.date) > String(g.date)) g.date = v.date;
    });
    added.forEach((a) => items.push({ date: String(a.date || ''), a }));   /* все документы — для листания (03.12.2026) */
        const tm = (d) => Date.parse(d.length > 10 ? d : d + 'T12:00:00') || 0;   /* по времени: свежее сверху */
    items.sort((x, y) => tm(y.date) - tm(x.date));
    /* фильтр «все вести / только документы» (решение автора 30.11.2026); выбор помнится в браузере */
    const docsAll = added.map((a) => ({ date: String(a.date || ''), a }));
    /* весть без текста (владение, уже оглашённое раньше) места в списке не занимает: берём с запасом, пустые отбрасываем,
       потом первые N (03.12.2026: иначе после повторных пожалований оставалось три вести на всю колонку) */
    const pickTop = (only) => (only ? docsAll : items);
    const keys = [...new Set(items.filter((x) => x.v && x.v.kind === 'day' && x.v.landV).flatMap((x) => x.v.landV.what.split(',').map((s) => s.trim())))];
    const M = keys.length ? await names(keys) : {};
    /* отправители документов — только для показываемой страницы (файл храма/места на документ) */
    const SND = new Map();
    const ensureSnd = async (arr) => { const need = arr.filter((x) => x.a && !SND.has(x.a)); const r = await Promise.all(need.map((x) => senderOf(x.a))); need.forEach((x, i) => SND.set(x.a, r[i])); };
    /* листание (решение автора 03.12.2026): страница — сколько влезет в колонку; «← новее» / «раньше →».
       Дата — у первой вести дня и у первой вести страницы (решение автора 30.11.2026) */
    const PG = 30;
    const entries = (arr) => arr.filter((x) => !!li(x, false));
    const render = async (E, from) => { const part = E.slice(from, from + PG); await ensureSnd(part); let prev = ''; return part.map((x) => { const d = cetDay(x.date), h = li(x, d !== prev); prev = d; return h; }); };
    const li = (x, withDate) => {
      let t = '';
      if (x.a) t = docText(x.a, SND.get(x.a));
      else if (x.v.kind === 'day') {
        const r = x.v.rankV ? rankText(x.v.rankV) : '', l = x.v.landV ? landText(x.v.landV, M) : '';
        const who = `<b>${esc(x.v.name)}</b> `;
        t = r && l && l.startsWith(who) ? r.replace(/\.$/, '') + ' ' + L3('и', 'і', 'and') + ' ' + l.slice(who.length) : r || l;
      }
      else if (x.v.kind === 'text') t = esc(L3(x.v.ru, x.v.be || x.v.ru, x.v.en || x.v.ru))
        /* колонка «Что» — страница сайта (poisk, pravila…): ссылка в конце вести (02.12.2026) */
        + (/^[a-z][a-z-]*(#[a-z-]+)?$/.test(x.v.what || '') ? ` <a href="${x.v.what.replace(/^([a-z-]+)/, '$1.html')}">${esc(L3('Открыть →', 'Адкрыць →', 'Open →'))}</a>` : '');   /* «akkaunt#tag-slot» — место на странице */
      return t ? `<li class="vs${x.a ? ' vs-doc' : ''}${withDate ? ' vs-day' : ''}">${withDate ? `<time>${esc(day(x.date))}</time>` : ''}<p>${t}</p></li>` : '';
    };
    let only = false; try { only = localStorage.getItem('janka-vesti-docs') === '1'; } catch (e) {}
    let E = entries(pickTop(only)), starts = [0];
    const html = await render(E, 0);
    if (!html.length) { if (last && !document.querySelector('#recent li')) { window.JankaVestiOwn = false; document.dispatchEvent(new Event('janka-vesti')); } return; }   /* вестей нет — прежний блок map.js */
    const ul = document.getElementById('recent'); ul.innerHTML = html.join('');
    /* колонка вестей кончается по нижней линии «Почему „Янка“»: лишние вести снизу убираем (не меньше трёх) */
    const left = ul.closest('.recent').previousElementSibling;
    let cur = html;
    let shown = 0;
    const fit = () => {
      ul.innerHTML = cur.join('');
      const side = left && ul.closest('.recent').offsetTop === left.offsetTop;
      if (!side) { while (ul.children.length > N) ul.lastElementChild.remove(); shown = ul.children.length; pager(); return; }   /* узкий экран — по N на странице */
      const bottom = (el) => el.getBoundingClientRect().bottom;
      ul.style.justifyContent = 'flex-start';
      /* последний видимый блок левой колонки: счётчик «храмов / мест» появляется позже вестей, пока он скрыт — меряли по нулю
         и оставляли три вести, растянутые на всю высоту (03.12.2026) */
      const lastVis = [...left.children].reverse().find((el) => el.getBoundingClientRect().height > 0) || left;
      while (ul.children.length > 3 && bottom(ul.lastElementChild) > bottom(lastVis) + 2) ul.lastElementChild.remove();
      ul.style.justifyContent = '';
      shown = ul.children.length; pager();
    };
    /* «← новее · стр. N · раньше →» под вестями */
    const pager = () => {
      let pg = document.querySelector('.vs-pg');
      if (!pg) { pg = document.createElement('div'); pg.className = 'vs-pg'; ul.after(pg);
        pg.onclick = async (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return;
          if (b.dataset.p === '1') starts.push(starts[starts.length - 1] + shown); else if (starts.length > 1) starts.pop();
          cur = await render(E, starts[starts.length - 1]); fit(); ul.closest('.recent').scrollIntoView({ block: 'nearest' }); }; }
      const from = starts[starts.length - 1], more = from + shown < E.length;
      pg.hidden = starts.length === 1 && !more;
      pg.innerHTML = `<button type="button" data-p="-1"${starts.length > 1 ? '' : ' disabled'}>← ${esc(L3('новее', 'навейшыя', 'newer'))}</button><span>${starts.length}</span><button type="button" data-p="1"${more ? '' : ' disabled'}>${esc(L3('раньше', 'раней', 'older'))} →</button>`;
    };
    fitNow = fit; fit();
    if (!headDone) { headDone = true; let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => fitNow(), 150); });
      if (left && window.ResizeObserver) new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => fitNow(), 150); }).observe(left);   /* левая колонка выросла (счётчик, шрифты) — подогнать заново */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitNow()); }
    const h = document.getElementById('recent-title');
    const fb = document.querySelector('.vs-flt');
    if (fb) fb.onclick = (e) => { const b = e.target.closest('button'); if (!b) return;
        only = b.dataset.d === '1'; try { localStorage.setItem('janka-vesti-docs', only ? '1' : '0'); } catch (x) {}
        fb.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        E = entries(pickTop(only)); starts = [0]; render(E, 0).then((h) => { cur = h; fit(); }); };
    if (h && !fb) {
      h.innerHTML = `<span class="tip" tabindex="0" data-tip="${esc(tip)}">${esc(L3('Возный', 'Возны', 'The woźny'))}</span> ${esc(L3('оглашает', 'абвяшчае', 'proclaims'))}`;
      const f = document.createElement('div'); f.className = 'vs-flt'; f.setAttribute('role', 'group');
      f.innerHTML = [[0, L3('все', 'усе', 'all')], [1, L3('документы', 'дакументы', 'documents')]]
        .map(([k, n]) => `<button type="button" data-d="${k}" aria-pressed="${!!k === only}">${esc(n)}</button>`).join('');
      const row = document.createElement('div'); row.className = 'vs-head'; h.replaceWith(row); row.append(h, f);
      f.onclick = (e) => { const b = e.target.closest('button'); if (!b) return;
        only = b.dataset.d === '1'; try { localStorage.setItem('janka-vesti-docs', only ? '1' : '0'); } catch (x) {}
        f.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        E = entries(pickTop(only)); starts = [0]; render(E, 0).then((h) => { cur = h; fit(); }); };
    }
    document.dispatchEvent(new Event('janka-vesti'));
  }
  })();
})();
