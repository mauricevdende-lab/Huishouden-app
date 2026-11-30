import { html, useState, useEffect } from '../vendor/preact-htm.js';
import { Icon, IC, PersonChip, DishImg, toast } from '../ui.js';
import { patchEntry, nextWho, entryTitle, dishToShopping } from '../store.js';
import { todayKey, weekStart, weekDays, addDays, isoWeek, DAY_SHORT, fromKey, monthRange, relDay } from '../dates.js';
import { EntrySheet } from '../sheets.js';

export function KokenView({ s }) {
  const today = todayKey();
  const [ws, setWs] = useState(weekStart(today));
  const [sheet, setSheet] = useState(null);
  const days = weekDays(ws);
  const dinners = s.entries.filter((e) => e.cat === 'k' && e.date >= ws && e.date <= days[6]);
  const planned = days.filter((k) => dinners.some((e) => e.date === k)).length;
  const t = fromKey(today);
  const { from, to } = monthRange(t.getFullYear(), t.getMonth());
  const timesThisMonth = (id) => s.entries.filter((e) => e.dishId === id && e.date >= from && e.date <= to).length;

  return html`
    <div class="between">
      <div>
        <p class="eyebrow">Week ${isoWeek(ws)}</p>
        <h1 class="h1">Koken</h1>
      </div>
      <div class="row" style="gap: 8px">
        <button class="iconbtn" aria-label="Vorige week" onClick=${() => setWs(addDays(ws, -7))}><${Icon} d=${IC.left} /></button>
        <button class="iconbtn" aria-label="Volgende week" onClick=${() => setWs(addDays(ws, 7))}><${Icon} d=${IC.right} /></button>
      </div>
    </div>
    <p class="sub">${planned} van 7 avonden gepland</p>

    <section class="list" style="margin-top: 20px">
      ${days.map((k, i) => {
        const its = dinners.filter((e) => e.date === k);
        const dayBox = html`<span class=${'daybox' + (k === today ? ' today' : '')}><small>${DAY_SHORT[i].toUpperCase()}</small><b>${fromKey(k).getDate()}</b></span>`;
        if (!its.length) {
          return html`
            <div class="item" style="min-height: 68px" key=${k}>
              ${dayBox}
              <button class="add-dashed" style="min-height: 48px" onClick=${() => setSheet({ date: k, cat: 'k', who: 'a' })}>
                <span class="tile" style="width: 36px; height: 36px; flex-basis: 36px"><${Icon} d=${IC.plus} size=${16} sw=${2.4} /></span>
                <b style="font-size: 14px">Nog kiezen</b>
              </button>
            </div>`;
        }
        return its.map((e, j) => {
          const dish = s.dishes.find((d) => d.id === e.dishId);
          const name = entryTitle(s, e);
          return html`
            <div class="item" style="min-height: 68px" key=${e.id}>
              ${j === 0 ? dayBox : html`<span style="flex: 0 0 42px"></span>`}
              <button class="item-main" onClick=${() => setSheet(e)} aria-label=${name + ' aanpassen'}>
                <${DishImg} dish=${dish || { name }} cls="thumb" />
                <span class="item-text"><span class="item-title">${name}</span></span>
              </button>
              <${PersonChip} s=${s} who=${e.who} what="Kok" onClick=${() => patchEntry(e.id, { who: nextWho(s, e.who, '') })} />
            </div>`;
        });
      })}
    </section>

    <div class="row" style="justify-content: space-between; margin-top: 28px">
      <h2 class="h2">Onze gerechten</h2>
      <span class="muted" style="font-size: 13px">${s.dishes.length} gerechten</span>
    </div>
    <div class="dish-grid">
      ${s.dishes.map((d) => html`
        <a class="dish" href=${'#/gerecht/' + d.id} key=${d.id}>
          <${DishImg} dish=${d} cls="" />
          <b>${d.name}</b>
          <small>${timesThisMonth(d.id)}× deze maand</small>
        </a>`)}
      <a class="dish" href="#/gerecht/nieuw">
        <span class="ph"><${Icon} d=${IC.plus} size=${24} sw=${2.2} /></span>
        <b>Nieuw gerecht</b>
      </a>
    </div>

    ${sheet && html`<${EntrySheet} s=${s} entry=${sheet} lockCat=${true} onClose=${() => setSheet(null)} />`}
  `;
}

export function DishDetail({ s, id }) {
  const dish = s.dishes.find((d) => d.id === id);
  const [sheet, setSheet] = useState(null);
  if (!dish) return html`<p>Dit gerecht bestaat niet meer. <a href="#/koken">Terug naar koken</a></p>`;
  const today = todayKey();
  const t = fromKey(today);
  const { from, to } = monthRange(t.getFullYear(), t.getMonth());
  const n = s.entries.filter((e) => e.dishId === id && e.date >= from && e.date <= to).length;
  const last = s.entries.filter((e) => e.dishId === id && e.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const nextOpen = weekDays(weekStart(today)).find((k) => k >= today && !s.entries.some((e) => e.cat === 'k' && e.date === k)) || today;
  const lastP = last && (last.who === 'r' ? null : s.people[last.who]);
  const note = (dish.note || '').trim();
  const isUrl = /^https?:\/\/\S+$/.test(note);

  return html`
    <div class="hero">
      <${DishImg} dish=${dish} cls="" />
      <div class="bar">
        <a class="iconbtn" href="#/koken" aria-label="Terug"><${Icon} d=${IC.left} /></a>
        <a class="btn small" href=${'#/gerecht/' + id + '/bewerken'}><${Icon} d=${IC.edit} size=${16} />Bewerken</a>
      </div>
    </div>
    <div style="position: relative; margin-top: -24px">
      <h1 class="h1" style="font-size: 30px; line-height: 1.1">${dish.name}</h1>
      <div class="pills" style="margin-top: 12px">
        <span class="tag" style="background: rgba(255,197,58,0.12); color: var(--k)">${n}× gekookt deze maand</span>
        ${last && lastP && html`<span class="tag">Laatst: ${relDay(last.date)} door ${lastP.name}</span>`}
      </div>
      <div class="grid2" style="margin-top: 20px">
        <button class="btn primary" onClick=${() => setSheet({ date: nextOpen, cat: 'k', dishId: id, who: 'a' })}>Inplannen</button>
        <button class="btn" style="font-size: 14px; padding: 0 12px" aria-label="Ingrediënten op de boodschappenlijst zetten" disabled=${!dish.ingredients.length} onClick=${() => { dishToShopping(id); toast('Op de boodschappenlijst gezet'); }}>Op de lijst zetten</button>
      </div>

      <div class="row" style="justify-content: space-between; margin: 28px 0 10px">
        <h2 class="h2">Ingrediënten</h2>
      </div>
      ${dish.ingredients.length ? html`
        <section class="list">
          ${dish.ingredients.map((i) => html`
            <div class="row" style="min-height: 50px">
              <span aria-hidden="true" style="width: 6px; height: 6px; border-radius: 50%; background: var(--k)"></span>
              <span style="flex: 1; font-size: 15px">${i.name}</span>
              <span class="muted" style="font-size: 14px">${i.amount}</span>
            </div>`)}
        </section>` : html`<p class="muted">Nog geen ingrediënten. <a href=${'#/gerecht/' + id + '/bewerken'}>Voeg ze toe</a>.</p>`}

      ${note && html`
        <h2 class="h2" style="margin: 28px 0 10px">Notitie</h2>
        <div class="card" style="font-size: 14px; line-height: 1.5; white-space: pre-line; word-break: break-word">
          ${isUrl ? html`<a href=${note} target="_blank" rel="noopener" style="color: var(--k)">Open recept</a>` : note}
        </div>`}
    </div>
    ${sheet && html`<${EntrySheet} s=${s} entry=${sheet} lockCat=${true} onClose=${() => setSheet(null)} onSaved=${() => toast('Ingepland')} />`}
  `;
}
