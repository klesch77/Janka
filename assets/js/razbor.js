/* Разбор правок на странице «Управление владением» (admin.html; решение автора 29.11.2026): дедич видит новые правки других участников к своим деревням
   и храмам и вносит их (значение сразу попадает в таблицу записи; его можно поправить), отклоняет или передаёт
   составителю. Князь видит все новые правки. За каждые 10 внесённых или отклонённых — грош («за 10 разборов»).
   Сервер — Apps Script (window.JANKA_EDITS): action queue / review; он же проверяет права. */
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const S = {
  title: L3('Правки на разбор', 'Праўкі на разбор', 'Corrections to review'),
  leadDed: L3('Правки других участников к вашим деревням и храмам (где вы дедич, калятар или староста уезда). «Внести» — значение сразу попадёт в таблицу; перед этим его можно поправить. Если сомневаетесь — передайте составителю.',
    'Праўкі іншых удзельнікаў да вашых вёсак і храмаў (дзе вы дзедзіч, калятар або стараста павета). «Унесці» — значэнне адразу трапіць у табліцу; перад гэтым яго можна паправіць. Калі сумняваецеся — перадайце складальніку.',
    'Corrections from other participants to your villages and churches (where you are dziedzic, kolator or district starosta). “Accept” puts the value into the table at once; you can adjust it first. If in doubt, pass it to the compiler.'),
  leadPage: L3('Правки участников к этому месту, которые можете разобрать вы. «Внести» — значение сразу попадёт в таблицу; перед этим его можно поправить. Пока правка не разобрана, она ждёт здесь и в «Управлении», а на карте у места стоит «!».',
    'Праўкі ўдзельнікаў да гэтага месца, якія можаце разабраць вы. «Унесці» — значэнне адразу трапіць у табліцу; перад гэтым яго можна паправіць. Пакуль праўка не разабрана, яна чакае тут і ў «Кіраванні», а на мапе каля месца стаіць «!».',
    'Corrections to this place that you can review. “Accept” puts the value into the table at once; you can adjust it first. Until reviewed, a correction waits here and in “Management”, and the place has a “!” on the map.'),
  leadAll: L3('Все новые правки участников. «Внести» — значение сразу попадёт в таблицу; перед этим его можно поправить.',
    'Усе новыя праўкі ўдзельнікаў. «Унесці» — значэнне адразу трапіць у табліцу; перад гэтым яго можна паправіць.',
    'All new corrections from participants. “Accept” puts the value into the table at once; you can adjust it first.'),
  done: (n) => L3(`Разобрано: ${n}. Доход с владений идёт со всех внесённых чужих правок на ваших землях — см. «Имущество».`, `Разабрана: ${n}. Даход з уладанняў ідзе з усіх унесеных чужых правак на вашых землях — гл. «Маёмасць».`, `Reviewed: ${n}. Income from your lands comes from all others’ accepted corrections there — see “Property”.`),
  none: L3('Новых правок нет.', 'Новых правак няма.', 'No new corrections.'),
  rec: L3('запись', 'запіс', 'record'),
  noCol: L3('без поля — только комментарий', 'без поля — толькі каментарый', 'no field, comment only'),
  accept: L3('Внести', 'Унесці', 'Accept'), reject: L3('Отклонить', 'Адхіліць', 'Decline'), pass: L3('Передать составителю', 'Перадаць складальніку', 'Pass to the compiler'),
  why: L3('Пояснение (необязательно)', 'Тлумачэнне (неабавязкова)', 'Note (optional)'),
  anon: L3('без имени', 'без імя', 'no name'),
  res: { 'внесено': L3('✓ внесено в таблицу', '✓ унесена ў табліцу', '✓ put into the table'), 'отклонено': L3('отклонено', 'адхілена', 'declined'), 'сомнительно': L3('передано составителю', 'перададзена складальніку', 'passed to the compiler') },
  err: { done: L3('Эту правку уже разобрали.', 'Гэтую праўку ўжо разабралі.', 'This correction has already been reviewed.'), gone: L3('Правка не найдена — обновите страницу.', 'Праўка не знойдзена — абнавіце старонку.', 'Correction not found — please reload.'),
    own: L3('Свои правки разбирать нельзя.', 'Свае праўкі разбіраць нельга.', 'You cannot review your own corrections.'), forbidden: L3('Это не ваша деревня или храм.', 'Гэта не ваша вёска ці храм.', 'This is not your village or church.'),
    apply: L3('Не получилось внести:', 'Не атрымалася ўнесці:', 'Could not put it in:'), any: L3('Не получилось. Попробуйте ещё раз.', 'Не атрымалася. Паспрабуйце яшчэ раз.', 'Something went wrong. Please try again.') },
  more: (n) => L3(`и ещё ${n}`, `і яшчэ ${n}`, `and ${n} more`),
  prev: L3('← Назад', '← Назад', '← Back'), next: L3('Вперёд →', 'Наперад →', 'Next →'),
  page: (a, b) => L3(`стр. ${a} из ${b}`, `стар. ${a} з ${b}`, `page ${a} of ${b}`),
};
const fmtD = (iso) => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU', { day: 'numeric', month: 'short' }) : '');
const NAMES = {};
async function loadNames() {
  try {
    const [p, v] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/villages.json')]);
    p.forEach((x) => { NAMES['p:' + x.id] = x.name; }); v.forEach((x) => { NAMES['v:' + x.id] = x.name; });
  } catch (e) {}
}
const nameOf = (t) => { const n = NAMES[t]; return n ? n[LANG] || n.ru : t.slice(2); };
const pageOf = (e) => { const m = /(prihod|derevnja)\.html\?[pv]=[a-z0-9-]+/.exec(e.page); return m ? m[0] : e.page; };

let ctx;
async function api(action, extra) {
  const r = await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(Object.assign({ action, token: await ctx.auth.currentUser.getIdToken() }, extra || {})) });
  return r.json();
}

/* На странице храма, деревни или документа (решение автора 03.12.2026): над записями — полоска «Правки на разбор» только с правками
   этого места, тому, кто может их разобрать (дедич, калятар, державца, староста, великий князь). На карте к ней ведёт красный «!». */
const PAGE = (() => {
  const f = location.pathname.split('/').pop() || '', s = new URLSearchParams(location.search);
  if (/^prihod/.test(f) && s.get('p')) return { tg: ['p:' + s.get('p')] };
  if (/^derevnja/.test(f) && (s.get('v') || s.get('o'))) return { tg: s.get('v') ? ['v:' + s.get('v')] : ['o:' + s.get('o'), 'v:o' + s.get('o')] };
  if (/^dokument/.test(f) && s.get('d')) return { doc: s.get('d') };
  return null;
})();
const relPage = (u) => String(u || '').replace(/^https?:\/\/[^/]+\/(?:Janka\/)?/i, '');
const isReviewer = (m) => !!m && (((m.lands || []).length > 0) || m.rank === 'великий князь');
async function pageMode() {
  ctx = await window.JankaReady;
  if (!ctx) return;
  let shown = false;
  ctx.A.onAuthStateChanged(ctx.auth, async (u) => {
    if (!u) { const old = document.getElementById('razbor-box'); if (old) old.remove(); shown = false; return; }
    if (!u.emailVerified || shown) return;
    /* «me» — из кэша вкладки или по событию koshyk.js; не проверяющим запрос не делаем */
    let m = null; try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); m = c && c.m; } catch (e) {}
    if (!m) m = await new Promise((r) => { const h = (e) => { document.removeEventListener('janka-me', h); r(e.detail); }; document.addEventListener('janka-me', h); setTimeout(() => r(null), 15000); });
    if (!isReviewer(m)) return;
    let q; try { q = await api('queue'); } catch (e) { return; }
    if (!q || !q.ok) return;
    let keep = (e) => PAGE.tg && PAGE.tg.includes(e.target);
    if (PAGE.doc) {   /* документ: правки к его таблице — по таблице записей на странице */
      for (let i = 0; i < 40 && !(window.JankaRecs && window.JankaRecs.list.some((r) => r && r.sheetId)); i++) await new Promise((r) => setTimeout(r, 250));
      const ids = new Set(((window.JankaRecs || {}).list || []).map((r) => r && r.sheetId).filter(Boolean));
      keep = (e) => ids.has(e.table) || relPage(e.page).includes('d=' + PAGE.doc);
    }
    const list = (q.list || []).filter(keep), places = PAGE.tg ? (q.places || []).filter((e) => PAGE.tg.includes(e.target)) : [];
    if (!list.length && !places.length) return;
    shown = true;
    await loadNames();
    const box = document.createElement('div'); box.id = 'razbor-box'; box.className = 'rz-page';
    const tb = document.getElementById('tbody'), sec = tb && tb.closest('section');
    if (sec) sec.before(box); else (document.querySelector('main') || document.body).append(box);
    const qq = Object.assign({}, q, { list, places });
    draw(box, qq, true); if (places.length) { await osmNamesTo(qq.places); drawPlaces(box, qq); }
  });
}

/* window.JankaRazbor — обещание: true, если этот человек дедич или князь (раздел показан); его ждёт upravlenie.js */
let done_;
window.JankaRazbor = new Promise((r) => { done_ = r; });
(async function () {
  const box = document.getElementById('adm-review');
  if (!box && PAGE) { done_(false); return pageMode(); }
  if (!box || !window.JANKA_EDITS) return done_(false);
  ctx = await window.JankaReady;
  if (!ctx) return done_(false);
  ctx.A.onAuthStateChanged(ctx.auth, async (u) => {
    box.innerHTML = '';
    if (!u || !u.emailVerified) return done_(false);
    let q;
    try { [q] = await Promise.all([api('queue'), loadNames()]); } catch (e) { return done_(false); }
    if (!q || !q.ok || !Array.isArray(q.list)) return done_(false);   // не дедич и не князь — раздела нет
    draw(box, q); if (q.places && q.places.length) { await osmNamesTo(q.places); drawPlaces(box, q); } done_(true);
  });
})();

function draw(box, q, onPage) {
  const per = (q.prices && q.prices.review) || 1;
  let reviewed = q.reviewed | 0, left = q.list.length;
  /* в «Управлении» раздел свёрнут (просьба автора 05.12.2026); на странице места — открыт */
  const sec = document.createElement(onPage ? 'section' : 'details'); sec.className = 'acct-card mem-acc rz' + (onPage ? '' : ' adm-lazy'); sec.id = 'razbor';
  const h2 = () => `<h2>${esc(S.title)} <span class="mem-n">${left}</span></h2>`;
  const head = () => onPage ? `${h2()}<p class="mem-none">${esc(S.leadPage)}</p>`
    : `<p class="mem-none">${esc(q.all ? S.leadAll : S.leadDed)}</p><p class="rz-stat">${esc(S.done(reviewed))}</p>`;
  /* по 10 правок на лист (решение автора 01.12.2026; было 30 и «и ещё N») */
  const PER = 10; let page = 0;
  sec.innerHTML = `${onPage ? '' : `<summary>${h2()}</summary>`}<div class="rz-head">${head()}</div><div class="rz-list">${q.list.length ? q.list.map((e, i) => card(e, i, onPage)).join('') : `<p class="mem-none">${esc(S.none)}</p>`}</div>
    <div class="pager rz-pg"></div>`;
  box.appendChild(sec);
  const view = () => {
    const cards = [...sec.querySelectorAll('.rz-list > .rz-card')], pages = Math.max(1, Math.ceil(cards.length / PER));
    if (page >= pages) page = pages - 1;
    cards.forEach((c, i) => { c.hidden = Math.floor(i / PER) !== page; });
    const pg = sec.querySelector('.rz-pg');
    pg.innerHTML = pages > 1 ? `<span class="pages"><button type="button" data-rp="-1"${page ? '' : ' disabled'}>${esc(S.prev)}</button><span>${esc(S.page(page + 1, pages))}</span><button type="button" data-rp="1"${page < pages - 1 ? '' : ' disabled'}>${esc(S.next)}</button></span>` : '';
    pg.querySelectorAll('[data-rp]').forEach((b) => b.addEventListener('click', () => { page += +b.dataset.rp; view(); sec.scrollIntoView({ block: 'start' }); }));
  };
  view();
  if (location.hash === '#razbor') { sec.open = true; sec.scrollIntoView({ block: 'start' }); }
  if (onPage) {
    /* номер записи — переход к ней в таблице этой же страницы без перезагрузки */
    sec.querySelectorAll('.rz-where a[href*="rec="]').forEach((a) => a.addEventListener('click', (ev) => {
      if (!window.JankaGoRec) return; const id = new URLSearchParams(a.getAttribute('href').split('?')[1] || '').get('rec');
      Promise.resolve(window.JankaGoRec(id)).then((ok) => { if (!ok) location.href = a.href; }); ev.preventDefault();
    }));
    /* «Где смотреть» для правок, присланных до 03.12.2026: по записи из таблицы страницы */
    const fill = (n) => { let left = 0;
      sec.querySelectorAll('[data-src-rec]').forEach((el) => { const row = window.JankaRecRow && window.JankaRecRow(el.dataset.srcRec);
        if (row && window.JankaSrcLine) { el.innerHTML = ' · ' + window.JankaSrcLine(row); el.removeAttribute('data-src-rec'); } else left++; });
      if (left && n < 30) setTimeout(() => fill(n + 1), 500); };
    fill(0);
  }
  sec.querySelectorAll('.rz-card').forEach((c) => c.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', async () => {
    const e = q.list[+c.dataset.i], msg = c.querySelector('.rz-res');
    c.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    msg.textContent = '…'; msg.className = 'rz-res';
    try {
      /* правка записи целиком (решение автора 02.12.2026): все поля одной отправки разбираются одной кнопкой */
      const extra = { group: 1, key: e.key, verdict: b.dataset.v, why: c.querySelector('.rz-why-in').value.trim(), vals: {} };
      if (b.dataset.v === 'accept') c.querySelectorAll('.rz-new').forEach((inp) => { const f = e.fields[+inp.dataset.f]; if (f && inp.value !== f.now) extra.vals[f.key] = inp.value; });
      const r = await api('review', extra);
      if (!r.ok) {
        msg.textContent = r.err === 'apply' ? `${S.err.apply} ${r.msg}` : S.err[r.err] || S.err.any; msg.className = 'rz-res bad';
        if (r.err === 'apply' || r.err === 'data') c.querySelectorAll('button').forEach((x) => { x.disabled = false; });
        if (r.err === 'done' || r.err === 'gone') c.classList.add('rz-done');
        return;
      }
      if (b.dataset.v !== 'pass') reviewed++;
      left--;
      c.classList.add('rz-done'); msg.textContent = S.res[r.status] || r.status; msg.className = 'rz-res ok';
      sec.querySelector('.rz-head').innerHTML = head(); if (!onPage) sec.querySelector(':scope > summary').innerHTML = h2();
      try { const u = ctx.auth.currentUser.uid; sessionStorage.removeItem('janka-me-' + u); sessionStorage.removeItem('janka-okrecs2'); sessionStorage.removeItem('janka-q-' + u); } catch (x) {}   /* janka-q — «!» на карте */
    } catch (x) { msg.textContent = S.err.any; msg.className = 'rz-res bad'; c.querySelectorAll('button').forEach((y) => { y.disabled = false; }); }
  })));
}

/* номер записи — ссылка на эту запись в таблице (?rec= подсвечивает строку); «Где смотреть» — дело, лист, сканы (03.12.2026) */
const recLink = (e) => { const u = relPage(e.page).replace(/#.*$/, ''); return u ? u + (u.includes('?') ? '&' : '?') + 'rec=' + encodeURIComponent(e.recId) : ''; };
const srcHTML = (t) => { if (!t) return ''; const m = /\s·\s(https?:\S+)$/.exec(t), txt = m ? t.slice(0, m.index) : t;
  return ` · <span class="rz-src">${esc(txt)}${m ? ` · <a href="${esc(m[1])}" target="_blank" rel="noopener">${esc(L3('сканы', 'сканы', 'scans'))} ↗</a>` : ''}</span>`; };
function card(e, i, onPage) {
  const cols = (e.fields || []).filter((f) => f.col);
  return `<article class="rz-card" data-i="${i}">
    <p class="rz-where">${onPage ? '' : `<a href="${esc(pageOf(e))}" target="_blank" rel="noopener">${esc(nameOf(e.target))}</a> · `}${e.recId === 'новая запись' ? `<b>${esc(L3('Новая запись', 'Новы запіс', 'New record'))}</b>` : recLink(e) ? `${esc(S.rec)} <a href="${esc(recLink(e))}"${onPage ? '' : ' target="_blank" rel="noopener"'}><b>${esc(e.recId)}</b></a>` : `${esc(S.rec)} <b>${esc(e.recId)}</b>`}${e.sheet ? ` · ${esc(e.sheet)}` : ''}${e.src ? srcHTML(e.src) : onPage ? `<span class="rz-src" data-src-rec="${esc(e.recId)}"></span>` : ''}<span class="mem-date">${esc(e.who || S.anon)} · ${esc(fmtD(e.date))}</span></p>
    ${cols.length ? e.fields.map((f, k) => (f.col === '✕ удалить запись' ? `<div class="rz-ch"><b class="danger">${esc(L3('✕ Удалить пустую запись', '✕ Выдаліць пусты запіс', '✕ Delete empty record'))}</b></div>` : f.col === '✓ проверено' ? `<div class="rz-ch"><b>${esc(L3('✓ Проверено по скану — правок нет', '✓ Праверана па скане — правак няма', '✓ Checked against the scan — no corrections'))}</b></div>` : f.col ? `<div class="rz-ch"><span class="rz-col">${esc(f.col)}</span>${e.recId === 'новая запись' ? '' : `<s>${esc(f.old || '—')}</s><span aria-hidden="true">→</span>`}<input class="rz-new" data-f="${k}" value="${esc(f.now)}" maxlength="1000"></div>` : '')).join('') : `<p class="mem-none">${esc(S.noCol)}</p>`}
    ${e.why ? `<p class="rz-why">${esc(e.why)}</p>` : ''}
    <div class="rz-btns">${cols.length ? `<button type="button" class="btn-line" data-v="accept">${esc(S.accept)}</button>` : `<button type="button" class="btn-line" data-v="accept">${esc(L3('Принять', 'Прыняць', 'Accept'))}</button>`}<button type="button" class="btn-line rz-no" data-v="reject">${esc(S.reject)}</button><button type="button" class="linkbtn" data-v="pass">${esc(S.pass)}</button>
      <input class="rz-why-in" placeholder="${esc(S.why)}" maxlength="500"></div>
    <p class="rz-res" role="status"></p>
  </article>`;
}

/* предложения названий и точек мест (mesto.js) — одобряют державца, староста, великий князь */
const SP = {
  title: L3('Названия и точки мест', 'Назвы і пункты месцаў', 'Place names and locations'),
  lead: L3('Предложения участников. «Принять» — изменение сразу появится на сайте.', 'Прапановы ўдзельнікаў. «Прыняць» — змена адразу з’явіцца на сайце.', 'Suggestions from participants. “Accept” — the change appears on the site at once.'),
  f: { ru: L3('название (рус.)', 'назва (рус.)', 'name (Russian)'), be: L3('название (бел.)', 'назва (бел.)', 'name (Belarusian)'), en: L3('латинка', 'лацінка', 'Latin'), pt: L3('точка', 'пункт', 'location'), merge: L3('то же место, что', 'тое ж месца, што', 'same place as'), link: L3('деревня документа — это', 'вёска дакумента — гэта', 'the document’s village is') },
  map: L3('на карте', 'на мапе', 'on the map'), none: L3('не было', 'не было', 'none'),
  accept: L3('Принять', 'Прыняць', 'Accept'), reject: L3('Отклонить', 'Адхіліць', 'Decline'),
  res: { 'внесено': L3('✓ принято — уже на сайте', '✓ прынята — ужо на сайце', '✓ accepted — on the site'), 'отклонено': L3('отклонено', 'адхілена', 'declined') },
};
const osm = (v) => { const m = /(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(v || ''); return m ? `https://www.openstreetmap.org/?mlat=${m[1]}&mlon=${m[2]}#map=15/${m[1]}/${m[2]}` : ''; };
const val = (f, v) => (!v ? `<i>${esc(SP.none)}</i>` : f === 'link' ? `<a href="${targetHref(v)}" target="_blank" rel="noopener">${esc(nameOf(v))}</a>` : f === 'merge' ? `<a href="derevnja.html?v=${encodeURIComponent(v.slice(2))}&stay=1" target="_blank" rel="noopener">${esc(nameOf(v))}</a>` : f === 'pt' && osm(v) ? `${esc(v)} <a href="${osm(v)}" target="_blank" rel="noopener">${esc(SP.map)} ↗</a>` : esc(v));
/* названия мест OSM в предложениях (привязка деревни документа к месту OSM, 05.12.2026) */
async function osmNamesTo(list) { try { const m = await osmNames(list.flatMap((e) => (e.fields || []).flatMap((x) => [x.old, x.now]))); Object.assign(NAMES, m); } catch (e) {} }
function drawPlaces(box, q) {
  let left = q.places.length;
  const sec = document.createElement('section'); sec.className = 'acct-card mem-acc rz'; sec.id = 'razbor-mesta';
  const head = () => `<h2>${esc(SP.title)} <span class="mem-n">${left}</span></h2><p class="mem-none">${esc(SP.lead)}</p>`;
  sec.innerHTML = `<div class="rz-head">${head()}</div><div class="rz-list">${q.places.map((e, i) => `<article class="rz-card" data-i="${i}">
      <p class="rz-where">${/^r:/.test(e.target) ? (() => { const [k, f] = e.target.slice(2).split('|'); return `<a href="dokument.html?d=${encodeURIComponent(k)}" target="_blank" rel="noopener">${esc(k)}</a> · <a href="${targetHref(f)}" target="_blank" rel="noopener">${esc(nameOf(f))}</a>`; })() : `<a href="${targetHref(e.target)}" target="_blank" rel="noopener">${esc(nameOf(e.target))}</a>`}<span class="mem-date">${esc(e.who || S.anon)} · ${esc(fmtD(e.date))}</span></p>
      ${e.fields.map((x) => `<div class="rz-ch"><span class="rz-col">${esc(SP.f[x.f] || x.f)}</span><s>${val(x.f, x.old)}</s><span aria-hidden="true">→</span><b>${val(x.f, x.now)}</b></div>`).join('')}
      <div class="rz-btns"><button type="button" class="btn-line" data-v="accept">${esc(SP.accept)}</button><button type="button" class="btn-line rz-no" data-v="reject">${esc(SP.reject)}</button></div>
      <p class="rz-res" role="status"></p></article>`).join('')}</div>`;
  box.appendChild(sec);
  sec.querySelectorAll('.rz-card').forEach((c) => c.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', async () => {
    const e = q.places[+c.dataset.i], msg = c.querySelector('.rz-res');
    c.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    msg.textContent = '…'; msg.className = 'rz-res';
    try {
      const r = await api('placeReview', { req: e.req, verdict: b.dataset.v });
      if (!r.ok) { msg.textContent = S.err[r.err] || S.err.any; msg.className = 'rz-res bad'; if (r.err === 'done' || r.err === 'gone') c.classList.add('rz-done'); else c.querySelectorAll('button').forEach((x) => { x.disabled = false; }); return; }
      left--; c.classList.add('rz-done'); msg.textContent = SP.res[r.status] || r.status; msg.className = 'rz-res ok';
      sec.querySelector('.rz-head').innerHTML = head();
      try { const k = JSON.parse(sessionStorage.getItem('janka-owners6') || 'null'); if (k) { k.o.places = r.places || {}; sessionStorage.setItem('janka-owners6', JSON.stringify(k)); } sessionStorage.removeItem('janka-me-' + ctx.auth.currentUser.uid); } catch (x) {}
    } catch (x) { msg.textContent = S.err.any; msg.className = 'rz-res bad'; c.querySelectorAll('button').forEach((y) => { y.disabled = false; }); }
  })));
}
