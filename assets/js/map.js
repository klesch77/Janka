/* Главная: карта, карточка прихода, лента эпох */
(async function () {
  renderHeader('map');
  renderFooter();
  document.getElementById('intro').textContent = t('intro');
  document.getElementById('q').placeholder = t('homePh');
  document.getElementById('q-label').textContent = t('homePh');
  document.getElementById('why-title').textContent = t('whyTitle');
  document.getElementById('why1').textContent = t('why1');
  document.getElementById('why2').textContent = t('why2');
  document.getElementById('recent-title').textContent = t('recentTitle');
  function drawLegend() {
    const REV = QT.size && (mode === 'v' ? villages : places).some(hasQ) ? lf('rev', `<span class="mk-q lg">!</span>${esc(L3('есть правки на разбор', 'ёсць праўкі на разбор', 'corrections to review'))}`) : '';
    const MINE = hasMine() ? lf('mine', `<span class="badge mine-b"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v9c0 5-3.5 8-7 9.5C8.5 20 5 17 5 12z" fill="none" stroke="#FFFDF8" stroke-width="3" stroke-linejoin="round"/></svg></span>${esc(L3('мои владения', 'мае ўладанні', 'my lands'))}`) : '';
    document.getElementById('legend').innerHTML = mode === 'v' ? `${MINE}${REV}
    <span><span class="rv idx">1834</span>${esc(t('vIdx'))}</span>
    <span><span class="rv ex">1850</span>${esc(t('vEx'))}</span>
    <span><span class="rv lost">1858</span>${esc(t('vLost'))}</span>` : `
    ${MINE}${REV}${lf('east', `${riteBadge('east', 18)}${esc(t('eastern'))}`)}
    ${lf('latin', `${riteBadge('latin', 18)}${esc(t('latin'))}`)}
    ${places.some((p) => p.rite === 'jewish') ? lf('jewish', `${riteBadge('jewish', 18)}${esc(t('jewish'))}`) : ''}
    ${places.some((p) => p.selective) ? lf('sel', `<span class="badge" style="background:${SEL_RING}"></span>${esc(t('selective').toLowerCase())}`) : ''}
    ${places.some((p) => !p.coverage) ? lf('lost', `<span class="badge" style="background:var(--grey)"></span>${esc(t('lost'))}`) : `<span><span class="badge" style="background:var(--grey)"></span>${esc(t('lost'))}</span>`}`;
    document.getElementById('legend').classList.toggle('filtering', !!kind && (mode === 'c' || kind === 'mine' || kind === 'rev'));
  }
  /* фильтр по легенде: щелчок по пункту — на карте только такие храмы, повторный щелчок — все */
  function lf(k, html) { return `<button type="button" class="lf" data-k="${k}" aria-pressed="${kind === k}" title="${esc(t(kind === k ? 'legendAll' : 'legendOnly'))}">${html}</button>`; }
  document.getElementById('legend').addEventListener('click', (e) => {
    const b = e.target.closest('.lf'); if (!b) return;
    const was = kind; kind = kind === b.dataset.k ? '' : b.dataset.k;
    drawLegend(); drawModes(); drawMarkers();
    if (kind === 'mine' || was === 'mine' || kind === 'rev' || was === 'rev') fitAll();   /* свои владения или места с правками — показать их все */
  });

  /* лента эпох: пока доступна только «Сейчас» */
  const ERA_READY = [false, false, false, false, false, true];
  const erasEl = document.getElementById('eras');
  const note = document.getElementById('era-note');
  erasEl.innerHTML = t('eras').map((name, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 5}" class="${ERA_READY[i] ? '' : 'soon'}"><i></i><span>${esc(name)}</span><small>${esc(t('erasSub')[i])}</small></button>`).join('');
  erasEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i;
    if (!ERA_READY[i]) { note.textContent = t('soon').replace('%', t('eras')[i]); return; }
    note.textContent = '';
    erasEl.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });

  const map = L.map('map', { scrollWheelZoom: false, zoomControl: false }).setView([53.72, 27.51], 12);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  map.on('click', () => map.scrollWheelZoom.enable());

  const [places, recent, villages] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/added.json').then((a) => a.slice(0, 4)).catch(() => []), loadJSON('data/villages.json').catch(() => [])]);
  /* факты для карточки места (data/fakty.json) — подгружаются в фоне */
  let fakty = {};
  loadJSON('data/fakty.json').then((x) => { fakty = x || {}; if (mode === 'v' && selected) { const v = villages.find((y) => y.id === selected); if (v) renderVillage(v); } }).catch(() => {});
  /* счётчик записей: data/schetchik.json (tools/dokumenty.py, при каждом выпуске); если файла нет — по местам, как раньше */
  const total = (await loadJSON('data/schetchik.json').catch(() => null))?.total || places.reduce((s, p) => s + (p.stats ? Object.values(p.stats).reduce((a, b) => a + b, 0) : 0) + [].concat(p.listStats || []).reduce((a, l) => a + (l.people || 0), 0), 0)
    + villages.reduce((s, v) => s + (v.revisions || []).reduce((a, r) => a + (r.state === 'indexed' && !r.dup ? r.n || (r.m || 0) + (r.f || 0) : 0), 0), 0);
  if (total) document.getElementById('intro').innerHTML = esc(t('introN')).replace('%', `<b class="cnt">${total.toLocaleString(LANG === 'en' ? 'en-US' : 'ru-RU').replace(/\s/g, '\u00a0')}</b>`).replace('#', esc(plural(total, t('recForms')))) + ' ' + esc(t('intro'));

  /* период: ползунок «годы» под переключателем — храмы, у которых годы книг пересекаются с периодом, и деревни с документом этих лет */
  const span = (p) => { const m = String(p.years || '').match(/(\d{4})(?:\D+(\d{4}))?/); return m ? [+m[1], +(m[2] || m[1])] : null; };
  const vYears = (v) => (v.revisions || []).filter((r) => r.state === 'indexed').flatMap((r) => (String(r.year).match(/\d{4}/g) || []).map(Number));   /* год бывает диапазоном «1813–1832» (04.12.2026) */
  const allY = places.map(span).filter(Boolean).flat().concat(villages.flatMap(vYears));
  const Y0 = Math.min(...allY), Y1 = Math.max(...allY);
  let ya = Y0, yb = Y1;
  let kind = '';
  const KIND = { east: (p) => p.rite !== 'latin' && p.rite !== 'jewish', latin: (p) => p.rite === 'latin', jewish: (p) => p.rite === 'jewish', sel: (p) => !!p.selective, lost: (p) => !p.coverage };
  const inKind = (p) => !kind || (kind === 'mine' ? isMine(p) : kind === 'rev' ? hasQ(p) : !!p.revisions || KIND[kind](p));
  /* «мои владения» (решение автора 29.11): у дедича и старосты на карте только его храмы и места (староста — весь уезд).
     Владения — из ответа сервера «me» (koshyk.js, событие janka-me); у великого князя — только назначенные ему, если есть */
  let MYM = null, UZ = null;
  const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const tgt = (p) => (p.revisions ? 'v:' : 'p:') + p.id;
  const isMine = (p) => { const l = (MYM && MYM.lands) || []; if (!l.length) return false; const k = tgt(p);
    return l.includes(k) || (!!UZ && !!UZ.m[k] && l.includes('u:' + UZ.m[k])) || (!!UZ && !!(UZ.mw || {})[k] && l.includes('w:' + UZ.mw[k])); };
  const hasMine = () => !!MYM && (MYM.lands || []).length > 0 && (places.some(isMine) || villages.some(isMine));
  const myRedraw = () => { if ((kind === 'mine' && !hasMine()) || (kind === 'rev' && !QT.size)) kind = ''; drawLegend(); drawModes(); drawMarkers(); };
  /* правки на разбор — красный «!» у храма или деревни (решение автора 03.12.2026): тем, кто разбирает (дедич, калятар, державца,
     староста, великий князь) — сервер «queue»; грузится после карты, кэш вкладки 2 мин */
  let QT = new Set(), QN = {};
  const hasQ = (p) => QT.has(tgt(p)) || (!!p.oid && QT.has('o:' + p.oid));
  const nQ = (p) => (QN[tgt(p)] || 0) + (p.oid ? QN['o:' + p.oid] || 0 : 0);
  /* в карточке места — «Правки на разбор: N →» (решение автора 03.12.2026): ведёт к полоске правок на странице места (razbor.js) */
  const qLink = (p, href) => { const n = nQ(p); return n && href ? `<a class="rz-maplink" href="${href}#razbor"><span class="mk-q lg">!</span>${esc(L3('Правки на разбор', 'Праўкі на разбор', 'Corrections to review'))}: ${n} →</a>` : ''; };   /* новые места (предложения из OSM) — «o:номер» */
  const loadQueue = async (m) => {
    if (!m || !window.JankaApi || !((m.lands || []).length || m.rank === 'великий князь')) { if (QT.size) { QT = new Set(); myRedraw(); } return; }
    const ju = window.JankaUser, ck = 'janka-q-' + (ju && ju.uid);
    let q = null; try { const c = JSON.parse(sessionStorage.getItem(ck) || 'null'); if (c && Date.now() - c.t < 120000) q = c.q; } catch (e) {}
    if (!q) { try { const r = await window.JankaApi('queue'); if (r && r.ok) { q = [...(r.list || []).map((x) => x.target), ...(r.places || []).map((x) => x.target)].filter(Boolean); sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), q })); } } catch (e) {} }
    QT = new Set(q || []); QN = {}; (q || []).forEach((k) => { QN[k] = (QN[k] || 0) + 1; }); myRedraw();
  };
  document.addEventListener('janka-me', (e) => { setTimeout(() => loadQueue(e.detail), 300); });
  document.addEventListener('janka-me', (e) => { MYM = e.detail || null; if (MYM && (MYM.rank === 'староста' || MYM.rank === 'державца') && !UZ) loadUezd().then((d) => { UZ = d; myRedraw(); }); else myRedraw(); });
  document.addEventListener('janka-user', (e) => { if (!e.detail) { MYM = null; myRedraw(); } });
  /* если «me» пришёл раньше, чем карта загрузилась, — из кэша вкладки */
  try { const ju = window.JankaUser, c = ju && ju.uid && JSON.parse(sessionStorage.getItem('janka-me-' + ju.uid) || 'null'); if (c && c.m) { setTimeout(() => loadQueue(c.m), 300); MYM = c.m; if (MYM.rank === 'староста' || MYM.rank === 'державца') loadUezd().then((d) => { UZ = d; myRedraw(); }); } } catch (e) {}
  const inYears = (p) => {
    if (ya === Y0 && yb === Y1) return true;
    if (p.revisions) return vYears(p).some((y) => y >= ya && y <= yb);
    const sp = span(p); return !!sp && sp[0] <= yb && sp[1] >= ya;
  };
  /* режим карты: храмы (метрики) или деревни (ревизские сказки и переписи) */
  let mode = location.hash === '#villages' ? 'v' : 'c';
  const modesEl = document.getElementById('modes');
  const MODE_ICON = {
    c: `<svg class="mi" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="${RITE_SVG.east}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>`,
    v: '<svg class="mi" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10M10 20v-5.5h4V20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  };
  const drawModes = () => {
    modesEl.innerHTML = [['c', 'modeC', 'modeCsub', places.filter((p) => inYears(p) && inKind(p)).length], ['v', 'modeV', 'modeVsub', villages.filter((v) => inYears(v) && inKind(v)).length]].map(([m, k, sub, n]) =>
      `<button type="button" role="tab" data-m="${m}" aria-selected="${mode === m}" title="${esc(t(sub))}">${MODE_ICON[m]}<b>${esc(t(k))}</b><i>${n}</i></button>`).join('');
  };
  modesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.m === mode) return;
    mode = b.dataset.m;
    history.replaceState(null, '', mode === 'v' ? '#villages' : location.pathname + location.search);
    selected = null; drawModes(); drawLegend(); drawMarkers(); start();   /* карта остаётся на месте (решение автора 29.11: без прыжков при смене режима) */
  });
  window.addEventListener('hashchange', () => { if ((location.hash === '#villages') !== (mode === 'v')) location.reload(); });
  /* «Недавно добавлено» — не длиннее блока «Почему „Янка“»: лишние строки снизу убираем (не меньше двух) */
  const fitRecent = () => {
    if (window.JankaVestiOwn) return;
    const ul = document.getElementById('recent'), box = ul.parentElement, left = box.previousElementSibling;
    ul.style.justifyContent = 'flex-start';
    /* документы крупно, вести возного о людях (vesti.js) — мельче, всё по дате (решение автора 30.11.2026) */
    const docs = recent.map((r) => ({ date: String(r.date || '').slice(0, 10), html: `<li>${r.href ? `<a href="${esc(r.href)}">${esc(pick(r.title))}</a>` : esc(pick(r.title))}<span>${esc(pick(r.code))}</span></li>` }));
    ul.innerHTML = docs.concat(window.JankaVesti || []).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((x) => x.html).join('');
    if (left && getComputedStyle(box.parentElement).display === 'grid' && box.offsetTop === left.offsetTop) {
      const bottom = (el) => el.getBoundingClientRect().bottom;
      /* лишнее убираем снизу: сначала старые документы (их остаётся не меньше двух), потом вести */
      while (ul.children.length > 2 && bottom(ul.lastElementChild) > bottom(left.lastElementChild) + 2) {
        const d = [...ul.children].filter((li) => !li.classList.contains('vs')), v = [...ul.children].filter((li) => li.classList.contains('vs'));
        (d.length > 2 || !v.length ? d[d.length - 1] : v[v.length - 1]).remove();
      }
    }
    ul.style.justifyContent = '';
  };
  fitRecent();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRecent); /* PT Serif/Sans меняют высоту строк */
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fitRecent, 150); });
  document.addEventListener('janka-vesti', fitRecent);

  const parishCache = {};
  let selected = null; let factIndex = 0;
  const markers = {};

  /* размер значков зависит от масштаба; близкие храмы при отдалении сливаются в кружок с числом */
  /* выборочный индекс: кольцо пунктиром, доля неизвестна */
  const SEL_RING = 'repeating-conic-gradient(var(--gold) 0 20deg, #CFC4AC 20deg 40deg)';
  function sizeFor(z, p, sel) {
    if (z >= 12) return { size: sel ? 66 : p.coverage ? 52 : 40, label: true, badge: true };
    if (z >= 10) return { size: sel ? 40 : 32, label: false, badge: true };
    return { size: 22, label: false, badge: false };
  }
  function markerHtml(p, sel, z) {
    const { size, label, badge } = sizeFor(z, p, sel);
    const pct = Math.round((p.coverage || 0) * 100);
    const grey = !p.coverage;
    const pad = size < 30 ? 2 : 3;
    const n = p.stats ? Object.values(p.stats).reduce((a, b) => a + b, 0) : 0;
    return `<button type="button" class="mk" data-pr="${sel ? 1e9 : n}" style="transform:translate(-50%, -${size / 2 + pad}px)" aria-label="${esc(pick(p.name))}" title="${esc(pick(p.name))}">
      <span class="ring" style="width:${size}px;height:${size}px;padding:${pad}px;background:${p.selective ? SEL_RING : `conic-gradient(var(--gold) 0 ${pct}%, #CFC4AC ${pct}% 100%)`}">
        ${p.icon ? `<img src="${esc(p.icon)}" alt=""${grey ? ' style="filter:grayscale(1)"' : ''}>` : `<span class="noimg"><svg width="${Math.round(size * 0.42)}" height="${Math.round(size * 0.42)}" viewBox="0 0 24 24" aria-hidden="true"><path d="${RITE_SVG[p.rite] || RITE_SVG.east}" fill="none" stroke="currentColor" stroke-width="${riteSw(p.rite, 2.4)}" stroke-linecap="square"/></svg></span>`}
        ${badge ? `<span class="rite" style="${size < 45 ? 'width:15px;height:15px;right:-4px;bottom:-4px;' : ''}background:${grey ? 'var(--grey)' : riteColor(p.rite)}"><svg width="${size < 45 ? 8 : 11}" height="${size < 45 ? 8 : 11}" viewBox="0 0 24 24" aria-hidden="true"><path d="${RITE_SVG[p.rite] || RITE_SVG.east}" fill="none" stroke="#FFFDF8" stroke-width="${riteSw(p.rite, 3)}" stroke-linecap="square"/></svg></span>` : ''}
      ${hasQ(p) ? `<span class="mk-q" title="${esc(L3('Есть правки на разбор', 'Ёсць праўкі на разбор', 'Corrections to review'))}">!</span>` : ''}</span>
      ${label ? `<span class="lbl">${esc(pick(p.name))}</span>` : ''}</button>`;
  }
  /* деревня: простой кружок, кольцо — доля проиндексированных ревизий */
  const revShare = (v) => { const r = v.revisions || []; return r.length ? r.filter((x) => x.state === 'indexed').length / r.length : 0; };
  function villageHtml(v, sel, z) {
    const size = z >= 11 ? (sel ? 21 : 15) : z >= 9 ? (sel ? 14 : 10) : 7; /* на 30% меньше (решение автора 28.11) */
    const pct = Math.round(revShare(v) * 100);
    const n = (v.revisions || []).reduce((a, r) => a + (r.state === 'indexed' ? r.n || (r.m || 0) + (r.f || 0) : 0), 0);
    return `<button type="button" class="mk vmk${sel ? ' sel' : ''}" data-pr="${sel ? 1e9 : n}" style="transform:translate(-50%, -${size / 2}px)" aria-label="${esc(pick(v.name))}" title="${esc(pick(v.name))}">
      <span class="vdot" style="position:relative;width:${size}px;height:${size}px;background:conic-gradient(var(--teal) 0 ${pct}%, #CFC4AC ${pct}% 100%)">${hasQ(v) ? `<span class="mk-q vq">!</span>` : ''}</span>
      ${z >= 11 ? `<span class="lbl vl">${esc(pick(v.name))}</span>` : ''}</button>`;
  }
  const layer = L.layerGroup().addTo(map);
  /* шаги от места к храму его прихода (только если приход отмечен) — решение автора 28.11 */
  const trail = L.layerGroup().addTo(map);
  let trailFor = null;
  const kmBetween = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lng - a.lng) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const parishOf = (v) => { const c = v && v.parish && places.find((p) => p.id === v.parish); return c && c.lat != null && c.lng != null ? c : null; };
  const FOOT = '<svg width="7" height="11" viewBox="0 0 7 11" aria-hidden="true"><ellipse cx="3.5" cy="4" rx="3" ry="3.8" fill="currentColor"/><ellipse cx="3.5" cy="9.3" rx="2.1" ry="1.6" fill="currentColor"/></svg>';
  function drawTrail() {
    trail.clearLayers && trail.clearLayers();
    const v = mode === 'v' && selected && villages.find((x) => x.id === selected);
    const c = parishOf(v);
    if (!v || !c || v.lat == null) { trailFor = null; return; }
    const animate = trailFor !== v.id; trailFor = v.id;
    const a = map.latLngToLayerPoint([v.lat, v.lng]), b = map.latLngToLayerPoint([c.lat, c.lng]);
    const px = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI;
    const n = Math.min(160, Math.floor((px - 24) / 13));
    for (let i = 1; i <= n; i++) {
      const k = (12 + i * (px - 24) / (n + 1)) / px;
      const ll = [v.lat + (c.lat - v.lat) * k, v.lng + (c.lng - v.lng) * k];
      const icon = L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="step${animate ? '' : ' still'}" style="transform:translate(-50%,-50%) rotate(${ang.toFixed(1)}deg) translateX(${i % 2 ? 2.6 : -2.6}px);animation-delay:${Math.round(i * 2400 / (n + 1))}ms">${FOOT}</span>` });
      L.marker(ll, { icon, interactive: false, zIndexOffset: -100 }).addTo(trail);
    }
    const dest = L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="step-dest${animate ? '' : ' still'}" style="animation-delay:${animate ? 2400 : 0}ms" title="${esc(pick(c.name))}">${riteBadge(c.rite, 20)}</span>` });
    L.marker([c.lat, c.lng], { icon: dest, zIndexOffset: 900 }).addTo(trail).on('click', () => { mode = 'c'; history.replaceState(null, '', location.pathname); drawModes(); drawLegend(); select(c.id); });
  }
  /* на карту — только места с координатами; без них приход есть в поиске и на своей странице */
  const onMap = (list) => list.filter((p) => p.lat != null && p.lng != null && inYears(p) && inKind(p));
  function drawMarkers() {
    layer.clearLayers();
    const z = map.getZoom();
    const list = onMap(mode === 'v' ? villages : places);
    const gap = z >= 16 ? 4 : mode === 'v' ? (z >= 11 ? 30 : z >= 9 ? 20 : 14) : (z >= 12 ? 70 : z >= 10 ? 44 : 30);
    const pts = list.map((p) => ({ p, pt: map.latLngToLayerPoint([p.lat, p.lng]) }));
    const groups = [];
    pts.forEach((o) => {
      const g = groups.find((gr) => gr.pt.distanceTo(o.pt) < gap);
      if (g) g.items.push(o); else groups.push({ pt: o.pt, items: [o] });
    });
    /* вблизи (масштаб 16+) кучку не собирать: места в одной точке (слиплись при добавлении) разводятся по кругу, у каждого — своя подпись (05.12.2026) */
    const fan = z >= 16;
    groups.forEach((g) => {
      if (g.items.length === 1 || fan) {
        g.items.forEach((o, k) => {
        const p = o.p, n = g.items.length;
        const at = n === 1 ? [p.lat, p.lng] : map.layerPointToLatLng(g.pt.add(L.point(Math.cos(2 * Math.PI * k / n) * 18, Math.sin(2 * Math.PI * k / n) * 18)));
        const icon = L.divIcon({ className: '', html: mode === 'v' ? villageHtml(p, selected === p.id, z) : markerHtml(p, selected === p.id, z), iconSize: [0, 0] });
        L.marker(at, { icon, zIndexOffset: selected === p.id ? 1000 : 0 }).addTo(layer).on('click', () => select(p.id));
        });
      } else {
        const lat = g.items.reduce((s2, o) => s2 + o.p.lat, 0) / g.items.length;
        const lng = g.items.reduce((s2, o) => s2 + o.p.lng, 0) / g.items.length;
        const names = g.items.map((o) => pick(o.p.name)).join(', ');
        const icon = L.divIcon({ className: '', iconSize: [0, 0], html: `<button type="button" class="cl${mode === 'v' ? ' vcl' : ''}" aria-label="${esc(names)}" title="${esc(names)}">${g.items.length}${g.items.some((o) => hasQ(o.p)) ? '<span class="mk-q cq">!</span>' : ''}</button>` });
        L.marker([lat, lng], { icon, zIndexOffset: 500 }).addTo(layer).on('click', () => {
          map.fitBounds(L.latLngBounds(g.items.map((o) => [o.p.lat, o.p.lng])).pad(0.8), { maxZoom: 18 });
        });
      }
    });    drawTrail(); requestAnimationFrame(declutter);
  }
  /* подписи не налезают друг на друга и на кружки: сначала выбранное место, потом — где больше записей; лишние подписи скрываются до приближения */
  function declutter() {
    const box = document.getElementById('map');
    const mks = [...box.querySelectorAll('.mk')];
    const dots = mks.map((m) => (m.querySelector('.vdot, .ring') || m).getBoundingClientRect());
    const cls = [...box.querySelectorAll('.cl')].map((c) => c.getBoundingClientRect());
    const labs = mks.map((m) => m.querySelector('.lbl')).filter(Boolean);
    labs.forEach((l) => { l.style.visibility = ''; });
    const pr = (l) => +(l.closest('.mk').dataset.pr || 0);
    labs.sort((a, b) => pr(b) - pr(a));
    const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const kept = [];
    labs.forEach((l) => {
      const r = l.getBoundingClientRect();
      const own = l.closest('.mk');
      const clash = kept.some((k) => hit(r, k)) || dots.some((d, i) => mks[i] !== own && hit(r, d)) || cls.some((c) => hit(r, c));
      if (clash && pr(l) < 1e9) l.style.visibility = 'hidden'; else kept.push(r);
    });
  }
  map.on('zoomend', drawMarkers);

  async function select(id) {
    selected = id; factIndex = 0; drawMarkers();
    if (mode === 'v') {
      const v = villages.find((x) => x.id === id), c = parishOf(v);
      renderVillage(v);
      if (c && v.lat != null && map.getBounds && !map.getBounds().contains([c.lat, c.lng])) map.fitBounds(L.latLngBounds([[v.lat, v.lng], [c.lat, c.lng]]).pad(0.35), { maxZoom: map.getZoom() });
      return;
    }
    const p = places.find((x) => x.id === id);
    if (!parishCache[id]) { try { parishCache[id] = await loadParish(id); } catch (e) { parishCache[id] = { finds: [] }; } }
    renderCard(p, parishCache[id]);
  }

  /* находка / факт в карточке: коротко, полный текст — во всплывающем окне */
  function quoteHTML(f, n) {
    const nx = n > 1 ? `<button type="button" class="next-fact" title="${esc(t('anotherT'))}" aria-label="${esc(t('anotherT'))}">${esc(t('another'))}</button>` : '';
    const cls = f.kind === 'fact' ? 'tag-fact' : 'tag-record', dt = f.date ? `<span class="fd">&nbsp;· ${esc(f.date)}</span>` : '';
    return `<figure class="quote" tabindex="0" aria-expanded="false"><figcaption><span class="fc"><b class="${cls}" title="${esc(pick(f.tag))}">${esc(pick(f.tag))}</b>${dt}</span>${nx}</figcaption><blockquote>${esc(pick(f.text))}</blockquote><span>${esc(f.source)}</span>
        <div class="qpop" role="dialog" aria-label="${esc(pick(f.tag))}"><div class="qtop"><b class="${cls}">${esc(pick(f.tag))}</b><span>${esc(f.date || '')}</span>${nx}</div><p>${esc(pick(f.long) || pick(f.text))}</p><span class="qsrc">${esc(f.source)}</span></div></figure>`;
  }
  function wireQuote(card, rerender) {
    const q = card.querySelector('.quote');
    if (!q) return;
    /* полный текст находки — при наведении, по фокусу или касанию */
    const set = (open) => { q.classList.toggle('open', open); q.setAttribute('aria-expanded', String(open)); };
    q.addEventListener('mouseenter', () => set(true));
    q.addEventListener('mouseleave', () => set(false));
    q.addEventListener('focusin', () => set(true));
    q.addEventListener('focusout', (e) => { if (!q.contains(e.relatedTarget)) set(false); });
    q.addEventListener('click', (e) => { if (!e.target.closest('.next-fact')) set(!q.classList.contains('open')); });
    q.querySelectorAll('.next-fact').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); factIndex++; const keep = q.classList.contains('open'); rerender();
      const nq = card.querySelector('.quote'); if (keep && nq) { nq.classList.add('open'); nq.setAttribute('aria-expanded', 'true'); }
    }));
  }

  function renderCard(p, data) {
    const card = document.getElementById('card');
    const pct = Math.round((p.coverage || 0) * 100);
    /* долю индексации показывает кольцо значка — в строке без процента, но с годами */
    const status = p.docStats && !p.stats ? pick(p.docStats.label) : p.revStats && !p.stats ? t('revOnly') : p.lists && !p.stats ? t('listsOnly') : p.selective ? t(p.vypiski ? 'vypiski' : 'selective') : p.coverage ? t('indexed') : t('notPreserved');
    const finds = (data.finds || []);
    const f = finds.length ? finds[factIndex % finds.length] : null;
    const stats = `<dl class="stats">${(p.stats && p.stats.o ? ['b', 'm', 'd', 'o'].filter((k) => p.stats[k]) : ['b', 'm', 'd']).map((k) => `<div><dt>${esc(t(riteKey(p, k)))}</dt><dd${p.stats ? '' : ' class="nil"'}>${p.stats && p.stats[k] != null ? p.stats[k].toLocaleString('ru-RU') : '—'}</dd></div>`).join('')}</dl>`;
    card.classList.toggle('has-icon', !!p.icon);
    card.innerHTML = `${p.icon ? `<span class="cicon" style="background:${p.selective ? SEL_RING : `conic-gradient(var(--gold) 0 ${pct}%, #CFC4AC 0)`}"><img src="${esc(p.icon)}" alt=""${!p.coverage ? ' style="filter:grayscale(1)"' : ''}></span>` : ''}
      <div><h2 class="ttl"><svg class="ti" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" style="color:${!p.coverage ? 'var(--grey)' : riteColor(p.rite)}"><path d="${RITE_SVG[p.rite] || RITE_SVG.east}" fill="none" stroke="currentColor" stroke-width="${riteSw(p.rite, 2.6)}" stroke-linecap="square"/></svg>${esc(pick(p.name))}</h2><span class="church">${esc(churchLine(pick(p.church)))}</span></div>
      <div class="st-box"><span class="status">${status && !p.icon ? `<span class="dot" style="background:${p.selective ? SEL_RING : `conic-gradient(var(--gold) 0 ${pct}%, #CFC4AC 0)`}"></span>` : ''}<span class="st">${[status && esc(status), p.years && `<span class="yrs-c">${esc(p.years)}</span>`].filter(Boolean).join(' · ')}</span></span>${p.page ? qLink(p, `prihod.html?p=${encodeURIComponent(p.id)}`) : ''}</div>
      ${stats}
      ${f ? quoteHTML(f, finds.length) : ''}
      ${!f && p.revStats ? `<figure class="quote"><figcaption><span class="fc"><b class="tag-fact">${esc(t('revOnly'))}</b><span class="fd">&nbsp;· ${esc(p.revStats.years)}</span></span></figcaption><blockquote>${esc(LANG === 'en' ? `${p.revStats.people.toLocaleString('en')} residents of ${p.revStats.places} places of the parish in the revision lists. The registers are not indexed yet.` : LANG === 'be' ? `${p.revStats.people.toLocaleString('ru-RU')} жыхароў ${p.revStats.places} месцаў парафіі ў рэвізскіх казках. Метрычныя кнігі пакуль не праіндэксаваныя.` : `${p.revStats.people.toLocaleString('ru-RU')} жителей ${p.revStats.places} мест прихода в ревизских сказках. Метрические книги пока не проиндексированы.`)}</blockquote></figure>` : ''}
      ${!f && p.listStats ? `<figure class="quote"><figcaption><span class="fc"><b class="tag-fact">${esc(t('listsOnly'))}</b><span class="fd">&nbsp;· ${esc(p.listStats.year)}</span></span></figcaption><blockquote>${esc(LANG === 'en' ? `${p.listStats.people.toLocaleString('en')} parishioners in ${p.listStats.hh} households, ${p.listStats.places} places — by name, age and household.` : LANG === 'be' ? `${p.listStats.people.toLocaleString('ru-RU')} парафіян у ${p.listStats.hh} дварах, ${p.listStats.places} населеных пунктаў — з імёнамі, узростам і дварамі.` : `${p.listStats.people.toLocaleString('ru-RU')} прихожан в ${p.listStats.hh} дворах, ${p.listStats.places} населённых пунктов — с именами, возрастом и дворами.`)}</blockquote></figure>` : ''}
      ${p.page ? `<a class="btn-line" href="prihod.html?p=${encodeURIComponent(p.id)}">${esc(t('openParish'))}</a>` : ''}`;
    /* длинное название не переносится: уменьшаем шрифт, чтобы поместилось рядом со значком */
    const h = card.querySelector('h2.ttl');
    if (h) {
      const cs = getComputedStyle(h), avail = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const rg = document.createRange(); rg.selectNodeContents(h);
      let fs = parseFloat(cs.fontSize);
      while (rg.getBoundingClientRect().width > avail && fs > 18) { fs -= 1; h.style.fontSize = fs + 'px'; }
    }
    /* значок: по центру блока «название + церковь + годы», не выше верха букв названия */
    const ic = card.querySelector('.cicon');
    if (ic && h) {
      const cr = card.getBoundingClientRect(), hr = h.getBoundingClientRect(), st = card.querySelector('.status').getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(h).fontSize), lh = hr.height;
      const capTop = hr.top + (lh - fs) / 2 + fs * 0.12;
      ic.style.top = Math.max(capTop - cr.top, (capTop + st.bottom) / 2 - ic.offsetHeight / 2 - cr.top) + 'px';
    }
    wireQuote(card, () => renderCard(p, data));
  }

  /* отметки документов: дела о переходе в одну сторону — одной отметкой «перех. 1865–1868»; в православие и в католичество — разные документы */
  function chips(revs) {
    const rest = revs.filter((r) => r.kind !== 'conv'), out = rest.slice();
    ['prav', 'kat'].forEach((dir) => {
      const cv = revs.filter((r) => r.kind === 'conv' && (r.dir || 'prav') === dir);
      if (cv.length < 2) { out.push(...cv); return; }
      const ys = cv.map((r) => +String(r.year).slice(0, 4)).sort((a, b) => a - b);
      const lab = (w) => `${w} ${ys[0]}–${ys[ys.length - 1]}`;
      out.push({ state: 'indexed', label: { ru: lab('перех.'), be: lab('перах.'), en: lab('conv.') } });
    });
    return out;
  }
  /* документы места — только годами в одну строку; вид документа — в подсказке; больше 6 лет — первые три, «…», последние два; число дел — в подписи */
  const dels = (n) => { const k = n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 1 : 2;
    return LANG === 'en' ? `${n} file${n === 1 ? '' : 's'}` : LANG === 'be' ? `${n} ${['справа', 'справы', 'спраў'][k]}` : `${n} ${['дело', 'дела', 'дел'][k]}`; };
  function yearsLine(revs) {
    const KIND = { rev: ['ревизия', 'рэвізія', 'revision'], inv: ['инвентарь', 'інвентар', 'inventory'], list: ['список', 'спіс', 'list'], conv: ['переход', 'пераход', 'conversion'] };
    const by = new Map();
    revs.forEach((r) => { const y = String(r.year).slice(0, 4); if (!by.has(y)) by.set(y, []); by.get(y).push(r); });
    const ys = [...by.keys()].sort();
    const one = (y) => { const rr = by.get(y), st = rr.some((r) => r.state === 'indexed') ? 'idx' : rr.every((r) => r.state === 'lost') ? 'lost' : 'ex';
      const tip = rr.map((r) => `${pick(Object.fromEntries(['ru', 'be', 'en'].map((l, i) => [l, (KIND[r.kind] || KIND.rev)[i]])))} ${r.year}`).join(', ') + ' · ' + t(st === 'idx' ? 'vIdx' : st === 'lost' ? 'vLost' : 'vEx');
      return `<span class="y ${st}" title="${esc(tip)}">${y}</span>`; };
    const many = ys.length > 6, shown = many ? [...ys.slice(0, 3).map(one), '<span class="y gap">…</span>', ...ys.slice(-2).map(one)] : ys.map(one);
    return `<span class="revs-t">${esc(t('revTitle'))}${revs.length > 1 ? ` · <span title="${esc(ys.join(', '))}">${esc(dels(revs.length))}</span>` : ''}</span><div class="ylist">${shown.join('')}</div>`;
  }
  /* дедич деревни, державца волости и староста уезда — строкой под «деревня» (решение автора 01.12.2026; раньше в карточке не показывали).
     Данные — owners() (кэш вкладки), волость и уезд — с живым составом волостей (loadUezd). Подсказки и карточки — на странице места. */
  function holdersLine(card, tg) {
    if (!window.JANKA_EDITS) return;
    Promise.all([loadOwners(), loadUezd()]).then(([o, U]) => {
      const el = card.querySelector('.holders'); if (!o || !el || !el.isConnected) return;
      const wt = (U.mw || {})[tg] ? 'w:' + U.mw[tg] : '', ut = U.m[tg] ? 'u:' + U.m[tg] : '';
      const who = [['d', o.owners[tg]], ['w', wt && o.owners[wt]], ['u', ut && o.owners[ut]]].filter(([, uid]) => uid && o.people[uid]);
      if (!who.length) return;
      const lab = (k, P) => (k === 'd' ? dedName(P.sex) : k === 'w' ? L3('Державца', 'Дзяржаўца', 'Dzierżawca') : L3('Староста', 'Стараста', 'Starosta'));
      const by = []; who.forEach(([k, uid]) => { const x = by.find((y) => y.uid === uid); if (x) x.k.push(k); else by.push({ uid, k: [k] }); });   /* один человек — одна подпись: «Дедич и державца» */
      const and = L3(' и ', ' і ', ' and ');
      el.innerHTML = by.map(({ uid, k }) => { const P = o.people[uid], ls = k.map((x) => lab(x, P));
        return `<span>${esc(ls.map((x, i) => (i ? x.toLowerCase() : x)).join(and))}: <b>${esc(P.name)}</b></span>`; }).join('<span class="sep"> · </span>');
      el.title = el.textContent; el.hidden = false;
    }).catch(() => {});
  }
  function renderVillage(v) {
    const card = document.getElementById('card');
    card.classList.remove('has-icon');
    const revs = v.revisions || [];
    const done = revs.filter((r) => r.state === 'indexed');
    const last = done.filter((r) => r.kind !== 'conv').pop() || done[done.length - 1];
    const parish = places.find((p) => p.id === v.parish);
    const pc = parishOf(v);
    /* владелец — тоже факт (вторым), если фактов несколько; иначе — строкой, как раньше */
    const own = v.owner && { kind: 'fact', tag: { ru: 'Владелец', be: 'Уладальнік', en: 'Owner' }, date: String(v.owner.year), text: v.owner, source: '' };
    const vfs = (fakty[v.id] || []).slice(); if (vfs.length && own) vfs.splice(1, 0, own);
    const vf = vfs.length ? vfs[factIndex % vfs.length] : null;
    let walk = '';
    if (pc && v.lat != null) {
      const km = kmBetween(v, pc), min = Math.max(5, Math.round(km / 4.5 * 60 / 5) * 5), h = Math.floor(min / 60), m = min % 60;
      const tm = LANG === 'en' ? (h ? `${h} h ${m ? m + ' min' : ''}` : `${m} min`) : LANG === 'be' ? (h ? `${h} гадз ${m ? m + ' хв' : ''}` : `${m} хв`) : (h ? `${h} ч ${m ? m + ' мин' : ''}` : `${m} мин`);
      const d = km < 10 ? km.toFixed(1).replace('.', LANG === 'en' ? '.' : ',') : Math.round(km);
      const tt = LANG === 'en' ? 'in a straight line, at 4.5 km/h' : LANG === 'be' ? 'па прамой, 4,5 км/гадз' : 'по прямой, 4,5 км/ч';
      walk = `<span class="walk" title="${esc(tt)}">${esc(LANG === 'en' ? `${d} km to the church · ≈ ${tm.trim()} on foot` : LANG === 'be' ? `да храма ${d} км · ≈ ${tm.trim()} пешшу` : `до храма ${d} км · ≈ ${tm.trim()} пешком`)}</span>`;
    }
    const lstStat = last && last.m == null && last.f == null;
    const stats = last ? `<dl class="stats vst">${(lstStat ? [['hh', last.households], ['recsW', last.n]] : [['hh', last.households], ['men', last.m], ['women', last.f]]).map(([k, n]) => `<div><dt>${esc(t(k))}</dt><dd>${n == null ? '—' : Number(n).toLocaleString('ru-RU')}</dd></div>`).join('')}</dl>
      <span class="byrev">${esc((last.kind === 'inv' ? t('byInv') : last.kind === 'list' ? t('byList') : t('byRev')).replace('%', last.year))}</span>` : '';
    card.innerHTML = `
      <div><h2 class="ttl">${MODE_ICON.v.replace('class="mi" width="15" height="15"', 'class="ti house" width="19" height="19" style="color:var(--teal)"')}${esc(pick(v.name))}</h2><span class="church">${esc(pick(v.kind))}${parish ? ` · ${esc(t('parishWord'))}: <a href="#" data-goto="${esc(parish.id)}">${esc(pick(parish.name))}</a>` : ''}</span><span class="holders" hidden></span>${walk}${v.page ? qLink(v, v.oid ? `derevnja.html?o=${encodeURIComponent(v.oid)}` : `derevnja.html?v=${encodeURIComponent(v.id)}`) : ''}</div>
      <div class="revs">${yearsLine(revs)}</div>
      ${stats}
      ${v.owner && !vf ? `<span class="owner">${esc(t('owner').replace('%', v.owner.year))}: ${esc(pick(v.owner))}</span>` : ''}
      ${vf ? quoteHTML(vf, vfs.length).replace('class="quote"', 'class="quote vq"') : ''}
      ${v.demo ? `<span class="demo">${esc(t('demo'))}</span>` : ''}
      ${v.page ? `<a class="btn-line" href="${v.oid ? `derevnja.html?o=${encodeURIComponent(v.oid)}` : `derevnja.html?v=${encodeURIComponent(v.id)}`}">${esc(t('openVillage'))}</a>` : `<span class="btn-line off">${esc(t('pageSoon'))}</span>`}`;
    holdersLine(card, v.oid ? 'o:' + v.oid : 'v:' + v.id);
    /* много отметок документов — факт не помещается: убираем его, кнопка «Место и документы» важнее */
    const vq = card.querySelector('.quote.vq'), btn = card.querySelector('.btn-line'), over = () => !!btn && btn.getBoundingClientRect().bottom > card.getBoundingClientRect().bottom - 2;
    if (vq && over()) { vq.classList.add('q2'); if (over()) { vq.classList.add('q1'); if (over()) vq.remove(); } }   /* 3 → 2 → 1 строка, иначе без факта */
    wireQuote(card, () => renderVillage(v));
    const g = card.querySelector('[data-goto]');
    if (g) g.addEventListener('click', (e) => { e.preventDefault(); mode = 'c'; history.replaceState(null, '', location.pathname); drawModes(); drawLegend(); select(g.dataset.goto); });
  }

  function fitAll() {
    let list = onMap(mode === 'v' ? villages : places);
    if (list.length > 2 && kind !== 'mine' && kind !== 'rev') { /* далёкие места (литовские деревни, Любоничи под Бобруйском) не растягивают общий вид */
      const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], mla = med(list.map((p) => p.lat)), mln = med(list.map((p) => p.lng));
      const near = list.filter((p) => Math.abs(p.lat - mla) < 1 && Math.abs(p.lng - mln) < 1.5); if (near.length) list = near;
    }
    if (list.length) map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])).pad(mode === 'v' ? 0.3 : 1.2), { maxZoom: 13 });
    drawMarkers();
  }
  /* при открытии карточка пустая: фигурка (аватар пользователя или случайная) и приглашение выбрать место */
  const AVA_RND = `img/ava/full/${['k', 's', 'st'][Math.floor(Math.random() * 3)]}-${Math.random() < 0.5 ? 'm' : 'f'}${1 + Math.floor(Math.random() * 6)}.webp`;
  function welcome() {
    const u = window.JankaUser, img = (u && u.full) || AVA_RND;   /* ростовая фигурка того же человечка, что аватар */
    const L3 = (ru, be, en) => (LANG === 'en' ? en : LANG === 'be' ? be : ru);
    document.getElementById('card').classList.remove('has-icon');
    document.getElementById('card').innerHTML = `<div class="welcome"><img src="${esc(img)}" alt=""><h2>${esc(L3('Куда отправимся сейчас?', 'Куды адправімся цяпер?', 'Where shall we go now?'))}</h2>
      <p>${esc(mode === 'v' ? L3('Выберите место на карте — откроются его ревизии, инвентари и упоминания.', 'Выберыце месца на мапе — адкрыюцца яго рэвізіі, інвентары і згадкі.', 'Pick a place on the map to see its revision lists, inventories and mentions.')
        : L3('Выберите храм на карте — откроются его записи и находки.', 'Выберыце храм на мапе — адкрыюцца яго запісы і знаходкі.', 'Pick a church on the map to see its records and findings.'))}</p></div>`;
  }
  document.addEventListener('janka-user', () => { if (!selected) welcome(); });
  function start() {
    if (mode === 'v') {
      if (villages.length) { welcome(); return; }
      document.getElementById('card').innerHTML = `<div><h2 class="ttl">${MODE_ICON.v.replace('class="mi" width="15" height="15"', 'class="ti house" width="19" height="19" style="color:var(--teal)"')}${esc(t('modeV'))}</h2><span class="church">${esc(t('modeVsub'))}</span></div><p class="empty-v">${esc(t('vSoon'))}</p>`;
      return;
    }
    if (!places.length) return;
    welcome();
  }
  /* ползунок лет */
  const yrsEl = document.getElementById('yrs');
  yrsEl.innerHTML = `<div class="myrs-top"><span>${esc(t('period'))}</span><b id="yrs-v"></b><button type="button" id="yrs-x" hidden title="${esc(t('periodAll'))}" aria-label="${esc(t('periodAll'))}">×</button></div>
    <div class="myrs-rng"><div class="myrs-bar" id="yrs-bar"></div><input type="range" id="yrs-a" min="${Y0}" max="${Y1}" value="${Y0}" aria-label="${esc(t('periodFrom'))}"><input type="range" id="yrs-b" min="${Y0}" max="${Y1}" value="${Y1}" aria-label="${esc(t('periodTo'))}"></div>`;
  const ia = document.getElementById('yrs-a'), ib = document.getElementById('yrs-b');
  const showY = () => {
    document.getElementById('yrs-v').textContent = ya === yb ? String(ya) : `${ya}–${yb}`;
    const w = Y1 - Y0 || 1;
    const bar = document.getElementById('yrs-bar'); bar.style.left = `${(ya - Y0) / w * 100}%`; bar.style.right = `${(Y1 - yb) / w * 100}%`;
    document.getElementById('yrs-x').hidden = ya === Y0 && yb === Y1;
  };
  let yt;
  const onY = (e) => {
    let a = +ia.value, b = +ib.value;
    if (a > b) { if (e && e.target === ia) a = b; else b = a; ia.value = a; ib.value = b; }
    ya = a; yb = b; showY();
    clearTimeout(yt); yt = setTimeout(() => { drawModes(); drawMarkers(); }, 60);
  };
  ia.addEventListener('input', onY); ib.addEventListener('input', onY);
  document.getElementById('yrs-x').addEventListener('click', () => { ia.value = Y0; ib.value = Y1; onY(); });
  if (L.DomEvent) { L.DomEvent.disableClickPropagation(document.getElementById('mapctl')); L.DomEvent.disableScrollPropagation(document.getElementById('mapctl')); }
  showY();
  drawModes(); drawLegend(); fitAll(); start();
  /* названия и точки мест, поправленные дедичами и старостами (лист «Места» таблицы правок) */
  loadOwners().then((o) => {
    if (!o) return;
    let nv = applyPlaces(villages, o.places), np = applyPlaces(places, o.places, 'p:');   /* и храмы: название и точка */
    /* места OSM с владельцем, воспоминанием или правкой — на карте сами (решение автора 30.11.2026); район не показываем */
    const want = (o.osm || []).filter((k) => !(o.places[k] || {}).merge);
    if (want.length) loadJSON('data/mesta-vybor.json').then((X) => {
      const by = {}; X.p.forEach((e) => { if (typeof e[0] === 'number') by['o:' + e[0]] = e; });
      const K = { c: ['город', 'горад', 'town'], h: ['хутор', 'хутар', 'farmstead'], l: ['урочище', 'урочышча', 'locality'] };
      let n = 0;
      want.forEach((k) => {
        const e = by[k], ed = o.places[k] || {}; if (!e && ed.lat == null) return;
        if (villages.some((v) => v.oid === k.slice(2) || v.osmId === k.slice(2))) return;
        const be = ed.be || (e && (e[2] || e[1])) || '', ru = ed.ru || (e && e[1]) || be, kk = K[e && e[7]] || ['деревня', 'вёска', 'village'];
        villages.push({ id: 'o' + k.slice(2), oid: k.slice(2), name: { ru, be, en: ed.en || latBe(be) }, kind: { ru: kk[0], be: kk[1], en: kk[2] },
          lat: ed.lat != null ? ed.lat : e[3], lng: ed.lng != null ? ed.lng : e[4], revisions: [], page: true, manual: true, osm: true, alt: [ru, be].join(' ') });
        n++;
      });
      if (n) { drawModes(); if (mode === 'v') drawMarkers(); }
    }).catch(() => {});
    for (let i = villages.length - 1; i >= 0; i--) if ((o.places['v:' + villages[i].id] || {}).merge) { villages.splice(i, 1); nv++; }   /* объединённые — одной точкой */
    if (!(mode === 'v' ? nv : np)) return;
    drawMarkers();
    if (selected) { const v = villages.find((y) => y.id === selected); if (v) renderVillage(v); }
  }).catch(() => {});

  /* ---------- поиск на главной (решение автора 01.12.2026): одно поле — и по карте, и по записям ----------
     При наборе — подсказки: храмы и места сайта (с опечатками и латиницей); выбор — карта едет к месту и открывает карточку.
     Последняя строка — «Искать … в записях» (poisk.html: фамилии, имена, деревни в записях). Enter: первое место, если название
     совпало с началом; иначе — поиск по записям. */
  (() => {
    const inp = document.getElementById('q'), form = inp && inp.closest('form'); if (!form) return;
    const drop = document.createElement('div'); drop.className = 'qs-drop'; drop.hidden = true; drop.setAttribute('role', 'listbox'); form.appendChild(drop);
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-autocomplete', 'list');
    const S = { inRec: L3('Искать «%» в записях', 'Шукаць «%» у запісах', 'Search records for “%”'), inRecSub: L3('фамилии, имена, деревни в метриках, ревизиях и списках', 'прозвішчы, імёны, вёскі ў метрыках, рэвізіях і спісах', 'surnames, names and villages in registers, revisions and lists'),
      church: L3('храм', 'храм', 'church'), noPt: L3('без точки — страница места', 'без пункта — старонка месца', 'no location — place page') };
    const ICON = { c: MODE_ICON.c, v: MODE_ICON.v };
    const icon = (x) => (x.k === 'c' ? `<svg class="mi" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="${RITE_SVG[RITE_SVG[x.o.rite] ? x.o.rite : 'east']}" fill="none" stroke="currentColor" stroke-width="${riteSw(x.o.rite, 2.4)}" stroke-linecap="square"/></svg>` : ICON.v);
    let items = [], act = -1, list = [], qw1 = [];
    const idx = () => {
      if (list.length) return list;
      places.forEach((p) => list.push({ k: 'c', id: p.id, o: p, n: [pick(p.name), p.name.ru, p.name.be, p.name.en, p.alt || ''].join(' ') }));
      villages.forEach((v) => list.push({ k: 'v', id: v.id, o: v, n: [pick(v.name), v.name.ru, v.name.be, v.name.en, v.alt || '', v.nameNow ? pick(v.nameNow) : ''].join(' ') }));
      list.forEach((x) => { x.w = words(x.n); x.f = norm(pick(x.o.name)); x.fa = ['ru', 'be', 'en'].map((k) => norm(x.o.name[k] || '')).filter(Boolean); });
      return list;
    };
    const score = (x, q, qn, m) => {
      if (x.f === qn || x.fa.includes(qn)) return 0;
      if (x.f.startsWith(qn) || x.fa.some((f) => f.startsWith(qn))) return 1;
      if (x.w.some((w) => w.startsWith(qn))) return 2;
      /* похожие — не больше одной ошибки в каждом слове запроса (решение автора 01.12.2026: «Мошница» ≠ Лешница, Лошица) */
      return qw1.length && qw1.every((q) => x.w.some((w) => w.startsWith(q) || (q.length > 3 && lev(w, q) <= 1))) ? 3 : 9;
    };
    const sub = (x) => {
      if (x.k === 'c') return [churchLine(pick(x.o.church || {})) || S.church].filter(Boolean).join('');
      const c = x.o.parish && places.find((p) => p.id === x.o.parish);
      return [pick(x.o.kind || {}), c ? pick(c.name) : x.o.region ? pick(x.o.region).split(',')[0] : '', x.o.lat == null ? S.noPt : ''].filter(Boolean).join(' · ');
    };
    const show = () => {
      const q = inp.value.trim();
      if (q.length < 2) { close(); return; }
      const qn = norm(q).replace(/[^a-z0-9 ]+/g, ' ').trim(), m = null; qw1 = words(q);
      const found = idx().map((x) => [score(x, q, qn, m), x]).filter((a) => a[0] < 9)
        .sort((a, b) => a[0] - b[0] || (a[1].k === mode ? -1 : 1) - (b[1].k === mode ? -1 : 1) || a[1].f.localeCompare(b[1].f)).slice(0, 7);
      items = found.map((a) => ({ s: a[0], x: a[1] })).concat([{ rec: true }]);
      act = items[0] && !items[0].rec && items[0].s === 0 ? 0 : items.length - 1;   /* Enter: место — только при точном совпадении названия («Воробей» ≠ Воробейки) */
      drop.innerHTML = items.map((it, i) => it.rec
        ? `<a class="qs-it qs-rec" role="option" data-i="${i}" href="poisk.html?q=${encodeURIComponent(q)}"><span class="qs-ic">⌕</span><span><b>${esc(S.inRec.replace('%', q))}</b><small>${esc(S.inRecSub)}</small></span></a>`
        : `<a class="qs-it" role="option" data-i="${i}" href="${it.x.k === 'c' ? 'prihod.html?p=' : 'derevnja.html?v='}${encodeURIComponent(it.x.id)}"><span class="qs-ic">${icon(it.x)}</span><span><b>${esc(pick(it.x.o.name))}</b><small>${esc(sub(it.x))}</small></span></a>`).join('');
      mark(); drop.hidden = false; inp.setAttribute('aria-expanded', 'true');
    };
    const mark = () => drop.querySelectorAll('.qs-it').forEach((a, i) => a.classList.toggle('on', i === act));
    const close = () => { drop.hidden = true; inp.setAttribute('aria-expanded', 'false'); act = -1; };
    const go = (it) => {
      if (!it) return;
      if (it.rec) { location.href = `poisk.html?q=${encodeURIComponent(inp.value.trim())}`; return; }
      const x = it.x; close(); inp.blur();
      if (x.o.lat == null || x.o.lng == null) { location.href = x.k === 'c' ? `prihod.html?p=${encodeURIComponent(x.id)}` : `derevnja.html?v=${encodeURIComponent(x.id)}`; return; }
      if (mode !== x.k) { mode = x.k; history.replaceState(null, '', mode === 'v' ? '#villages' : location.pathname + location.search); }
      kind = ''; if (!inYears(x.o)) { ia.value = Y0; ib.value = Y1; ya = Y0; yb = Y1; showY(); }
      drawModes(); drawLegend();
      map.setView([x.o.lat, x.o.lng], Math.max(map.getZoom(), 13));
      select(x.id);
      const box = document.querySelector('.mapbox'); if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    let tm;
    inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(show, 80); });
    inp.addEventListener('focus', () => { if (inp.value.trim().length >= 2) show(); });
    inp.addEventListener('keydown', (e) => {
      if (drop.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); act = (act + 1) % items.length; mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); act = (act - 1 + items.length) % items.length; mark(); }
      else if (e.key === 'Escape') close();
    });
    form.addEventListener('submit', (e) => { const q = inp.value.trim(); if (!q) { e.preventDefault(); return; } if (drop.hidden) show(); e.preventDefault(); go(items[act] || items[items.length - 1]); });
    drop.addEventListener('mousedown', (e) => e.preventDefault());   /* не терять фокус поля до щелчка */
    drop.addEventListener('click', (e) => { const a = e.target.closest('.qs-it'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(items[+a.dataset.i]); });
    drop.addEventListener('mousemove', (e) => { const a = e.target.closest('.qs-it'); if (a && +a.dataset.i !== act) { act = +a.dataset.i; mark(); } });
    document.addEventListener('click', (e) => { if (!form.contains(e.target)) close(); });
  })();
})();
