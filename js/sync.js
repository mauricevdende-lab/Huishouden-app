// Samen gebruiken: inloggen en gegevens uitwisselen met Supabase.
//
// Werking:
// - Alles staat ook lokaal (store.js), dus de app werkt zonder internet.
// - Elke wijziging wordt vergeleken met de vorige stand; wat anders is gaat in een wachtrij (outbox).
// - De wachtrij wordt verstuurd zodra er verbinding is.
// - Wijzigingen van de ander komen live binnen en worden in de lokale stand verwerkt.

import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { getState, setChangeHook, applyRemote, replaceAll, idbGet, idbSet, occKey, cleanOldDefaults } from './store.js';

const META_KEY = 'sync-meta';
const KINDS = { dish: 'dishes', chore: 'chores', entry: 'entries', shop: 'shopping' };

let sb = null;
let meta = { mode: 'unset', householdId: null, code: null, slot: null, email: null };
let outbox = {}; // 'kind:id' -> { kind, id, data, deleted }
let snap = new Map();
let channel = null;
let flushing = false;
let flushTimer = null;
let status = { online: navigator.onLine, pending: 0, error: '', lastSync: null };
const listeners = new Set();

export const getMeta = () => meta;
export const getStatus = () => status;
export function onSyncChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { status.pending = Object.keys(outbox).length; listeners.forEach((l) => l({ meta, status })); }

function client() {
  if (!sb) {
    if (!window.supabase) throw new Error('Supabase kon niet laden. Controleer je internet.');
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'huishouden-auth' }
    });
  }
  return sb;
}

async function saveMeta() {
  try { await idbSet(META_KEY, { meta, outbox }); } catch (e) { /* niets */ }
}

// ---------- Vergelijken ----------
function settingsOf(s) { return { people: s.people, robot: !!s.robot, flags: s.flags || {} }; }

function snapshot(s) {
  const m = new Map();
  Object.entries(KINDS).forEach(([kind, key]) => {
    (s[key] || []).forEach((x) => m.set(kind + ':' + x.id, JSON.stringify(x)));
  });
  m.set('settings:main', JSON.stringify(settingsOf(s)));
  return m;
}

function onLocalChange() {
  if (meta.mode !== 'shared' || !meta.householdId) return;
  const next = snapshot(getState());
  next.forEach((json, key) => {
    if (snap.get(key) !== json) {
      const [kind, ...rest] = key.split(':');
      outbox[key] = { kind, id: rest.join(':'), data: JSON.parse(json), deleted: false };
    }
  });
  snap.forEach((json, key) => {
    if (!next.has(key)) {
      const [kind, ...rest] = key.split(':');
      outbox[key] = { kind, id: rest.join(':'), data: JSON.parse(json), deleted: true };
    }
  });
  snap = next;
  saveMeta();
  emit();
  scheduleFlush(300);
}

// ---------- Ontvangen ----------
function applyRow(d, r) {
  if (r.kind === 'settings') {
    if (!r.deleted && r.data) { d.people = r.data.people || d.people; d.robot = !!r.data.robot; d.flags = r.data.flags || {}; }
    return;
  }
  const key = KINDS[r.kind];
  if (!key) return;
  const list = d[key];
  const i = list.findIndex((x) => x.id === r.id);
  if (r.deleted) {
    if (i >= 0) list.splice(i, 1);
    if (r.kind === 'entry' && r.data && r.data.choreId) {
      const k = occKey(r.data.choreId, r.data.rev, r.data.orig || r.data.date);
      if (!d.tomb.includes(k)) d.tomb.push(k);
    }
  } else if (r.data) {
    if (i >= 0) list[i] = r.data; else list.push(r.data);
  }
}

function sortState(d) {
  d.dishes.sort((a, b) => a.name.localeCompare(b.name, 'nl'));
  d.shopping.sort((a, b) => (a.t || 0) - (b.t || 0));
}

function stateFromRows(rows) {
  const base = getState();
  const d = { ...structuredClone(base), dishes: [], chores: [], entries: [], shopping: [], tomb: [], generated: {}, flags: {} };
  rows.forEach((r) => applyRow(d, r));
  Object.values(outbox).forEach((r) => applyRow(d, r)); // eigen wijzigingen die nog niet verstuurd zijn
  sortState(d);
  return d;
}

async function fetchAll() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client().from('items').select('kind,id,data,deleted').eq('household_id', meta.householdId).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

export async function pullAll() {
  if (meta.mode !== 'shared' || !meta.householdId) return;
  try {
    const rows = await fetchAll();
    replaceAll(stateFromRows(rows));
    snap = snapshot(getState());
    Object.keys(outbox).forEach((k) => snap.delete(k)); // nog te versturen
    cleanOldDefaults(); // eenmalig per huishouden; wordt via de wachtrij gedeeld
    status.error = '';
    status.lastSync = new Date();
  } catch (e) {
    status.error = 'Ophalen mislukt';
    console.warn(e);
  }
  emit();
}

function subscribe() {
  if (channel) client().removeChannel(channel);
  channel = client()
    .channel('items-' + meta.householdId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: 'household_id=eq.' + meta.householdId }, async (payload) => {
      let r = payload.new && payload.new.kind ? payload.new : null;
      if (!r) return;
      const key = r.kind + ':' + r.id;
      if (outbox[key]) return; // onze eigen nieuwere wijziging staat nog klaar
      if (r.data === undefined || r.data === null) {
        // Grote rijen (bijv. met foto) komen soms zonder inhoud binnen: los ophalen.
        const { data } = await client().from('items').select('kind,id,data,deleted').eq('household_id', meta.householdId).eq('kind', r.kind).eq('id', r.id).maybeSingle();
        if (!data) return;
        r = data;
      }
      applyRemote((d) => { applyRow(d, r); sortState(d); });
      snap = snapshot(getState());
      Object.keys(outbox).forEach((k) => snap.delete(k));
      status.lastSync = new Date();
      emit();
    })
    .subscribe((st) => {
      if (st === 'SUBSCRIBED') pullAll();
    });
}

// ---------- Versturen ----------
function scheduleFlush(ms) {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, ms);
}

export async function flush() {
  if (flushing || meta.mode !== 'shared' || !meta.householdId) return;
  const keys = Object.keys(outbox);
  if (!keys.length) return;
  if (!navigator.onLine) { status.online = false; emit(); return; }
  flushing = true;
  try {
    for (let i = 0; i < keys.length; i += 50) {
      const batch = keys.slice(i, i + 50).map((k) => [k, outbox[k]]).filter(([, r]) => r);
      const rows = batch.map(([, r]) => ({ household_id: meta.householdId, kind: r.kind, id: r.id, data: r.data, deleted: r.deleted, updated_at: new Date().toISOString() }));
      const { error } = await client().from('items').upsert(rows);
      if (error) throw error;
      batch.forEach(([k, r]) => { if (outbox[k] === r) delete outbox[k]; });
    }
    status.error = '';
    status.lastSync = new Date();
  } catch (e) {
    console.warn('Versturen mislukt', e);
    status.error = 'Versturen mislukt, probeert opnieuw';
  } finally {
    flushing = false;
    saveMeta();
    emit();
    if (Object.keys(outbox).length) scheduleFlush(status.error ? 8000 : 500);
  }
}

// ---------- Account en huishouden ----------
const MESSAGES = [
  [/invalid login credentials/i, 'E-mailadres of wachtwoord klopt niet.'],
  [/already registered|already been registered|user_already_exists/i, 'Er bestaat al een account met dit e-mailadres. Log in.'],
  [/email not confirmed/i, 'Je e-mailadres is nog niet bevestigd. Klik op de link in de mail van Supabase.'],
  [/password should be at least|weak_password|password.*(6|characters)/i, 'Kies een wachtwoord van minstens 6 tekens.'],
  [/invalid email|unable to validate email|email_address_invalid/i, 'Dit e-mailadres klopt niet.'],
  [/rate limit|too many/i, 'Te veel pogingen. Wacht even en probeer het opnieuw.'],
  [/code_not_found/i, 'Deze code bestaat niet. Controleer de code.'],
  [/household_full/i, 'Dit huishouden heeft al twee personen.'],
  [/failed to fetch|network|load failed/i, 'Geen verbinding. Controleer je internet.'],
  [/could not find the function|schema cache/i, 'De database is nog niet ingesteld (schema.sql).']
];
export function niceError(e) {
  const msg = (e && (e.message || e.error_description || e.code)) || String(e);
  const hit = MESSAGES.find(([re]) => re.test(msg));
  return hit ? hit[1] : 'Er ging iets mis: ' + msg;
}

export async function getSession() {
  try {
    const { data } = await client().auth.getSession();
    return data.session;
  } catch (e) {
    return null;
  }
}

export async function signIn(email, password) {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw error;
  meta.email = data.user.email;
  return data.session;
}

export async function signUp(email, password) {
  const { data, error } = await client().auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  if (!data.session) return { needsConfirm: true };
  meta.email = data.user.email;
  return { session: data.session };
}

export async function findHousehold() {
  const { data, error } = await client().rpc('my_household');
  if (error) throw error;
  return data;
}

function startShared(h) {
  meta.mode = 'shared';
  meta.householdId = h.id;
  meta.code = h.invite_code;
  meta.slot = h.slot;
  meta.onboarding = true; // account-schermen blijven open tot de gebruiker verder gaat
}

// Nieuw huishouden: alles wat nu op deze telefoon staat gaat mee.
export async function createHousehold() {
  const { data, error } = await client().rpc('create_household', { p_name: 'Ons huishouden' });
  if (error) throw error;
  startShared(data);
  snap = new Map(); // alles is nieuw voor de database
  onLocalChange();
  await saveMeta();
  await flush();
  subscribe();
  return data;
}

// Bestaand huishouden: de gegevens van het huishouden vervangen die op deze telefoon.
export async function joinHousehold(code) {
  const fn = code ? client().rpc('join_household', { p_code: code.trim() }) : client().rpc('my_household');
  const { data, error } = await fn;
  if (error) throw error;
  if (!data) throw new Error('code_not_found');
  startShared(data);
  outbox = {};
  await saveMeta();
  const rows = await fetchAll();
  const fresh = stateFromRows(rows);
  if (!rows.length) {
    // Leeg huishouden (bijv. net aangemaakt zonder gegevens): onze gegevens meesturen.
    snap = new Map();
    onLocalChange();
  } else {
    replaceAll(fresh);
    snap = snapshot(getState());
  }
  status.lastSync = new Date();
  meta.onboarding = false;
  await saveMeta();
  emit();
  subscribe();
  return data;
}

export async function useLocalOnly() {
  meta.mode = 'local';
  await saveMeta();
  emit();
}

export async function startOver() {
  meta.mode = 'unset';
  await saveMeta();
  emit();
}

export async function signOut() {
  await flush();
  try { if (channel) client().removeChannel(channel); } catch (e) { /* niets */ }
  channel = null;
  try { await client().auth.signOut(); } catch (e) { /* niets */ }
  meta = { mode: 'unset', householdId: null, code: null, slot: null, email: null };
  outbox = {};
  await saveMeta();
  emit();
}

// ---------- Opstarten ----------
export async function initSync() {
  try {
    const saved = await idbGet(META_KEY);
    if (saved) { meta = { ...meta, ...saved.meta }; outbox = saved.outbox || {}; }
  } catch (e) { /* niets */ }
  snap = snapshot(getState());
  Object.keys(outbox).forEach((k) => snap.delete(k));
  setChangeHook(onLocalChange);

  window.addEventListener('online', () => { status.online = true; emit(); flush(); pullAll(); });
  window.addEventListener('offline', () => { status.online = false; emit(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && meta.mode === 'shared') { flush(); pullAll(); }
  });

  if (meta.mode === 'shared' && meta.householdId) {
    const session = await getSession();
    if (session) {
      meta.email = session.user.email;
      subscribe();
      flush();
    } else {
      meta.needsLogin = true;
    }
  }
  emit();
}

export async function afterLogin() {
  meta.needsLogin = false;
  meta.onboarding = false;
  saveMeta();
  if (meta.mode === 'shared' && meta.householdId) {
    subscribe();
    flush();
  }
  emit();
}
