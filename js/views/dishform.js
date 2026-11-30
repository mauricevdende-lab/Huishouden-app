import { html, useState, useRef } from '../vendor/preact-htm.js';
import { Icon, IC, DishImg, resizeImage, toast } from '../ui.js';
import { saveDish, deleteDish } from '../store.js';

export function DishForm({ s, id }) {
  const existing = id ? s.dishes.find((d) => d.id === id) : null;
  const [d, setD] = useState(() => existing
    ? structuredClone(existing)
    : { name: '', photo: '', note: '', autoShop: true, ingredients: [] });
  const [newIng, setNewIng] = useState('');
  const fileRef = useRef();
  const back = existing ? '#/gerecht/' + id : '#/koken';
  if (id && !existing) return html`<p>Dit gerecht bestaat niet meer. <a href="#/koken">Terug naar koken</a></p>`;

  const set = (patch) => setD((x) => ({ ...x, ...patch }));
  const setIng = (i, patch) => setD((x) => ({ ...x, ingredients: x.ingredients.map((g, j) => (j === i ? { ...g, ...patch } : g)) }));
  const addIng = () => {
    if (!newIng.trim()) return;
    setD((x) => ({ ...x, ingredients: [...x.ingredients, { name: newIng.trim(), amount: '' }] }));
    setNewIng('');
  };
  const onPhoto = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    try { set({ photo: await resizeImage(f) }); } catch (e) { toast(e.message); }
    ev.target.value = '';
  };
  const save = () => {
    if (!d.name.trim()) return;
    const clean = { ...d, name: d.name.trim(), ingredients: d.ingredients.filter((i) => i.name.trim()) };
    if (newIng.trim()) clean.ingredients.push({ name: newIng.trim(), amount: '' });
    const newId = saveDish(clean);
    location.hash = '#/gerecht/' + newId;
  };

  return html`
    <div class="row">
      <a class="iconbtn" href=${back} aria-label="Terug"><${Icon} d=${IC.left} /></a>
      <h1 class="h1" style="margin: 0; font-size: 24px">${existing ? 'Gerecht bewerken' : 'Nieuw gerecht'}</h1>
    </div>

    <label class="label" for="dname" style="margin-top: 28px">Naam</label>
    <input id="dname" class="input" value=${d.name} onInput=${(e) => set({ name: e.target.value })} placeholder="Bijv. Lasagne" autocomplete="off" />

    <span class="label">Foto</span>
    <div class="row" style="gap: 14px">
      ${d.photo
        ? html`<img src=${d.photo} alt="Huidige foto" style="flex: 0 0 88px; width: 88px; height: 88px; border-radius: 18px; object-fit: cover" />`
        : html`<button onClick=${() => fileRef.current.click()} aria-label="Foto toevoegen" style="flex: 0 0 88px; height: 88px; border-radius: 18px; border: 1.5px dashed rgba(255,197,58,0.6); background: rgba(255,197,58,0.08); color: var(--k); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 11px; font-weight: 700"><${Icon} d=${IC.camera} size=${24} />Toevoegen</button>`}
      <div class="stack">
        <button class="btn small" onClick=${() => fileRef.current.click()}>${d.photo ? 'Andere foto' : 'Foto kiezen of maken'}</button>
        ${d.photo && html`<button class="btn textonly small" style="justify-content: flex-start; padding: 0; color: var(--muted)" onClick=${() => set({ photo: '' })}>Foto weghalen</button>`}
      </div>
      <input ref=${fileRef} type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true" onChange=${onPhoto} />
    </div>

    <span class="label">Ingrediënten</span>
    <section class="list">
      ${d.ingredients.map((g, i) => html`
        <div class="ing-row">
          <input value=${g.name} aria-label="Ingrediënt" onInput=${(e) => setIng(i, { name: e.target.value })} />
          <input class="amount" value=${g.amount} aria-label=${'Hoeveelheid ' + g.name} placeholder="hoeveel" onInput=${(e) => setIng(i, { amount: e.target.value })} />
          <button class="check" aria-label=${'Verwijder ' + g.name} onClick=${() => setD((x) => ({ ...x, ingredients: x.ingredients.filter((_, j) => j !== i) }))} style="margin-right: -10px; color: var(--muted)"><${Icon} d=${IC.close} size=${16} sw=${2.2} /></button>
        </div>`)}
      <div class="ing-row">
        <span style="color: var(--k); display: inline-flex"><${Icon} d=${IC.plus} size=${16} sw=${2.4} /></span>
        <input value=${newIng} placeholder="Ingrediënt toevoegen" aria-label="Ingrediënt toevoegen" onInput=${(e) => setNewIng(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') addIng(); }} />
        ${newIng.trim() && html`<button class="btn small" style="min-height: 36px" onClick=${addIng}>Voeg toe</button>`}
      </div>
    </section>

    <label class="toggle-row">
      <input type="checkbox" checked=${d.autoShop} onChange=${(e) => set({ autoShop: e.target.checked })} />
      <span>Ingrediënten op de boodschappenlijst zetten als we dit inplannen</span>
    </label>

    <label class="label" for="dnote">Notitie of link naar recept</label>
    <textarea id="dnote" class="input" value=${d.note} onInput=${(e) => set({ note: e.target.value })} placeholder="Bijv. een link of een tip"></textarea>

    <button class="btn primary block" style="margin-top: 28px" disabled=${!d.name.trim()} onClick=${save}>${existing ? 'Wijzigingen opslaan' : 'Gerecht opslaan'}</button>
    ${existing && html`<button class="btn textonly danger block" onClick=${() => {
      if (confirm('"' + existing.name + '" verwijderen? Eerder geplande maaltijden blijven staan.')) { deleteDish(id); location.hash = '#/koken'; }
    }}>Gerecht verwijderen</button>`}
  `;
}
