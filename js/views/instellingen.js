import { html, useRef } from '../vendor/preact-htm.js';
import { Icon, IC, Avatar, person, COLORS, toast } from '../ui.js';
import { setPerson, setRobot, exportJson, replaceAll, validImport } from '../store.js';
import { todayKey } from '../dates.js';

export function InstellingenView({ s }) {
  const fileRef = useRef();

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
        replaceAll(obj);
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

    <h2 class="section-title"><span>Profielen</span></h2>
    <div class="stack" style="gap: 12px">
      ${['a', 'b'].map((k) => {
        const p = person(s, k), other = s.people[k === 'a' ? 'b' : 'a'].color;
        return html`
          <section class="card" key=${k}>
            <div class="row" style="gap: 14px">
              <${Avatar} p=${p} size=${56} />
              <div style="flex: 1; min-width: 0">
                <label class="small muted" for=${'naam-' + k} style="font-weight: 700">Naam</label>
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
      <p style="margin: 0; font-size: 14px; line-height: 1.5; color: var(--soft)">Alles wordt op dit apparaat bewaard. Maak af en toe een back-up, of gebruik hem om de gegevens naar een ander apparaat over te zetten.</p>
      <div class="grid2" style="margin-top: 14px">
        <button class="btn small" onClick=${download}>Back-up maken</button>
        <button class="btn small" onClick=${() => fileRef.current.click()}>Terugzetten</button>
      </div>
      <input ref=${fileRef} type="file" accept="application/json,.json" class="sr-only" tabindex="-1" aria-hidden="true" onChange=${onImport} />
    </section>
    <p class="small muted" style="text-align: center; margin-top: 24px">Huishouden-app · versie 1</p>
  `;
}
