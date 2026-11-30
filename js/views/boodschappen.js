import { html, useState, useEffect } from '../vendor/preact-htm.js';
import { Icon, IC, PersonChip, Check } from '../ui.js';
import { ensureRange, patchEntry, nextWho, addShopping, toggleShopping, removeShopping, clearDoneShopping } from '../store.js';
import { todayKey, weekStart, addDays, isoWeek, longDate } from '../dates.js';
import { EntrySheet } from '../sheets.js';

export function BoodschappenView({ s }) {
  const today = todayKey();
  const ws = weekStart(today), we = addDays(ws, 6);
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(null);
  useEffect(() => ensureRange(ws, we), [s.chores]);

  const trips = s.entries.filter((e) => e.cat === 'b' && e.date >= ws && e.date <= we).sort((a, b) => (a.date < b.date ? -1 : 1));
  const fromDishes = s.shopping.filter((i) => i.src);
  const other = s.shopping.filter((i) => !i.src);
  const doneCount = s.shopping.filter((i) => i.done).length;
  const add = (ev) => { ev.preventDefault(); addShopping(text); setText(''); };

  const group = (title, items) => items.length > 0 && html`
    <h2 class="section-title"><span>${title}</span><span>${items.length} items</span></h2>
    <section class="list">
      ${items.map((i) => html`
        <div class=${'item' + (i.done ? ' done' : '')} key=${i.id} style="min-height: 52px">
          <${Check} on=${i.done} accent="#ff9a62" label=${i.name} onClick=${() => toggleShopping(i.id)} />
          <span class="item-text" style="cursor: pointer" onClick=${() => toggleShopping(i.id)}>
            <span class="item-title" style="font-weight: 600; white-space: normal">${i.name}</span>
            ${i.src && html`<span class="item-sub">${i.src}</span>`}
          </span>
          <button class="check" aria-label=${'Verwijder ' + i.name} onClick=${() => removeShopping(i.id)} style="color: var(--muted); margin-right: -10px"><${Icon} d=${IC.close} size=${16} sw=${2.2} /></button>
        </div>`)}
    </section>`;

  return html`
    <p class="eyebrow">Week ${isoWeek(today)}</p>
    <h1 class="h1">Boodschappen</h1>

    <div class="grid2" style="margin-top: 20px">
      ${trips.map((e) => html`
        <div class="stat" style="background: rgba(255,154,98,0.12); border-color: rgba(255,154,98,0.28)" key=${e.id}>
          <button style="border: 0; background: none; padding: 0; text-align: left; width: 100%" onClick=${() => setSheet(e)} aria-label=${'Boodschappendag ' + longDate(e.date) + ' aanpassen'}>
            <div class="small" style="color: var(--b); font-weight: 700">Boodschappendag${e.done ? ' · gedaan' : ''}</div>
            <div style="margin-top: 6px; font-family: var(--display); font-size: 17px; text-transform: capitalize">${longDate(e.date).replace(/ \S+$/, '')}</div>
          </button>
          <div style="margin-top: 10px"><${PersonChip} s=${s} who=${e.who} what="Boodschappen" onClick=${() => patchEntry(e.id, { who: nextWho(s, e.who, '') })} /></div>
        </div>`)}
      <button class="btn dashed" style="min-height: 120px; border-radius: 20px; flex-direction: column" onClick=${() => setSheet({ date: today, cat: 'b', who: 'a', title: 'Boodschappen doen' })}>
        <${Icon} d=${IC.plus} size=${20} sw=${2.4} />Boodschappendag
      </button>
    </div>

    <form class="addbar" style="margin-top: 16px" onSubmit=${add}>
      <label for="item" class="sr-only">Iets toevoegen</label>
      <input id="item" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="Iets toevoegen…" autocomplete="off" enterkeyhint="done" />
      <button type="submit" aria-label="Toevoegen" style="background: var(--b)"><${Icon} d=${IC.plus} size=${18} sw=${2.4} /></button>
    </form>

    ${s.shopping.length === 0 && html`<p class="muted" style="margin-top: 24px; text-align: center">De lijst is leeg. Plan een gerecht in of voeg hierboven iets toe.</p>`}
    ${group('Voor de gerechten', fromDishes)}
    ${group('Overig', other)}

    ${doneCount > 0 && html`<button class="btn dashed block" style="margin-top: 16px" onClick=${clearDoneShopping}>${doneCount} afgevinkte ${doneCount === 1 ? 'item' : 'items'} wissen</button>`}

    ${sheet && html`<${EntrySheet} s=${s} entry=${sheet} onClose=${() => setSheet(null)} />`}
  `;
}
