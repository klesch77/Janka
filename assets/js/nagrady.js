/* Ачивки (решение автора 29.11.2026): список и условия — data/nagrady.json (даёт автор), начисляются сами.
   Считается в браузере: правки, разбор, начисления, покупки, сословие, владения — из ответа сервера «me»
   (событие janka-me из koshyk.js); воспоминания и письма — Firestore (на странице аккаунта, кэш 10 мин).
   Новая полученная ачивка — окно «Получено достижение» по центру (один раз на устройстве; помним в localStorage).
   Блок «Ачивки» — на странице аккаунта под «Имуществом» (#acct-nagrady). */
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const S = {
  title: L3('Достижения', 'Дасягненні', 'Achievements'),
  got: L3('Получено достижение', 'Атрымана дасягненне', 'Achievement unlocked'),
  of: L3('из', 'з', 'of'), done: L3('получено', 'атрымана', 'unlocked'),
  none: L3('Пока ни одной — первая придёт с первой правкой.', 'Пакуль ніводнай — першая прыйдзе з першай праўкай.', 'None yet — the first comes with your first correction.'),
  ok: L3('Хорошо', 'Добра', 'OK'),
};
const ICON = {
  quill: '<path d="M20 4c-6 1-10 5-12 11l-2 5 1 .5 2-4c3 0 6-2 8-5-1 0-2 0-3-.5 2-.5 4-2 6-7z"/>',
  scales: '<path d="M12 4v15M7 20h10M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z"/>',
  book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',
  envelope: '<path d="M3 6h18v12H3zM3 6l9 7 9-7"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
  key: '<path d="M14 10a4 4 0 1 1-1.5-3.1M12.5 13.5 5 21l-2-2M7 17l2 2"/>',
  tower: '<path d="M6 21V9l-1-1V4h3v2h2V4h4v2h2V4h3v4l-1 1v12zM10 21v-4h4v4"/>',
  star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h5M9.5 14h5"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7M12 17v.2"/>',
  seal: '<circle cx="12" cy="10" r="6"/><path d="M8 15l-2 6 6-3 6 3-2-6"/>',
};
const badge = (a) => (/^img\//.test(a.icon || '') ? `<img src="${esc(a.icon)}" alt="" loading="lazy">`
  : `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${ICON[a.icon] || ICON.star}</svg>`);

let ctx, LIST = null, extra = null;
/* список не загрузился (сайт как раз обновлялся, сеть мигнула) — ещё две попытки и без запоминания пустого: иначе блок «Достижения» пропадал до перезагрузки (06.12.2026) */
async function list() {
  for (let i = 0; !LIST && i < 3; i++) { try { LIST = (await loadJSON('data/nagrady.json')).list || null; } catch (e) { await new Promise((r) => setTimeout(r, 1500 * (i + 1))); } }
  return LIST || [];
}

/* сколько у человека по каждому типу условия */
function counts(m, u, ex) {
  const hist = m.hist || [];
  return {
    edits: (m.edits && m.edits.accepted) || 0, reviewed: m.reviewed || 0,
    rowsSolo: m.rowsSolo == null ? null : m.rowsSolo, rowsSoloHand: m.rowsSoloHand == null ? null : m.rowsSoloHand,   /* «Число зверя» — только ручные строки (06.12.2026) */ rowsOneDoc: m.rowsOneDoc || 0,   /* счётчик 0/10000 виден сразу, даже пока сервер не отдаёт поле */   /* «Темник» — больше всего записей в одном документе (07.12.2026) */ docsSolo: m.docsSolo == null ? null : m.docsSolo, docsJoint: m.docsJoint == null ? null : m.docsJoint,   /* документы, присланные вдвоём и больше («Обоих народов», 04.12.2026) */   /* свои новые записи, присланные без соавторов («Число зверя», 03.12.2026) */
    /* заработано за всё время: правки и разбор (earned) + начисления составителя; покупки не вычитаются */
    coins: (m.earned || 0) + hist.filter((h) => h.coins > 0 && !/^buy:/.test(h.why)).reduce((s, h) => s + h.coins, 0),
    gifts: hist.filter((h) => h.coins > 0 && !/^buy:/.test(h.why)).length,
    buys: hist.filter((h) => /^buy:/.test(h.why)).length,
    buysMonth: hist.filter((h) => h.why === 'buy:month').length,
    spent: hist.filter((h) => /^buy:/.test(h.why)).reduce((s, h) => s + Math.abs(h.coins), 0),   /* потрачено грошей (1 талер = 240), решение автора 01.12.2026 */ rejected: (m.edits && m.edits.rejected) || 0,
    lands: (m.lands || []).length, villages: (m.lands || []).filter((x) => /^v:/.test(x)).length, rank: m.rank || 'крестьянин',
    created: u && u.metadata && u.metadata.creationTime ? new Date(u.metadata.creationTime).toISOString().slice(0, 10) : '',
    flags: (() => { try { return JSON.parse(localStorage.getItem('janka-flags') || '[]'); } catch (e) { return []; } })(),   /* шуточные: кнопка «Ничего не понятно» в «Статуте» (01.12.2026) */
    memories: ex ? ex.memories : null, letters: ex ? ex.letters : null, correspondents: ex ? ex.people : null,
  };
}
/* [получено?, сколько есть, сколько нужно] */
function test(a, c) {
  const k = a.cond || {}, t = k.type;
  if (t === 'rank') return [(k.any || []).includes(c.rank), 0, 0];
  if (t === 'flag') { const h = (c.flags || []).includes(k.key); return [h, h ? 1 : 0, 1]; }   /* 0/1 в списке (решение автора 01.12.2026) */
  if (t === 'created') return [!!c.created && c.created <= k.before, 0, 0];
  const have = c[t]; if (have == null) return [null, 0, k.n || 1];
  return [have >= (k.n || 1), Math.min(have, k.n || 1), k.n || 1];
}

/* воспоминания и письма — Firestore; только где есть блок (аккаунт) */
async function firestoreCounts(u) {
  const key = 'janka-ach-ex-' + u.uid;
  try { const c = JSON.parse(sessionStorage.getItem(key) || 'null'); if (c && Date.now() - c.t < 600000) return c.x; } catch (e) {}
  const F = await import(window.JANKA_FS || (ctx.base + 'firebase-firestore.js')), db = F.getFirestore(ctx.app);
  const [st, lt] = await Promise.all([
    F.getDocs(F.query(F.collection(db, 'stories'), F.where('authorUid', '==', u.uid))),
    F.getDocs(F.query(F.collection(db, 'letters'), F.where('fromUid', '==', u.uid))),
  ]);
  const x = { memories: st.docs.filter((d) => d.data().status === 'published').length, letters: lt.docs.length,
    /* разные адресаты (решение автора 30.11: в ачивках писем считаются только письма новым людям) */
    people: new Set(lt.docs.map((d) => d.data().toUid).filter((t) => t && t !== u.uid)).size };
  try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), x })); } catch (e) {}
  return x;
}

/* окно — по одному: следующее после того, как закрылось предыдущее; в скрытой вкладке не показываем и не считаем показанным,
   ждём, пока вкладку откроют (решение автора 04.12.2026: раньше окна «тайно» всплывали в фоновых вкладках) */
const visible = () => new Promise((ok) => { if (!document.hidden) return ok();
  const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); ok(); } }; document.addEventListener('visibilitychange', f); });
function popup(a) {
  return new Promise((done) => {
    const d = document.createElement('div'); d.className = 'ach-pop'; d.setAttribute('role', 'status');
    d.innerHTML = `<div class="ach-pop-in"><span class="ach-b got${/^img\//.test(a.icon || '') ? ' pic' : ''}">${badge(a)}</span><div><p class="ach-pop-h">${esc(S.got)}</p><p class="ach-pop-n">${esc(pick(a.name))}</p><p class="ach-pop-d">${esc(pick(a.desc))}</p></div>
    <button type="button" class="ach-pop-x" aria-label="${esc(S.ok)}">×</button></div>`;
    document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    let t = 0; const close = () => { clearTimeout(t); d.classList.remove('on'); setTimeout(() => { d.remove(); done(); }, 300); };
    d.querySelector('.ach-pop-x').addEventListener('click', close);
    t = setTimeout(close, 7000);
  });
}
let popQ = Promise.resolve();

/* флажки (шуточные достижения) — и в браузере, и на сервере (03.12.2026): при смене адреса сайта или устройства не пропадают.
   Раз за вкладку: серверные дописываются в браузер, браузерные — на сервер */
let flagsSynced = false;
async function syncFlags(u) {
  if (flagsSynced || !window.JANKA_FS) return; flagsSynced = true;
  try {
    const F = await import(window.JANKA_FS), db = F.getFirestore(ctx.app), ref = F.doc(db, 'flagi', u.uid);
    let loc = []; try { loc = JSON.parse(localStorage.getItem('janka-flags') || '[]'); } catch (e) {}
    const s = await F.getDoc(ref), srv = (s.exists() && s.data().list) || [];
    const all = [...new Set([...srv, ...loc])].slice(-200);   /* было 50 с начала, а addFlags — 50 с конца: при росте числа ачивок флажки могли теряться (06.12.2026) */
    if (all.length !== loc.length) try { localStorage.setItem('janka-flags', JSON.stringify(all)); } catch (e) {}
    if (all.length !== srv.length) await F.setDoc(ref, { list: all });
  } catch (e) { flagsSynced = false; }
}
/* дописать флажки (браузер + сервер) — в т. ч. «a:<id>» — показанные ачивки (03.12.2026) */
async function addFlags(u, add) {
  let loc = []; try { loc = JSON.parse(localStorage.getItem('janka-flags') || '[]'); } catch (e) {}
  const all = [...new Set([...loc, ...add])].slice(-200);
  if (all.length === loc.length) return;
  try { localStorage.setItem('janka-flags', JSON.stringify(all)); } catch (e) {}
  if (!window.JANKA_FS) return;
  try { const F = await import(window.JANKA_FS), db = F.getFirestore(ctx.app); await F.setDoc(F.doc(db, 'flagi', u.uid), { list: all }); } catch (e) {}
}
async function run(m) {
  const u = ctx && ctx.auth.currentUser; if (!u || !m) return;
  await syncFlags(u);
  const L = await list(); if (!L.length) return;
  const box = document.getElementById('acct-nagrady');
  if (box && !extra) { try { extra = await firestoreCounts(u); } catch (e) { extra = null; } }
  const c = counts(m, u, extra), res = L.map((a) => [a, ...test(a, c)]);
  /* новые — окно при первом заходе после получения (решение автора 03.12.2026): показанные помнит сервер (флажки «a:<id>»),
     поэтому окно не теряется при смене устройства или адреса сайта. Самый первый раз (ничего не помечено нигде) — только запоминаем,
     чтобы давно полученные не высыпались разом */
  const key = 'janka-ach-' + u.uid; let local = null;
  try { local = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  const srvSeen = (c.flags || []).filter((x) => /^a:/.test(x)).map((x) => x.slice(2));
  const got = res.filter((r) => r[1] === true).map((r) => r[0].id);
  const first = !srvSeen.length && !local;
  const seen = [...new Set([...srvSeen, ...(local || [])])];
  if (box) render(box, res, got.length);
  const fresh = first ? [] : res.filter((r) => r[1] === true && !seen.includes(r[0].id)).map((r) => r[0]);
  /* давно полученные (и самый первый раз — все) помечаем сразу, новые — только когда окно действительно показано */
  const quiet = got.filter((id) => !fresh.some((a) => a.id === id));
  const remember = async (ids) => {
    let cur = []; try { cur = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) {}
    try { localStorage.setItem(key, JSON.stringify([...new Set([...seen, ...cur, ...ids])])); } catch (e) {}
    const mark = ids.filter((id) => !srvSeen.includes(id)).map((id) => 'a:' + id);
    if (mark.length) await addFlags(u, mark);
  };
  await remember(quiet);
  fresh.forEach((a) => { popQ = popQ.then(async () => {
    await visible();
    let cur = []; try { cur = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) {}
    if (cur.includes(a.id)) return;   /* уже показали в другой вкладке */
    await remember([a.id]);
    await new Promise((r) => setTimeout(r, 600));
    await popup(a);
  }).catch(() => {}); });
}
function render(box, res, n) {
  const L = res.map((r) => r[0]);
  box.innerHTML = `<section class="acct-card mem-acc ach" id="nagrady"><h2>${esc(S.title)} <span class="ach-n">${n} ${esc(S.of)} ${L.length}</span></h2>
    <div class="ach-grid">${res.map(([a, ok, have, need]) => {
      /* полученная — название и описание; неполученная — серая, видно только, что нужно сделать (решение автора) */
      const prog = !ok && need >= 1 && ok !== null, card = /^img\//.test(a.icon || '') ? ' pic' : '';
      const tip = ok ? (pick(a.desc).includes(pick(a.name)) ? pick(a.desc) : `${pick(a.name)} — ${pick(a.desc)}`)   /* название уже в описании — не повторять (Ян из Снова, 02.12.2026) */   /* справку about пока не показываем (решение автора 29.11) */ : `${pick(a.need || a.desc)}${prog ? ` (${have} ${S.of} ${need})` : ''}`;
      return `<span class="ach-i tip${ok ? ' got' : ''}" tabindex="0" data-tip="${esc(tip)}"><span class="ach-b${ok ? ' got' : ''}${card}">${badge(a)}</span><span class="ach-t">${esc(ok ? pick(a.name) : pick(a.need || a.name))}</span>${prog ? `<span class="ach-p"><i style="width:${Math.round(have / need * 100)}%"></i></span><span class="ach-c">${have}/${need}</span>` : ''}</span>`;
    }).join('')}</div>
</section>`;
}

(async function () {
  ctx = await window.JankaReady; if (!ctx) return;
  let q = Promise.resolve(); const go = (m) => { q = q.then(() => run(m)).catch(() => {}); };   /* по очереди — без двойных окон */
  let lastM = null;
  document.addEventListener('janka-me', (e) => { lastM = e.detail; go(e.detail); });
  /* шуточная ачивка: страница поставила флажок — проверяем сразу, с последним ответом «me» */
  document.addEventListener('janka-flag', () => { const u = ctx.auth.currentUser; let m = lastM; flagsSynced = false;
    if (!m && u) { try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); m = c && c.m; } catch (e) {} }
    if (m) go(m); });
  /* страница уже получила «me» раньше нас — берём из кэша */
  ctx.A.onAuthStateChanged(ctx.auth, (u) => { if (!u) return; try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); if (c && c.m) go(c.m); } catch (e) {} });
})();
