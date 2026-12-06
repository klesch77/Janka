/* Страница документа: dokument.html?d=<id> (решение автора 29.11.2026).
   Документ целиком: описание, листы дела (какие есть в индексе и каких нет — чтобы дозаказать сканы), места документа
   на карте и списком (без точки — кнопка «поставить» для дедича, старосты, великого князя; mesto.js), все записи, источники.
   Данные — data/docs/meta/<id>.json (tools/dokumenty.py) и запасная копия записей. */
(async function () {
  renderHeader('map');
  renderFooter();
  const id = new URLSearchParams(location.search).get('d') || '';
  const $ = (s) => document.getElementById(s);
  const L3 = (ru, be, en) => (LANG === 'en' ? en : LANG === 'be' ? be : ru);
  const fmt = (n) => Number(n).toLocaleString('ru-RU');
  $('back').textContent = L3('← Карта мест', '← Мапа месцаў', '← Map of places');
  /* раздел публикаций Е. К. Анищенко (решение автора 02.12.2026): dokument.html?pub=ani[&d=<id>] — список всех документов
     (поиск и прокрутка по алфавиту), ниже — выбранный документ, как обычная страница документа */
  if (new URLSearchParams(location.search).get('pub') === 'ani') {
    let list = [];
    try { list = (await loadJSON('data/dokumenty.json')).filter((x) => /^ani-/.test(x.id)); } catch (e) {}
    list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru') || String(a.year).localeCompare(String(b.year)));
    $('pub-sec').hidden = false;
    $('pub-title').textContent = L3('Публикации Е. К. Анищенко: инвентари и списки', 'Публікацыі Я. К. Анішчанкі: інвентары і спісы', 'Publications by Yevgeny Anishchenko: inventories and lists');
    const tot = list.reduce((a, x) => a + (x.n || 0), 0);
    $('pub-intro').textContent = L3(`Указатели к спискам, опубликованным историком Е. К. Анищенко: ${fmt(list.length)} документов, ${fmt(tot)} записей. Выберите документ — ниже откроются его записи.`,
      `Паказальнікі да спісаў, апублікаваных гісторыкам Я. К. Анішчанкам: ${fmt(list.length)} дакументаў, ${fmt(tot)} запісаў. Выберыце дакумент — ніжэй адкрыюцца яго запісы.`,
      `Indexes to lists published by the historian Yevgeny Anishchenko: ${fmt(list.length)} documents, ${fmt(tot)} records. Choose a document to see its records below.`);
    $('pq').placeholder = L3('Название, место, год', 'Назва, месца, год', 'Title, place, year');
    $('pq-label').textContent = $('pq').placeholder;
    const W = (s) => (s || '').toLowerCase().replace(/ё/g, 'е');
    const draw = () => {
      const q = W($('pq').value).split(/\s+/).filter(Boolean);
      const hit = list.filter((x) => { const t = W([x.name, x.year, pick(x.tab || {})].join(' ')); return q.every((w) => t.includes(w)); });
      $('pub-count').textContent = `${fmt(hit.length)} ${L3('из', 'з', 'of')} ${fmt(list.length)}`;
      $('pub-list').innerHTML = hit.map((x) => `<li${x.id === id ? ' class="on"' : ''}><a href="dokument.html?pub=ani&d=${encodeURIComponent(x.id)}#hero"><b>${esc(x.name || x.id)}</b><span>${esc([x.year, pick(x.tab || {}).toLowerCase(), `${fmt(x.n)} ${plural(x.n, [L3('запись', 'запіс', 'record'), L3('записи', 'запісы', 'records'), L3('записей', 'запісаў', 'records')])}`].filter(Boolean).join(' · '))}</span></a></li>`).join('')
        || `<li class="empty">${esc(L3('Ничего не найдено', 'Нічога не знойдзена', 'Nothing found'))}</li>`;
    };
    $('pq').addEventListener('input', draw); draw();
    const on = document.querySelector('#pub-list li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    if (!id) { document.title = `${$('pub-title').textContent} — Янка | Janka`; $('hero').hidden = true; return; }
  }
  if (/^ani-/.test(id)) { $('back').href = 'dokument.html?pub=ani'; $('back').textContent = L3('← Все публикации Е. К. Анищенко', '← Усе публікацыі Я. К. Анішчанкі', '← All publications by Yevgeny Anishchenko'); }
  let d;
  try { d = await loadJSON(`data/docs/meta/${encodeURIComponent(id)}.json`); }
  catch (e) { $('hero').innerHTML = `<div><h1>${esc(L3('Документ не найден', 'Дакумент не знойдзены', 'Document not found'))}</h1></div>`; return; }
  window.JankaDoc = id; window.JankaDocInfo = { owners: d.owners || [], places: (d.places || []).map((p) => 'v:' + p.id) };
  let vills = [];
  try { vills = await loadJSON('data/villages.json'); } catch (e) {}
  const V = Object.fromEntries(vills.map((x) => [x.id, x]));
  const kind = d.kindWord ? pick(d.kindWord) : { revision: L3('ревизская сказка', 'рэвізская казка', 'revision list'), inventory: L3('инвентарь', 'інвентар', 'inventory'), conv: L3('дело о переходе', 'справа аб пераходзе', 'conversion file'), list: L3('список', 'спіс', 'list') }[d.type] || '';
  /* название документа, исправленное автором (лист «Места», d:<ключ>; решение автора 04.12.2026) — по языкам */
  let O0 = null; try { O0 = await Promise.race([loadOwners(), new Promise((r) => setTimeout(() => r(null), 2500))]); } catch (e) {}
  const TE = (O0 && O0.places && O0.places['d:' + id]) || {};
  const origTitle = Object.assign({}, d.title || {});
  if (TE.ru || TE.be || TE.en) d.title = Object.assign({}, d.title || {}, ...['ru', 'be', 'en'].filter((k) => TE[k]).map((k) => ({ [k]: TE[k] })));
  const title = `${pick(d.title)}${d.year && !/\b1[5-9]\d\d\b/.test(pick(d.title)) ? ' · ' + d.year : ''}`;
  document.title = `${title} — Янка | Janka`;
  const doc = '<svg class="vh" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  $('hero').innerHTML = `<div><h1>${esc(title)}</h1><p>${doc}${esc([kind, `${fmt(d.n)} ${plural(d.n, [L3('запись', 'запіс', 'record'), L3('записи', 'запісы', 'records'), L3('записей', 'запісаў', 'records')])}`, d.places.length ? `${d.places.length} ${plural(d.places.length, [L3('место', 'месца', 'place'), L3('места', 'месцы', 'places'), L3('мест', 'месцаў', 'places')])}` : ''].filter(Boolean).join(' · '))}</p></div>`;
  /* ✎ названия документа — всем вошедшим; без одобрения — тем, кто прислал документ (сервер проверяет сам) */
  (async () => {
    const ctx = await window.JankaReady; const u = ctx && ctx.auth.currentUser; if (!u || !window.JankaApi) return;
    /* предложить новое название может каждый вошедший (06.12.2026, Артём): как любая правка на сайте — на рассмотрение;
       кто прислал документ, держатель его мест и великий князь — сразу (сервер решает сам и отвечает pending) */
    /* маленький ✎ сразу после названия (06.12.2026, Артём: вместо полосы «✎ Название документа» под подзаголовком) */
    const a = document.createElement('span'); a.className = 'dk-title-ed';
    const tl = L3('Изменить название документа', 'Змяніць назву дакумента', 'Edit the document title');
    a.innerHTML = `<button type="button" class="linkbtn" title="${esc(tl)}" aria-label="${esc(tl)}">✎</button>`;
    /* последнее слово названия и ✎ — неразрывно: карандаш не уезжает один на новую строку */
    const h1 = $('hero').querySelector('h1'), tt = h1.textContent, cut = tt.lastIndexOf(' ') + 1;
    h1.innerHTML = `${esc(tt.slice(0, cut))}<span class="dk-title-end">${esc(tt.slice(cut))}</span>`;
    h1.querySelector('.dk-title-end').appendChild(a);
    a.querySelector('button').onclick = () => {
      const dl = document.createElement('dialog'); dl.className = 'acct-dlg';
      const cur = Object.assign({}, origTitle, ...['ru', 'be', 'en'].filter((k) => TE[k]).map((k) => ({ [k]: TE[k] })));
      dl.innerHTML = `<button type="button" class="al-x" aria-label="×">×</button><h2>${esc(L3('Название документа', 'Назва дакумента', 'Document title'))}</h2>
        <form>${['ru', 'be', 'en'].map((k) => `<label>${esc({ ru: L3('По-русски', 'Па-руску', 'Russian'), be: L3('По-белорусски', 'Па-беларуску', 'Belarusian'), en: L3('По-английски', 'Па-англійску', 'English') }[k])}<input name="${k}" maxlength="120" value="${esc(cur[k] || '')}"></label>`).join('')}
        <p class="mem-rules">${esc(L3('Год можно написать в самом названии («Сельхозперепись 1931 г.») — тогда он не повторяется.', 'Год можна напісаць у самой назве — тады ён не паўтараецца.', 'You may put the year in the title itself — then it is not repeated.'))}</p>
        <p class="al-msg" role="status"></p><div class="mem-btns"><button type="submit" class="al-main">${esc(L3('Сохранить', 'Захаваць', 'Save'))}</button></div></form>`;
      document.body.appendChild(dl); dl.showModal();
      dl.querySelector('.al-x').onclick = () => dl.remove();
      dl.querySelector('form').onsubmit = async (ev) => {
        ev.preventDefault(); const f = ev.target, msg = dl.querySelector('.al-msg');
        const name = { ru: f.ru.value.trim(), be: f.be.value.trim(), en: f.en.value.trim() };
        if (!name.ru) { msg.textContent = L3('Нужно название по-русски.', 'Патрэбна назва па-руску.', 'A Russian title is needed.'); return; }
        msg.textContent = '…';
        const r = await window.JankaApi('place', { target: 'd:' + id, old: cur, name }).catch(() => null);
        if (!r || !r.ok) { msg.textContent = L3('Не получилось. Попробуйте ещё раз.', 'Не атрымалася. Паспрабуйце яшчэ раз.', 'Something went wrong. Please try again.'); return; }
        try { sessionStorage.removeItem('janka-owners6'); } catch (e) {}
        if (r.pending) { msg.textContent = L3('Отправлено на рассмотрение.', 'Адпраўлена на разгляд.', 'Sent for review.'); return; }
        location.reload();
      };
    };
  })();
  /* кто прислал — над описанием, как на странице места (06.12.2026) */
  const snd = typeof senderLine === 'function' ? senderLine((d.senders || []).map((x) => ({ ...x, what: null }))).replace('class="votchina sender"', 'class="votchina sender sender-doc"') : '';
  if (d.description || snd) { $('ddesc').hidden = false; $('ddesc').innerHTML = snd + (d.description ? `<p>${esc(pick(d.description))}</p>` : ''); }

  /* ---------- листы ---------- */
  const unitW = (u, n) => (u === 'кадр' ? (n === 1 ? L3('кадр', 'кадр', 'frame') : L3('кадры', 'кадры', 'frames')) : L3('лл.', 'арк.', 'ff.'));
  const rng = (list) => list.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  const full = d.leaves.filter((l) => l.total), part = d.leaves.filter((l) => !l.total);
  if (d.leaves.length) {
    $('lv-sec').hidden = false;
    $('lv-title').textContent = full.length ? L3('Листы дела и пропуски', 'Аркушы справы і пропускі', 'Folios of the file and gaps') : L3('Листы в индексе', 'Аркушы ў індэксе', 'Folios in the index');
    $('lv-intro').innerHTML = full.length
      ? esc(L3('Светлым отмечены листы, с которых в индексе нет ни одной записи: возможно, их сканов пока нет или их ещё не просмотрели.',
        'Светлым пазначаныя аркушы, з якіх у індэксе няма ніводнага запісу: магчыма, іх сканаў пакуль няма або іх яшчэ не прагледзелі.',
        'Light cells are folios with no records in the index: their scans may not be available yet, or they have not been read.'))
      : esc(L3('Индекс выборочный — выписаны отдельные деревни или семьи, поэтому листы между ними не обязательно пропущены.', 'Індэкс выбарачны — выпісаныя асобныя вёскі ці сем’і, таму аркушы паміж імі не абавязкова прапушчаныя.', 'The index is selective (individual villages or families), so the folios in between are not necessarily missing.'));
    $('lv-body').innerHTML = full.map((l) => {
      const have = new Set(); l.have.forEach(([a, b]) => { for (let i = a; i <= b; i++) have.add(i); });
      const cells = []; for (let i = l.from; i <= l.to; i++) cells.push(`<i${have.has(i) ? ' class="y"' : ''} title="${i}"></i>`);
      return `<div class="dk-lv"><p class="dk-lvh"><b>${esc(L3('Дело', 'Справа', 'File'))} ${esc(l.delo)}</b> · ${esc(L3('листов в деле', 'аркушаў у справе', 'folios in the file'))}: ${fmt(l.total)} · ${esc(L3('с записями в индексе', 'з запісамі ў індэксе', 'with records in the index'))}: <b>${fmt(l.nHave)}</b> · ${esc(L3('без записей', 'без запісаў', 'without records'))}: <b class="dk-gapn">${fmt(l.nGap)}</b></p>
        <div class="dk-strip" aria-hidden="true">${cells.join('')}</div><div class="dk-scale"><span>1</span><span>${l.to}</span></div>
        <details class="byplace"><summary>${esc(L3('Листы без записей', 'Аркушы без запісаў', 'Folios without records'))} (${l.gaps.length} ${esc(L3('промежутков', 'прамежкаў', 'ranges'))})</summary><p class="dk-gaps">${esc(unitW(l.unit))} ${esc(rng(l.gaps))}</p></details>
        <details class="byplace"><summary>${esc(L3('Листы с записями', 'Аркушы з запісамі', 'Folios with records'))}</summary><p class="dk-gaps">${esc(unitW(l.unit))} ${esc(rng(l.have))}</p></details></div>`;
    }).join('') + (part.length ? `<p class="dk-part">${part.map((l) => `${l.delo ? esc(L3('дело', 'справа', 'file')) + ' ' + esc(l.delo) + ': ' : ''}${esc(unitW(l.unit, 2))} ${esc(rng(l.have))}`).join('; ')}</p>` : '');
    /* «Написать составителю» убрано (решение автора 29.11): форма для присылки сканов и документов — позже */
  }

  /* ---------- места ---------- */
  const O = await Promise.race([loadOwners(), new Promise((r) => setTimeout(() => r(null), 2500))]);
  if (O) applyPlaces(vills, O.places);
  /* перепривязка деревни документа к другому месту (лист «Места», r:<документ>|v:<место> → привязка; 05.12.2026) */
  const OPm = (O && O.places) || {};
  const lk = (id) => (OPm['r:' + d.id + '|v:' + id] || {}).link || '';
  const oN = await osmNames(d.places.map((p) => lk(p.id)));
  const P = d.places.map((p) => {
    const to = lk(p.id); if (!to) return { ...p, v: V[p.id] || { id: p.id, name: { ru: p.id } } };
    const tv = to[0] === 'v' ? V[to.slice(2)] : oN[to] && (oN[to].site ? V[oN[to].site] : { id: '', name: oN[to], lat: oN[to].lat, lng: oN[to].lng });
    return { ...p, from: p.id, to, v: Object.assign({ id: to.slice(2), name: { ru: to.slice(2) } }, tv || {}), href: targetHref(to) };
  });
  const pts = P.filter((p) => p.v.lat != null);
  const hint = pts.length ? { center: [pts.reduce((a, p) => a + p.v.lat, 0) / pts.length, pts.reduce((a, p) => a + p.v.lng, 0) / pts.length], zoom: 10 } : null;
  if (P.length) {
    $('pl-sec').hidden = false;
    $('pl-title').textContent = `${L3('Места документа', 'Месцы дакумента', 'Places in the document')} · ${P.length}`;
    const nop = P.length - pts.length;
    $('pl-head').innerHTML = `<tr><th>${esc(L3('Место', 'Месца', 'Place'))}</th><th>${esc(L3('В документе', 'У дакуменце', 'In the document'))}</th><th class="num">${esc(L3('Записей', 'Запісаў', 'Records'))}</th><th>${esc(L3('Точка', 'Пункт', 'Location'))}${nop ? ` <span class="dk-nop">${esc(L3('нет у', 'няма ў', 'missing for'))} ${nop}</span>` : ''}</th></tr>`;
    const was = (p) => (p.to ? ` <span class="mem-date">${esc(L3('перепривязано, было:', 'перапрывязана, было:', 'relinked, was:'))} <a href="derevnja.html?v=${encodeURIComponent(p.from)}&stay=1">${esc(pick((V[p.from] || {}).name || { ru: p.from }))}</a></span>` : '');
    $('pl-body').innerHTML = P.sort((a, b) => (a.v.lat == null) - (b.v.lat == null) || b.n - a.n).map((p) => `<tr data-id="${esc(p.id)}"${p.to ? ` data-to="${esc(p.to)}"` : ''}><td><a href="${p.href || `derevnja.html?v=${encodeURIComponent(p.id)}`}">${esc(pick(p.v.name))}</a>${was(p)} <button type="button" class="linkbtn dk-ln" title="${esc(L3('Не та деревня? Привязать к другой', 'Не тая вёска? Прывязаць да іншай', 'Wrong village? Link to another'))}">↔</button></td><td style="font-size:13px">${esc(p.as || (p.vals || []).join(', '))}</td><td class="num">${fmt(p.n)}</td>
      <td class="nowrap">${p.v.lat != null ? '<span class="dk-ok">✓</span>' : `<span class="dk-no">${esc(L3('нет точки', 'няма пункта', 'no location'))}</span>`} <button type="button" class="linkbtn dk-pt" hidden>${esc(p.v.lat != null ? '✎' : L3('поставить', 'паставіць', 'set'))}</button></td></tr>`).join('');
    const un = d.unplaced || { n: 0 };
    $('pl-un').textContent = un.n ? `${L3('Записей без места', 'Запісаў без месца', 'Records without a place')}: ${fmt(un.n)}${un.names.some(([n]) => n !== '—') ? ' (' + un.names.filter(([n]) => n !== '—').map(([n, c]) => `${n} ${c}`).join(', ') + ')' : ''}` : '';
    /* кнопки правки — у тех, кому можно (mesto.js) */
    const btns = async () => {
      if (!window.JankaCanEditPlace) return;
      for (const tr of document.querySelectorAll('#pl-body tr')) {
        const b = tr.querySelector('.dk-pt'); if (!b.hidden) continue;
        const tg = tr.dataset.to || 'v:' + tr.dataset.id; if (await window.JankaCanEditPlace(tg)) { b.hidden = false; b.onclick = () => window.JankaPlaceEdit(tg, hint); }
      }
    };
    document.addEventListener('janka-me', btns); setTimeout(btns, 1500);
    /* «↔» — привязать деревню документа к другому месту (mesto.js; предложить может каждый вошедший) */
    document.querySelectorAll('#pl-body .dk-ln').forEach((b) => b.addEventListener('click', () => {
      const tr = b.closest('tr'), p = P.find((x) => x.id === tr.dataset.id);
      if (window.JankaLinkEdit) window.JankaLinkEdit(d.id, 'v:' + p.id, p.as || (p.vals || []).join(', '), hint);
    }));
    /* карта */
    if (window.L && pts.length) try {
      const map = L.map('dk-map', { scrollWheelZoom: false }).setView(hint.center, 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
      const mk = pts.map((p) => L.circleMarker([p.v.lat, p.v.lng], { radius: 6, color: '#2C6E7C', weight: 2, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(pick(p.v.name)).on('click', () => { location.href = `derevnja.html?v=${encodeURIComponent(p.id)}`; }).addTo(map));
      if (mk.length > 1) map.fitBounds(L.featureGroup(mk).getBounds().pad(0.2), { maxZoom: 12 });
    } catch (e) { /* без карты */ } else $('dk-map').hidden = true;
  }
  /* публикация Анищенко без точного места (решение 02.12.2026): места — как у автора, без точек на карте */
  else if ((d.asPlaces || []).length || ((d.unplaced || {}).names || []).some(([n]) => n !== '—')) {
    $('pl-sec').hidden = false;
    $('pl-title').textContent = L3('Места документа', 'Месцы дакумента', 'Places in the document');
    document.querySelector('#pl-sec .dk-places').style.display = 'none';
    const as = d.asPlaces && d.asPlaces.length ? d.asPlaces : (d.unplaced.names || []).map(([n]) => n).filter((n) => n !== '—');
    $('pl-un').textContent = L3('Места этого документа пока не определены на карте. В документе: ', 'Месцы гэтага дакумента пакуль не вызначаны на мапе. У дакуменце: ', 'The places of this document are not yet located on the map. In the document: ') + as.join('; ').replace(/[.\s]+$/, '') + '.';
  }

  /* ---------- все записи ---------- */
  let R = [];
  try { R = await loadCSV(d.csv.zhiteli); } catch (e) {}
  const yr = d.filter && d.filter.year;
  if (yr) R = R.filter((r) => (r['Год'] || r['Ревизия'] || '') === String(yr));
  const HIDE = /^(Проверено|Место \(id\)|Приход из \(id\)|Приход в \(id\)|Дело|Год)$/;
  const cols = R.length ? Object.keys(R[0]).filter((c) => !HIDE.test(c) && R.some((r) => (r[c] || '').trim())) : [];
  if (R.length) {
    $('rec-sec').hidden = false;
    $('rec-title').textContent = `${L3('Все записи документа', 'Усе запісы дакумента', 'All records of the document')} · ${fmt(R.length)}`;
    $('rq').placeholder = L3('Фамилия, имя, место — можно с ошибкой', 'Прозвішча, імя, месца — можна з памылкай', 'Surname, name, place — typos are fine');
    const fc = d.filter && d.filter.col, conv = d.type === 'conv';
    $('rpl').innerHTML = `<option value="">${esc(L3('Все места', 'Усе месцы', 'All places'))}</option>` + (fc ? P.map((p) => `<option value="${esc(p.id)}">${esc(pick(p.v.name))}</option>`).join('') : '');
    R.forEach((r) => { r._w = words(cols.map((c) => r[c]).join(' ')); });
    /* переход из списка правок / поиска: dokument.html?d=…&rec=<ID> — страница этой записи, подсвечена (03.12.2026) */
    let recId = new URLSearchParams(location.search).get('rec') || '';
    let page = 0, recDone = !recId;
    window.JankaGoRec = (id) => { recId = id || ''; recDone = !recId; draw(); const tr = document.querySelector('#tbody tr.hl'); if (tr) setTimeout(() => tr.scrollIntoView({ block: 'center' }), 50); return !!tr; };   /* без перезагрузки (03.12.2026) */
    window.JankaRecRow = (id) => R.find((r) => String(r.ID || '') === id) || null;
    /* ✎ у записей на странице документа (06.12.2026, решение Артёма): как на странице деревни (pravki.js), лист — как там (fxSheetOf);
       дела о переходе и публикации Анищенко — только на страницах мест */
    const fxOk = d.type !== 'conv' && !/^ani-/.test(d.key || '') && typeof withFix === 'function';
    const fxSheet = d.sheetTab ? d.sheetTab : d.sheetByYear ? String((d.filter && d.filter.year) || d.year) : 'Жители';
    const fx = (html, r) => (fxOk ? withFix(html, r, fxSheet, d.sheet || '', !!(d.local || !d.sheet)) : html);
    const draw = () => {
      const guest = isGuest(); document.querySelector('.rec-head').hidden = guest;
      if (guest) { $('thead').innerHTML = ''; $('tbody').innerHTML = ''; $('count').textContent = ''; $('more').innerHTML = guestNote(null, true); return; }
      const q = $('rq').value.trim(), pl = $('rpl').value, m = q ? makeMatcher(q) : null;
      const p = pl && P.find((x) => x.id === pl);
      const list = R.filter((r) => (!p || (conv ? (r[fc] || '').split(' ').some((x) => p.vals.includes(x)) : p.vals.includes(r[fc] || ''))) && (!m || m(r._w)));
      const per = 20, pages = Math.max(1, Math.ceil(list.length / per));
      if (!recDone) { const i = list.findIndex((r) => String(r.ID || '') === recId); if (i >= 0) page = Math.floor(i / per); }
      page = Math.min(page, pages - 1);
      $('thead').innerHTML = `<tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>`;
      $('tbody').innerHTML = list.slice(page * per, page * per + per).map((r) => fx(`<tr${recId && String(r.ID || '') === recId ? ' class="hl"' : ''}>${cols.map((c) => `<td>${esc(r[c] || '')}</td>`).join('')}</tr>`, r)).join('') || `<tr><td class="empty" colspan="${cols.length}">${esc(L3('Ничего не найдено', 'Нічога не знойдзена', 'Nothing found'))}</td></tr>`;
      $('more').innerHTML = pages > 1 ? `<button type="button" class="linkbtn" data-p="-1"${page ? '' : ' disabled'}>← ${esc(L3('Назад', 'Назад', 'Back'))}</button><span>${esc(L3('стр.', 'с.', 'p.'))} ${page + 1} ${esc(L3('из', 'з', 'of'))} ${pages}</span><button type="button" class="linkbtn" data-p="1"${page < pages - 1 ? '' : ' disabled'}>${esc(L3('Вперёд', 'Наперад', 'Next'))} →</button>` : '';
      $('more').querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { page += +b.dataset.p; draw(); }));
      if (!recDone) { recDone = true; const tr = document.querySelector('#tbody tr.hl'); if (tr) setTimeout(() => tr.scrollIntoView({ block: 'center' }), 50); }
      $('count').textContent = `${fmt(list.length)} ${L3('из', 'з', 'of')} ${fmt(R.length)}`;
    };
    $('rq').addEventListener('input', () => { page = 0; draw(); }); $('rpl').addEventListener('change', () => { page = 0; draw(); });
    draw();
    document.addEventListener('janka-user', () => draw());
  }

  /* ---------- скачать и источники ---------- */
  tablesInto($('dl-links'), ['d:' + id], '').then((ok) => {   /* платная таблица (05.12.2026) */
    if (!ok) return; $('dl-sec').hidden = false;
    $('dl-title').textContent = L3('Скачать документ', 'Спампаваць дакумент', 'Download the document'); $('dl-text').textContent = t('dlText');
  });
  if (false) {
    $('dl-title').textContent = L3('Скачать документ', 'Спампаваць дакумент', 'Download the document');
    $('dl-text').textContent = t('dlText');
    $('dl-links').innerHTML = d.downloads.map((x) => `<a href="${esc(x.href === 'xlsx' ? sheetXLSX(d.sheet) : x.href)}" download${x.primary ? ' class="primary"' : ''}>${esc(x.label)}</a>`).join('');
  }
  /* источники — с ✎, как у записей (решение автора 02.12.2026): из листа «Источники» таблицы документа, иначе из запасной копии */
  const srcId = d.sheet || (/^ani-/.test(id) ? '1HaI1hm9kB6nncXAhCUa0fTVUf0r9GLrWuTw6nSB0XDQ' : d.type === 'conv' ? (id.includes('1781-16-340') ? '1N0I3wOX8E9-cWOJJbC-SVcY8xqJjjVOos2rbZN1yBUU' : '1XUc8a0c-vhrAV6Q8h3gjo3p73qxNxsWqlBWDZL4OlgE') : '');
  await fixReady(); let src = srcRows(d.sources, srcId, id);
  if (d.sheet && !d.local && (!d.sheetShared || d.srcWhere)) try { const ss = srcList(await loadSheet(d.sheet, 'Источники', 'Архив, шифр', d.srcWhere || ''), d.sheet, d.srcWhere ? id : '').map((x) => Object.assign(x, { code: x.row['Архив, шифр'] || '' })); if (ss.length) src = ss; } catch (e) {}
  src = src.filter((x) => !d.srcYear || (x.years || '').startsWith(d.srcYear));
  window.JankaSources = src;   /* «Где смотреть» в форме правки (pravki.js) */
  if (src.length) {
    $('src-sec').hidden = false;
    $('src-title').textContent = t('sourcesTitle');
    $('src-head').innerHTML = `<tr><th>${esc(t('code'))}</th><th>${esc(L3('Документ', 'Дакумент', 'Document'))}</th><th>${esc(t('years'))}</th><th>${esc(t('what'))}</th><th>${esc(t('scans'))}</th></tr>`;
    $('src-body').innerHTML = src.map((x) => srcFix(`<tr><td>${esc(codeNb(x.code))}</td><td style="font-size:13px">${esc(x.doc)}${x.leaves ? `<span class="hhn">${esc(x.leaves)}</span>` : ''}</td><td class="nowrap">${esc(x.years)}</td><td>${esc(x.records)}</td><td>${srcLinks(x.link)}</td></tr>`, x)).join('');
  }
})();
