/* Сервер сайта «Янка | Janka» при таблице «Янка — правки посетителей»: правки, кошельки, доступ.
   Скрипт привязан к этой таблице (Extensions → Apps Script). Обновление кода: вставить, Save, затем
   Deploy → Manage deployments → ✎ (Edit) → Version: New version → Deploy (адрес …/exec не меняется).
   Основные таблицы приходов скрипт не трогает. Всё — только для вошедших на сайт с подтверждённой почтой.

   Сословия (лист «Люди», колонка F): «великий князь» (составитель), «староста» (держит уезд), «державца» (держит волость, w:<id>), «шляхтич» (дедич деревень
   и храмов); пусто — крестьянин. Назначает великий князь на странице «Управление». Владения — колонка G:
   «p:<приход>, v:<место>» у шляхтича, «u:<уезд>» у старосты (уезд храма или места — data/uezd-map.json сайта).
   Правки великого князя (везде), старосты (в своём уезде) и шляхтича (там, где он дедич) скрипт вносит в таблицу записи сразу
   (лист, строка по ID, колонка по названию; только если в ячейке всё ещё «Было»), статус «внесено». Если внести
   нельзя (нет такого ID/колонки, значение уже другое) — правка остаётся «новой» с пояснением, как у всех.
   Остальные — «крестьянин», их правки идут на разбор.
   Разбор: дедич видит в аккаунте новые чужие правки своих деревень и храмов (action queue) и вносит, отклоняет или
   передаёт их составителю (action review); староста — в своём уезде, великий князь — все. Кто разобрал — колонка O «Рассмотрел (UID)» листа «Правки».
   За каждые 10 внесённых или отклонённых им правок дедичу — «за 10 разборов» грошей (лист «Цены», по умолчанию 1);
   в этот же счёт идут подтверждённые и удалённые им воспоминания (лист «Воспоминания», действие mem).
   Листы: «Правки» (приём правок), «Операции» (ручные начисления/списания в грошах: деньги, материалы, работа),
   «Доступ» (покупки: «всё» до даты или «p:<храм>» / «v:<место>» навсегда), «Цены», «Люди» (кто заходил).
   Деньги сайта: 1 злотый = 30 грошей, 1 таллер = 8 злотых = 240 грошей.
   Баланс = внесённые правки × «за правку» + ⌊разобранные / 10⌋ × «за 10 разборов» + сумма «Операций» − сумма «Доступа». */
const API_KEY = 'AIzaSyCVMWVxnbK3tp2t93Sx1rJW3I_VGOvt8Po';   // ключ Firebase сайта (не секретный)
const PER_HOUR = 40;                                          // не больше 40 правок в час от одного человека
/* часовой пояс сайта (решение автора 03.12.2026: «весь сайт по CET») — даты в ответах: вести, галочки правок, скарбовая книга, «на сайте с» */
const SITE_TZ = 'Europe/Belgrade';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'owners') return out(owners());
    if (d.action === 'person') return out(person(d));
    if (d.action === 'vesti') return out(vesti());
    if (d.action === 'okrecs') return out(okRecs());                        // записи с внесёнными правками — галочка на сайте, открыто                          // «Возный оглашает»: кто чем пожалован — открыто, без входа                       // карточка человека по UID (подпись «Индекс прислал») — открыто, без входа                       // кто дедич какой деревни или храма — открыто, без входа
    if (d.action === 'rating') return out(rating());   // «Статут»: первые по правкам, строкам и богатству — без чисел, открыто (01.12.2026)
    if (d.action === 'sverka') return out(sverka(d));
    if (d.action === 'verifyAsk') return out(verifyAsk(d));   // «Не приходит письмо?» — просьба подтвердить почту вручную (06.12.2026), открыто
    if (d.action === 'byTag') return out(byTag(d));     // письмо по @тегу: по тегу — UID и имя, больше ничего (открыто)   // сверка со своим сервером (03.12.2026): только робот janka-server, только чтение
    const u = checkUser(d.token);
    if (!u) return out({ ok: false, err: 'auth' });
    const act = d.action || 'edit';
    if (act === 'edit') return out(addEdit(d, u));
    if (act === 'me') { seen(u, d.sex); try { tagsFill(u.localId); } catch (e) { console.warn('tags', e); } MEMO = {}; try { pendApply(u); } catch (e) { console.warn('pend', e); } return out(me(u)); }
    if (act === 'buy') return out(buy(d, u));
    if (act === 'kupitTablicu') return out(kupitTablicu(d, u));   // платная таблица (05.12.2026)
    if (act === 'setTag') return out(setTag(d, u));
    if (act === 'welcome') return out(welcome(d, u));   // окно «Вітаем у гэтым свеце»: наследство 1–9 грошей, тег, имя, пол, картинка (03.12.2026)
    if (act === 'noRating') return out(noRating(d, u));
    if (act === 'appointInfo') return out(appointInfo(u));   // староста: кто держит что в его уезде (01.12.2026)
    if (act === 'appoint') return out(appoint(d, u));          // староста назначает дедичей, калятаров и державцев в своём уезде   // отказ от рейтинга «Первые в Державе» (01.12.2026)
    if (act === 'notify') return out(notify(d, u));
    if (act === 'queue') return out(queue(u));
    if (act === 'place') return out(placeEdit(d, u));
    if (act === 'placeReview') return out(placeReview(d, u));
    if (act === 'review') return out(review(d, u));
    if (act === 'mem') return out(memReview(d, u));
    if (act === 'claim') return out(claim(d, u));
    if (act === 'osmAdd') return out(osmAdd(d, u));
    if (act === 'osmPlace') return out(osmPlace(d, u));
    if (act === 'sostavEdit') return out(sostavEdit(d, u));
    if (act === 'volostEdit') return out(volostEdit(d, u));   // состав волостей — державца/староста (01.12.2026)
    if (act === 'volostNew') return out(volostNew(d, u));
    if (act === 'vest') {   // своя весть Возного (текст на трёх языках, «Что» — страница сайта) — только великий князь (03.12.2026)
      if (rank(u.localId) !== GK) return out({ ok: false, err: 'forbidden' });
      if (d.list) {   /* «Вести Возного» в «Управлении» (04.12.2026): последние 200 строк, и скрытые тоже — с номером строки */
        const P = {}; rows('Люди').forEach((r) => { P[String(r[0])] = String(r[1] || '').slice(0, 80); });
        const v = vestiSheet().getDataRange().getValues(), list = [];
        for (let i = v.length - 1; i >= 1 && list.length < 200; i--) { const r = v[i];
          list.push({ n: i + 1, date: r[0] instanceof Date ? Utilities.formatDate(r[0], SITE_TZ, "yyyy-MM-dd'T'HH:mm:ssXXX") : String(r[0]).slice(0, 19),
            kind: String(r[1]).trim(), name: P[String(r[2])] || '', what: String(r[3] || '').slice(0, 400), ru: String(r[4] || '').slice(0, 300), hidden: String(r[7]).trim() === 'нет' }); }
        return out({ ok: true, list });
      }
      if (d.row) {   /* скрыть / вернуть одну строку «Вестей» по номеру: {row: N, show: 0|1} */
        const sh = vestiSheet(), n = Math.floor(+d.row);
        if (!(n >= 2 && n <= sh.getLastRow())) return out({ ok: false, err: 'data' });
        sh.getRange(n, 8).setValue(d.show ? '' : 'нет');
        try { CacheService.getScriptCache().remove('vesti'); } catch (e) {}
        return out({ ok: true, n, hidden: !d.show });
      }
      if (d.hide && typeof d.hide === 'object') {   /* скрыть (или вернуть, show:1) вести человека за промежуток времени — пометка «нет» в «Показывать», ничего не удаляется (04.12.2026):
           {hide: {uid, kind: 'land'|'rank'|'text'|'' (все), from: ISO, to: ISO, show: 0|1}} */
        const H = d.hide, uid = s(H.uid, 60), kind = s(H.kind, 10).trim(), from = Date.parse(H.from), to = Date.parse(H.to), show = !!H.show;
        if (!uid || !(from > 0) || !(to >= from)) return out({ ok: false, err: 'data' });
        const sh = vestiSheet(), v = sh.getDataRange().getValues(); let n = 0;
        for (let i = 1; i < v.length; i++) { const r = v[i], t = r[0] instanceof Date ? r[0].getTime() : Date.parse(String(r[0]));
          if (String(r[2]) !== uid || (kind && String(r[1]).trim() !== kind) || !(t >= from && t <= to)) continue;
          if ((String(r[7]).trim() === 'нет') === !show) continue;
          sh.getRange(i + 1, 8).setValue(show ? '' : 'нет'); n++; }
        try { CacheService.getScriptCache().remove('vesti'); } catch (e) {}
        return out({ ok: true, [show ? 'shown' : 'hidden']: n });
      }
      if (d.dedupe) {   /* повторные вести о владениях (тот же человек, то же «Что», в пределах суток) — пометка «нет» в «Показывать»; ничего не удаляется */
        const sh = vestiSheet(), v = sh.getDataRange().getValues(), seenV = {}; let n = 0;
        for (let i = 1; i < v.length; i++) { const r = v[i]; if (String(r[1]).trim() !== 'land' || String(r[7]).trim() === 'нет') continue;
          const k = String(r[2]) + '|' + String(r[3]).split(',').map((x) => toV(x.trim())).sort().join(','), t =   /* o:<OSM> и v:<адрес сайта> — одно место */ r[0] instanceof Date ? r[0].getTime() : 0;
          if (seenV[k] !== undefined && Math.abs(t - seenV[k]) < 864e5) { sh.getRange(i + 1, 8).setValue('нет'); n++; } else seenV[k] = t; }
        try { CacheService.getScriptCache().remove('vesti'); } catch (e) {}
        return out({ ok: true, hidden: n });
      }
      const ru = s(d.ru, 600).trim(); if (!ru) return out({ ok: false, err: 'data' });
      const what = s(d.what, 60).trim(); if (what && !/^[a-z][a-z-]*(#[a-z-]+)?$/.test(what)) return out({ ok: false, err: 'data' });
      append('Вести', [[new Date(), 'text', u.localId, what, ru, s(d.be, 600).trim(), s(d.en, 600).trim(), '']]);
      try { CacheService.getScriptCache().remove('vesti'); } catch (e) {}
      return out({ ok: true });
    }
    if (act === 'admin' || act === 'setRank' || act === 'credit' || act === 'setLands' || act === 'claimReview' || act === 'verifyEmail' || act === 'verifyAsks' || act === 'verifyAskHide' || act === 'dedichy') {          // «Управление» — только князь
      if (rank(u.localId) !== GK) return out({ ok: false, err: 'forbidden' });
      if (act === 'dedichy') return out(dedichySync());
      if (act === 'verifyEmail') { const r = verifyEmail(d); if (r.ok) verifyAskMark(d.email, 'подтверждено'); return out(r); }
      if (act === 'verifyAsks') return out({ ok: true, list: verifyAskList() });
      if (act === 'verifyAskHide') { verifyAskMark(d.email, 'скрыто'); return out({ ok: true, list: verifyAskList() }); }
      if (act === 'claimReview') return out(claimReview(d, u));
      if (act === 'setRank') return out(setRank(d));
      if (act === 'credit') return out(credit(d, u));
      if (act === 'setLands') return out(setLands(d));
      return out(admin());
    }
    return out({ ok: false, err: 'action' });
  } catch (err) { console.error(err); return out({ ok: false, err: 'server', msg: String(err && err.message || err).slice(0, 300) }); }   // msg — чтобы видеть причину на сайте
}

const ss = () => SpreadsheetApp.getActive();
/* MEMO — листы, прочитанные за один запрос «me» (только чтение после seen): раньше «Правки», «Люди» и «Места» читались по 2–3 раза */
let MEMO = null;
const rows = (name) => { if (MEMO && MEMO[name]) return MEMO[name]; const sh = ss().getSheetByName(name); const v = sh.getDataRange().getValues().slice(1); if (MEMO) MEMO[name] = v; return v; };
const s = (v, m) => String(v == null ? '' : v).slice(0, m);
const fd = (v) => (v instanceof Date ? Utilities.formatDate(v, SITE_TZ, 'yyyy-MM-dd') : String(v || ''));
/* строка, которую таблица иначе превратит в число, дату или время («1087:18», «1783-10-13», «18»), или формула — пишем как текст */
const txt = (v) => (typeof v === 'string' && /^\s*[=+\-@\d]/.test(v) ? "'" + v : v);
const safe = (r) => r.map(txt);
function append(name, list) { const sh = ss().getSheetByName(name); sh.getRange(sh.getLastRow() + 1, 1, list.length, list[0].length).setValues(list.map(safe)); }
const who = (u) => [u.displayName || '', u.email || ''].filter(Boolean).join(' · ');

function addEdit(d, u) {
  const cache = CacheService.getScriptCache(), k = 'n_' + u.localId, n = +(cache.get(k) || 0);
  const target = s(d.target, 120) || pageTarget(d.page);
  const doc = s(d.doc, 120) || docOf(d.page);
  const trusted = canApply(u.localId, target) || (!!doc && docTrusted(u.localId, doc));
  if (!trusted && n >= PER_HOUR) return { ok: false, err: 'limit' };
  cache.put(k, String(n + 1), 3600);
  const del = !!d.del && !d.add && !d.check;   /* «Удалить пустую запись» (06.12.2026): правка без полей, колонка DEL */
  const check = !!d.check && !d.add;   /* «✓ Проверено по скану — правок нет» (решение автора 04.12.2026): правка без полей, колонка CHECK */
  const ch = del ? [{ col: DEL }] : check ? [{ col: CHECK }] : (Array.isArray(d.changes) ? d.changes : []).slice(0, 30);
  const comment = s(d.comment, 2000);
  if (d.add) return addNew(d, u, ch, comment, trusted, doc);
  if ((!trusted && !check && !del && comment.length < 5) || !s(d.recId, 60)) return { ok: false, err: 'data' };
  /* #doc= — документ правки (если адрес страницы его не называет); over=1 — сайт показывает запись по запасной копии, внесённое значение ложится поверх неё */
  const over = !!d.over, tags = [doc && !docOf(s(d.page, 300).replace(/#.*$/, '')) ? 'doc=' + encodeURIComponent(doc) : '', over ? 'over=1' : ''].filter(String);
  const page = s(d.page, 300).replace(/#.*$/, '') + (tags.length ? '#' + tags.join('&') : '');
  const base = [new Date(), 'новая', page, s(d.recId, 60), s(d.sheet, 100), s(d.sheetId, 100)];
  const ok_ = recChecked(d.sheetId, d.sheet, d.recId) ? 'да' : '';   /* запись уже сверена (✓) — колонка P «Сверена» */
  const who_ = d.anon ? '' : s(u.displayName || d.name, 80);
  let applied = 0;
  const list = (ch.length ? ch : [{}]).map((c) => {
    const r = base.concat([s(c.col, 100), s(c.old, 1000), s(c.new, 1000)], [comment, who_, u.localId, s(d.lang, 5), '', ok_, s(d.src, 300)]);   /* Q «Где смотреть»: дело · лист · ссылка (03.12.2026) */
    if (trusted && c.col === DEL) {
      const res = delRow(d.sheetId, d.sheet, d.recId);
      if (res === true) { r[1] = 'внесено'; r[13] = 'удалено сразу (' + rank(u.localId) + ')'; applied++; } else r[13] = 'не удалено сразу: ' + res;
    } else if (trusted && c.col === CHECK) { r[1] = 'внесено'; r[13] = 'внесено сразу (' + rank(u.localId) + ')'; applied++; }   /* отметка: в таблице записи ничего не меняется */
    else if (trusted && c.col) {
      const res = applyEdit(d.sheetId, d.sheet, d.recId, c.col, c.old, c.new);
      if (res === true) { r[1] = 'внесено'; r[13] = 'внесено сразу (' + rank(u.localId) + ')' + (over ? '; ' + OVER : ''); applied++; }
      else if (NOTABLE.test(String(res))) { r[1] = 'внесено'; r[13] = 'внесено сразу (' + rank(u.localId) + '); ' + OVER; applied++; }
      else r[13] = 'не внесено сразу: ' + res;
    }
    return r;
  });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  { const sh_ = ss().getSheetByName('Правки'); if (String(sh_.getRange(1, 16).getValue()) !== 'Сверена (✓)') sh_.getRange(1, 16).setValue('Сверена (✓)');
    if (String(sh_.getRange(1, 17).getValue()) !== 'Где смотреть') sh_.getRange(1, 17).setValue('Где смотреть'); }
  append('Правки', list);
  lock.releaseLock();
  if (applied) CacheService.getScriptCache().remove('okrecs');
  return { ok: true, applied, queued: list.length - applied };
}

/* ---------- новая запись или новый источник в имеющейся таблице (решение автора 02.12.2026) ----------
   Те же правила, что у правки: владелец документа, дедич, державца, староста, великий князь — вносится сразу; остальные — на рассмотрение.
   В листе «Правки» это одна правка (одна отправка формы): строки с «Запись» = NEW, «Было» пусто; после внесения NEW заменяется на ID новой строки.
   Грош — как за правку (одна правка = одна запись). У записи обязательны лист, имя, фамилия и место (сайт проверяет то же по колонкам листа). */
const NEW = 'новая запись';
/* «Проверено, правок нет» (решение автора 04.12.2026): кто угодно с подтверждённой почтой — как правка (держатели — сразу, остальные — на разбор);
   строка листа «Правки» с «Поле» = CHECK, «Было» и «Стало» пусто, комментарий — где проверял. Принята — запись сверена (✓).
   Грош — как за правку, только первая отметка: запись уже сверена (ручной индекс или принятая правка/отметка) — без гроша, минусов отметка не даёт. */
const CHECK = '✓ проверено';
function addNew(d, u, ch, comment, trusted, doc) {
  ch = ch.filter((c) => s(c.col, 100) && s(c.new, 1000).trim());
  if (!ch.length || (!trusted && comment.length < 5) || !s(d.sheet, 100) || !/\/d\/[\w-]{20,}/.test(s(d.sheetId, 200))) return { ok: false, err: 'data' };
  const tags = [doc && !docOf(s(d.page, 300).replace(/#.*$/, '')) ? 'doc=' + encodeURIComponent(doc) : ''].filter(String);
  const page = s(d.page, 300).replace(/#.*$/, '') + (tags.length ? '#' + tags.join('&') : '');
  const who_ = d.anon ? '' : s(u.displayName || d.name, 80);
  const tpl = s(d.tplId, 60); let id = NEW, note = 'новая запись' + (tpl ? ' (образец ID ' + tpl + ')' : ''), st = 'новая';
  if (trusted) {
    const res = addRow(d.sheetId, d.sheet, ch.map((c) => [s(c.col, 100), s(c.new, 1000)]), false, s(d.tplId, 60));
    if (res.id) { id = res.id; st = 'внесено'; note = 'новая запись; внесено сразу (' + rank(u.localId) + ')'; }
    else note += '; не внесено сразу: ' + res.err;
  }
  const at = new Date();
  const list = ch.map((c) => [at, st, page, id, s(d.sheet, 100), s(d.sheetId, 100), s(c.col, 100), '', s(c.new, 1000), comment, who_, u.localId, s(d.lang, 5), note, '', '']);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  append('Правки', list);
  lock.releaseLock();
  if (st === 'внесено') CacheService.getScriptCache().remove('okrecs');
  return { ok: true, applied: st === 'внесено' ? 1 : 0, queued: st === 'внесено' ? 0 : 1, id: st === 'внесено' ? id : '' };
}
/* дописать строку в конец листа: ID — следующий по образцу последних ID листа (MDZ-R1858-0001 → …-5704); лист без колонки ID (Источники) — «ИСТ-N» */
function addRow(url, sheetName, pairs, held, tplId) {   /* tplId — ID соседней записи: образец нового ID (в общей таблице Анищенко у каждого документа свой: ANI-0001-…) */   /* held — блокировку уже держит разбор */
  const m = /\/d\/([\w-]{20,})/.exec(String(url || '')) || /^([\w-]{20,})$/.exec(String(url || ''));
  if (!m) return { err: 'нет ссылки на таблицу' };
  let book; try { book = SpreadsheetApp.openById(m[1]); } catch (e) { return { err: 'таблица не открылась' }; }
  const sh = book.getSheetByName(String(sheetName || ''));
  if (!sh) return { err: 'нет листа «' + sheetName + '»' };
  const lock = held ? null : LockService.getScriptLock(); if (lock) lock.waitLock(10000);
  try {
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
    const row = head.map(() => ''), miss = [];
    pairs.forEach(([c, v]) => { const i = head.indexOf(String(c).trim()); if (i >= 0) row[i] = v; else miss.push(c); });
    if (miss.length === pairs.length) return { err: 'на листе нет таких колонок' };
    const idCol = head.indexOf('ID'), last = sh.getLastRow();
    let id;
    if (idCol >= 0) {
      const ids = last > 1 ? sh.getRange(2, idCol + 1, last - 1, 1).getDisplayValues().map((r) => String(r[0]).trim()).filter(Boolean) : [];
      const pat = (tplId && /^(.*?)(\d+)$/.exec(tplId)) || ids.slice(-50).map((x) => /^(.*?)(\d+)$/.exec(x)).filter(Boolean).pop();
      if (!pat) return { err: 'на листе нет образца ID' };
      const pre = pat[1], w = pat[2].length;
      const max = ids.reduce((a, x) => { const k = x.indexOf(pre) === 0 && /^\d+$/.test(x.slice(pre.length)) ? +x.slice(pre.length) : 0; return Math.max(a, k); }, 0);
      id = pre + String(max + 1).padStart(w, '0');
      row[idCol] = id;
    } else id = 'ИСТ-' + last;   /* N-я строка данных = строка листа N+1 */
    sh.getRange(last + 1, 1, 1, row.length).setValues([safe(row)]);
    return { id };
  } finally { if (lock) lock.releaseLock(); }
}

/* сословие — из листа «Люди» (колонка F); старые «князь», «составитель», «доверенный» тоже понимаются; иначе крестьянин */
const GK = 'великий князь';
function normRank(v) { v = String(v || '').trim(); return v === GK || v === 'князь' || v === 'составитель' ? GK : v === 'староста' ? 'староста' : v === 'державца' ? 'державца' : v === 'шляхтич' || v === 'доверенный' ? 'шляхтич' : 'крестьянин'; }
/* первая строка «Людей» с этим UID; в пределах запроса (MEMO) — по указателю: рейтинг спрашивает сословие и владения
   каждого из ~6 000 человек, поиск перебором стоил секунды (03.12.2026). Тот же результат, что find() */
function peopleRow(uid) {
  if (MEMO && MEMO['Люди']) {
    if (!MEMO.__pidx || MEMO.__pidxOf !== MEMO['Люди']) { const m = Object.create(null); MEMO['Люди'].forEach((x) => { const k = String(x[0]); if (!(k in m)) m[k] = x; }); MEMO.__pidx = m; MEMO.__pidxOf = MEMO['Люди']; }
    return MEMO.__pidx[uid];
  }
  return rows('Люди').find((x) => String(x[0]) === uid);
}
function rank(uid) {
  if (MEMO && MEMO['Люди']) { const r = peopleRow(uid); return normRank(r ? r[5] : ''); }   /* лист уже прочитан — без обращения к кэшу (рейтинг, 01.12.2026) */
  const c = CacheService.getScriptCache(), hit = c.get('r_' + uid); if (hit !== null) return hit;
  const r = rows('Люди').find((x) => String(x[0]) === uid);
  const out_ = normRank(r ? r[5] : '');
  c.put('r_' + uid, out_, 300);
  return out_;
}
const role = (uid) => { const r = rank(uid); return r === 'крестьянин' ? '' : r; };
/* уезд храма или места: справочник сайта (data/uezd-map.json, кэш 6 ч); места, которых там ещё нет (новые деревни,
   добавленные державцами), — по уезду их волости (01.12.2026) */
function uezdOf(target) {
  target = toV(target); const M = siteMaps();
  if (M.u[target]) return 'u:' + M.u[target];
  const w = volostOf(target), uz = w ? M.wu[w.slice(2)] : ''; return uz ? 'u:' + uz : '';
}
/* волость храма или места: «w:<id>». Действует живой состав: лист «Состав волостей» поверх справочника сайта (mw).
   Храм, которого нет в составе ни одной волости, относится к волости своего места (pv в uezd-map.json: место, где храм стоит) —
   иначе державца не видел правок метрик храма своей волости (01.12.2026). Адреса o:<OSM>, ставшие v:, сводятся к v:. */
function volostOf(target) {
  target = toV(target); if (!target) return '';
  const M = siteMaps(), ov = volostMap();
  if (ov.add[target]) return 'w:' + ov.add[target];
  const w = M.w[target]; if (w && ov.del[target] !== w) return 'w:' + w;
  if (/^p:/.test(target) && M.pv[target] && !(w && ov.del[target] === w)) return volostOf(M.pv[target]);
  return '';
}
/* держит ли человек это место: шляхтич — как дедич; державца — ещё и всё в своей волости; староста — всё в своём уезде */
const HOLDERS = ['шляхтич', 'державца', 'староста'];
function covers(uid, r, my, target) { if (/^r:/.test(String(target))) target = String(target).split('|').pop();   /* привязка деревни документа: r:<документ>|<место> — по месту */
  target = toV(target); return !!target && (my.indexOf(target) >= 0 || (r === 'староста' && my.indexOf(uezdOf(target)) >= 0)
  || ((r === 'державца' || r === 'староста') && my.indexOf(volostOf(target)) >= 0)); }
/* владения: колонка G листа «Люди» — «p:<приход>, v:<место>, o:<узел OSM>» через запятую; у места один дедич, у храма может быть несколько калятаров */
function lands(uid) { const r = peopleRow(uid); return r ? String(r[6] || '').split(',').map((x) => x.trim()).filter(Boolean) : []; }
function pageTarget(page) { const m = /[?&]([pv])=([a-z0-9-]+)/.exec(String(page || '')); return m ? m[1] + ':' + m[2] : ''; }
/* править сразу: великий князь — везде; староста — в своём уезде (и где он дедич); шляхтич — там, где он дедич */
function canApply(uid, target) { const r = rank(uid); return r === GK || (HOLDERS.indexOf(r) >= 0 && covers(uid, r, lands(uid), target)); }
/* документ (решение автора 02.12.2026): его записи и источники сразу правят владелец документа (кто прислал индекс — owners)
   и держатели любого из его мест. Места и владельцы — из data/docs/meta/<id>.json сайта (tools/dokumenty.py), кэш 6 ч */
const DOCS = {};
function docMeta(id) {
  id = String(id || '').trim(); if (!/^[\w.@-]{1,120}$/.test(id)) return null;
  if (id in DOCS) return DOCS[id];
  const c = CacheService.getScriptCache(), k = 'doc1_' + id; let m = null;
  try { const h = c.get(k); if (h) m = JSON.parse(h); } catch (e) {}
  if (!m) {
    m = { places: [], owners: [] };
    try { const r = UrlFetchApp.fetch('https://jankaby.com/data/docs/meta/' + encodeURIComponent(id) + '.json', { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) { const j = JSON.parse(r.getContentText()); m = { places: (j.places || []).map((p) => 'v:' + p.id), owners: (j.owners || []).map(String) }; } } catch (e) {}
    try { c.put(k, JSON.stringify(m), 21600); } catch (e) {}
  }
  return (DOCS[id] = m);
}
function docTrusted(uid, id) {
  const m = docMeta(id); if (!m) return false;
  if (m.owners.indexOf(uid) >= 0) return true;
  const r = rank(uid); if (r === GK) return true; if (HOLDERS.indexOf(r) < 0) return false;
  const my = lands(uid); return m.places.some((t) => covers(uid, r, my, t));
}
/* документ правки: страница документа (?d=) или пометка #doc= (правка на вкладке документа на странице места) */
const docOf = (page) => { const m = /[?&#](?:d|doc)=([^&#]+)/.exec(String(page || '')); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } };
/* у документа нет Google-таблицы (или листа) — правка держателя/владельца действует поверх запасной копии сайта (action okrecs → vals) */
const NOTABLE = /^(нет ссылки на таблицу|нет листа|нет строки источника)/;
const OVER = 'поверх запасной копии сайта';
/* карточка человека для облачка на сайте (как у дедича): только для UID, которые сайт сам показывает (≤ 20 за раз) */
function person(d) {
  const want = (Array.isArray(d.uids) ? d.uids : []).map(String).filter((x) => /^[A-Za-z0-9]{10,40}$/.test(x)).slice(0, 20);
  const acc = {}, people = {};
  if (!want.length) return { ok: true, people };
  Object.assign(acc, acceptedBy());   /* правка = запись целиком (02.12.2026) */
  rows('Люди').forEach((r) => { const uid = String(r[0]); if (want.indexOf(uid) < 0 || people[uid]) return;
    people[uid] = { name: String(r[1] || '').slice(0, 80), tag: tagOf(r), rank: normRank(r[5]), sex: String(r[7] || ''),
      lands: [...new Set(String(r[6] || '').split(',').map((x) => toV(x.trim())).filter(Boolean))], accepted: acc[uid] || 0,   /* двойник места (узел OSM → место сайта) — одной строкой (05.12.2026) */
      since: r[3] instanceof Date ? Utilities.formatDate(r[3], SITE_TZ, 'yyyy-MM-dd') : '' };
  });
  return { ok: true, people };
}

/* ---------- «Возный оглашает» (решение автора 30.11.2026) ----------
   Лист «Вести»: Дата | Вид (land — владения, rank — сословие, text — своя весть) | UID | Что (p:/v:/o:/w:/u: через запятую или сословие) |
   Текст RU | Текст BE | Текст EN | Показывать (пусто/«да» — да, «нет» — скрыть). Сайт пишет текст сам в духе старых объявлений;
   своя весть — вид «text» и текст в колонках E–G (автор вписывает руками). */
const VH = ['Дата', 'Вид', 'UID', 'Что', 'Текст RU', 'Текст BE', 'Текст EN', 'Показывать'];
function vestiSheet() {
  let sh = ss().getSheetByName('Вести');
  if (!sh) {
    sh = ss().insertSheet('Вести'); sh.setFrozenRows(1); sh.getRange(1, 1, 1, VH.length).setValues([VH]);
    /* первый раз — уже розданные владения, с датой первого захода человека (точных дат раздачи нет) */
    const add = [];
    rows('Люди').forEach((r) => { const ls = String(r[6] || '').trim(), st = normRank(r[5]);
      if (ls && st !== GK) add.push([r[3] instanceof Date ? r[3] : new Date(), 'land', String(r[0]), ls, '', '', '', '']); });
    if (add.length) sh.getRange(2, 1, add.length, VH.length).setValues(add);
  }
  return sh;
}
function vestAdd(kind, uid, what) {
  try { const sh = vestiSheet(); sh.appendRow([new Date(), kind, uid, what, '', '', '', '']); CacheService.getScriptCache().remove('vesti'); } catch (e) {}
}
function vestLands(uid, added) {
  if (!added || !added.length) return;
  const by = {}; added.forEach((t) => { const k = t[0] === 'o' ? 'v' : t[0]; (by[k] = by[k] || []).push(t); });   // деревни, храмы, волости, уезды — отдельными вестями
  Object.keys(by).forEach((k) => vestAdd('land', uid, by[k].join(', ')));
}
function vesti() {
  const c = CacheService.getScriptCache(), hit = c.get('vesti'); if (hit) return JSON.parse(hit);
  const P = {}; rows('Люди').forEach((r) => { P[String(r[0])] = { name: String(r[1] || '').slice(0, 80), sex: String(r[7] || ''), rank: normRank(r[5]) }; });
  const v = vestiSheet().getDataRange().getValues().slice(1), list = [];
  for (let i = v.length - 1; i >= 0 && list.length < 150; i--) {   /* 150 — для листания вестей на главной (03.12.2026) */
    const r = v[i]; if (String(r[7]).trim() === 'нет') continue;
    const kind = String(r[1]).trim(), p = P[String(r[2])] || {};
    if (kind !== 'text' && !p.name) continue;
    list.push({ date: r[0] instanceof Date ? Utilities.formatDate(r[0], SITE_TZ, "yyyy-MM-dd'T'HH:mm:ssXXX") : String(r[0]).slice(0, 10), kind, uid: String(r[2]),
      name: p.name || '', sex: p.sex || '', rank: p.rank || '', what: String(r[3] || ''), ru: String(r[4] || ''), be: String(r[5] || ''), en: String(r[6] || '') });
  }
  const res = { ok: true, vesti: list };
  try { c.put('vesti', JSON.stringify(res), 300); } catch (e) {}
  return res;
}

/* записи, где правка внесена (одобрена разбирающим или внесена сразу по сословию) — на сайте маленькая ✓ в строке
   (решение автора 30.11.2026): {ID: [дата, автор правки, кто одобрил — пусто, если внесена сразу]}; последняя правка записи */
function okRecs() {
  const c = CacheService.getScriptCache(), hit = c.get('okrecs'); if (hit) return JSON.parse(hit);
  const N = {}; rows('Люди').forEach((r) => { N[String(r[0])] = String(r[1] || '').slice(0, 60); });
  const m = {}, vals = {};
  rows('Правки').forEach((r) => {
    if (String(r[1]).trim() !== 'внесено') return;
    const id = String(r[3] || '').trim();
    if (id && String(r[6] || '') && String(r[13] || '').indexOf(OVER) >= 0) (vals[id] = vals[id] || {})[String(r[6])] = String(r[8]);   /* значение поверх запасной копии */
    if (!id || /^ИСТ-/.test(id)) return;
    const by = String(r[14] || ''), auto = /внесено сразу/.test(String(r[13] || '')) || !by || by === String(r[11]);
    m[id] = [r[0] instanceof Date ? Utilities.formatDate(r[0], SITE_TZ, 'yyyy-MM-dd') : String(r[0]).slice(0, 10),
      String(r[10] || N[String(r[11])] || '').slice(0, 60), auto ? '' : (N[by] || ''), String(r[6]) === CHECK ? 1 : 0];
  });
  const res = { ok: true, recs: m, vals }, js = JSON.stringify(res);
  if (js.length < 95000) try { c.put('okrecs', js, 300); } catch (e) {}
  return res;
}

function owners() {
  const c = CacheService.getScriptCache(), hit = c.get('owners3'); if (hit) return JSON.parse(hit);
  const o = {}, kal = {}, people = {}, acc = {};
  Object.assign(acc, acceptedBy());   /* правка = запись целиком (02.12.2026) */
  rows('Люди').forEach((r) => { const st = normRank(r[5]); if (st === 'крестьянин') return;
    const uid = String(r[0]), ls = String(r[6] || '').split(',').map((x) => toV(x.trim())).filter(Boolean);   // двойники мест — одним адресом (04.12.2026)
    if (!ls.length) return;
    ls.forEach((t) => { if (!o[t]) o[t] = uid; if (t[0] === 'p') (kal[t] = kal[t] || []).push(uid); });   // калятары храма — все (kal), owners — первый, для старых страниц
    people[uid] = { name: String(r[1] || '').slice(0, 80), tag: tagOf(r), rank: st, sex: String(r[7] || ''), lands: ls, accepted: acc[uid] || 0,
      since: r[3] instanceof Date ? Utilities.formatDate(r[3], SITE_TZ, 'yyyy-MM-dd') : '' };
  });
  const gk = rows('Люди').find((r) => normRank(r[5]) === GK);
  const res = { ok: true, owners: o, kal, people, places: placesMap(), osm: osmList(o), newp: newPlaces().by, gk: gk ? String(gk[0]) : '', sostav: sostavMap(), volosti: volostMap() };
  try { c.put('owners3', JSON.stringify(res), 300); } catch (e) {}
  return res;
}
/* ---------- рейтинг для страницы «Статут» (01.12.2026, замысел автора) ----------
   Первые места: самый богатый (баланс), больше всего новых записей (строки присланных документов, data/vnesli.json сайта), больше всего внесённых правок; rows — разные исправленные записи (на сайте пока не показывается).
   Наружу — только имя (первое слово), сословие, пол и владения, без чисел. Великий князь (составитель) не участвует; кто отказался (лист «Люди», колонка I «Без рейтинга») — тоже.
   Кэш 10 минут. */
function rating() {
  const c = CacheService.getScriptCache(), hit = c.get('rating1'); if (hit) return JSON.parse(hit);
  MEMO = MEMO || {};
  const people = {};
  rows('Люди').forEach((r) => { const uid = String(r[0]); if (!uid || normRank(r[5]) === GK || String(r[8] || '').trim()) return;   // колонка I «Без рейтинга» — человек отказался
    people[uid] = { name: String(r[1] || '').trim().split(/\s+/)[0].slice(0, 40), tag: tagOf(r), rank: normRank(r[5]), sex: String(r[7] || ''),
      lands: String(r[6] || '').split(',').map((x) => x.trim()).filter(Boolean) }; });
  const ed = {}, uniq = {};
  editGroups().forEach((g) => { const uid = g.uid, r = g.r; if (!people[uid] || g.st !== 'внесено') return;
    ed[uid] = (ed[uid] || 0) + 1; (uniq[uid] = uniq[uid] || {})[[r[5], r[4], r[3]].join('|')] = 1; });
  /* «Больше всего новых записей» — колонка H «Строк» листа «Операции» (строки присланных документов; 03.12.2026: файла data/vnesli.json
     сайт не собирает — пункт пропадал) */
  const vn = {}; rows('Операции').forEach((o) => { const n = parseInt(o[7], 10) || 0; if (n > 0 && o[1]) vn[String(o[1])] = (vn[String(o[1])] || 0) + n; });
  const best = (score) => { let top = '', v = 0; Object.keys(people).forEach((uid) => { const x = score(uid); if (x > v) { v = x; top = uid; } }); return top ? Object.assign({ uid: top }, people[top]) : null; };
  const res = { ok: true,
    edits: best((uid) => ed[uid] || 0),
    rows: best((uid) => Object.keys(uniq[uid] || {}).length),
    fresh: best((uid) => vn[uid] || 0),
    /* богатство — сводка раз в час (решение автора 06.12.2026): пересчёт кошельков дорогой, а сброс кэша рейтинга после каждой записи
       заставлял пересчитывать их каждый раз (до минуты, сервер на это время вставал). Кошелёк — только у тех, у кого есть хоть что-то:
       операции, правки, места, воспоминания или владения; у остальных баланс 0. Остальные пункты рейтинга дешёвые — как раньше. */
    rich: (() => { const h = c.get('rich1'); if (h) return JSON.parse(h);
      const act = {}; rows('Операции').forEach((o) => { act[String(o[1])] = 1; }); editGroups().forEach((g) => { act[g.uid] = 1; });
      Object.keys(placeStats()).forEach((u) => { act[u] = 1; }); events().forEach((e) => { if (e.a) act[e.a] = 1; });
      Object.keys(people).forEach((u) => { if (people[u].lands.length) act[u] = 1; });
      const v = best((uid) => { if (!act[uid]) return 0; try { return wallet(uid).balance; } catch (e) { return 0; } });
      try { c.put('rich1', JSON.stringify(v), 3600); } catch (e) {}
      return v; })(),
    lands: best((uid) => people[uid].lands.filter((x) => x[0] === 'v' || x[0] === 'o').length) };   // больше всего дедичных владений (деревень)
  try { c.put('rating1', JSON.stringify(res), 1800); } catch (e) {}
  return res;
}
function noRating(d, u) {
  const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  const i = v.findIndex((x, j) => j > 0 && String(x[0]) === u.localId);
  if (i < 1) return { ok: false, err: 'nouser' };
  if (String(sh.getRange(1, 9).getValue()) !== 'Без рейтинга') sh.getRange(1, 9).setValue('Без рейтинга');
  sh.getRange(i + 1, 9).setValue(d.hide ? 'да' : '');
  ['rating1', 'rich1'].forEach((k) => CacheService.getScriptCache().remove(k));   /* убрал себя из рейтинга — и из «богатства» сразу */
  MEMO = {};
  return me(u);
}
function setLands(d) {
  const uid = s(d.uid, 60), want = (Array.isArray(d.lands) ? d.lands : []).map((x) => s(x, 120)).map(toV).filter((x, i, a) => a.indexOf(x) === i).filter((x) => /^([pvuw]:[a-z0-9-]+|o:\d+)$/.test(x));   // o:<id узла OSM> — место, которого ещё нет на карте (30.11.2026)
  const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 7).getValues();
  const i = v.findIndex((x) => String(x[0]) === uid);
  if (i < 1) return { ok: false, err: 'nouser' };
  for (let j = 1; j < v.length; j++) {                                    // у места один дедич, у волости один державца, у уезда один староста
    if (j === i) continue;
    const busy = String(v[j][6] || '').split(',').map((x) => x.trim()).filter((x) => x[0] !== 'p' && want.indexOf(x) >= 0);   // у храма может быть несколько калятаров (30.11.2026)
    if (busy.length) return { ok: false, err: 'taken', who: String(v[j][1] || v[j][2]), what: busy };
  }
  const was = String(v[i][6] || '').split(',').map((x) => x.trim()).filter(Boolean);
  sh.getRange(i + 1, 7).setValue(want.join(', '));
  CacheService.getScriptCache().remove('owners3');
  vestLands(uid, want.filter((x) => was.indexOf(x) < 0));
  dedichyLater();
  return admin();
}

/* ---------- назначения старостой (решение автора 01.12.2026, план 3а) ----------
   Староста в своём уезде даёт и снимает: деревню (v:/o:) — дедичу, храм (p:) — калятару, волость (w:) — державце.
   Крестьянин, получив деревню или храм, становится шляхтичем, получив волость — державцей; шляхтич с волостью — державцей.
   Ниже не понижает. Старосту и великого князя не трогает (кроме самого себя: дедичем и калятаром в своём уезде быть может,
   державцей — нет). У деревни один дедич, у волости один державца, калятаров у храма — несколько. */
function starostaUezds(uid) { const r = rank(uid); return r === GK ? ['*'] : r === 'староста' ? lands(uid).filter((x) => /^u:/.test(x)) : []; }   /* '*' — великий князь: везде (кнопка на странице места, 02.12.2026) */
function landUezd(t) { if (/^w:/.test(t)) { const uz = siteMaps().wu[t.slice(2)]; return uz ? 'u:' + uz : ''; } return uezdOf(t); }
function appointInfo(u) {
  MEMO = MEMO || {};   // листы и справочники — один раз на запрос: без этого у князя ~110 с (05.12.2026: каждое место — свои чтения листов)
  const my = starostaUezds(u.localId); if (!my.length) return { ok: false, err: 'forbidden' };
  const mine = (x) => my[0] === '*' || my.indexOf(landUezd(x)) >= 0;
  const people = rows('Люди').filter((r) => r[0]).map((r) => { const rk = normRank(r[5]);
    return { uid: String(r[0]), name: String(r[1] || '').slice(0, 80) || '—', tag: tagOf(r), rank: rk, sex: String(r[7] || ''),
      lands: String(r[6] || '').split(',').map((x) => toV(x.trim())).filter((x) => x && !/^u:/.test(x) && mine(x)) }; })
    .filter((p) => p.rank !== GK);
  /* назначения по почте, которые ждут первого входа человека: почта — только замаскированной */
  const pend = pendRows().filter((r) => !String(r[4]).trim() && mine(String(r[2]))).map((r) => ({ email: maskEmail(String(r[1])), land: String(r[2]), row: r.row }));
  return { ok: true, uezds: my, me: u.localId, people, pending: pend };
}
/* назначение по почте (решение автора 02.12.2026): почта есть в листе «Люди» — назначаем этому человеку; есть аккаунт Firebase,
   но человек ещё не заходил после 28.11 — заводим ему строку в «Люди»; аккаунта нет — запись в лист «Назначения по почте»,
   владение выдаётся при его первом входе с этой почтой (seen). Почта на сайте нигде не показывается. */
const PENDH = ['Дата', 'Почта', 'Владение', 'Кто назначил (UID)', 'Выдано'];
function pendSheet() { let sh = ss().getSheetByName('Назначения по почте'); if (!sh) { sh = ss().insertSheet('Назначения по почте'); sh.setFrozenRows(1); sh.getRange(1, 1, 1, PENDH.length).setValues([PENDH]); } return sh; }
function pendRows() { const sh = ss().getSheetByName('Назначения по почте'); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, PENDH.length).getValues().map((r, i) => Object.assign(r, { row: i + 2 })); }
const maskEmail = (e) => { const m = /^(.)([^@]*)(@.*)$/.exec(e); return m ? m[1] + '•••' + m[3] : '•••'; };
function fbUserByEmail(email) {
  const H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': FB_PROJECT };
  const r = UrlFetchApp.fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FB_PROJECT}/accounts:lookup`, { method: 'post', contentType: 'application/json', headers: H, payload: JSON.stringify({ email: [email] }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  return (JSON.parse(r.getContentText()).users || [])[0] || null;
}
function uidByEmail(email) {
  const r = rows('Люди').find((x) => String(x[2]).trim().toLowerCase() === email); if (r) return String(r[0]);
  let fu = null; try { fu = fbUserByEmail(email); } catch (e) {}
  if (!fu || !fu.localId) return '';
  append('Люди', [[fu.localId, fu.displayName || '', email, '', '', '', '', '']]); MEMO = {};
  return fu.localId;
}
/* выдать или снять владение t человеку uid; ошибки — как в appoint */
function landGive(uid, t, add, byGK, self) {
  const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 7).getValues();
  const i = v.findIndex((x, j) => j > 0 && String(x[0]) === uid);
  if (i < 1) return { ok: false, err: 'nouser' };
  const tr = normRank(v[i][5]);
  if (tr === GK || (tr === 'староста' && !self && !byGK)) return { ok: false, err: 'rank' };   /* князь может дать старосте деревню или храм */
  if (/^w:/.test(t) && tr === 'староста') return { ok: false, err: 'starosta' };   /* староста не может быть державцей */
  const was = String(v[i][6] || '').split(',').map((x) => toV(x.trim())).filter(Boolean);
  let want;
  if (add) {
    if (was.indexOf(t) >= 0) return { ok: true };
    if (t[0] !== 'p') for (let j = 1; j < v.length; j++) {   /* у деревни один дедич, у волости один державца */
      if (j === i) continue;
      if (String(v[j][6] || '').split(',').map((x) => toV(x.trim())).indexOf(t) >= 0) return { ok: false, err: 'taken', who: String(v[j][1] || '') };
    }
    want = was.concat([t]);
  } else {
    if (was.indexOf(t) < 0) return { ok: true };
    want = was.filter((x) => x !== t);
  }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    sh.getRange(i + 1, 7).setValue(want.join(', '));
    if (add) {
      const nr = /^w:/.test(t) ? (tr === 'крестьянин' || tr === 'шляхтич' ? 'державца' : '') : (tr === 'крестьянин' ? 'шляхтич' : '');
      if (nr) { sh.getRange(i + 1, 6).setValue(nr); CacheService.getScriptCache().remove('r_' + uid); vestAdd('rank', uid, nr); }
    }
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('owners3');
  if (add) vestLands(uid, [t]);
  MEMO = {};
  dedichyLater();
  return { ok: true };
}
function appoint(d, u) {
  const my = starostaUezds(u.localId); if (!my.length) return { ok: false, err: 'forbidden' };
  const t = toV(s(d.land, 120).trim()), add = d.op !== 'remove';
  if (!/^([pvw]:[a-z0-9-]+|o:\d+)$/.test(t)) return { ok: false, err: 'data' };
  if (my[0] !== '*' && my.indexOf(landUezd(t)) < 0) return { ok: false, err: 'notmine' };
  if (d.op === 'unpend') {   /* отменить ожидающее назначение по почте */
    const r = pendRows().find((x) => x.row === Number(d.row) && String(x[2]) === t && !String(x[4]).trim());
    if (r) pendSheet().deleteRow(r.row);
    return appointInfo(u);
  }
  let uid = s(d.uid, 60);
  if (!uid && d.email) {
    const email = s(d.email, 200).trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, err: 'email' };
    uid = uidByEmail(email);
    if (!uid) {   /* аккаунта ещё нет — ждём первого входа */
      if (t[0] !== 'p') { const busy = rows('Люди').find((x) => String(x[6] || '').split(',').map((y) => toV(y.trim())).indexOf(t) >= 0); if (busy) return { ok: false, err: 'taken', who: String(busy[1] || '') }; }
      pendSheet().appendRow([new Date(), email, t, u.localId, '']);
      return Object.assign(appointInfo(u), { pendingAdded: true });
    }
  }
  const r = landGive(uid, t, add, my[0] === '*', uid === u.localId);
  return r.ok ? appointInfo(u) : r;
}
/* при входе: ожидающие назначения на эту почту (seen) */
function pendApply(u) {
  const email = String(u.email || '').trim().toLowerCase(); if (!email || !u.emailVerified) return;
  const sh = ss().getSheetByName('Назначения по почте'); if (!sh) return;
  pendRows().filter((r) => String(r[1]).trim().toLowerCase() === email && !String(r[4]).trim()).forEach((r) => {
    const x = landGive(u.localId, String(r[2]), true, true, false);
    sh.getRange(r.row, 5).setValue(x.ok ? Utilities.formatDate(new Date(), SITE_TZ, 'yyyy-MM-dd') : 'не выдано: ' + x.err + (x.who ? ' (' + x.who + ')' : ''));
  });
}

/* ---------- названия и точки мест (решение автора 29.11.2026) ----------
   Шляхтич — в своих деревнях, староста — в своём уезде, великий князь — везде: правка сразу видна на сайте
   (сайт получает её вместе с owners). Журнал — лист «Места»: Дата, Место, Поле, Было, Стало, Кто, UID; действует последняя строка. */
const PF = { ru: 'название ru', be: 'название be', en: 'название en', pt: 'точка', merge: 'объединить', link: 'привязка' };   // link — r:<документ>|<место>: деревня документа на самом деле — другое место (05.12.2026)   // merge — «то же место, что …» (v:<id>)
/* лист «Места»: Дата, Место, Поле, Было, Стало, Кто, UID, Статус (пусто/«внесено» — действует; «новая» — ждёт одобрения; «отклонено»),
   Рассмотрел (UID), Заявка (общий номер строк одного предложения) */
const PH = ['Дата', 'Место', 'Поле', 'Было', 'Стало', 'Кто', 'UID', 'Статус', 'Рассмотрел (UID)', 'Заявка'];
function placesSheet() {
  let sh = ss().getSheetByName('Места');
  if (!sh) { sh = ss().insertSheet('Места'); sh.setFrozenRows(1); }
  if (String(sh.getRange(1, 10).getValue()) !== PH[9]) sh.getRange(1, 1, 1, PH.length).setValues([PH]);
  return sh;
}
const placeLive = (r) => { const st = String(r[7] || '').trim(); return st !== 'новая' && st !== 'отклонено'; };
function placesMap() {
  const m = {}, sh = ss().getSheetByName('Места'); if (!sh) return m;
  sh.getDataRange().getValues().slice(1).forEach((r) => {
    const t = String(r[1]), f = String(r[2]), v = String(r[4]); if (!t || !placeLive(r)) return;
    const e = m[t] = m[t] || {};
    if (f === PF.pt) { const x = v.split(',').map(Number); if (x.length === 2 && x.every(isFinite)) { e.lat = x[0]; e.lng = x[1]; } else { delete e.lat; delete e.lng; } }
    else if (f === PF.merge) { if (/^v:[a-z0-9-]+$/.test(v) && v !== t) e.merge = v; else delete e.merge; }
    else Object.keys(PF).forEach((k) => { if (PF[k] === f) e[k] = v; });
  });
  return m;
}
function placeEdit(d, u) {
  /* r:<документ>|<место> — перепривязать деревню документа к другому месту (решение автора 05.12.2026): сразу — авторы документа,
     держатели его мест и великий князь (как название документа) или держатель обоих мест; остальные — предложение */
  const rm = /^r:([\w.@-]{1,120})\|((?:v:[a-z0-9-]+)|(?:o:\d+))$/.exec(String(d.target || ''));
  if (rm) return linkEdit(d, u, rm[1], toV(rm[2]));
  const t = /^d:/.test(String(d.target || '')) ? s(d.target, 130) : toV(s(d.target, 120));
  /* d:<документ> — название документа (решение автора 04.12.2026): правят сразу авторы документа (owners), держатели его мест и великий князь */
  const isDoc = /^d:[\w.@-]{1,120}$/.test(t);
  if (!isDoc && !/^([pv]:[a-z0-9-]+|o:\d+)$/.test(t)) return { ok: false, err: 'data' };   // места, храмы и места OSM (o:<id> — на карте с 30.11.2026)
  if (isDoc && (d.merge != null || d.lat != null)) return { ok: false, err: 'data' };
  /* дедич места, державца волости, староста уезда, великий князь — сразу; остальные — предложение на одобрение (решение автора 29.11.2026) */
  const mg = d.merge != null ? s(d.merge, 120) : null;   // объединить с другим местом (или '' — разъединить)
  if (mg && (!/^v:[a-z0-9-]+$/.test(mg) || mg === t || t[0] !== 'v')) return { ok: false, err: 'data' };
  const direct = isDoc ? docTrusted(u.localId, t.slice(2)) : canApply(u.localId, t) && (!mg || canApply(u.localId, mg));
  if (!direct) {
    const cache = CacheService.getScriptCache(), k = 'pl_' + u.localId, n = +(cache.get(k) || 0);
    if (n >= 20) return { ok: false, err: 'limit' };
    cache.put(k, String(n + 1), 3600);
  }
  const who_ = s(u.displayName || u.email, 80), now = new Date(), list = [], old = d.old || {};
  const st = direct ? 'внесено' : 'новая', req = Utilities.getUuid().slice(0, 8);
  ['ru', 'be', 'en'].forEach((k) => { const v = d.name && d.name[k] != null ? s(d.name[k], 120).trim() : null;
    if (v && v !== String(old[k] || '')) list.push([now, t, PF[k], s(old[k], 120), v, who_, u.localId, st, '', req]); });
  if (mg != null && mg !== String(old.merge || '')) list.push([now, t, PF.merge, s(old.merge, 120), mg, who_, u.localId, st, '', req]);
  if (d.lat != null && d.lng != null) {
    const la = Math.round(+d.lat * 1e6) / 1e6, lo = Math.round(+d.lng * 1e6) / 1e6;
    if (!(la > 45 && la < 60 && lo > 18 && lo < 40)) return { ok: false, err: 'point' };
    list.push([now, t, PF.pt, old.lat != null ? old.lat + ', ' + old.lng : '', la + ', ' + lo, who_, u.localId, st, '', req]);
  }
  if (!list.length) return { ok: true, places: placesMap() };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { const sh = placesSheet(); sh.getRange(sh.getLastRow() + 1, 1, list.length, PH.length).setValues(list.map(safe)); } finally { lock.releaseLock(); }
  if (direct) CacheService.getScriptCache().remove('owners3');
  return { ok: true, pending: !direct, places: placesMap() };
}
function linkEdit(d, u, key, from) {
  const m = docMeta(key); if (!from || !m || m.places.indexOf(from) < 0) return { ok: false, err: 'data' };   // место должно быть в документе
  const to = d.link ? toV(s(d.link, 120)) : '';
  if (d.link && (!/^(v:[a-z0-9-]+|o:\d+)$/.test(to) || to === from)) return { ok: false, err: 'data' };
  const t = 'r:' + key + '|' + from, old = s((d.old || {}).link, 120);
  if (to === old) return { ok: true, places: placesMap() };
  const direct = docTrusted(u.localId, key) || (canApply(u.localId, from) && (!to || canApply(u.localId, to)));
  if (!direct) {
    const cache = CacheService.getScriptCache(), k = 'pl_' + u.localId, n = +(cache.get(k) || 0);
    if (n >= 20) return { ok: false, err: 'limit' };
    cache.put(k, String(n + 1), 3600);
  }
  const row = [new Date(), t, PF.link, old, to, s(u.displayName || u.email, 80), u.localId, direct ? 'внесено' : 'новая', '', Utilities.getUuid().slice(0, 8)];
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { const sh = placesSheet(); sh.getRange(sh.getLastRow() + 1, 1, 1, PH.length).setValues([safe(row)]); } finally { lock.releaseLock(); }
  if (direct) CacheService.getScriptCache().remove('owners3');
  return { ok: true, pending: !direct, places: placesMap() };
}
/* кто одобряет предложения мест: великий князь — все; державца и староста — в своих волостях и уездах (дедичи — нет) */
function placeReviewer(u) { const r = rank(u.localId); return r === GK || r === 'державца' || r === 'староста' ? { r, my: lands(u.localId), all: r === GK } : null; }
function placeQueue(u) {
  const P = placeReviewer(u), sh = ss().getSheetByName('Места'); if (!P || !sh) return [];
  const g = {}, order = [];
  sh.getDataRange().getValues().slice(1).forEach((r) => {
    if (String(r[7]).trim() !== 'новая' || String(r[6]) === u.localId) return;
    const t = String(r[1]); if (!(P.all || covers(u.localId, P.r, P.my, t))) return;
    const k = String(r[9]) || fd(r[0]) + t + r[6];
    if (!g[k]) { g[k] = { req: k, date: fd(r[0]), target: t, who: String(r[5]), fields: [] }; order.push(k); }
    const f = Object.keys(PF).find((x) => PF[x] === String(r[2])) || String(r[2]);
    g[k].fields.push({ f, old: String(r[3]), now: String(r[4]) });
  });
  return order.reverse().slice(0, 100).map((k) => g[k]);
}
function placeCount(uid) { return (placeStats()[uid] || {}).rev || 0; }
/* по людям: rev — разобранные предложения (заявки), acc — свои принятые заявки (считаются как внесённые правки) */
function placeStats() {
  if (MEMO && MEMO.__ps) return MEMO.__ps;
  const st = {}, sh = ss().getSheetByName('Места'); if (!sh) return st;
  if (MEMO) MEMO.__ps = st;
  const rv = {}, ac = {};
  sh.getDataRange().getValues().slice(1).forEach((r) => {
    const req = String(r[9]); if (!req) return;
    if (r[8]) (rv[String(r[8])] = rv[String(r[8])] || {})[req] = 1;
    if (String(r[7]).trim() === 'внесено') (ac[String(r[6])] = ac[String(r[6])] || {})[req] = 1;
  });
  Object.keys(rv).forEach((u) => { (st[u] = st[u] || {}).rev = Object.keys(rv[u]).length; });
  Object.keys(ac).forEach((u) => { (st[u] = st[u] || {}).acc = Object.keys(ac[u]).length; });
  return st;
}
function placeReview(d, u) {
  const P = placeReviewer(u); if (!P) return { ok: false, err: 'forbidden' };
  const act = String(d.verdict || ''); if (['accept', 'reject'].indexOf(act) < 0 || !d.req) return { ok: false, err: 'data' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = placesSheet(), v = sh.getDataRange().getValues(), idx = [];
    for (let i = 1; i < v.length; i++) if (String(v[i][9]) === String(d.req)) idx.push(i);
    if (!idx.length) return { ok: false, err: 'gone' };
    const r0 = v[idx[0]];
    if (String(r0[7]).trim() !== 'новая') return { ok: false, err: 'done', status: String(r0[7]) };
    if (String(r0[6]) === u.localId) return { ok: false, err: 'own' };
    if (!(P.all || covers(u.localId, P.r, P.my, String(r0[1])))) return { ok: false, err: 'forbidden' };
    const st = act === 'accept' ? 'внесено' : 'отклонено';
    idx.forEach((i) => sh.getRange(i + 1, 8, 1, 2).setValues([[st, u.localId]]));
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('owners3');
  return { ok: true, status: act === 'accept' ? 'внесено' : 'отклонено', places: placesMap() };
}

/* письмо на сайте (Firestore, коллекция letters) → уведомление получателю на почту; адреса друг другу не раскрываются */
function notify(d, u) {
  const cache = CacheService.getScriptCache(), k = 'm_' + u.localId, n = +(cache.get(k) || 0);
  if (n >= 20) return { ok: false, err: 'limit' };
  cache.put(k, String(n + 1), 3600);
  const r = rows('Люди').find((x) => String(x[0]) === s(d.to, 60));
  if (!r || !r[2]) return { ok: false, err: 'nouser' };
  const from = s(u.displayName || 'участник сайта', 80), wrote = d.sex === 'f' ? 'написала' : d.sex === 'm' ? 'написал' : 'написал(а)';
  MailApp.sendEmail({ to: String(r[2]), name: 'Янка | Janka',
    subject: 'Письмо на сайте «Янка» от ' + from,
    body: 'Здравствуйте!\n\n' + from + ' ' + wrote + ' вам на сайте «Янка | Janka»' + (d.where ? ' (' + s(d.where, 150) + ')' : '') + '.' + (d.subject ? '\nТема: «' + s(d.subject, 150) + '»' : '') + '\n\nПрочитать и ответить: https://jankaby.com/pochta.html\n\nЭто письмо отправлено автоматически; отвечать на него не нужно.' });
  return { ok: true };
}

/* ---------- «Управление» (admin.html), только для великого князя ---------- */
function admin() {
  MEMO = {};   // листы читаются один раз (после записей setRank / credit)
  const p = prices(), now = new Date();
  const E = rows('Правки'), O = rows('Операции'), A = rows('Доступ');
  const per = {};
  const get = (uid) => (per[uid] = per[uid] || { accepted: 0, pending: 0, rejected: 0, ops: 0, spent: 0, reviewed: 0 });
  EG = null; const G = editGroups();   /* правка = запись целиком (02.12.2026) */
  G.forEach((g) => { const st = g.st, x = get(g.uid);
    if (st === 'внесено') { x.accepted++; if (!editPays(g.r)) x.free = (x.free || 0) + 1; } else if (st === 'отклонено') x.rejected++; else x.pending++;
    Object.keys(g.revs).forEach((by) => { get(by).reviewed++; }); });
  O.forEach((r) => { get(String(r[1])).ops += parseInt(r[3], 10) || 0; });
  A.forEach((r) => { get(String(r[1])).spent += parseInt(r[5], 10) || 0; });
  if (ss().getSheetByName('Воспоминания')) rows('Воспоминания').forEach((r) => { if (r[6]) get(String(r[6])).reviewed++; });
  const PS = placeStats(); Object.keys(PS).forEach((uid) => { get(uid).reviewed += PS[uid].rev || 0; get(uid).accepted += PS[uid].acc || 0; });
  const MM = {}; events().forEach((e) => { if (e.k === 'm' && e.ok) MM[e.a] = (MM[e.a] || 0) + 1; });
  const people = rows('Люди').filter((r) => r[0]).map((r) => { const x = get(String(r[0]));
    return { uid: String(r[0]), name: String(r[1]), tag: tagOf(r), email: String(r[2]), first: fd(r[3]), last: fd(r[4]),
      rank: normRank(r[5]), sex: String(r[7] || ''),
      lands: [...new Set(String(r[6] || '').split(',').map((t) => toV(t.trim())).filter(Boolean))],   /* двойники мест — одним адресом (05.12.2026: v:krylovicy → v:krylovicy-kojdanauskaja) */
      accepted: x.accepted, pending: x.pending, rejected: x.rejected, reviewed: x.reviewed,
      balance: (x.accepted - (x.free || 0) - (checkedInfo().minus[String(r[0])] || 0) + (MM[String(r[0])] || 0)) * p.edit + landIncome(String(r[0]), normRank(r[5]), String(r[6] || '').split(',').map((t) => t.trim()).filter(Boolean)).coins
        + docShare(String(r[0]), normRank(r[5]), String(r[6] || '').split(',').map((t) => t.trim()).filter(Boolean)).coins + x.ops - x.spent };
  }).sort((a, b) => (b.last > a.last ? 1 : -1));
  const cnt = { 'новая': 0, 'внести': 0, 'сомнительно': 0, 'внесено': 0, 'отклонено': 0 };
  G.forEach((g) => { cnt[g.st] = (cnt[g.st] || 0) + 1; });
  const recent = G.slice(-300).reverse().map((g) => { const r = g.rows[0];
    return { date: fd(r[0]), status: g.st, page: String(r[2]), recId: String(r[3]), sheet: String(r[4]), table: String(r[5]),
      fields: g.rows.filter((x) => String(x[6])).map((x) => ({ col: String(x[6]), old: String(x[7]), now: String(x[8]), status: String(x[1]) })),
      col: String(r[6]), old: String(r[7]), now: String(r[8]), why: String(r[9]), who: String(r[10]), note: g.rows.map((x) => String(x[13] || '')).filter(String).filter((x, i, a) => a.indexOf(x) === i).join('; ') }; });
  return { ok: true, people, edits: cnt, recent, claims: claimList(), prices: p, editsUrl: SpreadsheetApp.getActive().getUrl() };
}
function setRank(d) {
  const uid = s(d.uid, 60), r = HOLDERS.indexOf(d.rank) >= 0 ? d.rank : '';
  const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 6).getValues();
  const i = v.findIndex((x) => String(x[0]) === uid);
  if (i < 1) return { ok: false, err: 'nouser' };
  if (normRank(v[i][5]) === GK) return { ok: false, err: 'prince' };
  const old = normRank(v[i][5]);
  sh.getRange(i + 1, 6).setValue(r);
  CacheService.getScriptCache().remove('r_' + uid);
  if (r && r !== old && HOLDERS.indexOf(r) > HOLDERS.indexOf(old)) vestAdd('rank', uid, r);   // только повышение
  dedichyLater();
  return admin();
}
function credit(d, u) {
  const uid = s(d.uid, 60), coins = parseInt(d.coins, 10), why = s(d.why, 300), place = toV(s(d.place, 120).trim());
  if (place && !/^([pv]:[a-z0-9-]+|o:\d+)$/.test(place)) return { ok: false, err: 'place' };
  if (!uid || !coins || Math.abs(coins) > 100000 || why.length < 2) return { ok: false, err: 'data' };
  const r = rows('Люди').find((x) => String(x[0]) === uid);
  if (!r) return { ok: false, err: 'nouser' };
  const sh = ss().getSheetByName('Операции'); if (String(sh.getRange(1, 7).getValue()) !== 'Место дела') sh.getRange(1, 7).setValue('Место дела');
  const rowsN = parseInt(d.rows, 10) || '';   /* «Строк» (H) — свои уникальные строки присланного индекса: рейтинг «Больше всего новых записей» (03.12.2026) */
  append('Операции', [[new Date(), uid, [r[1], r[2]].filter(String).join(' · '), coins, why, u.displayName || GK, place, rowsN]]);
  MEMO = {}; CacheService.getScriptCache().remove('rating1');
  return admin();
}

/* ---------- разбор правок дедичем (и князем) ---------- */
const rowKey = (r) => [r[0] instanceof Date ? r[0].getTime() : String(r[0]), r[3], r[6], r[11]].join('|');
/* одна правка = одна запись целиком (решение автора 02.12.2026): поля одной отправки формы — строки листа «Правки»
   с одной датой (до миллисекунды), одной записью и одним автором; считаются, разбираются и оплачиваются как одна правка.
   Старые правки сводятся так же. g.st — внесено (хоть одно поле внесено), новая (что-то ждёт разбора), сомнительно, отклонено. */
const gKey = (r) => [r[0] instanceof Date ? r[0].getTime() : String(r[0]), r[3], r[11]].join('|');
let EG = null;
function editGroups() {
  if (EG) return EG;
  const by = {}, list = [];
  rows('Правки').forEach((r) => { const k = gKey(r); let g = by[k]; if (!g) { g = by[k] = { key: k, rows: [] }; list.push(g); } g.rows.push(r); });
  list.forEach((g) => {
    const st = g.rows.map((r) => String(r[1]).trim() || 'новая'), has = (x) => st.indexOf(x) >= 0;
    g.st = has('внесено') ? 'внесено' : has('новая') || has('внести') ? 'новая' : has('сомнительно') ? 'сомнительно' : 'отклонено';
    g.r = g.rows.find((r) => String(r[1]).trim() === 'внесено') || g.rows[0];
    g.uid = String(g.r[11]);
    g.revs = {}; g.rows.forEach((r) => { if (String(r[14] || '')) g.revs[String(r[14])] = 1; });
    g.chk = g.rows.some((r) => String(r[15] || '').trim());
    g.isCheck = g.rows.every((r) => String(r[6]) === CHECK);
  });
  return (EG = list);
}
const acceptedBy = () => { const acc = {}; editGroups().forEach((g) => { if (g.st === 'внесено') acc[g.uid] = (acc[g.uid] || 0) + 1; }); return acc; };
const reviewedEdits = (uid) => editGroups().filter((g) => g.revs[uid]).length;
function reviewer(u) { const r = rank(u.localId), my = lands(u.localId); return r === GK ? { all: true, my, r } : HOLDERS.indexOf(r) >= 0 && my.length ? { all: false, my, r } : null; }
function queue(u) {
  MEMO = MEMO || {};   // листы и состав волостей читаются один раз на запрос (только чтение)
  const R = reviewer(u); if (!R) return { ok: false, err: 'forbidden' };
  const v = ss().getSheetByName('Правки').getDataRange().getValues(), list = [];
  const reviewed = reviewedEdits(u.localId) + memCount(u.localId) + placeCount(u.localId);
  /* одна карточка = одна правка записи: все новые поля одной отправки вместе (02.12.2026) */
  const by = {};
  for (let i = v.length - 1; i >= 1; i--) {
    const r = v[i], st = String(r[1]).trim() || 'новая', t = pageTarget(r[2]);
    if (st !== 'новая' || String(r[11]) === u.localId || !(R.all || covers(u.localId, R.r, R.my, t) || (docOf(r[2]) && docTrusted(u.localId, docOf(r[2]))))) continue;
    const k = gKey(r);
    if (!by[k]) { if (list.length >= 100) continue;
      by[k] = { group: 1, key: k, date: fd(r[0]), target: t, page: String(r[2]), recId: String(r[3]), sheet: String(r[4]), table: String(r[5]),
        why: String(r[9]), who: String(r[10]), note: String(r[13] || ''), src: String(r[16] || ''), fields: [] }; list.push(by[k]); }
    by[k].fields.unshift({ row: i + 1, key: rowKey(r), col: String(r[6]), old: String(r[7]), now: String(r[8]) });
  }
  return { ok: true, list, places: placeQueue(u), reviewed, all: R.all, lands: R.my, prices: prices() };
}
function review(d, u) {
  const R = reviewer(u); if (!R) return { ok: false, err: 'forbidden' };
  const verdict = String(d.verdict || ''); if (['accept', 'reject', 'pass'].indexOf(verdict) < 0) return { ok: false, err: 'data' };
  const why = s(d.why, 500), nm = s(u.displayName || u.email, 80), day = Utilities.formatDate(new Date(), SITE_TZ, 'yyyy-MM-dd');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss().getSheetByName('Правки'), v = sh.getDataRange().getValues();
    /* правка целиком (02.12.2026): d.key — ключ отправки (gKey), разбираются все её новые поля сразу; d.vals — {ключ поля: значение} поправленные разбирающим.
       Старый сайт (d.row + ключ поля) — одно поле, как раньше */
    let idx = [];
    if (d.group) { v.forEach((r, j) => { if (j > 0 && gKey(r) === String(d.key)) idx.push(j); }); }
    else { let i = (parseInt(d.row, 10) || 0) - 1;
      if (!(i >= 1 && v[i] && rowKey(v[i]) === String(d.key))) i = v.findIndex((r, j) => j > 0 && rowKey(r) === String(d.key));
      if (i >= 1) idx = [i]; }
    if (!idx.length) return { ok: false, err: 'gone' };
    const open_ = idx.filter((i) => (String(v[i][1]).trim() || 'новая') === 'новая');
    if (!open_.length) return { ok: false, err: 'done', status: String(v[idx[0]][1]) };
    const r0 = v[open_[0]];
    if (String(r0[11]) === u.localId) return { ok: false, err: 'own' };
    if (!(R.all || covers(u.localId, R.r, R.my, pageTarget(r0[2])) || (docOf(r0[2]) && docTrusted(u.localId, docOf(r0[2]))))) return { ok: false, err: 'forbidden' };
    const vals = d.vals && typeof d.vals === 'object' ? d.vals : {};
    let st, by = u.localId; const notes = {}, put = {};
    if (verdict === 'accept' && String(r0[3]) === NEW) {   /* новая запись: строка дописывается в лист целиком, NEW → её ID */
      const pairs = open_.filter((i) => String(v[i][6]).trim()).map((i) => { const k = rowKey(v[i]); put[i] = k in vals ? s(vals[k], 1000) : String(v[i][8]); return [String(v[i][6]), put[i]]; }).filter((x) => String(x[1]).trim());
      const res = addRow(r0[5], r0[4], pairs, true, (/образец ID ([^)\s]+)/.exec(String(r0[13] || '')) || [])[1] || '');
      if (!res.id) return { ok: false, err: 'apply', msg: res.err };
      open_.forEach((i) => { sh.getRange(i + 1, 4).setValue(res.id); notes[i] = 'новая запись; принято: ' + nm + ', ' + day + (put[i] != null && put[i] !== String(v[i][8]) ? '; внесено «' + put[i] + '»' : '') + (why ? '; ' + why : ''); });
      st = 'внесено';
    } else if (verdict === 'accept') {
      if (!open_.some((i) => String(v[i][6]).trim())) {   /* правка только комментарием (например, данные съехали в соседнюю колонку): «принять» —
                                                             разбирающий исправляет запись сам (✎ у записи), правка засчитывается (03.12.2026) */
        open_.forEach((i) => { notes[i] = 'принято (без полей — исправлено разбирающим): ' + nm + ', ' + day + (why ? '; ' + why : ''); });
        st = 'внесено';
      } else
      for (const i of open_) {
        const r = v[i]; if (!String(r[6]).trim()) continue;
        if (String(r[6]) === CHECK) { notes[i] = 'проверено, правок нет; принято: ' + nm + ', ' + day + (why ? '; ' + why : ''); continue; }
        if (String(r[6]) === DEL) { const res = delRow(r[5], r[4], r[3]); if (res !== true) return { ok: false, err: 'apply', msg: res };
          notes[i] = 'пустая запись удалена; принято: ' + nm + ', ' + day + (why ? '; ' + why : ''); continue; }
        const k = rowKey(r), val = k in vals ? s(vals[k], 1000) : !d.group && d.value != null ? s(d.value, 1000) : String(r[8]);
        const res = applyEdit(r[5], r[4], r[3], r[6], r[7], val), over = (res !== true && NOTABLE.test(String(res))) || (res === true && /[#&]over=1/.test(String(r[2])));
        if (res !== true && !over) return { ok: false, err: 'apply', msg: String(r[6]) + ': ' + res };   // уже внесённые поля при повторе совпадут («уже стоит»)
        put[i] = val; notes[i] = 'принято: ' + nm + ', ' + day + (val !== String(r[8]) ? '; внесено «' + val + '»' : '') + (over ? '; ' + OVER : '') + (why ? '; ' + why : '');
      }
      st = 'внесено';
    } else if (verdict === 'reject') { st = 'отклонено'; open_.forEach((i) => { notes[i] = 'отклонено: ' + nm + ', ' + day + (why ? '; ' + why : ''); }); }
    else { st = 'сомнительно'; by = ''; open_.forEach((i) => { notes[i] = 'передано составителю: ' + nm + ', ' + day + (why ? '; ' + why : ''); }); }
    if (!String(sh.getRange(1, 15).getValue())) sh.getRange(1, 15).setValue('Рассмотрел (UID)');
    open_.forEach((i) => {
      if (put[i] != null && put[i] !== String(v[i][8])) sh.getRange(i + 1, 9).setValue(txt(put[i]));
      sh.getRange(i + 1, 2).setValue(st);
      sh.getRange(i + 1, 14, 1, 2).setValues([[notes[i] || ('принято: ' + nm + ', ' + day), by]]);
    });
    CacheService.getScriptCache().remove('owners3'); if (st === 'внесено') CacheService.getScriptCache().remove('okrecs');
    return { ok: true, status: st };
  } finally { lock.releaseLock(); }
}

/* внести одну правку в таблицу записи: лист → строка с этим ID → колонка «Поле»; только если там всё ещё «Было» */
/* «Удалить пустую запись» (решение автора 06.12.2026): только если в записи нет ничего, кроме служебных колонок
   (ID, №, лист, кадр, год, дата, пол, проверено, источник). Удаление строки листа — в базе это пометка removed_at (ничего не стирается). */
const DEL = '✕ удалить запись';
const DEL_META = /^(ID|№|лист|листы|кадр|кадры|страниц|год|дата|пол|проверено|источник|документ|ссылка|примечание)/i;
function delRow(url, sheetName, recId) {
  const m = /\/d\/([\w-]{20,})/.exec(String(url || '')) || /^([\w-]{20,})$/.exec(String(url || ''));
  if (!m) return 'нет ссылки на таблицу';
  let book; try { book = SpreadsheetApp.openById(m[1]); } catch (e) { return 'таблица не открылась'; }
  const sh = book.getSheetByName(String(sheetName || '')); if (!sh) return 'нет листа «' + sheetName + '»';
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
  const idCol = head.indexOf('ID') + 1; if (!idCol || /^ИСТ-/.test(String(recId))) return 'на листе нет колонки ID';
  const cell = sh.getRange(2, idCol, Math.max(sh.getLastRow() - 1, 1), 1).createTextFinder(String(recId)).matchEntireCell(true).findNext();
  if (!cell) return true;   /* уже удалена */
  const vals = sh.getRange(cell.getRow(), 1, 1, head.length).getDisplayValues()[0];
  const busy = head.filter((h, i) => h && !DEL_META.test(h) && String(vals[i] || '').trim());
  if (busy.length) return 'запись не пустая (' + busy.slice(0, 3).join(', ') + ')';
  sh.deleteRow(cell.getRow());
  return true;
}
function applyEdit(url, sheetName, recId, col, oldV, newV) {
  const m = /\/d\/([\w-]{20,})/.exec(String(url || '')) || /^([\w-]{20,})$/.exec(String(url || ''));
  if (!m) return 'нет ссылки на таблицу';
  let book; try { book = SpreadsheetApp.openById(m[1]); } catch (e) { return 'таблица не открылась'; }
  const sh = book.getSheetByName(String(sheetName || ''));
  if (!sh) return 'нет листа «' + sheetName + '»';
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
  const idCol = head.indexOf('ID') + 1, fCol = head.indexOf(String(col).trim()) + 1;
  if (!fCol) return 'на листе нет колонки «' + col + '»';
  let rowN;
  const src = /^ИСТ-(?:(.+)-)?(\d+)$/.exec(String(recId));
  if (src && !idCol) {
    /* лист «Источники»: своей колонки ID нет, сайт шлёт «ИСТ-N» = N-я строка данных. Если строки сдвинулись —
       ищем в колонке единственную ячейку с прежним значением */
    /* «ИСТ-<документ>-N» — источник из запасной копии сайта: номер строки листа неизвестен, ищем единственную ячейку с прежним значением */
    rowN = src[1] ? 0 : +src[2] + 1;
    /* общая таблица (Анищенко): колонка «ID документа» — N-я строка источников этого документа (02.12.2026) */
    const dCol = head.indexOf('ID документа') + 1;
    if (src[1] && dCol) {
      const code = src[1].replace(/^ani-/, ''), ds = sh.getRange(2, dCol, Math.max(sh.getLastRow() - 1, 1), 1).getDisplayValues().map((r) => String(r[0]).trim());
      const at = ds.map((v, i) => (v === code ? i : -1)).filter((i) => i >= 0)[+src[2] - 1];
      if (at != null) rowN = at + 2;
    }
    if (!rowN || (String(sh.getRange(rowN, fCol).getDisplayValue()).trim() !== String(oldV || '').trim() && String(oldV || '').trim())) {
      const vals = sh.getRange(2, fCol, Math.max(sh.getLastRow() - 1, 1), 1).getDisplayValues().map((r) => String(r[0]).trim());
      const hit = vals.map((v, i) => (v === String(oldV || '').trim() ? i : -1)).filter((i) => i >= 0);
      if (hit.length === 1) rowN = hit[0] + 2; else if (!rowN) return 'нет строки источника';
    }
  } else {
    if (!idCol) return 'на листе нет колонки ID';
    const cell = sh.getRange(2, idCol, Math.max(sh.getLastRow() - 1, 1), 1).createTextFinder(String(recId)).matchEntireCell(true).findNext();
    if (!cell) return 'нет записи ' + recId;
    rowN = cell.getRow();
  }
  const target = sh.getRange(rowN, fCol);
  const now_ = String(target.getDisplayValue()).trim();
  if (now_ === String(newV || '').trim()) return true;                    // уже стоит предложенное
  const sq = (x) => String(x || '').replace(/\s+/g, '');                 // «1087: 18» = «1087:18»
  if (sq(now_) !== sq(oldV)) return 'в ячейке уже другое значение';
  target.setValue(txt(String(newV)));
  return true;
}

/* сверена ли запись со сканом (колонка «Проверено» = да/так/yes/✓/+) — в момент правки (правило галочки, 01.12.2026) */
function recChecked(url, sheetName, recId) {
  try {
    const m = /\/d\/([\w-]{20,})/.exec(String(url || '')) || /^([\w-]{20,})$/.exec(String(url || ''));
    if (!m || /^ИСТ-/.test(String(recId))) return false;
    const sh = SpreadsheetApp.openById(m[1]).getSheetByName(String(sheetName || '')); if (!sh) return false;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
    const idCol = head.indexOf('ID') + 1, okCol = head.indexOf('Проверено') + 1; if (!idCol || !okCol) return false;
    const cell = sh.getRange(2, idCol, Math.max(sh.getLastRow() - 1, 1), 1).createTextFinder(String(recId)).matchEntireCell(true).findNext();
    return !!cell && /^(да|так|yes|✓|\+)$/i.test(String(sh.getRange(cell.getRow(), okCol).getDisplayValue()).trim());
  } catch (e) { return false; }
}

function prices() {
  const p = { month: 240, item: 60, edit: 1, review: 1, table: 20, tableOff: 25, myto: 30 };
  rows('Цены').forEach((r) => { const k = String(r[0]).trim(), v = Math.max(0, parseInt(r[1], 10) || 0);
    if (k === 'месяц') p.month = v; else if (k === 'таблица') p.table = v; else if (k === 'мыто, %') p.myto = Math.min(v, 90); else if (k === 'скидка за все разделы, %') p.tableOff = Math.min(v, 90); else if (k === 'храм или место') p.item = v; else if (k === 'за правку') p.edit = v; else if (k === 'за 10 разборов') p.review = v; });
  return p;
}

/* ---------- новые места из OSM (решение автора 01.12.2026) ----------
   Деревня OpenStreetMap (o:<id>) при первом действии — заявке, владении, воспоминании, правке названия или точки — сразу
   получает постоянный адрес сайта v:<латинка> (лист «Новые места»). Сайт показывает такую деревню по этому листу как обычную;
   при выкладке Claude переносит новые места в справочник мест (data/spravochnik/mesta-ruchnye.json). */
const NPH = ['Дата', 'OSM', 'Место', 'RU', 'BE', 'EN', 'Широта', 'Долгота', 'Кто', 'UID', 'Обоснование'];   // OSM пусто — места нет в справочнике (старый хутор и т. п.), тогда обоснование обязательно
function newSheet() {
  let sh = ss().getSheetByName('Новые места');
  if (!sh) { sh = ss().insertSheet('Новые места'); sh.setFrozenRows(1); }
  if (String(sh.getRange(1, 11).getValue()) !== NPH[10]) sh.getRange(1, 1, 1, NPH.length).setValues([NPH]);
  return sh;
}
function newPlaces() {
  if (MEMO && MEMO.__newp) return MEMO.__newp;
  const by = {}, osm = {}, sh = ss().getSheetByName('Новые места');
  if (sh) sh.getDataRange().getValues().slice(1).forEach((r) => {
    const o = String(r[1]).replace(/^o:/, ''), v = String(r[2]).replace(/^v:/, ''); if ((o && !/^\d+$/.test(o)) || !/^[a-z0-9-]+$/.test(v)) return;
    by[v] = { osm: o, ru: String(r[3] || ''), be: String(r[4] || ''), en: String(r[5] || ''), lat: +r[6] || null, lng: +r[7] || null, why: String(r[10] || '') }; if (o) osm[o] = v;
    const st = o ? osmSite()[o] : ''; if (st && st !== v) by[v].merge = 'v:' + st;   /* узел OSM потом стал местом сайта — это место его двойник (04.12.2026) */
  });
  const res = { by, osm }; if (MEMO) MEMO.__newp = res; return res;
}
/* одна деревня — один адрес (решение автора 04.12.2026): o:<узел OSM>, ставший местом сайта (data/mesta-vybor.json, поле s), — это место сайта;
   новое место (лист «Новые места»), чей узел OSM потом стал местом сайта, — тоже. Данные не переписываются: адрес приводится при чтении и записи. */
function osmSite() {
  if (MEMO && MEMO.__os) return MEMO.__os;
  const m = siteJson('data/mesta-vybor.json', 'osmsite1', (d) => (d && d.s) || {}) || {};
  if (MEMO) MEMO.__os = m; return m;
}
function toV(t) {
  t = String(t || ''); let m = /^o:(\d+)$/.exec(t);
  if (m) { const st = osmSite()[m[1]]; if (st) return 'v:' + st; const v = newPlaces().osm[m[1]]; return v ? toV('v:' + v) : t; }
  m = /^v:([a-z0-9-]+)$/.exec(t); const n = m && newPlaces().by[m[1]];
  return n && n.merge ? n.merge : t;
}
function osmPlace(d, u) {
  const t = s(d.target, 40), m = /^o:(\d+)$/.exec(t); if (!m) return { ok: false, err: 'data' };
  const st = osmSite()[m[1]]; if (st) return { ok: true, target: 'v:' + st };   /* уже место сайта — второго адреса не заводим (04.12.2026) */
  const had = newPlaces().osm[m[1]]; if (had) return { ok: true, target: toV('v:' + had) };
  const c = CacheService.getScriptCache(), k = 'np_' + u.localId, n = +(c.get(k) || 0);
  if (n >= 20) return { ok: false, err: 'limit' };
  let slug = String(d.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  if (slug.length < 2) slug = 'osm-' + m[1];
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (MEMO) delete MEMO.__newp;
    const np = newPlaces(); if (np.osm[m[1]]) return { ok: true, target: 'v:' + np.osm[m[1]] };
    const taken = (x) => !!np.by[x] || siteMaps().u['v:' + x] !== undefined;
    let v = slug, i = 2; while (taken(v)) v = slug + '-' + i++;
    const la = +d.lat, lo = +d.lng, ok = la > 45 && la < 60 && lo > 18 && lo < 40;
    const sh = newSheet();
    sh.getRange(sh.getLastRow() + 1, 1, 1, NPH.length).setValues([safe([new Date(), 'o:' + m[1], 'v:' + v, s(d.ru, 120), s(d.be, 120), s(d.en, 120), ok ? la : '', ok ? lo : '', s(u.displayName || u.email, 80), u.localId, ''])]);   /* 11-я колонка «Обоснование» (у места из OSM пусто): без неё setValues падал — новое место из OSM не заводилось (найдено сверкой 03.12.2026) */
    if (MEMO) delete MEMO.__newp;
    c.put(k, String(n + 1), 3600); c.remove('owners3');
    return { ok: true, target: 'v:' + v };
  } finally { lock.releaseLock(); }
}

/* ---------- места OSM на карте (решение автора 30.11.2026) ----------
   Населённый пункт из справочника OSM (o:<id>), которого нет среди мест сайта, появляется на карте сам,
   если у него есть владелец (лист «Люди», колонка G), воспоминание (сайт зовёт osmAdd после записи) или правка названия/точки.
   Отметка «на карте» — строка листа «Места» с полем «на карте». Название и точку можно править, как у мест сайта. */
function osmList(o) {
  const set = {};
  Object.keys(o || {}).forEach((t) => { if (/^o:\d+$/.test(t)) set[t] = 1; });
  const sh = ss().getSheetByName('Места');
  if (sh) sh.getDataRange().getValues().slice(1).forEach((r) => { const t = String(r[1]); if (/^o:\d+$/.test(t) && placeLive(r)) set[t] = 1; });
  if (ss().getSheetByName('Воспоминания')) rows('Воспоминания').forEach((r) => { const t = String(r[2]); if (/^o:\d+$/.test(t) && String(r[3]).trim() === 'подтверждено') set[t] = 1; });
  return Object.keys(set).filter((t) => !osmSite()[t.slice(2)]);   /* узел, ставший местом сайта, отдельной точкой не выводится (04.12.2026) */
}
function osmAdd(d, u) {
  const t = s(d.target, 40);
  if (!/^o:\d+$/.test(t)) return { ok: false, err: 'data' };
  if (osmSite()[t.slice(2)]) return { ok: true, had: true };   /* уже место сайта */
  const sh = placesSheet();
  if (sh.getDataRange().getValues().slice(1).some((r) => String(r[1]) === t && placeLive(r))) return { ok: true, had: true };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { sh.getRange(sh.getLastRow() + 1, 1, 1, PH.length).setValues([safe([new Date(), t, 'на карте', '', 'да', s(u.displayName || u.email, 80), u.localId, '', '', 'osm-' + t.slice(2)])]); }
  finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('owners3');
  return { ok: true };
}

/* ---------- состав прихода (решение автора 01.12.2026) ----------
   Калятар храма (и великий князь; державца и староста — в своей волости и уезде, как с правками) добавляет деревни
   в «Деревни прихода» на странице храма и убирает их. Лист «Состав приходов» (создаётся сам):
   Дата | Приход (p:) | Действие (добавлена / убрана) | Место (v:/o:) | Название | Кто | UID.
   В силе последнее действие по паре «приход + место»; сайт получает сводку в owners() → sostav. */
const SOH = ['Дата', 'Приход', 'Действие', 'Место', 'Название', 'Кто', 'UID'];
function sostavSheet() {
  let sh = ss().getSheetByName('Состав приходов');
  if (!sh) { sh = ss().insertSheet('Состав приходов'); sh.setFrozenRows(1); sh.getRange(1, 1, 1, SOH.length).setValues([SOH]); }
  return sh;
}
function sostavEdit(d, u) {
  const p = s(d.p, 80), place = toV(s(d.place, 80)), op = d.op === 'remove' ? 'убрана' : d.op === 'add' ? 'добавлена' : '';
  if (!/^p:[a-z0-9-]+$/.test(p) || !/^(v:[a-z0-9-]+|o:\d+)$/.test(place) || !op) return { ok: false, err: 'data' };
  if (!canApply(u.localId, p)) return { ok: false, err: 'forbidden' };
  const sh = sostavSheet(), lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { sh.getRange(sh.getLastRow() + 1, 1, 1, SOH.length).setValues([safe([new Date(), p, op, place, s(d.name, 120), s(u.displayName || u.email, 80), u.localId])]); }
  finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('owners3');
  return { ok: true, sostav: sostavMap() };
}
function sostavMap() {
  const sh = ss().getSheetByName('Состав приходов'); if (!sh) return {};
  const last = {};
  sh.getDataRange().getValues().slice(1).forEach((r) => { const p = String(r[1]), t = toV(String(r[3])); if (p && t) last[p + '|' + t] = [String(r[2]).trim(), String(r[4] || '')]; });   // двойники — одним адресом (04.12.2026)
  const m = {};
  Object.keys(last).forEach((k) => { const [p, t] = k.split('|'), [op, nm] = last[k], e = m[p] = m[p] || { add: {}, del: [] };
    if (op === 'убрана') e.del.push(t); else e.add[t] = nm; });
  return m;
}

/* ---------- состав волостей (решение автора 01.12.2026) ----------
   Державца — в своей волости, староста — в волостях своего уезда (и великий князь) добавляют деревни в волость, убирают и
   переносят между своими волостями. Деревня — из справочника (места сайта v:, населённые пункты OSM o:) или новая, которой
   в справочнике нет (старый хутор и т. п.): тогда короткое обоснование, откуда она известна, обязательно (volostNew).
   Лист «Состав волостей»: Дата | Волость (w:) | Действие (добавлена / убрана) | Место | Название | Обоснование | Кто | UID;
   в силе последнее действие по паре (волость, место). При выкладке Claude переносит состав в data/spravochnik/volosti.json. */
const VSH = ['Дата', 'Волость', 'Действие', 'Место', 'Название', 'Обоснование', 'Кто', 'UID'];
function volostSheet() {
  let sh = ss().getSheetByName('Состав волостей');
  if (!sh) { sh = ss().insertSheet('Состав волостей'); sh.setFrozenRows(1); sh.getRange(1, 1, 1, VSH.length).setValues([VSH]); }
  return sh;
}
function volostMap() {
  if (MEMO && MEMO.__vol) return MEMO.__vol;
  const sh = ss().getSheetByName('Состав волостей'), last = {}, m = { add: {}, del: {}, names: {}, ok: {} };   /* ok — «Верно» (проверена), всегда есть: по нему страница знает, что сервер умеет «Верно» (04.12.2026) */
  if (sh) sh.getDataRange().getValues().slice(1).forEach((r, i) => { const w = String(r[1]).replace(/^w:/, ''), t = toV(String(r[3])), op = String(r[2]).trim();
    if (!w || !t) return;
    if (op === 'проверена') { m.ok[t] = w; return; }   /* «Верно» не меняет состав: add/del считаются без этих строк */
    last[w + '|' + t] = [i, op, String(r[4] || '')]; });   // o:, ставшие v:, — как v: (01.12.2026)
  Object.keys(last).sort((a, b) => last[a][0] - last[b][0]).forEach((k) => { const [w, t] = k.split('|'), [, op, nm] = last[k];
    if (op === 'убрана') { if (m.add[t] === w) delete m.add[t]; m.del[t] = w; } else { m.add[t] = w; if (m.del[t] === w) delete m.del[t]; if (nm) m.names[t] = nm; } });
  if (MEMO) MEMO.__vol = m; return m;
}
/* деревни, добавленные человеком в волость (лист «Состав волостей», решение автора 01.12.2026): по грошу за каждую,
   если она и сейчас в этой волости по его записи (последнее действие по паре — «добавлена» им); перенос не считается */
function volAdded(uid) {   /* счёт по всем людям — один раз за запрос (MEMO.__va): рейтинг зовёт wallet для каждого человека */
  if (!(MEMO && MEMO.__va)) {
    const sh = ss().getSheetByName('Состав волостей'), n = {};
    if (sh) { const last = {}; sh.getDataRange().getValues().slice(1).forEach((r) => { const k = String(r[1]) + '|' + String(r[3]); if (String(r[1]) && String(r[3]) && String(r[2]).trim() !== 'проверена') last[k] = [String(r[2]).trim(), String(r[7])]; });
      Object.keys(last).forEach((k) => { if (last[k][0] === 'добавлена') n[last[k][1]] = (n[last[k][1]] || 0) + 1; }); }
    if (!MEMO) return n[uid] || 0;
    MEMO.__va = n;
  }
  return MEMO.__va[uid] || 0;
}
function canVolost(uid, w) {
  const r = rank(uid); if (r === GK) return true;
  const my = lands(uid);
  if (r === 'державца' && my.indexOf('w:' + w) >= 0) return true;
  if (r === 'староста') { const uz = siteMaps().wu[w]; return (!!uz && my.indexOf('u:' + uz) >= 0) || my.indexOf('w:' + w) >= 0; }
  return false;
}
function volostRow(w, op, place, name, why, u) {
  const sh = volostSheet();
  sh.getRange(sh.getLastRow() + 1, 1, 1, VSH.length).setValues([safe([new Date(), 'w:' + w, op, place, s(name, 120), s(why, 500), s(u.displayName || u.email, 80), u.localId])]);
  if (MEMO) delete MEMO.__vol;
}
function volostEdit(d, u) {
  const w = s(d.w, 80).replace(/^w:/, ''), to = s(d.to, 80).replace(/^w:/, ''), place = toV(s(d.place, 80));
  const op = d.op === 'remove' ? 'убрана' : d.op === 'add' ? 'добавлена' : d.op === 'move' ? 'move' : d.op === 'check' ? 'проверена' : '';   /* check — «Верно» в «Проверить волости 1909 г.» (04.12.2026): без грошей */
  /* храм (p:) — только «Верно»: он в волости своей деревни, переносить его нечего (06.12.2026) */
  if (!/^[a-z0-9-]+$/.test(w) || !(/^(v:[a-z0-9-]+|o:\d+)$/.test(place) || (op === 'проверена' && /^p:[a-z0-9-]+$/.test(place))) || !op || (op === 'move' && !/^[a-z0-9-]+$/.test(to))) return { ok: false, err: 'data' };
  if (!canVolost(u.localId, w) || (op === 'move' && !canVolost(u.localId, to))) return { ok: false, err: 'forbidden' };
  if (op === 'убрана') {   /* убрать можно только пустую деревню: без дедича, записей, упоминаний в документах и воспоминаний (решение автора 01.12.2026); перенос — можно */
    const busy = placeBusy(place, s(d.place, 80));
    if (busy) return { ok: false, err: busy };
  }
  if (op === 'добавлена' && volostOf(place) === 'w:' + w) return { ok: false, err: 'dup' };   /* уже в этой волости */
  if (op === 'проверена' && volostOf(place) !== 'w:' + w) return { ok: false, err: 'data' };   /* «Верно» — только той волости, где место стоит сейчас */
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (op === 'move') { volostRow(w, 'убрана', place, d.name, d.why, u); volostRow(to, 'перенесена', place, d.name, d.why, u); }   // перенос монет не даёт
    else volostRow(w, op, place, d.name, d.why, u);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('owners3');
  dedichyLater();
  return { ok: true, volosti: volostMap() };
}
/* места сайта, у которых есть записи (ревизии, списки, переписи, инвентари) — data/villages.json, кэш 6 ч */
function recordPlaces() {
  const c = CacheService.getScriptCache(); let v = c.get('recplaces');
  if (v === null) {
    try { const r = UrlFetchApp.fetch('https://jankaby.com/data/villages.json', { muteHttpExceptions: true });
      v = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).filter((x) => (x.revisions || []).length).map((x) => x.id).join(',') : ''; } catch (e) { v = ''; }
    try { c.put('recplaces', v, 21600); } catch (e) {}
  }
  return v ? v.split(',') : [];
}
/* ---------- «убрать можно только пустую деревню», «без дублей» (решение автора 01.12.2026, план 3а, п. 10) ---------- */
/* JSON с сайта, кэш 6 ч (только небольшие ответы — в кэш влезает до 100 КБ) */
function siteJson(path, key, pack) {
  const c = CacheService.getScriptCache(); let v = c.get(key);
  if (v === null) {
    try { const r = UrlFetchApp.fetch('https://jankaby.com/' + path, { muteHttpExceptions: true }); v = r.getResponseCode() === 200 ? JSON.stringify(pack(JSON.parse(r.getContentText()))) : 'null'; } catch (e) { v = 'null'; }
    try { c.put(key, v, 21600); } catch (e) {}
  }
  return JSON.parse(v);
}
/* деревни, упомянутые в метриках (data/upominanija.json сайта): id мест сайта */
function mentionedPlaces() { return siteJson('data/upominanija.json', 'upom1', (d) => Object.keys(d || {})) || []; }
/* опубликованные воспоминания места (Firestore, открытые для чтения) */
function hasMemories(place, alias) {
  try {
    const vals = [place, alias].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).map((x) => ({ stringValue: x }));
    const q = { structuredQuery: { from: [{ collectionId: 'stories' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'target' }, op: 'IN', value: { arrayValue: { values: vals } } } },
      { fieldFilter: { field: { fieldPath: 'status' }, op: 'IN', value: { arrayValue: { values: [{ stringValue: 'published' }, { stringValue: 'verified' }] } } } }] } }, limit: 1 } };
    const r = UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents:runQuery?key=${API_KEY}`,
      { method: 'post', contentType: 'application/json', payload: JSON.stringify(q), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return false;
    return JSON.parse(r.getContentText()).some((x) => x.document);
  } catch (e) { return false; }
}
/* почему деревню нельзя убрать: owned — есть дедич; records — есть записи; mentions — упоминается в документах; memories — есть воспоминания */
function placeBusy(place, alias) {
  const ids = [place, alias].filter(Boolean);
  if (rows('Люди').some((r) => String(r[6] || '').split(',').map((x) => toV(x.trim())).some((x) => ids.indexOf(x) >= 0))) return 'owned';
  const v = ids.filter((x) => /^v:/.test(x)).map((x) => x.slice(2));
  if (v.some((x) => recordPlaces().indexOf(x) >= 0)) return 'records';
  if (v.some((x) => mentionedPlaces().indexOf(x) >= 0)) return 'mentions';
  if (hasMemories(place, alias)) return 'memories';
  return '';
}
/* та же деревня в той же точке: место сайта или новое место с тем же названием ближе 300 м */
const nameKey = (x) => String(x || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-яіўë0-9]+/g, '');
function samePlaceNear(names, lat, lng) {
  if (!(lat > 45 && lat < 60 && lng > 18 && lng < 40)) return '';
  const want = names.map(nameKey).filter(Boolean); if (!want.length) return '';
  const near = (la, lo) => { const dy = (la - lat) * 111320, dx = (lo - lng) * 111320 * Math.cos(lat * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy) <= 300; };
  const V = siteJson('data/villages.json', 'vill1', (d) => d.filter((x) => x.lat && x.lng).map((x) => [x.id, nameKey(x.name && x.name.ru), nameKey(x.name && x.name.be), Math.round(x.lat * 1e5) / 1e5, Math.round(x.lng * 1e5) / 1e5])) || [];
  const hit = V.find((x) => (want.indexOf(x[1]) >= 0 || want.indexOf(x[2]) >= 0) && near(x[3], x[4]));
  if (hit) return 'v:' + hit[0];
  const np = newPlaces().by;
  const vm = volostMap(), gone = (id) => !np[id].osm && vm.del['v:' + id] && !vm.add['v:' + id];   /* новое место, убранное из волости, — удалено: не мешает добавить заново (05.12.2026) */
  const k = Object.keys(np).find((id) => np[id].lat && !gone(id) && (want.indexOf(nameKey(np[id].ru)) >= 0 || want.indexOf(nameKey(np[id].be)) >= 0) && near(np[id].lat, np[id].lng));
  return k ? 'v:' + k : '';
}
/* новая деревня, которой нет в справочнике: адрес v:<латинка> в листе «Новые места» (без OSM) + сразу в волость */
function volostNew(d, u) {
  const w = s(d.w, 80).replace(/^w:/, ''), ru = s(d.ru, 120).trim(), why = s(d.why, 500).trim();
  if (!/^[a-z0-9-]+$/.test(w) || ru.length < 2) return { ok: false, err: 'data' };
  if (s(d.be, 120).trim().length < 2) return { ok: false, err: 'be' };   /* 05.12.2026: название по-белорусски и точка обязательны (решение автора) */
  { const la = +d.lat, lo = +d.lng; if (!(la > 45 && la < 60 && lo > 18 && lo < 40)) return { ok: false, err: 'coords' }; }
  if (why.length < 15) return { ok: false, err: 'why' };
  if (!(w in siteMaps().wu)) return { ok: false, err: 'data' };   /* только существующая волость (05.12.2026: князю разрешено в любую) */
  if (!canVolost(u.localId, w)) return { ok: false, err: 'forbidden' };
  { const same = samePlaceNear([ru, s(d.be, 120)], +d.lat, +d.lng); if (same) return { ok: false, err: 'dup', target: same }; }   /* та же деревня в той же точке */
  const c = CacheService.getScriptCache(), k = 'np_' + u.localId, n = +(c.get(k) || 0);
  if (n >= 20) return { ok: false, err: 'limit' };
  let slug = String(d.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  if (slug.length < 2) slug = 'miesca';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  let v = slug;
  try {
    if (MEMO) delete MEMO.__newp;
    const np = newPlaces(), taken = (x) => !!np.by[x] || siteMaps().u['v:' + x] !== undefined;
    let i = 2; while (taken(v)) v = slug + '-' + i++;
    const la = +d.lat, lo = +d.lng, ok = la > 45 && la < 60 && lo > 18 && lo < 40;
    const sh = newSheet();
    sh.getRange(sh.getLastRow() + 1, 1, 1, NPH.length).setValues([safe([new Date(), '', 'v:' + v, ru, s(d.be, 120), s(d.en, 120), ok ? la : '', ok ? lo : '', s(u.displayName || u.email, 80), u.localId, why])]);
    if (MEMO) delete MEMO.__newp;
    volostRow(w, 'добавлена', 'v:' + v, ru, why, u);
    c.put(k, String(n + 1), 3600); c.remove('owners3');
  } finally { lock.releaseLock(); }
  dedichyLater();
  return { ok: true, target: 'v:' + v, volosti: volostMap(), newp: newPlaces().by };
}

/* ---------- копия владений в Firestore (dedichy/<uid>) — по ней правила Firestore дают проверять воспоминания (01.12.2026) ----------
   Раньше её писала только страница «Управление» великого князя и только по справочнику сайта: деревни, которые державцы
   и старосты добавили в волость («Деревни волости»), в неё не попадали, и воспоминания этих деревень им на проверку не шли.
   Теперь список считает сервер (живой состав волостей, храмы — по волости своего места) и сам пишет его в Firestore
   после каждой смены сословия, владений или состава волости. Нужен доступ cloud-platform (или datastore) в appsscript.json —
   тот же, что для verifyEmail. Если запись не удалась, список пишет «Управление» (action dedichy отдаёт want). */
function dedichyWant() {
  MEMO = MEMO || {};
  const M = siteMaps(), ov = volostMap(), all = {};
  Object.keys(M.u).concat(Object.keys(M.w), Object.keys(ov.add), Object.keys(M.pv)).forEach((t) => { all[toV(t)] = 1; });
  const want = {};
  rows('Люди').forEach((r) => {
    const rk = normRank(r[5]); if (rk === 'крестьянин' || !r[0]) return;
    const ls = String(r[6] || '').split(',').map((x) => toV(x.trim())).filter(Boolean); if (!ls.length) return;
    const l = {}, ws = ls.filter((x) => x[0] === 'w'), us = ls.filter((x) => x[0] === 'u');
    ls.forEach((t) => { if (t[0] !== 'u' && t[0] !== 'w') l[t] = 1; });
    const byW = (rk === 'державца' || rk === 'староста') && ws.length, byU = rk === 'староста' && us.length;
    if (byW || byU) Object.keys(all).forEach((t) => { if ((byW && ws.indexOf(volostOf(t)) >= 0) || (byU && us.indexOf(uezdOf(t)) >= 0)) l[t] = 1; });
    const a = Object.keys(l).sort(); if (a.length) want[String(r[0])] = a;
  });
  return want;
}
function dedichySync() {
  const want = dedichyWant();
  const H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': FB_PROJECT };
  const base = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/dedichy`;
  const have = {}; let tok = '';
  do {
    const r = UrlFetchApp.fetch(base + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''), { headers: H, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return { ok: false, err: 'firestore', msg: r.getContentText().slice(0, 300), want };
    const j = JSON.parse(r.getContentText());
    (j.documents || []).forEach((x) => { have[x.name.split('/').pop()] = ((((x.fields || {}).lands || {}).arrayValue || {}).values || []).map((v) => v.stringValue).join(','); });
    tok = j.nextPageToken || '';
  } while (tok);
  const req = [];
  Object.keys(want).forEach((uid) => { if (have[uid] !== want[uid].join(',')) req.push({ url: base + '/' + uid, method: 'patch', contentType: 'application/json', headers: H, muteHttpExceptions: true,
    payload: JSON.stringify({ fields: { lands: { arrayValue: { values: want[uid].map((t) => ({ stringValue: t })) } } } }) }); });
  Object.keys(have).forEach((uid) => { if (!want[uid]) req.push({ url: base + '/' + uid, method: 'delete', headers: H, muteHttpExceptions: true }); });
  const bad = (req.length ? UrlFetchApp.fetchAll(req) : []).filter((r) => r.getResponseCode() >= 300);
  return bad.length ? { ok: false, err: 'firestore', msg: bad[0].getContentText().slice(0, 300), want } : { ok: true, changed: req.length, want };
}
/* после правки — не ломая её ответа: ошибка записи в Firestore только в журнал */
function dedichyLater() { try { const r = dedichySync(); if (!r.ok) console.warn('dedichy', r.msg); } catch (e) { console.warn('dedichy', e); } }

/* ---------- подтвердить почту вручную (решение автора 30.11.2026) ----------
   Если письмо Firebase с подтверждением не доходит (часто mail.ru), великий князь подтверждает почту сам:
   Identity Toolkit (Firebase Auth) от имени владельца проекта. Нужен доступ cloud-platform в манифесте скрипта (appsscript.json).
   Первый раз — запустить в редакторе podtverditPochtu(): Google спросит разрешение. */
function verifyEmail(d) {
  const email = s(d.email, 200).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, err: 'data' };
  const H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': FB_PROJECT };
  const base = `https://identitytoolkit.googleapis.com/v1/projects/${FB_PROJECT}/accounts`;
  const call = (m, body) => UrlFetchApp.fetch(base + ':' + m, { method: 'post', contentType: 'application/json', headers: H, payload: JSON.stringify(body), muteHttpExceptions: true });
  const r = call('lookup', { email: [email] });
  if (r.getResponseCode() !== 200) return { ok: false, err: 'api', msg: r.getContentText().slice(0, 300) };
  const users = JSON.parse(r.getContentText()).users || [];
  if (!users.length) return { ok: false, err: 'nouser' };
  const u = users[0], via = (u.providerUserInfo || []).map((x) => x.providerId).join(', ') || 'password';
  if (u.emailVerified) return { ok: true, already: true, uid: u.localId, via, disabled: !!u.disabled };
  const r2 = call('update', { localId: u.localId, emailVerified: true });
  if (r2.getResponseCode() !== 200) return { ok: false, err: 'api', msg: r2.getContentText().slice(0, 300) };
  return { ok: true, uid: u.localId, via, disabled: !!u.disabled };
}
/* ---------- «Не приходит письмо?» (06.12.2026, решение автора) ----------
   Человек оставляет почту (без входа) — строка в листе «Подтверждение почты» и письмо великому князю; в «Управлении» —
   список просьб с кнопкой «Подтвердить» (verifyEmail). Подтверждает только князь и только существующий аккаунт. */
const VAH = ['Дата', 'Почта', 'Пояснение', 'Статус', 'Когда'];
function vaSheet() { let sh = ss().getSheetByName('Подтверждение почты'); if (!sh) { sh = ss().insertSheet('Подтверждение почты'); sh.setFrozenRows(1); sh.getRange(1, 1, 1, VAH.length).setValues([VAH]); } return sh; }
function verifyAsk(d) {
  const email = s(d.email, 200).trim().toLowerCase(), note = s(d.note, 300).trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, err: 'data' };
  const c = CacheService.getScriptCache(), all = +(c.get('va_all') || 0);
  if (c.get('va_' + email) || all >= 30) return { ok: true, again: true };   /* та же почта — раз в час; всего — 30 в час */
  c.put('va_' + email, '1', 3600); c.put('va_all', String(all + 1), 3600);
  const sh = vaSheet();
  if (rows('Подтверждение почты').some((r) => String(r[1]).toLowerCase() === email && !String(r[3] || ''))) return { ok: true, again: true };
  sh.appendRow(safe([new Date(), email, note, '', '']));
  MEMO = {};
  try {
    const gk = rows('Люди').find((r) => normRank(r[5]) === GK && r[2]);
    if (gk) MailApp.sendEmail({ to: String(gk[2]), name: 'Янка | Janka', subject: 'Просьба подтвердить почту: ' + email,
      body: 'На сайте «Янка | Janka» просят подтвердить почту вручную: ' + email + (note ? '\nПояснение: ' + note : '') + '\n\nПодтвердить: «Управление» → «Подтвердить почту вручную» (https://jankaby.com/admin.html#adm-verify).' });
  } catch (e) { console.warn('verifyAsk mail', e); }
  return { ok: true };
}
function verifyAskList() {
  if (!ss().getSheetByName('Подтверждение почты')) return [];   /* лист появится с первой просьбой */
  return rows('Подтверждение почты').filter((r) => r[1] && !String(r[3] || ''))
    .map((r) => ({ email: String(r[1]), note: String(r[2] || ''), date: r[0] instanceof Date ? Utilities.formatDate(r[0], SITE_TZ, 'yyyy-MM-dd HH:mm') : String(r[0] || '') })).reverse();
}
function verifyAskMark(email, st) {
  const e = s(email, 200).trim().toLowerCase(); if (!e) return;
  const sh = ss().getSheetByName('Подтверждение почты'); if (!sh) return;
  const v = sh.getDataRange().getValues();
  v.forEach((r, i) => { if (i && String(r[1]).toLowerCase() === e && !String(r[3] || '')) sh.getRange(i + 1, 4, 1, 2).setValues([[st, new Date()]]); });
  MEMO = {};
}
function podtverditPochtu() { Logger.log(JSON.stringify(verifyEmail({ email: 'anatol.anisko@mail.ru' }))); }

/* ---------- заявки на владение (решение автора 30.11.2026) ----------
   Человек заявляет права на деревню без дедича (или на калятарство храма — калятаров может быть несколько) и обосновывает их;
   великий князь в «Управлении» принимает или отклоняет. Принятая заявка: место добавляется во владения, крестьянин становится шляхтичем.
   Лист «Заявки»: Дата, Цель, Кто, UID, Почта, Обоснование, Статус (новая / принята / отклонена), Рассмотрел, Ответ. */
const CLH = ['Дата', 'Цель', 'Кто', 'UID', 'Почта', 'Обоснование', 'Статус', 'Рассмотрел', 'Ответ'];
function claimSheet() {
  let sh = ss().getSheetByName('Заявки');
  if (!sh) { sh = ss().insertSheet('Заявки'); sh.getRange(1, 1, 1, CLH.length).setValues([CLH]); sh.setFrozenRows(1); }
  return sh;
}
function holderOf(t) {   // у места (v:, o:) один дедич
  const r = rows('Люди').find((x) => String(x[6] || '').split(',').map((y) => y.trim()).indexOf(t) >= 0);
  return r ? String(r[0]) : '';
}
function claim(d, u) {
  const t = toV(s(d.target, 120)), why = s(d.why, 2000).trim();
  if (!/^([pv]:[a-z0-9-]+|o:\d+)$/.test(t)) return { ok: false, err: 'data' };
  if (why.length < 30) return { ok: false, err: 'short' };
  if (lands(u.localId).indexOf(t) >= 0) return { ok: false, err: 'have' };
  if (t[0] !== 'p' && holderOf(t)) return { ok: false, err: 'taken' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = claimSheet(), v = sh.getDataRange().getValues().slice(1);
    const mine = v.filter((r) => String(r[3]) === u.localId && String(r[6]).trim() === 'новая');
    if (mine.some((r) => String(r[1]) === t)) return { ok: false, err: 'dup' };
    if (mine.length >= 5) return { ok: false, err: 'limit' };
    sh.getRange(sh.getLastRow() + 1, 1, 1, CLH.length).setValues([safe([new Date(), t, s(u.displayName, 80), u.localId, s(u.email, 120), why, 'новая', '', ''])]);
  } finally { lock.releaseLock(); }
  return { ok: true };
}
function claimList(uid) {
  const sh = ss().getSheetByName('Заявки'); if (!sh) return [];
  const v = sh.getDataRange().getValues().slice(1).map((r, i) => ({ row: i + 2, date: fd(r[0]), target: String(r[1]), name: String(r[2]), uid: String(r[3]), email: String(r[4]),
    why: String(r[5]), status: String(r[6]).trim(), note: String(r[8] || '') }));
  if (uid) return v.filter((x) => x.uid === uid).reverse().slice(0, 20).map((x) => ({ date: x.date, target: x.target, status: x.status, note: x.note }));
  return v.filter((x) => x.status === 'новая').concat(v.filter((x) => x.status !== 'новая').reverse().slice(0, 20));
}
function claimReview(d, u) {
  const sh = claimSheet(), row = parseInt(d.row, 10) || 0, verdict = String(d.verdict || ''), note = s(d.note, 500);
  if (row < 2 || ['accept', 'reject'].indexOf(verdict) < 0) return { ok: false, err: 'data' };
  const r = sh.getRange(row, 1, 1, CLH.length).getValues()[0];
  if (String(r[6]).trim() !== 'новая') return { ok: false, err: 'done' };
  const t = String(r[1]), uid = String(r[3]);
  if (verdict === 'accept') {
    const P = ss().getSheetByName('Люди'), v = P.getRange(1, 1, Math.max(P.getLastRow(), 1), 7).getValues();
    const i = v.findIndex((x) => String(x[0]) === uid); if (i < 1) return { ok: false, err: 'nouser' };
    if (t[0] !== 'p') { const h = holderOf(t); if (h && h !== uid) return { ok: false, err: 'taken' }; }
    const ls = String(v[i][6] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (ls.indexOf(t) < 0) ls.push(t);
    P.getRange(i + 1, 7).setValue(ls.join(', '));
    if (normRank(v[i][5]) === 'крестьянин') P.getRange(i + 1, 6).setValue('шляхтич');
    const c = CacheService.getScriptCache(); c.remove('owners3'); c.remove('r_' + uid);
    vestLands(uid, [t]);
  }
  sh.getRange(row, 7, 1, 3).setValues([[verdict === 'accept' ? 'принята' : 'отклонена', s(u.displayName || GK, 80), note]]);
  return admin();
}

/* ---------- экономика (решения автора 30.11.2026) ----------
   Правка = исправление записи (внесено или отклонено), заявка места — название / точка / объединение (принята или отклонена),
   воспоминание (подтверждено или удалено). Автору — 1 грош за каждую ВНЕСЁННУЮ свою правку и подтверждённое воспоминание.
   Владельцам — «доход с владений» с чужих правок на их землях: дедичу (деревня) — 1 за каждые 10, калятару (храм) — 1 за 25
   (у храма калятаров несколько), державце — 1 за 25 в волости, старосте — 1 за 50 в уезде, великому князю — 1 за 100 по всему проекту.
   Свои правки дают только грош автору. */
const LAND = { d: 10, k: 20, w: 25, u: 50, all: 100 };   // калятар — 1 с 20 (решение автора 01.12.2026, было 25)
function siteMaps() {   /* data/uezd-map.json сайта: u — уезд места, w — волость места (mw), wu — уезд волости, pv — место храма; кэш 6 ч */
  if (MEMO && MEMO.__maps) return MEMO.__maps;
  const c = CacheService.getScriptCache(), K = ['umap', 'wmap', 'wuez', 'pvmap'], hit = c.getAll(K);
  let v = K.map((k) => hit[k]);
  if (v.some((x) => !x)) {
    let j = { m: {}, mw: {}, w: {}, pv: {} };
    try { const r = UrlFetchApp.fetch('https://jankaby.com/data/uezd-map.json', { muteHttpExceptions: true }); if (r.getResponseCode() === 200) j = JSON.parse(r.getContentText()); } catch (e) {}
    const wu = {}; Object.keys(j.w || {}).forEach((k) => { wu[k] = (j.w[k] || {}).uezd || ''; });
    v = [j.m || {}, j.mw || {}, wu, j.pv || {}].map((x) => JSON.stringify(x));
    try { const o = {}; K.forEach((k, i) => { o[k] = v[i]; }); c.putAll(o, 21600); } catch (e) {}
  }
  const out_ = { u: JSON.parse(v[0]), w: JSON.parse(v[1]), wu: JSON.parse(v[2]), pv: JSON.parse(v[3]) }; if (MEMO) MEMO.__maps = out_; return out_;
}
/* у подтверждённых до 30.11 воспоминаний автор не записан — берём из Firestore (опубликованные читаются без входа) */
function memFill() {
  const c = CacheService.getScriptCache(); if (c.get('memfill')) return;
  const sh = ss().getSheetByName('Воспоминания'); if (!sh || sh.getLastRow() < 2) { c.put('memfill', '1', 21600); return; }
  memSheet();
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues(), need = [];
  v.forEach((r, i) => { if (!String(r[7] || '') && String(r[1])) need.push(i); });
  if (need.length) {
    const res = UrlFetchApp.fetchAll(need.map((i) => ({ url: `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/stories/${v[i][1]}`, muteHttpExceptions: true })));
    res.forEach((r, k) => { if (r.getResponseCode() !== 200) return; const f = JSON.parse(r.getContentText()).fields || {};
      const a = (f.authorUid || {}).stringValue || ''; if (a) sh.getRange(need[k] + 2, 8).setValue(a); });
    if (MEMO) delete MEMO['Воспоминания'];
  }
  c.put('memfill', '1', 21600);
}
/* все внесённые правки: { t — храм/место, a — автор } */
function events() {
  if (MEMO && MEMO.__ev) return MEMO.__ev;
  const ev = [];   // t — храм/место, a — автор, k — e (запись) / p (место) / m (воспоминание), ok — внесено (грош автору)
  editGroups().forEach((g) => { if ((g.st === 'внесено' || g.st === 'отклонено') && !g.chk) ev.push({ t: pageTarget(g.r[2]), a: g.uid, k: 'e', ok: g.st === 'внесено' }); });   /* правка = запись целиком */
  const sh = ss().getSheetByName('Места');
  if (sh) { const seen_ = {}; sh.getDataRange().getValues().slice(1).forEach((r) => { const q = String(r[9]), st = String(r[7]).trim();
    if (!q || seen_[q] || (st !== 'внесено' && st !== 'отклонено')) return; seen_[q] = 1; ev.push({ t: String(r[1]), a: String(r[6]), k: 'p', ok: st === 'внесено' }); }); }
  try { memFill(); } catch (e) {}
  if (ss().getSheetByName('Воспоминания')) rows('Воспоминания').forEach((r) => { const act = String(r[3]).trim();
    if (act === 'подтверждено' || /^удалено/.test(act)) ev.push({ t: String(r[2]), a: String(r[7] || ''), k: 'm', ok: act === 'подтверждено' }); });
  if (MEMO) MEMO.__ev = ev; return ev;
}
function landIncome(uid, r, ls) {
  r = r || rank(uid); const my = {}; (ls || lands(uid)).forEach((x) => { my[x] = 1; });
  const c = { d: 0, k: 0, w: 0, u: 0, all: 0, coins: 0 };
  if (r !== GK && !Object.keys(my).length) return c;
  const W = {}, U = {}, wOf = (t) => (t in W ? W[t] : (W[t] = volostOf(t))), uOf = (t) => (t in U ? U[t] : (U[t] = uezdOf(t)));   /* живой состав волостей (01.12.2026) */
  events().forEach((e) => {
    if (e.a === uid || !e.t) return;
    const t = toV(e.t);
    if (my[t]) { if (t[0] === 'p') c.k++; else c.d++; }
    if ((r === 'державца' || r === 'староста') && my[wOf(t)]) c.w++;
    if (r === 'староста' && my[uOf(t)]) c.u++;
    if (r === GK) c.all++;
  });
  c.coins = ['d', 'k', 'w', 'u', 'all'].reduce((a, x) => a + Math.floor(c[x] / LAND[x]), 0);
  return c;
}
/* ---------- доля от присланных дел (решение автора 01.12.2026, план, раздел 3а) ----------
   Начисление за дело — строка листа «Операции» с колонкой G «Место дела» (v:<место>, o:<OSM>, p:<храм>). Держатели этого места,
   кроме самого отправителя, получают долю от суммы: дедич места — 2 %, калятар храма — 0,5 %, державца волости места — 1 %,
   староста уезда места — 0,5 %. Доли складываются в дробях, выплачивается целая часть (остаток копится до целого гроша).
   Великий князь доли не получает. Списания (отрицательные суммы) долю не дают. */
const SHARE = { d: 2, k: 0.5, w: 1, u: 0.5, all: 0.1 };   /* all — великий князь: от всех дел (решение автора 01.12.2026) */
function docShare(uid, r, ls) {
  r = r || rank(uid); const my = {}; (ls || lands(uid)).forEach((x) => { my[toV(x)] = 1; });
  const c = { n: 0, frac: 0, coins: 0, list: [] };
  if (r !== GK && (r === 'крестьянин' || !Object.keys(my).length)) return c;
  rows('Операции').forEach((o) => {
    const t = toV(String(o[6] || '').trim()), coins = parseInt(o[3], 10) || 0;
    if (!t || coins <= 0 || String(o[1]) === uid) return;
    let pct = 0;
    if (r === GK) pct = SHARE.all; else {
    if (my[t]) pct += t[0] === 'p' ? SHARE.k : SHARE.d;
    if ((r === 'державца' || r === 'староста') && my[volostOf(t)]) pct += SHARE.w;
    if (r === 'староста' && my[uezdOf(t)]) pct += SHARE.u; }
    if (!pct) return;
    const g = coins * pct / 100; c.n++; c.frac += g;
    c.list.push({ date: o[0], t, pct, g: Math.round(g * 100) / 100, coins });
  });
  c.coins = Math.floor(c.frac + 1e-9);
  return c;
}
/* страницы с ручным индексом (не ИИ): своя прямая правка держателя там гроша не даёт (решение автора 01.12.2026).
   Список собирает сайт: tools/ruchnye.py → data/ruchnye.json; кэш 1 час. */
let MAN_SET = null;   /* на один запуск скрипта */
function manualSet() {
  if (MAN_SET) return MAN_SET;
  const c = CacheService.getScriptCache(); let list = null;
  try { const h = c.get('ruchnye1'); if (h) list = JSON.parse(h); } catch (e) {}
  if (!list) {
    list = [];
    try { const r = UrlFetchApp.fetch('https://jankaby.com/data/ruchnye.json', { muteHttpExceptions: true }); if (r.getResponseCode() === 200) list = (JSON.parse(r.getContentText()) || {}).t || []; } catch (e) {}
    try { c.put('ruchnye1', JSON.stringify(list), 3600); } catch (e) {}
  }
  const set = {}; list.forEach((t) => { set[t] = 1; });
  MAN_SET = set;
  return set;
}
/* правка даёт грош автору? Своя прямая правка держателя («внесено сразу») на странице с ручным индексом — нет */
/* правило галочки (решение автора 01.12.2026): правка уже сверенной записи (колонка P «Сверена»), когда её приняли:
   тот же человек уже правил эту запись — гроша нет (free); иначе автору грош как обычно, а тот, чья прежняя принятая правка
   этого поля стояла последней, теряет грош (minus). Доход держателям с правок сверенных записей не идёт (events). */
let CHK = null;
/* кто составил ручной индекс записи (решение автора 03.12.2026): владельцы документа (meta) или отправители индекса храма */
const PSEND = {};
function indexers(page) {
  const d = docOf(page); if (d) { const m = docMeta(d); if (m && m.owners.length) return m.owners; }
  const t = pageTarget(page); if (!/^p:[a-z0-9-]+$/.test(t)) return [];
  if (t in PSEND) return PSEND[t];
  const c = CacheService.getScriptCache(), k = 'psend1_' + t; let l = null;
  try { const h = c.get(k); if (h) l = JSON.parse(h); } catch (e) {}
  if (!l) { l = [];
    try { const r = UrlFetchApp.fetch('https://jankaby.com/data/parishes/' + t.slice(2) + '.json', { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) l = (JSON.parse(r.getContentText()).senders || []).map((x) => String(x.uid || '')).filter(String); } catch (e) {}
    try { c.put(k, JSON.stringify(l), 21600); } catch (e) {} }
  return (PSEND[t] = l);
}
function checkedInfo() {
  if (CHK) return CHK;
  const free = {}, minus = {}, recBy = {}, last = {};
  /* по правкам целиком (02.12.2026): гроша нет или минус — один на правку записи, а не на каждое поле.
     С 03.12.2026 (решение автора): запись с принятой правкой — такая же сверенная (✓), как ручная «Проверено = да».
     Дальнейшие правки её автора и того, кто её одобрил, гроша не дают; правка другого человека — ему грош,
     а автор предыдущей принятой правки этой записи теряет грош. */
  const NEW_RULE = new Date('2026-12-03T21:15:00Z').getTime(), lastF = {}, byOld = {};   /* новое правило — для правок с 03.12.2026 22:15 CET; прежние считаются как раньше */
  editGroups().forEach((g) => {
    if (g.st !== 'внесено') return;
    const r = g.r, rec = [r[5], r[4], r[3]].join('|'), a = g.uid, acc = g.rows.filter((x) => String(x[1]).trim() === 'внесено');
    const t = r[0] instanceof Date ? r[0].getTime() : 0;
    if (g.isCheck) {   /* отметка «проверено»: запись уже сверена — без гроша; минусов не даёт; автор отметки и одобривший — «правившие» запись */
      if (g.chk || recBy[rec]) free[g.key] = 1;
      const m = (recBy[rec] = recBy[rec] || {}); m[a] = 1; Object.keys(g.revs || {}).forEach((x) => { m[x] = 1; });
      return;
    }
    if (t >= NEW_RULE) {
      if (g.chk || recBy[rec]) {
        /* ручной индекс («Проверено = да») без принятых правок: «предыдущий автор» — составитель индекса */
        const ix = !recBy[rec] && g.chk ? indexers(r[2]) : [];
        if ((recBy[rec] && recBy[rec][a]) || ix.indexOf(a) >= 0) free[g.key] = 1;
        else { const l = last[rec] || ix[0]; if (l && l !== a) minus[l] = (minus[l] || 0) + 1; }
      }
    } else if (g.chk) {   /* прежнее правило (01.12.2026): только «Проверено = да», минус — автору последней правки того же поля */
      if (byOld[rec] && byOld[rec][a]) free[g.key] = 1;
      else { const lost = {}; acc.forEach((x) => { const l = lastF[rec + '|' + x[6]]; if (l && l !== a) lost[l] = 1; });
        Object.keys(lost).forEach((l) => { minus[l] = (minus[l] || 0) + 1; }); }
    }
    (byOld[rec] = byOld[rec] || {})[a] = 1; acc.forEach((x) => { lastF[rec + '|' + x[6]] = a; });
    const m = (recBy[rec] = recBy[rec] || {}); m[a] = 1; Object.keys(g.revs || {}).forEach((x) => { m[x] = 1; });   /* автор и одобривший */
    last[rec] = a;
  });
  return (CHK = { free, minus });
}
function editPays(r) { return !((/^внесено сразу/.test(String(r[13] || '')) && manualSet()[pageTarget(r[2])]) || checkedInfo().free[gKey(r)]); }
function wallet(uid) {
  const p = prices();
  const ed = { new: 0, accepted: 0, doubt: 0, rejected: 0 };
  let reviewed = 0;
  reviewed += memCount(uid) + placeCount(uid);   /* разобранные воспоминания (лист «Воспоминания») и предложения мест (лист «Места») */
  editGroups().forEach((g) => { if (g.revs[uid]) reviewed++; if (g.uid !== uid) return; const st = g.st;   /* правка = запись целиком (02.12.2026) */
    if (st === 'внесено') { ed.accepted++; if (!editPays(g.r)) ed.free = (ed.free || 0) + 1; } else if (st === 'отклонено') ed.rejected++; else if (st === 'сомнительно') ed.doubt++; else ed.new++; });
  ed.accepted += (placeStats()[uid] || {}).acc || 0;   /* принятые названия, точки и объединения мест — тоже правки */
  const ops = rows('Операции').filter((r) => String(r[1]) === uid).map((r) => ({ date: r[0], coins: parseInt(r[3], 10) || 0, why: String(r[4]), from: String(r[5] || '') }));
  const acc = rows('Доступ').filter((r) => String(r[1]) === uid).map((r) => ({ date: r[0], what: String(r[3]), until: r[4] || null, coins: parseInt(r[5], 10) || 0 }));
  const mems = events().filter((e) => e.k === 'm' && e.ok && e.a === uid).length;   /* свои подтверждённые воспоминания */
  const land = landIncome(uid);
  const vols = volAdded(uid);   /* деревни, добавленные в волость — по грошу (01.12.2026) */
  const share = docShare(uid);   /* доля от присланных дел на своей земле (01.12.2026) */
  const sales = tableSales(uid);   /* продажи таблиц: доля вкладчика и держателя (05.12.2026) */
  const minus = checkedInfo().minus[uid] || 0;   /* прежняя правка сверенной записи оказалась ошибочной */
  const earned = (ed.accepted - (ed.free || 0) - minus + mems + vols) * p.edit + land.coins + share.coins + sales.coins, opsSum = ops.reduce((a, o) => a + o.coins, 0), spent = acc.reduce((a, o) => a + o.coins, 0);
  const now = new Date();
  let allUntil = null; const items = [];
  acc.forEach((a) => { if (a.what === 'всё') { const t = a.until ? new Date(a.until) : null; if (t && t > now && (!allUntil || t > allUntil)) allUntil = t; }
    else if (!a.until || new Date(a.until) > now) items.push(a.what); });
  return { p, ed, ops, acc, reviewed, mems, vols, land, share, sales, minus, earned, balance: earned + opsSum - spent, allUntil, items };
}

function me(u) {
  const w = wallet(u.localId);
  /* «Скарбовая книга» (30.11.2026): приходы и расходы — начисления составителя (лист «Операции»: за что, кто внёс),
     внесённые правки по дням (кто разобрал — колонка O), гроши за разбор, покупки */
  const fmt = (d) => Utilities.formatDate(new Date(d), SITE_TZ, 'yyyy-MM-dd'), byDay = {};
  editGroups().forEach((g) => { const r = g.r; if (g.uid !== u.localId || g.st !== 'внесено' || !r[0] || !editPays(r)) return;
    const k = fmt(r[0]); byDay[k] = byDay[k] || { n: 0, from: {} }; byDay[k].n++; Object.keys(g.revs).forEach((by) => { byDay[k].from[by] = 1; }); });
  const names = {}; rows('Люди').forEach((r) => { names[String(r[0])] = String(r[1] || ''); });
  const edits = Object.keys(byDay).map((k) => ({ date: k, coins: byDay[k].n * w.p.edit, why: 'edits:' + byDay[k].n,
    from: Object.keys(byDay[k].from).map((x) => names[x] || '').filter(String).join(', ') }));
  const L_ = w.land;
  const hist = w.ops.map((o) => ({ date: o.date, coins: o.coins, why: o.why, from: o.from }))
    .concat(w.acc.map((a) => ({ date: a.date, coins: -a.coins, why: a.what === 'всё' ? 'buy:month' : 'buy:' + a.what, from: '' })))
    .concat(edits)
    .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 60)
    .map((h) => ({ date: fmt(h.date), coins: h.coins, why: h.why, from: h.from || '' }));
  if (L_.coins) hist.push({ date: '', coins: L_.coins, why: 'land:' + ['d', 'k', 'w', 'u', 'all'].filter((x) => L_[x]).map((x) => x + L_[x]).join(','), from: '' });   /* доход с владений — одной строкой */
  if (w.mems) hist.push({ date: '', coins: w.mems * w.p.edit, why: 'mems:' + w.mems, from: '' });
  const pa = (placeStats()[u.localId] || {}).acc || 0;   /* принятые названия и точки мест — по грошу */
  if (pa) hist.push({ date: '', coins: pa * w.p.edit, why: 'places:' + pa, from: '' });
  if (w.vols) hist.push({ date: '', coins: w.vols * w.p.edit, why: 'vols:' + w.vols, from: '' });
  if (w.minus) hist.push({ date: '', coins: -w.minus * w.p.edit, why: 'fixed:' + w.minus, from: '' });   /* ошибки в сверенных записях, исправленные другими */
  if (w.share.coins) hist.push({ date: '', coins: w.share.coins, why: 'share:' + w.share.n, from: '' });
  if (w.sales && w.sales.coins) hist.push({ date: '', coins: w.sales.coins, why: 'sale:' + w.sales.n, from: '' });   /* продажи таблиц — одной строкой (05.12.2026) */   /* доля от присланных дел — одной строкой */   /* деревни, добавленные в волости */
  const meRow = rows('Люди').find((x) => String(x[0]) === u.localId) || [];
  const noR = !!String(meRow[8] || '').trim();
  /* свои новые записи без соавторов (ачивка «Число зверя», 03.12.2026): «Строк» из «Операций», где индекс прислал один; совместные — «прислали …» или «пополам» в описании (04.12.2026) */
  const soloOps = rows('Операции').filter((r) => String(r[1]) === u.localId && !/прислали|пополам/i.test(String(r[4])) && (parseInt(r[7], 10) || 0) > 0);
  const rowsSolo = soloOps.reduce((a_, r) => a_ + (parseInt(r[7], 10) || 0), 0), docsSolo = soloOps.length;
  /* документы, присланные вдвоём и больше (ачивка «Обоих народов», 04.12.2026): в описании «прислали», «Строк» > 0 */
  const docsJoint = rows('Операции').filter((r) => String(r[1]) === u.localId && /прислали|пополам/i.test(String(r[4])) && (parseInt(r[7], 10) || 0) > 0).length;   /* документов, присланных одному («Трилогия», 03.12.2026) */
  const rowsSoloHand = soloOps.filter((r) => !/\(ИИ|1 за 10/.test(String(r[4]))).reduce((a_, r) => a_ + (parseInt(r[7], 10) || 0), 0);   /* «Число зверя» — только ручные строки (06.12.2026) */
  /* «Темник» (07.12.2026): самый большой одиночный взнос — «Строк» одной операции без соавторов; считаются только взносы с 07.12.2026
     (решение автора: прежним вкладчикам не выдавать, первым — Александру Клещенку, Свислочь 13 734) */
  const rowsOneDoc = soloOps.filter((r) => { const d = r[0] instanceof Date ? r[0] : new Date(r[0]); return !isNaN(d) && d >= new Date('2026-12-07T00:00:00+01:00'); })
    .reduce((m_, r) => Math.max(m_, parseInt(r[7], 10) || 0), 0);
  return { ok: true, rowsSolo, rowsSoloHand, rowsOneDoc, docsSolo, docsJoint, tag: tagOf(meRow), tagChanged: !!String(meRow[10] || '').trim(), welcome: welcomeDue(meRow) ? { coins: parseInt(meRow[INH_COL - 1], 10) || 0 } : null, sexLocked: !!String(meRow[HELLO_COL - 1] || '').trim(), noRating: noR, claims: claimList(u.localId), role: role(u.localId), rank: rank(u.localId), lands: lands(u.localId), reviewed: w.reviewed, balance: w.balance, earned: w.earned, edits: w.ed, prices: w.p, all: w.allUntil ? Utilities.formatDate(w.allUntil, SITE_TZ, 'yyyy-MM-dd') : null, items: w.items, hist };
}

function buy(d, u) {
  const what = s(d.what, 120);
  if (!(what === 'month' || /^[pv]:[a-z0-9-]+$/.test(what))) return { ok: false, err: 'data' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const w = wallet(u.localId), price = what === 'month' ? w.p.month : w.p.item;
    if (what !== 'month' && (w.items.indexOf(what) >= 0)) return { ok: false, err: 'have' };
    if (w.balance < price) return { ok: false, err: 'money' };
    let until = '';
    if (what === 'month') { const from = w.allUntil && w.allUntil > new Date() ? w.allUntil : new Date(); until = new Date(from.getTime() + 30 * 864e5); }
    append('Доступ', [[new Date(), u.localId, who(u), what === 'month' ? 'всё' : what, until, price]]);
  } finally { lock.releaseLock(); }
  return me(u);
}

/* ---------- платные таблицы (решение автора 05.12.2026) ----------
   Реестр data/tablicy.json сайта (tools/tablicy.py): таблица = раздел храма (крещения, браки, погребения…), список прихожан
   или документ. Цена — pr из реестра (1/5 начисления за загрузку: строки/15 вручную, строки/50 ИИ, не меньше 1); все
   метрические разделы храма — сумма минус «скидка за все разделы, %» (25) и минус уже уплаченное за его разделы. Покупка — строка листа «Доступ» (t:<id> или t:vse:p:<храм>),
   один раз. Бесплатно: великий князь, приславшие, держатели места/мест документа. Файл отдаёт сервер: POST /api/tablica.
   Деление по программе реформ (claude/prodazha-dokumentov-za-groshi.md, 05.12.2026): мыто («мыто, %» в «Цены», 30) сгорает;
   державца волости места — 1 %, староста уезда — 0,5 %; вкладчикам (приславшим; державные — Janka, скарб князя) — остаток поровну.
   Считается при расчёте кошелька накопительно, с округлением вниз (tableSales), — продажа гроши не выпускает. */
const JANKA_UID = 'M0fc9tsXfKdE1h4x5zlXLitss4X2';
function tablicy(fresh) {
  if (fresh) CacheService.getScriptCache().remove('tablicy1');
  return siteJson('data/tablicy.json', 'tablicy1', (d) => d || {}) || {};
}
function tableFree(uid, id, e) {
  return rank(uid) === GK || (e.to || []).indexOf(uid) >= 0 || (!!e.place && canApply(uid, e.place)) || (e.k === 'd' && docTrusted(uid, id.slice(2)));
}
function tableSales(uid, r, ls) {
  r = r || rank(uid); const my = {}; (ls || lands(uid)).forEach((x) => { my[toV(x)] = 1; });
  const c = { n: 0, frac: 0, coins: 0 }, T = tablicy(), p = prices(), vk = Math.max(0, 100 - p.myto - SHARE.w - SHARE.u);
  rows('Доступ').forEach((a) => {
    const what = String(a[3] || ''), coins = parseInt(a[5], 10) || 0; if (!/^t:/.test(what) || coins <= 0 || String(a[1]) === uid) return;
    const id = what.slice(2), mem = /^vse:/.test(id) ? Object.keys(T).filter((k) => T[k].b === id.slice(4)) : (T[id] ? [id] : []);
    if (!mem.length) return;
    let g = 0;
    mem.forEach((k) => { const e = T[k], part = coins / mem.length, t = toV(e.place || ''), to = e.to || [];
      let pct = to.indexOf(uid) >= 0 ? vk / to.length : 0;
      if (t && (r === 'державца' || r === 'староста') && my[volostOf(t)]) pct += SHARE.w;
      if (t && r === 'староста' && my[uezdOf(t)]) pct += SHARE.u;
      g += part * pct / 100; });
    if (g > 0) { c.n++; c.frac += g; }
  });
  c.coins = Math.floor(c.frac + 1e-9);
  return c;
}
function kupitTablicu(d, u) {
  const id = s(d.t, 160); let T = tablicy();
  const vse = /^vse:p:[a-z0-9-]+$/.test(id);
  if (!vse && !T[id]) T = tablicy(true);
  const mem = vse ? Object.keys(T).filter((k) => T[k].b === id.slice(4)) : (T[id] ? [id] : []);
  if (!mem.length) return { ok: false, err: 'data' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    MEMO = {};
    const w = wallet(u.localId), p = w.p, have = (k) => w.items.indexOf('t:' + k) >= 0 || (T[k].b && w.items.indexOf('t:vse:' + T[k].b) >= 0);
    if (!vse && tableFree(u.localId, id, T[id])) return { ok: false, err: 'free' };
    if (vse ? w.items.indexOf('t:' + id) >= 0 : have(id)) return { ok: false, err: 'have' };
    const todo = mem.filter((k) => !have(k) && !tableFree(u.localId, k, T[k]));
    if (!todo.length) return { ok: false, err: 'have' };
    const pr = (k) => Math.max(1, parseInt(T[k].pr, 10) || p.table);   /* цена таблицы — из реестра: 1/5 начисления за загрузку (05.12.2026) */
    let price = vse ? 0 : pr(id);
    if (vse) {
      const paid = w.acc.filter((a) => mem.some((k) => a.what === 't:' + k)).reduce((a, x) => a + x.coins, 0);
      price = Math.max(0, Math.round(mem.reduce((a, k) => a + pr(k), 0) * (100 - p.tableOff) / 100) - paid);
    }
    if (w.balance < price) return { ok: false, err: 'money', price };
    append('Доступ', [[new Date(), u.localId, who(u), 't:' + id, '', price]]);
    /* деление — не строками «Операций», а долями при расчёте кошелька (tableSales): мыто сгорает, остальное — вкладчикам и держателям */
    MEMO = {}; CacheService.getScriptCache().remove('rating1');
  } finally { lock.releaseLock(); }
  return Object.assign(me(u), { kupleno: id });
}

/* пол (m/f) — тот, что человек выбрал для аватарки; колонка H листа «Люди», для феминитивов (крестьянка, шляхтянка…) */
function seen(u, sex) {
  /* под замком: два запроса «me» почти одновременно (вкладки, достижения + кошелёк) иначе оба не находили человека и дописывали две строки */
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 7).getValues();
    const rowsOf = v.map((r, j) => (j > 0 && String(r[0]) === u.localId ? j : -1)).filter((j) => j > 0);
    const i = rowsOf.length ? rowsOf[0] : -1, sx = sex === 'm' || sex === 'f' ? sex : '';
    if (!String(sh.getRange(1, 8).getValue())) sh.getRange(1, 8).setValue('Пол (m/f, по аватарке)');
    if (i > 0) {
      sh.getRange(i + 1, 2, 1, 4).setValues([[u.displayName || '', u.email || '', sh.getRange(i + 1, 4).getValue(), new Date()]]);
      if (sx && !(String(sh.getRange(i + 1, HELLO_COL).getValue() || '').trim() && String(sh.getRange(i + 1, 8).getValue() || '').trim())) sh.getRange(i + 1, 8).setValue(sx);   /* пол после окна первого захода не меняется (03.12.2026) */
      /* лишние строки того же UID (остались от прежней ошибки) — убираем, если в них не назначено сословие и владения */
      rowsOf.slice(1).reverse().forEach((j) => { if (!String(v[j][5]).trim() && !String(v[j][6]).trim()) sh.deleteRow(j + 1); });
    } else append('Люди', [[u.localId, u.displayName || '', u.email || '', new Date(), new Date(), '', '', sx]]);
  } finally { lock.releaseLock(); }
}

/* ---------- теги людей (решение автора 02.12.2026; вернули 03.12.2026) ----------
   Лист «Люди»: J «Тег», K «Тег сменён» (дата). Тег делает сервер из имени латиницей (ivan_petrov, при совпадении ivan_petrov2;
   без имени — user, user2…; почта не используется) — всем, у кого его нет, при заходе («me»). Сменить можно один раз
   (setTag): 3–30 знаков, латиница, цифры, «_» и «.», с буквы, без «..» и точки в конце, уникален без учёта регистра.
   Теги из TAG_BAN может взять только великий князь. */
const TAG_COL = 10, TAG_CH_COL = 11;
const TAG_BAN = ['janka', 'yanka', 'admin', 'administrator', 'root', 'system', 'support', 'moderator', 'help', 'info', 'noreply', 'vozny', 'statut', 'kniaz', 'velikiy_knyaz', 'vialiki_kniaz'];
const tagOf = (r) => String((r && r[TAG_COL - 1]) || '').trim().toLowerCase();
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', ґ: 'g', д: 'd', е: 'e', ё: 'e', є: 'ye', ж: 'zh', з: 'z', и: 'i', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ł: 'l', ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', "'": '', '’': '', 'ʼ': '' };
function tagBase(name) {
  let t = String(name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
  t = t.split('').map((ch) => (ch in TR ? TR[ch] : ch)).join('').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[0-9_]+/, '');
  t = t.slice(0, 26).replace(/_+$/, '');
  return t.length >= 3 ? t : 'user';
}
function tagFree(base, used) { if (!used[base] && TAG_BAN.indexOf(base) < 0) return base; for (let k = 2; ; k++) { const t = base + k; if (!used[t]) return t; } }
/* выдать теги всем, у кого их нет (если у этого человека тега нет — значит, есть и другие без тега) */
function tagsFill(uid) {
  const r0 = peopleRow(uid); if (r0 && tagOf(r0)) return;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss().getSheetByName('Люди'), n = Math.max(sh.getLastRow(), 1), v = sh.getRange(1, 1, n, TAG_CH_COL).getValues();
    if (String(v[0][TAG_COL - 1]) !== 'Тег') sh.getRange(1, TAG_COL).setValue('Тег');
    if (String(v[0][TAG_CH_COL - 1]) !== 'Тег сменён') sh.getRange(1, TAG_CH_COL).setValue('Тег сменён');
    const used = {}; v.slice(1).forEach((r) => { const t = tagOf(r); if (t) used[t] = 1; });
    for (let i = 1; i < v.length; i++) {
      if (!String(v[i][0]).trim() || tagOf(v[i])) continue;
      const t = normRank(v[i][5]) === GK && !used.janka ? 'janka' : tagFree(tagBase(v[i][1]), used);   /* великий князь — @janka (решение автора 03.12.2026) */
      used[t] = 1; sh.getRange(i + 1, TAG_COL).setValue(t);
    }
  } finally { lock.releaseLock(); }
  MEMO = {};
  try { const c = CacheService.getScriptCache(); ['owners3', 'rating1'].forEach((k) => c.remove(k)); } catch (e) {}
}
function setTag(d, u) {
  const t = String(d.tag || '').trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z][a-z0-9_.]{2,29}$/.test(t) || /\.\.|\.$/.test(t)) return { ok: false, err: 'tagbad' };
  const gk = rank(u.localId) === GK;
  if (TAG_BAN.indexOf(t) >= 0 && !gk) return { ok: false, err: 'tagres' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), TAG_CH_COL).getValues();
    const i = v.findIndex((r, j) => j > 0 && String(r[0]) === u.localId);
    if (i < 1) return { ok: false, err: 'auth' };
    if (tagOf(v[i]) === t) return { ok: false, err: 'tagsame' };
    if (String(v[i][TAG_CH_COL - 1] || '').trim() && !gk) return { ok: false, err: 'tagonce' };
    if (v.some((r, j) => j > 0 && j !== i && tagOf(r) === t)) return { ok: false, err: 'tagtaken' };
    sh.getRange(i + 1, TAG_COL, 1, 2).setValues([[t, new Date()]]);
  } finally { lock.releaseLock(); }
  MEMO = {};
  try { const c = CacheService.getScriptCache(); ['owners3', 'rating1'].forEach((k) => c.remove(k)); } catch (e) {}
  return me(u);
}
/* ---------- первый заход (решение автора 03.12.2026) ----------
   Новичку (первый заход после WELCOME_FROM) сайт показывает окно: предки оставили в наследство 1–9 медных грошей
   (число выбирает сервер один раз — лист «Операции», «Наследство предков»; колонка L «Наследство»), ниже — тег, имя, пол, картинка.
   «Готово» — колонка M «Приветствие» (дата): больше окно не показывается. Тег и пол, выбранные в этом окне, окончательные
   (тег — ставится K «Тег сменён»; пол — seen() больше не меняет колонку H, на сайте переключатель пола скрыт: sexLocked). */
const INH_COL = 12, HELLO_COL = 13, WELCOME_FROM = new Date('2026-12-03T20:00:00Z');
const welcomeDue = (r) => !!r && !!r[0] && !String(r[HELLO_COL - 1] || '').trim() && r[3] instanceof Date && r[3] >= WELCOME_FROM;
function welcome(d, u) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  let coins = 0;
  try {
    const sh = ss().getSheetByName('Люди'), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), HELLO_COL).getValues();
    if (String(v[0][INH_COL - 1]) !== 'Наследство') sh.getRange(1, INH_COL).setValue('Наследство');
    if (String(v[0][HELLO_COL - 1]) !== 'Приветствие') sh.getRange(1, HELLO_COL).setValue('Приветствие');
    const i = v.findIndex((r, j) => j > 0 && String(r[0]) === u.localId);
    if (i < 1) return { ok: false, err: 'auth' };
    if (!welcomeDue(v[i])) return { ok: false, err: 'done' };
    coins = parseInt(v[i][INH_COL - 1], 10) || 0;
    if (!coins) {
      coins = 1 + Math.floor(Math.random() * 9);
      append('Операции', [[new Date(), u.localId, [v[i][1], v[i][2]].filter(String).join(' · '), coins, 'Наследство предков', '', '']]);
      sh.getRange(i + 1, INH_COL).setValue(coins);
      try { CacheService.getScriptCache().remove('rating1'); } catch (e) {}
    }
    if (d.step === 'done') {
      const t = String(d.tag || '').trim().replace(/^@+/, '').toLowerCase();
      if (t && t !== tagOf(v[i])) {
        if (!/^[a-z][a-z0-9_.]{2,29}$/.test(t) || /\.\.|\.$/.test(t)) return { ok: false, err: 'tagbad', coins };
        if (TAG_BAN.indexOf(t) >= 0 && rank(u.localId) !== GK) return { ok: false, err: 'tagres', coins };
        if (v.some((r, j) => j > 0 && j !== i && tagOf(r) === t)) return { ok: false, err: 'tagtaken', coins };
        sh.getRange(i + 1, TAG_COL).setValue(t);
        try { const c = CacheService.getScriptCache(); ['owners3', 'rating1'].forEach((k) => c.remove(k)); } catch (e) {}
      }
      sh.getRange(i + 1, TAG_CH_COL).setValue(new Date());   /* тег выбран в этом окне — больше не меняется (решение автора 03.12.2026) */
      sh.getRange(i + 1, HELLO_COL).setValue(new Date());
    }
  } finally { lock.releaseLock(); }
  MEMO = {};
  return { ok: true, coins };
}

/* письмо по @тегу (pisma.js): только UID и имя */
function byTag(d) {
  const t = String(d.tag || '').trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z][a-z0-9_.]{1,29}$/.test(t)) return { ok: false, err: 'data' };
  const r = rows('Люди').find((x) => tagOf(x) === t);
  return r ? { ok: true, uid: String(r[0]), name: String(r[1] || '').slice(0, 80), tag: t } : { ok: false, err: 'nouser' };
}

/* воспоминания (с 29.11.2026 публикуются сразу): дедич/староста места или великий князь подтверждает или удаляет (спам).
   Сайт сообщает о действии до изменения в Firestore; скрипт проверяет запись в Firestore (с токеном пользователя),
   право на место и пишет строку в лист «Воспоминания». Каждая такая строка считается к «разобрано» — грош за 10 (как разбор правок).
   Одно воспоминание засчитывается один раз; своё — не засчитывается. */
const FB_PROJECT = 'janka-9fc86';
function memSheet() {
  let sh = ss().getSheetByName('Воспоминания');
  if (!sh) { sh = ss().insertSheet('Воспоминания'); sh.setFrozenRows(1); }
  if (String(sh.getRange(1, 8).getValue()) !== 'Автор (UID)') sh.getRange(1, 1, 1, 8).setValues([['Дата', 'ID воспоминания', 'Место', 'Действие', 'Заголовок', 'Кто', 'UID', 'Автор (UID)']]);
  return sh;
}
const memCount = (uid) => { if (!(MEMO && MEMO['Воспоминания']) && !ss().getSheetByName('Воспоминания')) return 0; return rows('Воспоминания').filter((r) => String(r[6]) === uid).length; };
function memReview(d, u) {
  const id = s(d.id, 80), act = d.act === 'del' ? 'удалено (спам)' : 'подтверждено';
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) return { ok: false, err: 'id' };
  const r = UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/stories/${id}`,
    { headers: { Authorization: 'Bearer ' + d.token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, err: 'story' };
  const f = JSON.parse(r.getContentText()).fields || {}, val = (k) => ((f[k] || {}).stringValue || '');
  const target = val('target');
  if (!canApply(u.localId, target)) return { ok: false, err: 'forbidden' };
  if (val('authorUid') === u.localId) return { ok: true, counted: false };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = memSheet();
    if (rows('Воспоминания').some((x) => String(x[1]) === id)) return { ok: true, counted: false };
    append('Воспоминания', [[new Date(), id, target, act, s(val('title'), 150), who(u), u.localId, val('authorUid')]]);
  } finally { lock.releaseLock(); }
  return { ok: true, counted: true, reviewed: reviewedOf(u.localId) };
}
const reviewedOf = (uid) => reviewedEdits(uid) + memCount(uid);

function checkUser(token) {
  if (!token) return null;
  const cache = CacheService.getScriptCache(), key = 'u_' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const hit = cache.get(key); if (hit) return JSON.parse(hit);
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }),
    headers: { Referer: 'https://jankaby.com/' }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!(u && u.emailVerified)) return null;
  const small = { localId: u.localId, displayName: u.displayName || '', email: u.email || '', emailVerified: true };
  cache.put(key, JSON.stringify(small), 1800);
  return small;
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- сверка со своим сервером (03.12.2026, перенос записи) ----------
   Сервер api.jankaby.com считает то же, что этот скрипт (кошельки, разбор, «Управление»), и сверяет до гроша.
   Спрашивать может только робот сервера janka-server: он присылает ID-токен Google (аудитория janka-sverka),
   скрипт проверяет его у Google. Общих паролей нет. Ничего не пишет — только отдаёт то, что увидел бы человек. */
const SVERKA_SA = 'janka-server@janka-9fc86.iam.gserviceaccount.com';
function sverkaOk(t) {
  if (!t) return false;
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(t)), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return false;
  const j = JSON.parse(r.getContentText());
  return j.email === SVERKA_SA && String(j.email_verified) === 'true' && j.aud === 'janka-sverka' && +j.exp * 1000 > Date.now();
}
function sverka(d) {
  if (!sverkaOk(d.idToken)) return { ok: false, err: 'auth' };
  MEMO = {}; EG = null; CHK = null;
  const what = String(d.what || '');
  if (what === 'admin') return admin();
  const uids = (Array.isArray(d.uids) ? d.uids : []).map(String).filter((x) => /^[A-Za-z0-9]{10,40}$/.test(x)).slice(0, 300), res = {};
  uids.forEach((uid) => { const u = { localId: uid };
    res[uid] = what === 'queue' ? queue(u) : what === 'appoint' ? appointInfo(u) : me(u); });
  return { ok: true, res };
}
