# Huishouden-app

Een app voor twee personen om samen het huishouden te plannen: wie kookt wat, wie maakt wat schoon, wie doet de was en wie doet de boodschappen.

## Gebruiken

1. Open de link van de app (GitHub Pages) op je telefoon.
2. **iPhone:** tik in Safari op Delen en kies **Zet op beginscherm**.
   **Android:** tik in Chrome op het menu (⋮) en kies **App installeren** of **Toevoegen aan startscherm**.
3. Open de app voortaan via het icoon op je beginscherm.

## Wat zit erin

- **Week**: per dag wie wat doet. Tik op een activiteit om hem aan te passen, tik op een naam om te wisselen.
- **Maand**: kalender met wie heeft gekookt, schoongemaakt, gewassen of boodschappen gedaan, plus totalen.
- **Koken**: avondeten per dag plannen, gerechten met foto, ingrediënten en notitie.
- **Schoonmaken** en **Was**: klussen per week inplannen en afvinken. Stofzuigen en dweilen kunnen ook door de robotstofzuiger.
- **Vaste taken** (in Instellingen): alleen deze komen elke week of maand vanzelf in de planning. Standaard zijn dat stofzuigen en dweilen door de robot.
- **Boodschappen**: gedeelde lijst; ingrediënten van geplande gerechten komen er vanzelf op.
- **Instellingen**: namen en kleuren, robotstofzuiger aan/uit, back-up maken en terugzetten.

## Samen gebruiken (versie 2)

De app gebruikt [Supabase](https://supabase.com) als gedeelde database:

- Iedereen logt in met een eigen e-mailadres en wachtwoord.
- Eén persoon maakt een **huishouden** aan en deelt de uitnodigingscode; de ander doet mee met die code (maximaal twee personen).
- Wijzigingen komen live bij de ander binnen. Zonder internet werkt de app gewoon door; wijzigingen worden verstuurd zodra er weer verbinding is.
- Je kunt de app ook **alleen op je eigen telefoon** gebruiken, zonder account.

Eenmalige instelling in Supabase:
1. **SQL Editor → New query**: plak `supabase/schema.sql` en klik op **Run**.
2. **Authentication → Sign In / Providers → Email**: zet **Confirm email** uit.

De verbinding staat in `js/config.js`; de synchronisatie in `js/sync.js`.

## Techniek

- Geen bouwstap nodig: gewone HTML, CSS en JavaScript-modules.
- [supabase-js](https://github.com/supabase/supabase-js) (MIT), meegeleverd in `js/vendor/supabase.js`.
- [Preact](https://preactjs.com) + [htm](https://github.com/developit/htm) (MIT), meegeleverd in `js/vendor/`.
- Werkt offline dankzij `sw.js`. Verhoog `VERSION` in `sw.js` bij elke nieuwe versie.
- Lokaal testen: `python3 -m http.server` in deze map en open `http://localhost:8000`.

## Foto's

De voorbeeldfoto's in `img/gerechten/` komen uit de GCompris-afbeeldingen (KDE) en zijn vrijgegeven onder CC0 of Public Domain
(makers: Miansari66, Garitzko, Popo le Chien, Kurt Kaiser, Bestalex, Paula Santos).

## Android-app (APK)

Bij elke wijziging bouwt GitHub automatisch een APK (zie `.github/workflows/android-apk.yml`).
Download hem bij **Releases → Android-app (laatste versie) → huishouden.apk** en open het bestand op je Android-telefoon.
De APK heeft zijn eigen opslag, los van de webversie: gebruik **Instellingen → Back-up** om gegevens over te zetten.
`android-sign/debug.keystore` is een standaard ontwikkelsleutel (wachtwoord `android`), zodat updates over de vorige versie heen geïnstalleerd kunnen worden.
