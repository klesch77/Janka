/* Кошелёк в аккаунте: монеты сайта и доступ (решение автора 28.11.2026).
   1 злотый = 30 грошей, 1 талер = 8 злотых = 240 грошей. Внесённая правка — 1 грош; дедичу — 1 грош за 10 разобранных; монеты за материалы,
   работу и оплату начисляет составитель (лист «Операции» таблицы правок). Покупки — лист «Доступ».
   Всё считает сервер (Apps Script, window.JANKA_EDITS): браузер только показывает и просит купить. */
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
const UNITS = [
  { v: 240, cls: 'tal', w: (n) => L3(plural(n, 'талер', 'талера', 'талеров'), plural(n, 'талер', 'талеры', 'талераў'), n === 1 ? 'thaler' : 'thalers') },
  { v: 30, cls: 'zl', w: (n) => L3(plural(n, 'злотый', 'злотых', 'злотых'), plural(n, 'злоты', 'злотыя', 'злотых'), n === 1 ? 'złoty' : 'złote') },
  { v: 1, cls: 'gr', w: (n) => L3(plural(n, 'грош', 'гроша', 'грошей'), plural(n, 'грош', 'грошы', 'грошаў'), n === 1 ? 'grosz' : 'grosze') },
];
/* сумма в грошах → «1 талер 2 злотых 5 грошей» с монетками */
function money(gr, plain) {
  let left = Math.max(0, gr | 0); const parts = [];
  UNITS.forEach((u) => { const n = Math.floor(left / u.v); left -= n * u.v; if (n) parts.push([n, u]); });
  if (!parts.length) parts.push([0, UNITS[2]]);
  return parts.map(([n, u]) => (plain ? `${n} ${u.w(n)}` : `<span class="coin-amt"><i class="coin ${u.cls}" aria-hidden="true"></i>${n} ${esc(u.w(n))}</span>`)).join(plain ? ' ' : ' ');
}
window.JankaMoney = money;

const S = {
  title: L3('Имущество', 'Маёмасць', 'Property'),
  bal: L3('На счету', 'На рахунку', 'Balance'),
  rate: L3('1 злотый = 30 грошей · 1 талер = 8 злотых', '1 злоты = 30 грошаў · 1 талер = 8 злотых', '1 złoty = 30 grosze · 1 thaler = 8 złote'),
  earn: L3('Как получить монеты', 'Як атрымаць манеты', 'How to earn coins'),
  earn1: (p) => L3(`за каждую внесённую правку — ${money(p.edit, 1)} (кнопка ✎ в строке любой записи);`, `за кожную ўнесеную праўку — ${money(p.edit, 1)} (кнопка ✎ у радку любога запісу);`, `${money(p.edit, 1)} for every accepted correction (the ✎ button in any record row);`),
  earn2: L3('за присланные материалы (сканы, индексы), за работу над индексом или за денежную поддержку — монеты начисляет составитель.', 'за дасланыя матэрыялы (сканы, індэксы), за працу над індэксам або за грашовую падтрымку — манеты налічвае складальнік.', 'for materials sent in (scans, indexes), for work on the index or for financial support — coins are credited by the compiler.'),
  edits: (e) => L3(`внесено ${e.accepted} · ждут ${e.new + e.doubt} · отклонено ${e.rejected}`, `унесена ${e.accepted} · чакаюць ${e.new + e.doubt} · адхілена ${e.rejected}`, `${e.accepted} accepted · ${e.new + e.doubt} pending · ${e.rejected} declined`),
  access: L3('Доступ', 'Доступ', 'Access'),
  allTill: (d) => L3(`ко всем записям — до ${d}`, `да ўсіх запісаў — да ${d}`, `to all records — until ${d}`),
  allNo: L3('ко всем записям — нет', 'да ўсіх запісаў — няма', 'to all records — none'),
  /* пока записи не закрыты (window.JANKA_OPEN в firebase-config.js), доступ есть у всех */
  allOpen: L3('пока доступ ко всем записям открыт всем', 'пакуль доступ да ўсіх запісаў адкрыты ўсім', 'for now, all records are open to everyone'),
  openNote: L3('покупать пока не нужно', 'купляць пакуль не трэба', 'no need to buy yet'),
  items: L3('Открыты навсегда:', 'Адкрыты назаўсёды:', 'Unlocked for good:'),
  buyMonth: (p) => L3(`Месяц ко всем записям — ${money(p.month, 1)}`, `Месяц да ўсіх запісаў — ${money(p.month, 1)}`, `A month of access to all records — ${money(p.month, 1)}`),
  extend: L3('Продлить', 'Падоўжыць', 'Extend'),
  buy: L3('Купить', 'Купіць', 'Buy'),
  short: (n) => L3(`не хватает: ${n}`, `не хапае: ${n}`, `${n} short`),
  itemHint: (p) => L3(`Отдельный храм или место можно открыть навсегда за ${money(p.item, 1)} — на его странице.`, `Асобны храм або месца можна адкрыць назаўсёды за ${money(p.item, 1)} — на яго старонцы.`, `A single church or place can be unlocked for good for ${money(p.item, 1)} — on its page.`),
  editsT: L3('Правки', 'Праўкі', 'Corrections'),
  earnT: L3('Как получить монеты', 'Як атрымаць манеты', 'How to earn coins'),
  /* «Как получить монеты» — по сословию человека (решение автора 30.11.2026) */
  earnList: (p, m) => {
    const r = (m && m.rank) || '', ls = (m && m.lands) || [], has = (pre) => ls.some((x) => x.indexOf(pre) === 0);
    const out = [L3(`${money(p.edit, 1)} — за каждую свою внесённую правку: исправление записи (кнопка ✎\uFE0E), название или точку места, подтверждённое воспоминание`,
      `${money(p.edit, 1)} — за кожную сваю ўнесеную праўку: выпраўленне запісу (кнопка ✎\uFE0E), назву ці пункт месца, пацверджаны ўспамін`,
      `${money(p.edit, 1)} for each of your accepted corrections: a record fix (the ✎\uFE0E button), a place name or location, a confirmed memory`)];
    if (r === 'державца' || r === 'староста' || r === 'великий князь') out.push(L3(`${money(p.edit, 1)} — за каждую деревню, добавленную в вашу волость (раздел «Деревни волости» в «Управлении владением»); перенос между волостями монет не даёт`,
      `${money(p.edit, 1)} — за кожную вёску, дададзеную ў вашу воласць (раздзел «Вёскі воласці» ў «Кіраванні ўладаннем»); перанос паміж валасцямі манет не дае`,
      `${money(p.edit, 1)} for each village added to your volost (“Villages of the volost” under “Managing your lands”); moving between volosts earns nothing`));
    const parts = [];
    if (r === 'великий князь') parts.push(L3('за каждые 100 правок по всему сайту', 'за кожныя 100 правак па ўсім сайце', 'per 100 corrections across the site'));
    if (has('v:') || has('o:')) parts.push(L3('за каждые 10 — в ваших деревнях', 'за кожныя 10 — у вашых вёсках', 'per 10 in your villages'));
    if (has('p:')) parts.push(L3('за каждые 20 — в ваших храмах', 'за кожныя 20 — у вашых храмах', 'per 20 in your churches'));
    if (has('w:')) parts.push(L3('за каждые 25 — во всей вашей волости', 'за кожныя 25 — ва ўсёй вашай воласці', 'per 25 in your whole volost'));
    if (has('u:')) parts.push(L3('за каждые 50 — во всём вашем уезде', 'за кожныя 50 — ва ўсім вашым павеце', 'per 50 in your whole district'));
    if (parts.length) out.push(L3('Доход с владений — грош с чужих правок: ', 'Даход з уладанняў — грош з чужых правак: ', 'Income from your lands — a grosz from others’ corrections: ') + parts.join('; ') +
      L3('. Правкой считается и отклонённая правка, и подтверждённое или удалённое воспоминание; свои правки дают только грош автору.', '. Праўкай лічыцца і адхіленая праўка, і пацверджаны або выдалены ўспамін; свае праўкі даюць толькі грош аўтару.', '. Declined corrections and confirmed or deleted memories count too; your own corrections earn only the author’s grosz.'));
    else if (r && r !== 'крестьянин') out.push(L3('Доход с владений появится, когда великий князь даст вам деревню, храм, волость или уезд.', 'Даход з уладанняў з’явіцца, калі вялікі князь дасць вам вёску, храм, воласць або павет.', 'Income from lands will appear once the grand duke grants you a village, church, volost or district.'));
    else out.push(L3('Доход с владений вы не получаете: он идёт дедичам, калятарам, державцам, старостам и великому князю.', 'Даход з уладанняў вы не атрымліваеце: ён ідзе дзедзічам, калятарам, дзяржаўцам, старастам і вялікаму князю.', 'You receive no income from lands: it goes to dziedzics, kolators, dzierżawcas, starostas and the grand duke.'));
    out.push(L3('за сканы, индексы, работу над индексом или поддержку — начисляет составитель', 'за сканы, індэксы, працу над індэксам або падтрымку — налічвае складальнік', 'for scans, indexes, work on the index or support — credited by the compiler'));
    return out;
  },
  itemOffer: (p) => L3(`Храм или место навсегда — ${money(p.item, 1)}`, `Храм або месца назаўсёды — ${money(p.item, 1)}`, `A church or place for good — ${money(p.item, 1)}`),
  itemWhere: L3('покупается на его странице', 'купляецца на яго старонцы', 'bought on its page'),
  rankT: L3('Сословие', 'Саслоўе', 'Estate'),
  landsT: L3('Дедич в', 'Дзедзіч у', 'Dziedzic of'),
  /* что может сословие — во всплывающей подсказке у титула (решение автора 29.11) */
  rankTip: (r, sex) => { const T = rankName(r, sex), D = dedName(sex).toLowerCase(); return T[0].toUpperCase() + T.slice(1) + ' — ' + ({
    'великий князь': L3('составитель сайта: правки вносятся в таблицы сразу; назначает сословия, владения дедичей и уезды старост.',
      'складальнік сайта: праўкі ўносяцца ў табліцы адразу; прызначае саслоўі, уладанні дзедзічаў і паветы старастаў.',
      'the compiler of the site: corrections go into the tables at once; assigns estates, dziedzics’ lands and starostas’ districts.'),
    'староста': L3('держит уезд: в храмах и деревнях уезда правки записей, названий и точек вносятся сразу, туда же приходят на разбор правки и воспоминания других. В ВКЛ староста — наместник великого князя в повете.',
      'трымае павет: у храмах і вёсках павета праўкі запісаў, назваў і пунктаў уносяцца адразу, туды ж прыходзяць на разбор праўкі і ўспаміны іншых. У ВКЛ стараста — намеснік вялікага князя ў павеце.',
      'holds a district: in its churches and villages corrections of records, names and locations go in at once, and others’ corrections and memories come for review. In the Grand Duchy the starosta was the grand duke’s governor of a district.'),
    'державца': L3('держит волость: в её храмах и деревнях правки записей, названий и точек вносятся сразу, туда же приходят на разбор правки и воспоминания других. В ВКЛ державца — держатель волости от имени великого князя или владельца, ниже старосты.',
      'трымае воласць: у яе храмах і вёсках праўкі запісаў, назваў і пунктаў уносяцца адразу, туды ж прыходзяць на разбор праўкі і ўспаміны іншых. У ВКЛ дзяржаўца — трымальнік воласці ад імя вялікага князя ці ўладальніка, ніжэй за старасту.',
      'holds a volost: in its churches and villages corrections of records, names and locations go in at once, and others’ corrections and memories come for review. In the Grand Duchy the dzierżawca held a volost for the grand duke or the owner, below the starosta.'),
    'шляхтич': L3(`${D} отдельных деревень или калятар храмов: там правки записей, названий и точек вносятся сразу, туда же приходят на разбор правки и воспоминания других. В остальных местах правки идут на проверку.`,
      `${D} асобных вёсак ці калятар храмаў: там праўкі запісаў, назваў і пунктаў уносяцца адразу, туды ж прыходзяць на разбор праўкі і ўспаміны іншых. У астатніх месцах праўкі ідуць на праверку.`,
      `${D} of particular villages or kolator of churches: there corrections of records, names and locations go in at once, and others’ corrections and memories come for review. Elsewhere corrections are reviewed.`),
  }[r] || L3('правки идут на проверку; за каждую внесённую — грош. Дедичем деревни или калятаром храма делает великий князь.',
    'праўкі ідуць на праверку; за кожную ўнесеную — грош. Дзедзічам вёскі ці калятарам храма робіць вялікі князь.',
    'corrections are reviewed; each accepted one earns a grosz. The grand duke can make you the dziedzic of a village or kolator of a church.')); },
  hist: L3('История', 'Гісторыя', 'History'),
  /* «Скарбовая книга» — приходы и расходы (решение автора 30.11.2026: вместо «Как получить монеты»; та — подсказкой у «На счету») */
  bookT: L3('Скарбовая книга', 'Скарбовая кніга', 'Treasury book'),
  bookTip: L3('Скарб — казна в Великом княжестве Литовском; скарбовые книги — записи её приходов и расходов. Здесь — ваши: сколько, за что и от кого.',
    'Скарб — казна ў Вялікім Княстве Літоўскім; скарбовыя кнігі — запісы яе прыходаў і выдаткаў. Тут — вашыя: колькі, за што і ад каго.',
    'Skarb was the treasury of the Grand Duchy of Lithuania; treasury books recorded its income and spending. Here are yours: how much, for what and from whom.'),
  bookNone: L3('Пока пусто: здесь появятся гроши за правки, сканы и индексы.', 'Пакуль пуста: тут з’явяцца грошы за праўкі, сканы і індэксы.', 'Empty for now: coins for corrections, scans and indexes will appear here.'),
  bookPage: (a, b) => L3(`${a} из ${b}`, `${a} з ${b}`, `${a} of ${b}`),
  bookPrev: L3('Предыдущие записи', 'Папярэднія запісы', 'Previous entries'),
  bookNext: L3('Следующие записи', 'Наступныя запісы', 'Next entries'),
  fromT: L3('от', 'ад', 'from'),
  whyEdits: (n) => L3(`внесённые правки: ${n}`, `унесеныя праўкі: ${n}`, `accepted corrections: ${n}`),
  whyReview: (n) => L3(`разбор правок и воспоминаний: ${n}, за каждые 10`, `разбор правак і ўспамінаў: ${n}, за кожныя 10`, `corrections and memories reviewed: ${n}, per 10`),
  whyLand: (spec) => { const c = {}; spec.split(',').forEach((x) => { const m2 = /^([a-z]+)(\d+)$/.exec(x); if (m2) c[m2[1]] = m2[2]; });
    const P = { d: L3('деревни', 'вёскі', 'villages'), k: L3('храмы', 'храмы', 'churches'), w: L3('волость', 'воласць', 'volost'), u: L3('уезд', 'павет', 'district'), all: L3('весь сайт', 'увесь сайт', 'whole site') };
    const det = Object.keys(P).filter((k) => c[k]).map((k) => `${P[k]} ${c[k]}`).join(', ');
    return L3('доход с владений', 'даход з уладанняў', 'income from lands') + (det ? ` (${L3('чужих правок', 'чужых правак', 'others’ corrections')}: ${det})` : ''); },
  whyMems: (n) => L3(`подтверждённые воспоминания: ${n}`, `пацверджаныя ўспаміны: ${n}`, `confirmed memories: ${n}`),
  whyPlaces: (n) => L3(`принятые названия и точки мест: ${n}`, `прынятыя назвы і пункты месцаў: ${n}`, `accepted place names and locations: ${n}`),
  whyFixed: (n) => L3(`ваши правки в сверенных записях, которые исправили другие: ${n}`, `вашы праўкі ў звераных запісах, якія выправілі іншыя: ${n}`, `your corrections in verified records that others fixed: ${n}`),
  whyShare: (n) => L3(`доля от присланных дел на ваших землях: ${n}`, `доля ад дасланых спраў на вашых землях: ${n}`, `share of documents sent in for your lands: ${n}`),
  whyVols: (n) => L3(`деревни, добавленные в волости: ${n}`, `вёскі, дададзеныя ў воласці: ${n}`, `villages added to volosts: ${n}`),
  bought: L3('куплено', 'набыта', 'bought'), month: L3('месяц ко всем записям', 'месяц да ўсіх запісаў', 'a month of all records'),
  load: L3('Загрузка…', 'Загрузка…', 'Loading…'),
  err: L3('Имущество сейчас не загрузилось. Попробуйте обновить страницу.', 'Маёмасць зараз не загрузілася. Паспрабуйце абнавіць старонку.', 'Your property could not be loaded. Please reload the page.'),
  verify: L3('Имущество появится, когда вы подтвердите почту.', 'Маёмасць з’явіцца, калі вы пацвердзіце пошту.', 'Your property will appear once you confirm your email.'),
  errBuy: { money: L3('Не хватает монет.', 'Не хапае манет.', 'Not enough coins.'), have: L3('Уже открыто.', 'Ужо адкрыта.', 'Already unlocked.') },
};
const fmtD = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

let ctx;
async function api(action, extra) {
  const u = ctx.auth.currentUser;
  /* деревня OSM (o:<id>) при первом действии получает адрес сайта v:<латинка> (решение автора 01.12.2026) */
  if (extra && action !== 'osmPlace' && action !== 'osmAdd' && typeof siteTarget === 'function') {
    extra = Object.assign({}, extra);
    if (/^o:\d+$/.test(extra.target || '')) extra.target = await siteTarget(extra.target);
    if (Array.isArray(extra.lands)) extra.lands = await Promise.all(extra.lands.map((x) => siteTarget(x)));
  }
  const send = (fresh) => jankaPost(window.JANKA_EDITS, async () => JSON.stringify(Object.assign({ action, token: await u.getIdToken(fresh) }, extra || {})), action);   /* сервер перезапускается — повтор (06.12.2026) */
  const r = await send(false);
  /* токен истёк, пока вкладка спала (журнал сервера 04.12.2026: «me · auth» у 20 человек) — один повтор со свежим */
  return r && r.ok === false && r.err === 'auth' ? send(true) : r;
}
window.JankaApi = (a, x) => api(a, x);
/* ---------- платные таблицы (решение автора 05.12.2026) ----------
   window.JankaTables(box, ids, bundle): кнопки «Excel» и «Для ИИ (.txt)» по каждой таблице (раздел храма, список, документ).
   Файл отдаёт сервер (POST /api/tablica): владельцам, держателям мест и купившим. Не куплено — окно «Купить за N грошей»
   (action kupitTablicu), потом сразу скачивание. bundle — 'p:<храм>': «Все разделы» со скидкой. */
const TBS = {
  have: L3('У вас эта таблица уже открыта — гроши не списаны.', 'У вас гэтая табліца ўжо адкрыта — грошы не спісаныя.', 'This table is already open to you — nothing was charged.'),
  buy: (n) => L3(`Купить за ${n} ${plural(n, 'грош', 'гроша', 'грошей')}`, `Купіць за ${n} ${plural(n, 'грош', 'грошы', 'грошаў')}`, `Buy for ${n} grosze`),
  lead: L3('Таблица платная: один раз купили — скачиваете сколько угодно, Excel и файл для ИИ. Доход получает составитель индекса, 30 % держава берёт мытом на административные расходы.',
    'Табліца платная: адзін раз купілі — спампоўваеце колькі заўгодна, Excel і файл для ШІ. Даход атрымлівае складальнік індэкса, 30 % дзяржава бярэ мытам на адміністрацыйныя выдаткі.',
    'The table is paid: buy once and download any time, Excel and the AI file. The income goes to whoever compiled the index; the state takes 30 % as toll for administrative costs.'),
  bal: (n) => L3(`У вас ${n} ${plural(n, 'грош', 'гроша', 'грошей')}.`, `У вас ${n} ${plural(n, 'грош', 'грошы', 'грошаў')}.`, `You have ${n} grosze.`),
  money: L3('Не хватает грошей. Их дают за правки, воспоминания и присланные документы.', 'Не хапае грошаў. Іх даюць за праўкі, успаміны і дасланыя дакументы.', 'Not enough grosze. You earn them for corrections, memories and documents you send.'),
  all: L3('Все разделы', 'Усе раздзелы', 'All sections'),
  off: L3('скидка 25 %', 'зніжка 25 %', '25 % off'),
  err: L3('Не получилось. Попробуйте ещё раз.', 'Не атрымалася. Паспрабуйце яшчэ раз.', 'Something went wrong. Please try again.'),
  cancel: L3('Отмена', 'Адмена', 'Cancel'),
};
async function tableFile(id, fmt) {
  const u = ctx.auth.currentUser;
  const send = async (fresh) => fetch(JANKA_API + '/api/tablica', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: await u.getIdToken(fresh), t: id, fmt }) });
  let r = await send(false);
  if ((r.headers.get('content-type') || '').includes('json')) { const j = await r.json(); if (j.err === 'auth') { r = await send(true); if ((r.headers.get('content-type') || '').includes('json')) return r.json(); } else return j; }
  const blob = await r.blob(), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = id.replace(/[:]/g, '-') + (fmt === 'txt' ? '-dlya-ii.txt' : '.xlsx'); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  return { ok: true };
}
function tableBuy(id, price, title) {
  return new Promise(async (done) => {
    let me = null; try { me = await getMe(ctx.auth.currentUser.uid); } catch (e) {}
    const bal = me && typeof me.balance === 'number' ? me.balance : null;
    let d = document.getElementById('tb-dlg'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'tb-dlg'; d.className = 'acct-dlg';
    d.innerHTML = `<button type="button" class="al-x" aria-label="${esc(TBS.cancel)}">×</button><h2>${esc(title)}</h2>
      <p class="mem-rules">${esc(TBS.lead)}</p>${bal != null ? `<p class="mem-rules">${esc(TBS.bal(bal))}</p>` : ''}<p class="al-msg" role="status">${bal != null && bal < price ? esc(TBS.money) : ''}</p>
      <div class="mem-btns"><button type="button" class="al-main"${bal != null && bal < price ? ' disabled' : ''}>${esc(TBS.buy(price))}</button><button type="button" class="linkbtn" data-c>${esc(TBS.cancel)}</button></div>`;
    document.body.appendChild(d); d.showModal();
    const close = (v) => { d.close(); d.remove(); done(v); };
    d.querySelector('.al-x').onclick = () => close(false); d.querySelector('[data-c]').onclick = () => close(false);
    d.querySelector('.al-main').onclick = async (ev) => {
      ev.target.disabled = true; const msg = d.querySelector('.al-msg'); msg.textContent = '…';
      try { const r = await api('kupitTablicu', { t: id }); if (r && r.ok) return close(true);
        if (r && (r.err === 'have' || r.err === 'free')) { msg.textContent = TBS.have; msg.classList.add('ok'); setTimeout(() => close(true), 1600); return; }   /* 07.12.2026: князю «купить» показывало как покупку, хотя ничего не списано */
        msg.textContent = r && r.err === 'money' ? TBS.money : TBS.err; }
      catch (e) { msg.textContent = TBS.err; }
      ev.target.disabled = false;
    };
  });
}
window.JankaTables = async function (box, ids, bundle) {
  let T = {}; try { T = await loadJSON('data/tablicy.json'); } catch (e) {}
  ids = ids.filter((i) => T[i]); if (!ids.length) { box.innerHTML = ''; return false; }
  const prOf = (i) => Math.max(1, +T[i].pr || 20), title = (i) => [pick(T[i].t || {}), pick(T[i].s || {})].filter(Boolean).filter((x, j, a) => j === 0 || !a[0].includes(x)).join(' — ');
  const bIds = bundle ? Object.keys(T).filter((k) => T[k].b === bundle) : [];
  /* навесной замок — таблица закрыта (не куплена и не своя); цена — во всплывающей подсказке (решение автора 05.12.2026) */
  const LOCK = '<svg class="tb-lock" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 10.6V7.4a4.8 4.8 0 0 1 9.6 0v3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4.6 11.2c0-.7.6-1.2 1.3-1.2h12.2c.7 0 1.3.5 1.3 1.2 0 4.6-2.2 8.2-5.4 10.1a2.3 2.3 0 0 1-4 0c-3.2-1.9-5.4-5.5-5.4-10.1z" fill="currentColor"/><circle cx="12" cy="14.2" r="1.6" fill="var(--paper, #fdfbf5)"/><path d="M11.2 15.2h1.6l.5 3.3h-2.6z" fill="var(--paper, #fdfbf5)"/><circle cx="6.9" cy="12.1" r=".7" fill="var(--paper, #fdfbf5)"/><circle cx="17.1" cy="12.1" r=".7" fill="var(--paper, #fdfbf5)"/></svg>';   /* навесной замок XVIII в.: скоба дугой, корпус «щитом» с заклёпками и фигурной скважиной */
  /* тот же замок, открытый (06.12.2026): скоба поднята и откинута вправо на правой дужке — таблица платная для других, а вам открыта */
  const LOCK_OPEN = LOCK.replace('class="tb-lock"', 'class="tb-lock open" overflow="visible"').replace('<path d="M7.2 10.6V7.4a4.8 4.8 0 0 1 9.6 0v3.2"', '<path transform="rotate(40 16.8 10.6)" d="M7.2 8.4V6a4.8 4.8 0 0 1 9.6 0v4.6"');   /* скоба поднята и повёрнута вправо — видно сразу */
  const tipOpen = (n) => L3(`Уже открыто · базовая стоимость ${n} ${plural(n, 'грош', 'гроша', 'грошей')}`, `Ужо адкрыта · базавы кошт ${n} ${plural(n, 'грош', 'грошы', 'грошаў')}`, `Already open · base price ${n} grosze`);
  const tip = (n) => L3(`Закрыто · ${n} ${plural(n, 'грош', 'гроша', 'грошей')}, один раз — потом бесплатно`, `Закрыта · ${n} ${plural(n, 'грош', 'грошы', 'грошаў')}, адзін раз — потым бясплатна`, `Locked · ${n} grosze, once — then free`);
  const row = (i, lab) => `<div class="tb-row" data-t="${esc(i)}" title="${esc(tip(prOf(i)))}"><span class="tb-name">${LOCK}${esc(lab)}</span>
      <button type="button" class="tb-dl primary" data-f="txt">${esc(L3('Для ИИ (.txt)', 'Для ШІ (.txt)', 'For AI (.txt)'))}</button><button type="button" class="tb-dl" data-f="xlsx">Excel</button></div>`;
  const allP = Math.round(bIds.reduce((a, k) => a + prOf(k), 0) * 0.75);
  box.innerHTML = ids.map((i) => row(i, ids.length > 1 || bundle ? pick(T[i].s || {}) || title(i) : title(i))).join('')
    + (bIds.length > 1 ? `<div class="tb-row tb-all" title="${esc(tip(allP) + ' · ' + TBS.off)}"><span class="tb-name">${LOCK}${esc(TBS.all)}</span><button type="button" class="tb-buyall">${esc(L3('Купить все разделы', 'Купіць усе раздзелы', 'Buy all sections'))}</button></div>` : '');
  /* открыто: своё (прислал), князь или уже куплено — замок снимается */
  (async () => {
    try {
      if (!ctx) ctx = await window.JankaReady; const u = ctx.auth.currentUser; if (!u) return;
      /* кошелёк мог не ответить (сервер перезапускался) — ещё попытки, иначе замки оставались закрытыми и у князя (07.12.2026) */
      let me = null; for (let i = 0; i < 4 && !me; i++) { try { me = await getMe(u.uid, i > 0); } catch (e) { await new Promise((r) => setTimeout(r, 1500 * (i + 1))); } }
      const items = (me && me.items) || [], gk = me && /великий князь/.test(String(me.rank || ''));
      box.querySelectorAll('.tb-row[data-t]').forEach((r) => { const e = T[r.dataset.t];
        if (gk || (e.to || []).includes(u.uid) || items.includes('t:' + r.dataset.t) || (e.b && items.includes('t:vse:' + e.b))) { const l = r.querySelector('.tb-lock'); if (l) l.outerHTML = LOCK_OPEN; r.title = tipOpen(prOf(r.dataset.t)); } });
      if ((bundle && items.includes('t:vse:' + bundle)) || !box.querySelector('.tb-row[data-t] .tb-lock:not(.open)')) box.querySelector('.tb-all')?.remove();   /* всё уже открыто — «Купить все» не нужно */
    } catch (e) {}
  })();
  box.querySelectorAll('.tb-dl').forEach((b) => b.addEventListener('click', async () => {
    if (!ctx) ctx = await window.JankaReady;
    if (!ctx.auth.currentUser) { if (window.JankaLogin) window.JankaLogin(); return; }
    const id = b.closest('.tb-row').dataset.t; b.disabled = true;
    try {
      let r = await tableFile(id, b.dataset.f);
      if (r && r.err === 'pay' && await tableBuy(id, prOf(id), title(id))) r = await tableFile(id, b.dataset.f);
      if (r && !r.ok && r.err !== 'pay') alert(TBS.err);
    } catch (e) { alert(TBS.err); }
    b.disabled = false;
  }));
  const ba = box.querySelector('.tb-buyall');
  if (ba) ba.addEventListener('click', async () => {
    if (!ctx) ctx = await window.JankaReady;
    if (!ctx.auth.currentUser) { if (window.JankaLogin) window.JankaLogin(); return; }
    if (await tableBuy('vse:' + bundle, allP, TBS.all)) { ba.disabled = true; ba.textContent = '✓'; }
  });
  return true;
};
window.JankaMe = async (fresh) => { if (!ctx) ctx = await window.JankaReady; return getMe(ctx.auth.currentUser.uid, fresh); };   /* звание и земли для окна правки (pravki.js), если кошелёк ещё не открывали в этой вкладке */

/* баланс: запрос к серверу не чаще раза в 10 минут на вкладку (сервер небыстрый, у Google есть квоты) */
let meFlight = null;   /* один запрос «me» за раз: два одновременных раньше давали две строки человека в листе «Люди» */
async function getMe(uid, fresh) {
  const k = 'janka-me-' + uid;
  if (!fresh) { try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < 600000) return c.m; } catch (e) {} }
  if (!meFlight) meFlight = api('me', { sex: sexOf(ctx.auth.currentUser) }).finally(() => { meFlight = null; });
  const m = await meFlight; if (!m.ok) throw new Error(m.err);
  m.sex = sexOf(ctx.auth.currentUser);
  try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), m })); } catch (e) {}
  return m;
}
/* монеты в шапке справа от имени — как баланс в старых онлайн-играх */
function headCoins(m) {
  const box = document.getElementById('acct'); if (!box) return;
  let a = box.querySelector('.acct-coins');
  if (!m) { if (a) a.remove(); return; }
  if (!a) { a = document.createElement('a'); a.className = 'acct-coins'; a.href = 'akkaunt.html#wallet'; box.appendChild(a); }
  let left = Math.max(0, m.balance | 0); const parts = [];
  UNITS.forEach((u) => { const n = Math.floor(left / u.v); left -= n * u.v; if (n || (u.v === 1 && !parts.length)) parts.push(`<span><i class="coin ${u.cls}" aria-hidden="true"></i>${n}</span>`); });
  a.innerHTML = parts.join('');
  a.title = `${S.bal}: ${money(m.balance, 1)}`;
}

/* облачко человека — одно на всех страницах (решение автора 30.11.2026): имя · сословие, владения, правки, «Написать» */
function dedCard(uid, P) {
  const fmt = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const ls = P.lands || [], uz = ls.filter((x) => x[0] === 'u'), wz = ls.filter((x) => x[0] === 'w'), kk = ls.filter((x) => x[0] === 'p'), dd = ls.filter((x) => x[0] === 'v' || x[0] === 'o');
  return `<span class="ded-card" role="tooltip">
      <span class="ded-h"><b>${esc(P.name)}</b>${P.tag ? ` <small class="p-tag">${esc(tagAt(P))}</small>` : ''} · ${esc(rankName(P.rank, P.sex))}</span>
      ${uz.length ? `<span class="ded-row">${esc(L3('Староста', 'Стараста', 'Starosta of'))}: ${uz.map(itemLink).join(', ')}</span>` : ''}
      ${wz.length ? `<span class="ded-row">${esc(L3('Державца', 'Дзяржаўца', 'Dzierżawca of'))}: ${wz.map(itemLink).join(', ')}</span>` : ''}
      ${kk.length ? `<span class="ded-row">${esc(kalName(P.sex) + L3(' храмов', ' храмаў', ' of'))}: ${kk.map(itemLink).join(', ')}</span>` : ''}
      ${dd.length ? `<span class="ded-row">${esc(P.sex === 'f' ? L3('Дедичка в', 'Дзедзічка ў', 'Dziedziczka of') : L3('Дедич в', 'Дзедзіч у', 'Dziedzic of'))}: ${dd.map(itemLink).join(', ')}</span>` : ''}
      <span class="ded-row">${esc(L3('Внесено правок', 'Унесена правак', 'Corrections accepted'))}: <b>${P.accepted}</b>${P.since ? ` · ${esc(L3('на сайте с', 'на сайце з', 'on the site since'))} ${esc(fmt(P.since))}` : ''}</span>
      <button type="button" class="btn-line ded-write" data-uid="${esc(uid)}"><i class="pis-i" aria-hidden="true"></i>${esc(L3('Написать', 'Напісаць', 'Write'))}</button>
    </span>`;
}

/* «Индекс прислал»: то же облачко, что у дедича (данные — из owners или действие person сервера) */
(async function () {
  if (!window.JANKA_EDITS) return;
  let els = [];
  for (let i = 0; i < 60; i++) { els = [...document.querySelectorAll('.sender .ded[data-person]')]; if (els.length) break; await new Promise((r) => setTimeout(r, 250)); }
  if (!els.length) return;
  await personClouds(els);
})();
/* облачко человека для любых .ded[data-person] (решение автора 03.12.2026: и у «Первых в Державе») — window.JankaPersonClouds(корень) */
async function personClouds(els) {
  if (!els.length || !window.JANKA_EDITS) return;
  const uids = [...new Set(els.map((e) => e.dataset.person))];
  const o = await loadOwners().catch(() => null), P = Object.assign({}, (o && o.people) || {});
  const need = uids.filter((u) => !P[u]);
  if (need.length) Object.assign(P, await livePeople(need));
  const have = uids.filter((u) => P[u]); if (!have.length) return;   /* старый скрипт или человека нет в «Людях» — остаётся простое облачко */
  await loadNames(have.flatMap((u) => P[u].lands || []));
  els.forEach((el) => { const u = el.dataset.person, x = P[u]; if (!x) return;
    const old = el.querySelector('.ded-card'); if (old) old.outerHTML = dedCard(u, x);
    const nb = el.querySelector(':scope > b'); if (nb && x.name && !el.dataset.keep) nb.textContent = x.name;   /* имя — нынешнее, из «Людей» (02.12.2026); в рейтинге — как есть (только имя) */
    const b = el.querySelector('.ded-write'); if (b) b.addEventListener('click', (e) => { e.preventDefault();
      if (window.JankaWrite) window.JankaWrite(u, x.name); else if (window.JankaLogin) window.JankaLogin(); });
  });
}
window.JankaPersonClouds = (root) => personClouds([...(root || document).querySelectorAll('.ded[data-person]')]);

/* дедич на странице храма или места: «Дедич: <имя аккаунта>»; при наведении — карточка (его владения, правки) и «Написать» */
(async function () {
  const q = new URLSearchParams(location.search), t = /prihod\.html/.test(location.pathname) && q.get('p') ? 'p:' + q.get('p') : /derevnja\.html/.test(location.pathname) && q.get('v') ? 'v:' + q.get('v') : /derevnja\.html/.test(location.pathname) && q.get('o') ? 'o:' + q.get('o') : '';
  if (!t || !window.JANKA_EDITS) return;
  const o = await loadOwners(); if (!o) return;
  const U = await loadUezd(), ut = U.m[t] ? 'u:' + U.m[t] : '', wt = (U.mw || {})[t] ? 'w:' + U.mw[t] : '';
  /* у храма — калятары (несколько; сервер отдаёт kal: {'p:…': [uid…]}), у места — один дедич */
  const kals = t[0] === 'p' ? ((o.kal || {})[t] || (o.owners[t] ? [o.owners[t]] : [])) : [];
  const who = (t[0] === 'p' ? kals.map((u) => ['kal', u]) : [['ded', o.owners[t]]]).concat([['derz', wt && o.owners[wt]], ['star', ut && o.owners[ut]]]).filter(([, uid]) => uid && o.people[uid]);
  for (let i = 0; i < 50 && !document.querySelector('#hero h1'); i++) await new Promise((r) => setTimeout(r, 200));
  const h = document.querySelector('#hero h1'); if (!h || h.parentNode.querySelector('.votchina')) return;
  /* «Заявить права на владение»: у деревни без дедича; у храма — всегда (калятаров может быть несколько) */
  const free = t[0] === 'p' || !(o.owners[t] && o.people[o.owners[t]]);
  if (free) claimButton(h, t, kals);
  docsButton(h, t);
  if (!who.length) return;
  await loadNames(who.flatMap(([, uid]) => o.people[uid].lands));
  const TIP = {
    ded: [L3('Дедич', 'Дзедзіч', 'Dziedzic'), L3('Дедич (польск. dziedzic) — наследственный владелец имения или деревни в ВКЛ и Речи Посполитой, в отличие от посессора или арендатора, державших имение временно. На сайте дедич — тот, кто ведёт эту деревню или храм: его правки здесь вносятся без проверки.',
      'Дзедзіч (польск. dziedzic) — спадчынны ўласнік маёнтка ці вёскі ў ВКЛ і Рэчы Паспалітай, у адрозненне ад пасэсара ці арандатара, якія трымалі маёнтак часова. На сайце дзедзіч — той, хто вядзе гэтую вёску ці храм: яго праўкі тут уносяцца без праверкі.',
      'Dziedzic — the hereditary owner of an estate or village in the Grand Duchy of Lithuania and the Polish–Lithuanian Commonwealth, as opposed to a possessor or leaseholder who held it only for a time. On this site the dziedzic is the person who looks after this village or church: their corrections here go in without review.')],
    kal: [L3('Калятар', 'Калятар', 'Kolator'), L3('Калятар — опекун храма. В Речи Посполитой так называли покровителя костёла или церкви: он содержал храм и заботился о нём. В отличие от деревни, где дедич только один, у храма может быть несколько калятаров. На сайте калятары ведут страницу храма: проверяют правки и воспоминания и следят за его записями.',
      'Калятар — апякун храма. У Рэчы Паспалітай так называлі апекуна касцёла ці царквы: ён утрымліваў храм і клапаціўся пра яго. У адрозненне ад вёскі, дзе дзедзіч толькі адзін, у храма можа быць некалькі калятараў. На сайце калятары вядуць старонку храма: правяраюць праўкі і ўспаміны і сочаць за яго запісамі.',
      'Kolator — the patron of a church. In the Polish–Lithuanian Commonwealth this was the protector of a Catholic or Orthodox church who maintained it and looked after it. Unlike a village, which has only one dziedzic, a church can have several kolators. On this site kolators look after the church page: they review corrections and memories and keep an eye on its records.')],
    derz: [L3('Державца', 'Дзяржаўца', 'Dzierżawca'), L3('Державца (польск. dzierżawca) — в ВКЛ XVI–XVIII вв. держатель волости: управлял ею от имени великого князя или владельца, собирал подати, судил крестьян и отвечал за их повинности; по рангу ниже старосты. На сайте державца держит волость: его правки во всех её храмах и деревнях вносятся без проверки.',
      'Дзяржаўца (польск. dzierżawca) — у ВКЛ XVI–XVIII ст. трымальнік воласці: кіраваў ёю ад імя вялікага князя ці ўладальніка, збіраў падаткі, судзіў сялян і адказваў за іх павіннасці; па рангу ніжэй за старасту. На сайце дзяржаўца трымае воласць: яго праўкі ва ўсіх яе храмах і вёсках уносяцца без праверкі.',
      'Dzierżawca — in the Grand Duchy of Lithuania (16th–18th c.) the holder of a volost: he ran it on behalf of the grand duke or the owner, collected dues, judged the peasants and answered for their obligations; he ranked below the starosta. On this site the dzierżawca holds a volost: their corrections in all its churches and villages go in without review.')],
    star: [L3('Староста', 'Стараста', 'Starosta'), L3('Староста (гродский) — наместник великого князя в повете ВКЛ: управлял поветом от его имени и возглавлял гродский суд. На сайте староста держит целый уезд: его правки во всех храмах и деревнях уезда вносятся без проверки.',
      'Стараста (гродскі) — намеснік вялікага князя ў павеце ВКЛ: кіраваў паветам ад яго імя і ўзначальваў гродскі суд. На сайце стараста трымае цэлы павет: яго праўкі ва ўсіх храмах і вёсках павета ўносяцца без праверкі.',
      'Starosta (grodowy) — the grand duke’s governor of a district (powiat) in the Grand Duchy of Lithuania, who ran it on the ruler’s behalf and presided over the castle court. On this site the starosta holds a whole district: their corrections in all its churches and villages go in without review.')],
  };
  const nKal = who.filter(([k]) => k === 'kal').length;
  const part = ([kind, uid], i) => {
    const P = o.people[uid], uz = P.lands.filter((x) => x[0] === 'u'), wz = P.lands.filter((x) => x[0] === 'w'), kk = P.lands.filter((x) => x[0] === 'p'), dd = P.lands.filter((x) => x[0] === 'v' || x[0] === 'o');
    /* несколько калятаров — одна подпись «Калятары:» и имена через запятую */
    const label = kind === 'kal' && i > 0 ? '' : `<span class="tip" tabindex="0" data-tip="${esc(TIP[kind][1])}">${esc(kind === 'ded' ? dedName(P.sex) : kind === 'kal' ? (nKal > 1 ? L3('Калятары', 'Калятары', 'Kolators') : kalName(P.sex)) : TIP[kind][0])}</span>: `;
    return `<span>${label}<span class="ded" tabindex="0"><b>${esc(P.name)}</b>
${dedCard(uid, P)}</span></span>`;
  };
  const p = document.createElement('p'); p.className = 'votchina';
  p.innerHTML = who.map((w, i) => (i ? (w[0] === 'kal' && who[i - 1][0] === 'kal' ? '<span class="votchina-sep sep-c">, </span>' : '<span class="votchina-sep"> · </span>') : '') + part(w, i)).join('');
  h.parentNode.appendChild(p);
  p.querySelectorAll('.ded-write').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); const uid = b.dataset.uid;
    if (window.JankaWrite) window.JankaWrite(uid, o.people[uid].name); else if (window.JankaLogin) window.JankaLogin(); }));
})();

/* «Назначить» на странице деревни или храма (решение автора 02.12.2026): великий князь — везде, староста — в своём уезде.
   Деревне — дедич (один), храму — калятары (несколько). Сервер: action appointInfo / appoint (как раздел «Назначения в уезде»). */
(async function () {
  const q = new URLSearchParams(location.search), t = /prihod\.html/.test(location.pathname) && q.get('p') ? 'p:' + q.get('p') : /derevnja\.html/.test(location.pathname) && q.get('v') ? 'v:' + q.get('v') : /derevnja\.html/.test(location.pathname) && q.get('o') ? 'o:' + q.get('o') : '';
  if (!t || !window.JANKA_EDITS) return;
  const c = await window.JankaReady; if (!c) return;
  const ready = (m) => {
    if (!m || !c.auth.currentUser) return;
    loadUezd().then((U) => {
      const ut = U.m[t] ? 'u:' + U.m[t] : '';
      if (!(m.rank === 'великий князь' || (m.rank === 'староста' && ut && (m.lands || []).indexOf(ut) >= 0))) return;
      appointBtn(t);
    });
  };
  document.addEventListener('janka-me', (e) => ready(e.detail), { once: true });
  c.A.onAuthStateChanged(c.auth, (u) => { if (!u) return; try { const x = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); if (x && x.m) ready(x.m); } catch (e) {} });
})();
const TG = {
  tip: L3('Ваш тег на сайте — по нему вас можно найти и назначить, ему можно написать. Почта нигде не показывается.', 'Ваш тэг на сайце — па ім вас можна знайсці і прызначыць, яму можна напісаць. Пошта нідзе не паказваецца.', 'Your tag on the site: people can find you, appoint you or write to you by it. Your email is never shown.'),
  change: L3('сменить (один раз)', 'змяніць (адзін раз)', 'change (once)'), save: L3('Сохранить', 'Захаваць', 'Save'), cancel: L3('отмена', 'адмена', 'cancel'),
  rule: L3('3–30 знаков: латинские буквы, цифры, «_» и «.»; начинается с буквы. Сменить можно только один раз.', '3–30 знакаў: лацінскія літары, лічбы, «_» і «.»; пачынаецца з літары. Змяніць можна толькі адзін раз.', '3–30 characters: Latin letters, digits, “_” and “.”, starting with a letter. It can be changed only once.'),
  sure: (t) => L3(`Сменить тег на @${t}? Больше сменить его будет нельзя.`, `Змяніць тэг на @${t}? Больш змяніць яго будзе нельга.`, `Change your tag to @${t}? You will not be able to change it again.`),
  err: { tagbad: L3('Такой тег не подходит: 3–30 знаков, латинские буквы, цифры, «_» и «.», начинается с буквы.', 'Такі тэг не падыходзіць: 3–30 знакаў, лацінскія літары, лічбы, «_» і «.», пачынаецца з літары.', 'This tag is not allowed: 3–30 characters, Latin letters, digits, “_” and “.”, starting with a letter.'),
    tagtaken: L3('Этот тег уже занят.', 'Гэты тэг ужо заняты.', 'This tag is already taken.'), tagonce: L3('Тег уже меняли — второй раз нельзя.', 'Тэг ужо мянялі — другі раз нельга.', 'The tag has already been changed once.'),
    tagsame: L3('Это и есть ваш нынешний тег.', 'Гэта і ёсць ваш цяперашні тэг.', 'That is already your tag.'),
    tagres: L3('Этот тег оставлен за сайтом.', 'Гэты тэг пакінуты за сайтам.', 'This tag is reserved for the site.') },
};
const AP = {
  btnV: L3('Назначить дедича', 'Прызначыць дзедзіча', 'Appoint a dziedzic'), btnP: L3('Назначить калятара', 'Прызначыць калятара', 'Appoint a kolator'),
  now: L3('Сейчас', 'Цяпер', 'Now'), none: L3('никого', 'нікога', 'no one'), who: L3('Человек', 'Чалавек', 'Person'),
  ph: L3('имя, @тег или почта', 'імя, @тэг або пошта', 'a name, @tag or email'), go: L3('Назначить', 'Прызначыць', 'Appoint'), rm: L3('снять', 'зняць', 'remove'),
  lead: L3('Выберите человека из списка, впишите его @тег или почту. Если он ещё не заходил на сайт, владение получит при первом входе с этой почтой. Крестьянин станет шляхтичем. Почта нигде на сайте не показывается.', 'Абярыце чалавека са спісу, упішыце яго @тэг або пошту. Калі ён яшчэ не заходзіў на сайт, уладанне атрымае пры першым уваходзе з гэтай поштай. Селянін стане шляхціцам. Пошта нідзе на сайце не паказваецца.', 'Choose a person from the list or enter their @tag or email. If they have not signed in yet, they get the holding the first time they sign in with that email. A peasant becomes a nobleman. The email is never shown on the site.'),
  wait: L3('ждёт входа', 'чакае ўваходу', 'awaiting sign-in'), pend: L3('Назначение ждёт: человек получит его при первом входе с этой почтой.', 'Прызначэнне чакае: чалавек атрымае яго пры першым уваходзе з гэтай поштай.', 'The appointment is waiting: the person gets it the first time they sign in with this email.'),
  pick: L3('Выберите человека из списка или впишите @тег или почту.', 'Абярыце чалавека са спісу або ўпішыце @тэг ці пошту.', 'Choose a person from the list or enter a @tag or email.'), done: L3('Готово.', 'Гатова.', 'Done.'),
  err: { email: L3('почта написана с ошибкой', 'пошта напісана з памылкай', 'the email looks wrong'), taken: L3('у деревни уже есть дедич', 'у вёскі ўжо ёсць дзедзіч', 'the village already has a dziedzic'), rank: L3('этому человеку здесь назначить нельзя', 'гэтаму чалавеку тут прызначыць нельга', 'this person cannot be appointed here'),
    notmine: L3('это место не в вашем уезде', 'гэтае месца не ў вашым павеце', 'this place is not in your district'), x: L3('не вышло, попробуйте ещё раз', 'не атрымалася, паспрабуйце яшчэ раз', 'that did not work, please try again') },
};
function appointBtn(t) {
  const go = async () => {
    for (let i = 0; i < 50 && !document.querySelector('#hero h1'); i++) await new Promise((r) => setTimeout(r, 200));
    const h = document.querySelector('#hero h1'); if (!h || h.parentNode.querySelector('.appoint-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn claim-btn appoint-btn'; b.textContent = t[0] === 'p' ? AP.btnP : AP.btnV;
    b.addEventListener('click', () => appointDialog(t));
    const after = h.parentNode.querySelector('.docs-btn') || h.parentNode.querySelector('.claim-btn') || h.parentNode.querySelector('.mesto-btn');
    if (after) after.insertAdjacentElement('afterend', b); else h.parentNode.appendChild(b);
  };
  go();
}
async function appointDialog(t) {
  if (!ctx) ctx = await window.JankaReady;
  let d = document.getElementById('appoint-dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'appoint-dlg'; d.className = 'acct-dlg mem-dlg'; document.body.appendChild(d); }
  const title = (t[0] === 'p' ? AP.btnP : AP.btnV) + ': ' + (((document.querySelector('#hero h1') || {}).textContent || '').trim());
  d.innerHTML = `<button type="button" class="al-x" aria-label="×">×</button><h2>${esc(title)}</h2><p class="mem-none">…</p>`;
  d.querySelector('.al-x').onclick = () => d.close();
  d.showModal();
  let A = null; const key = await siteTarget(t);
  const draw = (msg) => {
    const held = A.people.filter((p) => p.lands.indexOf(key) >= 0), pend = (A.pending || []).filter((x) => x.land === key);
    d.innerHTML = `<button type="button" class="al-x" aria-label="×">×</button><h2>${esc(title)}</h2>
      <p class="mem-lead">${esc(AP.now)}: ${held.length || pend.length ? held.map((p) => `<span class="adm-land">${esc(p.name)}${p.tag ? ` <small class="p-tag">${esc(tagAt(p))}</small>` : ''} <button type="button" title="${esc(AP.rm)}" data-rm="${esc(p.uid)}">×</button></span>`).concat(pend.map((x) => `<span class="adm-land">${esc(x.email)} <small>(${esc(AP.wait)})</small> <button type="button" title="${esc(AP.rm)}" data-unpend="${x.row}">×</button></span>`)).join(' ') : esc(AP.none)}</p>
      <form class="mem-form ap-one"><label>${esc(AP.who)}<input list="ap-one-people" name="who" required autocomplete="off" placeholder="${esc(AP.ph)}"></label>
        <datalist id="ap-one-people">${A.people.filter((p) => held.indexOf(p) < 0).map((p) => `<option value="${esc(personOpt(p))}">${esc(rankName(p.rank, p.sex))}</option>`).join('')}</datalist>
        <p class="mem-none">${esc(AP.lead)}</p><p class="mem-none ap-msg" aria-live="polite">${esc(msg || '')}</p>
        <div class="mem-btns"><button type="submit" class="al-main">${esc(AP.go)}</button></div></form>`;
    d.querySelector('.al-x').onclick = () => d.close();
    const f = d.querySelector('form'), m = d.querySelector('.ap-msg');
    const run = async (body, el) => {
      if (el) el.disabled = true; m.textContent = '…';
      let r; try { r = await window.JankaApi('appoint', Object.assign({ land: key }, body)); } catch (e) { r = { ok: false, err: 'x' }; }
      if (r && r.ok) { A = r; try { sessionStorage.removeItem('janka-owners6'); } catch (e) {} d.dataset.changed = 1; draw(r.pendingAdded ? AP.pend : AP.done); return; }
      if (el) el.disabled = false; m.textContent = (AP.err[r && r.err] || AP.err.x) + (r && r.who ? ' (' + r.who + ')' : '');
    };
    f.onsubmit = (e) => { e.preventDefault(); const val = f.who.value.trim(), pp = pickPerson(val, A.people), uid = pp && pp.uid;   /* из списка или @тег (02.12.2026) */
      if (uid) { run({ uid, op: 'add' }, f.querySelector('[type=submit]')); return; }
      if (/^[^@\s·]+@[^@\s·]+\.[^@\s·]+$/.test(val)) { run({ email: val, op: 'add' }, f.querySelector('[type=submit]')); return; }   /* по почте (02.12.2026) */
      m.textContent = AP.pick; };
    d.querySelectorAll('[data-rm]').forEach((x) => x.onclick = () => run({ uid: x.dataset.rm, op: 'remove' }, x));
    d.querySelectorAll('[data-unpend]').forEach((x) => x.onclick = () => run({ row: +x.dataset.unpend, op: 'unpend' }, x));
  };
  try { A = await window.JankaApi('appointInfo'); } catch (e) { A = null; }
  if (!A || !A.ok) { d.querySelector('.mem-none').textContent = AP.err.x; return; }
  A.people.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  draw('');
  d.addEventListener('close', () => { if (d.dataset.changed) { delete d.dataset.changed; location.reload(); } }, { once: true });   /* новое имя в строке «Дедич: …» */
}

(async function () {
  if (!window.JANKA_EDITS) return;
  ctx = await window.JankaReady;
  if (!ctx) return;
  const box = document.getElementById('acct-wallet');
  ctx.A.onAuthStateChanged(ctx.auth, async (u) => {
    if (box) box.innerHTML = '';
    if (!u || !u.emailVerified) { headCoins(null); if (u && box) box.innerHTML = `<section class="acct-card wal" id="wallet"><h2>${esc(S.title)}</h2><p class="mem-none">${esc(S.verify)}</p></section>`; return; }
    if (box) box.innerHTML = `<section class="acct-card wal" id="wallet"><h2>${esc(S.title)}</h2><p class="mem-none">${esc(S.load)}</p></section>`;
    if (box && location.hash === '#wallet') box.scrollIntoView({ block: 'start' });
    /* быстро (30.11.2026): «Имущество» рисуется сразу из прошлого ответа (localStorage этого устройства), названия мест
       догружаются отдельно и не задерживают показ; свежий ответ сервера перерисовывает блок */
    let shown = null;
    if (box) {
      try { const c = JSON.parse(localStorage.getItem('janka-wal-' + u.uid) || 'null'); if (c && c.m) { shown = c.m; draw(box, shown); } } catch (e) {}
      loadNames(shown && (shown.lands || []).concat((shown.claims || []).map((c) => c.target))).then(() => { if (shown) draw(box, shown); });
    }
    try {
      /* обновление страницы (F5) — свежий ответ «me», а не 10-минутный кэш вкладки: иначе новая ачивка не видна (решение автора 04.12.2026) */
      const reload = ((performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}).type === 'reload';
      const m = await getMe(u.uid, !!box || reload);
      headCoins(m);
      if ((m.welcome || (location.hash === '#privet' && m.rank === 'великий князь')) && !document.getElementById('privet')) privet(m, !m.welcome);
      if (box) {
        shown = m; draw(box, m);
        try { localStorage.setItem('janka-wal-' + u.uid, JSON.stringify({ t: Date.now(), m })); } catch (e) {}
        if ((m.lands && m.lands.length) || (m.claims && m.claims.length)) loadNames((m.lands || []).concat((m.claims || []).map((c) => c.target))).then(() => draw(box, m));
        if (location.hash === '#wallet') box.scrollIntoView({ block: 'start' });
      }
      if (box && !box.dataset.sx) { box.dataset.sx = 1; document.addEventListener('janka-sex', async () => { try { draw(box, await getMe(ctx.auth.currentUser.uid, true)); } catch (e) {} }); }
      document.dispatchEvent(new CustomEvent('janka-me', { detail: m }));   /* всегда, и на странице аккаунта (раньше там не уходило — ачивки брали старый кэш) */
    } catch (e) { console.error('wallet', e); if (box && !shown) box.querySelector('.mem-none').textContent = S.err; }
  });
})();

/* названия храмов и мест для списка открытых */
const NAMES = {};
let NAMES_OK = false;
async function loadNames(lands) {
  if (!NAMES_OK) try {
    const U = await loadUezd(); Object.entries(U.u).forEach(([k, n]) => { NAMES['u:' + k] = n; }); Object.entries(U.w || {}).forEach(([k, n]) => { NAMES['w:' + k] = n; });
    const [p, v] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/villages.json')]);
    p.forEach((x) => { NAMES['p:' + x.id] = x.name; }); v.forEach((x) => { NAMES['v:' + x.id] = x.name; });
    NAMES_OK = true;
  } catch (e) {}
  if (lands && lands.length) Object.assign(NAMES, await osmNames(lands));   /* места OSM (o:) — только если они есть во владениях */
}
const nameOf = (w) => { const n = NAMES[w]; return n ? n[LANG] || n.ru : w.slice(2); };
function itemLink(w) {
  if (w[0] === 'u' || w[0] === 'w') return esc(nameOf(w));
  return `<a href="${targetHref(w)}">${esc(nameOf(w))}</a>`;
}
const OPEN = () => window.JANKA_OPEN !== false;
/* «Скарбовая книга»: дата · ±монеты · за что · от кого; по 3 записи на странице с листанием (решение автора 02.12.2026) */
const BOOK_PG = 3;
function whyText(w) {
  let m;
  if (w === 'Наследство предков') return L3('наследство предков', 'спадчына продкаў', 'inheritance from your ancestors');
  if (w === 'buy:month') return `${S.bought}: ${S.month}`;
  if (/^buy:/.test(w)) return `${S.bought}: ${nameOf(w.slice(4))}`;
  if ((m = /^edits:(\d+)$/.exec(w))) return S.whyEdits(m[1]);
  if ((m = /^review:(\d+)$/.exec(w))) return S.whyReview(m[1]);
  if ((m = /^land:(.*)$/.exec(w))) return S.whyLand(m[1]);
  if ((m = /^mems:(\d+)$/.exec(w))) return S.whyMems(m[1]);
  if ((m = /^places:(\d+)$/.exec(w))) return S.whyPlaces(m[1]);
  if ((m = /^vols:(\d+)$/.exec(w))) return S.whyVols(m[1]);
  if ((m = /^share:(\d+)$/.exec(w))) return S.whyShare(m[1]);
  if ((m = /^sale:(\d+)$/.exec(w))) return L3(`ваша доля с продаж таблиц: ${m[1]}`, `ваша доля з продажаў табліц: ${m[1]}`, `your share of table sales: ${m[1]}`);
  if ((m = /^fixed:(\d+)$/.exec(w))) return S.whyFixed(m[1]);
  return w;
}
/* сумма в книге — монетами с числами, без слов (слова — в подсказке): столбцы не «бегают» */
function coinsShort(gr) {
  let left = Math.max(0, gr | 0); const parts = [];
  UNITS.forEach((u) => { const n = Math.floor(left / u.v); left -= n * u.v; if (n) parts.push(`<span class="coin-amt"><i class="coin ${u.cls}" aria-hidden="true"></i>${n}</span>`); });
  return parts.join(' ') || '0';
}
function book(hist) {
  const row = (h) => `<div class="book-row"><span class="book-d">${esc(h.date ? new Date(h.date + 'T12:00:00Z').toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '')}</span><span class="wal-op book-c ${h.coins < 0 ? 'minus' : 'plus'}" title="${esc(money(Math.abs(h.coins), 1))}"><span class="book-s">${h.coins < 0 ? '−' : '+'}</span><span>${coinsShort(Math.abs(h.coins))}</span></span><span class="book-w">${esc(whyText(h.why))}${h.from ? `<small> · ${esc(S.fromT)} ${esc(h.from)}</small>` : ''}</span></div>`;
  const H = hist || [], N = Math.ceil(H.length / BOOK_PG);
  return `<p class="wal-sub"><span class="tip" tabindex="0" data-tip="${esc(S.bookTip)}">${esc(S.bookT)}</span></p>
    <div class="book">${H.length ? H.map((h, i) => row(h).replace('<div class="book-row"', `<div class="book-row"${i >= BOOK_PG ? ' hidden' : ''}`)).join('') : `<p class="mem-none">${esc(S.bookNone)}</p>`}</div>
    ${N > 1 ? `<div class="book-pg" data-pages="${N}"><button type="button" data-bp="-1" disabled aria-label="${esc(S.bookPrev)}">‹</button><span>${esc(S.bookPage(1, N))}</span><button type="button" data-bp="1" aria-label="${esc(S.bookNext)}">›</button></div>` : ''}
    <p class="mem-none">${esc(S.rate)}</p>`;
}
/* тег (02.12.2026): в левой карточке аккаунта над почтой (место — #tag-slot из auth.js); сделан сайтом из имени, сменить можно один раз */
let tagM = null;
document.addEventListener('janka-acct-drawn', () => { if (tagM) fillTag(tagM); });
function fillTag(m) {
  tagM = m; const slot = document.getElementById('tag-slot'); if (!slot || !m || !m.tag) return;
  slot.hidden = false; if (slot.previousElementSibling) slot.previousElementSibling.hidden = false;
  slot.innerHTML = `<b class="p-tag tip" tabindex="0" data-tip="${esc(TG.tip)}">@${esc(m.tag)}</b>${m.tagChanged ? '' : ` <button type="button" class="linkbtn" data-tag-ch>${esc(TG.change)}</button>`}
    ${m.tagChanged ? '' : `<form class="tag-form" hidden><span class="tag-at">@</span><input name="tag" maxlength="31" autocomplete="off" spellcheck="false" value="${esc(m.tag)}" required>
      <button type="submit" class="btn-line">${esc(TG.save)}</button><button type="button" class="linkbtn" data-tag-no>${esc(TG.cancel)}</button>
      <small class="mem-none">${esc(TG.rule)}</small><small class="tag-msg" role="status"></small></form>`}`;   /* тег уже сменён — формы нет */
  if (location.hash === '#tag-slot' && !slot.dataset.seen) { slot.dataset.seen = 1; setTimeout(() => slot.scrollIntoView({ block: 'center' }), 50); }   /* из вести Возного о тегах */
  const tb = slot.querySelector('[data-tag-ch]'), tf = slot.querySelector('.tag-form');
  if (!tb) return;
  tb.onclick = () => { tf.hidden = false; tb.hidden = true; tf.tag.focus(); tf.tag.select(); };
  tf.querySelector('[data-tag-no]').onclick = () => { tf.hidden = true; tb.hidden = false; };
  tf.onsubmit = async (e) => {
    e.preventDefault(); const tm = tf.querySelector('.tag-msg'), v = tf.tag.value.trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z][a-z0-9_.]{2,29}$/.test(v) || /\.\.|\.$/.test(v)) { tm.textContent = TG.err.tagbad; return; }
    if (!confirm(TG.sure(v))) return;
    const bt = tf.querySelector('[type=submit]'); bt.disabled = true; tm.textContent = '…';
    try { const r = await api('setTag', { tag: v }); if (!r.ok) { tm.textContent = TG.err[r.err] || S.err; bt.disabled = false; return; }
      try { sessionStorage.removeItem('janka-owners6'); } catch (er) {}
      const wb = document.querySelector('#wallet'); if (wb && wb.parentNode) draw(wb.parentNode, r); else fillTag(r); }
    catch (er) { tm.textContent = S.err; bt.disabled = false; }
  };
}
function draw(box, m) {
  const p = m.prices, need = p.month - m.balance;
  headCoins(m);
  try { sessionStorage.setItem('janka-me-' + ctx.auth.currentUser.uid, JSON.stringify({ t: Date.now(), m })); if (m.rank) localStorage.setItem('janka-rank-' + ctx.auth.currentUser.uid, m.rank); } catch (e) {}
  document.dispatchEvent(new CustomEvent('janka-me', { detail: m }));
  box.innerHTML = `<section class="acct-card mem-acc wal" id="wallet">
    <div class="wal-head"><h2><img class="wal-bag" src="img/coins/kashalok.webp" alt="">${esc(S.title)}</h2>${m.rank === 'великий князь' || (m.lands && m.lands.length) ? `<a class="btn-line wal-adm" href="admin.html">${esc(L3('Управление владением', 'Кіраванне ўладаннем', 'Managing your lands'))}</a>` : ''}</div>
    <dl class="acct-dl">
      ${m.rank ? `<dt>${esc(S.rankT)}</dt><dd><span class="wal-rank tip" tabindex="0" data-tip="${esc(S.rankTip(m.rank, sexOf(ctx.auth.currentUser)))}">${esc(rankName(m.rank, sexOf(ctx.auth.currentUser)))}</span></dd>` : ''}
      ${(m.lands || []).some((x) => x[0] === 'u') ? `<dt>${esc(L3('Уезд', 'Павет', 'District'))}</dt><dd>${m.lands.filter((x) => x[0] === 'u').map(itemLink).join(', ')}</dd>` : ''}
      ${(m.lands || []).some((x) => x[0] === 'w') ? `<dt>${esc(L3('Волость', 'Воласць', 'Volost'))}</dt><dd>${m.lands.filter((x) => x[0] === 'w').map(itemLink).join(', ')}</dd>` : ''}
      ${(m.lands || []).some((x) => x[0] === 'p') ? `<dt>${esc(kalName(sexOf(ctx.auth.currentUser)) + L3(' храмов', ' храмаў', ' of'))}</dt><dd>${m.lands.filter((x) => x[0] === 'p').map(itemLink).join(', ')}</dd>` : ''}
      ${(m.lands || []).some((x) => 'vo'.includes(x[0])) ? `<dt>${esc(sexOf(ctx.auth.currentUser) === 'f' ? L3('Дедичка в', 'Дзедзічка ў', 'Dziedziczka of') : S.landsT)}</dt><dd>${m.lands.filter((x) => 'vo'.includes(x[0])).map(itemLink).join(', ')}</dd>` : ''}
      <dt>${esc(S.access)}</dt><dd>${esc(m.all ? S.allTill(fmtD(m.all)) : OPEN() ? S.allOpen : S.allNo)}${m.items.length ? `<br>${esc(S.items)} ${m.items.map(itemLink).join(', ')}` : ''}</dd>
      <dt>${esc(S.editsT)}</dt><dd class="nowrap">${esc(S.edits(m.edits))}</dd>
      <!-- «Заявки» в «Имуществе» не показываем (решение автора 03.12.2026) -->
      ${m.reviewed || (m.lands && m.lands.length) ? `<dt>${esc(L3('Разобрано', 'Разабрана', 'Reviewed'))}</dt><dd><a href="admin.html#razbor">${m.reviewed | 0}</a></dd>` : ''}
      <dt>${esc(S.bal)}</dt><dd><span class="tip tip-pre wal-bal" tabindex="0" data-tip="${esc(S.earnT + ':\n' + S.earnList(p, m).map((x) => '• ' + x).join('\n') + '\n\n' + S.rate)}">${money(m.balance)}</span></dd>
    </dl>
    ${OPEN() ? '' : `<p class="wal-offer">${esc(S.buyMonth(p))}</p>   <!-- пока все записи открыты, покупку не показываем (решение автора 01.12.2026) -->
    <div class="acct-act wal-buy"><button type="button" class="btn-line" data-buy="month"${need > 0 ? ' disabled' : ''}>${esc(m.all ? S.extend : S.buy)}</button>${need > 0 ? `<span class="mem-none">${esc(S.short(money(need, 1)))}</span>` : ''}</div>`}
    <p class="wal-msg" role="status"></p>
    <label class="wal-hide"><input type="checkbox" data-hide${m.noRating ? ' checked' : ''}> ${esc(L3('Не показывать меня в «Первых в Державе» на странице «Статут»', 'Не паказваць мяне ў «Першых у Дзяржаве» на старонцы «Статут»', 'Don’t show me in “First in the Realm” on the Statute page'))}</label>
    ${book(m.hist)}
  </section>`;
  fillTag(m);
  /* отказ от рейтинга «Первые в Державе» (решение автора 01.12.2026: показываются все, кто не отказался) */
  const hb = box.querySelector('[data-hide]');
  if (hb) hb.addEventListener('change', async () => {
    hb.disabled = true; const msg = box.querySelector('.wal-msg');
    try { const r = await api('noRating', { hide: hb.checked }); if (!r.ok) throw 0; draw(box, r); }
    catch (e) { msg.textContent = S.err; hb.checked = !hb.checked; hb.disabled = false; }
  });
  /* листание «Скарбовой книги» */
  const bp = box.querySelector('.book-pg');
  if (bp) { let pg = 0; const N = +bp.dataset.pages, rows = box.querySelectorAll('.book-row');
    bp.addEventListener('click', (e) => { const t = e.target.closest('[data-bp]'); if (!t) return;
      pg = Math.min(N - 1, Math.max(0, pg + +t.dataset.bp));
      rows.forEach((r, i) => { r.hidden = Math.floor(i / BOOK_PG) !== pg; });
      bp.querySelector('span').textContent = S.bookPage(pg + 1, N);
      bp.querySelector('[data-bp="-1"]').disabled = pg === 0; bp.querySelector('[data-bp="1"]').disabled = pg === N - 1; }); }
  const b = box.querySelector('[data-buy]');
  if (b) b.addEventListener('click', async () => {
    b.disabled = true;
    const msg = box.querySelector('.wal-msg');
    try { const r = await api('buy', { what: 'month' }); if (!r.ok) { msg.textContent = S.errBuy[r.err] || S.err; b.disabled = false; return; } draw(box, r); }
    catch (e) { msg.textContent = S.err; b.disabled = false; }
  });
}


/* ---------- заявка на владение (решение автора 30.11.2026) ---------- */
const CL = {
  btnV: L3('Заявить права на владение', 'Заявіць правы на ўладанне', 'Claim this village'),
  btnP: L3('Стать калятаром храма', 'Стаць калятарам храма', 'Become a kolator of this church'),
  leadV: L3('Владение деревней можно получить, если вы занимаетесь её исследованием, знаете фамилии её жителей и готовы отвечать за правки и данные по ней. Дедич проверяет правки и воспоминания других участников, его собственные правки вносятся сразу, а с правок в его деревне ему идёт доход с владения.',
    'Уладанне вёскай можна атрымаць, калі вы займаецеся яе даследаваннем, ведаеце прозвішчы яе жыхароў і гатовыя адказваць за праўкі і даныя па ёй. Дзедзіч правярае праўкі і ўспаміны іншых удзельнікаў, яго ўласныя праўкі ўносяцца адразу, а з правак у яго вёсцы яму ідзе даход з уладання.',
    'You can be granted a village if you research it, know the surnames of its people and are ready to answer for the corrections and data about it. A dziedzic reviews other participants’ corrections and memories, their own corrections go in at once, and corrections in their village bring them income.'),
  leadP: L3('Калятаром храма можно стать, если вы исследуете его приход, знаете фамилии прихожан и готовы отвечать за правки и данные по его книгам. Калятар проверяет правки и воспоминания других участников, его собственные правки вносятся сразу, а с правок в храме ему идёт доход с владения. У храма может быть несколько калятаров.',
    'Калятарам храма можна стаць, калі вы даследуеце яго парафію, ведаеце прозвішчы парафіян і гатовыя адказваць за праўкі і даныя па яго кнігах. Калятар правярае праўкі і ўспаміны іншых удзельнікаў, яго ўласныя праўкі ўносяцца адразу, а з правак у храме яму ідзе даход з уладання. У храма можа быць некалькі калятараў.',
    'You can become a kolator of a church if you research its parish, know the parishioners’ surnames and are ready to answer for the corrections and data from its books. A kolator reviews other participants’ corrections and memories, their own corrections go in at once, and corrections in the church bring them income. A church can have several kolators.'),
  ask: L3('Обоснуйте своё право: что вы знаете об этом месте, какие фамилии исследуете, какие у вас есть источники.', 'Абгрунтуйце сваё права: што вы ведаеце пра гэтае месца, якія прозвішчы даследуеце, якія ў вас ёсць крыніцы.', 'Explain your claim: what you know about this place, which surnames you research, what sources you have.'),
  ph: L3('Например: с 2015 года исследую свой род из этой деревни, знаю фамилии Русович, Протасевич, Голуб; есть сканы ревизий 1795–1858 и метрик костёла.', 'Напрыклад: з 2015 года даследую свой род з гэтай вёскі, ведаю прозвішчы Русовіч, Пратасевіч, Голуб; ёсць сканы рэвізій 1795–1858 і метрык касцёла.', 'For example: since 2015 I have been researching my family from this village; I know the surnames Rusowicz, Protasewicz, Hołub; I have scans of the 1795–1858 revisions and the church registers.'),
  send: L3('Отправить заявку', 'Адправіць заяўку', 'Send the claim'), cancel: L3('Отмена', 'Адмена', 'Cancel'),
  ok: L3('Заявка отправлена. Её рассмотрит великий князь; ответ появится в «Имуществе» на странице аккаунта.', 'Заяўка адпраўлена. Яе разгледзіць вялікі князь; адказ з’явіцца ў «Маёмасці» на старонцы акаўнта.', 'Your claim has been sent. The grand duke will review it; the answer will appear under “Property” on your account page.'),
  err: { short: L3('Напишите подробнее — хотя бы пару предложений.', 'Напішыце падрабязней — хоць бы пару сказаў.', 'Please write a little more — at least a couple of sentences.'),
    taken: L3('У этой деревни уже есть дедич.', 'У гэтай вёскі ўжо ёсць дзедзіч.', 'This village already has a dziedzic.'),
    have: L3('Это уже ваше владение.', 'Гэта ўжо ваша ўладанне.', 'This is already yours.'),
    dup: L3('Ваша заявка на это владение уже на рассмотрении.', 'Ваша заяўка на гэтае ўладанне ўжо на разглядзе.', 'Your claim to this is already under review.'),
    limit: L3('У вас уже пять заявок на рассмотрении — дождитесь ответа.', 'У вас ужо пяць заявак на разглядзе — дачакайцеся адказу.', 'You already have five claims under review — please wait for an answer.'),
    x: L3('Не удалось отправить. Попробуйте ещё раз.', 'Не ўдалося адправіць. Паспрабуйце яшчэ раз.', 'Could not send. Please try again.') },
};
async function claimButton(h, t, kals) {
  for (let i = 0; i < 15 && !h.parentNode.querySelector('.mesto-btn'); i++) await new Promise((r) => setTimeout(r, 200));
  if (h.parentNode.querySelector('.claim-btn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn claim-btn';
  b.textContent = t[0] === 'p' ? CL.btnP : CL.btnV;
  b.addEventListener('click', async () => {
    const c = await window.JankaReady; const u = c && c.auth.currentUser;
    if (!u) { if (window.JankaLogin) window.JankaLogin(); return; }
    if (t[0] === 'p' && (kals || []).indexOf(u.uid) >= 0) { alert(CL.err.have); return; }
    claimDialog(t);
  });
  const mb = h.parentNode.querySelector('.mesto-btn'); if (mb) mb.insertAdjacentElement('afterend', b); else h.parentNode.appendChild(b);   /* после «✎ Название и точка» */
}
function claimDialog(t) {
  let d = document.getElementById('claim-dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'claim-dlg'; d.className = 'acct-dlg mem-dlg'; document.body.appendChild(d); }
  d.innerHTML = `<button type="button" class="al-x" aria-label="${esc(CL.cancel)}">×</button><h2>${esc(t[0] === 'p' ? CL.btnP : CL.btnV)}: ${esc(((document.querySelector('#hero h1') || {}).textContent || '').trim())}</h2>
    <p class="mem-lead">${esc(t[0] === 'p' ? CL.leadP : CL.leadV)}</p>
    <form class="mem-form claim-form"><label>${esc(CL.ask)}<textarea name="why" rows="6" maxlength="2000" required placeholder="${esc(CL.ph)}"></textarea></label>
      <p class="mem-none claim-msg" aria-live="polite"></p>
      <div class="mem-btns"><button type="submit" class="al-main">${esc(CL.send)}</button><button type="button" class="linkbtn claim-no">${esc(CL.cancel)}</button></div></form>`;
  d.querySelector('.al-x').addEventListener('click', () => d.close());
  d.querySelector('.claim-no').addEventListener('click', () => d.close());
  const f = d.querySelector('form'), msg = d.querySelector('.claim-msg');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const why = f.why.value.trim();
    if (why.length < 30) { msg.textContent = CL.err.short; return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true; msg.textContent = '';
    if (!ctx) ctx = await window.JankaReady;
    try { const r = await api('claim', { target: t, why });
      if (r.ok) { f.innerHTML = `<p class="mem-lead">${esc(CL.ok)}</p>`; try { sessionStorage.removeItem('janka-me-' + ctx.auth.currentUser.uid); } catch (er) {} }
      else { msg.textContent = CL.err[r.err] || CL.err.x; btn.disabled = false; } }
    catch (er) { msg.textContent = CL.err.x; btn.disabled = false; }
  });
  d.showModal();
}

/* «Добавить документы» (решение автора 30.11.2026): загрузки на сайт нет — письмо Янке с пояснением */
const JANKA_UID = 'M0fc9tsXfKdE1h4x5zlXLitss4X2';
const DC = {
  btn: L3('Добавить документы', 'Дадаць дакументы', 'Add documents'),
  lead: L3('Сейчас загрузить документы на сайт напрямую нельзя — для этого нужно связаться с Янкой. Напишите, какие у вас есть документы по этому месту (сканы метрик, ревизий, списков прихожан, фотографии, семейные бумаги), откуда они и в каком виде, — договоримся, как их передать и добавить на сайт. За присланные материалы начисляются монеты.',
    'Зараз загрузіць дакументы на сайт напрамую нельга — для гэтага трэба звязацца з Янкай. Напішыце, якія ў вас ёсць дакументы па гэтым месцы (сканы метрык, рэвізій, спісаў парафіян, фотаздымкі, сямейныя паперы), адкуль яны і ў якім выглядзе, — дамовімся, як іх перадаць і дадаць на сайт. За дасланыя матэрыялы налічваюцца манеты.',
    'Documents cannot be uploaded to the site directly yet — please get in touch with Janka. Write what documents you have about this place (scans of registers, revisions, parish lists, photos, family papers), where they come from and in what form, and we will agree how to pass them on and add them to the site. Coins are credited for materials sent in.'),
  subj: L3('Документы: ', 'Дакументы: ', 'Documents: '),
  ph: L3('Например: есть сканы метрических книг костёла за 1880–1900 годы (НИАБ, ф. 937), около 300 кадров; есть индекс в Excel по деревне.', 'Напрыклад: ёсць сканы метрычных кніг касцёла за 1880–1900 гады (НГАБ, ф. 937), каля 300 кадраў; ёсць індэкс у Excel па вёсцы.', 'For example: I have scans of the church registers for 1880–1900 (NIAB, f. 937), about 300 frames, and an Excel index for the village.'),
};
/* то же письмо Янке — для «Статута» (кнопка «Ничего не понятно», 01.12.2026) */
window.JankaDocs = (nm) => { if (window.JankaWrite) window.JankaWrite(JANKA_UID, 'Janka', { lead: DC.lead, subj: DC.subj + (nm || ''), ph: DC.ph }); else if (window.JankaLogin) window.JankaLogin(); };
/* akkaunt.html#add-docs — из «Статута»: сразу письмо Янке о документах (когда человек вошёл) */
if (location.hash === '#add-docs') (async () => {
  const c = await window.JankaReady; if (!c) return;
  c.A.onAuthStateChanged(c.auth, async (u) => {
    if (!u || location.hash !== '#add-docs') return;
    for (let i = 0; i < 50 && !window.JankaWrite; i++) await new Promise((r) => setTimeout(r, 100));
    history.replaceState(null, '', location.pathname + location.search); window.JankaDocs();
  });
})();
async function docsButton(h, t) {
  for (let i = 0; i < 20 && !h.parentNode.querySelector('.mesto-btn'); i++) await new Promise((r) => setTimeout(r, 200));
  if (h.parentNode.querySelector('.docs-btn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn claim-btn docs-btn docs-ico'; b.textContent = DC.btn;
  b.addEventListener('click', () => {
    const nm = ((document.querySelector('#hero h1') || {}).textContent || '').trim();
    if (window.JankaWrite) window.JankaWrite(JANKA_UID, 'Janka', { lead: DC.lead, subj: DC.subj + nm, ph: DC.ph }); else if (window.JankaLogin) window.JankaLogin();
  });
  const after = h.parentNode.querySelector('.claim-btn:not(.docs-btn)') || h.parentNode.querySelector('.mesto-btn');
  if (after) after.insertAdjacentElement('afterend', b); else h.parentNode.appendChild(b);
}


/* ---------- первый заход: «Вітаем у гэтым свеце!» (решение автора 03.12.2026) ----------
   Предки оставляют новичку 1–9 медных грошей (число выбирает сервер один раз, action welcome); ниже — тег, имя, пол и картинка.
   «Готово» — окно больше не появляется; закрыли — появится в следующий раз (в этой вкладке — нет).
   Великий князь может посмотреть окно без начислений: адрес с #privet. */
const PV = {
  /* заголовок — как весть Возного (vesti.js): дата по-канцелярски и оглашение, на языке сайта */
  kick: () => { const d = new Date(), M = L3(['генвара', 'фебраля', 'марца', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентебра', 'октебра', 'ноябра', 'декабра'],
      ['генвара', 'фебраля', 'марца', 'апрэля', 'мая', 'іюня', 'іюля', 'аўгуста', 'сентэбра', 'актэбра', 'наябра', 'дзекабра'], ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])[d.getMonth()];
    return L3(`Возный оглашает · Месеца ${M}, ${d.getDate()} дня`, `Возны абвяшчае · Месяца ${M}, ${d.getDate()} дня`, `The woźny proclaims · the ${d.getDate()}${[, 'st', 'nd', 'rd'][d.getDate() % 10 * !(d.getDate() > 10 && d.getDate() < 14)] || 'th'} day of ${M}`); },
  hi: L3('Добро пожаловать в сей свет!', 'Вітаем у гэтым свеце!', 'Welcome to this world!'),
  gift1: L3('Предки оставили вам в наследство', 'Продкі пакінулі вам у спадчыну', 'Your ancestors have left you'),
  gift2: (n) => L3(plural(n, 'медный грош', 'медных гроша', 'медных грошей'), plural(n, 'медны грош', 'медныя грошы', 'медных грошаў'), `copper ${n === 1 ? 'grosz' : 'grosze'}`),
  gift3: L3('и много любопытства. Распорядитесь ими разумно.', 'і шмат цікаўнасці. Распараджайцеся імі разумна.', 'and plenty of curiosity. Use them wisely.'),
  tag: L3('Тег', 'Тэг', 'Tag'), tagHint: L3('Только один раз · a–z, 0–9, _ и .', 'Толькі адзін раз · a–z, 0–9, _ і .', 'Once only · a–z, 0–9, _ and .'), once: L3('выбирается один раз', 'выбіраецца адзін раз', 'chosen once'),
  name: L3('Имя на сайте', 'Імя на сайце', 'Name on the site'), sex: L3('Пол', 'Пол', 'Gender'), sexM: L3('Мужчина', 'Мужчына', 'Man'), sexF: L3('Женщина', 'Жанчына', 'Woman'),
  ava: L3('Картинка', 'Малюнак', 'Picture'), go: L3('Готово', 'Гатова', 'Done'), later: L3('Позже', 'Пазней', 'Later'),
  demo: L3('Просмотр: монеты не начисляются, ничего не сохраняется.', 'Прагляд: манеты не налічваюцца, нічога не захоўваецца.', 'Preview: no coins are credited, nothing is saved.'),
  err: { tagbad: L3('Такой тег не подходит: 3–30 знаков, латинские буквы, цифры, «_» и «.», начинается с буквы.', 'Такі тэг не падыходзіць: 3–30 знакаў, лацінскія літары, лічбы, «_» і «.», пачынаецца з літары.', 'This tag will not do: 3–30 characters, Latin letters, digits, “_” and “.”, starting with a letter.'),
    tagtaken: L3('Этот тег уже занят.', 'Гэты тэг ужо заняты.', 'This tag is already taken.'), tagres: L3('Этот тег оставлен за сайтом.', 'Гэты тэг пакінуты за сайтам.', 'This tag is reserved for the site.'),
    name: L3('Впишите имя.', 'Упішыце імя.', 'Please enter a name.'), any: L3('Не получилось. Попробуйте ещё раз.', 'Не атрымалася. Паспрабуйце яшчэ раз.', 'Something went wrong. Please try again.') },
};
async function privet(m, demo) {
  try { if (!demo && sessionStorage.getItem('janka-privet-later')) return; } catch (e) {}
  const u = ctx.auth.currentUser; if (!u) return;
  const cur = /img\/ava\/[a-z]+-([mf])(\d)\.webp/.exec(u.photoURL || '');
  let sex = cur ? cur[1] : 'm', n = cur ? +cur[2] : 1 + Math.floor(Math.random() * 6);
  const d = document.createElement('dialog'); d.id = 'privet'; d.className = 'acct-dlg privet';
  d.innerHTML = `<p class="pv-kick">${esc(PV.kick())}</p><h2>${esc(PV.hi)}</h2>
    <p class="pv-gift">${esc(PV.gift1)} <b class="pv-n"><i class="coin gr" aria-hidden="true"></i><span>?</span></b> <span class="pv-g2"></span><br>${esc(PV.gift3)}</p>
    ${demo ? `<p class="mem-none">${esc(PV.demo)}</p>` : ''}
    <form class="pv-form">
      <div class="pv-two"><label>${esc(PV.tag)}<span class="pv-tag"><span>@</span><input name="tag" maxlength="31" autocomplete="off" spellcheck="false" value="${esc(m.tag || '')}"></span><small>${esc(PV.tagHint)}</small></label>
      <label>${esc(PV.name)}<input name="name" maxlength="60" autocomplete="name" value="${esc(u.displayName || '')}"></label></div>
      <div class="pv-row"><span>${esc(PV.sex)} <small>· ${esc(PV.once)}</small></span><div class="ava-sex" role="group">${[['m', PV.sexM], ['f', PV.sexF]].map(([k, t]) => `<button type="button" data-sex="${k}" aria-pressed="${k === sex}">${esc(t)}</button>`).join('')}</div></div>
      <div class="pv-row pv-ava"><span>${esc(PV.ava)}</span><div class="ava-vars"></div></div>
      <p class="pv-msg" role="status"></p>
      <div class="pv-btns"><button type="submit" class="btn-line primary">${esc(PV.go)}</button><button type="button" class="linkbtn" data-later>${esc(PV.later)}</button></div>
    </form>`;
  document.body.appendChild(d);
  const f = d.querySelector('form'), msg = d.querySelector('.pv-msg');
  const avas = () => {
    const box = d.querySelector('.ava-vars');
    box.innerHTML = Array.from({ length: 6 }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="${n === i + 1}"><img src="img/ava/k-${sex}${i + 1}.webp" alt=""></button>`).join('');
    box.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { n = +b.dataset.n; avas(); }; });
  };
  avas();
  d.querySelectorAll('[data-sex]').forEach((b) => { b.onclick = () => { sex = b.dataset.sex; d.querySelectorAll('[data-sex]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); avas(); }; });
  const later = () => { try { sessionStorage.setItem('janka-privet-later', '1'); } catch (e) {} d.close(); d.remove(); };
  d.querySelector('[data-later]').onclick = later;
  d.addEventListener('cancel', (e) => { e.preventDefault(); later(); });
  d.showModal();
  /* наследство: число «перебирается», пока сервер не ответит, и останавливается на нём */
  const nEl = d.querySelector('.pv-n span'), g2 = d.querySelector('.pv-g2');
  let spin = setInterval(() => { nEl.textContent = 1 + Math.floor(Math.random() * 9); }, 70);
  const stop = (k) => setTimeout(() => { clearInterval(spin); nEl.textContent = k; g2.textContent = PV.gift2(k); d.querySelector('.pv-n').classList.add('done'); }, 1200);
  if (demo) stop(1 + Math.floor(Math.random() * 9));
  else api('welcome', { step: 'gift' }).then((r) => { if (r && r.ok) stop(r.coins); else { clearInterval(spin); d.querySelector('.pv-gift').hidden = true; } }).catch(() => { clearInterval(spin); d.querySelector('.pv-gift').hidden = true; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const name = f.name.value.trim(), tag = f.tag.value.trim().replace(/^@+/, '').toLowerCase();
    if (!name) { msg.textContent = PV.err.name; return; }
    if (!/^[a-z][a-z0-9_.]{2,29}$/.test(tag) || /\.\.|\.$/.test(tag)) { msg.textContent = PV.err.tagbad; return; }
    if (demo) { d.close(); d.remove(); return; }
    const bt = f.querySelector('[type=submit]'); bt.disabled = true; msg.textContent = '…';
    try {
      const r = await api('welcome', { step: 'done', tag });
      if (!r.ok && r.err !== 'done') { msg.textContent = PV.err[r.err] || PV.err.any; bt.disabled = false; return; }
      await ctx.A.updateProfile(u, { displayName: name, photoURL: new URL(`img/ava/k-${sex}${n}.webp`, location.href).href });
      await u.getIdToken(true);
      ['janka-owners6', 'janka-me-' + u.uid, 'janka-wal-' + u.uid].forEach((k) => { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (er) {} });
      d.close(); d.remove();
      const m2 = await getMe(u.uid, true); headCoins(m2);
      document.dispatchEvent(new CustomEvent('janka-me', { detail: m2 }));
      document.dispatchEvent(new CustomEvent('janka-sex'));
      if (document.getElementById('acct-page') || /akkaunt\.html/.test(location.pathname)) location.reload();
    } catch (er) { msg.textContent = PV.err.any; bt.disabled = false; }
  };
}
