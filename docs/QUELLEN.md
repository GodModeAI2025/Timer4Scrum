# Quellen und Lizenzstand

Die App und ihre grafischen Bedienelemente sind Eigenentwicklungen. Das GitHub-Zeichen gehört GitHub, Inc. und verlinkt auf das jeweilige Repository. Siehe https://github.com/logos für die Markenvorgaben.

Die Verbindungslogik stammt aus der eigenen HTML-Projektfamilie und wurde für diese Anwendung angepasst. Grundlage sind https://github.com/GodModeAI2025/mosaikbucht/tree/1af3e040277187173f60c7da43ed26090f3ff06b und https://github.com/GodModeAI2025/orbitrennen/tree/498676e5e1a13c548a56cfce5c71c4b6977c497b. Die eingebundenen Komponenten qrcode-generator 2.0.4 von Kazuhiko Arase und @daviroo/iroh-web 0.1.2 von David Borthwick werden unter ihren MIT-Bedingungen verwendet. TRANSPORT.txt und RELAY-NOTICES.txt enthalten die Lizenztexte und weitere Hinweise der eingebetteten Komponenten. Beide sind über die App offline zugänglich.

Die Gestaltung orientiert sich an den beiden Apple-Design-Leitfäden von Peilin Wu und Emil Kowalski. Die Referenzen und ihre MIT-Hinweise stehen in TRANSPORT.txt. Sie werden bei der Gestaltung herangezogen. Die App verwendet Systemschrift, eigene Piktogramme, native Browsersteuerung und respektiert die Systemeinstellungen für Kontrast und reduzierte Bewegung.

Die optionale Netzvermittlung verwendet das PeerServer-Protokoll (https://github.com/peers/peerjs-server), WebRTC (https://www.w3.org/TR/webrtc/) und auf Wunsch ein iroh-Relay (https://docs.iroh.computer/add-a-relay). Der Betrieb externer Dienste unterliegt deren Bedingungen. Es wird kein Servercode dieser Dienste ausgeliefert.

Entwicklungswerkzeuge sind Node.js (MIT und weitere Komponenten), Playwright (Apache-2.0), axe-core (MPL-2.0), pngjs (MIT) und jsQR (Apache-2.0). Sie sind nicht in die Browserdatei eingebunden.

## Methodik

Die öffentlich zugänglichen Zeitvorschläge der [Zeitfenster-Referenz](https://timebox.sprinteins.com/#/tab/eventTimer) dienen der funktionalen Orientierung. Die praktische Umsetzung, das Kartendesign, die Bedienoberfläche und die erzeugten Klänge sind eigenständig. Die vorgeschlagenen Zeiten sind editierbar. Der Modus für Planning Poker folgt dem beschriebenen Ablauf des Teams. Die verdeckte Wahl nutzt die Web Crypto API des Browsers.

[Versionen und Lizenzen der npm-Pakete](ABHAENGIGKEITEN.md) aus den jeweiligen Sperrdateien.

Die [Chrome-Dokumentation zu WebMCP](https://developer.chrome.com/docs/ai/webmcp) beschreibt die Browser-Schnittstelle, das Freischalten der Vorschaufunktion und die Prüfung der Werkzeuge. Die Hilfe zeigt ein eigenes Beispiel für diese Anwendung.
