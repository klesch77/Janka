'use strict';
/* Письма, воспоминания и права дедичей — вместо Firestore (03.12.2026). Хранилище документов в базе
   (fs_docs: коллекция, id, данные jsonb; каждое изменение — новая версия в fs_versii, удаление — пометка udalen)
   и ТЕ ЖЕ правила доступа, что в firestore.rules сайта, переписанные один в один (см. rules ниже).
   Сайт ходит сюда через assets/js/fs-server.js — те же функции, что у Firestore (getDocs, addDoc, updateDoc …).
   Apps Script на сервере (hasMemories, memReview, memFill, dedichySync) получает отсюда ответы в формате Firestore REST.
   Время в данных — {"__ts": миллисекунды} (на сайте — объект с toDate() и seconds, как Timestamp). */
const crypto = require('crypto');

module.exports = function (psql, lit, verifyIdToken) {
  const TS = (ms) => ({ __ts: ms });
  const isTs = (v) => v && typeof v === 'object' && !Array.isArray(v) && typeof v.__ts === 'number' && Object.keys(v).length === 1;

  /* ---------- база ---------- */
  function get(col, id) {
    const out = psql(`SELECT dannye FROM fs_docs WHERE kol = ${lit(col)} AND id = ${lit(id)} AND udalen IS NULL;`).trim();
    return out ? JSON.parse(out) : null;
  }
  function find(col, where) {   /* where: [[поле, '==' | 'in', значение]] */
    const cond = (where || []).map(([f, op, v]) => {
      const fld = `dannye->${lit(f)}`;
      if (op === '==') return `${fld} = ${lit(JSON.stringify(v))}::jsonb`;
      if (op === 'in' && Array.isArray(v)) return v.length ? `${fld} IN (${v.map((x) => lit(JSON.stringify(x)) + '::jsonb').join(', ')})` : 'false';
      throw Object.assign(new Error('unsupported query operator ' + op), { code: 'invalid-argument' });
    });
    const rows = psql(`SELECT coalesce(json_agg(json_build_array(id, dannye) ORDER BY id COLLATE "C"), '[]') FROM fs_docs
      WHERE kol = ${lit(col)} AND udalen IS NULL${cond.length ? ' AND ' + cond.join(' AND ') : ''};`).trim();
    return JSON.parse(rows || '[]').map(([id, data]) => ({ id, data }));
  }
  function put(col, id, data, kto) {
    psql(`SELECT fs_zapisat(${lit(col)}, ${lit(id)}, ${lit(JSON.stringify(data))}::jsonb, ${lit(kto || '')});`);
  }
  function del(col, id, kto) { psql(`SELECT fs_udalit(${lit(col)}, ${lit(id)}, ${lit(kto || '')});`); }
  const newId = () => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; const b = crypto.randomBytes(20); for (let i = 0; i < 20; i++) s += A[b[i] % 62]; return s; };

  /* ---------- правила (firestore.rules сайта) ---------- */
  const signedIn = (a) => !!a;
  const verified = (a) => signedIn(a) && a.email_verified === true;
  const isAdmin = (a) => signedIn(a) && !!get('admins', a.uid);
  const isDedich = (a, t) => { if (!signedIn(a)) return false; const d = get('dedichy', a.uid); return !!d && Array.isArray(d.lands) && d.lands.includes(t); };
  const str = (v) => typeof v === 'string';
  const hasOnly = (obj, keys) => Object.keys(obj).every((k) => keys.includes(k));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const affected = (o, n) => [...new Set([...Object.keys(o), ...Object.keys(n)])].filter((k) => !same(o[k], n[k]));
  const STORY_KEYS = ['target', 'targetName', 'title', 'text', 'authorUid', 'authorName', 'status', 'createdAt', 'lang'];
  /* flagT / flagF — «важное» своей стороны (06.12.2026): ставит и снимает только сам получатель / отправитель */
  const LETTER_KEYS = ['fromUid', 'fromName', 'toUid', 'toName', 'subject', 'thread', 'text', 'target', 'createdAt', 'read', 'files'];
  /* вложения письма (06.12.2026): до 5 файлов, загруженных этим же человеком (таблица vlozhenija, server/api/vlozhenija.py) */
  const filesOk = (a, f) => {
    if (f === undefined) return true;
    if (!Array.isArray(f) || f.length > 5 || !f.every((x) => x && typeof x === 'object' && !Array.isArray(x) && hasOnly(x, ['id', 'name', 'type', 'size'])
      && str(x.id) && /^[A-Za-z0-9]{20}$/.test(x.id) && str(x.name) && x.name.length <= 120 && str(x.type) && x.type.length <= 100 && Number.isInteger(x.size))) return false;
    if (!f.length) return true;
    const own = psql(`SELECT count(*) FROM vlozhenija WHERE uid = ${lit(a.uid)} AND udalen IS NULL AND id IN (${f.map((x) => lit(x.id)).join(', ')});`).trim();
    return +own === new Set(f.map((x) => x.id)).size;
  };

  const rules = {
    /* флажки достижений человека (03.12.2026; раньше — только localStorage браузера): свой документ flagi/<UID> {list: [...]} */
    flagi: {
      read: (a, id) => signedIn(a) && a.uid === id,
      create: (a, id, n) => signedIn(a) && a.uid === id && hasOnly(n, ['list']) && Array.isArray(n.list) && n.list.length <= 200 && n.list.every((x) => str(x) && x.length <= 40),
      update: (a, id, r, n) => signedIn(a) && a.uid === id && hasOnly(n, ['list']) && Array.isArray(n.list) && n.list.length <= 200 && n.list.every((x) => str(x) && x.length <= 40),
      delete: () => false,
    },
    admins: { read: (a, id) => signedIn(a) && a.uid === id, create: () => false, update: () => false, delete: () => false },
    dedichy: { read: () => true, create: (a) => isAdmin(a), update: (a) => isAdmin(a), delete: (a) => isAdmin(a) },
    stories: {
      read: (a, id, r) => ['published', 'verified'].includes(r.status) || (signedIn(a) && r.authorUid === a.uid) || isAdmin(a) || isDedich(a, r.target),
      create: (a, id, n, now) => verified(a) && hasOnly(n, STORY_KEYS) && n.authorUid === a.uid && ['published', 'pending'].includes(n.status)
        && isTs(n.createdAt) && n.createdAt.__ts === now && str(n.target) && n.target.length < 100 && str(n.title) && n.title.length <= 150
        && str(n.text) && n.text.length >= 20 && n.text.length <= 20000 && str(n.authorName) && n.authorName.length <= 80,
      update: (a, id, r, n) => (isAdmin(a) || isDedich(a, r.target)) && hasOnly(Object.fromEntries(affected(r, n).map((k) => [k, 1])), ['status', 'reviewedAt', 'reviewedBy'])
        && ['pending', 'published', 'verified', 'rejected'].includes(n.status),
      delete: (a, id, r) => isAdmin(a) || isDedich(a, r.target) || (signedIn(a) && r.authorUid === a.uid),
    },
    letters: {
      read: (a, id, r) => signedIn(a) && (r.fromUid === a.uid || r.toUid === a.uid),
      create: (a, id, n, now) => verified(a) && hasOnly(n, LETTER_KEYS)
        && (!('subject' in n) || (str(n.subject) && n.subject.length <= 150)) && (!('thread' in n) || (str(n.thread) && n.thread.length <= 60))
        && n.fromUid === a.uid && str(n.toUid) && n.toUid.length > 0 && n.toUid.length <= 60 && n.toUid !== a.uid && n.read === false
        && isTs(n.createdAt) && n.createdAt.__ts === now && str(n.text) && n.text.length >= 2 && n.text.length <= 3000
        && str(n.fromName) && n.fromName.length <= 80 && str(n.toName) && n.toName.length <= 80 && str(n.target) && n.target.length <= 120 && filesOk(a, n.files),
      update: (a, id, r, n) => signedIn(a) && ((r.toUid === a.uid && hasOnly(Object.fromEntries(affected(r, n).map((k) => [k, 1])), ['read', 'trashT', 'goneT', 'flagT']))
        || (r.fromUid === a.uid && hasOnly(Object.fromEntries(affected(r, n).map((k) => [k, 1])), ['trashF', 'goneF', 'flagF']))),
      delete: (a, id, r) => signedIn(a) && (r.fromUid === a.uid || r.toUid === a.uid),
    },
  };
  const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
  const R = (col) => { const x = rules[col]; if (!x) throw deny(); return x; };

  /* значения от сайта: {__fs:'serverTimestamp'} → время запроса, {__fs:'delete'} → убрать поле */
  function resolve(data, now, base) {
    const out = Object.assign({}, base || {});
    Object.keys(data || {}).forEach((k) => {
      const v = data[k];
      if (v && typeof v === 'object' && v.__fs === 'serverTimestamp') out[k] = TS(now);
      else if (v && typeof v === 'object' && v.__fs === 'delete') delete out[k];
      else out[k] = v;
    });
    return out;
  }

  /* ---------- запрос сайта ---------- */
  function auth(token) {
    if (!token) return null;
    const c = verifyIdToken(token); if (!c) return null;
    return { uid: c.user_id || c.sub, email_verified: !!c.email_verified, name: c.name || '' };
  }
  function handle(d) {
    const a = auth(d.token), now = Date.now(), col = String(d.col || ''), id = String(d.id || '');
    if (!/^[A-Za-z]{1,40}$/.test(col) || (id && !/^[A-Za-z0-9_-]{1,80}$/.test(id))) throw Object.assign(new Error('bad path'), { code: 'invalid-argument' });
    const rl = R(col);
    switch (d.op) {
      case 'get': { const r = get(col, id); if (r && !rl.read(a, id, r)) throw deny(); return { exists: !!r, id, data: r }; }
      case 'query': { const docs = find(col, d.where).filter((x) => rl.read(a, x.id, x.data)); return { docs }; }
      case 'add': case 'set': {
        const nid = d.op === 'add' ? newId() : id; if (!nid) throw deny();
        const old = d.op === 'set' ? get(col, nid) : null, n = resolve(d.data, now);
        if (old ? !rl.update(a, nid, old, n) : !rl.create(a, nid, n, now)) throw deny();
        put(col, nid, n, a && a.uid); return { id: nid };
      }
      case 'update': {
        const old = get(col, id); if (!old) throw Object.assign(new Error('No document to update'), { code: 'not-found' });
        const n = resolve(d.data, now, old); if (!rl.update(a, id, old, n)) throw deny();
        put(col, id, n, a && a.uid); return { id };
      }
      case 'delete': { const old = get(col, id); if (old) { if (!rl.delete(a, id, old)) throw deny(); del(col, id, a && a.uid); } return { id }; }
      default: throw Object.assign(new Error('bad op'), { code: 'invalid-argument' });
    }
  }

  /* ---------- Firestore REST — для Apps Script на сервере ---------- */
  function toRest(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (isTs(v)) return { timestampValue: new Date(v.__ts).toISOString() };
    if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(toRest) } : {} };
    if (typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.keys(v).map((k) => [k, toRest(v[k])])) } };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    return { stringValue: String(v) };
  }
  function fromRest(x) {
    if (!x || typeof x !== 'object') return null;
    if ('stringValue' in x) return x.stringValue;
    if ('integerValue' in x) return Number(x.integerValue);
    if ('doubleValue' in x) return x.doubleValue;
    if ('booleanValue' in x) return x.booleanValue;
    if ('timestampValue' in x) return TS(Date.parse(x.timestampValue));
    if ('nullValue' in x) return null;
    if ('arrayValue' in x) return (x.arrayValue.values || []).map(fromRest);
    if ('mapValue' in x) return fieldsFrom(x.mapValue.fields || {});
    if ('referenceValue' in x) return x.referenceValue;
    if ('geoPointValue' in x) return x.geoPointValue;
    return null;
  }
  const fieldsFrom = (f) => Object.fromEntries(Object.keys(f || {}).map((k) => [k, fromRest(f[k])]));
  const BASE = 'projects/janka-9fc86/databases/(default)/documents';
  const restDoc = (col, id, data) => ({ name: `${BASE}/${col}/${id}`, fields: Object.fromEntries(Object.keys(data).map((k) => [k, toRest(data[k])])) });
  const J = (code, o) => ({ code, text: JSON.stringify(o) });

  /* url — адрес Firestore REST, p — параметры UrlFetchApp; robot — запрос с токеном робота (права администратора базы, как IAM в Google) */
  function rest(url, p, robot) {
    const m = /\/documents(?::runQuery|\/([A-Za-z]+)(?:\/([A-Za-z0-9_-]+))?)(?:\?|$)/.exec(url);
    if (!m) return J(404, { error: { message: 'not supported here' } });
    const method = String((p && p.method) || 'get').toLowerCase(), bearer = /^Bearer (.+)$/.exec(((p && p.headers) || {}).Authorization || '');
    const a = robot ? null : auth(bearer && bearer[1]);
    if (/:runQuery/.test(url)) {   /* hasMemories: stories, target IN …, status IN …, limit */
      const q = JSON.parse(p.payload || '{}').structuredQuery || {}, col = ((q.from || [])[0] || {}).collectionId;
      const flt = (((q.where || {}).compositeFilter || {}).filters || [q.where].filter(Boolean)).map((f) => f.fieldFilter).filter(Boolean)
        .map((f) => [f.field.fieldPath, f.op === 'IN' ? 'in' : '==', f.op === 'IN' ? (f.value.arrayValue.values || []).map(fromRest) : fromRest(f.value)]);
      let docs = find(col, flt); if (!robot && rules[col]) docs = docs.filter((x) => rules[col].read(a, x.id, x.data));
      if (q.limit) docs = docs.slice(0, q.limit);
      return J(200, docs.length ? docs.map((x) => ({ document: restDoc(col, x.id, x.data), readTime: new Date().toISOString() })) : [{ readTime: new Date().toISOString() }]);
    }
    const col = m[1], id = m[2];
    if (!id && method === 'get') {   /* dedichySync: список коллекции (робот) */
      if (!robot) return J(403, { error: { message: 'permission denied' } });
      return J(200, { documents: find(col, []).map((x) => restDoc(col, x.id, x.data)) });
    }
    if (method === 'get') {
      const r = get(col, id); if (!r) return J(404, { error: { code: 404, message: 'not found' } });
      if (!robot && !(rules[col] && rules[col].read(a, id, r))) return J(403, { error: { code: 403, message: 'Missing or insufficient permissions.' } });
      return J(200, restDoc(col, id, r));
    }
    if (!robot) return J(403, { error: { message: 'permission denied' } });
    if (method === 'patch') { put(col, id, fieldsFrom(JSON.parse(p.payload || '{}').fields || {}), 'apps-script'); return J(200, restDoc(col, id, get(col, id))); }
    if (method === 'delete') { del(col, id, 'apps-script'); return J(200, {}); }
    return J(405, { error: { message: 'method' } });
  }

  return { handle, rest, fieldsFrom, put, get, find };
};
