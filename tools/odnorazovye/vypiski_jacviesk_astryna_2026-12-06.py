"""Частичные выписки Артёма (Janka): браки Ятвеской и Остринской церквей (06.12.2026).
Заводит два храма и готовит входные .xlsx для `zagruzka.py vnesti --vid metriki`.
Вход: out.json — записи, разобранные из выписок (без записей после 1940 г.).
"""
import json, os, sys, openpyxl

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda *a: os.path.join(R, *a)
recs = json.load(open(sys.argv[1], encoding='utf-8'))
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/zagruzka'

NOTE = {
    'ru': 'Частичные выписки: выписаны отдельные записи, не вся книга, свидетели не записывались. Если записи здесь нет, это не значит, что её нет в книге.',
    'be': 'Частковыя выпіскі: выпісаныя асобныя запісы, не ўся кніга, сведкі не запісваліся. Калі запісу тут няма, гэта не значыць, што яго няма ў кнізе.',
    'en': 'Partial extracts: individual entries, not the whole book; witnesses were not copied. If an entry is not here, it may still be in the book.'}
CH = {
    'jacviesk': dict(book='Ятв', lat=52.9833, lng=24.0540, uezd='Волковысский',
        name={'ru': 'Ятвеск', 'be': 'Яцвеск', 'en': 'Jacviesk'},
        church={'ru': 'Ятвеская церковь · Волковысский уезд', 'be': 'Яцвеская царква · Ваўкавыскі павет', 'en': 'Church of Jacviesk · Vaŭkavysk district'},
        desc={'ru': 'Православная церковь в Ятвеске Волковысского уезда Гродненской губернии; в записях — Ятвеск, Безводники, Лихосельцы, Юшковичи, Малые Михалки, Праздники, Стасютичи, Глушок, Заречаны и другие деревни. Браки 1879–1912 годов из метрической книги о бракосочетавшихся (ф. 891, оп. 2, д. 1). ',
              'be': 'Праваслаўная царква ў Яцвеску Ваўкавыскага павета Гродзенскай губерні; у запісах — Яцвеск, Бязводнікі, Ліхасельцы, Юшкавічы, Малыя Міхалкі, Празнікі, Стасюцічы, Глушак, Зарэчаны і іншыя вёскі. Шлюбы 1879–1912 гадоў з метрычнай кнігі пра тых, хто браў шлюб (ф. 891, воп. 2, спр. 1). ',
              'en': 'Orthodox church in Jacviesk, Vaŭkavysk district, Hrodna governorate; the entries mention Jacviesk, Biazvodniki, Lichasielcy, Juškavičy, Malyja Michalki, Prazniki, Stasiucičy, Hlušak, Zarečany and other villages. Marriages of 1879–1912 from the register of marriages (f. 891, inv. 2, file 1). '},
        alt='Ятвеск Яцвеск Jacviesk Jatwiesk Ятвесь Ятвеская церковь Яцвеская царква Свислочь'),
    'astryna': dict(book='Остр', lat=53.7309, lng=24.5314, uezd='Лидский',
        name={'ru': 'Острино', 'be': 'Астрына', 'en': 'Astryna'},
        church={'ru': 'Остринская церковь · Лидский уезд', 'be': 'Астрынская царква · Лідскі павет', 'en': 'Church of Astryna · Lida district'},
        desc={'ru': 'Православная церковь в местечке Острино Лидского уезда Виленской губернии; в записях — Острино, Пелевцы, Кривцы и другие деревни. Браки 1875–1894 годов из книги Остринской церкви о браке (ф. 916, оп. 3, д. 3). ',
              'be': 'Праваслаўная царква ў мястэчку Астрына Лідскага павета Віленскай губерні; у запісах — Астрына, Пелеўцы, Крыўцы і іншыя вёскі. Шлюбы 1875–1894 гадоў з кнігі Астрынскай царквы пра шлюб (ф. 916, воп. 3, спр. 3). ',
              'en': 'Orthodox church in the town of Astryna, Lida district, Vilna governorate; the entries mention Astryna, Pieleŭcy, Kryŭcy and other villages. Marriages of 1875–1894 from the marriage register of the Astryna church (f. 916, inv. 3, file 3). '},
        alt='Острино Астрына Astryna Ostryna Остринская церковь Астрынская царква'),
}
COLS = ['№', 'Лист', 'Дата', 'Год', 'Жених', 'Жених: М/В', 'Жених: возраст', 'Жених откуда',
        'Невеста', 'Невеста: Д/В', 'Невеста: возраст', 'Невеста откуда']

PL = json.load(open(P('data/places.json'), encoding='utf-8'))
UE = json.load(open(P('data/spravochnik/prihod-uezd.json'), encoding='utf-8'))
os.makedirs(OUT, exist_ok=True)
for pid, c in CH.items():
    os.makedirs(P('data/parishes', pid), exist_ok=True)
    open(P('data/parishes', pid, '.gitkeep'), 'w').close()
    pj = P('data/parishes', pid + '.json')
    if not os.path.exists(pj):
        js = {'id': pid, 'name': c['name'], 'church': c['church'], 'rite': 'east',
              'description': {k: c['desc'][k] + NOTE[k] for k in NOTE},
              'records': {'braki': f'data/parishes/{pid}/braki.csv'},
              'downloads': [{'label': 'CSV: браки', 'href': f'data/parishes/{pid}/braki.csv'}],
              'chartNote': {'ru': 'частичные выписки, только браки', 'be': 'частковыя выпіскі, толькі шлюбы', 'en': 'partial extracts, marriages only'},
              'finds': [], 'sources': [], 'alt': c['alt']}
        open(pj, 'w', encoding='utf-8').write(json.dumps(js, ensure_ascii=False, indent=1) + '\n')
    if not any(p['id'] == pid for p in PL):
        PL.append({'id': pid, 'name': c['name'], 'church': {k: v.split(' · ')[0] for k, v in c['church'].items()}, 'rite': 'east',
                   'lat': c['lat'], 'lng': c['lng'], 'coverage': 1, 'years': '', 'stats': {'b': 0, 'm': 0, 'd': 0},
                   'icon': None, 'page': True, 'alt': c['alt'], 'selective': True, 'vypiski': True})
    UE['p:' + pid] = c['uezd']
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Браки'; ws.append(COLS)
    for r in recs:
        if r['book'] == c['book']:
            ws.append([r[k].rstrip(',').strip() for k in COLS])
    wb.save(os.path.join(OUT, f'{pid}-braki.xlsx'))
    print(pid, ws.max_row - 1)
json.dump(PL, open(P('data/places.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(P('data/spravochnik/prihod-uezd.json'), 'w', encoding='utf-8').write(json.dumps(UE, ensure_ascii=False, indent=1) + '\n')
