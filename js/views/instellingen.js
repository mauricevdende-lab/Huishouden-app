import { html, useRef, useState, useEffect } from '../vendor/preact-htm.js';
import { getMeta, getStatus, onSyncChange, signOut, startOver, flush, pullAll } from '../sync.js';
import { shareCode } from './account.js';
import { ChoreSheet, choreRule } from '../sheets.js';
import { CAT } from '../ui.js';
import { Icon, IC, Avatar, person, COLORS, toast } from '../ui.js';
import { setPerson, setRobot, exportJson, replaceAll, validImport } from '../store.js';
import { todayKey } from '../dates.js';

export function InstellingenView({ s, focus }) {
  const fileRef = useRef();
  const vastRef = useRef();
  const [chore, setChore] = useState(null);
  useEffect(() => { if (focus === 'vast' && vastRef.current) vastRef.current.scrollIntoView({ block: 'start' }); }, [focus]);
  const chores = [...s.chores].sort((x, y) => (x.cat + x.weekday).localeCompare(y.cat + y.weekday));
  const [, tick] = useState(0);
  useEffect(() => onSyncChange(() => tick((n) => n + 1)), []);
  const meta = getMeta(), st = getStatus();
  const shared = meta.mode === 'shared';
  const statusText = !st.online ? 'Offline: wijzigingen worden verstuurd zodra er internet is'
    : st.error ? st.error
    : st.pending ? st.pending + ' wijziging(en) worden verstuurd…'
    : st.lastSync ? 'Bijgewerkt om ' + st.lastSync.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
    : 'Verbonden';
  const statusColor = !st.online || st.error ? 'var(--k)' : 'var(--s)';

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'huishouden-' + todayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const onImport = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      if (!validImport(obj)) throw new Error();
      if (confirm('Alle gegevens op dit apparaat vervangen door deze back-up?')) {
        replaceAll(obj, true);
        toast('Back-up teruggezet');
      }
    } catch (e) {
      toast('Dit bestand is geen geldige back-up');
    }
  };

  return html`
    <div class="row">
      <a class="iconbtn" href="#/week" aria-label="Terug"><${Icon} d=${IC.left} /></a>
      <h1 class="h1" style="margin: 0; font-size: 26px">Instellingen</h1>
    </div>

    <h2 class="section-title"><span>Samen gebruiken</span></h2>
    ${shared ? html`
      <section class="card">
        <div class="row" style="gap: 10px; font-size: 13px"><span aria-hidden="true" style=${{ width: '10px', height: '10px', borderRadius: '50%', background: statusColor, flex: '0 0 10px' }}></span><span>${statusText}</span></div>
        <p class="small muted" style="margin: 12px 0 0">Ingelogd als ${meta.email || 'onbekend'}</p>
        <div class="row" style="justify-content: space-between; margin-top: 16px">
          <div>
            <div class="small muted" style="font-weight: 700">Uitnodigingscode</div>
            <div style="font-family: var(--display); font-size: 26px; letter-spacing: 0.12em; margin-top: 2px">${(meta.code || '').toUpperCase()}</div>
          </div>
          <button class="btn small" onClick=${() => shareCode(meta.code || '')}>Delen</button>
        </div>
        <div class="grid2" style="margin-top: 16px">
          <button class="btn small" onClick=${async () => { await flush(); await pullAll(); toast('Bijgewerkt'); }}>Nu bijwerken</button>
          <button class="btn small" onClick=${() => { if (confirm('Uitloggen? De planning blijft op deze telefoon staan tot je weer inlogt.')) signOut(); }}>Uitloggen</button>
        </div>
      </section>` : html`
      <section class="card">
        <p style="margin: 0; font-size: 14px; line-height: 1.5; color: var(--soft)">De app bewaart nu alles alleen op deze telefoon. Log in om samen dezelfde planning te gebruiken.</p>
        <button class="btn primary block" style="margin-top: 14px" onClick=${() => startOver()}>Inloggen of account maken</button>
      </section>`}

    <h2 class="section-title"><span>Profielen</span></h2>
    <div class="stack" style="gap: 12px">
      ${['a', 'b'].map((k) => {
        const p = person(s, k), other = s.people[k === 'a' ? 'b' : 'a'].color;
        return html`
          <section class="card" key=${k}>
            <div class="row" style="gap: 14px">
              <${Avatar} p=${p} size=${56} />
              <div style="flex: 1; min-width: 0">
                <label class="small muted" for=${'naam-' + k} style="font-weight: 700">Naam${shared && meta.slot === k ? ' (dit ben jij)' : ''}</label>
                <input id=${'naam-' + k} class="input" style="height: 48px; margin-top: 6px" value=${s.people[k].name} maxlength="20"
                  onInput=${(e) => setPerson(k, { name: e.target.value })}
                  onBlur=${(e) => { if (!e.target.value.trim()) setPerson(k, { name: k === 'a' ? 'Jij' : 'Zij' }); }} />
              </div>
            </div>
            <p class="small muted" style="margin: 16px 0 8px; font-weight: 700">Kleur</p>
            <div class="swatches" role="radiogroup" aria-label=${'Kleur voor ' + p.name}>
              ${COLORS.map(([c, l]) => html`
                <button role="radio" aria-checked=${p.color === c ? 'true' : 'false'} disabled=${c === other} aria-label=${l + (c === other ? ' (al in gebruik)' : '')} onClick=${() => setPerson(k, { color: c })}>
                  <span style=${{ background: c }}><${Icon} d=${IC.check} size=${14} sw=${3.5} /></span>
                </button>`)}
            </div>
          </section>`;
      })}
    </div>

    <h2 class="section-title" ref=${vastRef} style="scroll-margin-top: 20px"><span>Vaste taken</span><span>${chores.length}</span></h2>
    <p class="small muted" style="margin: -2px 0 10px; line-height: 1.5">Alleen deze taken komen elke week (of maand) vanzelf in de planning. De rest plan je per week zelf in.</p>
    ${chores.length ? html`
      <section class="list">
        ${chores.map((c) => html`
          <button class="item-main" style="width: 100%; min-height: 60px" onClick=${() => setChore(c)} key=${c.id}>
            <span class="tile" style=${{ background: CAT[c.cat].color }}><${Icon} d=${CAT[c.cat].icon} size=${18} /></span>
            <span class="item-text"><span class="item-title">${c.name}</span><span class="item-sub">${choreRule(c)}${c.who === 'r' && !s.robot ? ' · robot staat uit' : ''}</span></span>
            <${Avatar} p=${person(s, c.who)} size=${28} />
          </button>`)}
      </section>` : html`<p class="muted" style="font-size: 14px">Nog geen vaste taken.</p>`}
    <button class="btn dashed block" style="margin-top: 12px" onClick=${() => setChore({ cat: 's' })}><${Icon} d=${IC.plus} size=${16} sw=${2.4} />Vaste taak toevoegen</button>

    <h2 class="section-title"><span>Huishouden</span></h2>
    <section class="list">
      <div class="row" style="min-height: 64px">
        <${Avatar} p=${person(s, 'r')} size=${32} />
        <span class="item-text"><span class="item-title">Robotstofzuiger</span><span class="item-sub">Kan stofzuigen en dweilen</span></span>
        <button class="switch" role="switch" aria-checked=${s.robot ? 'true' : 'false'} aria-label="Robotstofzuiger gebruiken" onClick=${() => setRobot(!s.robot)}><span></span></button>
      </div>
      <div class="row" style="min-height: 64px">
        <span class="item-text"><span class="item-title">Week begint op</span><span class="item-sub">Voor het weekoverzicht</span></span>
        <b style="font-size: 14px">Maandag</b>
      </div>
    </section>

    <h2 class="section-title"><span>Back-up</span></h2>
    <section class="card">
      <p style="margin: 0; font-size: 14px; line-height: 1.5; color: var(--soft)">${shared ? 'Jullie gegevens staan veilig online. Een back-up is een extra kopie voor de zekerheid.' : 'Alles wordt op dit apparaat bewaard. Maak af en toe een back-up, of gebruik hem om de gegevens naar een ander apparaat over te zetten.'}</p>
      <div class="grid2" style="margin-top: 14px">
        <button class="btn small" onClick=${download}>Back-up maken</button>
        <button class="btn small" onClick=${() => fileRef.current.click()}>Terugzetten</button>
      </div>
      <input ref=${fileRef} type="file" accept="application/json,.json" class="sr-only" tabindex="-1" aria-hidden="true" onChange=${onImport} />
    </section>
    <p class="small muted" style="text-align: center; margin-top: 24px">Huishouden-app · versie 3</p>
    ${chore && html`<${ChoreSheet} s=${s} chore=${chore} onClose=${() => setChore(null)} />`}
  `;
}
