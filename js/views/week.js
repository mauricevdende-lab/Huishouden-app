import { html, useState, useEffect } from '../vendor/preact-htm.js';
import { Icon, IC, CAT, person, Avatar, PersonChip, CatTile, DishImg } from '../ui.js';
import { ensureRange, patchEntry, nextWho, entryTitle } from '../store.js';
import { todayKey, weekStart, weekDays, addDays, isoWeek, DAY_NAMES, shortDate, fromKey, MONTHS_SHORT } from '../dates.js';
import { EntrySheet } from '../sheets.js';

const ORDER = { k: 0, b: 1, s: 2, w: 3 };

export function WeekView({ s }) {
  const today = todayKey();
  const [ws, setWs] = useState(weekStart(today));
  const [sheet, setSheet] = useState(null);
  const days = weekDays(ws);
  const end = days[6];
  useEffect(() => ensureRange(ws, end), [ws, s.chores]);

  const inWeek = s.entries.filter((e) => e.date >= ws && e.date <= end);
  const count = (who) => inWeek.filter((e) => e.who === who).length;
  const openDays = days.filter((k) => k >= today && !inWeek.some((e) => e.date === k && e.cat === 'k'));
  const a = person(s, 'a'), b = person(s, 'b');
  const fd = fromKey(ws), fe = fromKey(end);
  const range = DAY_NAMES[0] + ' ' + fd.getDate() + ' ' + MONTHS_SHORT[fd.getMonth()] + ' – ' + DAY_NAMES[6].toLowerCase() + ' ' + fe.getDate() + ' ' + MONTHS_SHORT[fe.getMonth()];

  const stat = (p, n) => html`
    <div class="stat" style=${{ background: p.color + '1f', borderColor: p.color + '47' }}>
      <div class="row" style="gap: 8px"><${Avatar} p=${p} size=${28} /><b style="font-size: 14px">${p.name}</b></div>
      <div class="row" style="gap: 6px; margin-top: 10px; align-items: baseline"><span class="num">${n}</span><span class="small" style=${{ color: p.color }}>taken deze week</span></div>
    </div>`;

  return html`
    <div class="row" style="gap: 10px">
      <div class="seg" style="flex: 1">
        <a href="#/week" aria-current="page">Week</a>
        <a href="#/maand">Maand</a>
      </div>
      <a class="iconbtn" href="#/instellingen" aria-label="Instellingen" style="width: 52px; height: 52px; flex-basis: 52px"><${Icon} d=${IC.gear} size=${20} /></a>
    </div>

    <div class="between" style="margin-top: 20px">
      <div>
        <p class="eyebrow">Week ${isoWeek(ws)}</p>
        <h1 class="h1">${ws === weekStart(today) ? 'Deze week' : ws < weekStart(today) ? 'Eerdere week' : 'Komende week'}</h1>
      </div>
      <div class="row" style="gap: 8px">
        <button class="iconbtn" aria-label="Vorige week" onClick=${() => setWs(addDays(ws, -7))}><${Icon} d=${IC.left} /></button>
        <button class="iconbtn" aria-label="Volgende week" onClick=${() => setWs(addDays(ws, 7))}><${Icon} d=${IC.right} /></button>
      </div>
    </div>
    <p class="sub">${range}${ws !== weekStart(today) ? html` · <a href="#/week" onClick=${(ev) => { ev.preventDefault(); setWs(weekStart(today)); }} style="color: var(--s); font-weight: 700">naar vandaag</a>` : ''}</p>

    <div class="grid2" style="margin-top: 18px">${stat(a, count('a'))}${stat(b, count('b'))}</div>

    ${openDays.length > 0 && html`
      <div class="hint warn" style="margin-top: 12px"><${Icon} d=${IC.warn} />
        <span>Nog geen avondeten voor ${openDays.map((k) => DAY_NAMES[days.indexOf(k)].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' en $1')}.</span>
      </div>`}

    <div style="margin-top: 12px">
      ${days.map((k, i) => {
        const its = inWeek.filter((e) => e.date === k).sort((x, y) => ORDER[x.cat] - ORDER[y.cat]);
        const empty = its.length === 0;
        const noK = !empty && !its.some((e) => e.cat === 'k');
        const isToday = k === today, future = k >= today;
        const open = future && (empty || noK);
        const newEntry = (cat) => setSheet({ date: k, cat, who: 'a', title: cat === 'k' ? '' : 'Stofzuigen' });
        return html`
          <section class=${'card' + (isToday ? ' today' : open ? ' open' : '')} key=${k}>
            <div class="row" style="gap: 8px">
              <h2 class="h-day">${DAY_NAMES[i]}</h2>
              <span class="muted" style="font-size: 13px">${shortDate(k)}</span>
              <span class="spacer"></span>
              ${isToday && html`<span class="badge today">Vandaag</span>`}
              ${!isToday && open && html`<span class="badge open">In te plannen</span>`}
              ${!empty && html`<button class="iconbtn" style="width: 36px; height: 36px; flex-basis: 36px" aria-label=${'Iets toevoegen op ' + DAY_NAMES[i].toLowerCase()} onClick=${() => newEntry(noK ? 'k' : 's')}><${Icon} d=${IC.plus} size=${14} sw=${2.6} /></button>`}
            </div>
            ${empty ? html`
              <div class="empty">
                <div style="font-weight: 700; font-size: 15px">Nog niets gepland</div>
                <div class="muted" style="margin-top: 4px; font-size: 13px">Wat eten jullie en wie doet wat?</div>
                <div class="grid2">
                  <button class="btn small" style="background: var(--k); color: #070a0f; border: 0" onClick=${() => newEntry('k')}><${Icon} d=${IC.plus} size=${15} sw=${2.6} />Avondeten</button>
                  <button class="btn small" onClick=${() => newEntry('s')}><${Icon} d=${IC.plus} size=${15} sw=${2.6} />Taak</button>
                </div>
              </div>` : html`
              <div class="stack" style="margin-top: 10px">
                ${noK && future && html`
                  <button class="add-dashed" onClick=${() => newEntry('k')}>
                    <span class="tile"><${Icon} d=${IC.plus} /></span>
                    <span class="item-text"><span class="item-title">Avondeten nog kiezen</span><span class="item-sub">Tik om een gerecht te plannen</span></span>
                  </button>`}
                ${its.map((e) => {
                  const t = entryTitle(s, e);
                  const dish = e.cat === 'k' ? s.dishes.find((d) => d.id === e.dishId) : null;
                  return html`
                    <div class=${'item' + (e.done ? ' done' : '')} key=${e.id}>
                      <button class="item-main" onClick=${() => setSheet(e)} aria-label=${t + ' aanpassen'}>
                        ${e.cat === 'k' ? html`<${DishImg} dish=${dish || { name: t }} />` : html`<${CatTile} cat=${e.cat} />`}
                        <span class="item-text"><span class="item-title">${t}</span><span class="item-sub">${CAT[e.cat].label}${e.done ? ' · gedaan' : ''}</span></span>
                      </button>
                      <${PersonChip} s=${s} who=${e.who} what=${t} onClick=${() => patchEntry(e.id, { who: nextWho(s, e.who, e.cat === 'k' ? '' : t) })} />
                    </div>`;
                })}
              </div>`}
          </section>`;
      })}
    </div>

    ${sheet && html`<${EntrySheet} s=${s} entry=${sheet} onClose=${() => setSheet(null)} />`}
  `;
}
