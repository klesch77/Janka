"""Места без документов (data/spravochnik/mesta-ruchnye.json) → data/villages.json и data/villages/<id>.json.
Добавляет только отсутствующие id (не трогает места из документов); у уже добавленных обновляет название, точку и приход."""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S = json.load(open(os.path.join(R, 'data/spravochnik/mesta-ruchnye.json'), encoding='utf-8'))['places']
VP = os.path.join(R, 'data/villages.json')
V = json.load(open(VP, encoding='utf-8'))
have = {v['id']: v for v in V}
KIND = {'ru': 'деревня', 'be': 'вёска', 'en': 'village'}
# новые места — проверка адреса и соседей (tools/mesta_proverka.py, 04.12.2026); принято — запуск с --mesta-ok
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mesta_proverka
nov = [p for p in S if p['id'] not in have]
if nov: mesta_proverka.proverit([{'id': p['id'], 'ru': p['name']['ru'], 'new': True, 'volost': p.get('volost'), 'doc': p.get('doc', ''), 'lat': p.get('lat'), 'lng': p.get('lng')} for p in nov],
                               '', ok='--mesta-ok' in sys.argv)
n = 0
for p in S:
    f = os.path.join(R, f"data/villages/{p['id']}.json")
    if p['id'] in have and os.path.exists(f) and json.load(open(f, encoding='utf-8')).get('docs'):
        continue   # место уже есть в документах — справочник не нужен
    e = {'id': p['id'], 'name': p['name'], 'kind': p.get('kind', KIND), 'lat': p['lat'], 'lng': p['lng'], 'parish': p.get('parish'), 'revisions': [], 'page': True, 'alt': p.get('alt', ''), 'manual': True}
    if p.get('nameNow'): e['nameNow'] = p['nameNow']
    if p.get('notAs'): e['notAs'] = p['notAs']
    if p.get('region'): e['region'] = p['region']   # build_upom: не считать упоминанием
    if p.get('osmId'): e['osmId'] = p['osmId']   # место было деревней OSM (o:<id>): старые воспоминания и ссылки
    if p['id'] in have: V[V.index(have[p['id']])] = e
    else: V.append(e); n += 1
    j = {'id': p['id'], 'name': p['name'], 'kind': e['kind'], 'parish': p.get('parish'), 'alt': e['alt'], 'docs': [], 'lat': p['lat'], 'lng': p['lng']}
    if p.get('nameNow'): j['nameNow'] = p['nameNow']
    if p.get('region'): j['region'] = p['region']
    if p.get('osmId'): j['osmId'] = p['osmId']
    if os.path.exists(f):   # истории деревни (06.12.2026) — не терять при пересборке
        old = json.load(open(f, encoding='utf-8'))
        for k in ('history', 'histSenders', 'historyPeople'):
            if old.get(k): j[k] = old[k]
    json.dump(j, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(V, open(VP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'mesta-ruchnye: {len(S)} мест, новых {n}')
