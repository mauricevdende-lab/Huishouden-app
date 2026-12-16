import { html, render, useState, useEffect } from './vendor/preact-htm.js';
import { initStore, getState, subscribe, cleanOldDefaults } from './store.js';
import { initSync, onSyncChange, getMeta } from './sync.js';
import { AccountFlow } from './views/account.js';
import { Nav, Toast } from './ui.js';
import { WeekView } from './views/week.js';
import { MonthView } from './views/month.js';
import { KokenView, DishDetail } from './views/koken.js';
import { DishForm } from './views/dishform.js';
import { KlussenView } from './views/klussen.js';
import { BoodschappenView } from './views/boodschappen.js';
import { InstellingenView } from './views/instellingen.js';

function parseHash() {
  const parts = (location.hash || '#/week').replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'week', args: parts.slice(1) };
}

function App() {
  const [s, setS] = useState(getState());
  const [route, setRoute] = useState(parseHash());
  const [, setSyncTick] = useState(0);
  useEffect(() => onSyncChange(() => setSyncTick((n) => n + 1)), []);
  useEffect(() => {
    const off = subscribe(setS);
    setS(getState()); // wijzigingen die al gebeurden voordat we luisterden
    return off;
  }, []);
  useEffect(() => {
    const on = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const meta = getMeta();
  if (meta.mode === 'unset' || meta.needsLogin || meta.onboarding) {
    return html`<main class="app no-nav"><${AccountFlow} key="account" /></main><${Toast} />`;
  }

  const { name, args } = route;
  let view, nav = true;
  switch (name) {
    case 'maand': view = html`<${MonthView} s=${s} />`; break;
    case 'koken': view = html`<${KokenView} s=${s} />`; break;
    case 'gerecht':
      nav = false;
      if (args[0] === 'nieuw') view = html`<${DishForm} s=${s} key="nieuw" />`;
      else if (args[1] === 'bewerken') view = html`<${DishForm} s=${s} id=${args[0]} key=${'e' + args[0]} />`;
      else { view = html`<${DishDetail} s=${s} id=${args[0]} />`; nav = true; }
      break;
    case 'schoonmaken': view = html`<${KlussenView} s=${s} cat="s" key="s" />`; break;
    case 'was': view = html`<${KlussenView} s=${s} cat="w" key="w" />`; break;
    case 'boodschappen': view = html`<${BoodschappenView} s=${s} />`; break;
    case 'instellingen': view = html`<${InstellingenView} s=${s} focus=${args[0]} />`; nav = false; break;
    default: view = html`<${WeekView} s=${s} />`;
  }

  return html`
    <main class=${'app' + (nav ? '' : ' no-nav')}>${view}</main>
    ${nav && html`<${Nav} route=${name} />`}
    <${Toast} />
  `;
}

initStore().then(() => initSync()).then(() => {
  if (getMeta().mode !== 'shared') cleanOldDefaults();
  render(html`<${App} />`, document.getElementById('root'));
}).catch((e) => {
  document.getElementById('root').textContent = 'De app kon niet starten: ' + e.message;
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
