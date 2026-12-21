# Browserprüfung

Die Seite braucht zur Laufzeit keinen Paketmanager. Für die automatisierten Prüfungen sind Node.js, die Entwicklungspakete und die passenden Browser von Playwright erforderlich.

```sh
npm ci
npx playwright install chromium webkit
npm test
node tests/labor.cjs --file --axe
node tests/labor.cjs --webkit
node tests/browser.cjs --file --webkit
node tests/browser.cjs --axe --mobile
node tests/team.cjs --axe
node tests/team.cjs --mixed
node tests/ausfall.cjs
node tests/ausfall.cjs --webkit --file
```

Die Browserprofile sind isoliert. Mit `QA_OUTPUT` lässt sich ein eigener Ergebnisordner je Lauf festlegen. Protokoll und Messwerte, Downloads und Bildschirmfotos verbleiben dort. Die Anwendung versendet Testinhalte nur im bewusst geöffneten Raum. Der Standardtest ersetzt die Nachrichtenvermittlung zwischen den Browsern, die Datenkanäle sind echt. Zwischenablage und Druckaufruf werden zum Prüfen abgefangen. Ein ausgelöster Druckdialog belegt keinen physischen Ausdruck.

- Die Einzelprüfung bedient die sechs Sprintlängen, die vier Terminvorschläge, frei eingestellte Zeiten, Überziehung, Unterbrechung und die automatisch fortlaufende Agenda. Sie wählt und widerruft Karten, erstellt Vorlagen, wechselt lokale Plätze und vergleicht aufgedeckte Runden und Konsens nach Sicherung, Import und Wiederöffnung.
- Die Teamprüfung deckt die Ablehnung im Warteraum, den QR-Code als PNG mit Rücklesung, verschiedene Rollen, eine Rückfrage, eine geänderte Wahl, erneutes Schätzen und die Übereinstimmung der Exporte ab. Im Direktmodus kontrolliert sie direkt am Datenkanal, dass vor der Freigabe nur der Prüfwert und keine Kartenwerte oder Zufallswerte der jeweiligen Wahl gesendet werden.
- Die Ausfallprüfung erzeugt zwei konkurrierende Fassungen, öffnet das Original, startet die Uhr und unterbricht einen Tab mitten in einer Wahl. In Chromium wird der Renderer beendet. WebKit schließt den Tab ohne Entladeaktion. Es gibt keine automatische Übernahme der Leitung durch einen Gast.
- Die Layoutprüfung kontrolliert sichtbare Schaltflächen, Überlauf und Benennungen. `--axe` prüft ausgewählte WCAG-Regeln auf den besuchten Ansichten. Die Bedienelemente stehen im schmalen Fenster untereinander, die Zeitanzeige nutzt im Fokusmodus die verfügbare Breite. Die Testprofile ersetzen keine Abnahme mit einem physischen Telefon oder Screenreader.

## Optionale Netzprüfungen

Nur künstliche Testdaten verwenden. Die folgenden Tests verwenden die öffentliche Vermittlung, im Relay-Modus zusätzlich das n0-Testnetz. Bei blockierten Netzverbindungen oder nicht verfügbarem Dienst kann der jeweilige Versuch ausfallen.

```sh
node tests/team.cjs --live --mixed
node tests/team.cjs --live --mixed --webkit
node tests/team.cjs --live --webkit --relay
node tests/ausfall.cjs --team --live --mixed
```

Der letzte Test öffnet die Sitzung nach dem Absturz der Leitung mit dem bestehenden direkten Raumcode erneut. Erst nach der Rückkehr des Gastes lassen sich die zwei alten Karten aufdecken. Mit `--pages` wird die ausgelieferte Seite vor dem Durchlauf bytegenau mit `index.html` verglichen. Die Netzwerkprobe prüft Browser auf demselben Rechner. Sie simuliert keine geografisch getrennten Teams.
