# Testfälle Otter-Uhr (Ticket #19): AK-19.5 und AK-19.6

Rolle: Tester. Die vollständigen Testfälle zu AK-19.1 bis AK-19.20 stehen im Ticket #19, Kommentar «Tester: Testfälle Otter-Uhr» (4. Dezember 2026). Diese Datei gibt den **aktuellen Stand für AK-19.5 und AK-19.6** wieder. Wo sie vom Kommentar abweicht, gilt diese Datei.

## Änderung vom 7. Dezember 2026: zwei Ziffern

Grundlage: Ticket #19, «Koordinator: Wunsch von Michael zur Eingabe» (7. Dezember 2026). Michael: «Bei den minuten sollen zwei 00 als eingabe möglich sein, also bei stdunden und minuten je zwei zahlen».

- Die Felder «Stunde» und «Minuten» (bei der Zeitspanne das Feld «Minuten») nehmen je zwei Ziffern.
- Eine führende Null bleibt stehen: «0», «0» ergibt «00», «0», «5» ergibt «05», «0», «3» ergibt «03». Die Anzeige behält, was das Kind getippt hat.
- «00» bei den Minuten ist bei voller Stunde richtig, «0» weiterhin auch.
- Ein drittes Zeichen wird nicht angenommen.
- Mauer, Reihe, Puzzle und Kiosk bleiben wie bisher: Dort wird eine «0» durch die nächste Ziffer ersetzt.

**Überholt:** T-19.5.4 in der Fassung vom 4. Dezember («Eingabe «00» ergibt «0» (führende Null wird ersetzt)»). Die neue Fassung steht unten.

## AK-19.5 Antwortregeln (Prüfung je Feld)

- **T-19.5.1** Lösung 3 : 45: Stunde 3 richtig, 15 richtig; 4, 2, 9, 0, 24, 27 falsch. Erwartet: ja.
- **T-19.5.2** Lösung 12 : 30: Stunde 12 richtig, 0 richtig, 24 falsch. Erwartet: ja.
- **T-19.5.3** Lösung 1 : 15: 1 und 13 richtig, 0 und 12 falsch. Erwartet: ja.
- **T-19.5.4 (neu gefasst, 7. Dezember 2026)** Minuten zählen nur genau, der Wert entscheidet, nicht die Schreibweise:
  - Lösung 6 : 00: Minuten «00» richtig, «0» richtig. Kein Fehler, keine Vorprüfung.
  - Lösung 4 : 05: Minuten «05» richtig, «5» richtig.
  - Nach «richtig» zeigt das Minutenfeld zwei Stellen: bei Eingabe «5» steht «05», bei Eingabe «0» steht «00»; bei Eingabe «05» oder «00» bleibt es so.
  - Erwartet: ja.
- **T-19.5.5** Gleiche richtige Stunde in zwei Formen (3 und 15) erzeugt keinen Fehler und keinen Eintrag in `seen`. Die Stunde bleibt so stehen, wie sie getippt wurde («15»). Erwartet: ja.
- **T-19.5.6** Die Erweiterung der Prüfung (zwei richtige Werte je Feld) lässt Mauer, Reihe, Puzzle und Kiosk unverändert. Erwartet: deren Tests grün.
- **T-19.5.7 (neu)** Führende Null bei der Stunde: Lösung 4 : 05, Eingabe «04» : «05» ist richtig, beide Felder zeigen danach «04» und «05». Lösung 12 : 30, Stunde «00» ist richtig (wie 0). Erwartet: ja.
- **T-19.5.8 (neu)** Führende Null ändert nichts an falsch: Lösung 3 : 15, Eingabe «03» : «00» ergibt Stunde grün, Minuten orange, ein Fehler. Erwartet: ja.
- **T-19.5.9 (neu)** Gleiche falsche Zahl in zwei Schreibweisen zählt einmal: Lösung 3 : 45, Minuten «05» prüfen (falsch), dann «5» prüfen (falsch). Erwartet: `errors` steigt nur beim ersten Mal (Wert 5 ist derselbe Fehler). Ebenso Stunde «04» und danach «4».

## AK-19.6 Eingabe

- **T-19.6.1 (ergänzt)** Je Feld höchstens zwei Zeichen, kein automatischer Sprung ins andere Feld:
  - Stunde «1», «2», «3» ergibt «12».
  - Minuten «4», «5», «6» ergibt «45».
  - Minuten «0», «0», «7» ergibt «00».
  - Minuten «0», «5», «5» ergibt «05».
  - Erwartet: Das dritte Zeichen wird nicht angenommen, das aktive Feld bleibt dasselbe.
- **T-19.6.2 (ergänzt)** Löschen: Die Rücktaste entfernt das letzte Zeichen, ein leeres Feld bleibt leer. Aus «05» wird mit der Rücktaste «0»; danach «0» tippen ergibt «00» (nicht «0»). Erwartet: ja.
- **T-19.6.3** Start: aktives Feld «Stunde», bei der Zeitspanne «Minuten». Erwartet: ja.
- **T-19.6.4** Tastatur «:» und «.» wechseln von «Stunde» zu «Minuten», im Feld «Minuten» ohne Wirkung; wer «3:15» tippt, hat 3 und 15; wer «03:05» tippt, hat «03» und «05». Erwartet: ja.
- **T-19.6.5** Ein oranges Feld wird beim ersten Tippen ersetzt (auch «03» oder «00»), ein grünes nimmt keine Ziffer an. Erwartet: wie Kiosk.
- **T-19.6.6 (neu)** Führende Null bleibt in der Anzeige: Minuten «0», «0» zeigt «00»; «0», «3» zeigt «03»; «0», «5» zeigt «05»; Stunde «0», «3» zeigt «03». Das gilt auf dem Bildschirm (Feld und `aria-label`) vor und nach dem Prüfen. Erwartet: ja.
- **T-19.6.7 (neu)** Zeitspanne (Station 3c und Folgende): das Feld «Minuten» nimmt «05» und «00» wie bei der Uhrzeit; ein drittes Zeichen geht nicht. Erwartet: ja.
- **T-19.6.8 (neu)** Andere Spiele unverändert: In Mauer, Reihe, Puzzle und Kiosk ergibt «0», «3» weiterhin «3» (die «0» wird ersetzt). Erwartet: ja, deren Tests grün.

## Browserprüfungen zu AK-19.5 und AK-19.6 (nach dem Bau)

Fenstergrössen: iPad hoch (810 × 1080), iPad quer (1080 × 810), Desktop (1280 × 800).

- **B-19.6.1** Ziffernblock auf dem Bildschirm: Lösung mit vollen Stunden, «0», «0» bei Minuten tippen, Anzeige «00», «Prüfen» ergibt grün. Erwartet: ja, in allen drei Grössen.
- **B-19.6.2** Tastatur am Desktop: «0», «7», «:», «0», «0», «Enter» bei Lösung 7 : 00 ergibt beide Felder grün mit «07» und «00». Erwartet: ja.
- **B-19.6.3** Schnelles Tippen: «0», «0», «7», «7» rasch hintereinander, Anzeige bleibt «00», kein Sprung ins andere Feld. Erwartet: ja.
- **B-19.6.4** Rücktaste auf dem Block: «05» → «0» → «0» tippen → «00». Erwartet: ja.
- **B-19.6.5** Die Felder fassen zwei Ziffern ohne Abschneiden und ohne dass die Uhr springt (iPad hoch und quer, Desktop). Erwartet: ja.

## Offene Handprüfungen (nicht automatisch prüfbar)

- Am echten iPad mit dem Finger «0», «0» und «0», «5» tippen: Anzeige, Rücktaste, keine doppelten Eingaben bei schnellem Tippen.
- Mit dem Kind: Versteht es, dass «00» und «0» beide gelten, und stört die stehende «0» beim Weitertippen nicht?

## Hinweis (nicht von mir zu ändern)

`docs/spielmechanik.md` (Pädagogin) sagt allgemein «Eine führende Null wird ersetzt». Für die Otter-Uhr gilt das seit dem 7. Dezember 2026 nicht mehr; die Pädagogin führt den Text nach.
