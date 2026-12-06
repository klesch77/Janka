/* «Управление» (admin.html) — для великого князя; дедич и староста видят здесь только разбор («Управление владением») (сословие в листе «Люди» таблицы правок; проверяет сервер).
   Люди и сословия, начисление монет, правки, воспоминания (vosp.js → #adm-mem), посещения (GoatCounter).
   Данные — Apps Script (window.JANKA_EDITS): action admin / setRank / credit. */
let ctx;
/* достижения людей (05.12.2026): сервер /api/nagrady — показанные человеку ачивки (флажки «a:<id>»), названия — data/nagrady.json */
let ACH = null, ACHL = {};
async function achLoad() {
  try {
    const [r, L] = await Promise.all([fetch('https://api.jankaby.com/api/nagrady', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: await ctx.auth.currentUser.getIdToken() }) }).then((x) => x.json()), loadJSON('data/nagrady.json')]);
    (L.list || []).forEach((a) => { ACHL[a.id] = a; }); ACH = (r && r.nagrady) || {};
  } catch (e) { ACH = {}; }
}
const achCell = (uid) => {
  if (!ACH) return '<small>…</small>';
  const a = (ACH[uid] || []).filter((i) => ACHL[i]); if (!a.length) return '<small>—</small>';
  /* компактно: до 3 значков внахлёст + «+N»; все названия — в подсказке */
  const names = a.map((i) => (ACHL[i].name && ACHL[i].name.ru) || i).join(', ');
  return `<span class="ach-st" title="${esc(names)}">${a.slice(0, 3).map((i) => (/^img\//.test(ACHL[i].icon || '') ? `<img src="${esc(ACHL[i].icon)}" alt="" loading="lazy">` : '<i>★</i>')).join('')}${a.length > 3 ? `<b>+${a.length - 3}</b>` : ''}</span>`;
};
const box = document.getElementById('adm'), msg = document.getElementById('adm-msg');
const money = (g) => (window.JankaMoney ? window.JankaMoney(g, 1) : g + ' гр.');
async function api(action, extra) {
  if (extra && Array.isArray(extra.lands)) extra = Object.assign({}, extra, { lands: await Promise.all(extra.lands.map((x) => siteTarget(x))) });   /* o: → v: (01.12.2026) */
  /* староста держит уезд целиком: волости этого уезда у него снимаются (решение автора 01.12.2026) */
  if (action === 'setLands' && extra && Array.isArray(extra.lands) && extra.lands.some((x) => /^u:/.test(x))) {
    const U = await loadUezd(), mine = extra.lands.filter((x) => /^u:/.test(x)).map((x) => x.slice(2));
    extra = Object.assign({}, extra, { lands: extra.lands.filter((x) => !(/^w:/.test(x) && U.w[x.slice(2)] && mine.indexOf(U.w[x.slice(2)].uezd) >= 0)) });
  }
  return jankaPost(window.JANKA_EDITS, async () => JSON.stringify(Object.assign({ action, token: await ctx.auth.currentUser.getIdToken() }, extra || {})), action);
}
const fmtD = (iso) => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '');
/* названия храмов и мест для владений дедичей */
let NAMES = {}, UZ = { u: {}, m: {} };
async function loadNames(again) {
  if (Object.keys(NAMES).length && !again) return;
  try {
    const [p, v] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/villages.json')]);
    p.forEach((x) => { NAMES['p:' + x.id] = (x.name.ru || '') + ' (храм)'; });
    v.filter((x) => x.page !== false).forEach((x) => { NAMES['v:' + x.id] = x.name.ru || x.id; });
    UZ = await loadUezd(); Object.entries(UZ.u).forEach(([k, n]) => { NAMES['u:' + k] = n.ru; }); Object.entries(UZ.w || {}).forEach(([k, n]) => { const u = UZ.u[n.uezd]; NAMES['w:' + k] = n.ru + (u ? ' (' + u.ru.replace(' уезд', '') + ')' : ''); });
  } catch (e) {}
}
const landName = (t) => NAMES[t] || t;
let CLAIMS = [];   /* заявки на владение (решение автора 30.11.2026) */
const landLink = (t) => t[0] === 'u' || t[0] === 'w' ? `<b>${esc(landName(t))}</b>` : `<a href="${targetHref(t)}" target="_blank" rel="noopener">${esc(landName(t))}</a>`;
/* дедичем можно сделать и в населённом пункте, которого ещё нет на карте сайта (решение автора 30.11.2026):
   владение o:<id узла OSM>, как у воспоминаний из аккаунта; список — data/mesta-vybor.json (грузится при первом наборе) */
/* с 01.12.2026 (решение автора): такие места сами выходят на карту (osmList скрипта), поэтому «— нет на карте» не пишем;
   в владениях — просто название, как у мест сайта; в подсказках выбора — с районом, чтобы различать одноимённые */
const osmLabel = (n) => n.ru + (n.d ? ', ' + n.d[0] : '');
async function osmFill(people) {
  const m = await osmNames((people || []).flatMap((p) => p.lands || []).concat(CLAIMS.map((c) => c.target)));
  Object.entries(m).forEach(([k, n]) => { NAMES[k] = n.ru; });
}
let OSMI = null;
async function osmIndex() {
  if (!OSMI) OSMI = loadJSON('data/mesta-vybor.json').then((X) => X.p.filter((e) => typeof e[0] === 'number').map((e) => {
    const n = { ru: e[1] || e[2], d: X.d[e[5]] };
    return { key: 'o:' + e[0], label: osmLabel(n), n: norm(n.ru), nb: norm(e[2] || '') };
  }));
  return OSMI;
}
async function osmOptions(inp) {
  const dl = document.getElementById('adm-places'), q = norm(inp.value.replace(/·.*$/, '')).trim();
  if (!dl.dataset.base) dl.dataset.base = dl.innerHTML;
  if (q.length < 3) { dl.innerHTML = dl.dataset.base; return; }
  const X = await osmIndex(); if (norm(inp.value.replace(/·.*$/, '')).trim() !== q) return;
  const hit = X.filter((x) => x.n.startsWith(q) || x.nb.startsWith(q)).sort((a, b) => a.n.length - b.n.length).slice(0, 25);
  dl.innerHTML = dl.dataset.base + hit.map((x) => `<option value="${esc(x.label)} · ${x.key}">`).join('');
}
/* назначения старосты (решение автора 01.12.2026): в своём уезде староста сам отдаёт деревни и храмы (дедич, калятар)
   и волости (державца); крестьянин при этом становится шляхтичем или державцей. Проверяет сервер (action appointInfo / appoint). */
async function appointDraw(ap, L3) {
  const lang = LANG === 'be' || LANG === 'en' ? LANG : 'ru', LN = {};
  try { const [p, v] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/villages.json')]);
    p.forEach((x) => { LN['p:' + x.id] = (x.name[lang] || x.name.ru || x.id) + L3(' (храм)', ' (храм)', ' (church)'); });
    v.forEach((x) => { LN['v:' + x.id] = x.name[lang] || x.name.ru || x.id; }); } catch (e) {}
  const nm = (k) => { if (k[0] === 'u') return (UZ.u[k.slice(2)] || {})[lang] || landName(k); if (k[0] === 'w') return (UZ.w[k.slice(2)] || {})[lang] || landName(k); return LN[k] || landName(k); };
  const opts = [];
  Object.entries(UZ.w || {}).forEach(([k, n]) => { if (ap.uezds.indexOf('u:' + n.uezd) >= 0) opts.push('w:' + k); });
  Object.entries(UZ.m || {}).forEach(([k, z]) => { if (ap.uezds.indexOf('u:' + z) >= 0 && NAMES[k]) opts.push(k); });
  const kind = (k) => (k[0] === 'w' ? L3('волость', 'воласць', 'volost') : k[0] === 'p' ? L3('храм', 'храм', 'church') : L3('деревня', 'вёска', 'village'));
  opts.sort((a, b) => nm(a).localeCompare(nm(b), 'ru'));
  const ERR = { taken: L3('уже занято', 'ужо занята', 'already held'), starosta: L3('старосту нельзя сделать державцей', 'старасту нельга зрабіць дзяржаўцам', 'a starosta cannot hold a volost'),
    rank: L3('сословие этого человека не меняется здесь', 'саслоўе гэтага чалавека тут не мяняецца', 'this person’s rank is not changed here'), notmine: L3('это место не в вашем уезде', 'гэтае месца не ў вашым павеце', 'this place is not in your district'),
    nouser: L3('человек не найден', 'чалавека не знойдзена', 'person not found'), data: L3('выберите место из списка', 'абярыце месца са спісу', 'choose a place from the list') };
  const sec = document.createElement('section'); sec.className = 'acct-card mem-acc adm-sec'; sec.id = 'adm-appoint'; box.appendChild(sec);
  const render = (A) => {
    const held = A.people.filter((p) => p.lands.length).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    sec.innerHTML = `<h2>${L3('Назначения в уезде', 'Прызначэнні ў павеце', 'Appointments in your district')}: ${esc(A.uezds.map(nm).join(', '))}</h2>
    <p class="mem-none">${L3('Отдайте деревню (дедич), храм (калятар) или волость (державца) человеку, который заходил на сайт. Крестьянин станет шляхтичем, за волость — державцей. У деревни и волости один держатель, у храма калятаров может быть несколько.',
      'Аддайце вёску (дзедзіч), храм (калятар) або воласць (дзяржаўца) чалавеку, які заходзіў на сайт. Селянін стане шляхціцам, за воласць — дзяржаўцам. У вёскі і воласці адзін трымальнік, у храма калятараў можа быць некалькі.',
      'Give a village (dziedzic), a church (kolator) or a volost (dzierżawca) to someone who has signed in to the site. A peasant becomes a nobleman, or a dzierżawca for a volost. A village or volost has one holder; a church may have several kolators.')}</p>
    <form class="adm-find" id="ap-form"><input list="ap-people" name="who" placeholder="${L3('имя или @тег', 'імя або @тэг', 'name or @tag')}" required autocomplete="off">
      <input list="ap-lands" name="land" placeholder="${L3('деревня, храм или волость', 'вёска, храм або воласць', 'village, church or volost')}" required autocomplete="off">
      <button type="submit" class="btn-line">${L3('Назначить', 'Прызначыць', 'Appoint')}</button><span class="mem-none" id="ap-msg" role="status"></span></form>
    <datalist id="ap-people">${A.people.map((p) => `<option value="${esc(personOpt(p))}">${esc(rankName(p.rank, p.sex))}</option>`).join('')}</datalist>
    <datalist id="ap-lands">${opts.map((k) => `<option value="${esc(nm(k))} · ${esc(k)}">${esc(kind(k))}</option>`).join('')}</datalist>
    ${held.length ? `<div class="tablebox"><table class="adm-t"><thead><tr><th>${L3('Человек', 'Чалавек', 'Person')}</th><th>${L3('Сословие', 'Саслоўе', 'Rank')}</th><th>${L3('Владения в уезде', 'Уладанні ў павеце', 'Holdings in the district')}</th></tr></thead><tbody>
      ${held.map((p) => `<tr data-uid="${esc(p.uid)}"><td><b>${esc(p.name)}</b>${p.tag ? ` <small class="p-tag">${esc(tagAt(p))}</small>` : ''}</td><td>${esc(rankName(p.rank, p.sex))}</td><td class="adm-lands">${p.lands.map((t) => `<span class="adm-land" data-t="${esc(t)}">${esc(nm(t))}<button type="button" title="${L3('снять', 'зняць', 'remove')}" data-ap-rm>×</button></span>`).join('')}</td></tr>`).join('')}
    </tbody></table></div>` : `<p class="mem-none">${L3('В уезде пока никого не назначено.', 'У павеце пакуль нікога не прызначана.', 'No one has been appointed in the district yet.')}</p>`}`;
    const f = sec.querySelector('#ap-form'), m = sec.querySelector('#ap-msg');
    const code = (v) => (/·\s*(\S+)\s*$/.exec(v) || [])[1] || '';
    const run = async (body, el) => {
      el && (el.disabled = true); m.textContent = '…';
      const r = await api('appoint', body).catch(() => ({ ok: false, err: 'net' }));
      if (r && r.ok) { render(r); sec.querySelector('#ap-msg').textContent = L3('Готово.', 'Гатова.', 'Done.'); return; }
      el && (el.disabled = false);
      m.textContent = L3('Не вышло: ', 'Не атрымалася: ', 'Failed: ') + (ERR[r.err] || r.err) + (r.who ? ' (' + r.who + ')' : '');
    };
    f.onsubmit = (e) => { e.preventDefault(); const pp = pickPerson(f.who.value, A.people), uid = pp && pp.uid, land = code(f.land.value);
      if (!uid) { m.textContent = L3('Выберите человека из списка.', 'Абярыце чалавека са спісу.', 'Choose a person from the list.'); return; }
      if (opts.indexOf(land) < 0) { m.textContent = ERR.data; return; }
      run({ uid, land, op: 'add' }, f.querySelector('button')); };
    sec.querySelectorAll('[data-ap-rm]').forEach((b) => b.onclick = () => run({ uid: b.closest('tr').dataset.uid, land: b.closest('[data-t]').dataset.t, op: 'remove' }, b));
  };
  render(ap);
}
const ST = ['новая', 'внести', 'сомнительно', 'внесено', 'отклонено'];

/* ссылка на строку записи на странице сайта (раньше — на Google-таблицу; после переезда 03.12.2026 таблицы — архив):
   страница правки + &rec=<ID>; источники («ИСТ-…») и новые записи без ID — просто страница */
function recUrl(e) {
  const [base, hash] = String(e.page || '').split('#'), id = String(e.recId || '');
  if (!base) return '#';
  if (!id || /^ИСТ-/.test(id) || id === 'новая запись') return base + (hash ? '#' + hash : '');
  return base + (base.includes('?') ? '&' : '?') + 'rec=' + encodeURIComponent(id) + (hash ? '#' + hash : '');
}
(async function () {
  if (!window.JANKA_EDITS) { msg.textContent = 'Сервер не настроен.'; return; }
  ctx = await window.JankaReady;
  if (!ctx) { msg.textContent = 'Вход не настроен.'; return; }
  ctx.A.onAuthStateChanged(ctx.auth, async (u) => {
    box.innerHTML = '';
    if (!u) { msg.innerHTML = 'Войдите, чтобы открыть управление. <button type="button" class="linkbtn" id="adm-in">Войти</button>'; document.getElementById('adm-in').onclick = () => window.JankaLogin(); return; }
    msg.textContent = 'Загрузка…';
    try {
      const [d] = await Promise.all([api('admin'), loadNames()]);
      if (!d.ok && d.err === 'forbidden') {           // дедич: только разбор правок и воспоминаний своих мест (razbor.js, vosp.js)
        const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
        const h = L3('Управление владением', 'Кіраванне ўладаннем', 'Managing your lands');
        document.getElementById('adm-h1').textContent = h; document.title = h + ' — Янка | Janka';
        const ap = await api('appointInfo').catch(() => null);
        if (ap && ap.ok) await appointDraw(ap, L3);
        msg.textContent = (await window.JankaRazbor) || (ap && ap.ok) ? '' : L3('Эта страница — для дедичей деревень и калятаров храмов.', 'Гэтая старонка — для дзедзічаў вёсак і калятараў храмаў.', 'This page is for the dziedzics of villages and kolators of churches.');
        return;
      }
      if (!d.ok) { msg.textContent = 'Не удалось загрузить данные (' + d.err + ').'; return; }
      CLAIMS = d.claims || []; await osmFill(d.people); msg.textContent = ''; draw(d); syncDedichy(d.people);
      /* старые владения o:<узел OSM> → адрес сайта v:<латинка> (решение автора 01.12.2026); один раз, пока такие есть */
      let r = d;
      for (const p of (d.people || []).filter((x) => (x.lands || []).some((t) => /^o:\d+$/.test(t)))) {
        const x = await api('setLands', { uid: p.uid, lands: p.lands });
        if (x && x.ok) r = x;
      }
      if (r !== d) { CLAIMS = r.claims || []; await loadNames(true); await osmFill(r.people); draw(r); syncDedichy(r.people); }
    } catch (e) { msg.textContent = 'Не удалось загрузить данные. Попробуйте обновить страницу.'; }
  });
})();

/* владения дедичей — копия в Firestore (dedichy/<uid>), по ней правила разрешают дедичу проверять воспоминания своих мест.
   Список считает сервер (action dedichy, 01.12.2026): живой состав волостей («Деревни волости»), храм — по волости своего места,
   у старосты — весь уезд. Сервер сам пишет его в Firestore (и после каждой смены сословия, владений, состава волости);
   если не смог — пишет эта страница (только администратор). Сверяется при каждом открытии «Управления». */
async function syncDedichy(people) {
  try { sessionStorage.removeItem('janka-owners6'); } catch (e) {}   /* дедичи и старосты на страницах этой вкладки — сразу новые */
  try {
    const r = await api('dedichy');
    if (r && r.ok) return;
    let want = r && r.want;
    if (!want && r && r.err === 'action') want = oldWant(people || []);   /* старая версия скрипта, пока не задеплоена новая */
    if (!want) { console.warn('dedichy', r && r.err, r && r.msg); return; }
    if (r.msg) console.warn('dedichy: сервер не записал в Firestore —', r.msg);
    const F = await import(window.JANKA_FS || (ctx.base + 'firebase-firestore.js')), db = F.getFirestore(ctx.app), have = {};
    (await F.getDocs(F.collection(db, 'dedichy'))).docs.forEach((x) => { have[x.id] = (x.data().lands || []).join(','); });
    for (const uid in want) if (have[uid] !== want[uid].join(',')) await F.setDoc(F.doc(db, 'dedichy', uid), { lands: want[uid] });
    for (const uid in have) if (!want[uid]) await F.deleteDoc(F.doc(db, 'dedichy', uid));
  } catch (e) { console.warn('dedichy', e); }
}
/* прежний расчёт на странице (только по справочнику сайта) — пока на сервере нет action dedichy */
function oldWant(people) {
  const want = {}, all = Object.entries(UZ.m);
  people.forEach((p) => { if (p.rank === 'крестьянин' || !p.lands || !p.lands.length) return;
    const l = new Set(p.lands.filter((x) => x[0] !== 'u' && x[0] !== 'w'));
    if (p.rank === 'державца' || p.rank === 'староста') p.lands.filter((x) => x[0] === 'w').forEach((w) => Object.entries(UZ.mw || {}).forEach(([t, id]) => { if ('w:' + id === w) l.add(t); }));
    if (p.rank === 'староста') p.lands.filter((x) => x[0] === 'u').forEach((u) => all.forEach(([t, id]) => { if ('u:' + id === u) l.add(t); }));
    if (l.size) want[p.uid] = [...l].sort(); });
  return want;
}

/* люди: поиск и листание (решение автора 30.11.2026: 700+ человек); состояние переживает перерисовку */
const PPL = { q: '', r: '', page: 0, per: 10 };   /* 10 человек на лист (решение автора 01.12.2026; было 20) */
const EDP = { page: 0, per: 10 };   /* правки — тоже по 10 на лист */
const CLP = { page: 0, per: 5 };    /* заявки на владение — по 5 на лист (решение автора 01.12.2026) */
function clView() {
  const rows = [...box.querySelectorAll('.cl-body tr')], pages = Math.max(1, Math.ceil(rows.length / CLP.per));
  if (CLP.page >= pages) CLP.page = pages - 1;
  rows.forEach((tr, i) => { tr.hidden = Math.floor(i / CLP.per) !== CLP.page; });
  const pg = document.getElementById('cl-pg'); if (!pg) return;
  pg.innerHTML = pages > 1 ? `<span class="pages"><button type="button" data-cp="-1"${CLP.page ? '' : ' disabled'}>← Назад</button><span>стр. ${CLP.page + 1} из ${pages}</span><button type="button" data-cp="1"${CLP.page < pages - 1 ? '' : ' disabled'}>Вперёд →</button></span>` : '';
  pg.querySelectorAll('[data-cp]').forEach((b) => b.addEventListener('click', () => { CLP.page += +b.dataset.cp; clView(); document.getElementById('adm-claims').scrollIntoView({ block: 'start' }); }));
}
function edView() {
  const rows = [...box.querySelectorAll('.ed-body tr')], pages = Math.max(1, Math.ceil(rows.length / EDP.per));
  if (EDP.page >= pages) EDP.page = pages - 1;
  rows.forEach((tr, i) => { tr.hidden = Math.floor(i / EDP.per) !== EDP.page; });
  const pg = document.getElementById('ed-pg'); if (!pg) return;
  pg.innerHTML = pages > 1 ? `<span class="pages"><button type="button" data-ep="-1"${EDP.page ? '' : ' disabled'}>← Назад</button><span>стр. ${EDP.page + 1} из ${pages}</span><button type="button" data-ep="1"${EDP.page < pages - 1 ? '' : ' disabled'}>Вперёд →</button></span>` : '';
  pg.querySelectorAll('[data-ep]').forEach((b) => b.addEventListener('click', () => { EDP.page += +b.dataset.ep; edView(); document.getElementById('adm-edits').scrollIntoView({ block: 'start' }); }));
}
function pplView() {
  const rows = [...box.querySelectorAll('.adm-ppl tbody tr')], q = norm(PPL.q.replace(/^\s*@/, '')).trim();   /* «@тег» — ищется и с собачкой */
  const hit = rows.filter((tr) => (!q || tr.dataset.s.includes(q)) && (!PPL.r || (PPL.r === '*' ? tr.dataset.r !== 'крестьянин' : tr.dataset.r === PPL.r)));
  const pages = Math.max(1, Math.ceil(hit.length / PPL.per)); if (PPL.page >= pages) PPL.page = pages - 1;
  const on = new Set(hit.slice(PPL.page * PPL.per, (PPL.page + 1) * PPL.per));
  rows.forEach((tr) => { tr.hidden = !on.has(tr); });
  const n = document.getElementById('ppl-n'); if (n) n.textContent = hit.length === rows.length ? `${rows.length} чел.` : `найдено ${hit.length} из ${rows.length}`;
  const pg = document.getElementById('ppl-pg');
  if (pg) {
    pg.innerHTML = pages > 1 ? `<span class="pages"><button type="button" data-pp="-1"${PPL.page ? '' : ' disabled'}>← Назад</button><span>стр. ${PPL.page + 1} из ${pages}</span><button type="button" data-pp="1"${PPL.page < pages - 1 ? '' : ' disabled'}>Вперёд →</button></span>` : '';
    pg.querySelectorAll('[data-pp]').forEach((b) => b.addEventListener('click', () => { PPL.page += +b.dataset.pp; pplView(); document.getElementById('adm-people').scrollIntoView({ block: 'start' }); }));
  }
}
/* раскрытые разделы «Управления» помнятся между перерисовками (после правки сословия, владений, начисления) */
const OPEN = new Set();
let openSec = () => {};
function lazySec(id, key, title, extra) {
  return `<details class="acct-card mem-acc adm-sec adm-lazy" id="${id}" data-lazy="${key}"${OPEN.has(key) ? ' open' : ''}><summary><h2>${title}</h2>${extra ? `<span class="mem-none">${esc(extra)}</span>` : ''}</summary><div class="adm-lz"></div></details>`;
}
function draw(d) {
  const P = d.people, peasants = P.filter((p) => p.rank === 'крестьянин').length;
  const week = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const fresh = P.filter((p) => p.first >= week).length;
  box.innerHTML = `
  <div class="adm-tiles">
    <a href="#adm-people"><b>${P.length}</b><span>людей с подтверждённой почтой</span></a>
    <a href="#adm-people"><b>${fresh}</b><span>новых за неделю</span></a>
    <a href="#adm-edits"><b>${d.edits['новая'] || 0}</b><span>новых правок</span></a>
    <a href="#adm-edits"><b>${(d.edits['внести'] || 0) + (d.edits['сомнительно'] || 0)}</b><span>правок ждут решения</span></a>
    <a href="#adm-edits"><b>${d.edits['внесено'] || 0}</b><span>правок внесено</span></a>
    <a href="https://janka.goatcounter.com" target="_blank" rel="noopener"><b>↗</b><span>посещения (GoatCounter)</span></a>
  </div>

  ${claimsHtml(d.claims || [])}

  <section class="acct-card mem-acc adm-sec" id="adm-verify">
    <h2>Подтвердить почту вручную</h2>
    <p class="mem-none">Если человеку не приходит письмо с подтверждением почты (часто mail.ru), введите его почту: аккаунт станет подтверждённым, и он сможет войти, писать письма и отправлять правки. Аккаунт должен быть уже создан — человек хотя бы раз ввёл почту и пароль на сайте.</p>
    <div id="vf-asks"></div>
    <form class="adm-find" id="vf-form"><input type="email" id="vf-email" placeholder="почта, напр. name@mail.ru" required autocomplete="off"><button type="submit" class="btn-line">Подтвердить</button><span class="mem-none" id="vf-msg" role="status"></span></form>
  </section>

  ${lazySec('adm-people', 'people', 'Люди и сословия', `${P.length} чел.`)}

  ${lazySec('adm-pay', 'pay', 'Начислить монеты', '')}

  ${lazySec('adm-edits', 'edits', 'Правки', ST.map((s) => `${s}: ${d.edits[s] || 0}`).join(' · '))}`;

  clView();
  /* просьбы «Не приходит письмо?» (06.12.2026): подтвердить — verifyEmail, скрыть — verifyAskHide. Осторожно: подтверждайте,
     только если человек вам знаком или написал с этой почты — иначе можно подтвердить чужой адрес. */
  const vaDraw = (list) => { const el = box.querySelector('#vf-asks'); if (!el) return;
    el.innerHTML = list && list.length ? `<p class="mem-none"><b>Просят подтвердить (${list.length}):</b> подтверждайте, только если человек вам знаком или написал с этой почты.</p>
      <table class="adm-tbl va-tbl"><tbody>${list.map((x) => `<tr data-email="${esc(x.email)}"><td>${esc(x.date)}</td><td><b>${esc(x.email)}</b>${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</td>
      <td><button type="button" class="btn-line" data-va="ok">Подтвердить</button> <button type="button" class="linkbtn" data-va="hide">Скрыть</button> <span class="mem-none va-m"></span></td></tr>`).join('')}</tbody></table>` : '';
    el.querySelectorAll('[data-va]').forEach((b) => b.addEventListener('click', async () => {
      const tr = b.closest('tr'), em = tr.dataset.email, m = tr.querySelector('.va-m'); tr.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      try {
        if (b.dataset.va === 'hide') { const r = await api('verifyAskHide', { email: em }); vaDraw(r.list); return; }
        const r = await api('verifyEmail', { email: em });
        if (r.ok) { const l = await api('verifyAsks', {}); vaDraw(l.list); }
        else { m.textContent = r.err === 'nouser' ? 'аккаунта с такой почтой нет' : (r.err || 'ошибка'); tr.querySelectorAll('button').forEach((x) => { x.disabled = false; }); }
      } catch (er) { m.textContent = 'нет связи'; tr.querySelectorAll('button').forEach((x) => { x.disabled = false; }); }
    })); };
  api('verifyAsks', {}).then((r) => vaDraw(r && r.list)).catch(() => {});
  const vf = box.querySelector('#vf-form');
  if (vf) vf.addEventListener('submit', async (e) => {
    e.preventDefault(); const m = box.querySelector('#vf-msg'), btn = vf.querySelector('button'); btn.disabled = true; m.textContent = 'проверяю…';
    try { const r = await api('verifyEmail', { email: box.querySelector('#vf-email').value.trim() });
      m.textContent = r.ok ? (r.already ? `почта уже была подтверждена (вход: ${r.via})` : `готово: почта подтверждена (вход: ${r.via}). Пусть человек выйдет и войдёт снова.`) + (r.disabled ? ' Внимание: аккаунт отключён в Firebase.' : '')
        : r.err === 'nouser' ? 'аккаунта с такой почтой нет — человек должен сначала зарегистрироваться на сайте' : r.err === 'action' ? 'скрипт ещё старый — обновите его в Apps Script' : 'ошибка: ' + r.err + (r.msg ? ' — ' + r.msg : ''); }
    catch (er) { m.textContent = 'не удалось связаться со скриптом'; }
    btn.disabled = false;
  });
  box.querySelectorAll('[data-claim]').forEach((b) => b.addEventListener('click', async () => {
    const tr = b.closest('tr'), note = tr.querySelector('.cl-note').value.trim();
    if (b.dataset.claim === 'reject' && !note && !confirm('Отклонить без пояснения?')) return;
    tr.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    try { const r = await api('claimReview', { row: tr.dataset.row, verdict: b.dataset.claim, note });
      if (r.ok) { CLAIMS = r.claims || []; await osmFill(r.people); draw(r); syncDedichy(r.people); }
      else { tr.querySelectorAll('button').forEach((x) => { x.disabled = false; }); alertRow(b, r.err === 'taken' ? 'у места уже есть дедич' : r.err, r.msg); } }
    catch (e) { tr.querySelectorAll('button').forEach((x) => { x.disabled = false; }); }
  }));

  /* тяжёлые разделы (6 000 человек, правки, список «Кому») строятся, только когда их раскрыли (решение автора 03.12.2026) */
  const B = {
    people: (el) => {
      el.innerHTML = `
    <p class="mem-none">Шляхтичу отдают деревни (дедич) и храмы (калятар), державце — волости, старосте — уезды. На своих землях они правят записи без проверки, разбирают чужие правки и воспоминания и получают грош с чужих правок: дедич за каждые 10, калятар и державца за 25, староста за 50, великий князь за 100. Здесь — вошедшие с подтверждённой почтой после 28.11.2026.</p>
    <div class="adm-find"><input type="search" id="ppl-q" placeholder="Имя, @тег, почта или владение" autocomplete="off" value="${esc(PPL.q)}">
      <select id="ppl-r"><option value="">все сословия</option>${['великий князь', 'староста', 'державца', 'шляхтич', 'крестьянин'].map((r) => `<option${PPL.r === r ? ' selected' : ''}>${r}</option>`).join('')}<option value="*"${PPL.r === '*' ? ' selected' : ''}>все, кроме крестьян</option></select>
      <span class="mem-none" id="ppl-n"></span></div>
    <div class="tablebox"><table class="adm-t adm-ppl"><thead><tr><th>Человек</th><th>Сословие</th><th>Впервые</th><th>Последний раз</th><th title="Полученные достижения (показанные человеку на странице аккаунта)">Достижения</th><th>Владения</th><th class="num" title="внесено · ждут · отклонено">Правки</th><th class="num">Разобрал</th><th class="num">Баланс</th><th></th></tr></thead>
    <tbody>${P.map((p) => `<tr data-uid="${esc(p.uid)}" data-r="${esc(p.rank)}" data-s="${esc(norm([p.name, p.tag || '', p.email, (p.lands || []).map(landName).join(' ')].join(' ')))}"><td><b>${esc(p.name || '—')}</b>${p.tag ? ` <small class="p-tag" title="${p.tagChanged ? 'тег выбран самим человеком' : 'тег сделан сайтом из имени'}">${esc(tagAt(p))}</small>` : ''}<br><small>${esc(p.email)}</small><br><small class="p-uid" tabindex="0" title="UID — нажмите, чтобы скопировать">${esc(p.uid)}</small></td>
      <td>${p.rank === 'великий князь' ? `<span class="wal-rank">${esc(rankName(p.rank, p.sex))}</span>` : `<select data-rank>${[['', 'крестьянин'], ['шляхтич', 'шляхтич'], ['державца', 'державца'], ['староста', 'староста']].map(([v, n]) => `<option value="${v}"${p.rank === n ? ' selected' : ''}>${esc(rankName(n, p.sex))}</option>`).join('')}</select>`}</td>
      <td class="nowrap">${esc(fmtD(p.first))}</td><td class="nowrap">${esc(fmtD(p.last))}</td><td class="adm-ach" data-ach>${achCell(p.uid)}</td>
      <td class="adm-lands">${p.rank === 'крестьянин' ? '<small>—</small>' : `${(p.lands || []).map((t) => `<span class="adm-land" data-t="${esc(t)}">${landLink(t)}<button type="button" title="убрать" data-rm>×</button></span>`).join('')}${p.rank === 'староста' ? '<input list="adm-uezdy" placeholder="+ уезд" data-add>' : p.rank === 'державца' ? '<input list="adm-volosti" placeholder="+ волость" data-add>' : ''}<input list="adm-places" placeholder="+ деревня или храм (и не на карте)" data-add>`}</td>
      <td class="num">${p.accepted} · ${p.pending} · ${p.rejected}</td><td class="num">${p.reviewed || 0}</td><td class="num nowrap">${esc(money(p.balance))}</td>
      <td><button type="button" class="linkbtn" data-pay>+ монеты</button></td></tr>`).join('')}</tbody></table></div>
    <datalist id="adm-uezdy">${Object.entries(NAMES).filter(([k]) => k[0] === 'u').sort((a, b) => a[1].localeCompare(b[1], 'ru')).map(([k, n]) => `<option value="${esc(n)} · ${esc(k)}">`).join('')}</datalist>
    <datalist id="adm-volosti">${Object.entries(NAMES).filter(([k]) => k[0] === 'w').sort((a, b) => a[1].localeCompare(b[1], 'ru')).map(([k, n]) => `<option value="${esc(n)} · ${esc(k)}">`).join('')}</datalist>
    <datalist id="adm-places">${Object.entries(NAMES).filter(([k]) => k[0] !== 'u' && k[0] !== 'w').sort((a, b) => a[1].localeCompare(b[1], 'ru')).map(([k, n]) => `<option value="${esc(n)} · ${esc(k)}">`).join('')}</datalist>
    <div class="pager" id="ppl-pg"></div>
    <p class="mem-none">${P.length} чел. · старост: ${P.filter((p) => p.rank === 'староста').length} · державцев: ${P.filter((p) => p.rank === 'державца').length} · шляхтичей: ${P.filter((p) => p.rank === 'шляхтич').length} · крестьян: ${peasants}</p>
  `;
  if (!ACH) achLoad().then(() => el.querySelectorAll('tr[data-uid] [data-ach]').forEach((td) => { td.innerHTML = achCell(td.closest('tr').dataset.uid); }));
  el.querySelectorAll('[data-rank]').forEach((sel) => sel.addEventListener('change', async () => {
    sel.disabled = true;
    try { const r = await api('setRank', { uid: sel.closest('tr').dataset.uid, rank: sel.value }); if (r.ok) { CLAIMS = r.claims || []; await osmFill(r.people); draw(r); syncDedichy(r.people); } else { alertRow(sel, r.err, r.msg); sel.disabled = false; } }
    catch (e) { sel.disabled = false; }
  }));
  const saveLands = async (tr, lands, el) => {
    el.disabled = true;
    try { const r = await api('setLands', { uid: tr.dataset.uid, lands }); if (r.ok) { CLAIMS = r.claims || []; await osmFill(r.people); draw(r); syncDedichy(r.people); } else { el.disabled = false; alertRow(el, r.err === 'taken' ? `уже занято: ${r.who}` : r.err, r.msg); } }
    catch (e) { el.disabled = false; }
  };
  const cur = (tr) => [...tr.querySelectorAll('.adm-land')].map((x) => x.dataset.t);
  el.querySelectorAll('[data-add]').forEach((inp) => inp.addEventListener('input', () => { if (inp.getAttribute('list') === 'adm-places') osmOptions(inp); }));
  el.querySelectorAll('[data-add]').forEach((inp) => inp.addEventListener('change', () => {
    const m = /·\s*([pvuw]:[a-z0-9-]+|o:\d+)\s*$/.exec(inp.value); if (!m) return;
    const tr = inp.closest('tr'), l = cur(tr); if (!l.includes(m[1])) l.push(m[1]);
    saveLands(tr, l, inp);
  }));
  el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
    const tr = b.closest('tr'); saveLands(tr, cur(tr).filter((t) => t !== b.closest('.adm-land').dataset.t), b);
  }));
  const pq = document.getElementById('ppl-q'), pr = document.getElementById('ppl-r');
  if (pq) pq.addEventListener('input', () => { PPL.q = pq.value; PPL.page = 0; pplView(); });
  if (pr) pr.addEventListener('change', () => { PPL.r = pr.value; PPL.page = 0; pplView(); });
  pplView();
  el.querySelectorAll('[data-pay]').forEach((b) => b.addEventListener('click', () => {
    openSec('pay'); const f = box.querySelector('.adm-form'); f.uid.value = b.closest('tr').dataset.uid;
    document.getElementById('adm-pay').scrollIntoView({ behavior: 'smooth', block: 'start' }); f.n.focus();
  }));
    },
    pay: (el) => {
      el.innerHTML = `
    <p class="mem-none">За деньги, присланные материалы или работу. Можно и списать — со знаком минус. 1 злотый = 30 грошей, 1 талер = 240 грошей. Запись попадёт в лист «Операции».</p>
    <form class="adm-form">
      <label>Кому<select name="uid">${P.map((p) => `<option value="${esc(p.uid)}">${esc(p.name || p.email)}${p.tag ? ' @' + esc(p.tag) : ''} — ${esc(p.email)}</option>`).join('')}</select></label>
      <label>Сколько<span class="adm-sum"><input name="n" type="number" step="1" value="1" required><select name="unit"><option value="1">грошей</option><option value="30" selected>злотых</option><option value="240">талеров</option></select></span></label>
      <label class="adm-why">За что<input name="why" required maxlength="300" placeholder="Например: сканы метрик Озера 1790-х"></label>
      <label class="adm-why">Место дела <small>(необязательно; от суммы держателям — дедичу 2 %, калятару 0,5 %, державце 1 %, старосте 0,5 %)</small><input name="place" list="adm-places" maxlength="160" placeholder="Начните вводить деревню или храм"></label>
      <button type="submit" class="btn-line">Начислить</button><span class="adm-res" role="status"></span>
    </form>
  `;
  const f = el.querySelector('.adm-form');
  f.place.addEventListener('input', () => osmOptions(f.place));   /* те же подсказки, что у владений: «Название · v:…» */
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const coins = Math.round(+f.n.value * +f.unit.value), res = f.querySelector('.adm-res'), bt = f.querySelector('button');
    if (!coins) { res.textContent = 'Укажите число.'; return; }
    bt.disabled = true; res.textContent = '';
    try {
      const pl = f.place.value.trim(), place = (/·\s*([pvo]:[\w-]+)\s*$/.exec(pl) || [])[1] || pl;
      if (place && !/^([pv]:[a-z0-9-]+|o:\d+)$/.test(place)) { res.textContent = 'Место не найдено — выберите из списка.'; bt.disabled = false; return; }
      const r = await api('credit', { uid: f.uid.value, coins, why: f.why.value.trim(), place });
      if (!r.ok) { res.textContent = 'Не получилось (' + r.err + ').'; bt.disabled = false; return; }
      const who = f.uid.selectedOptions[0].textContent; draw(r);
      box.querySelector('.adm-res').textContent = `✓ ${coins > 0 ? 'Начислено' : 'Списано'}: ${money(Math.abs(coins))} — ${who}`;
    } catch (e) { res.textContent = 'Не получилось. Попробуйте ещё раз.'; bt.disabled = false; }
  });
    },
    edits: (el) => {
      el.innerHTML = `
    <p>${ST.map((s) => `${s}: <b>${d.edits[s] || 0}</b>`).join(' · ')} · <a href="${esc(d.editsUrl)}" target="_blank" rel="noopener">таблица правок ↗</a></p>
    <div class="tablebox"><table class="adm-t"><thead><tr><th>Дата</th><th>Статус</th><th>Запись</th><th>Поле: было → стало</th><th>Обоснование</th><th>Кто</th></tr></thead>
    <tbody class="ed-body">${d.recent.map((e) => `<tr><td class="nowrap">${esc(fmtD(e.date))}</td><td>${esc(e.status)}</td>
      <td class="nowrap"><a href="${esc(recUrl(e))}" target="_blank" rel="noopener">${esc(e.recId)}</a> · <a href="${esc(recUrl(e))}" target="_blank" rel="noopener">${esc(e.sheet || 'запись')}</a></td>
      <td>${(e.fields || (e.col ? [e] : [])).map((f) => (f.col === '✓ проверено' ? '<b>✓ проверено, правок нет</b>' : `<b>${esc(f.col)}</b>: <s>${esc(f.old || '—')}</s> → ${esc(f.now || '—')}`)).join('<br>') || '—'}</td><td>${esc(e.why)}${e.note ? `<br><small>${esc(e.note)}</small>` : ''}</td><td>${esc(e.who || '—')}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Правок пока нет.</td></tr>'}</tbody></table></div>
    <div class="pager" id="ed-pg"></div>
  `;
      edView();
    },
  };
  const built = {};
  openSec = (k) => { const dt = box.querySelector(`details[data-lazy="${k}"]`); if (!dt) return; dt.open = true; OPEN.add(k); if (!built[k]) { built[k] = 1; B[k](dt.querySelector('.adm-lz')); } };
  box.querySelectorAll('details[data-lazy]').forEach((dt) => {
    const k = dt.dataset.lazy;
    if (dt.open) openSec(k);
    dt.addEventListener('toggle', () => { if (dt.open) openSec(k); else OPEN.delete(k); });
  });
  box.querySelectorAll('.adm-tiles a[href^="#adm-"]').forEach((x) => x.addEventListener('click', () => { const k = { '#adm-people': 'people', '#adm-edits': 'edits' }[x.getAttribute('href')]; if (k) openSec(k); }));
}
function alertRow(el, err, msg) { const td = el.closest('td'); const s = document.createElement('small'); s.textContent = ' ошибка: ' + err + (msg ? ' — ' + msg : ''); td.appendChild(s); }

/* заявки на владение: новые — с кнопками, решённые — последние 20; по 5 на лист */
function claimsHtml(C) {
  if (!C.length) return '';
  const nw = C.filter((c) => c.status === 'новая').length;
  return `<section class="acct-card mem-acc adm-sec" id="adm-claims">
    <h2>Заявки на владение${nw ? ` · новых ${nw}` : ''}</h2>
    <p class="mem-none">Человек просит деревню без дедича или калятарство храма и объясняет, почему. «Принять» — место добавляется в его владения; крестьянин становится шляхтичем. Ответ (необязательно) человек увидит в «Имуществе».</p>
    <div class="tablebox"><table class="adm-t"><thead><tr><th>Дата</th><th>Кто</th><th>Что</th><th>Обоснование</th><th>Решение</th></tr></thead><tbody class="cl-body">
    ${C.map((c) => `<tr data-row="${c.row}"><td class="nowrap">${esc(c.date)}</td><td><b>${esc(c.name || '—')}</b><br><small>${esc(c.email)}</small></td><td>${landLink(c.target)}</td>
      <td style="max-width:420px;white-space:pre-wrap">${esc(c.why)}</td>
      <td>${c.status === 'новая' ? `<div class="cl-act"><input type="text" class="cl-note" placeholder="ответ (необязательно)" maxlength="500"><span><button type="button" class="linkbtn cl-yes" data-claim="accept">✓ Принять</button><button type="button" class="linkbtn cl-no" data-claim="reject">✕ Отклонить</button></span></div>`
        : `${esc(c.status)}${c.note ? `<br><small>${esc(c.note)}</small>` : ''}`}</td></tr>`).join('')}
    </tbody></table></div><div class="pager" id="cl-pg"></div></section>`;
}

/* UID человека в «Людях и сословиях» — щелчок копирует (решение автора 03.12.2026: UID нужен чатам загрузки) */
document.addEventListener('click', (e) => { const el = e.target.closest('.p-uid'); if (!el) return;
  const t = el.textContent.trim(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { const o = el.textContent; el.textContent = 'скопировано ✓'; setTimeout(() => { el.textContent = o; }, 1200); }).catch(() => {}); });
