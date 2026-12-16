// Uitschuifvensters om iets in te plannen of een vaste klus in te stellen.
import { html, useState } from './vendor/preact-htm.js';
import { Sheet, Icon, IC, CAT, Avatar, person, DishImg } from './ui.js';
import { saveEntry, deleteEntry, whoOptions, saveChore, deleteChore } from './store.js';
import { DAY_SHORT, DAY_NAMES, NTH, weekStart, weekDays, addDays, shortDate, fromKey } from './dates.js';

const SUGGEST = {
  s: ['Stofzuigen', 'Dweilen', 'Badkamer', 'Keuken', 'Toilet', 'Stoffen', 'Ramen lappen'],
  w: ['Bonte was', 'Witte was', 'Beddengoed', 'Handdoeken', 'Was opvouwen', 'Strijken'],
  b: ['Boodschappen doen']
};

function WhoPicker({ s, value, title, onChange }) {
  const opts = whoOptions(s, title);
  return html`
    <div class="seg" role="radiogroup" aria-label="Wie">
      ${opts.map((k) => {
        const p = person(s, k);
        return html`<button role="radio" aria-checked=${value === k ? 'true' : 'false'} aria-pressed=${value === k ? 'true' : 'false'} onClick=${() => onChange(k)}><${Avatar} p=${p} size=${26} />${p.name}</button>`;
      })}
    </div>`;
}

export function EntrySheet({ s, entry, lockCat, onClose, onSaved }) {
  const [e, setE] = useState({ who: 'a', ...entry });
  const [ws, setWs] = useState(weekStart(entry.date));
  const set = (patch) => setE((x) => {
    const n = { ...x, ...patch };
    if (!whoOptions(s, n.cat === 'k' ? '' : n.title).includes(n.who)) n.who = 'a';
    return n;
  });
  const isNew = !e.id;
  const valid = e.cat === 'k' ? !!e.dishId : !!(e.title || '').trim();
  const suggestions = e.cat === 'k' ? [] : Array.from(new Set([...s.chores.filter((c) => c.cat === e.cat).map((c) => c.name), ...SUGGEST[e.cat]]));
  const title = lockCat ? (isNew ? 'Wat eten we?' : 'Avondeten aanpassen') : (isNew ? 'Inplannen' : 'Aanpassen');

  const save = () => {
    if (!valid) return;
    const data = { ...e, title: (e.title || '').trim() };
    if (data.cat !== 'k') delete data.dishId;
    saveEntry(data);
    onSaved && onSaved(data);
    onClose();
  };

  return html`
    <${Sheet} title=${title} onClose=${onClose}>
      ${!lockCat && html`
        <span class="label">Soort</span>
        <div class="pills">
          ${Object.keys(CAT).map((k) => html`
            <button class="pill" aria-pressed=${e.cat === k ? 'true' : 'false'} style=${e.cat === k ? { background: CAT[k].color, borderColor: CAT[k].color } : null}
              onClick=${() => set({ cat: k, title: k === 'k' ? '' : (SUGGEST[k][0]), dishId: k === 'k' ? e.dishId : undefined })}>${CAT[k].label}</button>`)}
        </div>`}

      ${e.cat === 'k' ? html`
        <span class="label">Gerecht</span>
        ${s.dishes.length ? html`
          <div class="pick-grid">
            ${s.dishes.map((d) => html`
              <button aria-pressed=${e.dishId === d.id ? 'true' : 'false'} onClick=${() => set({ dishId: d.id })}>
                <${DishImg} dish=${d} cls="" /><span>${d.name}</span>
              </button>`)}
          </div>` : html`<p class="muted">Je hebt nog geen gerechten.</p>`}
        <a class="btn textonly" href="#/gerecht/nieuw" style="color: var(--k); padding: 0" onClick=${onClose}><${Icon} d=${IC.plus} size=${16} sw=${2.4} />Nieuw gerecht toevoegen</a>
      ` : html`
        <label class="label" for="wat">Wat</label>
        <input id="wat" class="input" value=${e.title || ''} onInput=${(ev) => set({ title: ev.target.value })} placeholder="Bijv. Stofzuigen" autocomplete="off" />
        <div class="pills" style="margin-top: 8px">
          ${suggestions.map((t) => html`<button class="pill" aria-pressed=${e.title === t ? 'true' : 'false'} onClick=${() => set({ title: t })}>${t}</button>`)}
        </div>`}

      <div class="row" style="justify-content: space-between; margin: 20px 0 8px">
        <span style="font-size: 13px; font-weight: 700">Dag</span>
        <span class="row" style="gap: 4px">
          <button class="iconbtn" style="width: 36px; height: 36px; flex-basis: 36px" aria-label="Vorige week" onClick=${() => setWs(addDays(ws, -7))}><${Icon} d=${IC.left} size=${14} /></button>
          <span class="small muted">week van ${shortDate(ws)}</span>
          <button class="iconbtn" style="width: 36px; height: 36px; flex-basis: 36px" aria-label="Volgende week" onClick=${() => setWs(addDays(ws, 7))}><${Icon} d=${IC.right} size=${14} /></button>
        </span>
      </div>
      <div class="seg" style="border-radius: 14px">
        ${weekDays(ws).map((k, i) => html`
          <button aria-pressed=${e.date === k ? 'true' : 'false'} aria-label=${DAY_NAMES[i] + ' ' + shortDate(k)} onClick=${() => set({ date: k })} style="border-radius: 10px; flex-direction: column; gap: 0; font-size: 12px; padding: 0">
            ${DAY_SHORT[i]}<small style="font-weight: 400; font-size: 10px">${fromKey(k).getDate()}</small>
          </button>`)}
      </div>

      <span class="label">Wie</span>
      <${WhoPicker} s=${s} value=${e.who} title=${e.cat === 'k' ? '' : e.title} onChange=${(who) => set({ who })} />

      <button class="btn primary block" style="margin-top: 24px" disabled=${!valid} onClick=${save}>${isNew ? 'Inplannen' : 'Opslaan'}</button>
      ${!isNew && html`<button class="btn textonly danger block" onClick=${() => { deleteEntry(e.id); onClose(); }}>Verwijderen</button>`}
    <//>`;
}

export function ChoreSheet({ s, chore, onClose }) {
  const [c, setC] = useState({ cat: 's', freq: 'week', weekday: 0, nth: 1, who: 'a', name: '', ...chore });
  const set = (patch) => setC((x) => {
    const n = { ...x, ...patch };
    if (!whoOptions(s, n.name).includes(n.who)) n.who = 'a';
    return n;
  });
  const isNew = !c.id;
  const valid = !!c.name.trim();
  return html`
    <${Sheet} title=${isNew ? 'Vaste taak toevoegen' : 'Vaste taak aanpassen'} onClose=${onClose}>
      <span class="label">Soort</span>
      <div class="pills">
        ${['s', 'w', 'b'].map((k) => html`
          <button class="pill" aria-pressed=${c.cat === k ? 'true' : 'false'} style=${c.cat === k ? { background: CAT[k].color, borderColor: CAT[k].color } : null}
            onClick=${() => set({ cat: k, name: c.cat === k ? c.name : '' })}>${CAT[k].label}</button>`)}
      </div>

      <label class="label" for="cname">Naam</label>
      <input id="cname" class="input" value=${c.name} onInput=${(ev) => set({ name: ev.target.value })} placeholder="Bijv. Badkamer" autocomplete="off" />
      <div class="pills" style="margin-top: 8px">
        ${SUGGEST[c.cat].filter((t) => !s.chores.some((x) => x.name === t && x.cat === c.cat)).slice(0, 5).map((t) => html`<button class="pill" onClick=${() => set({ name: t })}>${t}</button>`)}
      </div>

      <span class="label">Hoe vaak</span>
      <div class="seg">
        <button aria-pressed=${c.freq === 'week' ? 'true' : 'false'} onClick=${() => set({ freq: 'week' })}>Elke week</button>
        <button aria-pressed=${c.freq === 'month' ? 'true' : 'false'} onClick=${() => set({ freq: 'month' })}>Elke maand</button>
      </div>

      ${c.freq === 'month' && html`
        <span class="label">Welke week van de maand</span>
        <div class="seg">
          ${[1, 2, 3, 4, 5].map((n) => html`<button aria-pressed=${c.nth === n ? 'true' : 'false'} onClick=${() => set({ nth: n })} style="font-size: 13px">${NTH[n]}</button>`)}
        </div>`}

      <span class="label">Dag</span>
      <div class="seg" style="border-radius: 14px">
        ${DAY_SHORT.map((l, i) => html`<button aria-pressed=${c.weekday === i ? 'true' : 'false'} aria-label=${DAY_NAMES[i]} onClick=${() => set({ weekday: i })} style="border-radius: 10px; padding: 0; font-size: 13px">${l}</button>`)}
      </div>

      <span class="label">Wie doet het meestal</span>
      <${WhoPicker} s=${s} value=${c.who} title=${c.name} onChange=${(who) => set({ who })} />
      <p class="small muted" style="margin: 10px 0 0">Per keer kun je dit in de planning nog aanpassen.</p>

      <button class="btn primary block" style="margin-top: 24px" disabled=${!valid} onClick=${() => { saveChore({ ...c, name: c.name.trim() }); onClose(); }}>${isNew ? 'Toevoegen' : 'Opslaan'}</button>
      ${!isNew && html`<button class="btn textonly danger block" onClick=${() => { if (confirm('Deze vaste taak verwijderen? Wat al gedaan is blijft bewaard.')) { deleteChore(c.id); onClose(); } }}>Vaste taak verwijderen</button>`}
    <//>`;
}

export function choreRule(c) {
  if (c.freq === 'week') return 'Elke ' + DAY_NAMES[c.weekday].toLowerCase();
  return (c.nth === 5 ? 'Laatste ' : NTH[c.nth] + ' ') + DAY_NAMES[c.weekday].toLowerCase() + ' van de maand';
}
