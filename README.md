# MEYERS CHRISTMAS JEOPARDY

Version 2.0 für zwei bis sechs Teams

## Spielen

1. [index.html auf GitHub öffnen](https://github.com/KarmaKami994/Jeopardy/blob/main/index.html) und oben rechts **Download raw file** wählen.
2. Die heruntergeladene `index.html` per Doppelklick in einem aktuellen Browser öffnen. Die Datei enthält das gesamte Spiel, einschliesslich Three.js, Schriften und Winterdorf. Es braucht weder Internet noch einen Server.
3. Teamnamen eintragen, Zeit und Optionen wählen und **Spiel starten** drücken. Ton und Vollbild befinden sich oben rechts.

**Richtig** vergibt die Punkte, schliesst das Feld für weitere Versuche und wechselt das Team. Die Lösung lässt sich anschliessend einblenden. **Falsch** wechselt das Team und lässt das Feld offen. Im Kids-Modus entfällt der Punktabzug. Bei aktivierten Daily Doubles zählen zwei zufällig ausgewählte Felder doppelt. Der Timer dient als Hinweis. Die Spielleitung entscheidet auch bei abgelaufener Zeit.

| Taste | Aktion |
| --- | --- |
| F | Vollbild ein- oder ausschalten |
| Esc | Dialog schliessen |
| Z | Letzte Wertung rückgängig machen |

Das Spiel speichert die Partie lokal, sofern der Browser dies zulässt. Am besten dieselbe Datei im selben Browser verwenden. Die letzten 15 Wertungen lassen sich bis zum Neuladen rückgängig machen. Ohne WebGL 2 bleibt die Landschaft statisch. Die Systemeinstellung für reduzierte Bewegung pausiert die Animation.

## Änderungen am Spiel

Die sieben Kategorien und 35 Fragen aus Version 1 stehen in [src/questions.js](src/questions.js). Pro Kategorie gibt es fünf Fragen. Nach Änderungen die HTML-Datei mit Node.js und npm neu erstellen.

```sh
npm ci
npm run build
npm test
```

Der Offline-Test verwendet Microsoft Edge. Mit der Umgebungsvariable `BROWSER=chrome` lässt er sich mit installiertem Chrome ausführen. Zum Spielen genügt weiterhin die erzeugte `index.html`.

Die Lizenzen von Three.js, Cinzel und Nunito Sans stehen in der HTML-Datei. [Hintergrundillustration und Prompt](src/illustration.md)
