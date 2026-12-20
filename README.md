# MEYERS CHRISTMAS JEOPARDY

Version 2.1 für zwei bis sechs Teams

**Wissen ist Glückssache** ist beim ersten Start vorausgewählt. Die fünf Kategorien enthalten jeweils fünf Fragen für 100 bis 500 Punkte. Die Originalrunde mit 35 Fragen bleibt über die Auswahl auf dem Startbildschirm verfügbar.

Die Spielleitung kann das [Moderationsblatt mit Lösungen, Erklärungen und Sprüchen](Meyers-Jeopardy-Moderationsblatt.txt) separat auf dem Handy öffnen. Das [Fragenset als JSON](wissen-ist-glueckssache.json) ist bereits in der HTML-Datei enthalten.

## Spielen

1. [index.html auf GitHub öffnen](https://github.com/KarmaKami994/Jeopardy/blob/main/index.html) und oben rechts **Download raw file** wählen.
2. Die heruntergeladene `index.html` per Doppelklick in einem aktuellen Browser öffnen. Die Datei enthält das gesamte Spiel, einschliesslich Three.js, Schriften und Winterdorf. Es braucht weder Internet noch einen Server.
3. Fragenset auswählen, Teamnamen eintragen, Zeit und Optionen wählen und **Spiel starten** drücken. Ton und Vollbild befinden sich oben rechts.

## Fragensets

- **Admin → Neues Set** öffnet den Editor. Gib dem Set einen Namen und erstelle bis zu sieben Kategorien. Pro Kategorie ist eine Frage je Punktwert möglich (100, 200, 300, 400, 500). Jede Kategorie braucht mindestens eine Frage mit Antwort. Leere Zeilen kannst du überspringen.
- **Admin → JSON importieren** nimmt eine Datei oder eingefügten JSON-Text an. Eine [Vorlage](vorlage.json) gibt es auch direkt im Spiel. Gleichnamige Importe erhalten einen Nummernzusatz.
- **Bearbeiten** öffnet ein bestehendes Set. Der Pfeil lädt ein einzelnes Set als JSON herunter. Der Papierkorb löscht es nach Bestätigung. Eine laufende Runde behält ihre Fragen bis zum nächsten Spiel.
- **Spiel als HTML speichern** schreibt alle aktuellen Sets samt Spiel in eine einzelne offline nutzbare Datei. Im Speicherdialog kannst du die bisherige HTML-Datei ersetzen oder einen neuen Namen wählen. Bei einem automatischen Download öffnest du anschliessend die neue Datei.

**Wichtig** — Nach dem Bearbeiten, Importieren oder Löschen bleiben Änderungen zunächst im Browser, sofern lokaler Speicher erlaubt ist. Speichere die HTML-Datei erneut, bevor du sie weitergibst oder auf einem anderen Gerät öffnest. Die Datei enthält die Fragensets und die Auswahl für die nächste Runde. Teamnamen und Spielstände bleiben im Browser.

### Fragenset im Chat erstellen lassen

Hänge die Vorlage an und passe diese Bitte an dein Thema an.

> Erstelle eine JSON-Datei im Format der Vorlage für eine Weihnachtsrunde auf Deutsch. Erstelle sieben Kategorien mit je fünf Fragen. Verwende pro Kategorie die Zahlen 100, 200, 300, 400 und 500 je einmal als points. Je mehr Punkte, desto schwieriger die Frage. Formuliere jeweils eine kurze, eindeutige Antwort.

**Richtig** vergibt die Punkte, schliesst das Feld für weitere Versuche und wechselt das Team. Die Lösung lässt sich anschliessend einblenden. **Falsch** wechselt das Team und lässt das Feld offen. Im Kids-Modus entfällt der Punktabzug. Bei aktivierten Daily Doubles zählen zwei zufällig ausgewählte Felder doppelt. Der Timer dient als Hinweis. Die Spielleitung entscheidet auch bei abgelaufener Zeit.

| Taste | Aktion |
| --- | --- |
| F | Vollbild ein- oder ausschalten |
| Esc | Dialog schliessen |
| Z | Letzte Wertung rückgängig machen |

Das Spiel speichert die Partie lokal, sofern der Browser dies zulässt. Am besten dieselbe Datei im selben Browser verwenden. Die letzten 15 Wertungen lassen sich bis zum Neuladen rückgängig machen. Ohne WebGL 2 bleibt die Landschaft statisch. Die Systemeinstellung für reduzierte Bewegung pausiert die Animation.

## Änderungen am Spiel

Die sieben Kategorien und 35 Fragen der Originalrunde stehen in [src/questions.js](src/questions.js). Nur für Änderungen am Programm braucht es Node.js und npm. Ein Build erzeugt die `index.html` mit beiden mitgelieferten Runden neu. Sichere eigene Sets vorher als separate HTML-Datei oder JSON.

```sh
npm ci
npm run build
npm test
```

Der Offline-Test verwendet Microsoft Edge. Mit der Umgebungsvariable `BROWSER=chrome` lässt er sich mit installiertem Chrome ausführen. Zum Spielen genügt weiterhin die erzeugte `index.html`.

Die Lizenzen von Three.js, Cinzel und Nunito Sans stehen in der HTML-Datei. [Hintergrundillustration und Prompt](src/illustration.md)
