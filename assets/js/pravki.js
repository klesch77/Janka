/* «Предложить правку» к записи. Таблицы приходов не меняются: правка уходит в отдельную таблицу
   «Янка — правки посетителей» (через Apps Script, адрес — window.JANKA_EDITS в firebase-config.js).
   Раз в месяц Claude разбирает новые правки; в основные таблицы вносится только то, что одобрил составитель.
   Кнопка ✎ — в строках таблиц (common.js: fixBtn / withFix); здесь — окно с полями записи. */
const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
const S = {
  title: L3('Предложить правку', 'Прапанаваць праўку', 'Suggest a correction'),
  lead: L3('Исправьте поля, где видите ошибку чтения, и напишите, на чём основана правка. Запись изменится после рассмотрения правки.',
    'Выпраўце палі, дзе бачыце памылку чытання, і напішыце, на чым грунтуецца праўка. Запіс зменіцца пасля разгляду праўкі.',
    'Correct the fields where you see a misreading and say what the correction is based on. The record will change once the correction has been reviewed.'),
  rec: L3('Запись', 'Запіс', 'Record'),
  more: L3('Другие поля записи', 'Іншыя палі запісу', 'Other fields of the record'),
  why: L3('На чём основана правка', 'На чым грунтуецца праўка', 'What the correction is based on'),
  whyPh: L3('Например: на скане, л. 12об, написано «Шавель», а не «Шамель». Или: это тот же человек, что в записи RUD-K-0123.',
    'Напрыклад: на скане, л. 12адв., напісана «Шавель», а не «Шамель». Або: гэта той жа чалавек, што ў запісе RUD-K-0123.',
    'For example: the scan, f. 12v, reads “Šavel”, not “Šamel”. Or: this is the same person as in record RUD-K-0123.'),
  anon: L3('Не указывать моё имя', 'Не пазначаць маё імя', 'Do not record my name'),
  send: L3('Отправить на проверку', 'Адправіць на праверку', 'Submit for review'),
  cancel: L3('Отмена', 'Адмена', 'Cancel'),
  none: L3('Исправьте хотя бы одно поле или опишите ошибку в комментарии.', 'Выпраўце хаця б адно поле або апішыце памылку ў каментары.', 'Change at least one field or describe the error in the comment.'),
  whyShort: L3('Напишите, на чём основана правка (хотя бы пару слов).', 'Напішыце, на чым грунтуецца праўка (хаця б пару слоў).', 'Please say what the correction is based on (a few words at least).'),
  thanks: L3('Спасибо! Правка отправлена. Запись изменится после рассмотрения.', 'Дзякуй! Праўка адпраўлена. Запіс зменіцца пасля разгляду.', 'Thank you! The correction has been sent. The record will change once it has been reviewed.'),
  verify: L3('Чтобы предлагать правки, подтвердите почту — ссылка в письме после регистрации (оно могло попасть в спам).', 'Каб прапаноўваць праўкі, пацвердзіце пошту — спасылка ў лісце пасля рэгістрацыі (ён мог трапіць у спам).', 'To suggest corrections, please confirm your email — the link is in the sign-up email (check spam).'),
  sendNext: L3('Отправить и к следующей', 'Адправіць і да наступнага', 'Submit and go to next'),
  prev: L3('предыдущая', 'папярэдні', 'previous'), next: L3('следующая', 'наступны', 'next'), of: L3('из', 'з', 'of'),
  leadT: (r) => L3(`Вы — ${rankName(r, sexOf(ctx.auth.currentUser))}: ваши правки вносятся в таблицу сразу (если в ячейке всё ещё прежнее значение). Обоснование — по желанию.`,
    `Вы — ${rankName(r, sexOf(ctx.auth.currentUser))}: вашы праўкі ўносяцца ў табліцу адразу (калі ў ячэйцы яшчэ ранейшае значэнне). Абгрунтаванне — па жаданні.`,
    `You are a ${rankName(r, sexOf(ctx.auth.currentUser))}: your corrections go into the table at once (if the cell still holds the old value). A reason is optional.`),
  titleT: L3('Правка записи', 'Праўка запісу', 'Edit record'), opt: L3('по желанию', 'па жаданні', 'optional'),
  applyNext: L3('Внести и к следующей', 'Унесці і да наступнага', 'Apply and go to next'), apply: L3('Внести', 'Унесці', 'Apply'),
  applied: L3('внесено в таблицу', 'унесена ў табліцу', 'entered in the table'),
  partly: (a, q) => L3(`внесено ${a}, на разбор ${q} (в ячейке уже другое или нет колонки)`, `унесена ${a}, на разбор ${q} (у ячэйцы ўжо іншае або няма калонкі)`, `${a} applied, ${q} sent for review (cell already changed or no such column)`),
  done: L3('Готово! Правка внесена.', 'Гатова! Праўка ўнесена.', 'Done! The correction has been entered.'),
  doneQ: L3('Правка отправлена на рассмотрение.', 'Праўка адпраўлена на разгляд.', 'The correction has been sent for review.'),
  sendingT: L3('Правка отправляется… Окно можно не закрывать: ответ таблицы иногда идёт до полуминуты.', 'Праўка адпраўляецца… Акно можна не закрываць: адказ табліцы часам ідзе да паўхвіліны.', 'Sending… The table sometimes takes up to half a minute to answer.'),
  addRec: L3('Добавить запись', 'Дадаць запіс', 'Add a record'), addSrc: L3('Добавить источник', 'Дадаць крыніцу', 'Add a source'),
  newT: L3('Новая запись', 'Новы запіс', 'New record'), newSrcT: L3('Новый источник', 'Новая крыніца', 'New source'),
  newLead: L3('Заполните поля как в источнике, без перевода и исправлений. Запись добавится в таблицу после рассмотрения (правки).', 'Запоўніце палі як у крыніцы, без перакладу і выпраўленняў. Запіс дададзецца ў табліцу пасля разгляду (праўкі).', 'Fill in the fields as in the source, without translating or correcting. The record is added to the table once it has been reviewed.'),
  newLeadT: (r) => L3(`Вы — ${rankName(r, sexOf(ctx.auth.currentUser))}: запись добавится в таблицу сразу. Поля — как в источнике, без перевода и исправлений.`, `Вы — ${rankName(r, sexOf(ctx.auth.currentUser))}: запіс дададзецца ў табліцу адразу. Палі — як у крыніцы, без перакладу і выпраўленняў.`, `You are a ${rankName(r, sexOf(ctx.auth.currentUser))}: the record goes into the table at once. Fields as in the source, without translating or correcting.`),
  need: (c) => L3(`Заполните обязательные поля: ${c}.`, `Запоўніце абавязковыя палі: ${c}.`, `Please fill in the required fields: ${c}.`),
  added: (id) => L3(`Готово! Запись добавлена${id ? ': ' + id : ''}.`, `Гатова! Запіс дададзены${id ? ': ' + id : ''}.`, `Done! The record has been added${id ? ': ' + id : ''}.`),
  addedQ: L3('Спасибо! Запись отправлена и добавится после рассмотрения.', 'Дзякуй! Запіс адпраўлены і дададзецца пасля разгляду.', 'Thank you! The record has been sent and will be added once reviewed.'),
  add: L3('Добавить', 'Дадаць', 'Add'), addSend: L3('Отправить на рассмотрение', 'Адправіць на разгляд', 'Submit for review'),
  sending: L3('отправляется…', 'адпраўляецца…', 'sending…'), sent: L3('отправлена', 'адпраўлена', 'sent'), retry: L3('повторить', 'паўтарыць', 'retry'),
  lastOnPage: L3('Это последняя запись на этой странице таблицы.', 'Гэта апошні запіс на гэтай старонцы табліцы.', 'This is the last record on this page of the table.'),
  delBtn: L3('✕ Удалить пустую запись', '✕ Выдаліць пусты запіс', '✕ Delete empty record'),
  delTip: L3('В записи нет ничего, кроме служебных полей (лист, год, дата). Держатели удаляют сразу, остальным — на рассмотрение.', 'У запісе няма нічога, акрамя службовых палёў (аркуш, год, дата). Трымальнікі выдаляюць адразу, астатнім — на разгляд.', 'The record has nothing but service fields (folio, year, date). Holders delete at once; others go to review.'),
  delNo: L3('Удалить можно только пустую запись — сначала очистите в ней все поля', 'Выдаліць можна толькі пусты запіс — спачатку ачысціце ў ім усе палі', 'Only an empty record can be deleted — clear all its fields first'),
  delSure: L3('Удалить эту пустую запись? Её можно будет вернуть только через великого князя.', 'Выдаліць гэты пусты запіс? Вярнуць яго можна будзе толькі праз вялікага князя.', 'Delete this empty record? Only the Grand Duke can restore it.'),
  okBtn: L3('✓ Проверено по скану — правок нет', '✓ Праверана па скане — правак няма', '✓ Checked against the scan — no corrections'),
  okTip: L3('Запись сверена со сканом и верна. В поле «На чём основана правка» можно написать, где проверяли (лист, кадр).', 'Запіс звераны са сканам і правільны. У полі «На чым грунтуецца праўка» можна напісаць, дзе правяралі (аркуш, кадр).', 'The record matches the scan. You may note where you checked (folio, frame) in the reason field.'),
  okChg: L3('Вы изменили поля — тогда это правка: нажмите «Отправить».', 'Вы змянілі палі — тады гэта праўка: націсніце «Адправіць».', 'You have changed fields, so this is a correction: press Submit.'),
  okSent: L3('Отметка отправлена на рассмотрение.', 'Адзнака адпраўлена на разгляд.', 'The check has been sent for review.'),
  okDone: L3('Готово! Запись отмечена как проверенная.', 'Гатова! Запіс адзначаны як правераны.', 'Done! The record is marked as checked.'),
  err: L3('Не получилось отправить. Попробуйте ещё раз.', 'Не атрымалася адправіць. Паспрабуйце яшчэ раз.', 'Could not submit. Please try again.'),
};
const HIDE = /^(ID|ID документа|Проверено|Место \(id\)|Приход из \(id\)|Приход в \(id\)|Год|Ревизия|Примечание|Искомые фамилии)$/;   /* + рабочие колонки автора не показываются */   /* служебные колонки не правятся */
/* пустая запись (06.12.2026): заполнены только служебные поля — её можно удалить (сервер проверяет то же, DEL_META) */
const DEL_META = /^(ID|№|лист|листы|кадр|кадры|страниц|год|дата|пол|проверено|источник|документ|ссылка|примечание)/i;
const isEmptyRec = (row) => !Object.keys(row).some((c) => c && !DEL_META.test(c.trim()) && String(row[c] || '').trim());
const PRIVATE = /примечан|искомые|пометк|коммент|статус сверки|сопоставлен|сходится/i;   /* рабочие колонки автора не показываются посетителю */
let ctx;

(async function () {
  if (!window.JANKA_EDITS) return;
  ctx = await window.JankaReady;
  if (!ctx) return;
  document.addEventListener('click', (e) => { const b = e.target.closest('.fix[data-fix]'); if (b) { e.preventDefault(); openDialog(+b.dataset.fix); }
    const a = e.target.closest('.add-rec[data-tpl]'); if (a) { e.preventDefault(); openAdd(+a.dataset.tpl); } });
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(addButtons, 300); }).observe(document.body, { childList: true, subtree: true }); addButtons();
  document.body.classList.add('can-fix');
})();

function targetId() {
  const q = new URLSearchParams(location.search);
  return q.get('p') ? 'p:' + q.get('p') : q.get('v') ? 'v:' + q.get('v') : '';
}
/* Поток правок: окно не закрывается — после «Отправить» сразу открывается следующая запись таблицы;
   отправка идёт в фоне, обоснование и «не указывать имя» переносятся на следующую запись. */
let lastWhy = '', lastAnon = false, sentN = 0;
/* роль (составитель / доверенный) — из ответа сервера, который кошелёк кладёт в sessionStorage */
/* правит сразу: великий князь — везде, староста — в своём уезде, шляхтич — там, где он дедич (сервер проверяет то же самое) */
let UZ = null, knownRole = ''; loadUezd().then((d) => { UZ = d; });
/* звание могло быть ещё не загружено в этой вкладке (кошелёк не открывали) — тогда спросить у сервера и перерисовать окно, пока в нём ничего не меняли */
let meAsk = null;
function roleSoon() { return meAsk || (meAsk = Promise.all([window.JankaMe ? window.JankaMe().catch(() => null) : null, loadUezd().then((d) => { UZ = d; })]).then(() => myRole())); }
function myRole() { try { if (knownRole) return knownRole === 'ok' ? myRank() : knownRole; const u = ctx.auth.currentUser, c = JSON.parse(sessionStorage.getItem('janka-me-' + u.uid) || 'null'), m = c && c.m; if (!m) return '';
  /* документ (02.12.2026): владелец документа (кто прислал индекс) и держатель любого из его мест правят сразу — сервер проверяет то же */
  const D = window.JankaDocInfo || {};
  if (holds(m, targetId(), UZ) || (D.owners || []).includes(u.uid) || (D.places || []).some((t) => holds(m, t, UZ))) return m.rank || 'крестьянин';
  return ''; } catch (e) { return ''; } }
function myRank() { try { const c = JSON.parse(sessionStorage.getItem('janka-me-' + ctx.auth.currentUser.uid) || 'null'); return (c && c.m && c.m.rank) || 'крестьянин'; } catch (e) { return 'крестьянин'; } }
const btns = () => [...document.querySelectorAll('.fix[data-fix]')];
function mark(i) {
  document.querySelectorAll('tr.fixing').forEach((x) => x.classList.remove('fixing'));
  const b = document.querySelector(`.fix[data-fix="${i}"]`), tr = b && b.closest('tr');
  if (tr) { tr.classList.add('fixing'); tr.scrollIntoView({ block: 'nearest' }); }
}
function send(payload, id, log, onApplied, onDone) {
  const li = document.createElement('li'); li.textContent = `${id} — ${S.sending}`; log.prepend(li);
  const go = () => ctx.auth.currentUser.getIdToken().then((token) => fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token }, payload)) }))
    .then((r) => r.json()).then((a) => { if (!a.ok) throw new Error(a.err); li.className = 'ok'; sentN++;
      if (a.applied) try { sessionStorage.removeItem('janka-okrecs2'); } catch (e) {}   /* правка поверх запасной копии видна после перезагрузки */
      if (a.applied && !a.queued) { li.textContent = `✓ ${id} — ${S.applied}`; if (onApplied) onApplied(); }
      else if (a.applied) li.textContent = `✓ ${id} — ${S.partly(a.applied, a.queued)}`;
      else li.textContent = `✓ ${id} — ${S.sent}`;
      if (a.applied && !a.queued) knownRole = knownRole || 'ok';   /* сервер внёс сразу — дальше окно не говорит о рассмотрении */
      if (onDone) onDone(a); })
    .catch(() => { if (onDone) onDone(null); li.className = 'bad'; li.innerHTML = `✗ ${esc(id)} — ${esc(S.err)} <button type="button" class="linkbtn">${esc(S.retry)}</button>`; li.querySelector('button').onclick = () => { li.className = ''; li.textContent = `${id} — ${S.sending}`; go(); }; });
  go();
}
/* «Где смотреть» (решение автора 03.12.2026): дело, лист (кадр) и ссылка на сканы — из записи и источников страницы
   (window.JankaSources: prihod.js / dokument.js / derevnja.js); чего нет в источниках — «не указано», не выдумывать.
   Уходит с правкой (src), разбирающий видит, где смотреть оригинал. */
function srcOf(row) {
  const g = (...k) => { for (const x of k) { const v = String(row[x] || '').trim(); if (v) return v; } return ''; };
  let list = g('Лист', 'Листы', 'Лист / кадр', 'Лист (кадр)', 'Страница'), kadr = g('Кадр');
  const lm = /(?:^|[\s,])(?:л|арк|f)\.\s*(.+)$/i.exec(list); if (lm) list = lm[1].trim();   /* «ЗГАМол 393-2-35, л. 2» → «2»: дело и так в строке */
  const y = +(g('Год') || g('Дата', 'Дата крещения').slice(0, 4)) || 0;
  const S_ = (window.JankaSources || []).map((x) => ({ code: x.code || (x.row && x.row['Архив, шифр']) || '', link: x.link || '', years: String(x.years || '') }));
  const inY = (x) => { const m = x.years.match(/(\d{4})(?:\D+(\d{4}))?/); return m && y >= +m[1] && y <= +(m[2] || m[1]); };
  const src = (y && S_.find(inY)) || (S_.length === 1 ? S_[0] : null) || S_.find((x) => x.code) || {};
  const fs = /^[0-9A-Z]{4}-[0-9A-Z]{3,4}-[0-9A-Z]{3,4}$/.test(kadr) ? 'https://www.familysearch.org/ark:/61903/3:1:' + kadr : '';   /* кадр FamilySearch — сразу на скан */
  { const m = /^(\d+[а-я]?)\s*:\s*(.+)$/i.exec(list), d = /д\.\s*(\d+[а-я]?)\s*$/i.exec(src.code || ''); if (m && d && m[1] === d[1]) list = m[2].trim(); }   /* «1312: 4об» при д. 1312 → «4об» */
  return { delo: src.code || '', list, kadr, kadrLink: fs, link: /^https?:/.test(src.link || '') ? src.link : '' };
}
const srcText = (x) => [x.delo || L3('дело не указано', 'справа не пазначана', 'file not given'), x.list ? L3('л. ', 'арк. ', 'f. ') + x.list : L3('лист не указан', 'аркуш не пазначаны', 'folio not given'), x.kadr ? L3('кадр ', 'кадр ', 'frame ') + x.kadr : '', x.kadrLink || x.link].filter(Boolean).join(' · ');
/* в форме: дело — ссылка на источник (сканы дела), кадр — ссылка на сам скан, если они есть */
const srcLine = (x) => { const a = (u, t) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>` : esc(t));
  return [a(x.link, x.delo || L3('дело не указано', 'справа не пазначана', 'file not given')), esc(x.list ? L3('л. ', 'арк. ', 'f. ') + x.list : L3('лист не указан', 'аркуш не пазначаны', 'folio not given')),
    x.kadr ? a(x.kadrLink, L3('кадр ', 'кадр ', 'frame ') + x.kadr) : ''].filter(Boolean).join(' · '); };

window.JankaSrcLine = (row) => (row ? srcLine(srcOf(row)) : '');   /* для карточек разбора на странице места (razbor.js) */

function openDialog(i) {
  const rec = (window.JankaRecs || { list: [] }).list[i];
  if (!rec) return;
  if (!ctx.auth.currentUser) return window.JankaLogin();
  let d = document.getElementById('fix-dlg');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'fix-dlg'; d.className = 'acct-dlg mem-dlg fix-dlg';
    d.innerHTML = '<div class="fix-body"></div><ul class="fix-log" aria-live="polite"></ul>';
    d.addEventListener('close', () => document.querySelectorAll('tr.fixing').forEach((x) => x.classList.remove('fixing')));
    document.body.appendChild(d);
  }
  const body = d.querySelector('.fix-body'), log = d.querySelector('.fix-log');
  const u = ctx.auth.currentUser, row = rec.row, role = myRole();
  const all = btns(), pos = all.findIndex((b) => b.dataset.fix === String(i));
  const prev = pos > 0 ? +all[pos - 1].dataset.fix : null, next = pos >= 0 && pos < all.length - 1 ? +all[pos + 1].dataset.fix : null;
  const cols = Object.keys(row).filter((c) => c && !HIDE.test(c) && !PRIVATE.test(c));
  const filled = cols.filter((c) => String(row[c] || '').trim()), empty = cols.filter((c) => !String(row[c] || '').trim());
  const field = (c) => { const v = String(row[c] || ''); const long = v.length > 60;
    return `<label class="fix-f"><span>${esc(c)}</span>${long ? `<textarea rows="2" data-col="${esc(c)}">${esc(v)}</textarea>` : `<input data-col="${esc(c)}" value="${esc(v)}">`}</label>`; };
  const h1 = document.querySelector('h1'), title = h1 ? h1.textContent.trim() : '';
  body.innerHTML = `<button type="button" class="al-x" aria-label="${esc(S.cancel)}">×</button><h2>${esc(role ? S.titleT : S.title)}</h2>
    ${sentN ? '' : `<p class="mem-lead">${esc(role ? S.leadT(role) : S.lead)}</p>`}
    <div class="fix-nav"><button type="button" class="linkbtn" data-go="${prev ?? ''}"${prev === null ? ' disabled' : ''}>← ${esc(S.prev)}</button>
      <span class="fix-rec">${/^ИСТ-/.test(row.ID) ? `${esc(L3('Источник', 'Крыніца', 'Source'))} <b>${esc(row.ID.replace(/^.*-/, ''))}</b>` : `${esc(S.rec)} <b>${esc(row.ID)}</b>`} · ${esc(rec.sheet || '')}${pos >= 0 ? ` · ${pos + 1} ${esc(S.of)} ${all.length}` : ''}</span>
      <button type="button" class="linkbtn" data-go="${next ?? ''}"${next === null ? ' disabled' : ''}>${esc(S.next)} →</button></div>
    ${/^ИСТ-/.test(row.ID) ? '' : (() => { const x = srcOf(row); return `<p class="fix-src">${esc(L3('Где смотреть', 'Дзе глядзець', 'Where to look'))}: ${srcLine(x)}</p>`; })()}
    ${u.emailVerified ? `<form class="mem-form">
      <div class="fix-grid">${filled.map(field).join('')}</div>
      ${empty.length ? `<details class="fix-more"><summary>${esc(S.more)} (${empty.length})</summary><div class="fix-grid">${empty.map(field).join('')}</div></details>` : ''}
      <label class="fix-why">${esc(S.why)}${role ? ` <small>(${esc(S.opt)})</small>` : ''}<textarea name="why" rows="2" maxlength="2000" placeholder="${esc(S.whyPh)}">${esc(lastWhy)}</textarea></label>
      <label class="chk"><input type="checkbox" name="anon"${lastAnon ? ' checked' : ''}> ${esc(S.anon)}${u.displayName ? ` <small>(${esc(u.displayName)})</small>` : ''}</label>
      <p class="al-msg" role="status"></p>
      <div class="mem-btns"><button type="submit" class="al-main">${esc(role ? (next === null ? S.apply : S.applyNext) : (next === null ? S.send : S.sendNext))}</button><span class="fix-key">Ctrl+Enter</span>
        ${/^ИСТ-/.test(row.ID) ? '' : `<button type="button" class="linkbtn fix-ok" data-ok title="${esc(S.okTip)}">${esc(S.okBtn)}</button>`}
        ${/^ИСТ-/.test(row.ID) ? '' : isEmptyRec(row) ? `<button type="button" class="linkbtn danger fix-del" data-del title="${esc(S.delTip)}">${esc(S.delBtn)}</button>`
          : `<button type="button" class="linkbtn fix-del off" aria-disabled="true" title="${esc(S.delNo)}">${esc(S.delBtn)}</button>`}</div>
    </form>` : `<p class="al-msg">${esc(S.verify)}</p>`}`;
  body.querySelector('.al-x').addEventListener('click', () => d.close());
  body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.go !== '') openDialog(+b.dataset.go); }));
  if (!d.open) d.showModal();
  mark(i);
  const f = body.querySelector('form'); if (!f) return;
  if (!role) roleSoon().then((r) => { if (r && d.open && body.contains(f) && !f.querySelector('.chg') && !f.why.value.trim().replace(lastWhy, '')) openDialog(i); });
  const msg = body.querySelector('.al-msg');
  f.querySelectorAll('[data-col]').forEach((x) => x.addEventListener('input', () => x.classList.toggle('chg', x.value.trim() !== String(row[x.dataset.col] || '').trim())));
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.requestSubmit(); } });
  const first = f.querySelector('[data-col]'); if (first) first.focus({ preventScroll: true });
  const go = (check, del) => {
    const changes = [...f.querySelectorAll('[data-col]')].map((x) => ({ col: x.dataset.col, old: String(row[x.dataset.col] || ''), new: x.value.trim() }))
      .filter((c) => c.new !== c.old.trim()).slice(0, 30);
    const why = f.why.value.trim();
    if (check && changes.length) { msg.textContent = S.okChg; return; }
    if (del && !confirm(S.delSure)) return;   /* отметка — только без изменений полей */
    if (!check && !del && !changes.length && why.length < 10) { msg.textContent = S.none; return; }
    if (!check && !del && !role && why.length < 5) { msg.textContent = S.whyShort; f.why.focus(); return; }
    lastWhy = why; lastAnon = f.anon.checked;
    send({ target: targetId(), doc: window.JankaDoc || '', over: rec.over ? 1 : 0, page: location.href.slice(0, 300), title: title.slice(0, 150), recId: String(row.ID), sheet: rec.sheet || '', sheetId: rec.sheetId ? `https://docs.google.com/spreadsheets/d/${rec.sheetId}/edit` : '',
      changes: check || del ? [] : changes, check: check ? 1 : 0, del: del ? 1 : 0, comment: why, anon: f.anon.checked, name: u.displayName || '', lang: LANG, src: /^ИСТ-/.test(row.ID) ? '' : srcText(srcOf(row)).slice(0, 300) }, String(row.ID), log,
      () => { if (del) { const tr = document.querySelector(`[data-fix="${i}"]`); const t = tr && tr.closest('tr'); if (t) t.remove(); return; } changes.forEach((c) => { row[c.col] = c.new; }); },
      next === null ? (a) => { const p = body.querySelector('.fix-end'); if (!p) return;
        if (!a) p.textContent = S.err; else if (check) p.textContent = a.applied ? S.okDone : S.okSent;
        else if (a.applied && !a.queued) p.textContent = S.done; else if (a.applied) p.textContent = S.partly(a.applied, a.queued); else p.textContent = role ? S.doneQ : S.thanks; } : null);
    sentN = sentN || 1;
    if (next !== null) openDialog(next);
    else f.outerHTML = `<p class="al-msg ok fix-end">${esc(S.sendingT)}</p><p class="mem-none">${esc(S.lastOnPage)}</p>`;   /* итог — по ответу сервера: «внесена» или «на рассмотрении» */
  };
  f.addEventListener('submit', (ev) => { ev.preventDefault(); go(false); });
  const okB = f.querySelector('[data-ok]'); if (okB) okB.addEventListener('click', () => go(true));
  const dlB = f.querySelector('[data-del]'); if (dlB) dlB.addEventListener('click', () => go(false, true));
}

/* ---------- новая запись / новый источник в имеющейся таблице (решение автора 02.12.2026) ----------
   Кнопка под каждой таблицей с ✎, у которой есть Google-таблица (не «поверх запасной копии»). Права — как у правки:
   владелец документа, дедич, калятар, державца, староста, великий князь добавляют сразу, остальные — на рассмотрение.
   У записи обязательны лист, имя, фамилия и место — те из них, что есть среди колонок листа. */
const NEED = [/^(лист|листы|кадр|страниц)/i, /^(имя|умерш|жених$|невеста$)/i, /^фамилия/i, /(населённый пункт|деревня|^место$|откуда)/i];
const NEED_SRC = [/^документ/i];
function addButtons() {
  const L = (window.JankaRecs || { list: [] }).list, seen = {};
  L.forEach((r, i) => {
    if (!r || !r.sheetId || r.over || !r.sheet) return;
    const k = r.sheetId + '|' + r.sheet; if (seen[k]) return;
    const b = document.querySelector(`.fix[data-fix="${i}"]`), tb = b && b.closest('table'); if (!tb) return;
    seen[k] = 1;
    const box = tb.parentElement && /wrap|scroll/.test(tb.parentElement.className) ? tb.parentElement : tb;
    const nx = box.nextElementSibling, inFoot = nx && nx.classList.contains('rec-foot') && nx.querySelector('.add-rec-row');   /* строка под таблицей вместе со «Скачать» (common.js) */
    if (inFoot) { inFoot.querySelector('.add-rec').dataset.tpl = i; return; }
    if (nx && nx.classList.contains('add-rec-row')) { nx.querySelector('.add-rec').dataset.tpl = i; return; }
    const p = document.createElement('p'); p.className = 'add-rec-row';
    p.innerHTML = `<button type="button" class="linkbtn add-rec" data-tpl="${i}">＋ ${esc(r.sheet === 'Источники' ? S.addSrc : S.addRec)}</button>`;
    if (nx && nx.classList.contains('rec-foot')) nx.prepend(p); else box.after(p);
  });
}
function openAdd(ti) {
  const tpl = (window.JankaRecs || { list: [] }).list[ti];
  if (!tpl) return;
  if (!ctx.auth.currentUser) return window.JankaLogin();
  let d = document.getElementById('fix-dlg');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'fix-dlg'; d.className = 'acct-dlg mem-dlg fix-dlg';
    d.innerHTML = '<div class="fix-body"></div><ul class="fix-log" aria-live="polite"></ul>';
    document.body.appendChild(d);
  }
  const body = d.querySelector('.fix-body'), log = d.querySelector('.fix-log');
  const u = ctx.auth.currentUser, row = tpl.row, role = myRole(), isSrc = tpl.sheet === 'Источники';
  /* «Документ» и «Дело» — чья это строка в общей таблице (Анищенко, переходы): берутся как у соседних записей и не правятся */
  const KEEP = isSrc ? /^ID документа$/ : /^(Документ|Дело)$/;   /* у источника общей таблицы — номер его документа (ANI-0001) */
  const cols = Object.keys(row).filter((c) => c && !HIDE.test(c) && !PRIVATE.test(c) && !KEEP.test(c));
  const need = (isSrc ? NEED_SRC : NEED).map((re) => cols.find((c) => re.test(c) && !/погребен|\(id\)/i.test(c))).filter(Boolean);
  /* на странице деревни место подставляется как у соседних записей этой таблицы (написание источника) */
  const plc = !isSrc && /^v:/.test(targetId()) ? cols.find((c) => NEED[3].test(c) && !/погребен|\(id\)|откуда/i.test(c)) : '';
  const field = (c) => `<label class="fix-f"><span>${esc(c)}${need.includes(c) ? ' <b class="req">*</b>' : ''}</span><input data-col="${esc(c)}" value="${c === plc ? esc(String(row[c] || '')) : ''}"></label>`;
  const h1 = document.querySelector('h1'), title = h1 ? h1.textContent.trim() : '';
  body.innerHTML = `<button type="button" class="al-x" aria-label="${esc(S.cancel)}">×</button><h2>${esc(isSrc ? S.newSrcT : S.newT)}</h2>
    <p class="mem-lead">${esc(role ? S.newLeadT(role) : S.newLead)}</p>
    <p class="fix-rec">${esc(tpl.sheet)}</p>
    ${u.emailVerified ? `<form class="mem-form">
      <div class="fix-grid">${cols.map(field).join('')}</div>
      <label class="fix-why">${esc(S.why)}${role ? ` <small>(${esc(S.opt)})</small>` : ''}<textarea name="why" rows="2" maxlength="2000">${esc(lastWhy)}</textarea></label>
      <label class="chk"><input type="checkbox" name="anon"${lastAnon ? ' checked' : ''}> ${esc(S.anon)}${u.displayName ? ` <small>(${esc(u.displayName)})</small>` : ''}</label>
      <p class="al-msg" role="status"></p>
      <div class="mem-btns"><button type="submit" class="al-main">${esc(role ? S.add : S.addSend)}</button><span class="fix-key">Ctrl+Enter</span></div>
    </form>` : `<p class="al-msg">${esc(S.verify)}</p>`}`;
  body.querySelector('.al-x').addEventListener('click', () => d.close());
  if (!d.open) d.showModal();
  const f = body.querySelector('form'); if (!f) return;
  const msg = body.querySelector('.al-msg');
  if (!role) roleSoon().then((r) => { if (r && d.open && body.contains(f) && ![...f.querySelectorAll('[data-col]')].some((x) => x.value.trim())) openAdd(ti); });
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.requestSubmit(); } });
  const first = f.querySelector('[data-col]'); if (first) first.focus({ preventScroll: true });
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const val = (c) => (f.querySelector(`[data-col="${CSS.escape(c)}"]`) || {}).value || '';
    const miss = need.filter((c) => !val(c).trim());
    f.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('bad', miss.includes(x.dataset.col)));
    if (miss.length) { msg.textContent = S.need(miss.join(', ')); return; }
    const why = f.why.value.trim();
    if (!role && why.length < 5) { msg.textContent = S.whyShort; f.why.focus(); return; }
    const changes = cols.map((c) => ({ col: c, old: '', new: val(c).trim() })).filter((c) => c.new);
    /* ревизия: «Ревизия» и «Год» служебные (окно их не показывает) — те же, что у остальных записей листа */
    if (!isSrc && 'Место (id)' in row && /^v:/.test(targetId())) changes.push({ col: 'Место (id)', old: '', new: targetId().slice(2) });   /* дела о переходе: запись видна на странице деревни по id места */
    Object.keys(row).filter((c) => KEEP.test(c) && String(row[c] || '').trim()).forEach((c) => changes.push({ col: c, old: '', new: String(row[c]).trim() }));
    if ('Ревизия' in row || ('Документ' in row && 'Год' in row)) ['Ревизия', 'Год'].forEach((c) => { if (c in row && String(row[c] || '').trim()) changes.push({ col: c, old: '', new: String(row[c]).trim() }); });
    lastWhy = why; lastAnon = f.anon.checked;
    f.outerHTML = `<p class="al-msg ok fix-end">${esc(S.sendingT)}</p>`;
    send({ add: 1, target: targetId(), doc: window.JankaDoc || '', page: location.href.slice(0, 300), title: title.slice(0, 150), recId: 'новая запись', tplId: isSrc ? '' : String(row.ID || ''), sheet: tpl.sheet, sheetId: `https://docs.google.com/spreadsheets/d/${tpl.sheetId}/edit`,
      changes: changes.slice(0, 30), comment: why, anon: lastAnon, name: u.displayName || '', lang: LANG }, isSrc ? S.newSrcT : S.newT, log, null,
      (a) => { const p = body.querySelector('.fix-end'); if (!p) return; p.textContent = !a ? S.err : a.applied ? S.added(a.id) : S.addedQ; });
  });
}
