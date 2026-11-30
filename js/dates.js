// Datumhulpjes. Alles werkt met lokale datums als tekst 'JJJJ-MM-DD'.

export const DAY_NAMES = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
export const DAY_SHORT = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
export const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const MONTHS_SHORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export const NTH = ['', '1e', '2e', '3e', '4e', 'laatste'];

const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function fromKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayKey = () => toKey(new Date());

export function addDays(k, n) {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// 0 = maandag ... 6 = zondag
export const weekday = (k) => (fromKey(k).getDay() + 6) % 7;

export const weekStart = (k) => addDays(k, -weekday(k));

export const weekDays = (start) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

export function isoWeek(k) {
  const d = fromKey(k);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const jan4 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - jan4) / 86400000 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
}

export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();

export function monthRange(y, m) {
  return { from: toKey(new Date(y, m, 1)), to: toKey(new Date(y, m, daysInMonth(y, m))) };
}

// Welke "zoveelste" weekdag van de maand is deze datum (1-4) en is het de laatste?
export function nthInMonth(k) {
  const d = fromKey(k);
  return { n: Math.ceil(d.getDate() / 7), last: d.getDate() + 7 > daysInMonth(d.getFullYear(), d.getMonth()) };
}

export function shortDate(k) {
  const d = fromKey(k);
  return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
}

export function longDate(k) {
  const d = fromKey(k);
  return DAY_NAMES[weekday(k)] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
}

export function relDay(k) {
  const t = todayKey();
  if (k === t) return 'vandaag';
  if (k === addDays(t, -1)) return 'gisteren';
  if (k === addDays(t, 1)) return 'morgen';
  const diff = Math.round((fromKey(k) - fromKey(t)) / 86400000);
  if (diff < 0 && diff > -7) return DAY_NAMES[weekday(k)].toLowerCase();
  return shortDate(k);
}

export function eachDay(from, to, fn) {
  for (let k = from; k <= to; k = addDays(k, 1)) fn(k);
}
