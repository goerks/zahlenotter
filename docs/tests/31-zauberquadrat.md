# Testfälle Zauberquadrat (Ticket #31)

Rolle: Tester. Diese Datei gibt den aktuellen Stand der Abnahmekriterien und Testfälle wieder, zusammengeführt aus zwei Kommentaren im Ticket #31: «Tester: Abnahmekriterien und Testfälle Zauberquadrat» und «Tester: Testfälle nachgeführt» (beide 8. Dezember 2026). Wo der zweite Kommentar einen Testfall ersetzt, steht hier die neue Fassung. Station 3a (10 bis 90, nur Zehner) hat die Pädagogin am 8. Dezember 2026 bestätigt. Den Wortlaut des allgemeinen Folgefehler-Satzes hat UX in «UX: Sätze zum Folgefehler» festgelegt: «Zwei orange Zahlen passen zusammen. Prüf zuerst das Feld mit dem dicken Rand.»

**Nachgeführt am 9. Dezember 2026** (Stand des Zweigs e9446d7) nach «Tester: Prüfbericht PR 32», «UX: Review PR 32» (UX hat die Abweichungen von Dev angenommen), «Koordinator: Entscheide von Michael zur Nachbesserung PR 32» und «Dev: Nachbesserung PR 32». Geändert: AK-31.11 (Rest ergänzt), AK-31.12, AK-31.15, AK-31.20, AK-31.23, AK-31.24, T-31.11.2, T-31.16.2, T-31.20.1, T-31.24.1, B-31.4, B-31.5, B-31.7, B-31.10, B-31.11, B-31.13, B-31.19, B-31.21, H-31.1. Neu: T-31.12.9, T-31.24.4, B-31.23 bis B-31.26, H-31.10.

**Nachgeführt am 16. Dezember 2026** (Ticket #33, Ziffernleiste, Zweig `feature/33-ziffernleiste`, Stand 913807d): AK-31.23 im Wortlaut aus «Tester: Testfälle nachgeführt» (#33, 9. Dezember 2026), dazu der offene Punkt aus dem Bau; B-31.4 und B-31.5 auf die Ziffernleiste umgestellt. Die übrigen Kriterien bleiben.

Abkürzungen: **T** = automatisch (Vitest, `tests/zauber.test.ts`, Testnamen mit AK- und T-Nummer), **B** = Browserprüfung (Playwright, nur in der Sitzung), **H** = Handprüfung (offen: echtes iPad, Kind, Papier). **S** = Schild (Index 0 der Aufgabe), **F1 bis F9** = Felder in Lesereihenfolge (Index 1 bis 9). Linien: Reihe 1 bis 3, Spalte 1 bis 3, ↘ (F1, F5, F9), ↙ (F3, F5, F7).

**Feste Beispiele:**
- **Q0** (Lo-Shu, Summe 15): F1 bis F9 = 8 1 6 / 3 5 7 / 4 9 2.
- **Q1** (Summe 30, Mitte 10, a = 3, b = 1): 9 14 7 / 8 10 12 / 13 6 11.
- Muster **P2** = Lücken {F2, F8} (sofort), **PK** = Lücken {F2, F4, F6, F8} (sofort), **PE** = Lücken {F1, F2, F4, F5} (Reihenfolge nötig).

## Abnahmekriterien

- **AK-31.1 Generator gültig:** Jede Aufgabe ist ein gültiges 3×3-Zauberquadrat: alle 8 Linien haben dieselbe Summe, und sie steht in S. Die 9 Zahlen sind ganz, positiv und verschieden und liegen im Zahlenraum der Station (2a 1 bis 9 mit Summe 15; 2b bis 2d 1 bis 20; 3a 10 bis 90, nur Zehner, Summe 150; 3b und 3c 1 bis 99). Felder höchstens zweistellig.
- **AK-31.2 Deterministisch:** Eine Aufgabe ist Typ `Z` + Stufe + Station + Seed. Gleicher Code ergibt dieselbe Aufgabe (Quadrat, Lücken, Startsatz). Kein `Math.random` im Generator und beim Zeichnen.
- **AK-31.3 Stationen:** `STATIONS.Z` hat genau 2a, 2b, 2c, 2d, 3a, 3b, 3c mit den Namen aus dem Entwurf; Klasse 1 ist leer; Standard 2c und 3c (für immer fest); zwischen zwei Stationen ändert sich genau eine Stellschraube.
- **AK-31.4 Lücken und eindeutige Lösung:** 2a und 2b haben 2 Lücken, 2c bis 3c 4 Lücken (3c dazu S). 2a bis 2c sind «sofort lösbar», 2d bis 3c brauchen eine Reihenfolge. In 3c ist mindestens 1 Linie voll. Jede Aufgabe ist allein über «Linie mit genau 1 Lücke» vollständig lösbar, und das Ergebnis ist die einzige Lösung.
- **AK-31.5 Codes:** `Z2-…` = 2c, `Z3-…` = 3c, `Z2A-`, `Z2B-`, `Z2D-`, `Z3A-`, `Z3B-` die anderen; `Z2C-` wird `Z2-`, `Z3C-` wird `Z3-`. Ungültig (`null`): `Z1-…`, `Z1A-` bis `Z1D-`, `Z3D-`, `Z2E-`, `Z4-`.
- **AK-31.6 Keine Doppel:** In einer Einheit von 5 und auf einem Blatt von 6 kommt kein Schlüssel zweimal vor (Schlüssel = S und alle Zahlen in ihrer Lage, ohne Lücken; Regel aus #28). Gedreht oder gespiegelt ist eine andere Aufgabe.
- **AK-31.7 Bisheriges bitgleich:** Die Fingerabdrücke von M, R, H, K, U (Aufgaben, Verhalten, Blätter) sind gleich wie auf `main` 1e04e0f; `U_FINGERABDRUCK`, `U_BLATT_FINGERABDRUCK` und `tests/prototype-gleich.test.ts` bleiben grün.
- **AK-31.8 Eingabe:** Ziffern ins aktive Feld; Felder höchstens 2 Ziffern, S in 3c höchstens 3; eine weitere Ziffer wird nicht angenommen; Löschen nimmt die letzte Ziffer; «0» und dann «5» ergibt «5» (keine führende Null). Start: erstes leeres Feld aktiv, in 3c S. Tab und ←/→ in der Reihenfolge S (nur 3c), F1 bis F9, nur offene Felder (leer oder orange).
- **AK-31.9 Prüfen und Orange:** Prüfen erst, wenn alle Felder (und in 3c S) voll sind, sonst Satz und nichts gefärbt, nichts gezählt. Dann je Feld: richtig grün und gesperrt, falsch orange (nie rot) und bearbeitbar. Ein Fehler je Feld und Wert zählt einmal.
- **AK-31.10 Folgefehler:** Ein oranges Feld, das mit den Zahlen des Kindes in einer Linie aufgeht, in der ein anderes Feld oder das Schild orange ist, ist erklärbar. Orange Felder, die so verbunden sind (auch über mehrere Schritte), bilden eine Gruppe. Ursache ist jedes nicht erklärbare orange Feld und immer das orange Schild. Hat eine Gruppe keine Ursache, wird genau ein Feld zur Ursache: das erste Feld der Gruppe, das sich mit sicheren Zahlen (gegeben oder grün) prüfen lässt, sonst das erste Feld der Gruppe (Reihenfolge S, F1 bis F9). Alle anderen orangen Felder sind Folgefehler. Nur eine Ursache mit neuem Wert zählt als Fehler. Ein Folgefehler zählt auch später nicht, solange derselbe Wert im Feld steht. Erst ein anderer falscher Wert in diesem Feld zählt. S ist nie Folgefehler. Fokus und Satz zeigen auf dasselbe Feld, die erste Ursache. Es zählt immer mindestens 1 Fehler, wenn ein Feld orange ist.
- **AK-31.11 Sätze nach «falsch»:** Der Satz richtet sich nach der ersten Ursache: Ist S orange, kommt der Satz zum Schild. Hat die Ursache einen Folgefehler, der direkt über eine Linie mit ihr verbunden ist, kommt der Satz mit beiden Zahlen («Die ‹Folgefehler› passt zu deiner ‹Ursache›. Prüf zuerst die ‹Ursache›.»). Steht eine der beiden Zahlen in einem weiteren **orangen** Feld, kommt der allgemeine Satz. Gegebene und grüne Zahlen zählen dabei nicht. Sonst kommt der Satz zur Fehlerart der Ursache (Summe, Zehner, knapp, Dreher, sonst). Dazu gilt weiter (Rest aus der ersten Fassung): Befund in der Reihenfolge Schild → Folgefehler → Summe statt Lücke → Zehner → knapp → Dreher → sonst, mit den Sätzen und Zahlen aus dem UX-Design (mit den von UX am 9. Dezember 2026 angenommenen Abweichungen, siehe AK-31.24). Fehlerarten im Speicher bleiben die vier bekannten.
- **AK-31.12 Hilfen:** Stufe 1 Linie mit genau 1 unbekanntem Feld gelb, Lücke aktiv (durch das gewählte Feld, sonst die nächste); in 3c bei unbekanntem S die erste volle Linie. Stufe 2 Rechenkarte zur Linie («8 + ? + 6 = 15», 3c «4 + 9 + 2 = ?»). Stufe 3 deckt das erste nicht grüne Feld auf (in 3c zuerst S). Nach «Aufdecken» schliessen Rechenkarte und gelbe Linie; eine in dieser Aufgabe bezahlte Rechenkarte bleibt bezahlt. Getippte, nicht geprüfte Zahlen zählen nicht als bekannt.
- **AK-31.13 Kosten und Sterne:** Klasse 2: Stufe 1 und 2 gratis, Stufe 3 1 Hilfepunkt. Klasse 3: Stufe 1 gratis, Stufe 2 1 Hilfepunkt einmal je Aufgabe, Stufe 3 1 Hilfepunkt. Schild am Knopf nennt die Kosten der nächsten Stufe. Sterne aus Fehlern plus Hilfepunkten wie überall (0 = 3, 1 bis 2 = 2, ab 3 = 1).
- **AK-31.14 3c Schild als Eingabe:** In 3c ist S ein Eingabefeld (Knopf im Schild), wird geprüft wie eine Lücke, kann orange und grün werden; in 2a bis 3b ist S eine Zahl ohne Knopf.
- **AK-31.15 Nach dem Lösen:** Die 8 Linien leuchten nacheinander auf (Reihen, Spalten, ↘, ↙; 0,5 s je Linie), am Ende jeder Linie bleibt die Summe stehen, danach 0,8 s, dann das Sterne-Fenster (zusammen 4,8 s). Tippen auf die Bühne oder Enter überspringt. Tippen auf «Hilfe», «Prüfen» oder eine Taste des Ziffernblocks während dem Leuchten beendet es ebenfalls und zeigt sofort das Sterne-Fenster (Entscheid von Michael, 9. Dezember 2026); Aufgabe, Hilfen, Fische und Sterne ändern sich dadurch nicht. Bei «weniger Bewegung» stehen alle 8 Summen sofort da, das Fenster kommt nach 1,5 s oder auf Tippen/Enter. Der Fortschritt ist vor dem Leuchten gespeichert; Verlassen während dem Leuchten öffnet später kein Fenster.
- **AK-31.16 Tastatur und ↑/↓ (AK-24.1):** ↑/↓ führen über `feldSenkrecht` nach der Lage zum nächsten offenen Feld darüber bzw. darunter (bei Gleichstand das linke); in 3c erreicht ↑ aus der obersten offenen Reihe S und ↓ aus S die nächste Reihe mit offenem Feld (Mitte zuerst); Reihen ohne offenes Feld werden übersprungen; ohne Ziel bleibt das aktive Feld. Enter prüft (im Fenster: Weiter; beim Leuchten: überspringen). Ohne Wirkung bei offenem Fenster und Fokus im Code-Feld.
- **AK-31.17 Pfad:** Zeile «Klasse 1» mit Schild, ohne Stationen, mit der nicht antippbaren Pille «★ ab Klasse 2» (Bildschirmleser «Klasse 1: Dieses Spiel beginnt ab Klasse 2.»); Fluss ab 2a; Klasse 2 mit 4, Klasse 3 mit 3 Stationen und der Flagge auf Platz 4; «Station 1 von 7». Pfade von M, R, H, K, U unverändert.
- **AK-31.18 Einheit, Aufstieg, Angebot:** 5 Aufgaben je Einheit, Zusammenfassung, Fische, Flussfahrt wie bei den anderen Spielen; Aufstieg (5 gelöst, 4 von 5 sicher), kein Abstieg; Angebot «Das war knifflig!» nach zwei 1-Stern-Aufgaben mit leichterer Aufgabe aus der Station davor (3a → 2d; an 2a bleibt 2a); ein neues Kind beginnt bei 2a.
- **AK-31.19 Startseite:** Sechste Karte «Zauberquadrat» mit Bild, Satz «Jede Linie gibt gleich viel.», «Los geht’s», «Pfad ansehen», Station; `NEUESTER_STAND` = 5; wer bei 4 steht, hört einmal «Neu: das Zauberquadrat!»; ein neues Kind hört keinen Satz «Neu».
- **AK-31.20 Elternseite:** Kachel «Zauberquadrate gelöst», Fehlertabelle je Station «Zauberquadrat 1» bis «Zauberquadrat 7» (k = Nummer der Station, wie bei allen Spielen), Pfad mit Station, Station setzen nur auf 2a bis 3c.
- **AK-31.21 Speicher:** additiv, ohne Migration, ohne Verlust. Jeder Stand vor Ticket 31 (v3 mit U ohne Z, v3 ohne H/K/U, v2, v1) lädt unverändert, Z beginnt bei 2a. Kaputtes Z, fehlender oder werfender `localStorage` brechen die App nicht. Nichts vom Quadrat selbst (Zahlen, Hilfezustand) wird gespeichert; alte Schlüssel bleiben Byte für Byte gleich.
- **AK-31.22 Papierblatt und QR:** Wahl «Zauberquadrat (6 Quadrate)», Stufenwahl nur 2 und 3; 6 Quadrate in 2 Spalten zu 3 auf **einer** A4-Seite (auch 3c), Felder 16 mm, Schild je Quadrat (3c leeres Kästchen), Anleitung und Fuss «Fertig? Rechne jede Linie nach!», Lösung blau, sonst schwarz-weiss; Blätter je Station rein. Code und QR führen zum selben Blatt; «Blatt prüfen» wertet richtig, ohne Hilfen.
- **AK-31.23 Bildschirmgrössen** (Wortlaut nachgeführt mit Ticket #33, «Tester: Testfälle nachgeführt» vom 9. Dezember 2026):
  - Tablet hoch, Tablet quer, Desktop und Natel ohne waagrechten Überlauf.
  - Feldkante wie gebaut (UX-Formel, nie unter 72 px):
    - Tablet hoch: 820 × 1180 102,5 px, 768 × 1024 96 px
    - Tablet quer: 1180 × 820, 1180 × 740 und 1180 × 746 je **104 px**, 1024 × 768 **104 px**
    - Desktop: 1366 × 768, 1280 × 720 und 1440 × 900 je **104 px**
    - Natel: 72 px
  - Touchziele mindestens 48 px.
  - Tablet quer (auch 1180 × 740, 1180 × 746 und 1024 × 768, in allen Stationen samt 3c) und Desktop: zweispaltig, **Ziffernleiste in der rechten Spalte unter Plitsch**, Bühne ohne Scrollen ganz im Bild.
  - **Natel: Ziffernleiste fest unten (Ticket 33).**
  - Der Rand für Summen und Rechenkarte ist reserviert, nichts springt.
  - Farben und Masse nur aus Tokens.
  - **Offen (Abweichung im Bau von #33, Stand 913807d, Entscheid bei Michael):** Nach dem Befund von Michael vom 16. Dezember 2026 («iPad ohne Scrollen», Grössen variabel, nie unter 72 px) wird das Feld am Tablet hoch mit der Fensterhöhe kleiner: 820 × 1106 102,5 px, 820 × 1080 96,7 px, **768 × 1024 78 px** (statt 96 px). Tablet quer mit Safari-Leisten: 1180 × 700 100 px, 1180 × 680 93,3 px (bisher nicht festgelegt). Bis Michael entscheidet, gilt der Wortlaut oben; die Messwerte stehen im Prüfbericht von #33.
- **AK-31.24 Kind-Sicht und Zugang:** Plitsch höchstens 2 kurze Sätze; nach «falsch» stehen sie nach dem einleitenden «Fast! Die orangen Felder stimmen noch nicht.» (zusammen höchstens 4 kurze Sätze). Von UX am 9. Dezember 2026 angenommen: der Startsatz in 3c mit drei kurzen Sätzen («Alle Linien geben gleich viel. Wie viel? Schreib es oben ins Schild.»), das Zahlwort «Zwei» am Satzanfang im allgemeinen Folgefehler-Satz und der Zehner-Satz ohne zweites «Fast!» («Fast! Die orangen Felder stimmen noch nicht. Schau die Zehner nochmals an.»). Sonst Zahlen als Ziffern, Wort «Linie» statt «Zeile, Spalte, Diagonale»; keine Summen während dem Lösen; kein Rot, kein Zeitdruck, keine gemessene Zeit, keine Verlustangst, keine Zufallsbelohnung. Nicht nur Farbe (Linie mit dunklem Rand, Plitschs Satz). Bildschirmleser: Gruppe «Zauberquadrat», Felder «Reihe r, Feld k», Schild «Zaubersumme 15», Rechenkarte vorlesbar. Plitschs Blase hat `role="status"` im Spiel und beim Blatt prüfen, in allen Spielen (Entscheid von Michael, 9. Dezember 2026).
- **AK-31.25 Bestehendes bleibt:** Alle bisherigen Tests grün (die zwei Zeilen-Tests in `kiosk.test.ts` und `puzzle.test.ts` nur auf die neue Zeile angepasst, Verhalten gleich); Wächter: kein `"Z"` und kein `Z:` in `ui.ts`, `zauber.ts` importiert aus `logic.ts` nur Typen, Design-Wächter grün.

## (a) Automatische Testfälle (Vitest)

Generator-Tests laufen über **jede Station von `STATIONS.Z`** (nicht über fest eingetragene Namen), mindestens 1500 Seeds je Station (3b und 3c mindestens 3000). Erwartungen je Station stehen als Tabelle im Test. Summen, Lösbarkeit und Folgefehler rechnet der Test selbst nach, nicht mit den Funktionen des Generators. Testnamen tragen die AK-Nummer.

**AK-31.1 Generator gültig**
- T-31.1.1 Für jede Aufgabe: Summe jeder der 8 Linien von `sol[1..9]` = `sol[0]`. Erwartet: immer.
- T-31.1.2 Die 9 Zahlen sind ganz, grösser als 0, paarweise verschieden. Erwartet: immer.
- T-31.1.3 Zahlenraum je Station: 2a alle in 1 bis 9 und `sol[0]` = 15; 2b bis 2d in 1 bis 20; 3a in 10 bis 90, alle durch 10 teilbar, `sol[0]` = 150; 3b und 3c in 1 bis 99. Grösste Zahl je Station kommt vor (2b bis 2d: 20; 3b, 3c: 99). Erwartet: ja.
- T-31.1.4 Vielfalt: 2a und 3a ergeben über die Seeds alle 8 Drehungen und Spiegelungen; 2b bis 2d mindestens 400 verschiedene Quadrate; 3b und 3c in 3000 Seeds mindestens 2900 verschiedene. Summen in 2b bis 2d zwischen 15 und 48 (nie über 57, Konzept). Erwartet: ja.
- T-31.1.5 Formel-Probe unabhängig: Q0 und Q1 sind gültig; das Quadrat mit Mitte 10, a = 2, b = 1 (|a| = 2|b|) hat doppelte Zahlen und darf in keiner Liste vorkommen. Erwartet: ja.
- T-31.1.6 Keine leere Liste: Für jede Station sind Quadrate und Muster nicht leer (sonst Fehler im Test, nicht im Spiel). Erwartet: ja.

**AK-31.2 Deterministisch**
- T-31.2.1 `makeTask("Z", stufe, seed, station)` zweimal: `sol`, `given`, Startsatz tief gleich. Erwartet: ja.
- T-31.2.2 `Math.random` während `makeTask`, `loeseZauber` und beim Zeichnen (Brett, Blatt) gesperrt (Spy wirft). Zweimal zeichnen ergibt dasselbe HTML. Erwartet: kein Aufruf.
- T-31.2.3 Zufallsstart: Standard nutzt `Z2:<Seed>` bzw. `Z3:<Seed>`, die anderen `Z2a:<Seed>` usw. Der feste Code `Z2-K7P2Q` ergibt nach dem Bau eine festgehaltene Aufgabe (Schnappschuss als Z-Fingerabdruck, schützt künftige Änderungen). Erwartet: ja.
- T-31.2.4 Unbekannte Station oder Stufe 1 bei `makeTask("Z", 1, seed)`: kein Absturz; Rückfall laut Entwurf (`ziehAufgabe` mit `… || STATIONS.Z[0]`). Erwartet: gültige Aufgabe einer Z-Station.

**AK-31.3 Stationen**
- T-31.3.1 `STATIONS.Z` = 2a, 2b, 2c, 2d, 3a, 3b, 3c, Namen «Zaubersumme 15», «Zahlen bis 20», «Vier Lücken», «Eins nach dem andern», «Zehnerzahlen», «Zahlen bis 99», «Summe finden»; genau 2c und 3c Standard; keine Station mit Stufe 1; höchstens 4 je Klasse. Erwartet: ja.
- T-31.3.2 `stufenVon("Z")` = [2, 3]; `stufenVon` für M, R, H, K, U = [1, 2, 3]. Erwartet: ja.
- T-31.3.3 Eine Stellschraube je Schritt (`ZAUBER_DIMS`: raum, luecken, reihenfolge, summe): 2a→2b raum, 2b→2c luecken, 2c→2d reihenfolge, 2d→3a raum, 3a→3b raum, 3b→3c summe. Erwartet: je Schritt genau eine Änderung.

**AK-31.4 Lücken und eindeutige Lösung**
- T-31.4.1 Anzahl offener Felder (`given` false unter Index 1 bis 9): 2a, 2b genau 2; 2c bis 3c genau 4. `given[0]`: 2a bis 3b true, 3c false. Erwartet: immer.
- T-31.4.2 «Sofort» unabhängig nachgerechnet: In 2a bis 2c ist jede Lücke am Anfang die einzige Lücke einer ihrer Linien. Erwartet: immer.
- T-31.4.3 «Reihenfolge»: In 2d bis 3c gibt es am Anfang mindestens eine Lücke ohne eigene Linie mit nur 1 Lücke, und Ausbreiten über die Linien füllt trotzdem alles. PE mit Q0 ist ein gültiges Muster für 2d; PK nicht (sofort). Erwartet: ja.
- T-31.4.4 3c: mindestens 1 Linie ohne Lücke; Ausbreiten mit der Summe dieser Linie füllt S und alle Felder. Erwartet: immer.
- T-31.4.5 Löser `loeseZauber(t)` = `sol` für jede Aufgabe aller Stationen; er bekommt nur die gegebenen Zahlen (Aufgabe ohne `sol` übergeben oder `sol` der Lücken überschrieben). Erwartet: ja.
- T-31.4.6 Eindeutig, unabhängig: Für 2a bis 2d und 3a zählt der Test alle gültigen Quadrate im Zahlenraum der Station, die zu den gegebenen Zahlen (und in 2a bis 3b zur gegebenen Summe) passen. Erwartet: genau 1. Für 3b/3c dasselbe an 300 Aufgaben je Station.
- T-31.4.7 Muster mit den 4 Ecken {F1, F3, F7, F9} kommt in keiner Station vor (nicht lösbar). Anzahl der Muster je Station: 36, 36, 41, 84, 84, 84, 72 (Messung des Architekten). Erwartet: gleich.

**AK-31.5 Codes**
- T-31.5.1 `makeCode("Z", s, station)` passt auf `^Z[23][ABD]?-[A-HJ-NP-Z2-9]{5}$`; 2c und 3c ohne Buchstaben; `parseCode` gibt Typ Z, Stufe und Station zurück. Erwartet: für jede Station.
- T-31.5.2 `Z2C-K7P2Q` → Code `Z2-K7P2Q`, gleiche Aufgabe wie `Z2-K7P2Q`; `Z3C-…` ebenso. Kleinbuchstaben und Leerzeichen (`z2 - k7p2q`) werden gelesen. Erwartet: ja.
- T-31.5.3 `Z1-K7P2Q`, `Z1A-`, `Z1B-`, `Z1C-`, `Z1D-`, `Z3D-`, `Z2E-`, `Z4-`, `Z2-ABCD`, `Z2-ABCDI` → `null`, kein Absturz. Erwartet: ja.
- T-31.5.4 Kein Übersprechen: `Z2-K7P2Q`, `K2-K7P2Q`, `U2-K7P2Q` sind verschiedene Typen und Aufgaben; die K- und U-Aufgabe ist gleich wie auf `main` 1e04e0f. Erwartet: ja.
- T-31.5.5 `makeCode("Z", 1)` wird nirgends erzeugt: Bildschirm «Papierblatt» bietet für Z nur Stufe 2 und 3 (siehe T-31.22.5). Erwartet: ja.

**AK-31.6 Keine Doppel**
- T-31.6.1 `aufgabenSchluessel`: gleiche Zahlen in gleicher Lage mit anderen Lücken → gleicher Schlüssel; Q0 gedreht → anderer Schlüssel. Erwartet: ja.
- T-31.6.2 `ziehAufgabe("Z", station, bisher)`: je Station 2000 Einheiten zu 5, keine zwei gleichen Schlüssel (auch in 2a und 3a mit nur 8 Quadraten). Erwartet: ja.
- T-31.6.3 `makeSheet` für 1000 Codes je Station: 6 Aufgaben, keine zwei gleichen Schlüssel, alle aus der Station des Codes; derselbe Code ergibt zweimal dasselbe Blatt. Erwartet: ja.
- T-31.6.4 Die Tests AK-28.1 und AK-18.19 laufen über alle `TYPEN` und enthalten Z. Erwartet: grün.

**AK-31.7 Bisheriges bitgleich**
- T-31.7.1 `fingerabdruecke(["M","R","H","K","U"])` ergibt genau:
  `aufgabenM 9600358b`, `verhaltenM f9a8af3e`, `blaetterM 4e4f7897`, `aufgabenR 8f087f62`, `verhaltenR 9039698e`, `blaetterR 55aa792f`, `aufgabenH 1294fdf7`, `verhaltenH 95824b69`, `blaetterH 5ffd1828`, `aufgabenK 6c93a6e8`, `verhaltenK 9797ee97`, `blaetterK a431e95d`, `aufgabenU c50efa89`, `verhaltenU 589f2c05`, `blaetterU c9508c6f`. Erwartet: gleich.
- T-31.7.2 `U_FINGERABDRUCK`, `U_BLATT_FINGERABDRUCK`, `VORHER` in `uhr.test.ts` und `prototype-gleich.test.ts` unverändert und grün. Erwartet: ja.
- T-31.7.3 `checkTask` ohne Haken `folgefehler` (M bis U): gleiche `st`, `errors`, `seen`, `errLog` wie vorher (deckt «verhalten» ab, zusätzlich je ein Fall Mauer und Kiosk mit 2 falschen Feldern: 2 Fehler). Erwartet: ja.
- T-31.7.4 `applyHint(t)` ohne zweites Argument und Kiosk/Uhr mit Argument: gleiches Ergebnis wie vorher. Erwartet: ja.

**AK-31.8 Eingabe**
- T-31.8.1 Feld: «1», «2», «3» → «12»; S in 3c: «1», «5», «0», «7» → «150». Erwartet: weitere Ziffer ignoriert, kein Sprung.
- T-31.8.2 «0», «5» → «5» (`fuehrendeNull` nein). Erwartet: ja.
- T-31.8.3 Löschen entfernt die letzte Ziffer; leeres Feld bleibt leer. Erwartet: ja.
- T-31.8.4 Start: 2c mit PK → F2 aktiv; 3c → S aktiv. Erwartet: ja.
- T-31.8.5 Reihenfolge der offenen Felder in 3c mit PE: S, F1, F2, F4, F5; nach Prüfen (F2 grün): S, F1, F4, F5. Erwartet: ja.
- T-31.8.6 Oranges Feld wird beim ersten Tippen ersetzt, grünes nimmt nichts an (wie Kiosk). Erwartet: ja.

**AK-31.9 Prüfen und Orange**
- T-31.9.1 2c mit PK, F8 leer → Ergebnis «incomplete», nichts gefärbt, `errors` unverändert, Satz «Fülle erst alle Felder aus, dann prüfe ich.». 3c mit leerem S und vollen Feldern → «Fülle erst das Schild und alle Felder aus, dann prüfe ich.». Erwartet: ja.
- T-31.9.2 Q1, PK, Eingaben F2 = 14, F4 = 8, F6 = 12, F8 = 7 → F8 orange, Rest grün und gesperrt, `errors` = 1, aktiv F8. Erwartet: ja.
- T-31.9.3 Dieselbe falsche 7 in F8 nochmals geprüft → kein zweiter Fehler; danach 5 → zweiter Fehler. Erwartet: ja.
- T-31.9.4 Alles richtig → gelöst, `errors` = 0. Erwartet: ja.

**AK-31.10 Folgefehler** (alle Werte nach der Regel mit Gruppen, «Architekt: Klärungen vor dem Bau», nachgerechnet)
- T-31.10.1 Q1, PK, F2 = 14, F4 = 5, F6 = 15, F8 = 6. Erwartet: F4 und F6 orange, eine Gruppe ohne Ursache, F4 lässt sich prüfen (Spalte 1 mit 9 und 13), darum ist F4 die Ursache und F6 ein Folgefehler; `errors` + 1 (zusammen 1); Fokus F4; Satz «Fast! Die orangen Felder stimmen noch nicht. Die 15 passt zu deiner 5. Prüf zuerst die 5.»
- T-31.10.2 Weiter mit T-31.10.1, F4 = 8, Prüfen. Erwartet: F4 grün, F6 (15) orange und jetzt Ursache, aber `errors` **+ 0 (zusammen 1)**, weil der Wert 15 in F6 schon gesehen ist. Fokus F6, Satz zur Fehlerart: «Zähl die Linie zusammen. Gibt sie 30?»
- T-31.10.3 Q1, PK, F4 = 10, F6 = 10. Erwartet: Ursache F4, Folgefehler F6, `errors` + 1, Fokus F4, allgemeiner Satz (die 10 steht in zwei orangen Feldern). Satz (festgelegt von UX): «Fast! Die orangen Felder stimmen noch nicht. Zwei orange Zahlen passen zusammen. Prüf zuerst das Feld mit dem dicken Rand.»
- T-31.10.4 Kette, Q0, PE (Station 2d), F5 = 4, F4 = 4, F2 = 2, F1 = 7. Erwartet: alle 4 orange und erklärbar, eine Gruppe ohne Ursache. Nur F5 lässt sich mit sicheren Zahlen prüfen (↙ mit 6 und 4), darum ist **F5 die Ursache**, F1, F2 und F4 sind Folgefehler; `errors` + 1 (zusammen 1); **Fokus F5**; allgemeiner Satz (die 4 steht in F4 und F5, beide orange).
- T-31.10.5 Q1, PK, F2 = 14, F4 = 5, F6 = 15, F8 = 7. Erwartet: Gruppe {F4, F6} mit Ursache F4 (prüfbar), dazu F8 als eigene Gruppe und Ursache (unabhängiger Fehler). **Ursachen F4 und F8, `errors` + 2 (zusammen 2)**, Folgefehler F6. **Fokus F4**, Satz «Die 15 passt zu deiner 5. Prüf zuerst die 5.» (Fokus und Satz zeigen auf dasselbe Feld).
- T-31.10.6 3c, Q0, PE und S, S = 16, F5 = 6, F4 = 3, F2 = 1, F1 = 9. Erwartet: S, F1, F5 orange; F2, F4 grün; Ursache S, Folgefehler F1 und F5 (beide gehen mit 16 auf); `errors` + 1; Fokus S; Satz «Prüf zuerst das Schild: Zähl die volle Linie zusammen.»
- T-31.10.7 Weiter mit T-31.10.6, S = 15, Prüfen. Erwartet: S grün; F1 (9) und F5 (6) gehen in keiner Linie auf und sind beide Ursache, aber ihre Werte sind schon gesehen: `errors` **+ 0 (zusammen 1, also 2 Sterne)**. Fokus F1, Satz zur Fehlerart von F1 (9 statt 8): «Nur 1 daneben. Rechne nochmals nach.»
- T-31.10.8 Jedes orange Feld setzt `seen[i:v]`, **auch ein Folgefehler**. Ein Folgefehler macht aber keinen Eintrag in `errors`, `errLog`, `errs` und `stats.errors`. Eine Ursache mit neuem Schlüssel zählt wie bisher (Fehlerart über `classifyError`). Erwartet: ja.
- T-31.10.9 S ist nie Folgefehler, auch wenn sein Wert zu einer Linie mit einem orangen Feld passt. Erwartet: ja.
- T-31.10.10 «Blatt prüfen» mit den Eingaben aus T-31.10.1 ergibt dieselbe Färbung, keine Hilfe-Knöpfe, keinen Absturz. Erwartet: ja.
- T-31.10.11 Weiter mit T-31.10.4, F5 = 5, Prüfen. Erwartet: F5 grün; F1, F2, F4 orange, eine Gruppe ohne Ursache. F1 lässt sich prüfen (↘ mit grüner 5 und gegebener 2), darum ist F1 die Ursache, F2 und F4 sind Folgefehler. `errors` + 0 (zusammen 1), weil 7 in F1 schon gesehen ist. Fokus F1, Satz «Die 2 passt zu deiner 7. Prüf zuerst die 7.» Danach F1 = 8, F2 = 1, F4 = 3: gelöst, `errors` bleibt 1.
- T-31.10.12 Weiter mit T-31.10.2, F6 = 13, Prüfen. Erwartet: F6 orange, Ursache mit neuem Wert, `errors` + 1 (zusammen 2), Satz «Nur 1 daneben. Rechne nochmals nach.»
- T-31.10.13 Der Haken heisst `folgefehler?(t): readonly number[]` und wird einmal nach dem Färben gefragt. `fokusNachFehler(t)` gibt die erste Ursache zurück (in T-31.10.4: F5; T-31.10.5: F4; T-31.10.6: S). Ohne Haken (M, R, H, K, U) läuft `checkTask` im bisherigen einen Durchgang, die Fingerabdrücke aus T-31.7.1 bleiben gleich. Erwartet: ja.
- T-31.10.14 Je 20 000 zufällige Eingaben auf Q0 und Q1 mit PK und PE, mit gegebener und mit gesuchter Summe. Erwartet: Ist mindestens ein Feld orange, steigt `errors` beim ersten Prüfen um mindestens 1. Kein Prüfen zählt mehr neue Fehler, als Felder orange sind. Ein oranges S ist immer Ursache. Fokus = erste Ursache.

**AK-31.11 Sätze nach «falsch»** (Q0, P2, Station 2a, F8 richtig, wenn nicht anders genannt)
- T-31.11.1 F2 = 14 (8 + 6) → «Das ist die Summe. Gesucht ist die Zahl, die noch fehlt bis 15.»; F2 = 15 → derselbe Satz. Erwartet: ja.
- T-31.11.2 Q1, PK, F2 = 4 (14 − 10) → ganze Meldung «Fast! Die orangen Felder stimmen noch nicht. Schau die Zehner nochmals an.» (ohne zweites «Fast!», Wortlaut von Dev, von UX angenommen). Erwartet: genau so, «Fast!» kommt einmal vor.
- T-31.11.3 F2 = 2 → «Nur 1 daneben. Rechne nochmals nach.». Erwartet: ja.
- T-31.11.4 Station 3b, Lösung 16, Eingabe 61 → «Sind 2 Ziffern vertauscht?». Erwartet: ja.
- T-31.11.5 F2 = 4 → «Zähl die Linie zusammen. Gibt sie 15?». Erwartet: ja.
- T-31.11.6 Vorrang: Folgefehler vor Summe; S falsch vor allem. Erwartet: wie Reihenfolge in AK-31.11.
- T-31.11.7 Jeder Satz beginnt nach dem einleitenden «Fast! Die orangen Felder stimmen noch nicht.» (UX, Zustand «Falsch»). Zahlen im Satz stammen aus der Aufgabe (Summe 30 bei Q1, nie fest 15). Erwartet: ja.
- T-31.11.8 `stats.errors` hat nur `zehner`, `knapp`, `dreher`, `andere`; «Summe statt Lücke» zählt als eine davon (laut `classifyError`). Erwartet: kein neuer Schlüssel.
- T-31.11.9 Q0, P2 (Station 2a), F2 = 4 und F8 = 7. Spalte 2 gibt 4 + 5 + 7 = 16, also erklärt keines der beiden Felder das andere. Erwartet: zwei Ursachen, `errors` + 2, Fokus F2, Satz zur Fehlerart von F2 («Zähl die Linie zusammen. Gibt sie 15?»), kein allgemeiner und kein Folgefehler-Satz, obwohl 4 und 7 als gegebene Zahlen im Quadrat stehen (gegebene Zahlen zählen nicht).

**AK-31.12 Hilfen**
- T-31.12.1 Q0, P2, aktiv F2, Stufe 1: Linie Reihe 1 gelb, F2 aktiv, Satz «Schau hier: Da fehlt nur 1 Zahl.», `hintsUsed` unverändert. Aktiv F8, Stufe 1: Reihe 3. Erwartet: ja.
- T-31.12.2 Stufe 2 nach T-31.12.1 (F2): Karte «8 + ? + 6 = 15», Satz «8 und 6 sind schon da. Wie viel fehlt bis 15?». Bei F8: «4 + ? + 2 = 15». Erwartet: ja.
- T-31.12.3 Q0, PE, Station 2d, aktiv F1, Stufe 1: keine Linie durch F1 mit nur 1 Lücke → Linie ↙ (F3, F5, F7), aktiv F5, Satz «Hier geht es noch nicht. Fang da an: Da fehlt nur 1 Zahl.»; Stufe 2: «6 + ? + 4 = 15» (Reihenfolge der Linie laut `LINIEN`). Erwartet: ja.
- T-31.12.4 Wie T-31.12.3, F5 = 5 getippt, nicht geprüft, aktiv F4, Stufe 1: wieder ↙ mit F5 (getippte Zahl zählt nicht). Nach Prüfen (F5 grün), aktiv F4, Stufe 1: Reihe 2, Karte «? + 5 + 7 = 15». Erwartet: ja.
- T-31.12.5 3c, Q0, PE, S leer, Stufe 1: erste volle Linie Reihe 3, S aktiv, Satz «Diese Linie ist voll. Zähl sie zusammen.»; Stufe 2: «4 + 9 + 2 = ?», Satz «4 + 9 + 2. Wie viel gibt das zusammen?». Erwartet: ja.
- T-31.12.6 Stufe 3: 2c → erstes nicht grünes Feld in Lesereihenfolge wird aufgedeckt, grün, zählt als aufgedeckt (nicht «sicher»), `hintsUsed` + 1, Satz «Ich habe dir ein Feld verraten. Jetzt du!». 3c mit leerem S → S wird aufgedeckt. Erwartet: ja.
- T-31.12.7 Linie und Karte verschwinden, sobald die Linie kein unbekanntes Feld mehr hat (Lücke grün). Nach jedem Prüfen beginnt die Hilfe wieder bei Stufe 1 (wie Kiosk und Uhr). Erwartet: ja.
- T-31.12.8 Nie Hilfe zu einem grünen Feld; ist die Linie aus Stufe 1 bei Stufe 2 nicht mehr passend, wird sie wie Stufe 1 neu gewählt. Erwartet: ja.
- T-31.12.9 Nach «Aufdecken» schliessen Karte und Linie (Haken `aufgedeckt` in `SpielLogik`, nur beim Zauberquadrat gesetzt): Klasse 3 (3b), Stufe 1 und 2 zu einem Feld, das nicht das erste nicht grüne ist (zum Beispiel F5, während F1 offen ist), dann Stufe 3. Erwartet: das erste nicht grüne Feld (F1) ist aufgedeckt, keine gelbe Linie, keine Rechenkarte im Brett-HTML, Satz «Ich habe dir ein Feld verraten. Jetzt du!», `hintsUsed` = 2 (Karte 1, Aufdecken 1). Danach nochmals Stufe 1 und 2: Schild vor Stufe 2 «gratis», `hintsUsed` bleibt 2 (Karte bleibt bezahlt). Dasselbe in 3a. In Klasse 2 (2c) ebenso Karte und Linie zu, `hintsUsed` 1. Für M, R, H, K, U ändert sich nichts (Fingerabdrücke T-31.7.1, `applyHint` T-31.7.4). Erwartet: ja.

**AK-31.13 Kosten und Sterne**
- T-31.13.1 Klasse 2 (2c): Stufe 1 und 2 → `hintsUsed` 0, Schild «gratis»; Stufe 3 → 1, Schild vorher «1 Hilfepunkt». Erwartet: ja.
- T-31.13.2 Klasse 3 (3b): Stufe 1 gratis, Stufe 2 → `hintsUsed` 1; nach Prüfen nochmals Stufe 1 und 2 → weiter 1 (einmal je Aufgabe); Stufe 3 → 2. Neue Aufgabe: Bezahlung zurückgesetzt. Erwartet: ja.
- T-31.13.3 Klasse 3, Rechenkarte in dieser Aufgabe schon bezahlt: Das Schild vor Stufe 2 zeigt «gratis» (`hilfeKosten` = 0, wie bei der Uhr). Vor «Aufdecken» steht immer «1 Hilfepunkt». Erwartet: ja.
- T-31.13.4 `starsOf`: 0 Fehler ergibt 3 Sterne; 3b mit Stufe 2 und 1 Fehler ergibt 2; T-31.10.1 allein ergibt 2; T-31.10.6 und T-31.10.7 zusammen ergeben 2 (nicht 1); 3 ergibt 1. Erwartet: ja.

**AK-31.14 3c Schild als Eingabe**
- T-31.14.1 Brett-HTML 3c: im `.schild` ein `button.cell` mit `data-act="cell" data-i="0"`; 2a bis 3b: Zahl ohne Knopf. Erwartet: ja.
- T-31.14.2 S nimmt 3 Ziffern, wird grün bei richtiger Summe, orange bei falscher, ist danach gesperrt bzw. bearbeitbar. Erwartet: ja.
- T-31.14.3 Vorprüfung meldet `leerSchild`, wenn nur S leer ist; Schlüssel beginnen mit «leer» (Blatt prüfen behandelt sie als offen). Erwartet: ja.

**AK-31.15 Nach dem Lösen**
- T-31.15.1 `nachLoesenMs(t, false)` = 4800, `nachLoesenMs(t, true)` = 1500; M bis U ohne Haken: Fenster sofort. Erwartet: ja.
- T-31.15.2 Brett-HTML gelöst: 8 Summen-Schildchen mit dem Wert von S, Reihenfolge Reihen, Spalten, ↘, ↙, Verzögerung je Linie aus `--zq-takt`, Diagonalen-Schildchen gestrichelt. Vorher (nicht gelöst) kein Schildchen mit einer Summe. Erwartet: ja.
- T-31.15.3 `geloestSatz` = «Alle 8 Linien geben 27. Du hast gezaubert!» mit der Summe der Aufgabe; ohne Haken `OKMSG`. Fensterzeile «Zaubersumme: **27**». Erwartet: ja.
- T-31.15.4 Gespeichert wird vor dem Leuchten (gelöste Aufgabe gezählt, `stats.solved.Z` + 1). Zeitgeber wird bei `go`, `continue` und `newTask` gelöscht. Erwartet: ja (Text-Probe wie die anderen `ui.ts`-Tests, im Browser B-31.12).

**AK-31.16 Tastatur und ↑/↓** (`feldSenkrecht` mit einer Lage wie im UX-Design: S mittig über F2)
- T-31.16.1 3c, Q0, PE: aktiv F1, ↑ → S; aktiv F2, ↑ → S. Erwartet: ja.
- T-31.16.2 3c, Q0, PE: aktiv S, ↓ → F2 (Mitte zuerst, Reihe 1 hat F1 und F2 offen). Erwartet: ja. Der Unit-Test rechnet mit S mittig über F2; ob die echte Lage im Browser stimmt, prüft B-31.25 (Befund 1 aus dem Prüfbericht vom 8. Dezember 2026).
- T-31.16.3 Übersprungene Reihe: 2a, Q0, P2: aktiv F2, ↓ → F8; aktiv F8, ↑ → F2. Erwartet: ja.
- T-31.16.4 Kein Ziel: 2a, P2: aktiv F2, ↑ → bleibt F2 (S ist dort kein Feld); aktiv F8, ↓ → bleibt. Erwartet: ja.
- T-31.16.5 Gleichstand: 2c, Q1, PK: aktiv F2, ↓ → F4 (F4 und F6 gleich weit, das linke). Ist F4 grün: ↓ → F6. Erwartet: ja.
- T-31.16.6 Prüfmodus des Blatts: ↑/↓ führen zur Aufgabe darüber bzw. darunter (wie bei den anderen Spielen). Erwartet: ja.

**AK-31.17 Pfad**
- T-31.17.1 `flussPfad("Z")` beginnt bei 2a, überspringt die leere Zeile, kein Absturz. `klassenLage("Z")`: Klasse 1 mit `leer: true`, `ab: 2`, `x = SLOT_X[0]`; Klassen 2 und 3 normal. Erwartet: ja.
- T-31.17.2 `flussPfad` und `klassenLage` für M, R, H, K, U = Werte der alten Formel auf `main` 1e04e0f (fest im Test). Erwartet: gleich.
- T-31.17.3 `pfadHtml` für Z: Pille «★ ab Klasse 2» ohne `data-act`, mit Bildschirmleser-Text «Klasse 1: Dieses Spiel beginnt ab Klasse 2.»; 7 Stationen; Flagge auf Platz 4 von Klasse 3; «Station 1 von 7» für ein neues Kind. Erwartet: ja.

**AK-31.18 Einheit, Aufstieg, Angebot**
- T-31.18.1 Einheit 5 Aufgaben, Zusammenfassung, `fluss.offen = "Z"` erlaubt, Fische wie bei den anderen. Erwartet: ja.
- T-31.18.2 Aufstieg 2a → 2b nach 5 gelöst und 4 von 5 sicher; 3c bleibt; kein Abstieg; Schalter «Automatisch weiterkommen» aus → kein Aufstieg. Erwartet: ja.
- T-31.18.3 Angebot «Leichtere Aufgabe»: in 3a → 2d, in 2b → 2a, in 2a → bleibt 2a, kein Absturz (Klasse 1 leer). Erwartet: ja.

**AK-31.19 Startseite**
- T-31.19.1 `SPIELE[5]` = `{ id: "Z", name: "Zauberquadrat", satz: "Jede Linie gibt gleich viel.", pfad: true, seit: 5, artikel: "das" }`; `NEUESTER_STAND` = 5. Erwartet: ja.
- T-31.19.2 `neuSatz(4)` = «Neu: das Zauberquadrat!»; `neuSatz(3)` = «Neu: die Otter-Uhr und das Zauberquadrat!»; `neuSatz(5)` = «». Erwartet: genau so.
- T-31.19.3 Einmal angezeigt → `hinweise.spiele = 5` gespeichert; neues Kind: `hinweise.spiele` = 5, kein Satz. Erwartet: ja.
- T-31.19.4 Kartenbild nur mit den Klassen `flaeche linie`, `luecke`, `ziffer`, `akzent`, `aria-hidden`. Erwartet: ja.

**AK-31.20 Elternseite**
- T-31.20.1 Kachel «Zauberquadrate gelöst» mit `stats.solved.Z`; Fehlertabelle nach Station wie bei allen Spielen: eine Zeile je Station mit Ergebnissen, beschriftet «Zauberquadrat k» mit k = Nummer der Station in `STATIONS.Z` (2a = 1, 2c = 3, 3a = 5, 3c = 7), Spalten Aufgaben, Zehnerfehler, Knapp daneben, Zahlendreher, Andere; keine Zeile für Stationen ohne Ergebnis; Station setzen bietet nur 2a bis 3c. Beispiel: Ergebnisse in 2c und 3a → Zeilen «Zauberquadrat 3» und «Zauberquadrat 5». Erwartet: ja.

**AK-31.21 Speicher**
- T-31.21.1 Leerer Speicher: `Z` = Station 2a, leer; `stats.solved.Z` = 0. Erwartet: ja.
- T-31.21.2 Echter v3-Stand von `main` 1e04e0f (JSON-Text fest im Test, mit M, R, H, K, U, Fluss, Fischen, Futter, ohne Z): lädt, alles gleich, Z leer bei 2a. Erwartet: kein Feld verloren.
- T-31.21.3 v3 ohne H/K/U/Z, v2, v1: laden wie heute plus Z bei 2a; `migrateV1` setzt nur M und R. Erwartet: bestehende Tests grün.
- T-31.21.4 Rundreise: Stand mit Z (Station 2d, zwei geschafft, 7 Ergebnisse, `stats.solved.Z` = 9) speichern und laden. Erwartet: identisch.
- T-31.21.5 Kaputt: `Z` als Zahl, Text, null, Liste; Station «1a», «3d»; Ergebnis mit fremder Station; `stats.solved.Z` negativ oder Text. Erwartet: Z bei 2a bzw. bereinigt, Rest bleibt, kein Absturz.
- T-31.21.6 `localStorage` fehlt, wirft bei `getItem`/`setItem`, enthält kein JSON. Erwartet: App startet leer, Zauberquadrat spielbar, keine Ausnahme nach aussen.
- T-31.21.7 Gespeichertes JSON enthält nichts vom Quadrat (`zauber`, Zahlen, Hilfe-Zustand); alte Schlüssel (`zahlenotter.v2`, v1) Byte für Byte unverändert. Erwartet: ja.

**AK-31.22 Papierblatt und QR**
- T-31.22.1 `makeSheet("Z2-…")` zweimal gleich, 6 Aufgaben aus 2c; `Z3-…` 6 aus 3c; `Z2A-…` nur 2a. Erwartet: ja.
- T-31.22.2 Blatt-HTML: 6 Quadrate, je Schild mit Summe (3c leeres Kästchen), Anleitung 2a bis 3b «Jede Linie gibt die Zahl im Schild: quer, hoch und schräg. Fülle die Lücken.», 3c «Zähl die volle Linie zusammen und schreib die Summe ins Schild. Dann fülle die Lücken.», Fuss «Fertig? Rechne jede Linie nach!», keine Farben ausser der Lösung. Erwartet: ja.
- T-31.22.3 Lösung für Eltern blau in Lücken und (3c) Schild. Erwartet: ja.
- T-31.22.4 QR enthält die Adresse mit demselben Code; `parseCode` ergibt dasselbe Blatt. Erwartet: ja.
- T-31.22.5 Stufenwahl: `ZO.stufenVon("Z")` = [2, 3]; Wechsel von M mit Stufe 1 auf Z setzt Stufe 2; Zeile `case "genSheet": …` wörtlich gleich (Test in `blatt.test.ts`). Erwartet: ja.
- T-31.22.6 Prüfmodus: alles richtig → grün, Fische; ein Feld falsch → nur dieses orange; keine Hilfe. Erwartet: ja.

**AK-31.23 bis AK-31.25 (Unit-Ebene)**
- T-31.23.1 Neue Tokens aus UX Abschnitt 7 in `:root` (`--hilfe`, `--hilfe-l`, `--hilfe-ink`, `--zq-*`, `--blatt-zq-feld`); `--uhr-hilfe*` zeigen auf `--hilfe*` mit gleichen Werten; `zauber-ui.ts` ohne Farbwerte; `.spiel-z` im selben Querformat-Block wie `.spiel-k`/`.spiel-u`; Design-Wächter grün. Erwartet: ja.
- T-31.24.1 Alle Sätze der Ansicht (Start, Befund, Hilfe, gelöst, Banner, Blatt): höchstens 2 Sätze je Meldung, nach «falsch» gezählt ohne das einleitende «Fast! Die orangen Felder stimmen noch nicht.»; keine Zahlwörter für Zahlen («1 Zahl», «8 Linien»); keine Wörter «Zeile», «Spalte», «Diagonale», kein «schnell», «Zeit», «Rekord», «verlierst». Genau drei benannte Ausnahmen (von UX am 9. Dezember 2026 angenommen), wörtlich im Test: (1) Startsatz 3c «Alle Linien geben gleich viel. Wie viel? Schreib es oben ins Schild.» (drei kurze Sätze, je höchstens 5 Wörter); (2) allgemeiner Folgefehler-Satz «… Zwei orange Zahlen passen zusammen. Prüf zuerst das Feld mit dem dicken Rand.» (Zahlwort am Satzanfang); (3) Zehner-Satz ohne zweites «Fast!» (siehe T-31.11.2). Jeder andere Satz, der die Regel bricht, lässt den Test fehlschlagen. Erwartet: ja.
- T-31.24.2 Startsatz 2a bis 3b aus den 3 Sätzen des UX-Designs im Wechsel, nur abhängig von Seed bzw. Nummer in der Einheit; 3c eigener Satz. Erwartet: deterministisch.
- T-31.24.3 Brett-HTML: Gruppe «Zauberquadrat», gegebene Felder `role="img"` «Reihe 1, Feld 2: 1», offene Felder als Knopf «Reihe r, Feld k», Schild «Zaubersumme 15» bzw. Knopf «Zaubersumme»; Karte mit vorlesbarem Text «8 plus Fragezeichen plus 6 gleich 15». Erwartet: ja.
- T-31.24.4 Plitschs Blase (`bubble msg`) trägt `role="status"` im Spielbildschirm und im Prüfmodus des Blatts, für alle Spiele (M, R, H, K, U, Z), weil beide Stellen in `ui.ts` gemeinsam sind (Text-Probe wie die anderen `ui.ts`-Tests). Erwartet: ja, an beiden Stellen.
- T-31.25.1 Wächter (`kiosk.test.ts`): Z hat `LOGIK` und `ANSICHT`; in `ui.ts` kein `"Z"` und kein `Z:`; `zauber.ts` importiert aus `logic.ts` nur Typen; die zwei angepassten Zeilen-Tests prüfen die neue Zeile mit `ZO.fokusNachFehler`. Erwartet: grün.
- T-31.25.2 `grep standardStation` in `src/`: jede Stelle ist gegen fehlende Stufe 1 geschützt oder betrifft nur M und R (`migrateV1`). Erwartet: ja (Code-Durchsicht im Prüfbericht).

## (b) Browserprüfungen (Playwright, nur in der Sitzung, nach dem Bau)

Fenstergrössen: **Tablet hoch** 820 × 1180 und 768 × 1024, **Tablet quer** 1180 × 820, 1180 × 740 (Safari mit Leisten) und 1024 × 768, **Desktop** 1280 × 900 und 1920 × 950, **Natel** 390 × 844 und 360 × 740; Touch-Emulation auf Tablet und Natel. Bilder je Prüfung im Bericht. Aufgaben über feste Codes, die nach dem Bau gesucht und im Bericht genannt werden.

- B-31.1 Startseite auf allen Grössen: 6 Karten, «Zauberquadrat» zuletzt, kein waagrechter Scrollbalken; «Los geht’s» öffnet 2a bei neuem Kind; «Pfad ansehen» zeigt das Brett.
- B-31.2 Satz «Neu»: Stand mit `hinweise.spiele = 4` → «Neu: das Zauberquadrat!»; neu laden → weg. Neues Kind → kein Satz.
- B-31.3 Pfad (alle Grössen): Zeile «Klasse 1» mit Pille «★ ab Klasse 2», Antippen bewirkt nichts; Fluss beginnt bei 2a; Flagge auf Platz 4 in Klasse 3; nichts ragt hinaus. Pfade von Mauer, Reihe, Puzzle, Kiosk, Uhr: Bildvergleich vorher/nachher (Stand `main` 1e04e0f) ohne Unterschied.
- B-31.4 Spielbildschirm je Station (alle aus `STATIONS.Z`) auf allen Grössen: Feldkante gemessen (`boundingBox`, ± 1 px) mit den Sollwerten aus AK-31.23 (seit Ticket #33: Tablet quer und Desktop 104 px); alle Felder, Knöpfe, Tasten der Ziffernleiste ≥ 48 px; kein Element mit `right > innerWidth` oder `left < 0`; Ziffern im Feld etwa 42 % der Kante, zweistellig ohne Abschneiden.
- B-31.5 Anordnung (seit Ticket #33 gilt für die Ziffernleiste B-33.12 in `docs/tests/33-ziffernleiste.md`): Tablet quer (auch 1180 × 740, 1180 × 746, 1024 × 768) und Desktop zweispaltig, Schild und Quadrat links, Plitsch und darunter die Ziffernleiste mit den Knöpfen rechts, alles ohne Scrollen (`scrollHeight − innerHeight` = 0 in jeder Station, besonders 3c; vor der Nachbesserung 44 px bzw. 16 px); Tablet hoch: Kopf, Banner, Schild, Quadrat, Plitsch, Knöpfe, Ziffernblock untereinander, Ziffernblock unten sichtbar (820 × 1180 endet bei etwa 1007 px); Natel: einspaltig, Ziffernleiste fest unten und das aktive Feld nie darunter. Befund UX 10.1 (Natel 3c: «Hilfe» und «Prüfen» unter dem Ziffernblock, durch Scrollen erreichbar) wird festgehalten, nicht als Fehler.
- B-31.6 Schild mittig über dem Quadrat (Mitte ± 2 px). Rand reserviert: Hilfe 2 ein, danach gelöst mit 8 Summen → Lage und Grösse des Quadrats unverändert (± 1 px).
- B-31.7 Ablauf 2c mit Ziffernblock: Felder antippen, tippen, «Prüfen»; ein Feld falsch → orange (berechnete Farbe = `--orange`, nie Rot), Rest grün, Satz von Plitsch. Folgefehler-Fall wie T-31.10.1 über die Oberfläche: beide orange, aktiv die Ursache, Satz mit beiden Zahlen, Sterne-Zähler nur + 1. **Kette** wie T-31.10.4 und T-31.10.11 über die Oberfläche (Station 2d): umrandet (dicker Rahmen) und aktiv ist F5, allgemeiner Satz; nach Korrektur von F5 auf 5 ist F1 umrandet und aktiv, Plitsch sagt «Die 2 passt zu deiner 7. Prüf zuerst die 7.», der Fehlerzähler bleibt bei 1.
- B-31.8 3c: S aktiv beim Start; S und Felder tippen; S falsch → S orange und aktiv, Satz «Prüf zuerst das Schild …»; S mit 3 Ziffern sichtbar ohne Abschneiden (Tablet und Natel).
- B-31.9 Kind-Sicht: Prüfen mit leerem Feld → Satz, nichts orange; Ziffer löschen; Feld antippen wechselt; **schnelles Tippen** (10 Ziffern in 300 ms) → Feld höchstens 2, S höchstens 3 Ziffern, kein Sprung; **Doppeltippen** auf «Prüfen» zählt den Fehler einmal; **Abbruch mittendrin** (Zurück, wieder «Los geht’s») → keine kaputte Anzeige, fertige Aufgaben bleiben gezählt.
- B-31.10 Hilfen: Stufe 1 gelbe Linie mit dunklem Rand, auch auf einer Diagonale (Band in den Lücken sichtbar), Lücke aktiv mit dunklem Rand; Stufe 2 Karte im reservierten Band; Stufe 3 deckt auf und schliesst Karte und Linie (B-31.24); Schild am Knopf «gratis» in Klasse 2, «1 Hilfepunkt» vor Stufe 2 in Klasse 3.
- B-31.11 Leuchten: nach dem Lösen 8 Linien nacheinander (Bilder bei 0,3 s, 2,3 s, 4,2 s), Summen bleiben stehen, Fenster nach etwa 4,8 s; Tippen auf die Bühne und Enter überspringen → Fenster sofort, genau ein Fenster; Tippen auf «Hilfe», «Prüfen» oder eine Taste siehe B-31.23. Mit `prefers-reduced-motion: reduce`: alle 8 Summen sofort, keine Animation (`getAnimations()` leer), Fenster nach etwa 1,5 s.
- B-31.12 Verlassen während dem Leuchten (Zurück zur Startseite, Code eingeben, neue Aufgabe): danach erscheint kein Sterne-Fenster an falscher Stelle; die gelöste Aufgabe ist gezählt (Startseite, Elternseite).
- B-31.13 Desktop-Tastatur: Ziffern, Rücktaste, ←/→, Tab (3c: S zuerst), Enter prüft, im Fenster Enter = Weiter; ↑/↓ wie T-31.16.1 bis T-31.16.5 mit der echten Lage (↓ aus dem Schild: B-31.25); Seite scrollt bei ↑/↓ nicht; bei offenem Fenster und im Code-Feld ohne Wirkung; Fokusring auf «Hilfe» und «Prüfen» sichtbar.
- B-31.14 Hochformat ↔ Querformat während einer Aufgabe (Fenstergrösse ändern), auch während Hilfe 1/2 und während dem Leuchten: Eingaben, aktives Feld, Linie und Karte bleiben, nichts ragt hinaus.
- B-31.15 Nicht nur Farbe: Bild mit `filter: grayscale(1)` → Hilfe-Linie am dunklen Rand erkennbar, leere/gegebene/falsche Felder unterscheidbar (gestrichelt, gefüllt, Satz).
- B-31.16 Speicher: mit vorgeladenem v3-Stand von `main` 1e04e0f starten → Fische und Stationen M/R/H/K/U gleich, Zauberquadrat bei 2a, Satz «Neu». `localStorage`, das wirft (Init-Skript) → App startet, Zauberquadrat spielbar. «kaputt» unter `zahlenotter.v3` → App startet.
- B-31.17 Papierblatt: Wahl «Zauberquadrat (6 Quadrate)», nur Stufe 2 und 3 wählbar; Druckvorschau (`emulateMedia print`, A4) für **jede** Station, besonders 2c und 3c, mit und ohne Lösung: genau 1 Seite (PDF-Seitenzahl), 6 Quadrate in 2 Spalten zu 3, nichts über den Rand, Feldkante 16 mm (± 0,5 mm), Schild in 3c nicht höher als in 2c, keine Knöpfe, schwarz-weiss ausser blauer Lösung. PDF als Bild für die Handprüfung ablegen; gemessene Höhe 3c im Bericht (UX: 271 von 273 mm).
- B-31.18 Code und QR: Code vom Blatt in «Blatt prüfen» eingeben und Adresse `…/#Z2-…` bzw. `…/#Z3-…` direkt öffnen → dieselben Quadrate in derselben Reihenfolge; QR-Inhalt dekodiert = Adresse mit dem Code. `…/#Z1-K7P2Q` → Meldung wie bei anderen ungültigen Codes, kein Absturz. Alte Adressen `…/#M2-…`, `…/#R2-…`, `…/#H2-…`, `…/#K3-…`, `…/#U2-…` → wie vorher.
- B-31.19 Prüfmodus am Tablet: kleine Quadrate mit Schild, Eingabe, ↑/↓ zwischen Aufgaben, Ergebnis richtig gewertet, keine Hilfen; Tasten beim Scrollen siehe B-31.26.
- B-31.20 Elternseite: Kachel, Fehlertabelle, Pfad mit leerer Klasse 1, Station setzen.
- B-31.21 Vorlesbar (Accessibility-Snapshot): Gruppe «Zauberquadrat», Felder «Reihe r, Feld k», Schild «Zaubersumme …», Pille auf dem Pfad mit Text. Plitschs Blase `role="status"` im Spiel und beim Blatt prüfen, in allen sechs Spielen; nach «Prüfen» mit falschem Feld steht der neue Satz in der Blase (Live-Region). Sichtbar ändert sich nichts (Bildvergleich der Blase vorher/nachher).
- B-31.22 Bestehendes: Mauer, Reihe, Puzzle, Kiosk, Uhr je eine Aufgabe durchspielen; Flussfahrt öffnet nach einer Zauberquadrat-Einheit.
- B-31.23 **Tippen während dem Leuchten** (Entscheid von Michael, 9. Dezember 2026), Tablet hoch, Tablet quer und Desktop, je eine Aufgabe lösen und etwa 1 s nach «Prüfen» tippen auf (a) «Hilfe», (b) «Prüfen», (c) eine Ziffer, (d) Löschen. Erwartet je Fall: Leuchten endet, das Sterne-Fenster ist innert 0,8 s da, genau ein Fenster (auch nach weiteren 5 s kein zweites); keine Hilfe ausgelöst (kein Hilfepunkt, keine gelbe Linie), keine Ziffer in ein Feld geschrieben, Aufgabe, Fische und Sterne gleich wie ohne Tippen. Gegenprobe ohne Tippen: Fenster nach etwa 4,8 s. Mit `prefers-reduced-motion: reduce`: Tippen auf «Prüfen» zeigt das Fenster ebenfalls sofort.
- B-31.24 **Nach «Aufdecken»** (wie T-31.12.9 über die Oberfläche), Station 3b und 3a, Tablet hoch: Hilfe 1 und 2 zu einem Feld, das nicht das erste nicht grüne ist, dann «Aufdecken». Erwartet: aufgedecktes Feld grün, keine gelbe Linie, keine Rechenkarte im reservierten Band (Lage des Quadrats unverändert, ± 1 px), Satz «Ich habe dir ein Feld verraten. Jetzt du!». Danach «Hilfe» bis Stufe 2: Schild am Knopf vor Stufe 2 «gratis», der Hilfepunkt-Zähler steigt nicht (Karte bleibt bezahlt); Sterne am Ende entsprechend.
- B-31.25 **↓ aus dem Schild in 3c**, alle vier Fälle, auf allen 9 Fenstergrössen (Aufgaben mit passenden Lücken in Reihe 1 über feste Codes, im Bericht genannt): (1) F1 und F3 offen → ↓ führt zu F1 (Gleichstand, das linke); (2) F2 und F3 offen → F2; (3) F1 und F2 offen → F2 (Mitte zuerst); (4) nur F3 offen → F3. Dazu: ↑ aus Reihe 1 führt immer zum Schild; die übrigen ↑/↓-Fälle aus B-31.13 bleiben gleich.
- B-31.26 **Prüfmodus: jede Taste trifft sich selbst** (Befund 1 aus «UX: Review PR 32»). Blatt prüfen mit Zauberquadrat 2c und 3c, dazu je ein Blatt Mauer, Reihe, Puzzle, Kiosk und Uhr; Tablet hoch 820 × 1180 und 768 × 1024, Tablet quer 1180 × 820, Desktop 1280 × 900, Natel 390 × 844. Die Seite in Schritten über das ganze Blatt scrollen; an jeder Stelle für jede der 13 Tasten des klebenden Ziffernblocks den Mittelpunkt mit `document.elementFromPoint` prüfen und antippen. Erwartet: das oberste Element ist immer die Taste selbst (oder ein Kind von ihr), 0 Fehltreffer, kein Feld eines Quadrats wird dabei aktiv; Taste wirkt (Ziffer erscheint im aktiven Feld). Schichtung im Quadrat (Linie, Felder, Schild) sieht gleich aus wie vorher.

## (c) Handprüfungen (offen, nicht automatisch prüfbar)

- H-31.1 Echtes iPad hoch und quer: Felder (hoch 102,5 bzw. 96 px, quer 104 px, mit Safari-Leisten 90 bis 99 px) und Ziffernblock mit dem Finger treffen, kein Zoomen beim Doppeltippen, Ziffernblock im Querformat mit Safari-Leisten ganz erreichbar.
- H-31.2 iPad-Skalierung (Textgrösse, Zoom) und Home-Leiste: nichts verdeckt, zweistellige Zahlen und 3 Ziffern im Schild lesbar.
- H-31.3 Orangener Rahmen der aktiven Lücke auf der gelben Linie gut sichtbar (Befund UX 3).
- H-31.4 Leuchten: Dauer 4,8 s angenehm oder zu lang, Überspringen mit dem Finger, «weniger Bewegung» in den iPad-Einstellungen.
- H-31.5 Externe Tastatur am iPad und am Desktop: ↑/↓, Tab, Enter.
- H-31.6 Druck aus Safari (iPad) und Chrome (Desktop), 2c und 3c: eine Seite, 16-mm-Felder für zweistellige Zahlen von Hand gross genug, QR mit dem Natel lesbar und führt zum selben Blatt.
- H-31.7 Mit dem Kind: Erkennt es die Diagonale als Linie? Findet es in 2c die Linie selbst, reicht Hilfe 1 beim Wechsel zu 2d? Versteht es den Folgefehler-Satz («Die 15 passt zu deiner 5. Prüf zuerst die 5.»)? Frust bei 3c, wenn das Schild falsch war? Lernt es 2a auswendig?
- H-31.8 Pfad mit leerer Zeile am iPad: Versteht das Kind «ab Klasse 2», tippt es darauf?
- H-31.9 Natel (Priorität 3): Felder 72 px, «Hilfe» und «Prüfen» durch Scrollen erreichbar.
- H-31.10 Echtes iPad: Blatt prüfen mit Scrollen, trifft jede Taste des klebenden Ziffernblocks mit dem Finger? Tippen während dem Leuchten fühlt sich für das Kind richtig an (kein Erschrecken über das sofortige Fenster)?

## Erledigte Befunde vor dem Bau

- B-1 (Ursache bei Folgen), B-2 (Satz und Fokus), B-4 (Schild in 3c) und B-5 (Schild am Hilfe-Knopf) sind durch «Architekt: Klärungen vor dem Bau» erledigt; die Testfälle oben tragen die geklärten Erwartungen.
- B-3 (gegebene Zahlen beim allgemeinen Satz) ist mit T-31.11.9 festgehalten.

**Zählung:** 25 Abnahmekriterien, 123 automatische Testfälle, 26 Browserprüfungen, 10 Handprüfungen.
