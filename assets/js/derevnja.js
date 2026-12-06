/* Страница деревни: derevnja.html?v=<id> — ревизские сказки, инвентари и переписи.
   Деревня ссылается на документы (data/docs/…): каждый документ — своя вкладка с фильтром по году или по населённому пункту. */
(async function () {
  renderHeader('map');
  renderFooter();
  const oid = new URLSearchParams(location.search).get('o') || '';   /* место OpenStreetMap, которого нет на сайте (воспоминания из аккаунта) */
  const id = new URLSearchParams(location.search).get('v') || '';
  const $ = (s) => document.getElementById(s);
  const L3 = (ru, be, en) => (LANG === 'en' ? en : LANG === 'be' ? be : ru);
  const fmt = (n) => n.toLocaleString('ru-RU');
  const num = (s) => { const n = parseInt(s, 10); return Number.isFinite(n) ? n : null; };
  $('back').textContent = L3('← Карта мест', '← Мапа месцаў', '← Map of places');
  /* объединённые места (лист «Места» таблицы правок, поле «объединить»): это место — то же, что другое → туда;
     к этому месту присоединены другие → их документы здесь же вкладками (решение автора 30.11.2026) */
  let OP = {};
  for (let i = 0; i < 30 && !window.JANKA_EDITS; i++) await new Promise((r) => setTimeout(r, 50));   /* firebase-config.js подключается после этого файла */
  let NP = {};   /* новые места из OSM (лист «Новые места»): адрес v:<латинка> → узел OSM (01.12.2026) */
  try { const O = await Promise.race([loadOwners(), new Promise((r) => setTimeout(() => r(null), 2500))]); OP = (O && O.places) || {}; NP = (O && O.newp) || {}; } catch (e) {}
  if (oid) { const nv = Object.keys(NP).find((k) => NP[k].osm === oid); if (nv) { location.replace(`derevnja.html?v=${encodeURIComponent(nv)}`); return; } }
  const into = (OP['v:' + id] || {}).merge || (NP[id] || {}).merge, qs = new URLSearchParams(location.search);
  if (into && !qs.get('stay')) { location.replace(`derevnja.html?v=${encodeURIComponent(into.slice(2))}&from=${encodeURIComponent(id)}`); return; }
  let v;
  let fresh = false;   /* место, получившее адрес, но ещё без своего файла: страница — как у места OSM */
  if (!oid && NP[id]) { try { await loadJSON(`data/villages/${encodeURIComponent(id)}.json`); } catch (e) { fresh = true; } }
  const osmOf = oid || (fresh ? NP[id].osm : '');   /* новая деревня не из OSM (добавлена в волость, 05.12.2026) — без узла: раньше «Ничего не нашлось» */
  if (oid || fresh) {
    /* страница места OSM: название, вид, нынешний район и область — из data/mesta-vybor.json (tools/mesta_vybor.py); документов нет, только воспоминания */
    try {
      const X = await loadJSON('data/mesta-vybor.json'), e = osmOf ? X.p.find((x) => String(x[0]) === osmOf) : null;
      if (oid && X.s && X.s[oid]) { location.replace(`derevnja.html?v=${encodeURIComponent(X.s[oid])}`); return; }   /* узел OSM уже стал местом сайта */
      if (!e && !fresh) throw new Error(osmOf);
      const e2 = e || [+osmOf || 0, NP[id].ru || NP[id].be, NP[id].be || NP[id].ru, NP[id].lat, NP[id].lng, null, null, ''];
      const K = { c: ['город', 'горад', 'town'], h: ['хутор', 'хутар', 'farmstead'], l: ['урочище', 'урочышча', 'locality'], n: ['часть населённого пункта', 'частка населенага пункта', 'part of a settlement'] }[e2[7]] || ['деревня', 'вёска', 'village'];
      const di = X.d[e2[5]], ob = X.o[e2[6]];
      const reg = (i) => [di, ob].filter(Boolean).map((x) => (i === 2 ? latBe(x[1]).replace(/ rajon$/, ' district').replace(/ voblasć$/, ' region') : x[i])).join(', ');
      v = { id: fresh ? id : 'o' + oid, name: { ru: e2[1], be: e2[2], en: latBe(e2[2]) }, kind: { ru: K[0], be: K[1], en: K[2] }, region: { ru: reg(0), be: reg(1), en: reg(2) }, docs: [], osm: [e2[3], e2[4]] };
      const ed = Object.assign({}, osmOf ? OP['o:' + osmOf] || {} : {}, fresh ? OP['v:' + id] || {} : {});   /* правки названия и точки (лист «Места», как у мест сайта) */
      ['ru', 'be', 'en'].forEach((k) => { if (ed[k]) v.name[k] = ed[k]; }); if (ed.be && !ed.en) v.name.en = latBe(ed.be);
      if (ed.lat != null) v.osm = [ed.lat, ed.lng];
      if (v.osm[0] == null) v.osm = null;   /* старое новое место без точки — точку можно поставить в «Название и точка» */
      window.JankaPlaceCur = { name: Object.assign({}, v.name), lat: v.osm ? v.osm[0] : null, lng: v.osm ? v.osm[1] : null };
      v.region = null;   /* без привязки к нынешнему району (решение автора 30.11.2026) */
      if (v.osm) window.JankaPlaceHint = { center: v.osm, zoom: 13 };
    } catch (err) { $('desc').textContent = t('notFound'); return; }
  } else {
    try { v = await loadJSON(`data/villages/${encodeURIComponent(id)}.json`); }
    catch (e) { $('desc').textContent = t('notFound'); return; }
  }
  const docs = v.docs || [];
  /* истории деревни (06.12.2026, решение Артёма; как у храмов, образец — Трабы): v.history — [{id, date, source, title, teaser, text}], отправители — v.histSenders (sec 'hist') */
  if ((v.history || []).length) {
    const L3h = (ru, be, en) => (LANG === 'en' ? en : LANG === 'be' ? be : ru);
    const paras = (x) => String(x || '').split(/\n{2,}/).map((y) => `<p>${esc(y).replace(/\n/g, '<br>')}</p>`).join('');
    $('vosp-sec').hidden = false;
    $('vosp-title').textContent = L3h('Воспоминания', 'Успаміны', 'Memories');
    $('vosp-list').innerHTML = v.history.map((h) => `<article class="mem-card open"><h3>${esc(pick(h.title))}</h3>
      <div class="mem-text"><p>${esc(pick(h.teaser))}</p></div>
      <p class="mem-by">${esc(h.date || '')}${h.date ? ' · ' : ''}<a href="#hist-${esc(h.id)}">${esc(L3h('Читать полностью →', 'Чытаць цалкам →', 'Read in full →'))}</a></p></article>`).join('');
    $('hist-sec').hidden = false;
    $('hist-title').textContent = L3h('Истории', 'Гісторыі', 'Stories');
    /* подпись «Историей поделился» — над карточками, а не ячейкой сетки (06.12.2026: карточка уезжала вправо) */
    if (v.histSenders && v.histSenders.length) $('hist-title').insertAdjacentHTML('afterend', senderLine(v.histSenders));
    /* ссылка на документ сайта в тексте истории: [текст](dokument.html?d=<ключ>) — только свои страницы (06.12.2026, Харитоны) */
    const hlinks = (x) => paras(x).replace(/\[([^\]<]+)\]\(((?:dokument|derevnja|prihod)\.html\?[a-z]=[A-Za-z0-9_-]+(?:#[A-Za-z0-9_-]+)?)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
    $('hist-list').innerHTML = v.history.map((h) => `<article class="hist-item" id="hist-${esc(h.id)}"><h3>${esc(pick(h.title))}</h3>
      <p class="hist-meta">${esc([h.date, h.source].filter(Boolean).join(' · '))}</p><div class="hist-text">${hlinks(pick(h.text))}</div></article>`).join('');
    if (location.hash.startsWith('#hist-')) setTimeout(() => { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }, 300);
  }
  const joined = [];
  for (const x of Object.keys(OP).filter((k) => OP[k].merge === 'v:' + id).map((k) => k.slice(2))) {
    try {
      const w = await loadJSON(`data/villages/${encodeURIComponent(x)}.json`); applyPlaces(w, OP);
      joined.push({ id: x, name: w.name });
      (w.docs || []).forEach((d) => { if (!docs.some((y) => y.key === d.key && JSON.stringify(y.filter) === JSON.stringify(d.filter))) docs.push(Object.assign({}, d, { key: d.key + '@' + x, joinName: w.name })); });
    } catch (e) {}
  }
  /* перепривязка деревни документа (лист «Места», r:<документ>|v:<место> → привязка; 05.12.2026):
     отсюда увезённые — убрать с пометкой, сюда привезённые — вкладкой, как у объединённых мест */
  const midOf = (d, own) => (/^ani-/.test(d.key) && d.key.endsWith('-' + own) ? d.key.slice(0, -(own.length + 1)) : d.key);
  const moved = [];
  if (!osmOf) for (let i = docs.length - 1; i >= 0; i--) {
    const d = docs[i]; if (d.key.includes('@')) continue;
    const to = (OP['r:' + midOf(d, id) + '|v:' + id] || {}).link;
    if (to) { moved.unshift({ d, to }); docs.splice(i, 1); }
  }
  const here = new Set([id && 'v:' + id, osmOf && 'o:' + osmOf].filter(Boolean));
  for (const k of Object.keys(OP).filter((k) => /^r:/.test(k) && here.has(OP[k].link))) {
    const [mid, from] = k.slice(2).split('|'); if (!/^v:/.test(from || '')) continue;
    try {
      const w = await loadJSON(`data/villages/${encodeURIComponent(from.slice(2))}.json`); applyPlaces(w, OP);
      (w.docs || []).filter((d) => midOf(d, from.slice(2)) === mid).forEach((d) => docs.push(Object.assign({}, d, { key: d.key + '@' + from.slice(2), joinName: w.name, linked: 1 })));
      if (!joined.some((j) => j.id === from.slice(2))) joined.push({ id: from.slice(2), name: w.name, linked: 1 });
    } catch (e) {}
  }
  let places = [], vills = [];
  try { [places, vills] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/villages.json')]); } catch (e) {}

  /* лист Google-таблицы документа, при недоступности — запасная копия */
  const cache = {};
  const fromSheet = (d, name, col, csv) => {
    /* sheetShared: общая таблица нескольких документов (Анищенко, переходы) — из неё живьём только записи (лист sheetTab, строки sheetWhere);
       описание, находки и источники — из запасной копии (02.12.2026) */
    const rec = col === 'ID' && !!csv, srcW = d.sheetShared && name === 'Источники' ? d.srcWhere || '' : '', tab = d.sheetShared ? (rec ? d.sheetTab : srcW ? name : '') : name;
    const k = (d.sheet || csv || '') + '|' + name + '|' + (d.sheetWhere || '');
    if (!cache[k]) cache[k] = (async () => {
      /* local: таблица автора в своём формате (ревизии Телешевичей, Великого Села) — сайт читает только запасную копию */
      if (d.sheet && !d.local && tab) { try { const live = await loadSheet(d.sheet, tab, col, rec ? d.sheetWhere : srcW);
        /* общая таблица большая и смешанная: Google-выгрузка может отдать пустую ячейку там, где в колонке другой тип (число / текст) —
           такие пустые берём из запасной копии той же записи; новые строки таблицы (добавленные записи) идут как есть */
        if (d.sheetShared && rec && csv) { try { const B = {}; (await loadCSV(csv)).forEach((r) => { B[r.ID] = r; });
          live.forEach((r) => { const b = B[r.ID]; if (b) Object.keys(b).forEach((c) => { if (!String(r[c] == null ? '' : r[c]).trim() && String(b[c] || '').trim()) r[c] = b[c]; }); }); } catch (e) {} }
        return live; } catch (e) { /* запасная копия */ } }
      if (!csv) throw new Error(name);
      return loadCSV(csv);
    })();
    return cache[k];
  };
  const inDoc = (d, r) => (d.type === 'conv' ? (r[d.filter.col] || '').split(' ').some((x) => d.filter.vals.includes(x)) : d.filter.vals.includes(r[d.filter.col] || '')) && (!d.filter.year || (r['Год'] || r['Ревизия'] || '') === d.filter.year);
  const isMain = (d, r) => (d.filter.main || d.filter.vals.slice(0, 1)).includes(r[d.filter.col] || '');
  /* находки инвентаря — только про эту деревню и общие для всего документа */
  const findFits = (d, x) => {
    if (!d.findKeys) return true;
    const s = (x.text.ru || '') + ' ' + (x.tag.ru || '');
    return d.findKeys.mine.some((k) => s.includes(k)) || !d.findKeys.all.some((k) => s.includes(k));
  };

  /* свежие описание и находки документов */
  await Promise.all(docs.map(async (d) => {
    const [ds, fs] = await Promise.allSettled([fromSheet(d, 'Описание', 'RU'), fromSheet(d, 'Находки', 'Текст RU')]);
    if (ds.status === 'fulfilled') ds.value.forEach((r) => { const k = { 'Подзаголовок': 'subtitle', 'Описание': 'description' }[(r['Поле'] || '').trim()]; if (k && r.RU) d[k] = { ru: r.RU, be: r.BE, en: r.EN }; });
    if (fs.status === 'fulfilled') {
      const ff = fs.value.filter((r) => r['Текст RU'] && (r['Показывать'] || '').trim().toLowerCase() !== 'нет')
        .map((r) => ({ kind: /факт|fact/i.test(r['Вид']) ? 'fact' : 'record', date: r['Дата'], source: r['Источник'], tag: tri(r, 'Ярлык'), text: tri(r, 'Текст'), long: tri(r, 'Полный текст') }));
      if (ff.length) d.finds = ff;
    }
  }));

  /* списки избирателей одного года — одна вкладка (правило автора 04.12.2026): разные дела (участки, фонды) видны в «Источниках» */
  { const IZB = (d) => d.tab && d.tab.ru === 'Список избирателей' && d.type !== 'conv';
    const by = {}; docs.filter(IZB).forEach((d) => { (by[d.year] = by[d.year] || []).push(d); });
    Object.keys(by).filter((y) => by[y].length > 1).forEach((y) => {
      const ps = by[y], i = docs.indexOf(ps[0]), snd = [];
      ps.forEach((d) => (d.senders || []).forEach((x) => { if (!snd.some((z) => z.uid === x.uid && z.name === x.name)) snd.push(x); }));
      const G = Object.assign({}, ps[0], { key: 'izb-' + y, parts: ps, senders: snd, placeInfo: null, findKeys: null,
        title: { ru: 'Списки избирателей', be: 'Спісы выбаршчыкаў', en: 'Voter lists' },
        siblings: [...new Set(ps.flatMap((d) => d.siblings || []))], downloads: ps.flatMap((d) => d.downloads || []), finds: ps.flatMap((d) => d.finds || []),
        sources: ps.flatMap((d) => d.sources || []) });
      ps.forEach((d) => docs.splice(docs.indexOf(d), 1)); docs.splice(Math.min(i, docs.length), 0, G);
    }); }
  document.title = `${pick(v.name)} — Янка | Janka`;
  const house = '<svg class="vh" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  const parish = v.parish && places.find((p) => p.id === v.parish);
  const ve = vills.find((x) => x.id === v.id) || {};
  /* главная подпись места — волость и уезд 1909 г. (решение автора 04.12.2026); деления из документов (гмина 1935 и т. п.) — при документе.
     Место сайта — по составу волостей (uezd-map mw, правки державцев поверх); точка OSM — по data/spravochnik/volosti-1909-osm.json */
  try {
    const U = await loadUezd(); let w = U.mw['v:' + v.id], guess = false;
    if (!w && osmOf) { const VO = await loadJSON('data/spravochnik/volosti-1909-osm.json'), n = +osmOf;
      w = Object.keys(VO.s).find((k) => VO.s[k].includes(n)); if (!w) { w = Object.keys(VO.n).find((k) => VO.n[k].includes(n)); guess = !!w; } }
    const W = w && U.w[w], UZ = W && U.u[W.uezd];
    if (W) v.region = Object.fromEntries(['ru', 'be', 'en'].map((k) => [k, `${W[k]}${UZ ? ', ' + UZ[k] : ''} (1909${guess ? L3(', по соседним деревням', ', па суседніх вёсках', ', by neighbouring villages') : ''})`]));
  } catch (e) {}
  const sub = [pick(v.kind), v.nameNow ? `${L3('ныне', 'цяпер', 'now')} ${pick(v.nameNow)}` : '', (v.oldNames || []).length ? `${v.oldNames.length > 1 ? L3('старые названия', 'старыя назвы', 'old names') : L3('старое название', 'старая назва', 'old name')}: ${v.oldNames.map(pick).join(', ')}` : '', v.region ? pick(v.region) : '', ve.owner ? `${t('owner').replace('%', ve.owner.year).toLowerCase()}: ${pick(ve.owner)}` : ''].filter(Boolean).join(' · ');
  const jl = (arr) => arr.map((j) => `<a href="derevnja.html?v=${encodeURIComponent(j.id)}&stay=1">${esc(pick(j.name))}</a>`).join(', ');
  const jm = joined.filter((j) => !j.linked), jk = joined.filter((j) => j.linked);
  const mvN = moved.length ? await osmNames(moved.map((m) => m.to)) : {};
  const mvName = (t) => (t[0] === 'v' ? pick((vills.find((x) => x.id === t.slice(2)) || {}).name || { ru: t.slice(2) }) : pick(mvN[t] || { ru: t.slice(2) }));
  const alsoAs = (jm.length ? `<p class="v-also">${esc(L3('Объединено с: ', 'Аб’яднана з: ', 'Merged with: '))}${jl(jm)}</p>` : '')
    + (jk.length ? `<p class="v-also">${esc(L3('Сюда перепривязаны записи документа с места: ', 'Сюды перапрывязаны запісы дакумента з месца: ', 'Document records relinked here from: '))}${jl(jk)}</p>` : '')
    + moved.map((m) => `<p class="v-also">${esc(L3('Записи документа', 'Запісы дакумента', 'Records of'))} «${esc(pick(m.d.title || {}) || m.d.key)}» ${esc(L3('перепривязаны к месту', 'перапрывязаны да месца', 'were relinked to'))} <a href="${targetHref(m.to)}">${esc(mvName(m.to))}</a></p>`).join('');
  $('hero').innerHTML = `<div><h1>${esc(pick(v.name))}</h1><p>${house}${esc(sub)}${parish ? ` · <a href="prihod.html?p=${encodeURIComponent(parish.id)}">${esc(pick(parish.name))}</a>` : ''}</p>${alsoAs}</div>`;
  $('desc').hidden = true;
  if ((v.osm || fresh) && !docs.length) { $('desc').hidden = false;
    /* у деревни, добавленной в волость без OSM (05.12.2026), название и точку указал тот, кто её добавил, — не OpenStreetMap */
    const src = osmOf ? L3('Название и точка — по OpenStreetMap', 'Назва і пункт — паводле OpenStreetMap', 'The name and location are from OpenStreetMap')
      : L3('Название и точка указаны при добавлении деревни в волость', 'Назва і пункт пазначаныя пры даданні вёскі ў воласць', 'The name and location were given when the village was added to the volost');
    const pt = v.osm ? ` (<a href="${osmOf ? `https://www.openstreetmap.org/node/${encodeURIComponent(osmOf)}` : `https://www.openstreetmap.org/?mlat=${+v.osm[0]}&mlon=${+v.osm[1]}#map=15/${+v.osm[0]}/${+v.osm[1]}`}" target="_blank" rel="noopener">${(+v.osm[0]).toFixed(4)}, ${(+v.osm[1]).toFixed(4)}</a>)` : '';
    $('desc').innerHTML = `<p class="mem-none">${esc(L3('Документов об этом месте на сайте пока нет.', 'Дакументаў пра гэта месца на сайце пакуль няма.', 'There are no documents about this place on the site yet.'))} ${esc(src)}; ${esc(L3('их можно поправить кнопкой «✎ Название и точка»', 'іх можна паправіць кнопкай «✎ Назва і пункт»', 'they can be corrected with “✎ Name and location”'))}${pt}.</p>`; }
  /* где искать место без точки — средняя точка соседних мест его документов (для окна «Название и точка», mesto.js) */
  { const near = [...new Set(docs.flatMap((d) => d.siblings || []))].map((x) => vills.find((y) => y.id === x)).filter((x) => x && x.lat != null);
    if (ve.lat != null) window.JankaPlaceHint = { center: [ve.lat, ve.lng], zoom: 13 };
    else if (near.length) window.JankaPlaceHint = { center: [near.reduce((a, x) => a + x.lat, 0) / near.length, near.reduce((a, x) => a + x.lng, 0) / near.length], zoom: 11 }; }

  /* находки всех документов деревни */
  const mine = (d, x) => !!d.findKeys && d.findKeys.mine.some((k) => ((x.text.ru || '') + ' ' + (x.tag.ru || '')).includes(k));
  const seen = new Set();
  /* к находкам документов — посчитанные факты места (data/fakty.json: метрики, переходы, старейший житель, фамилии): блок есть у каждого места */
  let fk = []; try { fk = (await loadJSON('data/fakty.json'))[v.id] || []; } catch (e) {}
  const finds = docs.flatMap((d) => (d.finds || []).filter((x) => findFits(d, x)).map((x) => [mine(d, x) ? 0 : 1, x])).sort((a, b) => a[0] - b[0]).map((p) => p[1])
    .concat(fk)
    .filter((x) => { const k = x.text.ru; if (seen.has(k)) return false; seen.add(k); return true; });
  /* находки + воспоминания посетителей вперемешку (воспоминания подкладывает vosp.js через window.JankaFinds) */
  const JF = window.JankaFinds = window.JankaFinds || { mem: [] };
  let off = 0;
  const mixed = () => {
    const m = JF.mem || [], out = []; let i = 0, j = 0;
    /* воспоминание — в середине каждой тройки карточек, пока они есть */
    while (i < finds.length || j < m.length) {
      if ((out.length % 3 === 1 && j < m.length) || i >= finds.length) out.push(m[j++]); else out.push(finds[i++]);
    }
    return out;
  };
  const memDate = (x) => (x.createdAt && x.createdAt.toDate ? x.createdAt.toDate().toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU') : '');
  const paras = (txt) => String(txt || '').trim().split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const draw = () => {
    const all = mixed();
    $('finds-sec').hidden = !all.length; if (!all.length) return;
    $('finds-title').textContent = (JF.mem && JF.mem.length ? L3('Находки и воспоминания', 'Знаходкі і ўспаміны', 'Findings and memories') : t('finds')) + ':';
    $('more-finds').textContent = t('moreFinds'); $('more-finds').hidden = all.length <= 3;
    $('finds').innerHTML = [0, 1, 2].slice(0, Math.min(3, all.length)).map((k) => {
      const x = all[(off + k) % all.length];
      if (x.mem) {
        const top = `<span class="top"><b class="tag-mem">${esc(L3('Воспоминание', 'Успамін', 'Memory'))}</b><span>${esc(memDate(x))}</span></span>`;
        const by = (x.authorName || L3('имя не указано', 'імя не пазначана', 'name not shown')) + (x.status === 'verified' ? ' · ✓ ' + L3('подтверждено дедичем', 'пацверджана дзедзічам', 'confirmed by the dziedzic') : '');
        return `<div class="find mem-find"><button type="button">${top}<span class="txt"><b>${esc(x.title || '')}</b>${x.title ? ' — ' : ''}${esc(x.text)}</span><span class="src">${esc(by)}</span></button>
          <div class="pop" role="dialog">${top}<h3>${esc(x.title || '')}</h3><div class="mtxt">${paras(x.text)}</div><span class="src">${esc(by)}</span></div></div>`;
      }
      const top = `<span class="top"><b class="${x.kind === 'fact' ? 'tag-fact' : 'tag-record'}">${esc(pick(x.tag))}</b><span>${esc(x.date)}</span></span>`;
      return `<div class="find"><button type="button">${top}<span class="txt">${esc(pick(x.text))}</span><span class="src">${esc(x.source)}</span></button>
        <div class="pop" role="dialog">${top}<p>${esc(pick(x.long) || pick(x.text))}</p><span class="src">${esc(x.source)}</span></div></div>`;
    }).join('');
    $('finds').querySelectorAll('.find').forEach((el) => {
      el.addEventListener('mouseenter', () => el.classList.add('open')); el.addEventListener('mouseleave', () => el.classList.remove('open'));
      el.querySelector('button').addEventListener('click', () => el.classList.toggle('open'));
    });
  };
  $('more-finds').addEventListener('click', () => { off += 3; draw(); });
  JF.redraw = () => { off = 0; draw(); };
  draw();

  /* упоминания места в метрических книгах всех храмов сайта (data/upominanija.json, собирается сборкой) */
  (async () => {
    let U = {}; try { U = await loadJSON('data/upominanija.json'); } catch (e) { return; }
    const list = (U[v.id] || []).map((x) => ({ x, p: places.find((p) => p.id === x.p) })).filter((o) => o.p);
    if (!list.length) return;
    $('upom-sec').hidden = false;
    const n = list.reduce((s, o) => s + o.x.b + o.x.m + o.x.d, 0);
    $('upom-title').textContent = L3('Упоминания в метрических книгах', 'Згадкі ў метрычных кнігах', 'Mentions in parish registers');
    $('upom-intro').textContent = L3(`Это место встречается в записях ${list.length === 1 ? 'одного храма' : list.length + ' храмов'} сайта — ${fmt(n)} раз. Совпадения найдены по названию места в записи; возможны и одноимённые деревни.`,
      `Гэта месца сустракаецца ў запісах ${list.length === 1 ? 'аднаго храма' : list.length + ' храмаў'} сайта — ${fmt(n)} разоў. Супадзенні знойдзены па назве месца ў запісе; магчымыя аднайменныя вёскі.`,
      `This place appears in the records of ${list.length === 1 ? 'one church' : list.length + ' churches'} on the site — ${fmt(n)} times. Matched by the place name in the record; places with the same name are possible.`);
    $('upom-head').innerHTML = `<tr><th>${esc(L3('Храм', 'Храм', 'Church'))}</th><th class="num">${esc(t('b'))}</th><th class="num">${esc(t('m'))}</th><th class="num">${esc(t('d'))}</th><th>${esc(t('years'))}</th><th>${esc(L3('Как записано', 'Як запісана', 'As written'))}</th><th></th></tr>`;
    const nn = (k) => (k ? fmt(k) : '—');
    $('upom-body').innerHTML = list.map(({ x, p }) => `<tr><td><a href="prihod.html?p=${encodeURIComponent(p.id)}">${esc(pick(p.name))}</a><span class="hhn">${esc(churchLine(pick(p.church)))}</span></td><td class="num">${nn(x.b)}</td><td class="num">${nn(x.m)}</td><td class="num">${nn(x.d)}</td><td class="nowrap">${esc(x.years)}</td><td style="font-size:13px">${esc(x.as.join(', '))}</td>
      <td class="nowrap"><a href="poisk.html?pl=${encodeURIComponent(x.as[0] + ' ' + p.name.ru)}" style="color:var(--teal);font-size:13px">${esc(L3('найти записи →', 'знайсці запісы →', 'find records →'))}</a></td></tr>`).join('');
  })();
  if (!docs.length) return;

  /* вкладки документов */
  /* много документов — короткие подписи вкладок («инв. 1721», «рев. 1795») */
  const SHORT = docs.length > 6;
  /* год не дважды (04.12.2026): название вкладки или дела уже может быть с годом («Хозяйства 1916») — тогда «· 1916»/« 1916» не дописывается */
  const yr2 = (x) => String(x).replace(/(\d{4}(?:[–-]\d{2,4})?)(\s+|\s*·\s*)\1(?!\d)/g, '$1');
  const tabName = (d) => yr2(_tabName(d));
  const _tabName = (d) => (SHORT && d.tabShort ? `${pick(d.tabShort)} ${d.year}` : SHORT && d.type === 'conv' ? `${L3('перех.', 'перах.', 'conv.')} ${String(d.year).slice(0, 4)}` : SHORT && !d.asName ? `${d.tab ? pick(d.tab).split(' ')[0].slice(0, 4).toLowerCase() + '.' : d.type === 'inventory' ? L3('инв.', 'інв.', 'inv.') : L3('рев.', 'рэв.', 'rev.')} ${d.year}` : d.asName ? `${d.type === 'inventory' ? L3('Инвентарь', 'Інвентар', 'Inventory') : L3('Ревизия', 'Рэвізія', 'Revision')} ${d.year} · ${pick(d.asName)}` : d.tab ? `${pick(d.tab)} ${d.year}` : d.type === 'inventory' ? `${L3('Инвентарь', 'Інвентар', 'Inventory')} ${d.year}` : `${L3('Ревизия', 'Рэвізія', 'Revision')} ${d.year}`);
  /* одинаковые вкладки (одна ревизия из двух индексов) — с пометкой, чей индекс */
  const tabName2 = (d) => { const n = tabName(d) + (d.joinName ? ` · ${pick(d.joinName)}` : ''); return d.by && docs.some((x) => x !== d && tabName(x) === n) ? `${n} · ${pick(d.by)}` : n; };
  let cur = docs.filter((d) => d.type !== 'conv').pop() || docs[docs.length - 1], page = 0, recs = [], itogi = [], fams = [], dvory = [];
  $('rev-sec').hidden = false;
  if (docs.length > 1) {
    $('rtabs').hidden = false;
    $('rtabs').innerHTML = docs.map((d) => `<button type="button" role="tab" data-k="${esc(d.key)}" aria-selected="${d === cur}">${esc(tabName2(d))}</button>`).join('');
    $('rtabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cur = docs.find((d) => d.key === b.dataset.k); $('rtabs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); setDoc(); });
  }
  $('rq').placeholder = t('searchPh'); $('rq-label').textContent = t('searchPh');
  $('rcat-label').textContent = L3('Категория', 'Катэгорыя', 'Category');
  $('rcat').addEventListener('change', () => { page = 0; drawTable(); });
  let tm; $('rq').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { page = 0; drawTable(); }, 200); });
  $('fm-body').addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (!tr) return; $('rq').value = tr.dataset.f.replace(/\(\?\)/g, ''); page = 0; drawTable(); $('rq').scrollIntoView({ behavior: 'smooth', block: 'center' }); });

  const shapeRev = (r) => {
    const x = { id: r.ID, ok: isChecked(r), n: r['№'] || '', place: r['Населённый пункт'] || '', cat: r['Категория'] || '', hh: r['Двор'] || '',
      prevN: r['Прежн. №'] || '', fam: r['Фамилия (как в сказке)'] || '', famN: r['Фамилия (норм.)'] || '', name: [r['Имя'], r['Отчество']].filter(Boolean).join(' '),
      rel: r['Родство'] || '', sex: r['Пол'] || '', agePrev: r['Лет прежн.'] || '', out: r['Выбыл'] || '', age: r['Лет ныне'] || '', born: r['Год рожд. (расч.)'] || '', pl: r['Польск.'] || '', hoz: r['Хозяйство'] || '', note: r['Пометки'] || '' };   /* «Пометки» — пометки исследователя, подсказка у имени (Озеричино, 05.12.2026); «Хозяйство» (земля, скот) — подсказка у номера двора (инвентарь Мотоля 1803, 04.12.2026) */
    const keys = Object.keys(r); x.s = r[keys[keys.length - 1] === 'Проверено' ? keys[keys.length - 2] : keys[keys.length - 1]] || r['Лист'] || '';
    x.words = words([x.fam, x.famN, x.name, x.pl, x.rel, x.place, x.cat].join(' '));
    return x;
  };
  const shapeInv = (d) => (r) => {
    const main = isMain(d, r);
    const x = { id: r.ID, ok: isChecked(r), place: r['Населённый пункт'] || '', hh: main ? r['Двор'] || '' : '', cat: main ? r['Категория'] || (d.catCol ? r[d.catCol] : '') || '' : L3('упомянуты в документе', 'згаданыя ў дакуменце', 'named in the document'),
      raw: r['Как написано'] || '', name: [r['Имя (польск.)'], r['Фамилия (в записи)']].filter(Boolean).join(' '), famR: r['Фамилия двора (рус.)'] || '',
      rel: [r['Отношение к главе'], r['Сем. положение']].filter(Boolean).join(', '), info: r['Сведения'] || '', hoz: r['Хозяйство'] || '', age: r['Возраст'] || '', sex: r['Пол'] || '', s: [r['Лист'] && L3('л. ', 'л. ', 'f. ') + r['Лист'], (r['Кадр / снимок'] || r['Кадр']) && L3('кадр ', 'кадр ', 'fr. ') + (r['Кадр / снимок'] || r['Кадр']), r['Стр. инв.'] && L3('с. ', 'с. ', 'p. ') + r['Стр. инв.']].filter(Boolean).join(' · '), main };
    x.words = words([x.raw, x.name, x.famR, x.rel, x.info].join(' '));
    return x;
  };
  /* внеформатный документ (шаблон «Таблица», 04.12.2026): d.tcols = [{h: {ru,be,en}, f: 'колонка CSV' | ['колонка', …]}] — свои графы, как в документе */
  const shapeTab = (d) => (r) => {
    const cell = (c) => (Array.isArray(c.f) ? c.f : [c.f]).map((k) => r[k] || '').filter(Boolean).map((v) => (c.tr && c.tr[v] ? pick(c.tr[v]) : v)).join(' · ');   /* c.tr — перевод своих (не документа) слов */
    const x = { id: r.ID, ok: isChecked(r), place: r['Населённый пункт'] || '', cat: r['Категория'] || '', hh: r['Двор'] || '', sex: r['Пол'] || '', cells: d.tcols.map(cell) };
    x.words = words(x.cells.join(' ') + ' ' + x.place + ' ' + x.cat);
    return x;
  };
  /* публикации Е. К. Анищенко: строка списка как у автора */
  const shapeList = (r) => {
    const x = { id: r.ID, ok: isChecked(r), place: r['Населённый пункт'] || '', hh: '', cat: '', fam: r['Фамилия'] || '', name: r['Имя'] || '', rest: r['Семья и прочее'] || '', raw: r['Как у автора'] || '', s: r['Лист'] || '' };
    x.words = words([x.raw, x.fam, x.name].join(' '));
    return x;
  };

  /* дела о переходе в православие / католичество */
  const shapeConv = (r) => {
    const x = { id: r.ID, ok: false, hh: r['Семья'] || '', cat: '', place: r['Населённый пункт'] || '', date: r['Дата'] || '',
      name: [r['Имя'], r['Отчество'], r['Фамилия (как записано)']].filter(Boolean).join(' '), fam: r['Фамилия (норм.)'] || '', rel: r['Отношение'] === '—' ? '' : r['Отношение'] || '',
      sex: (r['Пол'] || '').toUpperCase(), age: r['Возраст'] || (r['Год рождения'] ? L3('р. ', 'нар. ', 'b. ') + r['Год рождения'] : ''), est: r['Сословие'] || '',
      from: r['Из (прежний приход)'] || '', to: r['В (новый приход)'] || '', role: r['Роль'] || '', par: r['Родители'] || '', born: r['Место рождения'] || '',
      s: [r['Лист'] && L3('л. ', 'л. ', 'f. ') + r['Лист'], r['Другие листы']].filter(Boolean).join(', ') };
    x.words = words([x.name, x.fam, x.rel, x.est, x.place, x.par].join(' '));
    return x;
  };

  async function setDoc() {
    const d = cur, inv = d.type === 'inventory', lst = d.type === 'list', cv = d.type === 'conv';
    { const te = OP['d:' + String(d.key).split('@')[0]] || {};   /* название, исправленное автором документа (04.12.2026) */
      if (te.ru || te.be || te.en) d.title = Object.assign({}, d.title || {}, ...['ru', 'be', 'en'].filter((k) => te[k]).map((k) => ({ [k]: te[k] }))); }
    $('rev-title').textContent = `${String(pick(d.title)).includes(String(d.year)) || /\b1[5-9]\d\d\b/.test(pick(d.title)) ? pick(d.title) : `${pick(d.title)} · ${d.year}`}${d.asName ? ` · ${L3('здесь записано как', 'тут запісана як', 'recorded here as')} ${pick(d.asName)}` : ''}`;
    /* о документе */
    const pi = d.placeInfo;
    const sibs = (d.siblings || []).filter((x) => x !== v.id).map((x) => vills.find((y) => y.id === x)).filter(Boolean);
    $('ddesc').hidden = false;
    const dk = d.key.replace(/@.*$/, ''), owner = d.key.includes('@') ? d.key.split('@')[1] : v.id;   /* документ присоединённого места */
    const docId = d.parts ? d.parts[0].key.replace(/@.*$/, '') : dk.startsWith('ani-') && dk.endsWith('-' + owner) ? dk.slice(0, -(owner.length + 1)) : dk;
    window.JankaDoc = docId; window.JankaDocInfo = { owners: (d.senders || []).map((x) => x.uid).filter(Boolean), places: [] };   /* правки записей и источников этого документа: владелец документа правит сразу (pravki.js → сервер) */
    /* кто прислал индекс документа (решение автора 30.11.2026; на местах — с 01.12.2026) */
    const whole = (k) => `<p class="dlink"><a href="dokument.html?d=${encodeURIComponent(k)}">${esc(L3('Документ целиком: все места, листы и записи →', 'Дакумент цалкам: усе месцы, аркушы і запісы →', 'The whole document: all places, folios and records →'))}</a></p>`;
    $('ddesc').innerHTML = senderLine(d.senders).replace('class="votchina sender"', 'class="votchina sender sender-doc"')
      + (d.parts ? d.parts.map((p) => `<p>${esc(pick(p.description))}</p>` + whole(p.key.replace(/@.*$/, ''))).join('') : `<p>${esc(pick(d.description))}</p>` + whole(docId))
      + (d.parts || /^ani-/.test(dk) ? '' : `<p class="dlink"><button type="button" class="linkbtn dk-ln" data-k="${esc(docId)}" data-from="${esc(owner)}">↔ ${esc(L3('Не та деревня? Привязать записи к другой', 'Не тая вёска? Прывязаць запісы да іншай', 'Wrong village? Link the records to another'))}</button></p>`)
      + (pi ? `<p class="dplace">${esc(L3('В документе', 'У дакуменце', 'In the document'))}: <i>${esc(pi.as)}</i>${pi.leaves ? `, ${esc(d.leavesWord ? pick(d.leavesWord) : L3('лл.', 'лл.', 'ff.'))} ${esc(pi.leaves)}` : ''}${LANG === 'ru' && pi.match ? ` · ${esc(pi.match)}${pi.status && pi.status !== 'совпадает' ? ` (${esc(pi.status)})` : ''}` : ''}${LANG === 'ru' && pi.prev && pi.prev !== '—' ? ` · в инвентаре 1765: ${esc(pi.prev)}` : ''}</p>` : '')
      + (sibs.length ? (() => {
        const lbl = L3('Другие места этого документа', 'Іншыя месцы гэтага дакумента', 'Other places in this document');
        const links = sibs.slice().sort((p, q) => pick(p.name).localeCompare(pick(q.name), LANG)).map((x) => `<a href="derevnja.html?v=${encodeURIComponent(x.id)}">${esc(pick(x.name))}</a>`).join(', ');
        /* длинный список (десятки мест) — свёрнут */
        return sibs.length > 15 ? `<details class="dplace sibs"><summary>${esc(lbl)} (${sibs.length})</summary><p>${links}</p></details>` : `<p class="dplace">${esc(lbl)}: ${links}</p>`;
      })() : '')
      + (d.srcNote ? `<p class="dplace">${esc(L3('Место на карте — по справочнику населённых мест', 'Месца на мапе — паводле даведніка населеных месцаў', 'Map location from the gazetteer'))} <a href="${esc(pick(d.srcNote).replace(/^radzima\.net: /, ''))}" target="_blank" rel="noopener">radzima.net</a></p>` : '');
    $('ddesc').querySelectorAll('.dk-ln').forEach((b) => b.addEventListener('click', () => {   /* mesto.js: привязать к другому месту (05.12.2026) */
      if (window.JankaLinkEdit) window.JankaLinkEdit(b.dataset.k, 'v:' + b.dataset.from, (pi && pi.as) || ((d.filter || {}).vals || []).join(', '), window.JankaPlaceHint);
    }));
    $('ddesc').querySelectorAll('[data-snd]').forEach((b) => b.addEventListener('click', () => { if (window.JankaWrite) window.JankaWrite(b.dataset.snd, b.dataset.name); else if (window.JankaLogin) window.JankaLogin(); }));
    $('rstats').innerHTML = ''; $('tbody').innerHTML = `<tr><td class="empty">${esc(t('loading'))}</td></tr>`;
    let rows = [];
    const PS = d.parts || [d];   /* объединённая вкладка (списки избирателей одного года) — записи всех дел подряд */
    for (const p of PS) { let rr = []; try { rr = await fromSheet(p, p.sheetByYear ? String(p.filter.year || p.year) : 'Жители', 'ID', p.csv.zhiteli); } catch (e) {}   /* sheetByYear: в таблице автора лист на каждую ревизию */
      rows = rows.concat(rr.filter((r) => inDoc(p, r)).map((r) => [r, p])); }
    if (d !== cur) return;
    /* графы ревизской сказки — только у ревизских сказок (в названии «ревиз…»). Всё остальное в шаблоне РС (люстрации, переписи,
       выкупные дела, инвентари, посемейные и прочие дела со своими колонками) — как на странице документа: все заполненные колонки
       как есть (решение автора 06.12.2026, Харитоны). Свои графы (tcols), инвентари, списки и переходы — как были. */
    if (!d.tcols && !lst && !cv && !inv && rows.length && !/ревиз/i.test((d.title || {}).ru || '')) {
      const R0 = rows.map(([r]) => r);
      {
        const one = new Set(R0.map((r) => r['Населённый пункт'] || '')).size <= 1;
        const HID = /^(ID|Ревизия|Год|Проверено|Место \(id\)|Приход из \(id\)|Приход в \(id\)|Дело|Примечание|Искомые фамилии)$/;
        d.tcols = Object.keys(R0[0]).filter((c) => c && !HID.test(c) && !(one && c === 'Населённый пункт') && R0.some((r) => String(r[c] || '').trim()))
          .map((c) => ({ h: { ru: c, be: c, en: c }, f: c }));
        d.autoT = 1;
      }
    }
    { const sh = d.tcols ? shapeTab(d) : lst ? shapeList : cv ? shapeConv : inv ? shapeInv(d) : shapeRev; recs = rows.map(([r, p]) => Object.assign(sh(r), { row: r, part: p })); }
    itogi = []; fams = []; dvory = [];
    if (lst || cv) { /* у публикаций и дел о переходе — только список */ } else if (!inv) {
      for (const p of PS) {
        try { itogi = itogi.concat((await fromSheet(p, 'Итоги', 'Ревизия', p.csv.itogi)).filter((r) => inDoc(p, r))); } catch (e) {}
        try { fams = fams.concat(await fromSheet(p, 'Фамилии', 'Фамилия (норм.)', p.csv.familii)); } catch (e) {}
      }
      if (PS.length > 1) { const F = {}; fams.forEach((r) => { const k = r['Фамилия (норм.)'], o = F[k];   /* одна фамилия из нескольких дел — одной строкой */
        if (!o) { F[k] = Object.assign({}, r); return; }
        ['Ревизия: НП, строк', 'Как в сказке (рус. / польск.)'].forEach((c) => { const a = String(o[c] || '').split(/;\s*|,\s*/).filter(Boolean); String(r[c] || '').split(/;\s*|,\s*/).forEach((x) => { if (x && !a.includes(x)) a.push(x); }); o[c] = a.join(c.startsWith('Ревизия') ? '; ' : ', '); }); });
        fams = Object.values(F).sort((p, q) => String(p['Фамилия (норм.)']).localeCompare(String(q['Фамилия (норм.)']), 'ru')); }
    } else {
      try { dvory = (await fromSheet(d, 'Дворы', 'Двор', d.csv.dvory)).filter((r) => inDoc(d, r) && isMain(d, r)); } catch (e) {}
      /* подсказка «Хозяйство» у двора (04.12.2026): графы земли, скота, повинностей из листа «Дворы» — к записям того же двора */
      { const SKIP = /^(Населённый пункт|Двор|Глава|Запись|Лист|Стр\. инв|Кадр|Категория|Год|Фамилия двора|В инвентаре|Та же фамилия|Всего душ|Сведения)/;
        const H = {}; dvory.forEach((r) => { const g = r['Графы (земля, скот, повинности)'] || Object.keys(r).filter((k) => !SKIP.test(k) && String(r[k] == null ? '' : r[k]).trim())
          .map((k) => `${k}: ${r[k]}`).join('; ');
          if (g) H[[r['Год'] || '', r['Населённый пункт'] || '', r['Двор'] || ''].join('|')] = g; });
        const seen = new Set(); if (Object.keys(H).length) recs.forEach((x) => { if (x.hoz || !x.hh) return; const r = x.row, kk = [r['Год'] || '', r['Населённый пункт'] || '', x.hh].join('|'); if (seen.has(kk)) return; seen.add(kk);
          x.hoz = H[[r['Год'] || '', r['Населённый пункт'] || '', x.hh].join('|')] || H[['', r['Населённый пункт'] || '', x.hh].join('|')] || ''; }); }
    }
    if (d !== cur) return;
    /* итоги */
    if (lst) {
      const fm = new Set(recs.map((r) => r.fam.toLowerCase()).filter(Boolean)).size;
      const st = [[L3('записей', 'запісаў', 'entries'), fmt(recs.length)], [L3('фамилий', 'прозвішчаў', 'surnames'), fmt(fm)]];
      if (d.households) st.push([L3('дворов (по автору)', 'двароў (паводле аўтара)', 'households (per author)'), fmt(d.households)]);
      $('rstats').innerHTML = st.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`).join('');
    }
    if (cv) {
      const st = [[L3('человек', 'чалавек', 'people'), fmt(recs.length)], [t('men'), fmt(recs.filter((r) => r.sex === 'М').length)], [t('women'), fmt(recs.filter((r) => r.sex === 'Ж').length)],
        [L3('семей', 'сем’яў', 'families'), fmt(new Set(recs.map((r) => r.hh).filter(Boolean)).size)]];
      $('rstats').innerHTML = st.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`).join('');
    }
    const people = recs.filter((r) => !inv || r.main);
    const m = people.filter((r) => r.sex === 'М'), w = people.filter((r) => r.sex === 'Ж');
    const kid = (r) => { const a = num(r.age); return a !== null && a < 15; };
    const ages = people.map((r) => num(r.age)).filter((a) => a !== null);
    const units = new Set(people.filter((r) => r.hh).map((r) => r.cat + '|' + r.hh)).size;
    /* только упомянутые в документе (визитатор, плебан, фундаторы…) — не жители и без дворов */
    const ment = people.length && people.every((r) => /^—/.test(r.row && r.row['Населённый пункт'] || ''));
    const st = [[ment ? L3('упомянуто в документе', 'згадана ў дакуменце', 'mentioned in the document') : L3('жителей', 'жыхароў', 'people'), fmt(people.length)], [t('men'), fmt(m.length)], [t('women'), fmt(w.length)]];
    if (ages.length) st.push([t('boys15'), fmt(m.filter(kid).length)], [t('girls15'), fmt(w.filter(kid).length)]);
    if (!ment) st.push(
      [inv ? t('hh') : L3('дворов и семейств', 'двароў і сямействаў', 'households and families'), fmt(units)]);
    if (ages.length) st.push([inv ? L3('ср. возраст (где указан)', 'ср. узрост (дзе пазначаны)', 'avg. age (where given)') : t('avgAge'), String(Math.round(ages.reduce((a, b) => a + b, 0) / ages.length))]);
    if (!lst && !cv) $('rstats').innerHTML = st.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`).join('');
    /* итоги сказки и сверка */
    $('itogi').hidden = !itogi.length;
    if (itogi.length) {
      $('itogi-sum').textContent = L3('Итоги сказки и сверка', 'Вынікі казкі і зверка', 'Totals and check');
      $('it-head').innerHTML = `<tr><th>${esc(L3('Раздел', 'Раздзел', 'Section'))}</th><th class="num">${esc(t('men'))}</th><th class="num">${esc(t('women'))}</th><th>${esc(L3('Итог в сказке', 'Вынік у казцы', 'Total in the list'))}</th><th>${esc(L3('Сходится', 'Супадае', 'Matches'))}</th><th>${esc(L3('Лист', 'Ліст', 'Folio'))}</th></tr>`;
      $('it-body').innerHTML = itogi.map((r) => `<tr><td>${esc([r['Населённый пункт'], r['Раздел']].filter(Boolean).join(', '))}</td><td class="num">${esc(r['М'])}</td><td class="num">${esc(r['Ж'])}</td><td>${esc(r['Итог в сказке'])}</td><td>${esc(r['Сходится с индексом'])}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${esc(r['Лист'])}</td></tr>`).join('');
    }
    /* записи дворов дословно (инвентарь) */
    $('dvory').hidden = !dvory.length;
    if (dvory.length) {
      $('dv-sum').textContent = `${L3('Записи дворов дословно', 'Запісы двароў даслоўна', 'Household entries verbatim')} (${dvory.length})`;
      const CNT = dvory.some((r) => r['Всего душ (источник)'] || r['Взрослых']); /* инвентарь Дукоры: взрослые, сыновья, дочери */
      const GR = CNT ? 'Души' : ['Графы (земля, скот, повинности)', 'Сведения'].find((k) => dvory.some((r) => r[k])), PV = Object.keys(dvory[0]).find((k) => /^(В инвентаре|Та же фамилия)/.test(k) && dvory.some((r) => r[k]));
      const gr = !!GR, pv = !!PV;
      const lf = (r) => [r['Лист'], (r['Кадр / снимок'] || r['Кадр']) && L3('кадр ', 'кадр ', 'fr. ') + (r['Кадр / снимок'] || r['Кадр']), r['Стр. инв.'] && L3('с. ', 'с. ', 'p. ') + r['Стр. инв.']].filter(Boolean).join(' · ');
      $('dv-head').innerHTML = `<tr><th>${esc(L3('Двор', 'Двор', 'Household'))}</th><th>${esc(L3('Глава', 'Гаспадар', 'Head'))}</th><th>${esc(L3('Запись в инвентаре', 'Запіс у інвентары', 'Entry in the inventory'))}</th>${gr ? `<th>${esc(GR === 'Души' ? L3('Взрослых · сыновей · дочерей = всего', 'Дарослых · сыноў · дачок = усяго', 'Adults · sons · daughters = total') : GR === 'Сведения' ? L3('Сведения', 'Звесткі', 'Notes') : L3('Земля, скот, повинности', 'Зямля, жывёла, павіннасці', 'Land, livestock, dues'))}</th>` : ''}${pv ? `<th>${esc(PV.replace(/ \(.*\)$/, ''))}</th>` : ''}<th>${esc(L3('Лист', 'Ліст', 'Folio'))}</th></tr>`;
      $('dv-body').innerHTML = dvory.map((r) => `<tr><td class="num">${esc(r['Двор'])}</td><td class="nowrap">${esc(r['Глава (норм.)'] || r['Глава'])}${r['Категория'] ? `<span class="hhn">${esc(r['Категория'])}</span>` : ''}</td><td class="raw">${esc(r['Запись (дословно)'] || r['Запись (как в источнике)'])}</td>${gr ? `<td style="font-size:12px">${esc(GR === 'Души' ? [r['Взрослых'], r['Сыновей'], r['Дочерей']].map((x) => x || '–').join(' · ') + (r['Всего душ (источник)'] ? ' = ' + r['Всего душ (источник)'] : '') : r[GR])}</td>` : ''}${pv ? `<td style="font-size:12px">${esc(r[PV])}</td>` : ''}<td class="nowrap" style="font-size:12px;color:var(--muted)">${esc(lf(r))}</td></tr>`).join('');
    }
    /* описания из инвентаря (корчмы, повинности, доходы) — общие для всего документа */
    let op = [];
    if (inv && d.csv.opisaniya) { try { op = (await fromSheet(d, 'Описания', 'Год', d.csv.opisaniya)).filter((r) => !r['Год'] || r['Год'] === String(d.filter.year || d.year)); } catch (e) {} }
    if (d !== cur) return;
    $('opis').hidden = !op.length;
    if (op.length) {
      $('op-sum').textContent = `${L3('Описания в инвентаре: корчмы, повинности, доходы', 'Апісанні ў інвентары: карчмы, павіннасці, даходы', 'Descriptions in the inventory: taverns, dues, income')} (${op.length})`;
      $('op-head').innerHTML = `<tr><th>${esc(L3('Заголовок в инвентаре', 'Загаловак у інвентары', 'Heading in the inventory'))}</th><th>${esc(L3('Содержание', 'Змест', 'Contents'))}</th><th>${esc(L3('Стр.', 'С.', 'P.'))}</th></tr>`;
      $('op-body').innerHTML = op.map((r) => `<tr><td class="raw">${esc(r['Заголовок (дословно)'] || [r['Тип'], r['Акт'] && L3('акт ', 'акт ', 'act ') + r['Акт']].filter(Boolean).join(' · '))}</td><td style="font-size:13px">${esc(r['Содержание (кратко)'] || r['Содержание'])}${r['Имена'] ? `<span class="hhn">${esc(r['Имена'])}</span>` : ''}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${esc(r['Стр. инв.'] || (r['Кадр'] ? L3('кадр ', 'кадр ', 'fr. ') + r['Кадр'] : ''))}</td></tr>`).join('');
    }
    /* фамилии */
    $('fams').hidden = !fams.length;
    if (fams.length) {
      $('fams-sum').textContent = `${L3('Фамилии и их написания', 'Прозвішчы і іх напісанні', 'Surnames and spellings')} (${fams.length})`;
      $('fm-head').innerHTML = `<tr><th>${esc(L3('Фамилия', 'Прозвішча', 'Surname'))}</th><th>${esc(L3('Где и сколько строк', 'Дзе і колькі радкоў', 'Where, rows'))}</th><th>${esc(L3('Как в сказке (рус. / польск.)', 'Як у казцы (рус. / польск.)', 'As written (Russian / Polish)'))}</th></tr>`;
      $('fm-body').innerHTML = fams.map((r) => `<tr data-f="${esc(r['Фамилия (норм.)'])}"><td>${esc(r['Фамилия (норм.)'])}</td><td>${esc(r['Ревизия: НП, строк'])}</td><td>${esc(r['Как в сказке (рус. / польск.)'])}</td></tr>`).join('');
    }
    const cats = [...new Set(recs.map((r) => r.cat).filter(Boolean))];
    $('rcat').parentElement.hidden = cats.length < 2;
    $('rcat').innerHTML = `<option value="">${esc(L3('Все категории', 'Усе катэгорыі', 'All categories'))}</option>` + cats.map((c) => `<option>${esc(c)}</option>`).join('');
    /* скачать и источники */
    /* платная таблица документа (05.12.2026) */
    $('dl-sec').hidden = true;
    tablesInto($('dl-links'), ['d:' + docId], '').then((ok) => {
      if (!ok) return; $('dl-sec').hidden = false;
      $('dl-title').textContent = L3('Скачать документ', 'Спампаваць дакумент', 'Download the document');
      $('dl-text').textContent = t('dlText') + (inv ? ' ' + L3('Файлы — весь инвентарь, по всем местам.', 'Файлы — увесь інвентар, па ўсіх месцах.', 'The files cover the whole inventory, all places.') : '');
    });
    if (false) {
      $('dl-title').textContent = L3('Скачать документ', 'Спампаваць дакумент', 'Download the document');
      $('dl-text').textContent = t('dlText') + (inv ? ' ' + L3('Файлы — весь инвентарь, по всем местам.', 'Файлы — увесь інвентар, па ўсіх месцах.', 'The files cover the whole inventory, all villages.') : '');
      $('dl-links').innerHTML = d.downloads.map((x) => `<a href="${esc(x.href === 'xlsx' ? sheetXLSX(d.sheet) : x.href)}" download${x.primary ? ' class="primary"' : ''}>${esc(x.label)}</a>`).join('');
    }
    /* куда вносить правку источника: таблица документа (у дел о переходе — таблица по направлению) */
    const srcId = d.sheet || (/^ani-/.test(d.key || '') ? '1HaI1hm9kB6nncXAhCUa0fTVUf0r9GLrWuTw6nSB0XDQ' : d.type === 'conv' ? ((d.key || '').includes('1781-16-340') ? '1N0I3wOX8E9-cWOJJbC-SVcY8xqJjjVOos2rbZN1yBUU' : '1XUc8a0c-vhrAV6Q8h3gjo3p73qxNxsWqlBWDZL4OlgE') : '');
    await fixReady(); let src = [];
    for (const p of PS) { const pid = p === d ? docId : p.key.replace(/@.*$/, ''); let one = srcRows(p.sources, p === d ? srcId : p.sheet || '', pid);
      try {
        const s = await fromSheet(p, 'Источники', 'Архив, шифр');
        const ss = srcList(s, p.sheet, p.srcWhere ? pid : '').map((x) => Object.assign(x, { code: x.row['Архив, шифр'] || '' }));
        if (ss.length) one = p.srcYear ? ss.filter((x) => (x.years || '').startsWith(p.srcYear)) : ss;
      } catch (e) {}
      src = src.concat(one); }
    if (d !== cur) return;
    window.JankaSources = src;   /* «Где смотреть» в форме правки (pravki.js) */
    $('src-sec').hidden = !src.length;
    if (src.length) {
      $('src-title').textContent = t('sourcesTitle');
      $('src-head').innerHTML = `<tr><th>${esc(t('code'))}</th><th>${esc(L3('Документ', 'Дакумент', 'Document'))}</th><th>${esc(t('years'))}</th><th>${esc(t('what'))}</th><th>${esc(t('scans'))}</th></tr>`;
      $('src-body').innerHTML = src.map((x) => srcFix(`<tr><td>${esc(codeNb(x.code))}</td><td style="font-size:13px">${esc(x.doc)}${x.leaves ? `<span class="hhn">${esc(x.leaves)}</span>` : ''}</td><td class="nowrap">${esc(x.years)}</td><td>${esc(x.records)}</td><td>${srcLinks(x.link)}</td></tr>`, x)).join('');
    }
    page = 0; drawTable();
  }

  function drawTable() {
    const inv = cur.type === 'inventory', lst = cur.type === 'list', cv = cur.type === 'conv';
    const q = $('rq').value.trim(), cat = $('rcat').value;
    const match = q ? makeMatcher(q) : null;
    const all = recs.filter((r) => (!cat || r.cat === cat) && (!match || match(r.words)));
    const cap = q && isGuest() && all.length > GUEST_N, list = cap ? all.slice(0, GUEST_N) : all;
    const hasPrev = !inv && list.some((r) => r.prevN || r.agePrev || r.out);
    let per = 50; try { per = +(localStorage.getItem('janka-per') || 50); } catch (e) {}
    const size = per > 0 ? per : list.length || 1;
    const pages = Math.max(1, Math.ceil(list.length / size));
    if (page >= pages) page = pages - 1;
    const from = page * size;
    const cols = cur.tcols ? cur.tcols.map((c) => pick(c.h)) : cv ? [L3('Дата', 'Дата', 'Date'), L3('Имя, отчество, фамилия', 'Імя, імя па бацьку, прозвішча', 'Name'), L3('Отношение', 'Адносіны', 'Relation'), L3('Лет', 'Гадоў', 'Age'), L3('Сословие', 'Саслоўе', 'Estate'), L3('Откуда → куда', 'Адкуль → куды', 'From → to'), L3('Лист', 'Ліст', 'Folio')]
      : lst && cur.cols ? cur.cols.map(pick)   /* d.cols — свои заголовки колонок списка */
      : lst ? [L3('Фамилия', 'Прозвішча', 'Surname'), L3('Имя', 'Імя', 'Name'), L3('Семья и прочее (как у автора)', 'Сям’я і іншае (як у аўтара)', 'Family and other (as given)'), L3('Лист', 'Ліст', 'Folio')]
      : inv
      ? [L3('Двор', 'Двор', 'Household'), L3('Как написано', 'Як напісана', 'As written'), L3('Имя и фамилия (польск.)', 'Імя і прозвішча (польск.)', 'Name (Polish form)'), L3('Отношение к главе', 'Адносіны да гаспадара', 'Relation to head'), L3('Лет', 'Гадоў', 'Age'), L3('Лист', 'Ліст', 'Folio')]
      : [L3('Двор', 'Двор', 'Household'), L3('Фамилия (как в сказке)', 'Прозвішча (як у казцы)', 'Surname (as written)'), L3('Имя и отчество', 'Імя і імя па бацьку', 'Name and patronymic'), L3('Родство', 'Сваяцтва', 'Relation'), L3('Лет', 'Гадоў', 'Age'), L3('Год рожд. (расч.)', 'Год нар. (разл.)', 'Born (calc.)'), L3('Польская страница', 'Польская старонка', 'Polish page'), L3('Лист', 'Ліст', 'Folio')];
    if (inv && !recs.some((r) => r.age)) cols[4] = L3('Пол', 'Пол', 'Sex');
    if (hasPrev && !cur.tcols) cols.splice(5, 0, L3('Прежн. ревизия', 'Папярэдняя рэвізія', 'Previous revision'));
    $('thead').innerHTML = `<tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>`;
    let prev = null;
    /* куда вносить правку: лист и таблица автора (дела о переходе: лист = шифр дела, таблица — по направлению) */
    const delo = cv ? (cur.key || '').replace(/@.*$/, '').replace(/^per-/, '') : '';
    /* публикации Анищенко — общая таблица Anishchenko-dlya-Google, лист «Записи» (ID те же) */
    const ani = /^ani-/.test(cur.key || '');
    const fxSheetOf = (c) => (c.sheetTab ? c.sheetTab : c.sheetByYear ? String(c.filter.year || c.year) : cv ? delo : ani ? 'Записи' : 'Жители');
    const fxIdOf = (c) => c.sheet || (ani ? '1HaI1hm9kB6nncXAhCUa0fTVUf0r9GLrWuTw6nSB0XDQ' : cv ? (delo === '1781-16-340' ? '1N0I3wOX8E9-cWOJJbC-SVcY8xqJjjVOos2rbZN1yBUU' : '1XUc8a0c-vhrAV6Q8h3gjo3p73qxNxsWqlBWDZL4OlgE') : '');
    $('tbody').innerHTML = list.slice(from, from + size).map((r) => { const c = r.part || cur; return withFix(rowHTML(r), r.row, fxSheetOf(c), fxIdOf(c), !!(c.local || !c.sheet)).replace(/^<tr(?: class="([^"]*)")?/, (m0, k) => (recId && String((r.row || {}).ID || '') === recId ? `<tr class="${k ? k + ' ' : ''}hl"` : m0)); }).join('') || `<tr><td colspan="${cols.length}" class="empty">${esc(t('notFound'))}</td></tr>`;
    function rowHTML(r) {
      const key = r.cat + '|' + r.hh, first = key !== prev; prev = key;
      const sx = r.sex === 'М' ? L3('м', 'м', 'm') : r.sex === 'Ж' ? L3('ж', 'ж', 'f') : '';
      const ok = '';   /* «сверено со сканом» — одна ✓ рядом с ✎ (common.js okMark; решение автора 30.11.2026) */
      const hhCell = `<td>${first ? `${r.hoz ? `<span class="hoz" title="${esc(r.hoz)}" style="border-bottom:1px dotted currentColor;cursor:help">${esc(r.hh || '•')}</span>` : esc(r.hh)}<span class="hhn">${esc(inv ? [r.famR, r.cat].filter(Boolean).join(' · ') : r.cat)}</span>` : ''}</td>`;
      if (cur.tcols) return `<tr${first ? ' class="head1"' : ''}>${r.cells.map((c, i) => `<td${i === r.cells.length - 1 ? ' class="nowrap" style="font-size:12px;color:var(--muted)"' : ''}>${esc(c)}</td>`).join('')}</tr>`;
      if (cv) return `<tr${first && r.hh ? ' class="head1"' : ''}><td class="nowrap">${esc(r.date || String(cur.year))}</td><td>${esc(r.name)}${r.role && !/^присоедин|^перешедш/.test(r.role) ? `<span class="hhn">${esc(r.role)}</span>` : ''}${r.par ? `<span class="hhn">${esc(L3('родители: ', 'бацькі: ', 'parents: ') + r.par)}${r.born ? ' · ' + esc(r.born) : ''}</span>` : ''}</td><td>${esc(r.rel)}</td><td class="nowrap">${esc(r.age)}${sx ? (r.age ? ' ' : '') + sx : ''}</td><td style="font-size:13px">${esc(r.est)}</td><td style="font-size:13px">${esc([r.from, r.to].filter(Boolean).join(' → ') || '—')}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${leafHtml(r.s)}</td></tr>`;
      if (lst) return `<tr><td>${esc(r.fam)}</td><td>${esc(r.name)}${ok}</td><td style="font-size:13.5px">${esc(r.rest)}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${leafHtml(r.s)}</td></tr>`;
      if (inv) return `<tr${first ? ' class="head1"' : ''}>${hhCell}<td class="raw">${r.hoz && !first ? `<span title="${esc(r.hoz)}" style="border-bottom:1px dotted currentColor;cursor:help">${esc(r.raw)}</span>` : esc(r.raw)}</td><td>${esc(r.name)}${ok}</td><td>${esc(r.rel)}${r.info ? `<span class="hhn">${esc(r.info)}</span>` : ''}</td><td class="nowrap">${esc(r.age)}${sx ? (r.age ? ' ' : '') + sx : ''}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${leafHtml(r.s)}</td></tr>`;
      return `<tr${first ? ' class="head1"' : ''}>${hhCell}<td class="raw">${esc(r.fam)}</td><td>${(r.hoz && !first) || r.note ? `<span title="${esc([!first && r.hoz, r.note].filter(Boolean).join('\n'))}" style="border-bottom:1px dotted currentColor;cursor:help">${esc(r.name)}</span>` : esc(r.name)}${ok}</td><td>${esc(r.rel)}</td><td class="nowrap">${esc(r.age)}${sx ? ' ' + sx : ''}</td>${hasPrev ? `<td>${esc([r.prevN && '№ ' + r.prevN, r.agePrev && (/^\d/.test(r.agePrev) ? r.agePrev + ' ' + L3('лет', 'гадоў', 'y.') : r.agePrev), r.out].filter(Boolean).join(' · '))}</td>` : ''}<td class="nowrap">${esc(r.born)}</td><td style="font-size:13px">${esc(r.pl)}</td><td class="nowrap" style="font-size:12px;color:var(--muted)">${leafHtml(r.s)}</td></tr>`;
    }
    $('more').innerHTML = `<div class="pager">
      <label>${esc(t('perPage'))} <select id="per">${[25, 50, 100, 200, 0].map((n) => `<option value="${n}"${n === per ? ' selected' : ''}>${n || esc(t('all'))}</option>`).join('')}</select></label>
      ${pages > 1 ? `<span class="pages"><button type="button" id="pg-prev"${page === 0 ? ' disabled' : ''}>${esc(t('prev'))}</button><span>${esc(t('pageOf').replace('%', page + 1).replace('#', pages))}</span><button type="button" id="pg-next"${page >= pages - 1 ? ' disabled' : ''}>${esc(t('next'))}</button></span>` : ''}</div>`;
    $('per').addEventListener('change', (e) => { try { localStorage.setItem('janka-per', e.target.value); } catch (er) {} page = 0; drawTable(); });
    const pv = $('pg-prev'), nx = $('pg-next');
    if (pv) pv.addEventListener('click', () => { page--; drawTable(); });
    if (nx) nx.addEventListener('click', () => { page++; drawTable(); });
    if (cap) $('more').innerHTML = guestNote(all.length);
    $('count').textContent = cap ? '' : list.length ? t('shown').replace('%', `${fmt(from + 1)}–${fmt(Math.min(from + size, list.length))}`).replace('#', fmt(list.length)) : '';
  }
  /* переход из списка правок / поиска: derevnja.html?v=…&rec=<ID> — вкладка документа с этой записью, её страница, подсветка (03.12.2026) */
  let recId = new URLSearchParams(location.search).get('rec') || '';
  /* переход к записи без перезагрузки страницы (разбор правок на этой же странице, 03.12.2026): window.JankaGoRec(ID) */
  const goRec = async (id, first) => {
    if (first) await setDoc();
    recId = id || '';
    if (!recId) return false;
    const has = () => recs.findIndex((r) => String((r.row || {}).ID || '') === recId);
    let i = has();
    for (const d of docs) {
      if (i >= 0) break;
      if (d === cur) continue;
      cur = d; if ($('rtabs')) $('rtabs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.k === d.key)));
      await setDoc(); i = has();
    }
    if (i < 0) return false;
    let per = 50; try { per = +(localStorage.getItem('janka-per') || 50); } catch (e) {}
    page = per > 0 ? Math.floor(i / per) : 0; drawTable();
    const tr = document.querySelector('#tbody tr.hl'); if (tr) setTimeout(() => tr.scrollIntoView({ block: 'center' }), 50);
    return true;
  };
  goRec(recId, true);
  window.JankaGoRec = (id) => goRec(id);
  window.JankaRecRow = (id) => { const r = recs.find((x) => String((x.row || {}).ID || '') === id); return r ? r.row : null; };
  document.addEventListener('janka-user', () => drawTable());
})();
