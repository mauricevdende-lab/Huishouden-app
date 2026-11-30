// Opslag en alle bewerkingen op de gegevens.
// Stap 1: alles staat lokaal op dit apparaat (IndexedDB).
// Stap 2 (later): alleen load()/persist() hoeven te veranderen om een gedeelde database te gebruiken.

import { todayKey, weekStart, weekday, nthInMonth, eachDay, addDays } from './dates.js';

const DB_NAME = 'huishouden';
const KEY = 'state';
const VERSION = 1;

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

// ---------- IndexedDB ----------
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction('kv').objectStore('kv').get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function idbSet(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function load() {
  try {
    const s = await idbGet(KEY);
    if (s) return s;
  } catch (e) {
    console.warn('IndexedDB niet beschikbaar, gebruik localStorage', e);
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* niets */ }
  return null;
}

async function persist(s) {
  try {
    await idbSet(KEY, s);
  } catch (e) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e2) { console.error('Opslaan mislukt', e2); }
  }
}

// ---------- Startgegevens ----------
function seed() {
  const since = weekStart(todayKey());
  const dish = (name, photo, ing, note = '') => ({ id: uid(), name, photo, note, autoShop: true, ingredients: ing.map(([n, a]) => ({ name: n, amount: a })) });
  const chore = (cat, name, freq, wd, who, nth = 1) => ({ id: uid(), cat, name, freq, weekday: wd, nth, who, since });
  return {
    v: VERSION,
    people: { a: { name: 'Jij', color: '#7cc4ff' }, b: { name: 'Zij', color: '#ff9ecb' } },
    robot: true,
    dishes: [
      dish('Pasta pesto', 'img/gerechten/pasta.jpg', [['Pasta', '400 g'], ['Pesto', '1 pot'], ['Cherrytomaatjes', '250 g'], ['Parmezaan', '50 g']]),
      dish('Nasi goreng', 'img/gerechten/nasi.jpg', [['Rijst', '250 g'], ['Nasigroente', '1 zak'], ['Eieren', '2 stuks'], ['Ketjap', '']]),
      dish('Wraps', 'img/gerechten/wraps.jpg', [['Wraps', '6 stuks'], ['Kip of falafel', '300 g'], ['Sla', '1 krop'], ['Komkommer', '1 stuk'], ['Knoflooksaus', '']]),
      dish('Chili sin carne', 'img/gerechten/chili.jpg', [['Kidneybonen', '1 blik'], ['Zwarte bonen', '1 blik'], ['Paprika', '2 stuks'], ['Ui', '1 stuk'], ['Tomatenblokjes', '1 blik'], ['Rijst', '250 g']], 'Lekker met een schepje yoghurt en verse koriander.'),
      dish('Pizza', 'img/gerechten/pizza.jpg', [['Pizzadeeg', '1 rol'], ['Tomatensaus', '1 pot'], ['Mozzarella', '2 bollen'], ['Basilicum', '']]),
      dish('Falafel', 'img/gerechten/falafel.jpg', [['Falafel', '1 pak'], ['Pitabroodjes', '4 stuks'], ['Hummus', '1 bak'], ['Tomaat', '2 stuks']]),
      dish('Salade', 'img/gerechten/salade.jpg', [['Sla', '1 krop'], ['Paprika', '1 stuk'], ['Wortel', '2 stuks'], ['Feta', '1 blok']])
    ],
    chores: [
      chore('s', 'Stofzuigen', 'week', 1, 'r'),
      chore('s', 'Badkamer', 'week', 4, 'b'),
      chore('s', 'Keuken', 'week', 5, 'a'),
      chore('s', 'Dweilen', 'week', 6, 'r'),
      chore('s', 'Ramen lappen', 'month', 5, 'b', 2),
      chore('s', 'Koelkast', 'month', 6, 'a', 3),
      chore('w', 'Bonte was', 'week', 0, 'b'),
      chore('w', 'Witte was', 'week', 3, 'a'),
      chore('w', 'Beddengoed', 'month', 6, 'b', 1),
      chore('w', 'Handdoeken', 'month', 5, 'a', 2),
      chore('b', 'Boodschappen doen', 'week', 2, 'b'),
      chore('b', 'Boodschappen doen', 'week', 5, 'a')
    ],
    entries: [],
    generated: {},
    shopping: []
  };
}

// ---------- Store ----------
let state = null;
const listeners = new Set();
let saveTimer = null;

export async function initStore() {
  state = (await load()) || seed();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  persist(state);
  return state;
}

export const getState = () => state;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function update(fn) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  listeners.forEach((l) => l(state));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => persist(state), 150);
}

export function replaceAll(newState) {
  state = newState;
  listeners.forEach((l) => l(state));
  persist(state);
}

export function exportJson() {
  return JSON.stringify(state);
}

// ---------- Vaste klussen omzetten naar planning ----------
export function choreMatches(c, k) {
  if (weekday(k) !== c.weekday) return false;
  if (c.freq === 'week') return true;
  const { n, last } = nthInMonth(k);
  return c.nth === 5 ? last : n === c.nth;
}

function missingFor(s, from, to) {
  const out = [];
  s.chores.forEach((c) => {
    const start = c.since > from ? c.since : from;
    eachDay(start, to, (k) => {
      if (choreMatches(c, k) && !s.generated[c.id + '|' + k]) out.push([c, k]);
    });
  });
  return out;
}

// Zorgt dat alle vaste klussen in deze periode in de planning staan.
export function ensureRange(from, to) {
  if (!missingFor(state, from, to).length) return;
  update((d) => {
    missingFor(d, from, to).forEach(([c, k]) => {
      d.generated[c.id + '|' + k] = 1;
      d.entries.push({ id: uid(), date: k, cat: c.cat, title: c.name, who: c.who === 'r' && !d.robot ? 'a' : c.who, done: false, choreId: c.id });
    });
  });
}

// ---------- Planning ----------
export function canRobot(s, title) {
  return !!s.robot && /stofzuig|dweil/i.test(title || '');
}

export function whoOptions(s, title) {
  return canRobot(s, title) ? ['a', 'b', 'r'] : ['a', 'b'];
}

export function nextWho(s, who, title) {
  const l = whoOptions(s, title);
  return l[(l.indexOf(who) + 1) % l.length];
}

export function entryTitle(s, e) {
  if (e.cat === 'k') {
    const dsh = s.dishes.find((x) => x.id === e.dishId);
    return dsh ? dsh.name : e.title;
  }
  return e.title;
}

function addIngredients(d, e) {
  const dsh = d.dishes.find((x) => x.id === e.dishId);
  if (!dsh || !dsh.autoShop) return;
  dsh.ingredients.filter((i) => i.name.trim()).forEach((i) => {
    d.shopping.push({ id: uid(), name: i.name + (i.amount ? ' (' + i.amount + ')' : ''), src: dsh.name, done: false, entryId: e.id });
  });
}

function removeIngredients(d, entryId) {
  d.shopping = d.shopping.filter((x) => x.entryId !== entryId || x.done);
}

export function saveEntry(data) {
  update((d) => {
    if (data.cat === 'k') {
      const dsh = d.dishes.find((x) => x.id === data.dishId);
      data.title = dsh ? dsh.name : data.title;
    }
    const old = data.id && d.entries.find((x) => x.id === data.id);
    if (old) {
      const dishChanged = old.cat !== data.cat || old.dishId !== data.dishId;
      if (dishChanged) removeIngredients(d, old.id);
      Object.assign(old, data);
      if (dishChanged && old.cat === 'k') addIngredients(d, old);
    } else {
      const e = { id: uid(), done: false, ...data };
      d.entries.push(e);
      if (e.cat === 'k') addIngredients(d, e);
    }
  });
}

export function deleteEntry(id) {
  update((d) => {
    removeIngredients(d, id);
    d.entries = d.entries.filter((x) => x.id !== id);
  });
}

export function patchEntry(id, patch) {
  update((d) => {
    const e = d.entries.find((x) => x.id === id);
    if (e) Object.assign(e, patch);
  });
}

// ---------- Vaste klussen ----------
export function saveChore(data) {
  update((d) => {
    const t = todayKey();
    let c = data.id && d.chores.find((x) => x.id === data.id);
    if (c) {
      // Toekomstige, nog niet gedane klussen opnieuw laten aanmaken met de nieuwe instellingen.
      d.entries = d.entries.filter((e) => {
        if (e.choreId === c.id && e.date >= t && !e.done) {
          delete d.generated[c.id + '|' + e.date];
          return false;
        }
        return true;
      });
      Object.keys(d.generated).forEach((k) => {
        const [cid, dk] = k.split('|');
        if (cid === c.id && dk >= t) delete d.generated[k];
      });
      Object.assign(c, data, { since: t > c.since ? t : c.since });
    } else {
      d.chores.push({ ...data, id: uid(), since: weekStart(t) });
    }
  });
}

export function deleteChore(id) {
  update((d) => {
    const t = todayKey();
    d.chores = d.chores.filter((c) => c.id !== id);
    d.entries = d.entries.filter((e) => !(e.choreId === id && e.date >= t && !e.done));
  });
}

// ---------- Gerechten ----------
export function saveDish(data) {
  let id = data.id;
  update((d) => {
    const old = id && d.dishes.find((x) => x.id === id);
    if (old) {
      Object.assign(old, data);
      d.entries.forEach((e) => { if (e.dishId === id) e.title = old.name; });
    } else {
      id = uid();
      d.dishes.push({ ...data, id });
    }
  });
  return id;
}

export function deleteDish(id) {
  update((d) => {
    d.dishes = d.dishes.filter((x) => x.id !== id);
  });
}

export function dishToShopping(id) {
  update((d) => {
    const dsh = d.dishes.find((x) => x.id === id);
    if (!dsh) return;
    dsh.ingredients.filter((i) => i.name.trim()).forEach((i) => {
      d.shopping.push({ id: uid(), name: i.name + (i.amount ? ' (' + i.amount + ')' : ''), src: dsh.name, done: false, entryId: null });
    });
  });
}

// ---------- Boodschappen ----------
export function addShopping(name) {
  if (!name.trim()) return;
  update((d) => { d.shopping.push({ id: uid(), name: name.trim(), src: '', done: false, entryId: null }); });
}

export function toggleShopping(id) {
  update((d) => {
    const x = d.shopping.find((i) => i.id === id);
    if (x) x.done = !x.done;
  });
}

export function removeShopping(id) {
  update((d) => { d.shopping = d.shopping.filter((i) => i.id !== id); });
}

export function clearDoneShopping() {
  update((d) => { d.shopping = d.shopping.filter((i) => !i.done); });
}

// ---------- Instellingen ----------
export function setPerson(key, patch) {
  update((d) => Object.assign(d.people[key], patch));
}

export function setRobot(on) {
  update((d) => {
    d.robot = on;
    if (!on) d.entries.forEach((e) => { if (e.who === 'r' && !e.done) e.who = 'a'; });
  });
}

export function validImport(obj) {
  return obj && typeof obj === 'object' && obj.people && Array.isArray(obj.dishes) && Array.isArray(obj.entries) && Array.isArray(obj.chores);
}

export { addDays };
