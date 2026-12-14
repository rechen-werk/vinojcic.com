# Frontend für vinojcic.com

## Lokal starten

Eine von `package.json` unterstützte Node.js-Version installieren und im
Frontend-Repository ausführen:

```sh
npm ci
npm start
```

Das Frontend ist unter `http://localhost:4200/` erreichbar. Für Anmeldung und
Dashboard die API aus dem Repository `api.vinojcic.com` parallel starten. Ihre
README beschreibt die lokale PostgreSQL-Datenbank und die Flyway-Migrationen;
das Frontend führt selbst keine Datenbankmigrationen aus.

Das Frontend benötigt keine Laufzeit-Umgebungsvariablen. Die API-Adresse steht
für die Entwicklung in `src/environments/environment.ts` (`http://localhost:8080`)
und für den Produktions-Build in `src/environments/environment.prod.ts`
(`https://api.vinojcic.com`). Den Produktions-Build mit `npm run build` erstellen.

## Frontend-Tests

Nach `npm ci` einmalig den Testbrowser installieren und dann die Tests ausführen:

```sh
npm exec -- playwright install chromium --only-shell
npm test -- --watch=false
```

Die Tests laufen mit Vitest in Chromium. Alternativ lässt sich über `CHROME_BIN`
ein lokal installiertes Chrome- oder Chromium-Binary verwenden.

## Formatierung beim Commit

Nach `npm install` oder `npm ci` aktiviert Husky den Pre-Commit-Hook über das
`prepare`-Skript. Falls Installationsskripte deaktiviert sind: `npm run prepare`.
Git, Node.js und die Entwicklungsabhängigkeiten müssen installiert sein.

Beim Commit formatiert lint-staged nur vorgemerkte Dateien mit Prettier und
übernimmt die Formatierung in den Commit. Nicht vorgemerkte Änderungen bleiben
erhalten. Fehler verhindern den Commit. Die CI-Prüfung bleibt zusätzlich nötig,
da lokale Hooks umgangen werden können.

Manuell: `npm run format:check` prüft den gesamten Bestand ohne Änderungen.
