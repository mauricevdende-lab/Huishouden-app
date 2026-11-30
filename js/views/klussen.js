import { html, useState, useEffect } from '../vendor/preact-htm.js';
import { Icon, IC, CAT, PersonChip, Check, Avatar, person } from '../ui.js';
import { ensureRange, patchEntry, nextWho } from '../store.js';
import { todayKey, weekStart, addDays, isoWeek, fromKey, monthRange, DAY_NAMES, weekday, shortDate, MONTHS } from '../dates.js';
import { EntrySheet, ChoreSheet, choreRule } from '../sheets.js';

export function KlussenView({ s, cat }) {
  const today = todayKey();
  const ws = weekStart(today), we = addDays(ws, 6);
  const t = fromKey(today);
  const { from, to } = monthRange(t.getFullYear(), t.getMonth());
  const [sheet, setSheet] = useState(null);
  const [chore, setChore] = useState(null);
  useEffect(() => { ensureRange(ws < from ? ws : from, we > to ? we : to); }, [s.chores]);

  const color = CAT[cat].color;
  const mine = s.entries.filter((e) => e.cat === cat);
  const week = mine.filter((e) => e.date >= ws && e.date <= we).sort((a, b) => (a.date < b.date ? -1 : 1));
  const later = mine.filter((e) => e.date > we && e.date <= to).sort((a, b) => (a.date < b.date ? -1 : 1));
  const done = week.filter((e) => e.done).length;
  const pct = week.length ? Math.round((done / week.length) * 100) : 0;
  const templates = s.chores.filter((c) => c.cat === cat);
  const showRobot = cat === 's' && s.robot;

  const row = (e, showDate) => html`
    <div class=${'item' + (e.done ? ' done' : '')} key=${e.id} style="min-height: 68px">
      <${Check} on=${e.done} accent=${color} label=${e.title + ' gedaan'} onClick=${() => patchEntry(e.id, { done: !e.done })} />
      <button class="item-main" onClick=${() => setSheet(e)} aria-label=${e.title + ', ' + DAY_NAMES[weekday(e.date)] + '. Aanpassen'}>
        <span class="item-text">
          <span class="item-title">${e.title}</span>
          <span class="item-sub">${DAY_NAMES[weekday(e.date)]}${showDate ? ' ' + shortDate(e.date) : ''}${e.date === today ? ' · vandaag' : ''}<${Icon} d=${IC.down} size=${12} sw=${2.4} /></span>
        </span>
      </button>
      <${PersonChip} s=${s} who=${e.who} what=${e.title} onClick=${() => patchEntry(e.id, { who: nextWho(s, e.who, e.title) })} />
    </div>`;

  return html`
    <div class="between">
      <div>
        <p class="eyebrow">Week ${isoWeek(today)} · ${MONTHS[t.getMonth()]}</p>
        <h1 class="h1">${cat === 's' ? 'Schoonmaken' : 'Was'}</h1>
      </div>
      <button class="iconbtn accent" style=${{ background: color }} aria-label="Klus inplannen" onClick=${() => setSheet({ date: today, cat, who: 'a', title: '' })}><${Icon} d=${IC.plus} size=${20} sw=${2.4} /></button>
    </div>
    <p class="sub">${done} van ${week.length} klussen deze week gedaan</p>
    <div class="progress" aria-hidden="true"><div style=${{ width: pct + '%', background: color }}></div></div>

    ${showRobot && html`
      <div class="hint robot" style="margin-top: 16px">
        <${Avatar} p=${person(s, 'r')} size=${32} />
        <span>De robotstofzuiger kan stofzuigen en dweilen. Tik op de naam om Robot te kiezen.</span>
      </div>`}

    <h2 class="section-title"><span>Deze week</span></h2>
    ${week.length ? html`<section class="list">${week.map((e) => row(e, false))}</section>` : html`<p class="muted">Niets gepland deze week.</p>`}

    ${later.length > 0 && html`
      <h2 class="section-title"><span>Later deze maand</span></h2>
      <section class="list">${later.map((e) => row(e, true))}</section>`}

    <h2 class="section-title"><span>Vaste klussen</span><span>${templates.length}</span></h2>
    <section class="list">
      ${templates.map((c) => html`
        <button class="item-main" style="width: 100%; min-height: 60px" onClick=${() => setChore(c)}>
          <span class="tile" style=${{ background: color + '26', color }}><${Icon} d=${IC.repeat} size=${18} /></span>
          <span class="item-text"><span class="item-title">${c.name}</span><span class="item-sub">${choreRule(c)}</span></span>
          <${Avatar} p=${person(s, c.who === 'r' && !s.robot ? 'a' : c.who)} size=${28} />
        </button>`)}
    </section>
    <button class="btn dashed block" style="margin-top: 16px" onClick=${() => setChore({ cat })}><${Icon} d=${IC.plus} size=${16} sw=${2.4} />Vaste klus toevoegen</button>

    ${sheet && html`<${EntrySheet} s=${s} entry=${sheet} onClose=${() => setSheet(null)} />`}
    ${chore && html`<${ChoreSheet} s=${s} chore=${chore} onClose=${() => setChore(null)} />`}
  `;
}
