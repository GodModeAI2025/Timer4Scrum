# Timer4Scrum

[Im Browser öffnen](https://godmodeai2025.github.io/Timer4Scrum/) · [Quellen und Lizenzen](docs/QUELLEN.md)

Ein gemeinsamer Timer und ein Tisch zum verdeckten Schätzen. Die einzelne Datei `index.html` enthält die Oberfläche, die Uhr und die Karten. Für die gemeinsame Sitzung verwende die HTTPS-Seite.

## Von der Idee bis zum Konsens

1. Wähle die Sprintdauer. Daily dauert 15 Minuten. Planning verwendet zwei Stunden pro Sprintwoche, Review und Retro je eine Stunde. Alle Vorschläge sind frei anpassbar. Mit einem Wisch auf der Uhr änderst du die Minuten. Eigene Zeiten sind sekundengenau.
2. Plane eine Agenda oder stelle direkt eine Story vor. Die Uhr unterstützt Start, Pause, Fortsetzen, Zurücksetzen, Zuschläge, Überziehung, lokale Tonsignale und Vollbild. Für mehrere Themen können die Abschnitte automatisch aufeinander folgen.
3. Unter „Team einladen“ einen Raum starten. Link, QR oder Code weitergeben. Die Leitung bestätigt jeden Gast mit Rolle. Die Schätzuhr folgt einem gemeinsamen Endzeitpunkt mit Laufzeitmessung. Netzwerkverzögerungen können zu kurzzeitigen Unterschieden führen.
4. Eine Figur am Tisch entspricht einem Platz. Die Moderation kann sich enthalten, der Product Owner steuert Kontext bei, die Entwicklung schätzt. Für einen gemeinsamen Bildschirm gibt es zusätzliche Plätze vor Ort. Eine Person nach der anderen bedient das Gerät.
5. Als Karten sind modifizierte und klassische Fibonacci-Folgen, T-Shirt-Größen und eine kleine Reihe enthalten. Eigene Sets mit Werten, Erklärungen, Reihenfolge, Farben und Sonderkarten lassen sich speichern, exportieren und importieren.
6. Online wird bis zur Aufdeckung nur ein Prüfwert mit frischem Zufallswert verwendet. Die Leitung sammelt nach Freigabe die Karten, prüft sie und zeigt die Werte zusammen. Wenn eine Karte fehlt, bleibt die Anzeige verdeckt. Auf einem gemeinsam benutzten Gerät liegen die lokalen Karten im selben Browserprofil.
7. Niedrigste und höchste Werte besprechen, Fragen klären, neu schätzen und Konsens festhalten. Protokoll als CSV, JSON oder über die Druckfunktion sichern. Die Sitzungssicherung enthält keine geheimen Karten und keine Zugangscodes.

## Grenzen

Die Leitung vermittelt die Sitzung im geöffneten Tab mit bis zu zehn Online-Gästen. Beim Schließen bleiben die zuletzt gespeicherten Storys, Zeitfenster und Ergebnisse lokal erhalten. Nach einem Ausfall den Workshop erneut öffnen und für einen direkten Raum den Code weiterverwenden. Bei Verlust einer verdeckten Karte die Wahl wiederholen. Wer seine Browserdaten löscht, verliert lokale Workshops ohne Dateisicherung. Das öffentliche Relay ist ein begrenzter Testdienst.

## Entwicklung

`npm run build` erzeugt die eigenständige HTML-Datei aus `src/`. Für die Browserabnahme `npm ci`, `npx playwright install chromium webkit` und `npm test` verwenden. Die WebMCP-Abfrage liefert ausschließlich Uhrzustand und Zählwerte.

[Anleitung für die Browser- und Wiederanlaufprüfung](docs/TESTS.md) · `node tools/vorschau.cjs` rendert die Linkvorschau aus eigenen Grafiken.
