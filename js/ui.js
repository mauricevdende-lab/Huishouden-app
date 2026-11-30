// Gedeelde onderdelen: iconen, personen, knoppen, menu en het uitschuifvenster.
import { html, useEffect, useState } from './vendor/preact-htm.js';

export const IC = {
  week: 'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3 10h18M8 3v4M16 3v4',
  k: 'M4 10h16v4a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM2 10h2M20 10h2M9 7V5M15 7V5',
  s: 'M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8zM18 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  w: 'M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM12 8.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9zM8 6h.01M11 6h3',
  b: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  robot: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16zM8 9h8M12 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12l5 5 9-10',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10.5a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
  warn: 'M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  repeat: 'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'
};

export const CAT = {
  k: { label: 'Koken', color: '#ffc53a', icon: IC.k },
  s: { label: 'Schoonmaken', color: '#44f4b3', icon: IC.s },
  w: { label: 'Was', color: '#8f8dff', icon: IC.w },
  b: { label: 'Boodschappen', color: '#ff9a62', icon: IC.b }
};

export const COLORS = [['#7cc4ff', 'Blauw'], ['#ff9ecb', 'Roze'], ['#44f4b3', 'Mint'], ['#ffc53a', 'Geel'], ['#8f8dff', 'Paars'], ['#ff9a62', 'Oranje'], ['#b8e986', 'Groen'], ['#f4f1ea', 'Wit']];

export const Icon = ({ d, size = 18, sw = 2, style }) => html`
  <svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style=${style}><path d=${d} /></svg>`;

export function person(s, who) {
  if (who === 'r') return { name: 'Robot', color: '#c7cfdb', initial: '', robot: true };
  const p = s.people[who] || s.people.a;
  return { name: p.name, color: p.color, initial: (p.name.trim()[0] || '?').toUpperCase() };
}

export const Avatar = ({ p, size = 30 }) => html`
  <span class="avatar" aria-hidden="true" style=${{ width: size + 'px', height: size + 'px', background: p.color, fontSize: Math.round(size * 0.44) + 'px' }}>
    ${p.robot ? html`<${Icon} d=${IC.robot} size=${Math.round(size * 0.56)} sw=${2.2} />` : p.initial}
  </span>`;

export const PersonChip = ({ s, who, onClick, what }) => {
  const p = person(s, who);
  return html`<button class="chip" onClick=${onClick} aria-label=${(what ? what + ': ' : '') + p.name + '. Tik om te wisselen'}><${Avatar} p=${p} />${p.name}</button>`;
};

export const CatTile = ({ cat }) => html`<span class="tile" style=${{ background: CAT[cat].color }} aria-hidden="true"><${Icon} d=${CAT[cat].icon} /></span>`;

export const DishImg = ({ dish, cls = 'thumb' }) =>
  dish && dish.photo
    ? html`<img class=${cls} src=${dish.photo} alt="" loading="lazy" />`
    : html`<span class=${cls + ' ph-letter'} aria-hidden="true">${dish ? (dish.name.trim()[0] || '?').toUpperCase() : '?'}</span>`;

export function Check({ on, onClick, label, accent }) {
  return html`<button class="check" role="checkbox" aria-checked=${on ? 'true' : 'false'} aria-label=${label} onClick=${onClick} style=${accent ? { '--accent': accent } : null}>
    <span><${Icon} d=${IC.check} size=${14} sw=${3.5} /></span>
  </button>`;
}

const NAV = [
  ['#/week', 'Week', IC.week, ['week', 'maand']],
  ['#/koken', 'Koken', IC.k, ['koken', 'gerecht']],
  ['#/schoonmaken', 'Schoonmaak', IC.s, ['schoonmaken']],
  ['#/was', 'Was', IC.w, ['was']],
  ['#/boodschappen', 'Boodschap', IC.b, ['boodschappen']]
];

export const Nav = ({ route }) => html`
  <nav class="nav" aria-label="Hoofdmenu">
    ${NAV.map(([href, label, icon, keys]) => html`
      <a href=${href} aria-current=${keys.includes(route) ? 'page' : null}><${Icon} d=${icon} size=${22} sw=${1.9} />${label}</a>`)}
  </nav>`;

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
  return html`
    <div class="sheet-wrap">
      <button class="sheet-backdrop" aria-label="Sluiten" onClick=${onClose}></button>
      <div class="sheet" role="dialog" aria-modal="true" aria-label=${title}>
        <span class="handle" aria-hidden="true"></span>
        <div class="row" style="margin-top: 12px; justify-content: space-between">
          <h2 class="h2">${title}</h2>
          <button class="iconbtn" aria-label="Sluiten" onClick=${onClose}><${Icon} d=${IC.close} size=${16} sw=${2.4} /></button>
        </div>
        ${children}
      </div>
    </div>`;
}

// Kleine melding onderaan
let toastSetter = null;
export function toast(msg) { if (toastSetter) toastSetter(msg); }
export function Toast() {
  const [msg, setMsg] = useState('');
  useEffect(() => { toastSetter = setMsg; }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return msg ? html`<div class="toast" role="status">${msg}</div>` : null;
}

// Foto verkleinen zodat hij weinig ruimte inneemt
export function resizeImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto kon niet worden gelezen')); };
    img.src = url;
  });
}
