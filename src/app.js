Object.assign(glyphs,{
  bell:"M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3ZM10 20q2 3 4 0M12 2v1",
  silent:"m3 3 18 18M6 8v6l-2 3h12M9 4a6 6 0 0 1 9 5v4M10 20q2 3 4 0",
  reset:"M4 5v6h6M4 11a8 8 0 1 1 1 6"
});
const features={
  check:()=>[
    ["Verdeckte Wahl",globalThis.crypto?.subtle,"Nutze die HTTPS-Seite."],
    ["Klangsignale",window.AudioContext||window.webkitAudioContext,"Die Uhr signalisiert das Ende auch sichtbar."],
    ["Vollbild",document.fullscreenEnabled,"Die Fokusansicht bleibt verfügbar."],
    ["Bildschirm wach halten",!!navigator.wakeLock,"Die Systemsteuerung kann das Display ausschalten."]
  ],
  help:`<h3>1 · Zeit setzen</h3><p>Wähle die Sprintlänge und anschließend einen Termin. Daily erhält 15 Minuten, Planning zwei Stunden pro Woche, Review und Retrospektive je eine Stunde pro Woche. Das sind anpassbare Vorschläge. Eine eigene Zeit kannst du sekundengenau eingeben.</p>
    <p>Ziehe die ruhende Anzeige nach oben oder unten. Leertaste startet und pausiert die Uhr, solange kein Bedienelement fokussiert ist. Nach Ablauf zeigt das Plus die zusätzliche Zeit. Die Fokusansicht blendet die übrige Oberfläche aus.</p>
    <h3>2 · Story vorstellen</h3><p>Wechsle zu Planning Poker. Beschreibe Ziel und Akzeptanzkriterien. Lege für die Diskussion zum Beispiel drei bis fünf Minuten fest. Größere Mengen kannst du zuerst mit T-Shirt-Größen einordnen.</p>
    <h3>3 · Team und Karten</h3><p>Lade das Team ein oder trage nacheinander Plätze „vor Ort“ ein. Die Moderation steuert die Runde und kann selbst aussetzen. Der Product Owner klärt Fragen. Die Entwicklung wählt verdeckt.</p>
    <p>Unter dem Namen des Kartensets findest du Vorlagen und kannst eigene Karten erstellen. Gib Werte, Bedeutung und Farbe ein. Die Reihenfolge bestimmt, was niedrig und hoch ist. „?“ bedeutet Klärungsbedarf, „∞“ Teilung und „☕“ Pause.</p>
    <h3>4 · Gemeinsam aufdecken</h3><p>Eine Online-Wahl übermittelt erst einen Prüfwert. Bis zur Aufdeckung kannst du umwählen. Die Moderation löst die gemeinsame Anzeige aus. Wenn eine Antwort fehlt, bleibt die Runde verdeckt. Das Schätzzeitfenster gibt nur ein Signal.</p>
    <h3>5 · Abweichungen besprechen</h3><p>Lasst niedrigste und höchste Schätzung kurz begründen. Wählt bei Bedarf erneut und vereinbart einen Konsens. Unter „Ergebnisse“ stehen alle aufgedeckten Runden als CSV und JSON bereit.</p>
    <h3>Wiederaufnahme</h3><p>Eine direkte Sitzung kann die Leitung über den gespeicherten Code wieder öffnen. Gäste verbinden sich im bisherigen Tab erneut. Für einen neu gestarteten Relay-Raum gibt es einen neuen Link. Eine Sicherung enthält keine verdeckten Werte.</p>`,
  privacy:`<p>Workshops, Agenda, Vorlagen und Ergebnisse liegen im Speicher deines Browsers. Im Teamraum teilt die Leitung die geöffnete Sitzung inklusive aufgedeckter Werte, Kommentare und Storys mit allen zugelassenen Gästen.</p>
    <p>Online bleibt deine Wahl samt Zufallswert bis zur gemeinsamen Freigabe auf deinem Gerät. Beim Aufdecken prüft die Leitung die Karte und verteilt erst nach vollständiger Prüfung die Ergebnisse. Das ist eine Moderationshilfe unter vertrauten Beteiligten. Das geteilte Gerät für Vor-Ort-Plätze speichert deren Karten gemeinsam. Nutzt bei Bedarf getrennte Geräte.</p>`,
  webmcp:{name:"get_workshop_status",description:"Liest Uhrzustand, Restzeit, Zahl bestätigter Stimmen und Rundenphase",privacy:"Es gibt keine Kartenauswahl, Namen, Texte oder Raumcodes preis.",
    example:"Wie viel Zeit bleibt uns und wie viele Personen haben schon geschätzt?",
    read:()=>({uhr:session.clock.phase,sekunden:Math.ceil(clockValue()/1000),phase:session.round.stage,stimmen:Object.keys(session.round.pledges).length,erwartet:voters().length})}
};
restoreWorkshop(getLocal("work:"+getLocal("current","")));if(!getLocal("work:"+session.id))persist();
initApp();setupTimer();setupPoker();setupSession();refreshPage();
delegate("sections","pane",pane=>goTo(pane));
document.addEventListener("pointerdown",activateSound,{once:true});
document.addEventListener("keydown",activateSound,{once:true});
