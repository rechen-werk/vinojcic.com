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

## UI-Komponenten

Wir setzen für interaktive Infrastruktur auf Angular CDK. Der
Passwort-Reset-Dialog war der Pilot: CDK übernimmt den Dialog-Container und das
Fokusmanagement, während der Inhalt die vorhandenen Theme-Tokens nutzt. Die
Browser-Tests prüfen die zugängliche Beschriftung, Tab-Navigation, Escape und die
Fokusrückgabe. Auch die Header-Menüs verwenden inzwischen CDK.

- **Angular Material 22.3.3** ist mit Angular 22 und dem passenden CDK 22.3.3
  kompatibel. Es ist die erste Option, wenn ein weiterer Baustein von einer
  fertigen Oberfläche profitiert. Seine Material-Tokens müssten mit
  `src/styles/_theme.scss` sowie den Light-, Dark- und Custom-Themes abgestimmt
  werden.
- **PrimeNG 22.1.6** unterstützt Angular und CDK ab 22.1 innerhalb derselben
  Hauptversion. Die fertigen Widgets sind eine Alternative, würden hier aber
  zusätzlich zum vorhandenen CDK eine zweite Komponenten- und Theme-API
  einführen.

Der CDK-Ansatz hält den gemessenen Startumfang bei **498,81 kB** unter dem
500-kB-Warnbudget. Fertig gestaltete Komponenten werden einzeln eingeführt,
wenn sie gegenüber den vorhandenen Steuerelementen einen Nutzen bringen. Vor
einer solchen Migration den Produktions-Build vergleichen, das Styling in den
vorhandenen Themes prüfen und die Bedienung mit Tastatur und Screenreader
testen. Timeline und Portfolio behalten ihre eigenen Komponenten.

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
