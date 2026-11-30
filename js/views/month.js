import { html, useState, useEffect } from '../vendor/preact-htm.js';
import { Icon, IC, CAT, person, Avatar, CatTile, DishImg } from '../ui.js';
import { ensureRange, entryTitle } from '../store.js';
import { todayKey, fromKey, monthRange, weekday, eachDay, longDate, MONTHS, DAY_SHORT } from '../dates.js';

export function MonthView({ s }) {
  const today = todayKey();
  const t = fromKey(today);
  const [ym, setYm] = useState([t.getFullYear(), t.getMonth()]);
  const [cat, setCat] = useState('k');
  const [sel, setSel] = useState(today);
  const { from, to } = monthRange(ym[0], ym[1]);
  useEffect(() => ensureRange(from, to), [from, s.chores]);

  const move = (n) => {
    const d = new Date(ym[0], ym[1] + n, 1);
    setYm([d.getFullYear(), d.getMonth()]);
    setSel(null);
  };
  const inMonth = s.entries.filter((e) => e.date >= from && e.date <= to);
  const shown = (k) => inMonth.filter((e) => e.date === k && (cat === 'all' || e.cat === cat));

  const cells = [];
  for (let i = 0; i < weekday(from); i++) cells.push(html`<span></span>`);
  eachDay(from, to, (k) => {
    const its = shown(k);
    const n = fromKey(k).getDate();
    cells.push(html`
      <button class=${(its.length ? 'has' : '') + (k === today ? ' today' : '')} aria-pressed=${sel === k ? 'true' : 'false'}
        aria-label=${n + ' ' + MONTHS[ym[1]] + ': ' + (its.length ? its.map((e) => entryTitle(s, e) + ', ' + person(s, e.who).name).join('; ') : 'niets')}
        onClick=${() => setSel(k)}>
        <b>${n}</b>
        <span class="marks">
          ${cat === 'all'
            ? its.map((e) => html`<i style=${{ width: '8px', height: '8px', borderRadius: '50%', background: person(s, e.who).color }}></i>`)
            : its.map((e) => html`<${Avatar} p=${person(s, e.who)} size=${20} />`)}
        </span>
      </button>`);
  });

  const selItems = sel && sel >= from && sel <= to ? shown(sel) : [];
  const robotUsed = inMonth.some((e) => e.who === 'r');
  const totals = ['k', 's', 'w', 'b'].map((c) => {
    const l = inMonth.filter((e) => e.cat === c && (e.cat === 'k' || e.done || e.date <= today));
    const n = { a: 0, b: 0, r: 0 };
    l.forEach((e) => n[e.who]++);
    const sum = n.a + n.b + n.r;
    return { c, n, sum };
  });
  const pa = person(s, 'a'), pb = person(s, 'b'), pr = person(s, 'r');

  return html`
    <div class="row" style="gap: 10px">
      <div class="seg" style="flex: 1">
        <a href="#/week">Week</a>
        <a href="#/maand" aria-current="page">Maand</a>
      </div>
      <a class="iconbtn" href="#/instellingen" aria-label="Instellingen" style="width: 52px; height: 52px; flex-basis: 52px"><${Icon} d=${IC.gear} size=${20} /></a>
    </div>

    <div class="between" style="margin-top: 20px">
      <div>
        <p class="eyebrow">Wie deed wat · ${ym[0]}</p>
        <h1 class="h1" style="text-transform: capitalize">${MONTHS[ym[1]]}</h1>
      </div>
      <div class="row" style="gap: 8px">
        <button class="iconbtn" aria-label="Vorige maand" onClick=${() => move(-1)}><${Icon} d=${IC.left} /></button>
        <button class="iconbtn" aria-label="Volgende maand" onClick=${() => move(1)}><${Icon} d=${IC.right} /></button>
      </div>
    </div>

    <div class="pills" style="margin-top: 18px">
      ${[['k', 'Koken'], ['s', 'Schoonmaken'], ['w', 'Was'], ['b', 'Boodschappen'], ['all', 'Alles']].map(([k, l]) => html`
        <button class="pill" aria-pressed=${cat === k ? 'true' : 'false'} style=${cat === k && k !== 'all' ? { background: CAT[k].color, borderColor: CAT[k].color } : null} onClick=${() => setCat(k)}>${l}</button>`)}
    </div>

    <section class="card" style="margin-top: 16px; padding: 14px 10px">
      <div class="cal">
        ${DAY_SHORT.map((d) => html`<span class="wd">${d}</span>`)}
        ${cells}
      </div>
      <div class="legend">
        <span><i style=${{ background: pa.color }}></i>${pa.name}</span>
        <span><i style=${{ background: pb.color }}></i>${pb.name}</span>
        ${robotUsed && html`<span><i style=${{ background: pr.color }}></i>Robot</span>`}
      </div>
    </section>

    ${sel && sel >= from && sel <= to && html`
      <section class="card" style="margin-top: 12px">
        <h2 class="h-day">${longDate(sel)}</h2>
        <div class="stack" style="margin-top: 10px">
          ${selItems.length === 0 && html`<span class="muted" style="font-size: 14px">Niets ${cat === 'all' ? '' : 'van ' + CAT[cat].label.toLowerCase() + ' '}op deze dag.</span>`}
          ${selItems.map((e) => {
            const p = person(s, e.who), t = entryTitle(s, e);
            return html`
              <div class=${'item' + (e.done ? ' done' : '')}>
                ${e.cat === 'k' ? html`<${DishImg} dish=${s.dishes.find((d) => d.id === e.dishId) || { name: t }} />` : html`<${CatTile} cat=${e.cat} />`}
                <span class="item-text"><span class="item-title">${t}</span><span class="item-sub">${CAT[e.cat].label}${e.cat !== 'k' && e.done ? ' · gedaan' : ''}</span></span>
                <span class="row" style="gap: 8px; font-size: 13px; font-weight: 700"><${Avatar} p=${p} size=${28} />${p.name}</span>
              </div>`;
          })}
        </div>
      </section>`}

    <h2 class="section-title"><span>Totaal deze maand</span><span>tot en met vandaag</span></h2>
    <section class="list">
      ${totals.map(({ c, n, sum }) => html`
        <div style="padding: 12px 0">
          <div class="row" style="justify-content: space-between; font-size: 14px">
            <b>${c === 'k' ? 'Gekookt' : CAT[c].label}</b>
            <span style="font-size: 13px"><b style=${{ color: pa.color }}>${pa.name} ${n.a}</b> · <b style=${{ color: pb.color }}>${pb.name} ${n.b}</b>${n.r ? html` · <b style=${{ color: pr.color }}>Robot ${n.r}</b>` : ''}</span>
          </div>
          <div class="bar3" aria-hidden="true">
            ${sum === 0 ? html`<span style="flex: 1; background: var(--raised)"></span>` : [['a', pa], ['b', pb], ['r', pr]].filter(([k]) => n[k]).map(([k, p]) => html`<span style=${{ flex: n[k], background: p.color }}></span>`)}
          </div>
        </div>`)}
    </section>
  `;
}
