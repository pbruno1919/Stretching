# Stretching

App personale di stretching (telefono e tablet): routine a tempo, fasi PNF contrai-rilassa, cerchio del respiro, libreria con omino per gruppo muscolare, test di mobilità e pagine di teoria. Separata dall'app Palestra.

I dati restano solo sul dispositivo (IndexedDB). Backup da **Altro → Esporta backup**; nell'APK anche automatico in Documenti/Stretching.

## File
- `data.js` — gruppi muscolari, esercizi di partenza, test, pagine di teoria (testi vuoti da riempire). Pubblico: niente dati personali.
- `app.js` — interfaccia e motore della seduta (passi: preparazione, tenuta, contrai, rilascia, pausa).
- `native.js` — solo nell'APK: notifica al cambio di fase a schermo spento, vibrazione, schermo acceso, tasto indietro, file, aggiornamenti.
- `sw.js` — uso offline. Ad ogni nuova versione cambia `CACHE`.

## APK
`npm run sync` copia la web app in `www/` e aggiorna `android/`. GitHub Actions compila a ogni push e, quando cambia `VERSION` in `app.js`, pubblica una Release con `Stretching.apk`. Firma: segreto `PALESTRA_SIGNING` (stessa chiave dell'app Palestra).

## Pubblicazione web
GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
