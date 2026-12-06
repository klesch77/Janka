/* Вход на сайт: Google и почта (Firebase Authentication).
   Пока в firebase-config.js нет настроек проекта (window.JANKA_FB = null), кнопка «Войти» не показывается. */
const FB_VER = '13.4.0';
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const S = {
  hlpQ: L3('Не приходит письмо?', 'Не прыходзіць ліст?', 'Not getting the email?'),
  hlpWhy: L3('Письмо для подтверждения почты или сброса пароля обычно приходит за минуту. Если его нет:', 'Ліст для пацверджання пошты або скіду пароля звычайна прыходзіць за хвіліну. Калі яго няма:', 'The confirmation or password-reset email usually arrives within a minute. If it hasn’t:'),
  hlpList: [
    L3('Загляните в «Спам» / «Нежелательную почту», а в Gmail — ещё во вкладки «Промоакции» и «Оповещения». Письмо приходит с адреса noreply@janka-9fc86.firebaseapp.com — если нашли, нажмите «Не спам».', 'Зазірніце ў «Спам» / «Непажаданую пошту», а ў Gmail — яшчэ ва ўкладкі «Прамаакцыі» і «Абвесткі». Ліст прыходзіць з адраса noreply@janka-9fc86.firebaseapp.com — калі знайшлі, націсніце «Не спам».', 'Check Spam / Junk, and in Gmail also the Promotions and Updates tabs. The email comes from noreply@janka-9fc86.firebaseapp.com — if you find it, mark it “Not spam”.'),
    L3('Подождите 10–15 минут: mail.ru, Яндекс и рабочая почта иногда задерживают такие письма или режут их совсем.', 'Пачакайце 10–15 хвілін: mail.ru, Яндэкс і працоўная пошта часам затрымліваюць такія лісты або не прапускаюць зусім.', 'Wait 10–15 minutes: some providers and work mailboxes delay or block such emails.'),
    L3('Проверьте, что адрес написан без ошибки, и отправьте письмо ещё раз (не чаще раза в минуту).', 'Праверце, што адрас напісаны без памылкі, і адпраўце ліст яшчэ раз (не часцей за раз на хвіліну).', 'Make sure the address has no typo and send the email again (at most once a minute).'),
    L3('Проще всего — войти через Google: там подтверждать почту не нужно.', 'Прасцей за ўсё — увайсці праз Google: там пацвярджаць пошту не трэба.', 'Easiest of all — sign in with Google: no confirmation needed there.'),
  ],
  hlpAsk: L3('Не помогло? Оставьте почту, с которой регистрировались, — великий князь подтвердит её вручную.', 'Не дапамагло? Пакіньце пошту, з якой рэгістраваліся, — вялікі князь пацвердзіць яе ўручную.', 'Still nothing? Leave the email you signed up with and the Grand Duke will confirm it by hand.'),
  hlpNote: L3('Пояснение (необязательно)', 'Тлумачэнне (неабавязкова)', 'Note (optional)'),
  hlpBtn: L3('Попросить подтвердить', 'Папрасіць пацвердзіць', 'Ask to confirm'),
  hlpOk: L3('Готово: просьба отправлена. Когда почту подтвердят, выйдите и войдите снова.', 'Гатова: просьба адпраўлена. Калі пошту пацвердзяць, выйдзіце і ўвайдзіце зноў.', 'Done: your request has been sent. Once it is confirmed, sign out and sign in again.'),
  hlpBad: L3('Проверьте адрес почты.', 'Праверце адрас пошты.', 'Please check the email address.'),
  login: L3('Войти', 'Увайсці', 'Sign in'),
  title: L3('Вход', 'Уваход', 'Sign in'),
  titleReg: L3('Регистрация', 'Рэгістрацыя', 'Create an account'),
  lead: L3('Аккаунт бесплатный. Хранятся только почта и имя.', 'Акаўнт бясплатны. Захоўваюцца толькі пошта і імя.', 'The account is free. Only your email and name are stored.'),
  google: L3('Войти через Google', 'Увайсці праз Google', 'Continue with Google'),
  orMail: L3('или по почте', 'або праз пошту', 'or with email'),
  name: L3('Имя', 'Імя', 'Name'),
  email: L3('Почта', 'Пошта', 'Email'),
  pass: L3('Пароль', 'Пароль', 'Password'),
  passHint: L3('не короче 6 знаков', 'не карацей за 6 знакаў', 'at least 6 characters'),
  doLogin: L3('Войти', 'Увайсці', 'Sign in'),
  doReg: L3('Создать аккаунт', 'Стварыць акаўнт', 'Create account'),
  toReg: L3('Нет аккаунта? Создать', 'Няма акаўнта? Стварыць', 'No account yet? Create one'),
  toLogin: L3('Уже есть аккаунт? Войти', 'Ужо ёсць акаўнт? Увайсці', 'Already have an account? Sign in'),
  forgot: L3('Забыли пароль?', 'Забылі пароль?', 'Forgot password?'),
  resetSent: L3('Письмо для смены пароля отправлено на %.', 'Ліст для змены пароля адпраўлены на %.', 'A password reset email has been sent to %.'),
  needEmail: L3('Сначала введите почту.', 'Спачатку ўвядзіце пошту.', 'Enter your email first.'),
  close: L3('Закрыть', 'Закрыць', 'Close'),
  account: L3('Аккаунт', 'Акаўнт', 'Account'),
  logout: L3('Выйти', 'Выйсці', 'Sign out'),
  del: L3('Удалить аккаунт', 'Выдаліць акаўнт', 'Delete account'),
  delSure: L3('Вы уверены, что хотите удалить аккаунт? Вход, почта и имя будут удалены без возможности восстановления. Присланные документы, правки и воспоминания останутся на сайте с подписью «Удалённый аккаунт».',
    'Вы ўпэўненыя, што хочаце выдаліць акаўнт? Уваход, пошта і імя будуць выдаленыя беззваротна. Дасланыя дакументы, праўкі і ўспаміны застануцца на сайце з подпісам «Выдалены акаўнт».',
    'Are you sure you want to delete the account? Sign-in, email and name will be deleted permanently. Submitted documents, corrections and memories will stay on the site, signed “Deleted account”.'),
  delPass: L3('Для подтверждения введите пароль', 'Для пацверджання ўвядзіце пароль', 'Enter your password to confirm'),
  delGoogle: L3('Для подтверждения откроется окно входа Google.', 'Для пацверджання адкрыецца акно ўваходу Google.', 'A Google sign-in window will open to confirm.'),
  delNoPass: L3('Введите пароль.', 'Увядзіце пароль.', 'Enter the password.'),
  delYes: L3('Да, удалить', 'Так, выдаліць', 'Yes, delete'),
  cancel: L3('Отмена', 'Адмена', 'Cancel'),
  deleted: L3('Аккаунт удалён.', 'Акаўнт выдалены.', 'The account has been deleted.'),
  via: L3('Способ входа', 'Спосаб уваходу', 'Sign-in method'),
  viaGoogle: 'Google', viaMail: L3('почта и пароль', 'пошта і пароль', 'email and password'),
  since: L3('Аккаунт создан', 'Акаўнт створаны', 'Account created'),
  verified: L3('подтверждена', 'пацверджана', 'verified'),
  unverified: L3('не подтверждена', 'не пацверджана', 'not verified'),
  resend: L3('отправить письмо ещё раз', 'адправіць ліст яшчэ раз', 'send the email again'),
  verifySent: L3('Письмо для подтверждения отправлено на %.', 'Ліст для пацверджання адпраўлены на %.', 'A confirmation email has been sent to %.'),
  pickAva: L3('Выбрать картинку', 'Выбраць малюнак', 'Choose a picture'),
  sex: L3('Пол', 'Пол', 'Gender'), sexM: L3('Мужчина', 'Мужчына', 'Man'), sexF: L3('Женщина', 'Жанчына', 'Woman'),
  avaRank: L3('Картинки — в костюмах вашего сословия. С новым сословием можно будет выбрать новую.', 'Малюнкі — у касцюмах вашага саслоўя. З новым саслоўем можна будзе выбраць новы.', 'The pictures show the costume of your estate. With a new estate you can choose a new one.'),
  avaNew: L3('У вас новое сословие — можно выбрать новую картинку. Пока не выберете, останется прежняя.', 'У вас новае саслоўе — можна выбраць новы малюнак. Пакуль не выбераце, застанецца ранейшы.', 'You have a new estate — you can choose a new picture. Until you do, the old one stays.'),
  avaGk: L3('У великого князя одна картинка.', 'У вялікага князя адзін малюнак.', 'The grand duke has a single picture.'),
  save: L3('Сохранить', 'Захаваць', 'Save'),
  saved: L3('Сохранено', 'Захавана', 'Saved'),
  editName: L3('Изменить имя', 'Змяніць імя', 'Change name'),
  soon: L3('Здесь появятся личные функции сайта.', 'Тут з’явяцца асабістыя функцыі сайта.', 'Personal features of the site will appear here.'),
  privacy: L3('Почта, имя и дата регистрации хранятся в Firebase (сервис Google), через который работает вход. Почта нигде не показывается и никому не передаётся. Аккаунт можно удалить в любой момент на этой странице.',
    'Пошта, імя і дата рэгістрацыі захоўваюцца ў Firebase (сэрвіс Google), праз які працуе ўваход. Пошта нідзе не паказваецца і нікому не перадаецца. Акаўнт можна выдаліць у любы момант на гэтай старонцы.',
    'Your email, name and sign-up date are stored in Firebase (a Google service) that handles sign-in. The email is never shown or shared. You can delete the account on this page at any time.'),
  privMore: L3('Подробнее', 'Падрабязней', 'More'),
  delErr: L3('Не удалось удалить аккаунт. Попробуйте ещё раз позже.', 'Не атрымалася выдаліць акаўнт. Паспрабуйце яшчэ раз пазней.', 'The account could not be deleted. Please try again later.'),
  pleaseLogin: L3('Войдите, чтобы открыть аккаунт.', 'Увайдзіце, каб адкрыць акаўнт.', 'Sign in to open your account.'),
};
const ERR = {
  'auth/invalid-credential': L3('Неверная почта или пароль.', 'Няправільная пошта або пароль.', 'Wrong email or password.'),
  'auth/wrong-password': L3('Неверная почта или пароль.', 'Няправільная пошта або пароль.', 'Wrong email or password.'),
  'auth/user-not-found': L3('Аккаунта с такой почтой нет.', 'Акаўнта з такой поштай няма.', 'There is no account with this email.'),
  'auth/email-already-in-use': L3('Аккаунт с этой почтой уже есть — войдите.', 'Акаўнт з гэтай поштай ужо ёсць — увайдзіце.', 'An account with this email already exists — sign in.'),
  'auth/weak-password': L3('Пароль — не короче 6 знаков.', 'Пароль — не карацей за 6 знакаў.', 'The password must be at least 6 characters.'),
  'auth/invalid-email': L3('Проверьте адрес почты.', 'Праверце адрас пошты.', 'Check the email address.'),
  'auth/missing-password': L3('Введите пароль.', 'Увядзіце пароль.', 'Enter a password.'),
  'auth/too-many-requests': L3('Слишком много попыток. Попробуйте позже.', 'Занадта шмат спроб. Паспрабуйце пазней.', 'Too many attempts. Try again later.'),
  'auth/network-request-failed': L3('Нет связи с сервером входа.', 'Няма сувязі з серверам уваходу.', 'Cannot reach the sign-in server.'),
  'auth/account-exists-with-different-credential': L3('Эта почта уже зарегистрирована другим способом входа.', 'Гэтая пошта ўжо зарэгістраваная іншым спосабам уваходу.', 'This email is already registered with another sign-in method.'),
  'auth/requires-recent-login': L3('Для удаления войдите ещё раз — так сервис проверяет, что это вы.', 'Каб выдаліць, увайдзіце яшчэ раз — так сэрвіс правярае, што гэта вы.', 'Sign in again before deleting — the service needs to confirm it is you.'),
};
const errText = (e) => ERR[e && e.code] || L3('Не получилось. Попробуйте ещё раз.', 'Не атрымалася. Паспрабуйце яшчэ раз.', 'Something went wrong. Please try again.');

let A, auth;
/* для других модулей (воспоминания): window.JankaReady → { app, auth, A, login() } или null, если вход не настроен */
let ready; window.JankaReady = new Promise((r) => { ready = r; });
window.JankaLogin = (why) => openLogin(why);
const page = document.getElementById('acct-page');

if (window.JANKA_FB) init();
else { ready(null); if (page) page.innerHTML = `<p class="desc">${esc(L3('Вход на сайт ещё настраивается.', 'Уваход на сайт яшчэ наладжваецца.', 'Sign-in is not set up yet.'))}</p>`; }

async function init() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  try {
    const { initializeApp } = await import(base + 'firebase-app.js');
    A = await import(base + 'firebase-auth.js');
    const app = initializeApp(window.JANKA_FB);
    auth = A.getAuth(app);
    auth.languageCode = LANG === 'en' ? 'en' : LANG;
    ready({ app, auth, A, base });
  } catch (e) { ready(null); return; }
  A.getRedirectResult(auth).catch(() => {});
  A.onAuthStateChanged(auth, (u) => {
    window.JankaUser = u ? { ava: avaUrl(u), full: avaFull(u), uid: u.uid } : null;   /* для карты: фигурка пользователя в пустой карточке */
    drawHead(u);
    if (page) drawPage(u);
    document.dispatchEvent(new CustomEvent('janka-user', { detail: u }));
  });
  /* сословие узнали с сервера (koshyk.js) — костюм аватарки по сословию */
  document.addEventListener('janka-me', () => {
    const u = auth.currentUser; if (!u) return;
    window.JankaUser = { ava: avaUrl(u), full: avaFull(u), uid: u.uid };
    drawHead(u);
    const ph = document.querySelector('.acct-ph'); if (ph) { ph.src = avaUrl(u); drawPick(u); drawSex(u); }
    document.dispatchEvent(new CustomEvent('janka-user', { detail: u }));
  });
}

/* аватар — фигурка в костюме своего сословия (решение автора 29.11.2026): img/ava/<сословие>-<пол><1–6>.webp
   (k — крестьяне, s — шляхта, st — староста, gk — великий князь, один); ростовая — img/ava/full/….
   Пол и вариант выбираются в аккаунте и хранятся в профиле входа (photoURL на наш файл); пока не выбраны — по UID.
   Сословие — из ответа сервера, который кошелёк кладёт в sessionStorage; до него — крестьянин.
   Выбрать можно только костюм своего сословия (решение автора 29.11: новичок — из крестьян); выбранная картинка
   хранится вместе с сословием и остаётся после повышения, пока человек не выберет новую (в аккаунте — подсказка).
   Сословие ниже нынешнего (после понижения) не показывается — тогда костюм нынешнего сословия с тем же номером. */
const AVA_N = 6, RK = { 'крестьянин': 'k', 'шляхтич': 's', 'державца': 's', 'староста': 'st', 'великий князь': 'gk' }, ORD = { k: 0, s: 1, st: 2, gk: 3 };
/* до ответа сервера — последнее известное сословие с этого устройства (localStorage), чтобы при первом открытии
   не мелькала крестьянская картинка (01.12.2026) */
const myRank = (u) => { try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); return (c && c.m && c.m.rank) || localStorage.getItem('janka-rank-' + u.uid) || 'крестьянин'; } catch (e) { return 'крестьянин'; } };
function avaPick(u) {
  const m = /img\/ava\/([a-z]+)-([mf])(\d)\.webp/.exec(u.photoURL || '');
  if (m) return { rk: m[1] in ORD ? m[1] : 'k', sex: m[2], n: Math.min(+m[3], AVA_N) || 1, set: true };
  let h = 0; for (const c of u.uid || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { sex: h % 2 ? 'f' : 'm', n: (h >> 1) % AVA_N + 1, set: false };
}
function avaId(u, p) {
  p = p || avaPick(u); const now = RK[myRank(u)] || 'k';
  if (now === 'gk') return 'gk-m1';
  const rk = p.set && p.rk && ORD[p.rk] <= ORD[now] ? p.rk : now;   /* выбранный костюм — пока не выбран новый */
  return `${rk}-${p.sex}${p.n}`;
}
const avaUrl = (u, p) => `img/ava/${avaId(u, p)}.webp`;
const avaFull = (u) => `img/ava/full/${avaId(u)}.webp`;
const avaAbs = (id) => new URL(`img/ava/${id}.webp`, location.href).href;
const initial = (u) => (u.displayName || u.email || '?').trim().charAt(0).toUpperCase();
const firstName = (u) => (u.displayName || u.email.split('@')[0]).split(/\s+/)[0];
/* выбор аватарки: пол и один из вариантов костюма своего сословия */
/* пол — строкой «Пол» в карточке аккаунта (всегда видно), картинка — по щелчку на аватарку */
async function saveAva(u, p, close) {
  const now = RK[myRank(u)] || 'k', rk = p.rk && ORD[p.rk] <= ORD[now] ? p.rk : now;
  try { await A.updateProfile(u, { photoURL: avaAbs(`${rk === 'gk' ? 'k' : rk}-${p.sex}${p.n}`) }); } catch (e) { return; }
  const ph = document.querySelector('.acct-ph'); if (ph) ph.src = avaUrl(u);
  window.JankaUser = { ava: avaUrl(u), full: avaFull(u), uid: u.uid };
  drawHead(u); drawPick(u); drawSex(u);
  document.dispatchEvent(new CustomEvent('janka-sex'));   /* имущество: титул в нужном роде (koshyk.js) */
  const pk = document.querySelector('.ava-pick'); if (close && pk) pk.hidden = true;
}
function drawSex(u) {
  const box = document.querySelector('.acct-sex'); if (!box) return;
  const cur = avaPick(u), sex = cur.set ? cur.sex : '';
  /* пол выбран в окне первого захода — больше не меняется (решение автора 03.12.2026; сервер: sexLocked) */
  let locked = false; try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'); locked = !!(c && c.m && c.m.sexLocked); } catch (e) {}
  if (locked && sex) { box.innerHTML = `<span class="sex-fixed">${esc(sex === 'f' ? S.sexF : S.sexM)}</span>`; return; }
  box.innerHTML = `<div class="ava-sex" role="group">${[['m', S.sexM], ['f', S.sexF]].map(([k, n]) => `<button type="button" data-sex="${k}" aria-pressed="${k === sex}">${esc(n)}</button>`).join('')}</div>`;
  box.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => saveAva(u, { sex: b.dataset.sex, n: cur.n, rk: cur.set ? cur.rk : '' })));
}
function drawPick(u) {
  const pk = document.querySelector('.ava-pick'); if (!pk) return;
  const cur = avaPick(u), sex = cur.sex, now = RK[myRank(u)] || 'k', gk = now === 'gk';
  const old = !gk && cur.set && ORD[cur.rk] < ORD[now];   /* сословие выросло, картинка ещё прежняя */
  pk.innerHTML = `<p>${esc(S.pickAva)}</p>
    <div class="ava-vars">${gk ? `<button type="button" data-n="1" aria-pressed="true"><img src="img/ava/gk-m1.webp" alt=""></button>`
      : Array.from({ length: AVA_N }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="${!old && cur.set && cur.n === i + 1}"><img src="img/ava/${now}-${sex}${i + 1}.webp" alt=""></button>`).join('')}</div>
    <p class="ava-note">${esc(gk ? S.avaGk : old ? S.avaNew : S.avaRank)}</p>`;
  if (old) pk.hidden = false;
  pk.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => saveAva(u, { sex, n: gk ? cur.n : +b.dataset.n, rk: now }, true)));
}

function drawHead(u) {
  const box = document.getElementById('acct');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = u
    ? `<a class="acct-btn in" href="akkaunt.html"${/akkaunt\.html/.test(location.pathname) ? ' aria-current="page"' : ''} title="${esc(u.email || '')}"><img src="${avaUrl(u)}" alt=""><span class="nm">${esc(firstName(u))}</span></a>`
    : `<button type="button" class="acct-btn">${esc(S.login)}</button>`;
  const b = box.querySelector('button');
  if (b) b.addEventListener('click', () => openLogin());
}

/* ---------- форма входа (окно или прямо на странице аккаунта) ---------- */
/* «Не приходит письмо?» (06.12.2026): причины и просьба подтвердить почту вручную — в окне входа и в аккаунте (если не подтверждена) */
const helpHtml = (email, open) => `<details class="al-help"${open ? ' open' : ''}><summary>${esc(S.hlpQ)}</summary>
  <p>${esc(S.hlpWhy)}</p><ul>${S.hlpList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <p>${esc(S.hlpAsk)}</p>
  <form class="al-help-f"><input type="email" name="email" value="${esc(email || '')}" placeholder="name@mail.ru" required autocomplete="email">
    <input name="note" maxlength="300" placeholder="${esc(S.hlpNote)}"><button type="submit" class="btn-line">${esc(S.hlpBtn)}</button></form>
  <p class="al-msg" role="status"></p></details>`;
function bindHelp(root) {
  const f = root.querySelector('.al-help-f'); if (!f) return;
  const m = f.nextElementSibling;
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const em = f.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { m.textContent = S.hlpBad; return; }
    const b = f.querySelector('button'); b.disabled = true;
    try { const r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'verifyAsk', email: em, note: f.note.value.trim() }) })).json();
      m.textContent = r && r.ok ? S.hlpOk : S.hlpBad; m.classList.toggle('ok', !!(r && r.ok)); if (r && r.ok) f.hidden = true; }
    catch (er) { m.textContent = errText(er); }
    b.disabled = false;
  });
}
function formHtml(reg) {
  return `<h2>${esc(reg ? S.titleReg : S.title)}</h2>
    <p class="al-lead">${esc(S.lead)}</p>
    <button type="button" class="al-google" data-g>${esc(S.google)}</button>
    <div class="al-or"><span>${esc(S.orMail)}</span></div>
    <form class="al-form" novalidate>
      ${reg ? `<label>${esc(S.name)}<input name="name" autocomplete="name"></label>` : ''}
      <label>${esc(S.email)}<input name="email" type="email" autocomplete="email" required></label>
      <label>${esc(S.pass)}${reg ? ` <small>· ${esc(S.passHint)}</small>` : ''}<input name="pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required></label>
      <p class="al-msg" role="status"></p>
      <button type="submit" class="al-main">${esc(reg ? S.doReg : S.doLogin)}</button>
    </form>
    <div class="al-links"><button type="button" class="linkbtn" data-sw>${esc(reg ? S.toLogin : S.toReg)}</button>${reg ? '' : `<button type="button" class="linkbtn" data-fg>${esc(S.forgot)}</button>`}</div>
    ${helpHtml('')}`;
}
function bindForm(root, reg, done) {
  root.innerHTML = formHtml(reg);
  bindHelp(root);
  const msg = root.querySelector('.al-msg'), f = root.querySelector('form');
  const say = (txt, ok) => { msg.textContent = txt; msg.classList.toggle('ok', !!ok); };
  root.querySelector('[data-g]').addEventListener('click', async () => {
    say('');
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); done(); } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return A.signInWithRedirect(auth, new A.GoogleAuthProvider());
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') say(errText(e));
    }
  });
  root.querySelector('[data-sw]').addEventListener('click', () => bindForm(root, !reg, done));
  const fg = root.querySelector('[data-fg]');
  if (fg) fg.addEventListener('click', async () => {
    const em = f.email.value.trim(); if (!em) return say(S.needEmail);
    try { await A.sendPasswordResetEmail(auth, em); say(S.resetSent.replace('%', em), true); } catch (e) { say(errText(e)); }
  });
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); say('');
    const em = f.email.value.trim(), pw = f.pass.value, btn = f.querySelector('.al-main'); btn.disabled = true;
    try {
      if (reg) {
        const c = await A.createUserWithEmailAndPassword(auth, em, pw);
        const nm = f.name.value.trim(); if (nm) await A.updateProfile(c.user, { displayName: nm });
        await A.sendEmailVerification(c.user).catch(() => {});
        drawHead(c.user);
      } else await A.signInWithEmailAndPassword(auth, em, pw);
      done();
    } catch (e) { say(errText(e)); } finally { btn.disabled = false; }
  });
}
function openLogin(why) {
  let d = document.getElementById('acct-dlg');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'acct-dlg'; d.className = 'acct-dlg';
    d.innerHTML = `<button type="button" class="al-x" aria-label="${esc(S.close)}">×</button><div class="al-body"></div>`;
    document.body.appendChild(d);
    d.querySelector('.al-x').addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }
  bindForm(d.querySelector('.al-body'), false, () => d.close());
  if (why) { const w = document.createElement('p'); w.className = 'al-why'; w.textContent = why; d.querySelector('.al-body').prepend(w); }
  d.showModal();
  const first = d.querySelector('input[name=email]'); if (first) first.focus();
}

/* ---------- страница аккаунта ---------- */
function drawPage(u) {
  if (!u) {
    page.innerHTML = `<p class="desc">${esc(S.pleaseLogin)}</p><div class="acct-card al-inline"></div>`;
    bindForm(page.querySelector('.al-inline'), false, () => {});
    return;
  }
  const google = u.providerData.some((p) => p.providerId === 'google.com');
  const hasPass = u.providerData.some((p) => p.providerId === 'password');   /* подтверждение удаления: пароль или повторный вход Google (02.12.2026) */
  const created = u.metadata && u.metadata.creationTime ? new Date(u.metadata.creationTime).toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU') : '';
  page.innerHTML = `
    <div class="acct-card">
      <div class="acct-top"><button type="button" class="acct-phb" data-ava title="${esc(S.pickAva)}"><img class="acct-ph" src="${avaUrl(u)}" alt=""><span class="acct-phe" aria-hidden="true">✎︎</span></button>
        <div class="acct-name"><span class="an-lbl">${esc(S.name)}</span>
          <div class="an-row"><span class="an-v">${esc(u.displayName || '—')}</span><button type="button" class="an-ed" title="${esc(S.editName)}" aria-label="${esc(S.editName)}">✎︎</button></div>
          <form class="an-form" hidden><input name="name" value="${esc(u.displayName || '')}" autocomplete="name" maxlength="80"><button type="submit" class="linkbtn">${esc(S.save)}</button><button type="button" class="linkbtn an-no">${esc(S.cancel)}</button></form></div></div>
      <div class="ava-pick" hidden></div>
      <dl class="acct-dl">
        <dt class="tag-dt" hidden>${esc(L3('Тег', 'Тэг', 'Tag'))}</dt><dd class="tag-dd" id="tag-slot" hidden></dd>   <!-- тег — заполняет koshyk.js (fillTag), 02.12.2026 -->
        <dt>${esc(S.email)}</dt><dd>${esc(u.email || '')}${google ? '' : ` · <span class="${u.emailVerified ? 'v-ok' : 'v-no'}">${esc(u.emailVerified ? S.verified : S.unverified)}</span>${u.emailVerified ? '' : ` <button type="button" class="linkbtn" data-resend>${esc(S.resend)}</button>`}`}</dd>
        <dt>${esc(S.sex)}</dt><dd class="acct-sex"></dd>
        <dt>${esc(S.via)}</dt><dd>${esc(google ? S.viaGoogle : S.viaMail)}</dd>
        ${created ? `<dt>${esc(S.since)}</dt><dd>${esc(created)}</dd>` : ''}
      </dl>
      ${!google && !u.emailVerified ? helpHtml(u.email, false) : ''}
      <p class="al-msg" data-m></p>
      <div class="acct-act"><button type="button" class="btn-line" data-out>${esc(S.logout)}</button><button type="button" class="linkbtn danger" data-del>${esc(S.del)}</button></div>
      <div class="acct-confirm" hidden><p>${esc(S.delSure)}</p>${hasPass ? `<label class="acct-pass">${esc(S.delPass)}<input type="password" data-pw autocomplete="current-password"></label>` : `<p class="desc">${esc(S.delGoogle)}</p>`}<button type="button" class="btn-line danger" data-yes>${esc(S.delYes)}</button><button type="button" class="linkbtn" data-no>${esc(S.cancel)}</button></div>
    </div>
    <p class="acct-soon">${esc(S.soon)}</p>
    <p class="acct-priv">${esc(S.privacy)} <a href="privatnost.html">${esc(S.privMore)}</a></p>`;
  document.dispatchEvent(new CustomEvent('janka-acct-drawn'));
  const m = page.querySelector('[data-m]'), say = (t1, ok) => { m.textContent = t1; m.classList.toggle('ok', !!ok); };
  /* имя — как всё на сайте: текст и карандаш, по щелчку поле */
  const an = page.querySelector('.acct-name'), anf = an.querySelector('.an-form'), anr = an.querySelector('.an-row');
  const anOpen = (o) => { anf.hidden = !o; anr.hidden = o; if (o) { anf.name.value = u.displayName || ''; anf.name.focus(); } };
  an.querySelector('.an-ed').addEventListener('click', () => anOpen(true));
  an.querySelector('.an-no').addEventListener('click', () => anOpen(false));
  anf.addEventListener('keydown', (e) => { if (e.key === 'Escape') anOpen(false); });
  anf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = anf.name.value.trim(); if (!v) return;
    try { await A.updateProfile(u, { displayName: v }); an.querySelector('.an-v').textContent = v; anOpen(false); drawHead(u); } catch (er) { say(errText(er)); return; }
    /* новое имя — сразу в лист «Люди» (оттуда его берут подписи, вести, держатели мест, рейтинг): свежий токен и запрос «me» (02.12.2026) */
    try { await u.getIdToken(true); ['janka-owners6', 'janka-me-' + u.uid].forEach((k) => sessionStorage.removeItem(k)); if (window.JankaMe) await window.JankaMe(true); } catch (er) {}
  });
  const pk = page.querySelector('.ava-pick');
  page.querySelector('[data-ava]').addEventListener('click', () => { pk.hidden = !pk.hidden; });
  drawPick(u); drawSex(u);
  bindHelp(page);
  const rs = page.querySelector('[data-resend]');
  if (rs) rs.addEventListener('click', async () => { try { await A.sendEmailVerification(u); say(S.verifySent.replace('%', u.email), true); } catch (e) { say(errText(e)); } });
  page.querySelector('[data-out]').addEventListener('click', () => A.signOut(auth));
  const cf = page.querySelector('.acct-confirm');
  page.querySelector('[data-del]').addEventListener('click', () => { cf.hidden = false; });
  page.querySelector('[data-no]').addEventListener('click', () => { cf.hidden = true; const pw = page.querySelector('[data-pw]'); if (pw) pw.value = ''; });
  page.querySelector('[data-yes]').addEventListener('click', async () => {
    /* 02.12.2026: удаляет сервер — снимает почту, тег и владения в таблицах, имя в подписях → «Удалённый аккаунт»,
       воспоминания и правки остаются; вход удаляет в Firebase сам (без повторного входа). */
    const yes = page.querySelector('[data-yes]');
    /* сначала — пароль (или повторный вход Google): удалить чужой открытый аккаунт нельзя */
    try {
      if (hasPass) {
        const pw = page.querySelector('[data-pw]').value; if (!pw) { say(S.delNoPass); return; }
        yes.disabled = true;
        await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, pw));
      } else { yes.disabled = true; await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider()); }
    } catch (e) {
      yes.disabled = false;
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') say(errText(e));
      return;
    }
    let r = null;
    try { r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'deleteMe', token: await u.getIdToken() }) })).json(); } catch (e) {}
    if (!r || (!r.ok && r.err !== 'firebase')) { say(S.delErr); yes.disabled = false; return; }
    if (!r.ok) {   /* таблицы очищены, но вход сервер удалить не смог — удаляем отсюда */
      try { await A.deleteUser(u); } catch (e) { say(errText(e)); if (e.code === 'auth/requires-recent-login') await A.signOut(auth); return; }
    }
    try { Object.keys(localStorage).filter((k) => k.indexOf(u.uid) >= 0).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) {}
    try { await A.signOut(auth); } catch (e) {}
    page.innerHTML = `<p class="desc">${esc(S.deleted)}</p>`;
  });
}
