/* Янка | Janka — общие функции: языки, шапка, поиск с опечатками, CSV */
const I18N = {
  ru: {
    slogan: 'История, открытая каждому', map: 'Карта', search: 'Поиск по записям', mail: 'Почта', rules: 'Статут', parishes: 'Приходы', about: 'Об исследовании',
    period: 'Годы', legendOnly: 'Показать только эти', legendAll: 'Показать все', periodAll: 'Все годы', periodFrom: 'С года', periodTo: 'По год', introN: 'На данный момент всего % #.', recForms: ['запись', 'записи', 'записей'], intro: 'Метрические книги, инвентари, ревизские сказки и другие документы Беларуси XVIII–XX веков.',
    searchPh: 'Фамилия, деревня или приход — можно с ошибкой',
    homePh: 'Деревня, храм или фамилия — можно с ошибкой',
    modeC: 'Храмы', modeCsub: 'метрические книги', modeV: 'Места', modeVsub: 'ревизии, инвентари и переписи',
    vShare: 'доля проиндексированных ревизий', vIdx: 'проиндексирована', vEx: 'сохранилась, ещё не проиндексирована', vLost: 'не сохранилась',
    revTitle: 'Ревизии, инвентари и переписи', revOf: 'проиндексировано % из #', hh: 'дворов', men: 'мужчин', women: 'женщин', byRev: 'по ревизии %', byInv: 'по инвентарю %', byList: 'по списку %', recsW: 'записей',
    owner: 'Владелец в %', parishWord: 'приход', openVillage: 'Место и документы →', pageSoon: 'Страница места готовится', vSoon: 'Здесь появятся деревни с ревизскими сказками и переписями: какие ревизии сохранились, сколько дворов и людей, кому принадлежала деревня. Первые таблицы готовятся.', demo: 'пример: данные условные',
    eastern: 'униатские и православные', latin: 'католические', jewish: 'еврейские общины', bJ: 'рождения', share: 'доля проиндексированных записей', lost: 'записи не сохранились',
    indexed: 'Проиндексировано', partly: 'Проиндексировано ≈', notPreserved: 'Записи не сохранились', selective: 'Выборочный индекс', vypiski: 'Частичные выписки', listsOnly: 'Список прихожан', listsTitle: 'Списки прихожан', listW: 'прихожане', people: 'прихожан', placesN: 'населённых пунктов', allPlaces: 'Все места', byPlace: 'По населённым пунктам', noMetrics: 'Метрические книги этого прихода пока не проиндексированы — ниже список прихожан.', noMetricsRev: 'Метрические книги этого прихода пока не проиндексированы. Ниже — деревни прихода по ревизским сказкам: у каждой своя страница с жителями.', revOnly: 'Ревизии прихода', placeCol: 'Место', hhCol: 'Двор', avgAge: 'средний возраст', kids: 'детей до 15 лет', boys15: 'мальчиков до 15 лет', girls15: 'девочек до 15 лет', estates: 'Сословия',
    b: 'крещения', m: 'браки', d: 'погребения', o: 'брачные обыски', j: 'присоединившиеся', fromBooks: 'Из книг', another: 'ещё ↻', anotherT: 'другая запись', openParish: 'Приход и записи →',
    eras: ['План межевания', 'Карта Шуберта', 'Российские карты', 'Польские WIG', 'РККА 1:50 000', 'Сейчас'],
    erasSub: ['ПГМ', '1860-е', 'начало XX в.', '1920–30-е', '1924–1939', 'OpenStreetMap'],
    soon: 'Слой «%» готовится — скоро появится.', whyTitle: 'О чём этот проект', recentTitle: 'Недавно добавлено', allParishes: 'Все приходы',
    why1: 'О своих предках многие из нас знают совсем немного. Их имена записаны в метрических книгах, ревизских сказках и инвентарях, но эти документы лежат в архивах, написаны старым почерком на разных языках, и добраться до них бывает непросто.',
    why2: '«Янка» собирает их в одном месте, в увлекательном, немного игровом виде: рукописи становятся таблицами, деревни и храмы — точками на карте. Так история становится доступнее, а мы — ближе к своим предкам и своей культуре. Проект назван в честь Янки Малиновского — первого предка из XIX века, найденного автором в потёртой записи метрической книги.',
    footer1: 'Записи открыты для всех; таблицы Excel и для ИИ — за гроши', footer2: 'Ссылаясь на индекс, указывайте архивный шифр дела', privacy: 'Конфиденциальность', deletedAcc: 'Удалённый аккаунт',
    back: '← Карта', finds: 'Интересные находки', moreFinds: 'другие находки ↻', byYear: 'Записи по годам', hover: 'Наведите на столбец',
    year: 'год', dlTitle: 'Скачать весь индекс прихода', dlText: 'Файл «для ИИ» — один текстовый файл с описанием колонок: загрузите его в Claude или ChatGPT и задавайте вопросы по записям.',
    sourcesTitle: 'Источники', code: 'Архив, шифр', years: 'Годы', what: 'Что проиндексировано', scans: 'Сканы',
    showMore: 'Показать ещё', shown: 'Показано % из #', perPage: 'Показывать по', checked: 'сверено со сканом', checkedN: 'сверено вручную: %', yearsF: 'Годы', reset: 'Сбросить', all: 'все', prev: '← Назад', next: 'Вперёд →', pageOf: 'стр. % из #', notFound: 'Ничего не нашлось.', noIndex: 'Индекс этого прихода готовится к публикации.',
    searchTitle: 'Поиск по записям', searchHint: 'Ищет во всех опубликованных приходах. Понимает разные написания: «Пиотрович», «piotrovich» и «Piotrowicz» найдут одно и то же.',
    parish: 'Приход', type: 'Тип', date: 'Дата', person: 'Запись', loading: 'Загрузка…'
  },
  be: {
    slogan: 'Гісторыя, адкрытая кожнаму', map: 'Мапа', search: 'Пошук па запісах', mail: 'Пошта', rules: 'Статут', parishes: 'Парафіі', about: 'Пра даследаванне',
    period: 'Гады', legendOnly: 'Паказаць толькі гэтыя', legendAll: 'Паказаць усе', periodAll: 'Усе гады', periodFrom: 'З года', periodTo: 'Па год', introN: 'На дадзены момант усяго % #.', recForms: ['запіс', 'запісы', 'запісаў'], intro: 'Метрычныя кнігі, інвентары, рэвізскія казкі і іншыя дакументы Беларусі XVIII–XX стагоддзяў.',
    searchPh: 'Прозвішча, вёска або парафія — можна з памылкай',
    homePh: 'Вёска, храм або прозвішча — можна з памылкай',
    modeC: 'Храмы', modeCsub: 'метрычныя кнігі', modeV: 'Месцы', modeVsub: 'рэвізіі, інвентары і перапісы',
    vShare: 'доля праіндэксаваных рэвізій', vIdx: 'праіндэксавана', vEx: 'захавалася, яшчэ не праіндэксавана', vLost: 'не захавалася',
    revTitle: 'Рэвізіі, інвентары і перапісы', revOf: 'праіндэксавана % з #', hh: 'двароў', men: 'мужчын', women: 'жанчын', byRev: 'па рэвізіі %', byInv: 'па інвентары %', byList: 'паводле спіса %', recsW: 'запісаў',
    owner: 'Уладальнік у %', parishWord: 'парафія', openVillage: 'Месца і дакументы →', pageSoon: 'Старонка месца рыхтуецца', vSoon: 'Тут з’явяцца вёскі з рэвізскімі казкамі і перапісамі: якія рэвізіі захаваліся, колькі двароў і людзей, каму належала вёска. Першыя табліцы рыхтуюцца.', demo: 'прыклад: даныя ўмоўныя',
    eastern: 'уніяцкія і праваслаўныя', latin: 'каталіцкія', jewish: 'яўрэйскія абшчыны', bJ: 'нараджэнні', share: 'доля праіндэксаваных запісаў', lost: 'запісы не захаваліся',
    indexed: 'Праіндэксавана', partly: 'Праіндэксавана ≈', notPreserved: 'Запісы не захаваліся', selective: 'Выбарачны індэкс', vypiski: 'Частковыя выпіскі', listsOnly: 'Спіс парафіян', listsTitle: 'Спісы парафіян', listW: 'парафіяне', people: 'парафіян', placesN: 'населеных пунктаў', allPlaces: 'Усе месцы', byPlace: 'Па населеных пунктах', noMetrics: 'Метрычныя кнігі гэтай парафіі яшчэ не праіндэксаваныя — ніжэй спіс парафіян.', noMetricsRev: 'Метрычныя кнігі гэтай парафіі яшчэ не праіндэксаваныя. Ніжэй — вёскі парафіі паводле рэвізскіх казак: у кожнай свая старонка з жыхарамі.', revOnly: 'Рэвізіі парафіі', placeCol: 'Месца', hhCol: 'Двор', avgAge: 'сярэдні ўзрост', kids: 'дзяцей да 15 гадоў', boys15: 'хлопчыкаў да 15 гадоў', girls15: 'дзяўчынак да 15 гадоў', estates: 'Саслоўі',
    b: 'хросты', m: 'шлюбы', d: 'пахаванні', o: 'шлюбныя вобыскі', j: 'далучаныя', fromBooks: 'З кніг', another: 'яшчэ ↻', anotherT: 'іншы запіс', openParish: 'Парафія і запісы →',
    eras: ['План межавання', 'Мапа Шуберта', 'Расійскія мапы', 'Польскія WIG', 'РСЧА 1:50 000', 'Цяпер'],
    erasSub: ['ПГМ', '1860-я', 'пачатак XX ст.', '1920–30-я', '1924–1939', 'OpenStreetMap'],
    soon: 'Пласт «%» рыхтуецца — хутка з’явіцца.', whyTitle: 'Пра што гэты праект', recentTitle: 'Нядаўна дададзена', allParishes: 'Усе парафіі',
    why1: 'Пра сваіх продкаў многія з нас ведаюць зусім няшмат. Іх імёны запісаны ў метрычных кнігах, рэвізскіх казках і інвентарах, але гэтыя дакументы ляжаць у архівах, напісаныя старым почыркам на розных мовах, і дабрацца да іх бывае няпроста.',
    why2: '«Янка» збірае іх у адным месцы, у захапляльным, трохі гульнявым выглядзе: рукапісы становяцца табліцамі, вёскі і храмы — пунктамі на карце. Так гісторыя робіцца даступнейшай, а мы — бліжэйшымі да сваіх продкаў і сваёй культуры. Праект названы ў гонар Янкі Маліноўскага — першага продка з XIX стагоддзя, знойдзенага аўтарам у пацёртым запісе метрычнай кнігі.',
    footer1: 'Запісы адкрытыя для ўсіх; табліцы Excel і для ШІ — за грошы', footer2: 'Спасылаючыся на індэкс, указвайце архіўны шыфр справы', privacy: 'Канфідэнцыйнасць', deletedAcc: 'Выдалены акаўнт',
    back: '← Мапа', finds: 'Цікавыя знаходкі', moreFinds: 'іншыя знаходкі ↻', byYear: 'Запісы па гадах', hover: 'Навядзіце на слупок',
    year: 'год', dlTitle: 'Спампаваць увесь індэкс парафіі', dlText: 'Файл «для ШІ» — адзін тэкставы файл з апісаннем калонак: загрузіце яго ў Claude або ChatGPT і задавайце пытанні па запісах.',
    sourcesTitle: 'Крыніцы', code: 'Архіў, шыфр', years: 'Гады', what: 'Што праіндэксавана', scans: 'Сканы',
    showMore: 'Паказаць яшчэ', shown: 'Паказана % з #', perPage: 'Паказваць па', checked: 'зверана са сканам', checkedN: 'зверана ўручную: %', yearsF: 'Гады', reset: 'Скінуць', all: 'усе', prev: '← Назад', next: 'Наперад →', pageOf: 'стар. % з #', notFound: 'Нічога не знайшлося.', noIndex: 'Індэкс гэтай парафіі рыхтуецца да публікацыі.',
    searchTitle: 'Пошук па запісах', searchHint: 'Шукае ва ўсіх апублікаваных парафіях. Разумее розныя напісанні: «Піётровіч», «piotrovich» і «Piotrowicz» знойдуць адно і тое ж.',
    parish: 'Парафія', type: 'Тып', date: 'Дата', person: 'Запіс', loading: 'Загрузка…'
  },
  en: {
    slogan: 'History open to everyone', map: 'Map', search: 'Search records', mail: 'Mail', rules: 'Statute', parishes: 'Parishes', about: 'About',
    period: 'Years', legendOnly: 'Show only these', legendAll: 'Show all', periodAll: 'All years', periodFrom: 'From year', periodTo: 'To year', introN: 'So far, % # in total.', recForms: ['record', 'records', 'records'], intro: 'Parish registers, estate inventories, revision lists and other records from Belarus, 18th–20th centuries.',
    searchPh: 'Surname, village or parish — typos are fine',
    homePh: 'Village, church or surname — typos are fine',
    modeC: 'Churches', modeCsub: 'parish registers', modeV: 'Places', modeVsub: 'revisions, inventories and censuses',
    vShare: 'share of revisions indexed', vIdx: 'indexed', vEx: 'survives, not yet indexed', vLost: 'not preserved',
    revTitle: 'Revisions, inventories and censuses', revOf: '% of # indexed', hh: 'households', men: 'men', women: 'women', byRev: 'revision of %', byInv: 'inventory of %', byList: 'list of %', recsW: 'entries',
    owner: 'Owner in %', parishWord: 'parish', openVillage: 'Place and records →', pageSoon: 'Page in preparation', vSoon: 'Villages with revision lists and censuses will appear here: which revisions survive, how many households and people, who owned the village. The first tables are being prepared.', demo: 'example: placeholder data',
    eastern: 'Uniate and Orthodox', latin: 'Catholic', jewish: 'Jewish communities', bJ: 'births', share: 'share of records indexed', lost: 'records not preserved',
    indexed: 'Indexed', partly: 'Indexed ≈', notPreserved: 'Records not preserved', selective: 'Selective index', vypiski: 'Partial extracts', listsOnly: 'List of parishioners', listsTitle: 'Lists of parishioners', listW: 'parishioners', people: 'parishioners', placesN: 'places', allPlaces: 'All places', byPlace: 'By place', noMetrics: 'The registers of this parish are not indexed yet — the list of parishioners is below.', noMetricsRev: 'The registers of this parish are not indexed yet. Below are the villages of the parish from the revision lists, each with its own page of residents.', revOnly: 'Parish revisions', placeCol: 'Place', hhCol: 'Household', avgAge: 'average age', kids: 'children under 15', boys15: 'boys under 15', girls15: 'girls under 15', estates: 'Estates',
    b: 'baptisms', m: 'marriages', d: 'burials', o: 'marriage inquiries', j: 'converts', fromBooks: 'From the registers', another: 'next ↻', anotherT: 'another record', openParish: 'Parish and records →',
    eras: ['Land survey plan', 'Schubert map', 'Russian Empire maps', 'Polish WIG', 'Red Army 1:50,000', 'Today'],
    erasSub: ['PGM', '1860s', 'early 20th c.', '1920s–30s', '1924–1939', 'OpenStreetMap'],
    soon: 'The “%” layer is being prepared.', whyTitle: 'What this project is about', recentTitle: 'Recently added', allParishes: 'All parishes',
    why1: 'Many of us know very little about our ancestors. Their names are written in parish registers, revision lists and inventories, but these documents sit in archives, in old handwriting and in many languages, and they can be hard to reach.',
    why2: 'Janka brings them together in one place, in an engaging, slightly playful form: manuscripts become tables, villages and churches become points on the map. This makes history more accessible and brings us closer to our ancestors and our culture. The project is named after Janka Malinoŭski, the first 19th-century ancestor the author found in a worn entry of a parish register.',
    footer1: 'Records are open to all; Excel and AI tables cost grosze', footer2: 'When citing the index, give the archival reference', privacy: 'Privacy', deletedAcc: 'Deleted account',
    back: '← Map', finds: 'Interesting finds', moreFinds: 'more finds ↻', byYear: 'Records by year', hover: 'Hover over a bar',
    year: '', dlTitle: 'Download the full parish index', dlText: 'The “for AI” file is a single text file with column descriptions: upload it to Claude or ChatGPT and ask questions about the records.',
    sourcesTitle: 'Sources', code: 'Archive reference', years: 'Years', what: 'Indexed', scans: 'Scans',
    showMore: 'Show more', shown: 'Showing % of #', perPage: 'Per page', checked: 'checked against the scan', checkedN: 'checked by hand: %', yearsF: 'Years', reset: 'Reset', all: 'all', prev: '← Previous', next: 'Next →', pageOf: 'page % of #', notFound: 'Nothing found.', noIndex: 'The index of this parish is being prepared.',
    searchTitle: 'Search records', searchHint: 'Searches all published parishes. Understands spelling variants: “Пиотрович”, “piotrovich” and “Piotrowicz” find the same people.',
    parish: 'Parish', type: 'Type', date: 'Date', person: 'Record', loading: 'Loading…'
  }
};

function detectLang() {
  try { const saved = localStorage.getItem('janka-lang'); if (saved && I18N[saved]) return saved; } catch (e) {}
  const nav = (navigator.languages || [navigator.language || 'en']).map((l) => l.toLowerCase().slice(0, 2));
  for (const l of nav) { if (l === 'be') return 'be'; if (l === 'ru' || l === 'uk' || l === 'kk') return 'ru'; if (l === 'en') return 'en'; }
  return 'en';
}
let LANG = detectLang();
const t = (k) => (I18N[LANG] && I18N[LANG][k] !== undefined ? I18N[LANG][k] : I18N.ru[k]);
const pick = (obj) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[LANG] || obj.ru || '');

/* теги людей (решение автора 02.12.2026): @ник аккаунта, лист «Люди», колонка J. Человек в списках — «Имя @тег · UID»;
   pickPerson понимает и выбор из списка, и вписанный @тег */
const tagAt = (p) => (p && p.tag ? '@' + p.tag : '');
function pickPerson(val, people) {
  const v = String(val || '').trim(), uid = (/·\s*(\S+)\s*$/.exec(v) || [])[1];
  if (uid) { const p = people.find((x) => x.uid === uid); if (p) return p; }
  const t = v.replace(/^@+/, '').toLowerCase();
  return (/^[a-z][a-z0-9_.]{1,29}$/.test(t) && people.find((x) => x.tag === t)) || null;
}
/* имена людей — всегда нынешние, из листа «Люди» (решение автора 02.12.2026): подпись «Индекс прислал», письма и воспоминания
   хранят имя на момент записи; при показе оно заменяется нынешним по UID (action person, по 20 за запрос; кэш на вкладку) */
/* 04.12.2026: запросы person были 90 % всей нагрузки сервера (~12 000 в час: вести главной звали по запросу на каждый документ).
   Теперь UID со всей страницы собираются за 30 мс в один запрос (по 20), одинаковые ждут тот же ответ, ответ помнится 10 минут во вкладке. */
const LIVE = (() => { try { const c = JSON.parse(sessionStorage.getItem('janka-live1') || 'null'); return c && Date.now() - c.t < 600000 ? c.p : {}; } catch (e) { return {}; } })();
const LIVE_W = {}; let LIVE_B = null;
function liveOne(u) {
  if (u in LIVE) return Promise.resolve();
  if (LIVE_W[u]) return LIVE_W[u];
  if (!LIVE_B) {
    const b = LIVE_B = { uids: [] };
    b.p = new Promise((r) => setTimeout(r, 30)).then(() => { LIVE_B = null;
      const parts = []; for (let i = 0; i < b.uids.length; i += 20) parts.push(b.uids.slice(i, i + 20));
      return Promise.all(parts.map(async (part) => {
        try { const r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'person', uids: part }) })).json();
          if (r && r.ok) part.forEach((x) => { LIVE[x] = (r.people || {})[x] || null; }); } catch (e) {}
      })).then(() => { try { sessionStorage.setItem('janka-live1', JSON.stringify({ t: Date.now(), p: LIVE })); } catch (e) {} });
    });
  }
  LIVE_B.uids.push(u);
  return (LIVE_W[u] = LIVE_B.p.then(() => { delete LIVE_W[u]; }));
}
async function livePeople(uids) {
  const need = [...new Set((uids || []).filter((u) => u && /^[A-Za-z0-9]{10,40}$/.test(u) && !(u in LIVE)))];
  if (need.length && window.JANKA_EDITS) await Promise.all(need.map(liveOne));
  const out = {}; (uids || []).forEach((u) => { if (LIVE[u]) out[u] = LIVE[u]; }); return out;
}
/* подставить нынешние имена в список (поле имени — nameKey, UID — uidKey); пустое имя (аноним) не трогаем */
async function liveNames(list, uidKey, nameKey) {
  const P = await livePeople((list || []).map((x) => x[uidKey]));
  (list || []).forEach((x) => { const p = P[x[uidKey]]; if (p && p.name && x[nameKey]) x[nameKey] = p.name; });
  return list;
}
const personOpt = (p) => `${p.name || '—'}${p.tag ? ' @' + p.tag : ''} · ${p.uid}`;
function esc(v) {
  if (v === 'Удалённый аккаунт') v = t('deletedAcc');   /* подпись удалённого аккаунта (сервер пишет по-русски), 02.12.2026 */
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function renderHeader(active) {
  const el = document.getElementById('site-head');
  const nav = [['index.html', 'map', 'map'], ['pochta.html', 'mail', 'mail'], ['pravila.html', 'rules', 'rules']];   /* «Поиск по записям» из шапки убран (решение автора 03.12.2026): поиск — строкой на главной */
  el.innerHTML = `
    <a class="brand" href="index.html"><b>Янка <span>|</span> Janka</b><small>${esc(t('slogan'))}</small></a>
    <div class="head-right">
      <nav class="nav">${nav.map(([h, k, id]) => id === 'mail'
        ? `<a href="${h}" id="nav-mail" class="nav-mail"${active === id ? ' aria-current="page"' : ''}>${esc(t(k))}<span class="nav-n" hidden></span></a>`
        : `<a href="${h}"${active === id ? ' aria-current="page"' : ''}>${esc(t(k))}</a>`).join('')}</nav>
      <div class="acct" id="acct" hidden></div>
      <div class="langs" role="group" aria-label="Язык / Мова / Language">
        ${[['be', 'Бел'], ['ru', 'Рус'], ['en', 'Eng']].map(([c, l]) => `<button type="button" lang="${c}" data-lang="${c}" aria-pressed="${c === LANG}">${l}</button>`).join('')}
      </div>
    </div>`;
  el.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.setItem('janka-lang', b.dataset.lang); } catch (e) {}
    location.reload();
  }));
  document.documentElement.lang = LANG;
}

function renderFooter() {
  const el = document.getElementById('site-foot');
  if (el) el.innerHTML = `<span>${esc(t('footer1'))}</span><span>${esc(t('footer2'))}</span><a href="privatnost.html">${esc(t('privacy'))}</a>`;
}

/* ---------- поиск с опечатками и транслитерацией ---------- */
const CYR = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', і: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'u', ф: 'f', х: 'ch', ц: 'c', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'iu', я: 'ia', ѣ: 'e' };
function norm(str) {
  let s = String(str).toLowerCase().replace(/[а-яёіўґѣ]/g, (c) => (CYR[c] !== undefined ? CYR[c] : c));
  s = s.replace(/ł/g, 'l').replace(/rz|ż|ź/g, 'zh').replace(/sz/g, 'sh').replace(/cz/g, 'ch').normalize('NFD').replace(/[̀-ͯ]/g, '');
  return s.replace(/w/g, 'v').replace(/g/g, 'h').replace(/[jy]/g, 'i').replace(/x/g, 'ks');
}
const words = (str) => norm(str).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
function makeMatcher(query) {
  const qt = words(query);
  return (wordList) => qt.length > 0 && qt.every((q) => wordList.some((w) => w.includes(q) || (q.length > 3 && lev(w, q) <= (q.length > 6 ? 2 : 1))));
}

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
/* GitHub Pages держит файлы в кэше до 10 минут: метка минуты в адресе даёт свежие данные сразу после выкладки */
/* форма слова для числа: [1, 2–4, 5+] */
const plural = (n, f) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? f[2] : b === 1 ? f[0] : b > 1 && b < 5 ? f[1] : f[2]; };
const bust = (url) => url + (url.includes('?') ? '&' : '?') + 'r=' + Math.floor(Date.now() / 60000);
/* платные таблицы (05.12.2026): кнопки рисует koshyk.js (window.JankaTables); ids — id из data/tablicy.json или начало id ('p:храм:') */
async function tablesInto(box, ids, bundle) {
  for (let i = 0; i < 80 && !window.JankaTables; i++) await new Promise((r) => setTimeout(r, 100));
  if (!window.JankaTables) return false;
  let T = {}; try { T = await loadJSON('data/tablicy.json'); } catch (e) { return false; }
  const all = Object.keys(T).sort((a, b) => 'kbdojrl'.indexOf(a.split(':')[2] ? a.split(':')[2][0] : 'z') - 'kbdojrl'.indexOf(b.split(':')[2] ? b.split(':')[2][0] : 'z') || a.localeCompare(b));
  const pick_ = all.filter((k) => ids.some((x) => (x.endsWith(':') ? k.startsWith(x) : k === x)));
  return window.JankaTables(box, pick_, bundle);
}
async function loadJSON(url) {
  const r = await fetch(bust(url), { cache: 'no-cache' }); if (!r.ok) throw new Error(url);
  const j = await r.json();
  if (url === 'data/villages.json' && Array.isArray(j)) { try { addNewPlaces(j, await newPlacesSoon()); } catch (e) {} }   /* + новые места из OSM (лист «Новые места») */
  return j;
}
/* ---------- новые места из OSM (решение автора 01.12.2026) ----------
   Деревня OpenStreetMap (o:<id>) при первом действии (заявка, владение, воспоминание, правка) получает адрес сайта v:<латинка>
   (Apps Script osmPlace, лист «Новые места»); до выкладки такие места приходят с owners (newp) и добавляются в список мест. */
async function newPlacesSoon() {
  for (let i = 0; i < 30 && !window.JANKA_EDITS; i++) await new Promise((r) => setTimeout(r, 50));
  const O = await Promise.race([loadOwners(), new Promise((r) => setTimeout(() => r(null), 2500))]);
  const np = Object.assign({}, (O && O.newp) || {}), vm = (O && O.volosti) || {};
  /* новое место (не из OSM), убранное из волости, — удалено: на карте и в списках не показывать (05.12.2026, Цегельня у Куликов) */
  Object.keys(np).forEach((id) => { if (!np[id].osm && (vm.del || {})['v:' + id] && !(vm.add || {})['v:' + id]) delete np[id]; });
  return np;
}
function addNewPlaces(list, newp) {
  Object.entries(newp || {}).forEach(([id, n]) => {
    if (n.merge || list.some((v) => v.id === id)) return;   /* двойник места сайта (04.12.2026) — отдельно не выводится */
    const be = n.be || n.ru || id;
    list.push({ id, name: { ru: n.ru || be, be, en: n.en || latBe(be) }, kind: { ru: 'деревня', be: 'вёска', en: 'village' }, lat: n.lat, lng: n.lng,
      parish: null, revisions: [], page: true, manual: true, fresh: true, osmId: n.osm, alt: [n.ru, be].join(' ') });
  });
  return list;
}
const slugOf = (s) => latBe(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* o:<id> → v:<адрес>: уже ставший местом сайта, уже получивший адрес или новый (просим сервер); при ошибке — прежний o: */
async function siteTarget(t) {
  const m = /^o:(\d+)$/.exec(String(t || '')); if (!m) return t;
  const id = m[1];
  await osmNames([t]); if (OSM_SITE[id]) return 'v:' + OSM_SITE[id];
  const newp = await newPlacesSoon(), had = Object.keys(newp).find((k) => newp[k].osm === id); if (had) return newp[had].merge || 'v:' + had;
  const n = (await osmNames([t]))[t]; if (!n || !window.JankaApi) return t;
  let slug = slugOf(n.be || n.ru), taken = new Set();
  try { (await loadJSON('data/mesta-vybor.json')).p.forEach((e) => { if (typeof e[0] === 'string') taken.add(e[0].slice(2)); }); } catch (e) {}
  if (taken.has(slug) && n.d) slug += '-' + slugOf(n.d[1].replace(/ раён$/, ''));
  try {
    const r = await window.JankaApi('osmPlace', { target: t, slug, ru: n.ru, be: n.be, en: n.en, lat: n.lat, lng: n.lng });
    if (r && r.ok && r.target) { try { sessionStorage.removeItem('janka-owners6'); } catch (e) {} ownersP = null; return r.target; }
  } catch (e) {}
  return t;
}
/* адрес страницы владения или места письма: p: — храм, v: — место сайта, o: — населённый пункт OSM, которого ещё нет на карте
   (решение автора 30.11.2026: шляхтича можно сделать дедичем и такого места — как в воспоминаниях из аккаунта) */
/* кто прислал индекс (решение автора 30.11.2026): «Индекс прислал: Имя · ✉ написать» — чтобы можно было уточнить детали.
   senders: [{name, uid?, sex?: 'm'|'f', what?: {ru,be,en}}] в JSON прихода (конфиг сборки, поле senders); без uid — только имя */
function senderLine(senders) {
  if (!senders || !senders.length) return '';
  const L3 = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const lab = (g) => (g[0].sec === 'hist' ? (g.length > 1 ? L3('Историей поделились', 'Гісторыяй падзяліліся', 'Story shared by') : g[0].sex === 'f' ? L3('Историей поделилась', 'Гісторыяй падзялілася', 'Story shared by') : L3('Историей поделился', 'Гісторыяй падзяліўся', 'Story shared by'))
    : g.length > 1 ? L3('Индекс прислали', 'Індэкс даслалі', 'Index sent by')
    : g[0].sex === 'f' ? L3('Индекс прислала', 'Індэкс даслала', 'Index sent by') : L3('Индекс прислал', 'Індэкс даслаў', 'Index sent by'));
  /* имя — с облачком при наведении, как у дедича; «Написать» — в облачке (решение автора 30.11.2026) */
  const one = (s) => (s.uid
    ? `<span class="ded" tabindex="0" data-person="${esc(s.uid)}"><b>${esc(s.name)}</b><span class="ded-card" role="tooltip"><span class="ded-h"><b>${esc(s.name)}</b></span>`
      + `<button type="button" class="btn-line ded-write" data-snd="${esc(s.uid)}" data-name="${esc(s.name)}"><i class="pis-i" aria-hidden="true"></i>${esc(L3('Написать', 'Напісаць', 'Write'))}</button></span></span>`
    : `<b>${esc(s.name)}</b>`);
  /* несколько человек за одно и то же дело — одной строкой: «Индекс прислали (…): А и Б» (с 01.12.2026) */
  const groups = [];
  senders.forEach((s) => { const k = s.what ? pick(s.what) : ''; const g = groups.find((x) => x.k === k); if (g && g.list.some((y) => (y.uid || y.name) === (s.uid || s.name))) return; g ? g.list.push(s) : groups.push({ k, list: [s] }); });   /* один человек дважды не пишется (03.12.2026) */
  const and = L3(' и ', ' і ', ' and ');
  return `<p class="votchina sender">${groups.map((g) => `<span>${esc(lab(g.list))}${g.k ? ` (${esc(g.k)})` : ''}: ${g.list.map(one).join(and)}</span>`).join('<span class="votchina-sep"> · </span>')}</p>`;
}
function targetHref(t) {
  const id = encodeURIComponent(String(t || '').slice(2));
  if (t[0] === 'o' && OSM_SITE[String(t).slice(2)]) return `derevnja.html?v=${encodeURIComponent(OSM_SITE[String(t).slice(2)])}`;   /* узел OSM уже стал местом сайта */
  return t[0] === 'p' ? `prihod.html?p=${id}` : t[0] === 'v' ? `derevnja.html?v=${id}` : t[0] === 'o' ? `derevnja.html?o=${id}` : '';
}
/* названия мест OSM (o:<id>) из data/mesta-vybor.json — файл грузится, только если такие места есть: {'o:<id>': {ru, be, en, d}} */
let OSM_NAMES = null;
/* узлы OSM, ставшие местами сайта (tools/mesta_vybor.py → поле s): {osm id: id места} — владение o:<id> показывается как это место (с 01.12.2026) */
const OSM_SITE = {};
async function osmNames(keys) {
  const need = (keys || []).filter((k) => k && k[0] === 'o');
  if (!need.length) return {};
  OSM_NAMES = OSM_NAMES || loadJSON('data/mesta-vybor.json').then((X) => {
    const m = {};
    const sv = {};
    X.p.forEach((e) => { if (typeof e[0] === 'number') { const be = e[2] || e[1]; m['o:' + e[0]] = { ru: e[1] || be, be, en: latBe(be), d: X.d[e[5]], lat: e[3], lng: e[4] }; } else sv[e[0]] = e; });
    Object.entries(X.s || {}).forEach(([o, id]) => { const e = sv['v:' + id]; OSM_SITE[o] = id; if (e) m['o:' + o] = { ru: e[1], be: e[2] || e[1], en: latBe(e[2] || e[1]), site: id }; });
    return m;
  }).catch(() => ({}));
  const m = await OSM_NAMES;
  return Object.fromEntries(need.filter((k) => m[k]).map((k) => [k, m[k]]));
}
/* записи — только с сервера (05.12.2026, задача «скрыть копии записей»): CSV сайта отдаёт api.jankaby.com, Google — тоже через сервер.
   Локально (localhost: сборка указателя, проверки чатов) — файлы рядом, как раньше. Сервер недоступен — плашка, без запасного пути. */
const JANKA_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
const SITE_V = ((document.querySelector('script[src*="common.js"]') || {}).src || '').replace(/^.*[?&]v=([\w-]+).*$/, '$1');
const dataURL = (url) => (!JANKA_LOCAL && /^data\/.+\.csv$/.test(url) ? `https://api.jankaby.com/api/csv?f=${encodeURIComponent(url)}&v=${encodeURIComponent(SITE_V)}` : bust(url));
let SRV_DOWN = false;
function serverDown() {
  if (SRV_DOWN) return; SRV_DOWN = true;
  const L = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const d = document.createElement('div'); d.className = 'srv-down'; d.setAttribute('role', 'alert');
  d.textContent = L('Сервер с записями сейчас не отвечает — записи появятся, когда он заработает. Обновите страницу через минуту.', 'Сервер з запісамі зараз не адказвае — запісы з’явяцца, калі ён запрацуе. Абнавіце старонку праз хвіліну.', 'The records server is not responding — records will appear once it is back. Reload the page in a minute.');
  (document.querySelector('main') || document.body).prepend(d);
}
async function loadCSV(url) {
  let r;
  try { r = await fetch(dataURL(url), { cache: 'no-cache' }); } catch (e) { if (!JANKA_LOCAL) serverDown(); throw e; }
  if (!r.ok) { if (!JANKA_LOCAL && r.status >= 500) serverDown(); throw new Error(url); }
  const rows = parseCSV(await r.text());
  /* записи документов без Google-таблицы: внесённые правки — поверх запасной копии (решение автора 02.12.2026) */
  if (rows.length && 'ID' in rows[0]) { await fixReady(); fixApply(rows); }
  return rows;
}

/* Google-таблица прихода — главная копия; если она недоступна, берём запасную копию с сайта */
const SHEET_TABS = { kreshchenija: 'Крещения', braki: 'Браки', pogrebenija: 'Погребения', obyski: 'Брачные обыски', prisoedinenija: 'Присоединившиеся' };
const sheetCSV = (id, name, where) => `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}${where ? '&tq=' + encodeURIComponent('select * where ' + where) : ''}`;   /* where — строки одного документа в общей таблице (Анищенко: B = 'ANI-0001') */
/* архивный шифр: «ф. 572», «оп. 1», «д. 1» не разрываются */
const codeNb = (c) => String(c || '').replace(/(ф|оп|д|л|лл|т|sygn|dz)\. (?=\S)/g, '$1.\u00a0');
const sheetXLSX = (id) => `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
/* свой сервер (03.12.2026, этап Э2): листы — из базы на сервере в том же виде, что gviz Google;
   не ответил за 4 с или нет листа — Google, как раньше. Выключить у себя: localStorage 'janka-api' = 'off' */
const JANKA_API = 'https://api.jankaby.com';
/* запрос к серверу правок с повтором, пока сервер перезапускается после выкладки (06.12.2026: «Не удалось загрузить данные» в «Управлении»):
   502/503/504 — запрос до сервера не дошёл, повторяем любой; обрыв сети — только чтение. До ~25 с, потом ошибка как раньше. */
const JANKA_READ = /^(admin|owners|me|appointInfo|vesti|top|prices|operacii|tablicy|claimList|person)$/;
async function jankaPost(url, body, action) {
  const waits = [1000, 2000, 3000, 4000, 5000, 5000, 5000], pause = (k) => new Promise((ok) => setTimeout(ok, waits[k]));
  for (let i = 0; ; i++) {
    let r;
    try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: typeof body === 'function' ? await body() : body }); }
    catch (e) { if (!JANKA_READ.test(action || '') || i >= waits.length) throw e; await pause(i); continue; }
    if (r.status >= 502 && r.status <= 504 && i < waits.length) { await pause(i); continue; }
    return r.json();
  }
}
const apiOn = () => { try { return localStorage.getItem('janka-api') !== 'off'; } catch (e) { return true; } };
async function loadSheetApi(id, name, needCol, where) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), JANKA_LOCAL ? 4000 : 15000);
  try {
    const q = new URLSearchParams({ id, list: name }); if (where) q.set('where', where);
    const r = await fetch(`${JANKA_API}/api/list?${q}`, { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(name);
    const rows = parseCSV(await r.text());
    if (!rows.length || !(needCol in rows[0])) throw new Error(name);
    return rows;
  } finally { clearTimeout(tm); }
}
async function loadSheet(id, name, needCol, where) {
  if (!JANKA_LOCAL) return loadSheetApi(id, name, needCol, where);   /* Google — только через сервер (05.12.2026) */
  if (apiOn()) { try { return await loadSheetApi(id, name, needCol, where); } catch (e) { /* сервер недоступен — Google */ } }
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(sheetCSV(id, name, where), { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(name);
    const rows = parseCSV(await r.text());
    if (!rows.length || !(needCol in rows[0])) throw new Error(name);
    return rows;
  } finally { clearTimeout(tm); }
}
async function loadRecords(data, tp) {
  if (!data.records || !data.records[tp]) return [];   /* вида записей у храма нет (брачные обыски — не у всех) */
  if (data.sheet) { try { return await loadSheet(data.sheet, SHEET_TABS[tp], 'ID'); } catch (e) { /* запасная копия */ } }
  return loadCSV(data.records[tp]);
}
/* списки прихожан / исповедные ведомости: лист Google-таблицы, иначе запасная копия */
async function loadList(data, L) {
  /* local: лист автора в своём формате — сайт читает переведённую копию */
  if (data.sheet && !L.local) { try { return await loadSheet(data.sheet, L.sheet, 'ID'); } catch (e) { /* запасная копия */ } }
  return loadCSV(L.csv);
}
async function loadPlaces(data, L) {
  if (!L.places && !L.placesCsv) return [];
  if (data.sheet && L.places) { try { return await loadSheet(data.sheet, L.places, 'Дворов'); } catch (e) { /* запасная копия */ } }
  return loadCSV(L.placesCsv);
}
function shapeListRow(r) {
  /* польские формы (Королищевичи, Порозово) или современная русская орфография (Глуск: Имя, Отчество, Фамилия (в записи)) */
  const pl = r['Имя (польск.)'] !== undefined || r['Фамилия (польск.)'] !== undefined
    ? [r['Имя (польск.)'], r['Фамилия (польск.)'] || r['Фамилия двора (рус.)']].filter((x) => x && x !== '(?)').join(' · ')
    : [r['Имя'], r['Отчество'], r['Фамилия (в записи)']].filter((x) => x && x !== '(?)').join(' ');
  /* фамилии в записи нет — фамилия двора (мужская форма) серым рядом */
  const famNote = r['Имя (польск.)'] === undefined && !r['Фамилия (в записи)'] && r['Фамилия двора'] ? r['Фамилия двора'] : '';
  /* девичья фамилия (Ошмяны 1909: «ур. Дервисъ») — к имени, чтобы была видна и попадала в поиск */
  const mdn = r['Девичья фамилия'] && r['Девичья фамилия'] !== '(?)' ? r['Девичья фамилия'] : '';
  return { row: r, id: r.ID || '', ok: isChecked(r), hh: r['Двор'] || '', place: r['Населённый пункт'] || '', raw: r['Как написано'] || '', pl: mdn ? (pl ? pl + ', ' : '') + 'ур. ' + mdn : pl, rel: r['Отношение к главе'] || '',
    age: r['Возраст'] || '', sex: r['Пол'] || '', est: r['Сословие'] || '', s: r['Лист'] || '', fam: r['Фамилия двора (рус.)'] || r['Фамилия двора'] || '', famNote, note: r['Пометки'] || '' };   /* «Пометки» — подсказка у имени (Черневичи 1915, 06.12.2026) */
}
const LIST_COLS = { ru: ['Двор · место', 'Как написано', 'Имя и фамилия (польск.)', 'Отношение', 'Возраст', 'Лист'], be: ['Двор · месца', 'Як напісана', 'Імя і прозвішча (польск.)', 'Адносіны', 'Узрост', 'Ліст'], en: ['Household · place', 'As written', 'Name (Polish form)', 'Relation', 'Age', 'Folio'] };
const LIST_NAME_RU = { ru: 'Имя и фамилия', be: 'Імя і прозвішча', en: 'Name' };   /* третья колонка, если в списке нет польских форм */
const tri = (r, base) => ({ ru: r[base + ' RU'] || '', be: r[base + ' BE'] || '', en: r[base + ' EN'] || '' });
async function loadParish(id) {
  const data = await loadJSON(`data/parishes/${encodeURIComponent(id)}.json`);
  /* srcSheet — таблица, откуда «Источники», если своей таблицы у храма нет (Погост: таблица ревизий прихода) */
  if (!data.sheet) {
    if (data.srcSheet) { try { const src = srcList(await loadSheet(data.srcSheet, 'Источники', 'Архив, шифр'), data.srcSheet); if (src.length) data.sources = src; } catch (e) {} }
    await fixReady(); data.sources = srcRows(data.sources, data.srcSheet, 'p:' + id);
    return data;
  }
  const [f, p, s] = await Promise.allSettled([loadSheet(data.sheet, 'Находки', 'Текст RU'), loadSheet(data.sheet, 'Приход', 'RU'), loadSheet(data.sheet, 'Источники', 'Архив, шифр')]);
  if (f.status === 'fulfilled') {
    const finds = f.value.filter((r) => r['Текст RU'] && (r['Показывать'] || '').trim().toLowerCase() !== 'нет')
      .map((r) => ({ id: r.ID, kind: /факт|fact/i.test(r['Вид']) ? 'fact' : 'record', date: r['Дата'], source: r['Источник'], tag: tri(r, 'Ярлык'), text: tri(r, 'Текст'), long: tri(r, 'Полный текст') }));
    if (finds.length) data.finds = finds;
  }
  if (p.status === 'fulfilled') {
    const KEY = { 'Название': 'name', 'Церковь': 'church', 'Описание': 'description', 'Подпись к графику': 'chartNote' };
    p.value.forEach((r) => { const k = KEY[(r['Поле'] || '').trim()]; if (k && r.RU) data[k] = { ru: r.RU, be: r.BE, en: r.EN }; });
  }
  /* лист «Источники» (если есть): шифр (или название документа, если шифр не установлен), годы, записи, ссылка на сканы */
  if (s.status === 'fulfilled') {
    const src = srcList(s.value, data.sheet);
    if (src.length) data.sources = src;
  }
  await fixReady(); data.sources = srcRows(data.sources, data.sheet, 'p:' + id);
  return data;
}
/* строки листа «Источники» → источники страницы; row — для правки (✎): ID «ИСТ-N» = N-я строка данных листа
   (своей колонки ID у листа нет — скрипт находит строку по номеру и сверяет прежнее значение) */
/* tag — источники одного документа из общей таблицы (Анищенко, колонка «ID документа»): ID «ИСТ-<документ>-N», N — по порядку строк этого документа */
function srcList(rows, sheetId, tag) {
  return rows.map((r, i) => [r, i]).filter(([r]) => r['Архив, шифр'] || r['Документ']).map(([r, i]) => {
    const code = (r['Архив, шифр'] || '').trim(), link = (r['Сканы онлайн'] || '').trim();
    return { code: code && !/^шифр не/i.test(code) ? code : `${r['Документ'] || ''} (шифр не установлен)`, doc: r['Документ'] || '', years: r['Годы'] || '', leaves: r['Листы / кадры'] || '',
      records: r['Записей в индексе'] || '', link: /^https?:/.test(link) ? link : '', row: Object.assign({ ID: 'ИСТ-' + (tag ? tag + '-' : '') + (i + 1) }, r), sheetId };
  });
}
/* источники из запасной копии (JSON) — тоже с ✎ (решение автора 02.12.2026: источники правятся так же, как записи):
   строка «ИСТ-N» с колонками листа «Источники»; таблицы нет — правка уходит на разбор, как у записей без таблицы */
const SRC_COLS = { code: 'Архив, шифр', doc: 'Документ', years: 'Годы', leaves: 'Листы / кадры', records: 'Записей в индексе', link: 'Сканы онлайн' };
/* tag — документ или храм («ИСТ-<tag>-N», чтобы правка поверх запасной копии не попала в чужой источник); перед вызовом — await fixReady() */
function srcRows(list, sheetId, tag) {
  return (list || []).map((x, i) => {
    if (x.row) return x;
    const row = { ID: 'ИСТ-' + (tag ? tag + '-' : '') + (i + 1) };
    Object.keys(SRC_COLS).forEach((k) => { row[SRC_COLS[k]] = x[k] || ''; });
    fixApply([row]);
    const y = Object.assign({}, x, { sheetId: sheetId || '', row, over: true });
    Object.keys(SRC_COLS).forEach((k) => { y[k] = row[SRC_COLS[k]]; });
    if (y.link && !/^https?:/.test(y.link)) y.link = '';
    return y;
  });
}
const srcFix = (html, x) => (x.row ? withFix(html, x.row, 'Источники', x.sheetId || '', !!x.over) : html);
/* ячейка «Сканы онлайн» может держать несколько ссылок («… или …», 02.12.2026) — каждая отдельной ссылкой */
function srcLinks(link) {
  const us = String(link || '').match(/https?:\/\/[^\s;,]+/g) || [];
  if (!us.length) return '—';
  const name = (u) => /familysearch/i.test(u) ? 'FamilySearch' : /archyvai\.lt/i.test(u) ? 'EAIS' : (u.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [, u])[1];
  return us.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--teal)">${esc(name(u))}</a>`).join(' · ');
}
/* «Лист» со ссылкой на скан (Поляны: «арк. 444; https://familysearch…»): кликабельным становится сам лист — «арк. 444 ↗»
   (решение автора 04.12.2026); ссылка без листа или несколько ссылок — коротким «скан ↗» */
function leafHtml(s) {
  const urls = String(s || '').match(/https?:\/\/\S+?(?=;\s|\s|;?$)/g) || [];
  const txt = String(s || '').replace(/https?:\/\/\S+?(?=;\s|\s|;?$)/g, '').replace(/[;\s]+$|^[;\s]+/g, '').replace(/;\s*;/g, ';');
  if (urls.length === 1 && txt) return `<a href="${esc(urls[0]).replace(/&amp;/g, '&').replace(/"/g, '%22')}" target="_blank" rel="noopener" style="color:var(--teal)">${esc(txt)} ↗</a>`;
  return esc(s || '').replace(/https?:\/\/\S+?(?=;\s|\s|;?$)/g, (u) => `<a href="${u.replace(/&amp;/g, '&').replace(/"/g, '%22')}" target="_blank" rel="noopener" style="color:var(--teal)">${LANG === 'en' ? 'scan' : LANG === 'be' ? 'скан' : 'скан'} ↗</a>`);
}
/* без аккаунта (решение автора 29.11): нельзя скачивать таблицы, листать записи дальше первой страницы,
   менять «показывать по», показывать больше результатов поиска — вместо этого окно входа с пояснением.
   Это мягкое ограничение интерфейса: сами таблицы пока открыты (закрытие данных — отдельный шаг). */
(function () {
  const L = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const free = () => !window.JANKA_FB || !!window.JankaUser || !window.JankaLogin;
  const ask = (why) => window.JankaLogin(why);
  const WHY = {
    dl: L('Скачивать таблицы можно после входа на сайт. Это бесплатно: нужна только почта или аккаунт Google.', 'Спампоўваць табліцы можна пасля ўваходу на сайт. Гэта бясплатна: патрэбна толькі пошта або акаўнт Google.', 'Downloading the tables requires signing in. It is free: an email address or a Google account is enough.'),
    q: L('Все результаты поиска и все записи документа видны после входа на сайт. Это бесплатно: нужна только почта или аккаунт Google.', 'Усе вынікі пошуку і ўсе запісы дакумента відаць пасля ўваходу на сайт. Гэта бясплатна: патрэбна толькі пошта або акаўнт Google.', 'All search results and all records of a document are shown after signing in. It is free: an email address or a Google account is enough.'),
    mail: L('Почта — письма от других исследователей и дедичей сайта. Она открывается после входа на сайт. Это бесплатно: нужна только почта или аккаунт Google.', 'Пошта — лісты ад іншых даследчыкаў і дзедзічаў сайта. Яна адкрываецца пасля ўваходу на сайт. Гэта бясплатна: патрэбна толькі пошта або акаўнт Google.', 'Mail — letters from other researchers and holders on the site. It opens after signing in. It is free: an email address or a Google account is enough.'),
    pg: L('Следующие страницы записей открываются после входа на сайт. Это бесплатно: нужна только почта или аккаунт Google.', 'Наступныя старонкі запісаў адкрываюцца пасля ўваходу на сайт. Гэта бясплатна: патрэбна толькі пошта або акаўнт Google.', 'Further pages of records open after signing in. It is free: an email address or a Google account is enough.'),
  };
  document.addEventListener('click', (e) => {
    if (free()) return;
    if (e.target.closest('#nav-mail')) { e.preventDefault(); e.stopImmediatePropagation(); ask(WHY.mail); return; }
    const dl = e.target.closest('#dl-links a'), pg = e.target.closest('#pg-next, #pg-prev, #lpg-next, #lpg-prev, #more button');
    if (!dl && !pg) return;
    e.preventDefault(); e.stopImmediatePropagation(); ask(dl ? WHY.dl : WHY.pg);
  }, true);
  document.addEventListener('click', (e) => { if (e.target.closest('.gate-in')) { e.preventDefault(); ask(WHY.q); } });
  document.addEventListener('change', (e) => {
    if (free() || !e.target.matches('#per, #lper')) return;
    e.stopImmediatePropagation();
    const o = e.target.querySelector('option[selected]'); if (o) e.target.value = o.value;
    ask(WHY.pg);
  }, true);
})();
/* гость (без входа): поиск показывает первые GUEST_N найденных, страница документа — без таблицы всех записей */
const GUEST_N = 5;
function isGuest() { return !!window.JANKA_FB && !window.JankaUser; }
function guestNote(n, doc) {
  const L = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  return `<p class="gate-note">${n != null ? esc(L(`Найдено ${n.toLocaleString('ru-RU')}, показаны первые ${GUEST_N}.`, `Знойдзена ${n.toLocaleString('ru-RU')}, паказаны першыя ${GUEST_N}.`, `${n.toLocaleString('en-US')} found, the first ${GUEST_N} are shown.`)) + ' ' : ''}${esc(doc ? L('Все записи документа видны после входа на сайт (бесплатно).', 'Усе запісы дакумента відаць пасля ўваходу на сайт (бясплатна).', 'All records of the document are shown after signing in (free).') : L('Остальное — после входа на сайт (бесплатно).', 'Астатняе — пасля ўваходу на сайт (бясплатна).', 'The rest is shown after signing in (free).'))} <button type="button" class="linkbtn gate-in">${esc(L('Войти', 'Увайсці', 'Sign in'))}</button></p>`;
}
const isChecked = (r) => /^(да|так|yes|✓|\+)$/i.test((r['Проверено'] || '').trim());

/* записи в единый вид: дата, главное, детали, деревня, источник */
/* брачные обыски — отдельный документ, не браки (решение автора 01.12.2026): своя вкладка, только у храмов, где они есть */
/* присоединившиеся к православию — часть метрической книги (часть 4), своя вкладка только у храмов, где есть (решение автора 05.12.2026) */
const TYPES = ['kreshchenija', 'braki', 'pogrebenija', 'obyski', 'prisoedinenija'];
const TYPE_KEY = { kreshchenija: 'b', braki: 'm', pogrebenija: 'd', obyski: 'o', prisoedinenija: 'j' };
const ptypes = (data) => TYPES.filter((tp) => data.records && data.records[tp]);
function shape(type, r) {
  const dt = r['Дата'] || r['Год'];
  /* дата рождения и сословие — показывать всегда, где они есть в записи (решение Артёма 06.12.2026, Ружаны) */
  const kBorn = r['Дата рождения'] && r['Дата рождения'].trim() && r['Дата рождения'].trim() !== '—' ? (LANG === 'be' ? 'нар. ' : LANG === 'en' ? 'b. ' : 'род. ') + fmtDate(r['Дата рождения'].trim()) : '';
  const kEst = [r['Сословие (как в книге)'], r['Сословие родителей'], r['Сословие']].find((x) => x && x.trim() && x.trim() !== '—') || '';
  if (type === 'kreshchenija') return { date: dt, year: r['Год'], a: [r['Имя ребёнка'], r['Имя при миропомазании'] && !/^—/.test(r['Имя при миропомазании'].trim()) ? 'мир. ' + r['Имя при миропомазании'] : '', kBorn].filter(Boolean).join(', '), b: [[r['Отец'], r['Мать']].filter((x) => x && x !== '—').join(' и '), r['Фамилия (как в книге)'], kEst.trim()].filter(Boolean).join(' · '), c: r['Деревня / откуда кумовья'] || r['Место'] || '', e: [r['Восприемник'], r['Восприемница']].filter((x) => x && x !== '—').join(', '), s: r['Лист'] || (r['Кадр'] ? (LANG === 'en' ? 'image ' : 'кадр ') + r['Кадр'] : '') };
  /* родители жениха и невесты — показывать всегда, где они есть в записи (решение Артёма 06.12.2026, Смиловичи) */
  const brAge = (v) => (v ? `, ${v}${/^\d+$/.test(v) ? (LANG === 'en' ? '' : ' л.') : ''}` : '');
  const brPar = (f, m) => { const x = [f, m].filter((y) => y && y !== '—').join(LANG === 'en' ? ' and ' : ' и '); return x ? ` · ${LANG === 'be' ? 'бацькі' : LANG === 'en' ? 'parents' : 'родители'}: ${x}` : ''; };
  if (type === 'braki') return { date: dt, year: r['Год'], a: (r['Жених'] || '') + brAge(r['Жених: возраст']) + (r['Жених: М/В'] === 'В' ? ', вдовец' : '') + brPar(r['Отец жениха'], r['Мать жениха']), b: (r['Невеста'] || '') + brAge(r['Невеста: возраст']) + (r['Невеста: Д/В'] === 'В' ? ', вдова' : '') + brPar(r['Отец невесты'], r['Мать невесты']), c: [r['Жених откуда'], r['Невеста откуда']].filter((x, i, arr) => x && x !== '—' && arr.indexOf(x) === i).join(' / '), e: [r['Свидетели'], r['Где венчались'] ? (LANG === 'be' ? 'вянчаліся: ' : LANG === 'en' ? 'married at: ' : 'венчались: ') + r['Где венчались'] : ''].filter(Boolean).join('; '), s: r['Лист'] };
  if (type === 'obyski') {
    const age = (v) => (v ? `, ${v}${/^\d+$/.test(v) ? (LANG === 'en' ? '' : ' л.') : ''}` : '');
    /* родители жениха и невесты — как в браках (решение Артёма 06.12.2026, Порозово) */
    return { date: dt, year: r['Год'], a: (r['Жених'] || '') + age(r['Жених: возраст']) + brPar(r['Отец жениха'], r['Мать жениха']), b: (r['Невеста'] || '') + age(r['Невеста: возраст']) + brPar(r['Отец невесты'], r['Мать невесты']), c: [r['Жених откуда'], r['Невеста откуда']].filter((x) => x && x !== '—').join(' / '), e: r['Поручители'] || '', s: r['Лист'] };
  }
  if (type === 'prisoedinenija') return { date: dt, year: r['Год'], a: r['Присоединившийся'] || '', b: r['Возраст'] || '', c: r['Звание и прежнее вероисповедание'] || '', e: r['Свидетели'] || '', s: r['Лист'] };
  /* родные умершего — показывать всегда, где они есть в записи (решение Артёма 06.12.2026, Ружаны): сословие, чей сын/дочь, родители, супруг(а), дети */
  const dRel = [['Сословие', 'сословие', 'стан', 'status'], ['Сословие (как в книге)', 'сословие', 'стан', 'status'], ['Чей сын / дочь / жена', '', '', ''], ['Родство', '', '', ''],
    ['Родители', 'родители', 'бацькі', 'parents'], ['Супруг(а)', 'супруг(а)', 'муж/жонка', 'spouse'], ['Дети', 'дети', 'дзеці', 'children']]
    .filter(([k]) => r[k] && r[k].trim() && r[k].trim() !== '—')
    .map(([k, ru, be, en]) => { const l = LANG === 'be' ? be : LANG === 'en' ? en : ru; return (l ? l + ': ' : '') + r[k].trim(); });
  return { date: dt, year: r['Год'], a: [r['Умерший'] || ''].concat(dRel).join(' · '), b: r['Возраст'], c: r['Деревня'], e: r['Причина смерти'] || '', s: r['Лист'] };
}
/* генеалогические данные не теряются (решение Артёма 06.12.2026): колонки записи, которых вид таблицы не показывает, — строкой «колонка: значение» под деталями; служебные и примечания — нет */
const SHAPE_SERVICE = new Set(['ID', '№', 'Лист', 'Проверено', 'Кадр', 'Дело', 'Примечание', 'Искомые фамилии', 'Пометки', 'Текст записи (книга)']);
function shapeRow(type, r) {
  const seen = new Set(); const pr = new Proxy(r, { get: (o, k) => { seen.add(k); return o[k]; } });
  const s = shape(type, pr); s.id = r.ID || ''; s.ok = isChecked(r); s.row = r;
  s.x = Object.keys(r).filter((k) => !seen.has(k) && !SHAPE_SERVICE.has(k) && r[k] && String(r[k]).trim() && r[k] !== '—').map((k) => `${k}: ${String(r[k]).trim()}`).join(' · ');
  return s;
}
const COLS = {
  kreshchenija: { ru: ['Дата', 'Ребёнок', 'Родители и фамилия', 'Деревня', 'Восприемники', 'Источник'], be: ['Дата', 'Дзіця', 'Бацькі і прозвішча', 'Вёска', 'Хросныя', 'Крыніца'], en: ['Date', 'Child', 'Parents, surname', 'Village', 'Godparents', 'Source'] },
  rozhdenija: { ru: ['Дата', 'Ребёнок', 'Родители и фамилия', 'Место', '', 'Источник'], be: ['Дата', 'Дзіця', 'Бацькі і прозвішча', 'Месца', '', 'Крыніца'], en: ['Date', 'Child', 'Parents, surname', 'Place', '', 'Source'] },   /* рождения еврейской общины (04.12.2026) */
  braki: { ru: ['Дата', 'Жених', 'Невеста', 'Откуда', 'Свидетели', 'Источник'], be: ['Дата', 'Жаніх', 'Нявеста', 'Адкуль', 'Сведкі', 'Крыніца'], en: ['Date', 'Groom', 'Bride', 'From', 'Witnesses', 'Source'] },
  pogrebenija: { ru: ['Дата', 'Умерший', 'Возраст', 'Деревня', '', 'Источник'], be: ['Дата', 'Памерлы', 'Узрост', 'Вёска', '', 'Крыніца'], en: ['Date', 'Deceased', 'Age', 'Village', '', 'Source'] },
  obyski: { ru: ['Дата', 'Жених', 'Невеста', 'Откуда (жених / невеста)', 'Поручители', 'Источник'], be: ['Дата', 'Жаніх', 'Нявеста', 'Адкуль (жаніх / нявеста)', 'Паручыцелі', 'Крыніца'], en: ['Date', 'Groom', 'Bride', 'From (groom / bride)', 'Sureties', 'Source'] },
  prisoedinenija: { ru: ['Дата', 'Присоединившийся', 'Возраст', 'Звание и прежнее вероисповедание', 'Свидетели', 'Источник'], be: ['Дата', 'Далучаны', 'Узрост', 'Стан і ранейшае веравызнанне', 'Сведкі', 'Крыніца'], en: ['Date', 'Convert', 'Age', 'Status and former faith', 'Witnesses', 'Source'] }
};
/* Строка церкви без обряда: «церковь» — и так понятно (решение автора 28.11.2026); в таблицах слова остаются */
function churchLine(s) {
  return String(s || '')
    .replace(/,\s*(с|з)\s+1839\s+(года|г\.)\s+(православная|праваслаўная)/gi, '')
    .replace(/,\s*Orthodox from 1839/gi, '')
    .replace(/,\s*(униатская|православная|уніяцкая|праваслаўная|Uniate|Orthodox)(?=\s*[,·(]|\s*$)/gi, '')
    .replace(/\bBasilian Uniate church\b/g, 'Basilian church')
    .replace(/\s+\(/g, ' (');
}
function fmtDate(d) { const m = /^(\d{4})-(\d{2})-(\d{2}|…|\?\?)/.exec(d || ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : (d || ''); }
/* обряд храма: east — униатские и православные, latin — католические, jewish — еврейские общины (менора, 04.12.2026) */
const RITE_SVG = { east: 'M12 2.5V21.5 M8.6 6.5H15.4 M6 11.5H18', latin: 'M12 3V21 M7 8.5H17',
  jewish: 'M12 3.5V20 M3 3.5V8a9 6.5 0 0 0 18 0V3.5 M6.5 3.5V8a5.5 4 0 0 0 11 0V3.5 M9.5 3.5V8a2.5 2 0 0 0 5 0V3.5 M7.5 20.5H16.5' };
const riteColor = (rite) => (rite === 'latin' ? 'var(--blue)' : rite === 'jewish' ? 'var(--teal)' : 'var(--red)');
const riteSw = (rite, w) => (rite === 'jewish' ? +(w * 0.78).toFixed(1) : w);   /* у меноры линии тоньше — иначе ветви сливаются */
const riteKey = (p, k) => (k === 'b' && p && p.rite === 'jewish' ? 'bJ' : k);   /* у общины «рождения», а не «крещения» */
const riteBadge = (rite, size) => `<span class="badge" style="width:${size}px;height:${size}px;background:${riteColor(rite)}"><svg width="${Math.round(size * 0.6)}" height="${Math.round(size * 0.6)}" viewBox="0 0 24 24" aria-hidden="true"><path d="${RITE_SVG[rite] || RITE_SVG.east}" fill="none" stroke="#FFFDF8" stroke-width="${riteSw(rite, 2.8)}" stroke-linecap="square"/></svg></span>`;

/* «Предложить правку»: кнопка ✎ в последней ячейке строки записи (pravki.js открывает форму).
   Запись не меняется: предложение уходит на проверку составителю, он сам вносит правку в таблицу. */
const JankaRecs = window.JankaRecs = window.JankaRecs || { list: [] };
function fixBtn(row, sheet, sheetId, over) {
  if (!row || !row.ID) return '';
  const i = JankaRecs.list.push({ row, sheet, sheetId, over: !!over }) - 1;
  const tt = LANG === 'en' ? 'Suggest a correction' : LANG === 'be' ? 'Прапанаваць праўку' : 'Предложить правку';
  return `${okMark(row)}<button type="button" class="fix" data-fix="${i}" title="${esc(tt)}" aria-label="${esc(tt)}">✎</button>`;
}
/* ✓ у записи с внесённой правкой (решение автора 30.11.2026): одобрена разбирающим или внесена сразу по сословию;
   не ставится, если в строке есть «?» (неуверенное чтение). Кто внёс и одобрил — во всплывающей подсказке.
   Данные — action okrecs таблицы правок (кэш вкладки 5 мин); пришли позже таблицы — галочки дорисовываются. */
let OKREC = null;
/* одна ✓ на строку, всегда рядом с ✎ (решение автора 30.11.2026): «сверено со сканом» (Проверено = да) и/или внесённая правка
   (правка — только если в строке нет «?»); что именно — в подсказке */
function okMark(row) {
  if (!row) return '';
  const L = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const tips = [];
  if (isChecked(row)) tips.push(t('checked'));
  const x = OKREC && OKREC[row.ID];
  if (x && (x[3] || !Object.values(row).some((v) => String(v || '').includes('?')))) {   /* x[3] — отметка «проверено, правок нет» (04.12.2026) */
    const d = new Date(x[0] + 'T12:00:00Z').toLocaleDateString(LANG === 'en' ? 'en-GB' : LANG === 'be' ? 'be-BY' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    tips.push((x[3] ? L('Проверено по скану, правок нет', 'Праверана па скане, правак няма', 'Checked against the scan, no corrections') : L('Правка внесена', 'Праўка ўнесена', 'Correction accepted')) + ` ${d}` + (x[1] ? ` · ${x[3] ? L('проверил(а)', 'праверыў(ла)', 'by') : L('предложил(а)', 'прапанаваў(ла)', 'by')} ${x[1]}` : '')
      + (x[2] ? ` · ${L('одобрил(а)', 'ухваліў(ла)', 'approved by')} ${x[2]}` : ` · ${L('внесена сразу', 'унесена адразу', 'applied directly')}`));
  }
  if (!tips.length) return '';
  const tip = tips.join('\n');
  return `<span class="okE" title="${esc(tip)}" aria-label="${esc(tip)}">✓</span>`;
}
/* OKFIX — значения правок поверх запасной копии {ID: {колонка: значение}} (документы без Google-таблицы, 02.12.2026) */
let OKFIX = {};
function fixApply(rows) { rows.forEach((r) => { const v = r && OKFIX[r.ID]; if (v) Object.keys(v).forEach((c) => { if (c in r) r[c] = v[c]; }); }); }
const OKP = (async function loadOkRecs() {
  for (let i = 0; i < 40 && !window.JANKA_EDITS; i++) await new Promise((r) => setTimeout(r, 100));   /* адрес — из firebase-config.js */
  if (!window.JANKA_EDITS) return;
  try { const c = JSON.parse(sessionStorage.getItem('janka-okrecs2') || 'null'); if (c && Date.now() - c.t < 300000) { OKREC = c.m; OKFIX = c.v || {}; } } catch (e) {}
  if (!OKREC) try {
    const r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"action":"okrecs"}' })).json();
    if (r && r.ok) { OKREC = r.recs || {}; OKFIX = r.vals || {}; try { sessionStorage.setItem('janka-okrecs2', JSON.stringify({ t: Date.now(), m: OKREC, v: OKFIX })); } catch (e) {} }
  } catch (e) {}
})();
/* ждать правки поверх запасной копии не дольше 2 с (без них страница рисуется по запасной копии) */
const fixReady = () => Promise.race([OKP, new Promise((r) => setTimeout(r, 2000))]);
(function drawOkMarks() {
  const go = async () => {
    await OKP;
    if (!OKREC) return;
    document.querySelectorAll('.fix[data-fix]').forEach((b) => {   /* таблицы, нарисованные до ответа */
      if (b.previousElementSibling && b.previousElementSibling.classList.contains('okE')) return;
      const it = JankaRecs.list[+b.dataset.fix]; const h = it && okMark(it.row); if (h) b.insertAdjacentHTML('beforebegin', h);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(go, 300)); else setTimeout(go, 300);
})();
/* over — сайт показывает эту запись по запасной копии (документ без таблицы или local): внесённая правка ложится поверх неё */
function withFix(html, row, sheet, sheetId, over) { return html.replace(/<\/td><\/tr>$/, fixBtn(row, sheet, sheetId, over) + '</td></tr>'); }

/* сословия аккаунтов (решения автора 28–29.11): великий князь — составитель; староста — держит уезд; шляхтич — дедич
   деревень и храмов; крестьянин — все остальные (правки на проверку) */
const RANKS = {
  'великий князь': { ru: 'великий князь', be: 'вялікі князь', en: 'grand duke' },
  'староста': { ru: 'староста', be: 'стараста', en: 'starosta' },
  'державца': { ru: 'державца', be: 'дзяржаўца', en: 'dzierżawca' },
  'шляхтич': { ru: 'шляхтич', be: 'шляхціч', en: 'nobleman (szlachcic)' },
  'крестьянин': { ru: 'крестьянин', be: 'селянін', en: 'peasant' },
};
/* феминитивы (решение автора 29.11): пол — тот, что выбран для аватарки (photoURL); сервер помнит его в листе «Люди» */
const RANKS_F = {
  'великий князь': { ru: 'великая княгиня', be: 'вялікая княгіня', en: 'grand duchess' },
  'шляхтич': { ru: 'шляхтянка', be: 'шляхцянка', en: 'noblewoman (szlachcianka)' },
  'крестьянин': { ru: 'крестьянка', be: 'сялянка', en: 'peasant woman' },
};
const rankName = (r, sex) => { const T = (sex === 'f' && RANKS_F[r]) || RANKS[r]; return T ? T[LANG] || T.ru : r; };
const dedName = (sex) => (sex === 'f' ? (LANG === 'en' ? 'Dziedziczka' : LANG === 'be' ? 'Дзедзічка' : 'Дедичка') : (LANG === 'en' ? 'Dziedzic' : LANG === 'be' ? 'Дзедзіч' : 'Дедич'));
/* калятар (польск. kolator) — опекун храма (решение автора 30.11.2026): у храма может быть несколько калятаров, у деревни один дедич */
const kalName = (sex) => (sex === 'f' ? (LANG === 'en' ? 'Kolatorka' : LANG === 'be' ? 'Калятарка' : 'Калятарка') : (LANG === 'en' ? 'Kolator' : LANG === 'be' ? 'Калятар' : 'Калятар'));
const sexOf = (u) => ((/img\/ava\/[a-z]+-([mf])\d/.exec((u && u.photoURL) || '') || [])[1] || '');
/* уезды храмов и мест (tools/uezdy.py → data/uezd-map.json): {u: {<id>: {ru, be, en}}, m: {'p:…'|'v:…': <id>}} */
let uezdP = null;
/* и волости (data/spravochnik/volosti.json): w: {<id>: {ru, be, en, uezd}}, mw: {'p:…'|'v:…': <id>} */
function loadUezd() { return uezdP || (uezdP = fetch('data/uezd-map.json').then((r) => r.json()).then((d) => Object.assign({ w: {}, mw: {}, pv: {} }, d)).catch(() => ({ u: {}, m: {}, w: {}, mw: {}, pv: {} }))
  .then(async (U) => { try { const V = ((await Promise.race([loadOwners(), new Promise((r) => setTimeout(() => r(null), 2500))])) || {}).volosti; if (V) applyVolosti(U, V); else churchVolosti(U); } catch (e) {} return U; })); }
/* правки состава волостей державцами и старостами (лист «Состав волостей», owners().volosti, 01.12.2026) — поверх справочника */
function applyVolosti(U, V) {
  if (!V || !U) return U;
  Object.entries(V.del || {}).forEach(([t, w]) => { if (U.mw[t] === w) delete U.mw[t]; });
  Object.entries(V.add || {}).forEach(([t, w]) => { U.mw[t] = w; if (!U.m[t] && U.w[w] && U.w[w].uezd) U.m[t] = U.w[w].uezd; });
  churchVolosti(U, V);
  return U;
}
/* храм, которого нет в составе ни одной волости, — в волости своего места (pv: место, где храм стоит; так же считает сервер, 01.12.2026) */
function churchVolosti(U, V) {
  const del = (V && V.del) || {};
  Object.entries(U.pv || {}).forEach(([p, v]) => { if (!U.mw[p] && !del[p] && U.mw[v]) U.mw[p] = U.mw[v]; });
  return U;
}
/* дедичи, старосты, правки названий и точек мест, uid великого князя — один запрос к серверу на вкладку (кэш 5 мин) */
let ownersP = null;
function loadOwners(fresh) {
  if (!window.JANKA_EDITS) return Promise.resolve(null);   /* настройки ещё не загрузились — не запоминаем пустой ответ */
  if (ownersP && !fresh) return ownersP;
  return (ownersP = (async () => {
    if (!window.JANKA_EDITS) return null;
    if (!fresh) { try { const c = JSON.parse(sessionStorage.getItem('janka-owners6') || 'null'); if (c && Date.now() - c.t < 60000) return c.o; } catch (e) {} }
    /* свой сервер (03.12.2026, этап Э3): владельцы из базы — быстрее и без предела Apps Script; сверено с Apps Script поле в поле.
       После своей правки владений (fresh) — сразу Apps Script: сервер подхватывает таблицу правок раз в 5 минут */
    let r = null;
    if (!fresh && typeof apiOn === 'function' && apiOn()) {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
      try { const x = await fetch(`${JANKA_API}/api/vladenija`, { signal: ctl.signal, cache: 'no-store' }); if (x.ok) r = await x.json(); } catch (e) { r = null; } finally { clearTimeout(tm); }
    }
    if (!r || !r.ok) r = await (await fetch(window.JANKA_EDITS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"action":"owners"}' })).json();
    if (!r || !r.ok) return null;
    const o = { owners: r.owners || {}, kal: r.kal || {}, people: r.people || {}, places: r.places || {}, gk: r.gk || '', osm: r.osm || [], newp: r.newp || {}, sostav: r.sostav || {}, volosti: r.volosti || null };
    try { sessionStorage.setItem('janka-owners6', JSON.stringify({ t: Date.now(), o })); } catch (e) {}
    return o;
  })().catch(() => null));
}
/* правки мест поверх данных сайта: {'v:<id>': {ru, be, en, lat, lng}} → список мест (villages.json) или одно место */
function applyPlaces(list, P, pre) {   /* pre: 'v:' — места (по умолчанию), 'p:' — храмы (places.json) */
  if (!P) return 0; let n = 0;
  [].concat(list || []).forEach((v) => {
    const e = v && P[(pre || 'v:') + v.id]; if (!e) return;
    const nm = {}; ['ru', 'be', 'en'].forEach((k) => { if (e[k]) nm[k] = e[k]; });
    if (Object.keys(nm).length) v.name = Object.assign({}, v.name, nm);
    if (e.lat != null) { v.lat = e.lat; v.lng = e.lng; }
    n++;
  });
  return n;
}
/* белорусская латинка из кириллицы (как work/koj/names.py: lat) — для английской версии названий мест */
function latBe(s) {
  const SOFT = 'еёіюяь', VOW = 'аеёіоуыэюяў', IOT = { е: 'e', ё: 'o', ю: 'u', я: 'a' }, SOFTC = { н: 'ń', с: 'ś', з: 'ź', ц: 'ć' };
  const BASE = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', ж: 'ž', з: 'z', і: 'i', й: 'j', к: 'k', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'ŭ', ф: 'f', х: 'ch', ц: 'c', ч: 'č', ш: 'š', ы: 'y', э: 'e' };
  const isL = (c) => /\p{L}/u.test(c);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], lo = ch.toLowerCase(), up = ch !== lo, prev = i ? s[i - 1].toLowerCase() : ' ', nxt = (s[i + 1] || ' ').toLowerCase();
    let r;
    if (IOT[lo]) r = VOW.includes(prev) || !isL(prev) || "ь'’ў".includes(prev) ? 'j' + IOT[lo] : prev === 'л' ? IOT[lo] : 'i' + IOT[lo];
    else if (lo === 'і' && i && (VOW.includes(prev) || "'’".includes(prev))) r = 'ji';
    else if (lo === 'л') r = SOFT.includes(nxt) ? 'l' : 'ł';
    else if (lo === 'ь' || lo === "'" || lo === '’') r = '';
    else if (SOFTC[lo] && nxt === 'ь') r = SOFTC[lo];
    else r = BASE[lo] !== undefined ? BASE[lo] : ch;
    if (up && r) r = r[0].toUpperCase() + r.slice(1);
    out += r;
  }
  return out;
}
/* держит ли сословие с владениями lands это место (как на сервере): дедич — само место; державца — и всю свою волость;
   староста — весь свой уезд */
const HOLDERS = ['шляхтич', 'державца', 'староста'];
function holds(m, target, U) {
  if (!m || !target) return false;
  if (m.rank === 'великий князь') return true;
  const l = m.lands || [];
  if (!HOLDERS.includes(m.rank)) return false;
  if (l.includes(target)) return true;
  if (!U) return false;
  const uz = U.m[target] || ((U.w || {})[(U.mw || {})[target]] || {}).uezd;   /* уезд — из справочника или по волости (новые деревни), как на сервере */
  if (m.rank === 'староста' && uz && l.includes('u:' + uz)) return true;
  return (m.rank === 'державца' || m.rank === 'староста') && !!(U.mw || {})[target] && l.includes('w:' + U.mw[target]);
}

/* «Скачать» — не отдельным громоздким блоком, а строкой под записями, справа от «Добавить запись» (решение автора 03.12.2026):
   страница заполняет #dl-sec как раньше, здесь ссылки переносятся под главную таблицу и получают короткие подписи */
(function () {
  const LL = (ru, be, en) => (LANG === 'be' ? be : LANG === 'en' ? en : ru);
  const short = (s) => s.replace(/^Для ИИ\s*\((?:TXT|\.txt)\)/i, LL('для ИИ', 'для ШІ', 'for AI')).replace(/^CSV(?::\s*|\s*·\s*)(?=\S)/, '');
  function place() {
    const sec = document.getElementById('dl-sec'), links = document.getElementById('dl-links');
    if (!sec || !links) return;
    const has = links.children.length > 0 && !sec.hidden;   /* sec.hidden — решение страницы; сам блок прячем классом dl-gone */
    let mini = links.closest('.dl-mini');
    if (!has) { if (mini) mini.hidden = true; return; }
    const tbl = ['tbody', 'ltbody'].map((id) => document.getElementById(id)).map((b) => b && b.closest('table'))
      .find((t) => t && t.offsetParent !== null && t.querySelector('tr'));
    if (!tbl) { if (mini) { mini.hidden = true; sec.append(links); } sec.classList.remove('dl-gone'); return; }   /* таблицы нет — прежний блок */
    let foot = tbl.nextElementSibling;
    if (!foot || !foot.classList.contains('rec-foot')) {
      const old = document.querySelector('.rec-foot'); if (old && !old.contains(links)) old.remove();
      foot = document.createElement('div'); foot.className = 'rec-foot'; tbl.after(foot);
    }
    const ars = [...tbl.parentElement.children].filter((e) => e.classList.contains('add-rec-row'));   /* «Добавить запись» (pravki.js) — в эту же строку, слева */
    if (ars.length) { if (!foot.querySelector('.add-rec-row')) foot.prepend(ars.shift()); ars.forEach((e) => e.remove()); }
    if (!mini) { mini = document.createElement('div'); mini.className = 'dl-mini'; mini.innerHTML = `<span>${esc(LL('Скачать:', 'Спампаваць:', 'Download:'))}</span>`; }
    if (mini.parentElement !== foot) foot.append(mini);
    if (links.parentElement !== mini) mini.append(links);
    mini.hidden = false; sec.classList.add('dl-gone');
    /* только таблица, что открыта (решение автора 07.12.2026): страница пишет её ключ в body[data-tb-cur-m] (метрики) / [data-tb-cur-l] (списки), prihod.js;
       остальные строки и «купить все разделы» прячем. Нет такой строки — показываем всё, как было. */
    const curT = (tbl.querySelector('#ltbody') ? document.body.dataset.tbCurL : document.body.dataset.tbCurM) || '', rowsT = [...links.querySelectorAll('.tb-row[data-t]')];
    const hasCur = curT && rowsT.some((r) => r.dataset.t === curT);
    rowsT.forEach((r) => { r.hidden = hasCur && r.dataset.t !== curT; });
    links.querySelectorAll('.tb-all').forEach((e) => { e.hidden = !!hasCur; });
    const tip = (document.getElementById('dl-text') || {}).textContent || '';
    links.querySelectorAll('a').forEach((a) => {
      if (!a.dataset.full) a.dataset.full = a.textContent;
      const s = short(a.dataset.full); if (a.textContent !== s) a.textContent = s;
      a.title = /\.txt|для ИИ/i.test(a.getAttribute('href') + a.dataset.full) && tip ? tip : a.dataset.full;
    });
  }
  let busy = false;
  const run = () => { if (busy) return; busy = true; requestAnimationFrame(() => { try { place(); } finally { busy = false; } }); };
  const start = () => {
    const sec = document.getElementById('dl-sec'), links = document.getElementById('dl-links');
    if (!sec || !links) return;
    new MutationObserver(run).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(run).observe(links, { childList: true });
    ['tbody', 'ltbody'].forEach((id) => { const b = document.getElementById(id); if (b) new MutationObserver(run).observe(b, { childList: true }); });
    new MutationObserver(run).observe(document.body, { attributes: true, attributeFilter: ['data-tb-cur-m', 'data-tb-cur-l'] });
    run();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
