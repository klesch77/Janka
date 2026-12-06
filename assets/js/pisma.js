/* Почта: письма между участниками сайта (Firestore, коллекция letters; правила — firestore.rules).
   Адреса почты друг другу не раскрываются: получателю приходит уведомление от сервера (Apps Script, action notify).
   Письмо: {fromUid, fromName, toUid, toName, subject, thread, text, target, createdAt, read, files?}.
   Ветка = thread (id первого письма); у старых писем без темы и ветки — вся переписка с этим человеком.
   window.JankaWrite(uid, name) — окно «Написать» (карточка дедича); страница pochta.html (#mail) — ветки и письма;
   в шапке у «Почты» — число непрочитанных. */
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const S = {
  flag: L3('Важное', 'Важнае', 'Important'), flagOn: L3('Пометить как важное', 'Пазначыць як важнае', 'Mark as important'), flagOff: L3('Снять пометку «важное»', 'Зняць пазнаку «важнае»', 'Unmark important'),
  tagCopy: L3('Скопировать тег', 'Скапіяваць тэг', 'Copy tag'), tagCopied: L3('скопировано ✓', 'скапіявана ✓', 'copied ✓'),
  att: L3('Прикрепить файл', 'Прымацаваць файл', 'Attach a file'),
  attHint: L3('Excel, Word или картинка (скриншот, фото) — до 5 файлов, до 5 МБ каждый; картинки сжимаются сами.', 'Excel, Word або карцінка (скрыншот, фота) — да 5 файлаў, да 5 МБ кожны; карцінкі сціскаюцца самі.', 'Excel, Word or an image (screenshot, photo) — up to 5 files, 5 MB each; images are compressed automatically.'),
  attUp: L3('загружается…', 'загружаецца…', 'uploading…'), attRm: L3('убрать', 'прыбраць', 'remove'),
  attType: L3('Можно только Excel (.xlsx, .xls), Word (.docx, .doc) и картинки.', 'Можна толькі Excel (.xlsx, .xls), Word (.docx, .doc) і карцінкі.', 'Only Excel (.xlsx, .xls), Word (.docx, .doc) and images are allowed.'),
  attBig: L3('Файл больше 5 МБ.', 'Файл большы за 5 МБ.', 'The file is larger than 5 MB.'),
  attMax: L3('Не больше 5 файлов в письме.', 'Не больш за 5 файлаў у лісце.', 'No more than 5 files per letter.'),
  attLimit: L3('На сегодня лимит файлов исчерпан — попробуйте завтра.', 'На сёння ліміт файлаў вычарпаны — паспрабуйце заўтра.', 'Today’s file limit is reached — try tomorrow.'),
  attErr: L3('Файл не загрузился. Попробуйте ещё раз.', 'Файл не загрузіўся. Паспрабуйце яшчэ раз.', 'The file did not upload. Try again.'),
  attWait: L3('Подождите, файлы ещё загружаются.', 'Пачакайце, файлы яшчэ загружаюцца.', 'Wait, files are still uploading.'),
  write: L3('Написать', 'Напісаць', 'Write'),
  to: L3('Письмо', 'Ліст', 'Letter to'),
  newL: L3('Новое письмо', 'Новы ліст', 'New letter'),
  toF: L3('Кому', 'Каму', 'To'), subj: L3('Тема', 'Тэма', 'Subject'),
  toPh: L3('Имя или @тег участника', 'Імя або @тэг удзельніка', 'Member name or @tag'),
  subjPh: L3('Например: Шишковцы в ревизии 1795 года', 'Напрыклад: Шышкоўцы ў рэвізіі 1795 года', 'E.g. the Szyszkowiec family in the 1795 revision'),
  ph: L3('Текст письма. Ваш адрес почты получатель не увидит — ответ придёт сюда же, в «Почту».', 'Тэкст ліста. Ваш адрас пошты атрымальнік не ўбачыць — адказ прыйдзе сюды ж, у «Пошту».', 'Your message. The recipient will not see your email address — the reply will arrive here, in “Mail”.'),
  replyPh: L3('Ответ…', 'Адказ…', 'Reply…'),
  send: L3('Отправить', 'Адправіць', 'Send'), cancel: L3('Отмена', 'Адмена', 'Cancel'),
  sent: L3('Письмо отправлено. Переписка — в «Почте».', 'Ліст адпраўлены. Перапіска — у «Пошце».', 'Sent. The conversation is in “Mail”.'),
  open: L3('Открыть почту →', 'Адкрыць пошту →', 'Open mail →'),
  verify: L3('Чтобы писать, подтвердите почту — ссылка в письме после регистрации.', 'Каб пісаць, пацвердзіце пошту — спасылка ў лісце пасля рэгістрацыі.', 'To write, please confirm your email first.'),
  err: L3('Не получилось отправить. Попробуйте ещё раз.', 'Не атрымалася адправіць. Паспрабуйце яшчэ раз.', 'Could not send. Please try again.'),
  noTo: L3('Выберите получателя из списка или впишите его @тег.', 'Выберыце атрымальніка са спісу або ўпішыце яго @тэг.', 'Choose a recipient from the list or enter their @tag.'),
  self: L3('Это вы.', 'Гэта вы.', 'That is you.'),
  mail: L3('Почта', 'Пошта', 'Mail'), none: L3('Писем пока нет.', 'Лістоў пакуль няма.', 'No letters yet.'),
  noneHint: L3('Написать можно дедичу, калятару или старосте — кнопка «Написать» в его карточке на странице места или храма — или любому, с кем вы уже переписывались.', 'Напісаць можна дзедзічу, калятару або старасту — кнопка «Напісаць» у яго картцы на старонцы месца або храма — або любому, з кім вы ўжо перапісваліся.', 'You can write to a holder of a place — the “Write” button in their card on a place or church page — or to anyone you have corresponded with.'),
  all: L3('Все', 'Усе', 'All'), unread: L3('Непрочитанные', 'Непрачытаныя', 'Unread'),
  you: L3('вы', 'вы', 'you'), You: L3('Вы', 'Вы', 'You'), toYou: L3('вам', 'вам', 'you'), toW: L3('кому', 'каму', 'to'), with: L3('Переписка с', 'Перапіска з', 'Conversation with'),
  del: L3('удалить', 'выдаліць', 'delete'), delT: L3('Удалить ветку', 'Выдаліць галіну', 'Delete thread'),
  trash: L3('Корзина', 'Сметніца', 'Trash'),
  trashNote: L3('Удалённые письма хранятся здесь 30 дней — их можно восстановить. Потом они удаляются насовсем. У собеседника письма остаются.',
    'Выдаленыя лісты захоўваюцца тут 30 дзён — іх можна аднавіць. Потым яны выдаляюцца назаўсёды. У суразмоўцы лісты застаюцца.',
    'Deleted letters are kept here for 30 days and can be restored. After that they are deleted for good. The other person keeps their copy.'),
  trashNone: L3('Корзина пуста.', 'Сметніца пустая.', 'Trash is empty.'),
  restore: L3('восстановить', 'аднавіць', 'restore'), restoreT: L3('Восстановить ветку', 'Аднавіць галіну', 'Restore thread'),
  forever: L3('удалить насовсем', 'выдаліць назаўсёды', 'delete forever'), foreverT: L3('Удалить насовсем', 'Выдаліць назаўсёды', 'Delete forever'),
  foreverQ: L3('Удалить эти письма насовсем? Восстановить их будет нельзя.', 'Выдаліць гэтыя лісты назаўсёды? Аднавіць іх будзе нельга.', 'Delete these letters forever? They cannot be restored.'),
  left: (d) => L3(`удалится через ${d} дн.`, `выдаліцца праз ${d} дн.`, `deleted in ${d} d`),
  errTrash: L3('Не получилось. Обновите страницу и попробуйте ещё раз.', 'Не атрымалася. Абнавіце старонку і паспрабуйце яшчэ раз.', 'Something went wrong. Reload the page and try again.'),
  delQ: L3('Переместить всю ветку в корзину? 30 дней её можно будет восстановить.', 'Перамясціць усю галіну ў сметніцу? 30 дзён яе можна будзе аднавіць.', 'Move the whole thread to the trash? It can be restored for 30 days.'),
  back: L3('← Все письма', '← Усе лісты', '← All letters'), pick: L3('Выберите переписку слева.', 'Выберыце перапіску злева.', 'Choose a conversation on the left.'),
  noSubj: L3('Без темы', 'Без тэмы', 'No subject'),
  login: L3('Почта открывается после входа на сайт. Это бесплатно: нужна только почта или аккаунт Google.', 'Пошта адкрываецца пасля ўваходу на сайт. Гэта бясплатна: патрэбна толькі пошта або акаўнт Google.', 'Mail opens after signing in. It is free: an email address or a Google account is enough.'),
  signin: L3('Войти', 'Увайсці', 'Sign in'), about: L3('о месте', 'пра месца', 'about'),
  gk: L3('составитель сайта', 'складальнік сайта', 'site author'),
};
let F, db, ctx;
const fmt = (ts, short) => {
  if (!ts || !ts.toDate) return '';
  const d = ts.toDate(), loc = LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU';
  if (short) return new Date().toDateString() === d.toDateString() ? d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  return d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
/* ссылки в письмах кликабельные (06.12.2026): http(s)://… и www.… — по уже экранированному тексту; хвостовая пунктуация — не часть ссылки */
const linkify = (h) => h.replace(/\b(https?:\/\/|www\.)[^\s<]+/gi, (m) => {
  const tail = (m.match(/(?:[.,;:!?»"')\]]|&quot;|&#39;)+$/) || [''])[0], u = m.slice(0, m.length - tail.length);
  if (!u || /^(https?:\/\/|www\.)$/i.test(u)) return m;
  const href = /^www\./i.test(u) ? 'https://' + u : u, own = /^https?:\/\/(www\.)?jankaby\.com(\/|$)/i.test(href);
  return `<a href="${href}"${own ? '' : ' target="_blank" rel="noopener nofollow ugc"'}>${u}</a>${tail}`;
});
const paras = (t) => esc(t).split(/\n{2,}/).map((p) => `<p>${linkify(p).replace(/\n/g, '<br>')}</p>`).join('');
const sec = (l) => (l.createdAt && l.createdAt.seconds) || 1e12;   /* только что отправленное (время ещё не пришло) — последним */
const nLet = (n) => { const a = n % 10, b = n % 100, f = a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 1 : 2;
  return LANG === 'en' ? (n === 1 ? 'letter' : 'letters') : (LANG === 'be' ? ['ліст', 'лісты', 'лістоў'] : ['письмо', 'письма', 'писем'])[f]; };
const initial = (n) => esc((String(n || '?').trim()[0] || '?').toUpperCase());

(async function () {
  ctx = await window.JankaReady;
  const page = document.getElementById('mail');
  if (!ctx) { if (page) page.innerHTML = `<p class="mem-none">${esc(S.none)}</p>`; return; }
  F = await import(window.JANKA_FS || (ctx.base + 'firebase-firestore.js'));
  db = F.getFirestore(ctx.app);
  window.JankaWrite = openWrite;
  ctx.A.onAuthStateChanged(ctx.auth, (u) => { if (page) mailPage(page, u); else badge(u); });
})();

/* «Почта» в шапке: число непрочитанных входящих в кружке (кэш вкладки 2 мин) */
function setBadge(n, uid) {
  const el = document.querySelector('#nav-mail .nav-n');
  if (el) { el.textContent = n > 99 ? '99+' : String(n); el.hidden = !n; }
  const a = document.getElementById('nav-mail');
  if (a) a.title = n ? L3(`Непрочитанных писем: ${n}`, `Непрачытаных лістоў: ${n}`, `Unread letters: ${n}`) : '';
  if (uid) try { sessionStorage.setItem('janka-mail-' + uid, JSON.stringify({ n, t: Date.now() })); } catch (e) {}
}
async function badge(u) {
  if (!u) return setBadge(0);
  try { const c = JSON.parse(sessionStorage.getItem('janka-mail-' + u.uid) || 'null'); if (c && Date.now() - c.t < 120000) return setBadge(c.n); } catch (e) {}
  try {
    const r = await F.getDocs(F.query(F.collection(db, 'letters'), F.where('toUid', '==', u.uid)));
    setBadge(r.docs.filter((x) => { const d = x.data(); return !d.read && !d.trashT && !d.goneT; }).length, u.uid);
  } catch (e) {}
}

function targetHere() {
  const q = new URLSearchParams(location.search);
  return q.get('p') ? 'p:' + q.get('p') : q.get('v') ? 'v:' + q.get('v') : '';
}
async function notify(u, toUid, subject) {
  const h1 = document.querySelector('h1');
  try {
    await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'notify', token: await u.getIdToken(), to: toUid, subject: String(subject || '').slice(0, 150),
        where: document.getElementById('mail') ? '' : (h1 ? h1.textContent.trim().slice(0, 150) : ''), sex: (/img\/ava\/[a-z]+-([mf])\d/.exec(u.photoURL || '') || [])[1] || '' }) });
  } catch (e) { /* письмо уже на сайте; уведомление не дошло — не страшно */ }
}
/* отправка: новое письмо (thread пустой → ветка = id этого письма) или ответ в ветку */
async function sendLetter(u, { toUid, toName, subject, thread, text, target, files }) {
  const data = { fromUid: u.uid, fromName: (u.displayName || '').slice(0, 80), toUid, toName: String(toName || '').slice(0, 80),
    subject: String(subject || '').slice(0, 150), text, target: target || '', createdAt: F.serverTimestamp(), read: false };
  if (thread) data.thread = thread;
  if (files && files.length) data.files = files.map((x) => ({ id: x.id, name: x.name, type: x.type, size: x.size }));
  const ref = await F.addDoc(F.collection(db, 'letters'), data);
  notify(u, toUid, subject);
  return ref.id;
}

/* ---------- вложения (06.12.2026): Excel, Word, сжатые картинки — server/api/vlozhenija.py ----------
   Файл загружается сразу при выборе (POST /api/vlozhenie, op put), в письмо уходит список {id, name, type, size}.
   Видят файл только участники письма: сервер отдаёт его по входу (op get), открытой ссылки нет. */
const VZ = 'https://api.jankaby.com/api/vlozhenie';
const ATT_ACCEPT = '.xlsx,.xls,.docx,.doc,image/*';
const DOC_EXT = /\.(xlsx|xls|docx|doc)$/i;
const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(n / 1024)) + ' КБ');
/* картинка → WebP (или JPEG, если браузер не умеет WebP), не больше 1600 px по длинной стороне */
async function shrink(file) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  let b = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.82));
  if (!b || b.type !== 'image/webp') b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  const base = (file.name || 'image').replace(/\.[^.]+$/, '') || 'image';
  return { blob: b, name: base + (b.type === 'image/webp' ? '.webp' : '.jpg') };
}
const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
async function upload(u, blob, name) {
  const body = JSON.stringify({ op: 'put', token: await u.getIdToken(), name, b64: await b64(blob) });
  const r = await fetch(VZ, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body });
  return r.json();
}
async function fetchFile(id) {
  const u = ctx && ctx.auth.currentUser; if (!u) throw new Error('auth');
  const r = await fetch(VZ, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ op: 'get', id, token: await u.getIdToken() }) });
  if (!r.ok || /json/.test(r.headers.get('Content-Type') || '')) throw new Error('get');
  return r.blob();
}
/* блок «Прикрепить файл» в форме; возвращает { list(), busy() } */
function attachBox(form, u) {
  const box = form.querySelector('.pis-att'); if (!box) return { list: () => [], busy: () => false };
  const L = [], ul = box.querySelector('ul'), inp = box.querySelector('input'), msg = box.querySelector('.pis-att-m');
  const draw = () => { ul.innerHTML = L.map((x, i) => `<li>${x.up ? '⏳' : '📎'} <span>${esc(x.name)}</span> <small>${x.up ? esc(S.attUp) : kb(x.size)}</small>${x.up ? '' : ` <button type="button" class="linkbtn" data-rm="${i}">${esc(S.attRm)}</button>`}</li>`).join('');
    ul.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { L.splice(+b.dataset.rm, 1); draw(); }); };
  inp.addEventListener('change', async () => {
    msg.textContent = '';
    for (const f of [...inp.files]) {
      if (L.length >= 5) { msg.textContent = S.attMax; break; }
      const img = /^image\//.test(f.type) && !/svg/.test(f.type), doc = DOC_EXT.test(f.name || '');
      if (!img && !doc) { msg.textContent = S.attType; continue; }
      const x = { name: f.name, up: true }; L.push(x); draw();
      try {
        let blob = f, name = f.name;
        if (img) ({ blob, name } = await shrink(f));
        if (blob.size > 5 * 1048576) throw Object.assign(new Error('big'), { err: 'big' });
        const r = await upload(u, blob, name);
        if (!r || !r.ok) throw Object.assign(new Error('up'), { err: r && r.err });
        Object.assign(x, { id: r.id, name: r.name, type: r.type, size: r.size, up: false });
      } catch (e) {
        L.splice(L.indexOf(x), 1);
        msg.textContent = e.err === 'big' ? S.attBig : e.err === 'type' ? S.attType : e.err === 'limit' ? S.attLimit : S.attErr;
      }
      draw();
    }
    inp.value = '';
  });
  return { list: () => L.filter((x) => x.id), busy: () => L.some((x) => x.up) };
}
const attHtml = () => `<div class="pis-att"><label class="linkbtn pis-att-b">📎 ${esc(S.att)}<input type="file" multiple accept="${ATT_ACCEPT}" hidden></label>
  <small class="pis-att-h">${esc(S.attHint)}</small><ul></ul><p class="al-msg pis-att-m" role="status"></p></div>`;
/* файлы письма: картинки — превью (по клику — во весь размер), документы — кнопка-скачивание */
function filesHtml(l) {
  const f = l.files || []; if (!f.length) return '';
  return `<ul class="ml-files">${f.map((x) => /^image\//.test(x.type)
    ? `<li><button type="button" class="ml-img" data-f="${esc(x.id)}" data-n="${esc(x.name)}" title="${esc(x.name)}"><span>${esc(x.name)}</span></button></li>`
    : `<li><button type="button" class="linkbtn ml-doc" data-f="${esc(x.id)}" data-n="${esc(x.name)}">📎 ${esc(x.name)} <small>${kb(x.size || 0)}</small></button></li>`).join('')}</ul>`;
}
function bindFiles(root) {
  root.querySelectorAll('.ml-img[data-f]').forEach(async (b) => {
    try { const url = URL.createObjectURL(await fetchFile(b.dataset.f)); b.innerHTML = `<img src="${url}" alt="${esc(b.dataset.n)}">`; b.onclick = () => window.open(url, '_blank'); } catch (e) {}
  });
  root.querySelectorAll('.ml-doc[data-f]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try { const url = URL.createObjectURL(await fetchFile(b.dataset.f)); const a = document.createElement('a'); a.href = url; a.download = b.dataset.n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
    catch (e) { alert(S.attErr); }
    b.disabled = false;
  }));
}

/* окно «Написать» (из карточки дедича или «Новое письмо» на странице почты) */
function openWrite(toUid, toName, opts) {
  opts = opts || {};
  const u = ctx && ctx.auth.currentUser;
  if (!u) return window.JankaLogin(S.login);
  let d = document.getElementById('pis-dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'pis-dlg'; d.className = 'acct-dlg mem-dlg pis-dlg'; document.body.appendChild(d); }
  const pickTo = !toUid;
  d.innerHTML = `<button type="button" class="al-x" aria-label="${esc(S.cancel)}">×</button>
    <h2><img class="pis-ico" src="img/pismo.webp" alt="">${pickTo ? esc(S.newL) : `${esc(S.to)}: ${esc(toName)}`}</h2>
    ${opts.lead ? `<p class="mem-lead">${esc(opts.lead)}</p>` : ''}
    ${u.uid === toUid ? `<p class="al-msg">${esc(S.self)}</p>` : !u.emailVerified ? `<p class="al-msg">${esc(S.verify)}</p>` : `<form class="mem-form">
      ${pickTo ? `<label class="pis-f">${esc(S.toF)}<input name="to" list="pis-people" required autocomplete="off" placeholder="${esc(S.toPh)}"></label>
        <datalist id="pis-people">${(opts.people || []).map((p) => `<option value="${esc(p.label)}">`).join('')}</datalist>` : ''}
      <label class="pis-f">${esc(S.subj)}<input name="s" maxlength="150" required placeholder="${esc(S.subjPh)}" value="${esc(opts.subj || '')}"></label>
      <textarea name="t" rows="7" maxlength="3000" required placeholder="${esc(opts.ph || S.ph)}"></textarea>
      ${attHtml()}
      <p class="al-msg" role="status"></p>
      <div class="mem-btns"><button type="submit" class="al-main">${esc(S.send)}</button><button type="button" class="linkbtn" data-c>${esc(S.cancel)}</button></div></form>`}`;
  d.querySelector('.al-x').onclick = () => d.close();
  d.showModal();
  const f = d.querySelector('form'); if (!f) return;
  d.querySelector('[data-c]').onclick = () => d.close();
  (pickTo ? f.to : opts.subj ? f.t : f.s).focus();
  const AT = attachBox(f, u);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const t = f.t.value.trim(), s = f.s.value.trim(), msg = f.querySelector('.al-msg:not(.pis-att-m)'), b = f.querySelector('.al-main');
    let to = toUid, name = toName;
    if (pickTo) {
      const tv = f.to.value.trim(), tg = /^@[A-Za-z][A-Za-z0-9_.]{1,29}$/.test(tv) ? tv.slice(1).toLowerCase() : '';
      let p = (opts.people || []).find((x) => x.label === tv) || (opts.people || []).filter((x) => x.name === tv)[0] || (tg && (opts.people || []).find((x) => x.tag === tg));
      if (!p && tg) try {   /* любой участник по @тегу (02.12.2026) */
        const r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'byTag', tag: tg }) })).json();
        if (r && r.ok && !(M.u && r.uid === M.u.uid)) p = { uid: r.uid, name: r.name || '@' + r.tag };
      } catch (e) {}
      if (!p) { msg.textContent = S.noTo; return; }
      to = p.uid; name = p.name;
    }
    if (t.length < 2 || !s) return;
    if (AT.busy()) { msg.textContent = S.attWait; return; }
    b.disabled = true;
    try {
      const id = await sendLetter(u, { toUid: to, toName: name, subject: s, text: t, target: pickTo ? '' : targetHere(), files: AT.list() });
      if (opts.onSent) { d.close(); opts.onSent(id); return; }
      f.outerHTML = `<p class="al-msg ok">${esc(S.sent)} <a href="pochta.html?t=${encodeURIComponent(id)}">${esc(S.open)}</a></p>`;
    } catch (e) {
      console.error('letter', e);
      /* permission-denied — чаще всего в Firestore не опубликованы правила из firestore.rules (поля subject, thread) */
      msg.textContent = S.err + (e && e.code ? ` (${e.code})` : ''); b.disabled = false;
    }
  });
}

/* ---------- страница «Почта» ---------- */
let M = { all: [], threads: [], trash: [], trashN: 0, cur: '', filter: 'all', u: null, box: null };
async function load(u) {
  const [a, b] = await Promise.all([F.where('toUid', '==', u.uid), F.where('fromUid', '==', u.uid)].map((w) => F.getDocs(F.query(F.collection(db, 'letters'), w))));
  let all = [...a.docs.map((x) => ({ id: x.id, in: true, ...x.data() })), ...b.docs.map((x) => ({ id: x.id, in: false, ...x.data() }))]
    .sort((x, y) => sec(x) - sec(y));
  /* корзина (решение автора 30.11.2026): «удалить» кладёт письмо в корзину своей стороны (trashT — получатель, trashF — отправитель, время в мс);
     через 30 дней — насовсем (goneT/goneF); когда удалено с обеих сторон — документ стирается */
  const old = all.filter((l) => !l[mine(l, 'gone')] && l[mine(l, 'trash')] && Date.now() - l[mine(l, 'trash')] > TRASH_MS);
  if (old.length) { await Promise.all(old.map((l) => forget(l).catch(() => {}))); all = all.filter((l) => !old.includes(l)); }
  all = all.filter((l) => !l[mine(l, 'gone')]);
  M.trashN = all.filter((l) => l[mine(l, 'trash')]).length;
  /* имя собеседника — нынешнее, из «Людей» (если он сменил имя после письма; 02.12.2026) */
  try { await liveNames(all.filter((l) => l.in), 'fromUid', 'fromName'); await liveNames(all.filter((l) => !l.in), 'toUid', 'toName'); } catch (e) {}
  M.all = all; M.threads = group(all.filter((l) => !l[mine(l, 'trash')])); M.trash = group(all.filter((l) => l[mine(l, 'trash')]));
}
const TRASH_MS = 30 * 864e5;
const mine = (l, k) => k + (l.in ? 'T' : 'F');
async function forget(l) {   /* насовсем со своей стороны; если и собеседник удалил насовсем — стираем документ */
  const other = l[(l.in ? 'gone' : 'gone') + (l.in ? 'F' : 'T')];
  if (other || l.toUid === l.fromUid) return F.deleteDoc(F.doc(db, 'letters', l.id));
  return F.updateDoc(F.doc(db, 'letters', l.id), { [mine(l, 'gone')]: true });
}
const toTrash = (l) => F.updateDoc(F.doc(db, 'letters', l.id), { [mine(l, 'trash')]: Date.now() });
const unTrash = (l) => F.updateDoc(F.doc(db, 'letters', l.id), { [mine(l, 'trash')]: F.deleteField() });
function group(all) {
  const T = {};
  all.forEach((l) => {
    const other = l.in ? l.fromUid : l.toUid;
    const key = l.thread || (l.subject ? l.id : 'u-' + other);    /* старые письма без темы — одна ветка на собеседника */
    const t = T[key] || (T[key] = { key, other, otherName: '', subject: '', letters: [] });
    t.letters.push(l);
    if (!t.subject && l.subject) t.subject = l.subject;
    const n = l.in ? l.fromName : l.toName; if (n) t.otherName = n;
  });
  const threads = Object.values(T).map((t) => {
    const last = t.letters[t.letters.length - 1];
    return { ...t, last, unread: t.letters.filter((l) => l.in && !l.read).length, flag: t.letters.some((l) => l[mine(l, 'flag')]), root: t.letters[0].thread || t.letters[0].id };
  }).sort((x, y) => sec(y.last) - sec(x.last));
  return threads;
}
/* «важное» (06.12.2026): флажок у письма — своя сторона (flagT у получателя, flagF у отправителя), ветка с важным — красноватая в списке */
const setFlag = (l, on) => F.updateDoc(F.doc(db, 'letters', l.id), { [mine(l, 'flag')]: on ? Date.now() : F.deleteField() });
const curList = () => (M.filter === 'trash' ? M.trash : M.threads);
async function mailPage(box, u) {
  M.box = box; M.u = u;
  if (!u) {
    box.innerHTML = `<div class="acct-card ml-guest"><p>${esc(S.login)}</p><button type="button" class="al-main" data-in>${esc(S.signin)}</button></div>`;
    box.querySelector('[data-in]').onclick = () => window.JankaLogin(S.login);
    return;
  }
  box.innerHTML = `<p class="mem-none">…</p>`;
  try { await load(u); } catch (e) { box.innerHTML = `<p class="mem-none">${esc(S.none)}</p>`; return; }
  M.cur = new URLSearchParams(location.search).get('t') || '';
  if (M.cur && !M.threads.some((t) => t.key === M.cur)) {           /* ссылка на письмо → его ветка */
    const l = M.all.find((x) => x.id === M.cur); const th = l && M.threads.find((t) => t.letters.includes(l)); M.cur = th ? th.key : '';
  }
  if (!M.cur && M.threads.length && matchMedia('(min-width: 800px)').matches) M.cur = M.threads[0].key;
  render();
}
function people() {
  const P = {};
  M.threads.forEach((t) => { if (t.other && t.other !== M.u.uid) P[t.other] = t.otherName || '—'; });
  return P;
}
async function newLetter() {
  const P = people(), TAG = {};
  const o = await loadOwners().catch(() => null);
  if (o) {
    Object.entries(o.people || {}).forEach(([uid, p]) => { if (uid !== M.u.uid && p.name) { P[uid] = p.name; if (p.tag) TAG[uid] = p.tag; } });
    if (o.gk && o.gk !== M.u.uid && !P[o.gk]) P[o.gk] = (o.people[o.gk] || {}).name || S.gk;
  }
  const cnt = {}; Object.values(P).forEach((n) => { cnt[n] = (cnt[n] || 0) + 1; });
  const list = Object.entries(P).map(([uid, name]) => ({ uid, name, tag: TAG[uid] || '', label: TAG[uid] ? `${name} @${TAG[uid]}` : cnt[name] > 1 ? `${name} (${uid.slice(0, 5)})` : name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'ru'));
  openWrite('', '', { people: list, onSent: async (id) => { await load(M.u); M.cur = (M.threads.find((t) => t.letters.some((l) => l.id === id)) || {}).key || ''; go(M.cur); } });
}
function go(key) {
  M.cur = key;
  history.replaceState(null, '', key ? 'pochta.html?t=' + encodeURIComponent(key) : 'pochta.html');
  render();
}
function render() {
  const cur = M.filter === 'trash' ? null : M.threads.find((t) => t.key === M.cur);
  if (cur) {   /* открытые входящие отмечаем прочитанными */
    const un = cur.letters.filter((l) => l.in && !l.read);
    un.forEach((l) => { F.updateDoc(F.doc(db, 'letters', l.id), { read: true }).catch(() => {}); l.read = true; l.wasNew = true; });
    cur.unread = 0;
  }
  const unreadAll = M.threads.reduce((s, t) => s + t.unread, 0);
  const list = M.filter === 'trash' ? M.trash : M.threads.filter((t) => M.filter === 'all' || (M.filter === 'flag' ? t.flag : t.unread));
  const flagN = M.threads.filter((t) => t.flag).length;
  const th = curList().find((t) => t.key === M.cur);
  M.box.innerHTML = `<div class="ml-bar">
      <button type="button" class="al-main ml-new"><img src="img/pismo.webp" alt="">${esc(S.newL)}</button>
      <div class="ml-flt" role="group">${[['all', S.all], ['unread', S.unread + (unreadAll ? ` · ${unreadAll}` : '')], ['flag', '⚑ ' + S.flag + (flagN ? ` · ${flagN}` : '')], ['trash', S.trash + (M.trashN ? ` · ${M.trashN}` : '')]].map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${M.filter === k}">${esc(n)}</button>`).join('')}</div>
    </div>
    <div class="ml-cols${th ? ' has-cur' : ''}">
      <ul class="ml-list">${M.filter === 'trash' ? `<li class="ml-tnote">${esc(S.trashNote)}</li>` : ''}${list.length ? list.map((t) => `<li><a href="pochta.html?t=${encodeURIComponent(t.key)}" data-k="${esc(t.key)}" class="ml-th${t.key === M.cur ? ' cur' : ''}${t.unread ? ' unr' : ''}${t.flag && M.filter !== 'trash' ? ' flag' : ''}">
          <span class="ml-av">${initial(t.otherName)}</span>
          <span class="ml-th-b"><span class="ml-th-top"><b>${t.flag && M.filter !== 'trash' ? '<span class="ml-fl" aria-label="важное">⚑</span> ' : ''}${esc(t.otherName || '—')}</b><time>${esc(fmt(t.last.createdAt, true))}</time></span>
            <span class="ml-subj">${esc(t.subject || S.noSubj)}${t.letters.length > 1 ? ` <small>· ${t.letters.length}</small>` : ''}</span>
            <span class="ml-snip">${t.last.in ? '' : esc(S.you) + ': '}${esc(t.last.text.replace(/\s+/g, ' ').slice(0, 90))}</span></span>
          ${t.unread ? `<span class="ml-n">${t.unread}</span>` : ''}</a></li>`).join('') : (M.filter === 'trash' ? `<li class="ml-empty"><p>${esc(S.trashNone)}</p></li>` : `<li class="ml-empty"><p>${esc(S.none)}</p><p class="ml-hint">${esc(S.noneHint)}</p></li>`)}</ul>
      <section class="ml-view">${th ? thread(th) : `<p class="ml-pick">${esc(list.length ? S.pick : '')}</p>`}</section>
    </div>`;
  M.box.querySelector('.ml-new').onclick = newLetter;
  M.box.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { const was = M.filter === 'trash'; M.filter = b.dataset.f; if (was !== (M.filter === 'trash')) M.cur = ''; render(); }));
  M.box.querySelectorAll('.ml-th').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.k); }));
  if (th) bindThread(th);
  setBadge(M.threads.reduce((s, t) => s + t.unread, 0), M.u.uid);
}
/* @тег собеседника рядом с именем — нажать, чтобы скопировать (06.12.2026) */
const tagBtn = (uid) => (uid ? `<button type="button" class="ml-tag" data-tag-uid="${esc(uid)}" hidden></button>` : '');
async function fillTags(root) {
  const bs = root.querySelectorAll('.ml-tag[data-tag-uid]'); if (!bs.length) return;
  /* теги — из «Люди» через person (у владельцев тегов нет; 06.12.2026), по 20 человек за раз */
  const ids = [...new Set([...bs].map((b) => b.dataset.tagUid))].slice(0, 20);
  const r = await window.JankaApi('person', { uids: ids }).catch(() => null), P = (r && r.people) || {};
  bs.forEach((b) => {
    const tg = (P[b.dataset.tagUid] || {}).tag; if (!tg) return;
    b.textContent = '@' + tg; b.title = S.tagCopy; b.hidden = false;
    b.onclick = async () => { try { await navigator.clipboard.writeText('@' + tg); } catch (e) { const r = document.createRange(); r.selectNodeContents(b); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); return; }
      b.textContent = S.tagCopied; b.classList.add('ok'); setTimeout(() => { b.textContent = '@' + tg; b.classList.remove('ok'); }, 1400); };
  });
}
function thread(t) {
  const about = t.letters.map((l) => l.target).filter(Boolean)[0];
  return `<a href="pochta.html" class="ml-back linkbtn">${esc(S.back)}</a>
    <header class="ml-head"><h2>${esc(t.subject || S.noSubj)}</h2>
      <p>${esc(S.with)} <b>${esc(t.otherName || '—')}</b>${tagBtn(t.other)} · ${t.letters.length} ${esc(nLet(t.letters.length))}${about ? ` · <span class="ml-about" data-tg="${esc(about)}"></span>` : ''}
        ${M.filter === 'trash' ? `<button type="button" class="linkbtn ml-rest">${esc(S.restoreT)}</button> <button type="button" class="linkbtn danger ml-delt">${esc(S.foreverT)}</button>`
          : `<button type="button" class="linkbtn danger ml-delt">${esc(S.delT)}</button>`}</p></header>
    <div class="ml-msgs">${t.letters.map((l) => `<article class="ml-msg${l.in ? '' : ' mine'}${l.wasNew ? ' new' : ''}${l[mine(l, 'flag')] ? ' flag' : ''}" data-id="${esc(l.id)}">
        <p class="ml-meta"><span class="ml-av sm">${initial(l.in ? l.fromName : M.u.displayName)}</span><b>${esc(l.in ? (l.fromName || '—') : S.You)}</b>${l.in ? tagBtn(l.fromUid) : ''} <span>→ ${esc(l.in ? S.toYou : (l.toName || '—'))}</span><time>${esc(fmt(l.createdAt))}</time>
          ${M.filter === 'trash' ? `<small class="ml-left">${esc(S.left(Math.max(1, Math.ceil((l[mine(l, 'trash')] + TRASH_MS - Date.now()) / 864e5))))}</small>
            <button type="button" class="linkbtn" data-rest>${esc(S.restore)}</button> <button type="button" class="linkbtn danger" data-del>${esc(S.forever)}</button>`
            : `<button type="button" class="ml-flag${l[mine(l, 'flag')] ? ' on' : ''}" data-flag title="${esc(l[mine(l, 'flag')] ? S.flagOff : S.flagOn)}" aria-pressed="${!!l[mine(l, 'flag')]}">⚑</button> <button type="button" class="linkbtn danger" data-del>${esc(S.del)}</button>`}</p>
        ${l.subject && l.subject !== t.subject ? `<p class="ml-s2">${esc(l.subject)}</p>` : ''}
        <div class="pis-text">${paras(l.text)}</div>${filesHtml(l)}</article>`).join('')}</div>
    ${M.filter === 'trash' ? '' : M.u.emailVerified ? `<form class="ml-reply"><textarea name="t" rows="4" maxlength="3000" required placeholder="${esc(S.replyPh)}"></textarea>
      ${attHtml()}<p class="al-msg" role="status"></p><button type="submit" class="al-main">${esc(S.send)}</button></form>` : `<p class="al-msg">${esc(S.verify)}</p>`}`;
}
function bindThread(t) {
  const v = M.box.querySelector('.ml-view');
  const ab = v.querySelector('.ml-about');
  if (ab) placeName(ab.dataset.tg).then((n) => { if (n) ab.innerHTML = `${esc(S.about)} <a href="${targetHref(ab.dataset.tg)}">${esc(n)}</a>`; });
  const last = v.querySelector('.ml-msg:last-child'); if (last && matchMedia('(min-width: 800px)').matches) v.querySelector('.ml-msgs').scrollTop = 1e6;
  const T = M.filter === 'trash';
  const redo = async (fn, ls) => {
    try { await Promise.all(ls.map(fn)); } catch (e) { alert(S.errTrash); }
    await load(M.u); if (!curList().some((x) => x.key === M.cur)) M.cur = ''; go(M.cur);
  };
  const byId = (b) => t.letters.find((l) => l.id === b.closest('[data-id]').dataset.id);
  v.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (T && !confirm(S.foreverQ)) return;
    redo(T ? forget : toTrash, [byId(b)]);
  }));
  v.querySelectorAll('[data-flag]').forEach((b) => b.addEventListener('click', async () => {
    const l = byId(b), on = !l[mine(l, 'flag')]; b.disabled = true;
    try { await setFlag(l, on); if (on) l[mine(l, 'flag')] = Date.now(); else delete l[mine(l, 'flag')]; t.flag = t.letters.some((x) => x[mine(x, 'flag')]); go(M.cur); }
    catch (e) { b.disabled = false; alert(S.errTrash); }
  }));
  v.querySelectorAll('[data-rest]').forEach((b) => b.addEventListener('click', () => redo(unTrash, [byId(b)])));
  v.querySelector('.ml-delt').addEventListener('click', () => {
    if (!confirm(T ? S.foreverQ : S.delQ)) return;
    redo(T ? forget : toTrash, t.letters);
  });
  const rt = v.querySelector('.ml-rest'); if (rt) rt.addEventListener('click', () => redo(unTrash, t.letters));
  bindFiles(v); fillTags(v);
  const f = v.querySelector('.ml-reply'), AT = f ? attachBox(f, M.u) : null;
  if (f) f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const text = f.t.value.trim(), b = f.querySelector('.al-main'); if (text.length < 2) return;
    if (AT.busy()) { f.querySelector('.al-msg:not(.pis-att-m)').textContent = S.attWait; return; }
    b.disabled = true;
    try {
      await sendLetter(M.u, { toUid: t.other, toName: t.otherName, subject: t.subject, thread: t.root, text, files: AT.list(), target: (t.letters.map((l) => l.target).filter(Boolean)[0]) || '' });
      await load(M.u); M.cur = (M.threads.find((x) => x.root === t.root) || {}).key || M.cur; render();
    } catch (e) { f.querySelector('.al-msg:not(.pis-att-m)').textContent = S.err; b.disabled = false; }
  });
}
/* название места/храма письма (target p:/v:) */
const placeCache = {};
function placeName(tg) {
  if (placeCache[tg]) return placeCache[tg];
  const [k, id] = [tg[0], tg.slice(2)];
  if (k === 'o') return (placeCache[tg] = osmNames([tg]).then((m) => (m[tg] ? pick(m[tg]) : '')));
  return (placeCache[tg] = fetch(k === 'p' ? `data/parishes/${id}.json` : `data/villages/${id}.json`).then((r) => r.json()).then((j) => pick(j.name) || '').catch(() => ''));
}
