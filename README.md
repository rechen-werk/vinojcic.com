This is the repository for my personal website.
For more information click [here](https://vinojcic.com).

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
