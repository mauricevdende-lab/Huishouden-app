import { html, useState } from '../vendor/preact-htm.js';
import { Icon, IC, toast } from '../ui.js';
import { signIn, signUp, findHousehold, createHousehold, joinHousehold, useLocalOnly, afterLogin, getMeta, niceError } from '../sync.js';

export async function shareCode(code) {
  const text = 'Doe mee met ons huishouden in de app: ' + location.origin + location.pathname + '\nGebruik code: ' + code.toUpperCase();
  try {
    if (navigator.share) { await navigator.share({ title: 'Huishouden-app', text }); return; }
  } catch (e) { return; }
  try { await navigator.clipboard.writeText(text); toast('Gekopieerd'); } catch (e) { toast('Code: ' + code.toUpperCase()); }
}

function Logo() {
  return html`<img src="icons/icon-192.png" alt="" width="64" height="64" style="border-radius: 18px" />`;
}

export function AccountFlow() {
  const meta = getMeta();
  const [step, setStep] = useState('login');
  const [mode, setMode] = useState(meta.needsLogin ? 'login' : 'signup');
  const [email, setEmail] = useState(meta.email || '');
  const [pw, setPw] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [found, setFound] = useState(null);
  const [created, setCreated] = useState(null);

  const run = async (fn) => {
    setBusy(true); setErr(''); setInfo('');
    try { await fn(); } catch (e) { setErr(niceError(e)); }
    setBusy(false);
  };

  const auth = (ev) => {
    ev.preventDefault();
    run(async () => {
      if (mode === 'signup') {
        const r = await signUp(email.trim(), pw);
        if (r.needsConfirm) { setInfo('Check je mail en klik op de bevestigingslink. Log daarna hier in.'); setMode('login'); return; }
      } else {
        await signIn(email.trim(), pw);
      }
      if (meta.mode === 'shared' && meta.householdId) { await afterLogin(); return; }
      const h = await findHousehold();
      if (h) { setFound(h); setStep('found'); } else setStep('household');
    });
  };

  if (step === 'found') {
    return html`
      <div style="padding-top: 24px"><${Logo} /></div>
      <h1 class="h1" style="margin-top: 20px">Welkom terug</h1>
      <p class="sub">Je hoort al bij een huishouden. De planning op deze telefoon wordt vervangen door die van jullie huishouden.</p>
      ${err && html`<p class="hint warn" style="margin-top: 16px"><${Icon} d=${IC.warn} />${err}</p>`}
      <button class="btn primary block" style="margin-top: 24px" disabled=${busy} onClick=${() => run(() => joinHousehold())}>${busy ? 'Even geduld…' : 'Verder met ons huishouden'}</button>`;
  }

  if (step === 'invite' && created) {
    return html`
      <div style="padding-top: 24px"><${Logo} /></div>
      <h1 class="h1" style="margin-top: 20px">Nodig je partner uit</h1>
      <p class="sub">Laat je partner de app openen, een account maken en kiezen voor "Meedoen met een code".</p>
      <div class="card" style="margin-top: 20px; text-align: center">
        <div class="small muted" style="font-weight: 700">Jullie code</div>
        <div style="margin-top: 8px; font-family: var(--display); font-size: 40px; letter-spacing: 0.12em">${created.invite_code.toUpperCase()}</div>
      </div>
      <button class="btn block" style="margin-top: 12px" onClick=${() => shareCode(created.invite_code)}>Code delen</button>
      <p class="small muted" style="margin-top: 12px">Je vindt de code later ook in Instellingen.</p>
      <button class="btn primary block" style="margin-top: 20px" onClick=${() => afterLogin()}>Naar de app</button>`;
  }

  if (step === 'household') {
    return html`
      <div style="padding-top: 24px"><${Logo} /></div>
      <h1 class="h1" style="margin-top: 20px">Jullie huishouden</h1>
      <p class="sub">Eén van jullie maakt het huishouden aan, de ander doet mee met de code.</p>
      ${err && html`<p class="hint warn" style="margin-top: 16px"><${Icon} d=${IC.warn} />${err}</p>`}

      <section class="card" style="margin-top: 20px">
        <h2 class="h-day">Nieuw huishouden maken</h2>
        <p class="muted" style="font-size: 14px; line-height: 1.5; margin: 6px 0 14px">Wat nu op deze telefoon staat (gerechten, klussen, planning) gaat mee. Je krijgt een code voor je partner.</p>
        <button class="btn primary block" disabled=${busy} onClick=${() => run(async () => { const h = await createHousehold(); setCreated(h); setStep('invite'); })}>${busy ? 'Even geduld…' : 'Huishouden maken'}</button>
      </section>

      <section class="card" style="margin-top: 12px">
        <h2 class="h-day">Meedoen met een code</h2>
        <p class="muted" style="font-size: 14px; line-height: 1.5; margin: 6px 0 14px">De planning op deze telefoon wordt vervangen door die van het huishouden.</p>
        <form onSubmit=${(ev) => { ev.preventDefault(); if (code.trim()) run(() => joinHousehold(code)); }}>
          <label class="sr-only" for="code">Code</label>
          <input id="code" class="input" value=${code} onInput=${(e) => setCode(e.target.value)} placeholder="Bijv. A1B2C3" autocapitalize="characters" autocomplete="off" maxlength="6" style="text-transform: uppercase; letter-spacing: 0.15em; font-weight: 700" />
          <button class="btn block" type="submit" style="margin-top: 10px" disabled=${busy || code.trim().length < 6}>Meedoen</button>
        </form>
      </section>`;
  }

  return html`
    <div style="padding-top: 24px"><${Logo} /></div>
    <h1 class="h1" style="margin-top: 20px">Samen plannen</h1>
    <p class="sub">${meta.needsLogin ? 'Log opnieuw in om verder te gaan met jullie huishouden.' : 'Maak een account zodat jullie dezelfde planning zien en elkaars wijzigingen direct krijgen.'}</p>

    ${!meta.needsLogin && html`
      <div class="seg" style="margin-top: 20px">
        <button aria-pressed=${mode === 'signup' ? 'true' : 'false'} onClick=${() => setMode('signup')}>Account maken</button>
        <button aria-pressed=${mode === 'login' ? 'true' : 'false'} onClick=${() => setMode('login')}>Inloggen</button>
      </div>`}

    <form onSubmit=${auth}>
      <label class="label" for="email">E-mailadres</label>
      <input id="email" class="input" type="email" autocomplete="email" value=${email} onInput=${(e) => setEmail(e.target.value)} required />
      <label class="label" for="pw">Wachtwoord</label>
      <input id="pw" class="input" type="password" autocomplete=${mode === 'signup' ? 'new-password' : 'current-password'} minlength="6" value=${pw} onInput=${(e) => setPw(e.target.value)} required />
      ${mode === 'signup' && html`<p class="small muted" style="margin: 8px 0 0">Minstens 6 tekens.</p>`}
      ${err && html`<p class="hint warn" style="margin-top: 16px"><${Icon} d=${IC.warn} />${err}</p>`}
      ${info && html`<p class="hint" style="margin-top: 16px; background: rgba(68,244,179,0.1)">${info}</p>`}
      <button class="btn primary block" type="submit" style="margin-top: 24px" disabled=${busy}>${busy ? 'Even geduld…' : (mode === 'signup' && !meta.needsLogin ? 'Account maken' : 'Inloggen')}</button>
    </form>

    ${!meta.needsLogin && html`<button class="btn textonly block" style="margin-top: 8px; color: var(--muted); font-size: 14px" onClick=${() => useLocalOnly()}>Alleen op deze telefoon gebruiken</button>`}
  `;
}
