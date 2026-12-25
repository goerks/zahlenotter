# Testfälle Otter-Sudoku (Ticket #36)

Rolle: Tester. Geschrieben **vor dem Bau** am 24. Dezember 2026, Zweig `feature/36-sudoku` (abgehend von `main` e55a9d4, mit dem Abschnitt «Otter-Sudoku (Ticket 36, Entwurf vor dem Bau …)» in `docs/architektur.md`). **Nachgeführt** am 24. Dezember 2026 nach den Klärungen vor dem Bau (Stand `docs/architektur.md` auf 8432047). Nichts davon ist gebaut oder gelaufen. Die Ergebnisse kommen nach dem Bau in den Ticketkommentar «Tester: Prüfbericht».

**Grundlage** (im Ticket #36): «Pädagogin: Vorschlag» (16.12.), «UX-Designer: Prototyp zum Ausprobieren» und «UX-Designer: Detail-Design» (16.12.), «Koordinator: Entscheide von Michael» (16.12., drei Kommentare), «Architekt: Technischer Entwurf» (16.12.), «Koordinator: Entscheide von Michael zum technischen Entwurf» (24.12.), «Pädagogin: Klärungen vor dem Bau» (24.12.), «Architekt: Abgleich mit main vor dem Bau» (24.12.), dazu nach meinen Befunden «Koordinator: Entscheid von Michael» (24.12., Hilfe 2), «UX: Klärungen vor dem Bau», «Pädagogin: Bestätigung der Sätze», «Architekt: Klärungen vor dem Bau» (alle 24.12.) und `docs/architektur.md` (Abschnitt «Klärungen vor dem Bau»: Variante A, kein Filter für Startsätze, kein `startC`). Gelesen habe ich dazu auf e55a9d4 `src/ui.ts` (Tastatur, Elternseite), `src/storage.ts` (`zuruecksetzen`, `KINDS`), `src/start.ts` (`neuSatz`) und die Tests mit festen Listen.

**Entscheide von Michael, die hier geprüft werden:** Variante 1 (Pfad Formen → Zahlen → 6×6); Zeichen Formen **und** Otter-Bilder, gewählt vom Kind im Spiel und gemerkt; Kästchen ab 2c; Rechen-Sudoku nicht in diesem Ticket; erster Start Formen; Papierblatt immer Formen; Leiste nur mit den Zeichen des Rätsels (3, 4 oder 6 Tasten); nur echte Doppel zählen als Fehler; Prüfmodus immer Formen ohne Zeichenwahl; «Fortschritt zurücksetzen» setzt die Zeichenwahl auf Formen; Entf löscht in allen Spielen; Hilfe 2 kostet ab Klasse 2 **einmal je Aufgabe** 1 Hilfepunkt (24.12.). Ein Pull Request (Koordinator).

**Abkürzungen:** **T** = automatisch (Vitest, schreibt Dev nach dieser Liste, Testname mit AK- und T-Nummer, läuft in der Pipeline). **B** = Browserprüfung (Playwright, mache ich nach dem Bau in der Sitzung, nicht in der Pipeline). **H** = Handprüfung (offen, bis Michael sie gemacht hat: echtes iPad, iPhone, Papier, mit dem Kind). **Basis** = `main` e55a9d4. Wo der Entwurf Namen nennt (`genSudoku`, `naechsterSchritt`, `loeseSudoku`, `anzeigeWaehlen`, `anzeigeVon` …), gelten sie; benennt Dev um, passt Dev die Testnamen an, die Erwartung bleibt.

**Felder:** «ZrSc» = Zeile r, Spalte c (ab 1), Index i = n·(r − 1) + (c − 1). **Zeichen:** Formen 1 = Kreis, 2 = Dreieck, 3 = Quadrat, 4 = Kreuz; Otter-Bilder 1 = Fisch, 2 = Muschel, 3 = Stein, 4 = Seerose; Zahlen 1 bis 6. Im 3×3 nur die ersten drei.

**Feste Beispiele** (von Hand gebaute Aufgaben für Unit-Tests; nachgerechnet mit einem eigenen Skript in der Sitzung):
- **L3** (3×3): 1 2 3 / 2 3 1 / 3 1 2.
- **L4** (4×4, gültig auch mit 2×2-Kästchen): 1 2 3 4 / 3 4 1 2 / 2 1 4 3 / 4 3 2 1.
- **P-B** = L4, Lücken Z1S1, Z1S2, Z2S1, Z2S2. Am Anfang hat keine Einheit genau 1 Lücke; jede Lücke ist mit Schritt B lösbar (Z1S1 = 1, Z1S2 = 2, Z2S1 = 3, Z2S2 = 4). Genau 1 Lösung.
- **P-AB** = P-B und dazu Lücke Z4S4 (Zeile 4 und Spalte 4 haben je genau 1 Lücke, Schritt A, Wert 1).
- **E1** = L4, Lücken Z1S1, Z1S2, Z3S1, Eingaben 2, 1, 1. Ohne Kästchen und mit Kästchen gleich: Z1S1 (2) ist orange, steht aber in keiner Einheit doppelt (Folgefehler); Z1S2 (1) steht in Spalte 2 doppelt (mit der Vorgabe Z3S2); Z3S1 (1) steht in Zeile 3 doppelt (mit Z3S2; mit Kästchen auch im Kästchen unten links).
- **E3** = L4, Lücken Z1S1, Z1S2, Z1S3, Eingaben 2, 3, 2. Z1S1 und Z1S3 stehen in Zeile 1 gegenseitig doppelt (und je in ihrer Spalte mit einer Vorgabe); Z1S2 (3) in Spalte 2 mit der Vorgabe Z4S2.

## Abnahmekriterien

- **AK-36.1 Gültiges Rätsel:** Jede Aufgabe hat eine volle Lösung `sol` mit n·n Werten 1 bis n (n = 3, 4 oder 6 nach Station); jeder Wert steht in jeder Zeile und Spalte genau einmal, ab 2c auch in jedem Kästchen (4×4: 2×2; 6×6: 3 breit × 2 hoch). Vorgaben (`given`) stimmen mit `sol` überein. Nur die Zeichen 1 bis n kommen vor.
- **AK-36.2 Deterministisch:** Aufgabe = Typ `S` + Station + Seed. Gleicher Code ergibt dieselbe Aufgabe (Lösung, Lücken, Startsatz bei gleicher Zeichenwahl). Kein `Math.random` in Generator, Löser, Prüfen, Hilfen und Zeichnen. Zufallsstart wie bei den anderen Spielen (`S1:<Seed>` für die Standard-Station, `S1a:<Seed>` usw. für die anderen). Die Zeichenwahl ändert weder Code noch Seed noch Aufgabe, nur die Zeichen und in 1a bis 1c den Startsatz zur Zeichenwahl (k = 2, UX Befund 2).
- **AK-36.3 Eindeutig und ohne Raten:** Jede Aufgabe hat genau eine Lösung (gezählt per Rückverfolgung). Sie ist allein mit den Denkschritten der Station lösbar (1a, 1b: A; 1c bis 3a: A, B; 3b, 3c: A, B, C). Wo die Tabelle «nötig» sagt, ist sie **ohne** diesen Schritt nicht lösbar (1c, 2a, 2b, 3a: nicht mit A allein; 3b, 3c: nicht mit A und B allein).
- **AK-36.4 Stationen:** `STATIONS.S` hat genau 1a, 1b, 1c / 2a, 2b, 2c, 2d / 3a, 3b, 3c mit den Namen der Pädagogin vom 24.12. («Drei Zeichen», «Vier Zeichen», «Zeile und Spalte», «Zahlen 1 bis 4», «Mehr Lücken», «Kästchen dazu», «Viele Lücken», «Zahlen 1 bis 6», «Wo kann es hin?», «Grosses Rätsel»), kein Name doppelt. Standard 1c, 2c, 3c (für immer fest). Lücken: 1a genau 3 (je Zeile 1), 1b 4 bis 5, 1c 6 bis 7, 2a 6 bis 7, 2b 8 bis 9, 2c 8 bis 9, 2d 10 bis 12, 3a 14, 3b 19 bis 20, 3c 22. Zeichen: 1a bis 1c Formen/Otter, ab 2a Zahlen. Zwischen zwei Stationen ändert sich genau eine Stellschraube (`n`, `kaestchen`, `zeichen`, `luecken`, `noetig`), ausser bei genau den fünf Ausnahmen 1a → 1b, 1b → 1c, 2b → 2c, 2d → 3a, 3a → 3b.
- **AK-36.5 Vorlagen und Umformungen:** Je Station gibt es eine nicht leere Liste von Vorlagen (Ziel etwa 24); jede Vorlage erfüllt AK-36.1, AK-36.3 und AK-36.4. Zur Laufzeit wird nichts gesucht und nichts verworfen (eine Vorlage, dann eine Umformung). Die Umformungen erhalten Eindeutigkeit, Lückenzahl und nötige Schritte; 1a wird nicht gespiegelt. Vorlagen und Reihenfolge der Züge sind über einen Fingerabdruck für immer festgehalten.
- **AK-36.6 Codes:** `S1-…` = 1c, `S2-…` = 2c, `S3-…` = 3c; `S1A-`, `S1B-`, `S2A-`, `S2B-`, `S2D-`, `S3A-`, `S3B-` die anderen; `S1C-` wird `S1-`, `S2C-` wird `S2-`, `S3C-` wird `S3-`. Ungültig (`null`, kein Absturz): `S1D-`, `S3D-`, `S2E-`, `S4-`, `S0-`. Codes der anderen Spiele lesen sich wie vorher.
- **AK-36.7 Keine Doppel (AK-28.1, AK-18.19):** In einer Einheit von 5 und auf einem Blatt kommt kein Schlüssel zweimal vor. Schlüssel = `S:` + `sol` (gleiche Lösung mit anderen Lücken = dieselbe Aufgabe); die Zeichenwahl gehört nie in den Schlüssel. Gilt auch in 1a (nur 12 Lösungen, Blatt mit 6 Gittern).
- **AK-36.8 Bisheriges bitgleich:** Aufgaben, `checkTask`, `applyHint` (mit Aufdecken) und Blätter von M, R, H, K, U, Z wie auf der Basis (Fingerabdrücke unverändert); `classifyError` unverändert; `tippeZiffer` ohne Haken `erlaubt` und mit `maxStellen` > 1 wie vorher; `leisteHtml` ohne drittes Argument bytegleich zur Basis (Spiel und Prüfmodus); Flussfahrt und Muschelsuche unverändert.
- **AK-36.9 Eingabe:** Feld antippen, dann Zeichen aus der Leiste (oder Taste 1 bis n). Nur 1 bis n wirken (0 und höhere Ziffern nicht, auch nicht im Prüfmodus). Ein neues Zeichen ersetzt das alte (ein Zeichen je Feld). Das Feld bleibt nach dem Setzen aktiv, Plitsch schweigt (kein «richtig» beim Tippen). Vorgegebene Felder sind keine Knöpfe; grüne Felder nehmen nichts an; orange Felder lassen sich ändern, dabei verschwinden Orange und Band. Beim Start ist das erste leere Feld aktiv. Ohne offenes aktives Feld: «Tippe zuerst ein leeres Feld an.» Nach dem letzten leeren Feld: «Alle Felder sind voll. Tippe auf Prüfen.»
- **AK-36.10 Entf in allen Spielen:** Die Taste Entf (`Delete`) wirkt wie die Rücktaste («Löschen») in Spiel und Prüfmodus aller Spiele (M, R, H, K, U, Z, S). Nicht im Codefeld (dort löscht sie wie gewohnt Text), nicht in Flussfahrt und Muschelsuche (keine Wirkung, kein Fehler), nicht bei offenem Fenster.
- **AK-36.11 Tastatur und ↑/↓ (AK-24.1):** 1 bis n setzen; Rücktaste und Entf löschen; → und Tab nächstes, ← voriges offenes Feld in Leserichtung (überspringt vorgegebene und grüne); ↑/↓ zur nächsten Zeile mit offenem Feld darüber bzw. darunter, darin das waagrecht nächste, bei Gleichstand das linke, ohne Ziel bleibt das Feld, die Seite rollt nicht; Enter prüft, im Fenster «Weiter». Bei offenem Fenster wirkt nur Enter. Die Zeichenwahl ist nicht per Tab erreichbar (Entwurf UX).
- **AK-36.12 Prüfen:** Prüfen erst, wenn alle Felder voll sind; sonst «Fülle erst alle leeren Felder aus, dann prüfe ich.», nichts gefärbt, nichts gezählt. Dann: richtige Felder grün mit Haken und gesperrt, falsche Felder hell orange mit gestricheltem orangem Rand (nie rot) und änderbar. Ein Fehler je Feld und Wert zählt einmal.
- **AK-36.13 Fehlerart «doppelt», nur echte Doppel zählen:** Ein oranges Feld zählt als Fehler nur, wenn sein Zeichen in seiner Zeile, Spalte oder (ab 2c) seinem Kästchen noch einmal steht (Vorgabe, grün oder getippt). Es zählt dann als Fehlerart `doppelt`, nie als `zehner`, `knapp`, `dreher` oder `andere`. Orange Felder ohne eigenes Doppel werden orange, setzen `seen`, zählen aber nicht (Folgefehler); ein so gesehenes Feld zählt mit demselben Wert auch später nicht. Stehen zwei falsche Felder gegenseitig doppelt, zählen beide. Beim ersten Prüfen eines vollen, falschen Gitters zählt immer mindestens 1 Fehler.
- **AK-36.14 Sätze und Fokus nach «falsch»:** Aktiv wird das erste orange Feld (Leserichtung) mit einem Doppel; um die Einheit des Doppels liegt ein gelbes gestricheltes Band, solange das Feld orange ist. Plitsch: «Fast! In dieser Zeile ist der Kreis zweimal.» / «Fast! In dieser Spalte ist die 3 zweimal.» / «Fast! In diesem Kästchen ist die 3 zweimal.» (Name des Zeichens nach Zeichenart und Wahl). Rückfall ohne Doppel: «Fast! Die orangen Felder stimmen noch nicht.» Ab der zweiten falschen Prüfung derselben Aufgabe kommt «Soll ich helfen? Tippe auf Hilfe.» dazu (Angebot, keine Hilfe wird ausgelöst). Befund, Fokus und Band zeigen auf dasselbe Feld. Hat das Feld mehrere Doppel: Zeile vor Spalte vor Kästchen (Architekt, Befund 5).
- **AK-36.15 Hilfen, Feld und Inhalt:** Zwei Stufen, dann «Aufdecken». *Bekannt* sind nur vorgegebene und grüne Felder. Feld der Hilfe (`hilfeFeld`, Architekt, Befund 6): das aktive Feld, wenn es nicht vorgegeben und nicht grün ist und mit den Schritten der Station aus den bekannten Feldern lösbar ist (leer oder getippt); sonst leere Felder vor getippten, darin A vor B vor C, dann Leserichtung. Ein leeres Feld mit B geht einem getippten mit A vor. Einheit bei A und C: Zeile vor Spalte vor Kästchen; bei B alle Einheiten des Felds. Solange ein Feld offen ist, gibt es immer ein Feld. Stufe 1: Feld pulsiert (nicht bei «weniger Bewegung»), Band um die Einheit(en) des Schritts, Satz je Schritt aus dem Detail-Design. Stufe 2: Bänder wie Stufe 1, in der Leiste sind die Zeichen durchgestrichen, die in diesen Einheiten bekannt sind (schräger Strich und blass, bleiben antippbar, vorgelesen «…, gibt es hier schon»), Satz aus dem Detail-Design. Nach jedem Prüfen beginnt die Hilfe wieder bei Stufe 1.
- **AK-36.16 Hilfen, Kosten und Sterne:** Stufe 1 gratis. Stufe 2 in Klasse 1 gratis, ab Klasse 2 **einmal je Aufgabe** 1 Hilfepunkt (Michael, 24.12.; `t.sudoku.stufe2Bezahlt`, nie gespeichert): die erste Stufe 2 einer Aufgabe kostet 1, jede weitere in derselben Aufgabe ist gratis. «Aufdecken» jedes Mal 1 Hilfepunkt. Das Schild am Knopf nennt die Kosten der nächsten Stufe. Sterne aus Fehlern plus Hilfepunkten wie überall (0 = 3, 1 bis 2 = 2, ab 3 = 1).
- **AK-36.17 Aufdecken:** deckt **dasselbe Feld** auf, das Stufe 1 und 2 gezeigt haben (Haken `aufdeckFeld`), nicht einfach das erste nicht grüne; das Feld wird grün mit dem richtigen Zeichen; Satz «Ich habe dir ein Feld verraten. Jetzt du!»; danach sind Bänder und Durchstreichen weg.
- **AK-36.18 Zeichenwahl:** Nur in 1a bis 1c, rechts im Auftrag: zwei Knöpfe «Formen» und «Otter» (am iPhone nur Bilder), je mindestens 48 × 48 px, Gruppe «Zeichen wählen», `aria-pressed`, gewählt unterscheidbar durch Fläche, Rand und Form, nicht nur Farbe. Erster Start: Formen. Umschalten mitten in der Aufgabe wechselt sofort alle Zeichen in Feldern, Leiste und Sätzen; Eingaben, Grün, Orange, aktives Feld, Bänder, Durchstreichen, Hilfestufe, Hilfepunkte und Sterne bleiben. Plitsch: «Jetzt mit Otter-Bildern. Deine Antworten bleiben.» bzw. «Jetzt mit Formen. Deine Antworten bleiben.»; ist die Aufgabe gelöst, schweigt er. Bei offenem Fenster gesperrt (`inert`). Die Wahl wird lokal gemerkt und gilt nach dem Neuladen und für die nächsten Aufgaben. Ab 2a, im Prüfmodus und auf dem Blatt keine Zeichenwahl.
- **AK-36.19 Zeichen und Farben:** Jedes Zeichen unterscheidet sich in Form **und** Farbe; kein Zeichen ist orange oder grün; Randfarbe der Zeichen mit mindestens 4,7 : 1 Kontrast auf allen Feldfarben; alle Farben und Masse nur aus Tokens (`--sd-*`), keine festen Farbwerte in `sudoku*.ts`. Das aktive Feld hat einen teal Ring (`--sd-aktiv`), nicht orange. Richtig und falsch zeigen Rahmen und Hintergrund (grün mit Haken, orange gestrichelt), nicht die Form.
- **AK-36.20 Leiste mit 3, 4 oder 6 Zeichen:** Im Sudoku zeigt die Leiste nur die Zeichen des Rätsels, Löschen, ← → und Hilfe · Prüfen, kein Werkzeug, in zwei Reihen wie im Detail-Design (iPad und Desktop: `z1 … zn ⌫` / `← → Hilfe Prüfen`, bei 3 und 4 Zeichen Löschen doppelt breit; iPhone ohne ←, bei 6 Zeichen `z1 … z6` / `⌫ → Hilfe Prüfen`). Tasten haben `data-act="key" data-d="<Wert>"`, Vorlesename = Name des Zeichens, Klasse `zeichen-3`, `zeichen-4` oder `zeichen-6`. Zeichen in der Taste 1,3-mal `--taste-symbol`. Am Desktop (Maus) steht klein die Ziffer der Taste. Alle Tasten mindestens 48 px. Die Leiste der anderen Spiele bleibt bytegleich.
- **AK-36.21 Gelöst, Einheit, Aufstieg, Flussfahrt:** Gelöst: Rand des Gitters grün, alle Felder grün oder vorgegeben, Satz je Zeichenart («Jedes Zeichen steht in jeder Zeile und Spalte genau einmal. Super geknobelt!», Zahlen und Kästchen entsprechend), Startsätze wörtlich nach «UX: Klärungen vor dem Bau» (Variante A, siehe T-36.21.5), Sterne-Fenster sofort (`nachLoesenMs` 0, keine eigene Fensterzeile). 5 Aufgaben je Einheit, Aufstieg und Angebot «Leichtere Aufgabe» wie bei den anderen Spielen (Chip «Neue Station: …», «Alle Stationen geschafft!»); Flussfahrt nach der Einheit, `fluss.offen = "S"` erlaubt, «Noch 5 Aufgaben» startet das Sudoku. Neues Kind beginnt bei 1a.
- **AK-36.22 Pfad:** 3 / 4 / 3 Stationen, Flaggen und Fluss wie bei den anderen Spielen, keine leere Klasse, «Station 1 von 10» für ein neues Kind. Pfade der anderen Spiele unverändert.
- **AK-36.23 Startseite:** Siebte Karte «Otter-Sudoku» nach dem Zauberquadrat, Satz «Jedes Zeichen einmal pro Reihe.», Bild nur mit den Klassen `flaeche`, `linie`, `akzent`, `luecke`, `ziffer`; `seit` 6, `artikel` «das», `anzeigen` `["formen", "otter"]`; `NEUESTER_STAND` = 6; wer bei 5 steht, hört einmal «Neu: das Otter-Sudoku!»; ein neues Kind hört keinen Satz «Neu».
- **AK-36.24 Elternseite:** Kachel «Sudokus gelöst» (`stats.solved.S`); Fehlertabelle je Station wie bei allen Spielen mit neuer Spalte «Doppelt» (für alle Spiele); in «Fehlerarten» die Zeile «Doppelt» mit dem Text der Pädagogin; Empfehlung mit dem Satz der Pädagogin, wenn «doppelt» am häufigsten ist; Station setzen nur auf 1a bis 3c.
- **AK-36.25 Speicher:** Version 3 bleibt, additiv, ohne Migration, ohne Verlust. Neu nur `S` (Fortschritt), `stats.solved.S`, `stats.errors.doppelt`, `results[].errs.doppelt`, `anzeige` (`{ "S": "formen" | "otter" }`). Ein echter v3-Stand von der Basis (mit `muschel` und `fluss.kindTempo`, ohne `S`, `anzeige`, `doppelt`), v3 ohne H, K, U, Z, S, v2 und v1 laden unverändert, S beginnt bei 1a, `doppelt` = 0, Formen. Kaputte Werte werden bereinigt, nichts anderes geht verloren. Fehlender, werfender oder kaputter `localStorage` bricht die App nicht; das Sudoku ist spielbar, die Zeichenwahl gilt bis zum Neuladen. Nichts vom Gitter (Lösung, Eingaben, Hilfezustand) wird gespeichert; alte Schlüssel bleiben Byte für Byte gleich.
- **AK-36.26 Zurücksetzen:** «Fortschritt zurücksetzen» leert `anzeige` (danach Formen, sofort ohne Neuladen); Tempo der Eltern, «Automatisch weiterkommen» und Adresse bleiben wie bisher.
- **AK-36.27 Papierblatt:** Wahl «Otter-Sudoku» im Bildschirm «Papierblatt», Stufen 1 bis 3, Blätter je Station rein. A4 hoch, **eine** Seite: 3×3 6 Gitter (Feld 20 mm), 4×4 4 Gitter (18 mm), 6×6 2 Gitter (15 mm). In 1a bis 1c **immer Formen**, schwarz umrandet und hell gefüllt, auch wenn das Kind Otter-Bilder gewählt hat; Zahlen-Stationen mit Zahlen. Anleitung, Zeichenzeile und Fuss wörtlich nach «UX: Klärungen vor dem Bau», Befund 8 (Formen: «Male …», Zahlen: «Schreibe …», mit Kästchen dazu «Die dicken Linien zeigen die Kästchen.»; Zeile «Diese Zeichen gibt es:» mit den Formen der Station als Bild und Namen bzw. «Diese Zahlen gibt es: 1 2 3 4» / «… 1 2 3 4 5 6»; Fuss ohne bzw. mit Kästchen; siehe T-36.27.3, T-36.27.4), Linien schwarz, Kästchengrenzen dick, Lösung für die Eltern blau, sonst schwarz-weiss.
- **AK-36.28 Prüfmodus, Code und QR:** Blatt-Code und QR führen zu denselben Rätseln in derselben Reihenfolge. «Blatt prüfen» zeigt in 1a bis 1c **immer Formen** in Brett und Leiste, auch wenn das Kind Otter gewählt hat, und keine Zeichenwahl; Leiste mit den Zeichen der Station; «Alles prüfen» wertet wie das Spiel (grün, orange, doppelt), keine Hilfen.
- **AK-36.29 Bildschirmgrössen:** iPad quer (1180 × 820, 740, 700, 680; 1024 × 768) und Desktop bis 1000 px Höhe zweispaltig: Gitter links, Plitsch, Code-Zeile und Leiste rechts; iPad hoch und Desktop über 1000 px Höhe einspaltig mit Leiste unten über die ganze Breite; iPhone einspaltig, Leiste fest unten. Fest (UX, Befund 9): kein Feld unter 54 px, alle Touchziele mindestens 48 px, am iPad hoch und quer (auch 768 × 1024) beim Start kein Rollen, Gitter und Plitsch liegen nie unter der Leiste. Die Feldgrössen der Tabelle im Detail-Design sind Richtwert (gemessen und berichtet, Abweichung beurteilt UX); Rollen am Desktop wird gemessen und berichtet; kein waagrechter Überlauf. Die Leiste und das Querformat der anderen Spiele bleiben gleich.
- **AK-36.30 Kind-Sicht und Zugang:** Plitsch höchstens 2 kurze Sätze (nach «falsch» nach dem einleitenden «Fast!»-Satz, mit dem Zusatz höchstens 3); was Plitsch sagt, stimmt für die Aufgabe: Startsätze machen keine Aussage über eine bestimmte Zeile, Spalte, Lücke oder Zahl (Variante A), der Satz zur Zeichenwahl passt zur gemerkten Wahl; kein Rot, kein Zeitdruck, keine gemessene Zeit, keine Serie, kein Verlust. Nicht nur Farbe: Zeichen und Zustände sind in Graustufen unterscheidbar. Bildschirmleser: Gitter `role="grid"` «Rätsel 4 mal 4», Felder «Zeile 2, Spalte 3: leer», «…: Kreis, vorgegeben», «…: 3, richtig», «…, stimmt noch nicht»; Plitschs Blase `role="status"`. Bei «weniger Bewegung» kein Pulsieren.
- **AK-36.31 Bestehende Tests und Wächter:** Alle bisherigen Tests bleiben grün. Bewusst geändert werden nur die festen Erwartungen in der Liste in Abschnitt (d), jede mit Kommentar «Ticket 36»; kein Test wird übersprungen oder abgeschaltet. Wächter: S hat `LOGIK` und `ANSICHT`; in `ui.ts` kein `"S"` und kein `S:` als Weiche (`S.` bleibt erlaubt); `sudoku.ts` importiert aus `logic.ts` nur Typen; `sudoku-ui.ts` importiert `muschel-ui.ts` nicht; Design-Wächter grün.

## (a) Automatische Testfälle (Vitest)

Dateien: neu `tests/sudoku.test.ts`; Ergänzungen in `tests/storage.test.ts`, `tests/blatt.test.ts`, `tests/leiste.test.ts`, `tests/design.test.ts`, `tests/start.test.ts`, `tests/pfad.test.ts`. Generator-Tests laufen über **jede Station von `STATIONS.S`** (nicht über fest eingetragene Namen), **jede Vorlage** vollständig und dazu mindestens **2000 Seeds je Station**. Eindeutigkeit, Lösbarkeit und Doppel rechnet der Test mit eigenem, kleinem Code nach (Rückverfolgung, eigene Schritte A, B, C), nicht mit `naechsterSchritt`/`loeseSudoku`, die er prüft.

**AK-36.1 Gültiges Rätsel**
- T-36.1.1 Für jede Aufgabe: `sol.length` = n², jeder Wert ganz in 1 bis n; jede Zeile und Spalte enthält 1 bis n genau einmal; ab 2c jedes Kästchen ebenso (4×4: 2×2; 6×6: 3 breit × 2 hoch, also 2 Kästchen nebeneinander und 3 untereinander). Erwartet: immer.
- T-36.1.2 n je Station: 1a 3; 1b bis 2d 4; 3a bis 3c 6. Kästchen genau ab 2c. Erwartet: ja.
- T-36.1.3 `given.length` = n²; die Anzahl `false` = Lücken (AK-36.4). Erwartet: immer.
- T-36.1.4 Etiketten: `groesse-3/4/6`, `formen` (1a bis 1c) oder `zahlen`, `kaestchen` (ab 2c), `luecken-N` mit der echten Zahl, `schritt-b` bzw. `schritt-c` genau dort, wo der Schritt nötig ist. Erwartet: ja.

**AK-36.2 Deterministisch**
- T-36.2.1 `makeTask("S", stufe, seed, station)` zweimal für jede Station: `sol`, `given`, Startsatz (bei gleicher Zeichenwahl) tief gleich. Erwartet: ja.
- T-36.2.2 `Math.random` während `makeTask`, Prüfen, `applyHint` und beim Zeichnen (Brett, Leiste, Blatt) gesperrt (Spy wirft). Zweimal zeichnen ergibt dasselbe HTML. Erwartet: kein Aufruf.
- T-36.2.3 Zufallsstart: Standard nutzt `S1:<Seed>`/`S2:`/`S3:`, die anderen `S1a:<Seed>` usw. Feste Codes `S1-K7P2Q`, `S2-K7P2Q`, `S3-K7P2Q` ergeben nach dem Bau festgehaltene Aufgaben (`S_FINGERABDRUCK`; dazu je Station eine Aufgabe wörtlich). Erwartet: ja.
- T-36.2.4 Dieselbe Aufgabe mit `anzeige` `"formen"`, `"otter"` und ohne: `makeCode`, Seed, `sol`, `given`, `aufgabenSchluessel` gleich; nur das Brett-HTML (Zeichen) und in 1a bis 1c der Startsatz k = 2 unterscheiden sich. Erwartet: ja.
- T-36.2.5 Unbekannte Station (`"1d"`, `"9z"`) bei `makeTask("S", …)`: kein Absturz, Rückfall auf eine gültige S-Station laut Entwurf. Erwartet: gültige Aufgabe.

**AK-36.3 Eindeutig und ohne Raten**
- T-36.3.1 Jede Vorlage und jede Aufgabe der 2000 Seeds: Rückverfolgung (eigener Test-Code) findet genau 1 Lösung, und sie ist `sol`. Erwartet: genau 1.
- T-36.3.2 Eigener Löser mit den Schritten der Station füllt das Gitter aus den Vorgaben vollständig und richtig. Erwartet: immer.
- T-36.3.3 «Nötig»: 1c, 2a, 2b, 3a: mit A allein bleibt mindestens 1 Feld offen. 3b, 3c: mit A und B allein bleibt mindestens 1 Feld offen. Erwartet: immer.
- T-36.3.4 Gegenprobe: 1a und 1b sind mit A allein lösbar; 2c und 2d mit A und B. Erwartet: immer.
- T-36.3.5 `loeseSudoku`/`naechsterSchritt` stimmen mit dem eigenen Löser überein (gleiches Ergebnis, nur erlaubte Schritte). P-B mit Schritten {A}: nicht lösbar; mit {A, B}: lösbar. Erwartet: ja.
- T-36.3.6 Unabhängig von der Station: P-B hat genau 1 Lösung (Rückverfolgung). Ein bewusst mehrdeutiges Gitter (L4 mit Lücken Z1S1, Z1S3, Z2S1, Z2S3: die Werte 1 und 3 lassen sich tauschen) ergibt ohne und mit Kästchen genau 2 Lösungen, und der Löser der Station füllt es nicht. Erwartet: ja.

**AK-36.4 Stationen**
- T-36.4.1 `STATIONS.S` = 1a, 1b, 1c, 2a, 2b, 2c, 2d, 3a, 3b, 3c mit den Namen aus AK-36.4 in dieser Reihenfolge; genau 1c, 2c, 3c Standard; höchstens 4 je Klasse; keine zwei Namen gleich. Erwartet: ja.
- T-36.4.2 Lückenbereich je Station (Tabelle im Test): jede Aufgabe im Bereich; über die Vorlagen kommt jeder Rand des Bereichs vor, wo der Architekt das gemessen hat (2c: 8 und 9; 2d: 10 bis 12; 3b: 19 und 20). Erwartet: ja; fehlt ein Rand, ist das ein Befund, kein Fehlschlag (siehe Befund 9).
- T-36.4.3 1a: je Zeile genau 1 Lücke; keine Spalte ohne Vorgabe. Erwartet: immer.
- T-36.4.4 Eine Stellschraube (`SUDOKU_DIMS`): 1c → 2a nur `zeichen`; 2a → 2b nur `luecken`; 2c → 2d nur `luecken`; 3b → 3c nur `luecken`. Die fünf Ausnahmen stehen wörtlich als Liste im Test; jede andere Abweichung lässt ihn fehlschlagen. Erwartet: ja.
- T-36.4.5 `stufenVon("S")` = [1, 2, 3]; `standardStation("S", k)` = 1c, 2c, 3c. Erwartet: ja.

**AK-36.5 Vorlagen und Umformungen**
- T-36.5.1 Keine Station ohne Vorlage; eine leere Liste wirft beim Erzeugen einen Fehler (Test mit einer künstlich leeren Liste). Erwartet: ja.
- T-36.5.2 Jede Vorlage: AK-36.1, AK-36.3, AK-36.4 erfüllt (siehe dort, hier über die Liste statt über Seeds). Erwartet: ja.
- T-36.5.3 Umformung: Für 200 Seeds je Station sind Lückenzahl, Eindeutigkeit und nötige Schritte nach der Umformung gleich wie bei der Vorlage. 1a: die Lage der Lücken bleibt «je Zeile 1». Erwartet: ja.
- T-36.5.4 Vielfalt: 1a erreicht über die Seeds alle 12 Lösungen; 4×4-Stationen in 2000 Seeds mindestens 500 verschiedene Rätsel (Lösung und Lücken), 6×6 mindestens 1900. Erwartet: ja (die Zahlen sind meine Untergrenze; liefert der Bau weniger, melde ich es der Pädagogin).
- T-36.5.5 Fingerabdruck der Vorlagen (`S_VORLAGEN_FINGERABDRUCK` oder im `S_FINGERABDRUCK` enthalten) und `S_BLATT_FINGERABDRUCK` sind festgehalten. Erwartet: ja.
- T-36.5.6 Keine Suche zur Laufzeit: Erzeugen einer Aufgabe in 3b und 3c braucht im Mittel unter 1 ms (10 000 Aufgaben). Erwartet: ja.

**AK-36.6 Codes**
- T-36.6.1 `makeCode("S", s, station)` passt auf `^S[123][ABD]?-[A-HJ-NP-Z2-9]{5}$`; 1c, 2c, 3c ohne Buchstaben; `parseCode` liefert Typ S, Stufe, Station. Erwartet: für jede Station.
- T-36.6.2 `S1C-K7P2Q` → `S1-K7P2Q`, gleiche Aufgabe; ebenso `S2C-`, `S3C-`. `s2 - k7p2q` wird gelesen. Erwartet: ja.
- T-36.6.3 `S1D-K7P2Q`, `S3D-`, `S2E-`, `S4-`, `S0-`, `S-K7P2Q`, `S2-ABCD`, `S2-ABCDI` → `null`, kein Absturz. Erwartet: ja.
- T-36.6.4 Kein Übersprechen: `M2-K7P2Q`, `Z2-K7P2Q`, `S2-K7P2Q` sind verschiedene Typen; M- und Z-Aufgabe gleich wie auf der Basis. Erwartet: ja.

**AK-36.7 Keine Doppel**
- T-36.7.1 `aufgabenSchluessel`: gleiche Lösung, andere Lücken → gleicher Schlüssel; L4 gespiegelt → anderer Schlüssel; Schlüssel beginnt mit `S:`; `anzeige` verändert ihn nicht. Erwartet: ja.
- T-36.7.2 `ziehAufgabe("S", station, bisher)`: je Station 2000 Einheiten zu 5 ohne zwei gleiche Schlüssel (besonders 1a). Erwartet: ja.
- T-36.7.3 `makeSheet` für 1000 Codes je Station: 6 (3×3), 4 (4×4) bzw. 2 (6×6) Aufgaben, alle aus der Station des Codes, keine zwei gleichen Schlüssel; derselbe Code ergibt zweimal dasselbe Blatt. Erwartet: ja.
- T-36.7.4 Die Tests AK-28.1 und AK-18.19 laufen über alle `TYPEN` und enthalten S (der Test prüft, dass `"S"` in der durchlaufenen Liste ist). Erwartet: grün.

**AK-36.8 Bisheriges bitgleich**
- T-36.8.1 `fingerabdruecke(["M","R","H","K","U"])` = `VORHER_31` in `tests/zauber.test.ts` unverändert; `K_FINGERABDRUCK` 836b5797, `K_BLATT_FINGERABDRUCK` e807d057, `U_FINGERABDRUCK` 4e8cbf11, `U_BLATT_FINGERABDRUCK` 0674f976, `Z_FINGERABDRUCK` 8cd040e4, `Z_BLATT_FINGERABDRUCK` 33af12a0, `FLUSS_FINGERABDRUCK` { fahrplan f2f03c2f, ablauf 81639e44 } unverändert und grün. Erwartet: gleich.
- T-36.8.2 `classifyError` für die bisherigen Fälle unverändert; `checkTask` ohne `folgefehler` für M, R, H, K, U wie vorher. Erwartet: ja.
- T-36.8.3 `tippeZiffer` ohne `erlaubt` (alle anderen Spiele): jede Ziffer erlaubt wie vorher; mit `maxStellen` 2 und 3 werden weitere Ziffern wie vorher ignoriert; nur bei `maxStellen` 1 ersetzt die neue Ziffer. Kein bestehendes Spiel hat `maxStellen` 1 (Test über `LOGIK`). Erwartet: ja.
- T-36.8.4 `leisteHtml(knoepfe, z)` ohne drittes Argument: HTML-Text bytegleich zu einem festen Text aus der Basis, für Spiel und Prüfmodus und je für Mauer, Kiosk, Uhr, Zauberquadrat. Erwartet: gleich.
- T-36.8.5 `applyHint` ohne `aufdeckFeld` (alle anderen Spiele): Aufdecken wie vorher das erste nicht grüne Feld. Erwartet: ja.

**AK-36.9 Eingabe**
- T-36.9.1 1c mit Lücke Z1S1: Taste 2 → Wert 2; dann 3 → Wert 3 (ersetzt); Feld bleibt aktiv. Erwartet: ja.
- T-36.9.2 4×4: Tasten 0, 5, 9 → kein Wert, kein Satz, kein Fehler; 3×3: Taste 4 wirkt nicht; 6×6: 6 wirkt, 7 nicht (`erlaubt`). Erwartet: ja, auch im Prüfmodus.
- T-36.9.3 Löschen auf einem Feld mit Wert → leer; auf leerem Feld bleibt leer. Erwartet: ja.
- T-36.9.4 Vorgegebene Felder im Brett-HTML ohne `data-act="cell"`; grünes Feld: Taste ändert nichts; oranges Feld: Taste ersetzt, Feld verliert Orange und Band. Erwartet: ja.
- T-36.9.5 Start: erstes leeres Feld in Leserichtung aktiv. Erwartet: ja.
- T-36.9.6 `eingabeSatz`: ohne offenes aktives Feld «Tippe zuerst ein leeres Feld an.»; nach dem Füllen des letzten leeren Feldes «Alle Felder sind voll. Tippe auf Prüfen.»; sonst `null` (Plitsch schweigt). Erwartet: genau so.
- T-36.9.7 Andere Spiele ohne `eingabeSatz`: Plitsch beim Tippen unverändert. Erwartet: ja.

**AK-36.10 Entf in allen Spielen** (Text-Probe von `ui.ts`, im Browser B-36.12)
- T-36.10.1 Im `keydown` steht `Delete` im selben Zweig wie `Backspace` (`act("back", …)`), nach der Rückkehr für `INPUT`/`TEXTAREA` und nach `if (S.screen !== "play" && S.screen !== "check") return;` und nach dem Zweig für `S.overlay`. Erwartet: ja.
- T-36.10.2 Kein Zweig mit `Delete` in `fluss-ui.ts`, `muschel-ui.ts` und in den Zweigen von `ui.ts` für Flussfahrt und Otter-Fenster. Erwartet: ja.

**AK-36.11 Tastatur und ↑/↓** (Lage-Tests mit `feldSenkrecht` wie bei Ticket 24)
- T-36.11.1 Reihenfolge der offenen Felder in P-AB: Z1S1, Z1S2, Z2S1, Z2S2, Z4S4; nach Prüfen mit Z1S2 grün: Z1S1, Z2S1, Z2S2, Z4S4. `next`/`prev` laufen so. Erwartet: ja.
- T-36.11.2 ↑/↓ mit der Lage eines 4×4 mit Kästchen (dicke Linie zwischen Zeile 2 und 3): P-AB, aktiv Z2S2, ↓ → Z4S4 (Zeile 3 hat keine Lücke, wird übersprungen); aktiv Z4S4, ↑ → Z2S2 (waagrecht am nächsten). Erwartet: ja.
- T-36.11.3 Gleichstand: L4 mit Lücken Z1S2, Z2S1, Z2S3; aktiv Z1S2, ↓ → Z2S1 (Z2S1 und Z2S3 gleich weit, das linke). Erwartet: ja.
- T-36.11.4 Ohne Ziel: aktiv Z1S1 in P-B, ↑ → bleibt. Erwartet: ja.
- T-36.11.5 6×6 mit Lücken über mehrere Zeilen und den Kästchengrenzen (Lage aus dem Brett): ↑/↓ treffen die waagrecht nächste Lücke. Erwartet: ja.

**AK-36.12 Prüfen**
- T-36.12.1 P-AB mit Z4S4 leer: `vorpruefung` → `leer`, Satz «Fülle erst alle leeren Felder aus, dann prüfe ich.», nichts gefärbt, `errors` unverändert. Erwartet: ja.
- T-36.12.2 P-AB alles richtig: gelöst, `errors` 0, alle Felder `ok`. Erwartet: ja.
- T-36.12.3 Dieselbe falsche Eingabe zweimal geprüft: kein zweiter Fehler; anderer falscher Wert im selben Feld: neuer Fehler (wenn er ein Doppel hat). Erwartet: ja.
- T-36.12.4 Grüne Felder sind nach dem Prüfen gesperrt; orange bleiben offen. Erwartet: ja.

**AK-36.13 Fehlerart «doppelt», nur echte Doppel**
- T-36.13.1 E1 (Station 1c, ohne Kästchen), erstes Prüfen: Z1S1, Z1S2, Z3S1 orange; `folgefehler` = [Z1S1]; `errors` + 2, `errLog` = ["doppelt", "doppelt"]; `seen` enthält alle drei Felder mit ihrem Wert. Erwartet: ja.
- T-36.13.2 Weiter mit E1: Z3S1 auf 2 geändert, Z1S1 (2) und Z1S2 (1) bleiben, Prüfen. Z3S1 grün; Z1S1 steht jetzt in Spalte 1 doppelt (mit der grünen 2), ist aber mit diesem Wert schon gesehen; Z1S2 ebenso. Erwartet: `errors` + 0 (zusammen 2).
- T-36.13.3 E1 mit Kästchen (Station 2c): gleiches Ergebnis wie T-36.13.1 (+ 2). Erwartet: ja.
- T-36.13.4 E3: alle drei Felder zählen, `errors` + 3, alle `doppelt` (Z1S1 und Z1S3 stehen gegenseitig doppelt). Erwartet: ja.
- T-36.13.5 Massenprobe: je Station 5000 zufällige volle Eingaben auf Aufgaben der Vorlagen, darunter gezielt «3 statt 4» und «4 statt 3» und vertauschte Paare. Erwartet: `fehlerArt` liefert nur `doppelt`; nie `zehner`, `knapp`, `dreher`, `andere` im `errLog`; jedes gezählte Feld hat ein Doppel (eigener Test-Code), jedes Feld in `folgefehler` hat keines; beim ersten Prüfen eines falschen Gitters zählt mindestens 1; kein Prüfen zählt mehr Fehler, als Felder orange sind.
- T-36.13.6 `KINDS` und `ErrorKind` enthalten `doppelt`; `stats.errors.doppelt` steigt um die gezählten Doppel; `results[].errs.doppelt` ebenso. Erwartet: ja.
- T-36.13.7 Prüfmodus (`checkAll`) mit E1 auf einem Blatt: gleiche Färbung und gleiche Zählregel wie im Spiel, kein Absturz. Erwartet: ja.

**AK-36.14 Sätze und Fokus nach «falsch»**
- T-36.14.1 E1, Station 1c, Formen: Fokus Z1S2 (Z1S1 ist orange, hat aber kein Doppel); Satz «Fast! In dieser Spalte ist der Kreis zweimal.»; Band um Spalte 2. Mit Otter: «… ist der Fisch zweimal.» Station 2a (Zahlen): «… ist die 1 zweimal.» Erwartet: genau so.
- T-36.14.2 E3, Formen: Fokus Z1S1, Satz «Fast! In dieser Zeile ist das Dreieck zweimal.», Band um Zeile 1 (Zeile vor Spalte, Befund 5, vom Architekten bestätigt). Erwartet: ja.
- T-36.14.3 Kästchen-Doppel: 2c, ein falsches Feld, dessen Zeichen nur im Kästchen doppelt steht (nicht in Zeile und Spalte; Fall sucht Dev mit dem Löser). Satz «Fast! In diesem Kästchen ist die 3 zweimal.» (mit der echten Zahl), Band um das Kästchen. Erwartet: ja.
- T-36.14.4 Weiter mit T-36.13.2 (zweites falsches Prüfen): Satz «Fast! In dieser Spalte ist das Dreieck zweimal. Soll ich helfen? Tippe auf Hilfe.», Fokus Z1S1, Band Spalte 1; `hintStage` und `hintsUsed` unverändert. Erwartet: genau so.
- T-36.14.5 Ein «leer»-Prüfen zwischen zwei falschen zählt nicht als falsches Prüfen; nach einer neuen Aufgabe beginnt die Zählung bei 0. Erwartet: ja.
- T-36.14.6 Rückfall: von Hand gesetzter Zustand ohne Doppel bei orangem Feld → «Fast! Die orangen Felder stimmen noch nicht.» Erwartet: ja (im Spiel kaum erreichbar, siehe Befund 13).
- T-36.14.7 Band nur, solange das Feld orange ist: Feld geändert → kein Band im Brett-HTML. `fokusNachFehler` = Feld des Befunds. Erwartet: ja.
- T-36.14.8 Formen-Namen mit Artikel: der Kreis, das Dreieck, das Quadrat, das Kreuz; der Fisch, die Muschel, der Stein, die Seerose; Zahlen «die 2». Erwartet: für alle 8 Zeichen und 1 bis 6.

**AK-36.15 Hilfen, Feld und Inhalt** (Station 1c, Formen, wenn nicht anders genannt)
- T-36.15.1 P-AB, aktiv Z2S2, Stufe 1: Feld Z2S2, Schritt B, Bänder um Zeile 2 und Spalte 2, Satz «Schau die Zeile und die Spalte an. Welches Zeichen fehlt hier noch?», `hintsUsed` 0, Feld pulsiert (`hinweis`, `frisch`). Erwartet: ja.
- T-36.15.2 P-AB, aktiv Z4S4, Stufe 1: Schritt A, Band um Zeile 4 (Zeile vor Spalte, Befund 5 bestätigt), Satz «In dieser Zeile fehlt nur noch 1 Zeichen. Welches?». Station 2a: «… nur noch 1 Zahl. Welche?». Erwartet: ja.
- T-36.15.3 Station 1b (nur A), P-AB, aktiv Z1S1: Z1S1 ist mit A nicht lösbar → Hilfe zu Z4S4 (erstes Feld mit A), Z4S4 wird aktiv. Erwartet: ja.
- T-36.15.4 Station 1c, P-AB, kein aktives offenes Feld: Z4S4 (A vor B, obwohl Z1S1 in Leserichtung vorher kommt). Erwartet: ja.
- T-36.15.5 Getippt zählt nicht als bekannt: P-AB, Station 1b, Z4S4 = 1 getippt, nicht geprüft, aktiv Z1S1. Z1S1 ist mit A nicht lösbar; kein leeres Feld ist mit A lösbar; darum Hilfe zu Z4S4 (getippt, A über Zeile 4). Nach Prüfen (Z4S4 grün): Hilfe in 1b findet in P-B kein Feld mit A; in 1b-Vorlagen kommt das nie vor (T-36.15.8). Erwartet: Z4S4, danach kein Absturz.
- T-36.15.6 Stufe 2 nach T-36.15.1: Bänder wie Stufe 1; durchgestrichen 1, 2, 3 (Kreis, Dreieck, Quadrat, bekannt in Zeile 2 und Spalte 2); Kreuz nicht; Tasten mit Klasse `durch`, `aria-label` «Kreis, gibt es hier schon»; antippbar. Satz «Die durchgestrichenen Zeichen gibt es hier schon. Eins bleibt übrig. Drückst du nochmals «Hilfe», verrate ich das Zeichen.» Zahlen: «Die durchgestrichenen Zahlen gibt es hier schon. Eine bleibt übrig. Drückst du nochmals «Hilfe», verrate ich die Zahl.» Erwartet: genau so.
- T-36.15.7 Schritt C (3b, Feld aus einer Vorlage, das nur mit C lösbar ist): Stufe 1 Band um die Einheit, Satz «Wo kann die 2 in dieser Zeile noch hin? Nur an einen Platz.» (mit der echten Zahl und Einheit); Stufe 2 Bänder um Zeile, Spalte, Kästchen, Satz «Die 2 passt in dieser Zeile nur hierhin. Schau, wo die 2 schon steht. Drückst du nochmals «Hilfe», verrate ich die Zahl.» Mit Kästchen und Schritt B: «Schau die Zeile, die Spalte und das Kästchen an. Welche Zahl fehlt hier noch?»; A im Kästchen: «In diesem Kästchen fehlt nur noch 1 Zahl. Welche?». Erwartet: ja.
- T-36.15.8 Es gibt immer ein Feld: Für jede Vorlage und 200 Seeds je Station, beliebige Reihenfolge aus richtig Prüfen und Aufdecken bis gelöst: bei jedem Zwischenstand mit offenem Feld liefert die Hilfe ein Feld mit einem Schritt der Station. Erwartet: ja.
- T-36.15.10 Leere vor getippten (Befund 6): P-AB, Station 1c, Z4S4 = 1 getippt, nicht geprüft, kein aktives offenes Feld. Erwartet: Hilfe zu Z1S1 (leer, Schritt B), nicht zu Z4S4 (getippt, A). Gegenprobe ohne Eingabe: Z4S4 (T-36.15.4).
- T-36.15.11 Aktives getipptes Feld: wie T-36.15.10, aber aktiv Z4S4 (getippt, mit A lösbar). Erwartet: Hilfe zu Z4S4; die Eingabe bleibt stehen, bis Aufdecken sie ersetzt; nach Aufdecken Z4S4 grün mit 1. Ist das aktive Feld grün oder vorgegeben: nie Hilfe dazu.
- T-36.15.12 `hilfeFeld(t, aktiv)` ist rein (zweimal gleich, `t` unverändert) und `aufdeckFeld` = `t.sudoku.hilfe.feld`. Erwartet: ja.
- T-36.15.9 Nach jedem Prüfen beginnt die Hilfe bei Stufe 1; Bänder und Durchstreichen verschwinden, sobald das Feld der Hilfe grün ist. Nie Hilfe zu einem grünen oder vorgegebenen Feld. Erwartet: ja.

**AK-36.16 Hilfen, Kosten und Sterne**
- T-36.16.1 Klasse 1 (1c): Stufe 1 und 2 → `hintsUsed` 0, Schild «gratis»; Aufdecken → 1, Schild davor «1 Hilfepunkt». Erwartet: ja.
- T-36.16.2 Klasse 2 (2a, 2c) und 3 (3a, 3c): Stufe 1 gratis; erste Stufe 2 → `hintsUsed` 1, Schild davor «1 Hilfepunkt», `stufe2Bezahlt` wahr; Aufdecken → + 1 (zusammen 2). Zweite Stufe 2 in derselben Aufgabe (nach Prüfen, anderes Feld, und ebenso dasselbe Feld nach erneutem Prüfen): `hintsUsed` bleibt, `hilfeKosten` für Stufe 2 = 0, Schild «gratis»; Aufdecken kostet wieder 1. Neue Aufgabe: `stufe2Bezahlt` falsch, Schild bei Stufe 2 wieder «1 Hilfepunkt». Erwartet: genau so (Entscheid Michael, 24.12.).
- T-36.16.3 `starsOf`: E1 allein (2 Fehler) → 2 Sterne; E1 und T-36.13.2 zusammen → 2 (nicht 1); E3 (3) → 1; ohne Fehler, Stufe 1 und 2 in Klasse 1 → 3. Erwartet: ja.
- T-36.16.4 Die Zeichenwahl ändert `hintsUsed`, `errors`, `stufe2Bezahlt` und Sterne nicht. Erwartet: ja.
- T-36.16.5 Sterne mit Hilfe 2 ab Klasse 2: 2c ohne Fehler, Stufe 2 bei drei verschiedenen Feldern, kein Aufdecken → `hintsUsed` 1 → 2 Sterne (nicht 1). Erwartet: ja.

**AK-36.17 Aufdecken**
- T-36.17.1 P-AB, Station 1c, aktiv Z2S2: Stufe 1, Stufe 2, Aufdecken → Z2S2 grün mit 4 (nicht Z1S1, das erste nicht grüne); Satz «Ich habe dir ein Feld verraten. Jetzt du!»; `hintsUsed` + 1; kein Band, keine durchgestrichene Taste im HTML. Erwartet: ja.
- T-36.17.2 `aufdeckFeld` liefert `null`, wenn die Hilfe kein Feld hat → Rückfall erstes nicht grünes Feld, kein Absturz. Erwartet: ja.

**AK-36.18 Zeichenwahl**
- T-36.18.1 `bannerZusatz` in 1a, 1b, 1c: Gruppe `role="group"` `aria-label="Zeichen wählen"`, zwei Knöpfe mit `aria-pressed`, Namen «Formen» und «Otter-Bilder»; ab 2a leer. Erwartet: ja.
- T-36.18.2 Ohne Wahl (leerer Stand): `aria-pressed="true"` bei Formen, Zeichen im Brett als Formen. Erwartet: ja.
- T-36.18.3 Umschalten (Aktion `anzeige`) in einer Aufgabe mit Eingaben, einem grünen, einem orangen Feld, Hilfe Stufe 2: danach `t.vals`, `t.st`, aktives Feld, `hintStage`, `hintsUsed`, `stufe2Bezahlt`, `errors`, Bänder und durchgestrichene Werte gleich; nur Zeichen im HTML anders. Erwartet: ja.
- T-36.18.4 `anzeigeSatz(t, "otter")` = «Jetzt mit Otter-Bildern. Deine Antworten bleiben.»; `"formen"` = «Jetzt mit Formen. Deine Antworten bleiben.»; gelöste Aufgabe → `null`. Erwartet: genau so.
- T-36.18.5 `ui.ts`: Zeichenwahl im Auftrag bei offenem Fenster `inert` (Text-Probe wie bei der Leiste); `t.anzeige` wird nur beim Zeichnen des Spiels aus `S.anzeige` gesetzt, nicht in `checkHtml`. Erwartet: ja.
- T-36.18.6 Umschalten speichert über `anzeigeWaehlen(stand, "S", wert)`; ungültiger Wert (`"blau"`) ändert nichts. Erwartet: ja.
- T-36.18.7 Folgeaufgaben der Einheit und eine neue Einheit zeigen die gemerkte Wahl. Erwartet: ja.

**AK-36.19 Zeichen und Farben**
- T-36.19.1 Tokens `--sd-*` aus dem Detail-Design in `:root`; keiner der Zeichen-Tokens ist gleich oder nahe `--orange`, `--orange-l`, `--green`/`--gruen` (Farbton-Abstand im Test mit Schwelle, die UX festlegt; Vorschlag: kein Ton zwischen 15° und 45° und zwischen 90° und 160° mit Sättigung über 40 %). Erwartet: ja.
- T-36.19.2 Kontrast des Zeichenrands mindestens 4,7 : 1 auf `--given`, Weiss, grüner und oranger Feldfläche (rechnet der Test aus den Token-Werten). Erwartet: ja.
- T-36.19.3 `sudoku.ts`, `sudoku-ui.ts`, `sudoku-vorlagen.ts`: kein `#`-Farbwert, kein `rgb(`, keine `px`-Werte ausser in SVG-Koordinaten; Design-Wächter grün. Erwartet: ja.
- T-36.19.4 Paarweise verschiedene Form: Die SVG-Pfade der vier Formen und der vier Otter-Bilder sind verschieden (kein Zeichen nur über Farbe). Erwartet: ja.
- T-36.19.5 Aktiver Ring nutzt `--sd-aktiv` (teal), nicht `--orange`. Erwartet: ja.

**AK-36.20 Leiste mit 3, 4 oder 6 Zeichen**
- T-36.20.1 `tasten(t)` für 1a (3), 1c (4), 3c (6): Werte 1 bis n, Inhalt SVG bzw. Ziffer, Name des Zeichens; `leisteHtml(…, tasten)` mit Klasse `zeichen-3/4/6`, je Taste `data-act="key" data-d="<Wert>"`, `aria-label` = Name, Löschen, ← →, Hilfe, Prüfen; keine Tasten 0, 7 bis 9; kein Werkzeug. Erwartet: ja.
- T-36.20.2 CSS: Für jede Klasse `zeichen-N` gibt es `grid-template-areas` in jedem Layout-Block der Leiste (iPad quer und Desktop seitlich, iPad hoch, iPhone ohne ←). Erwartet: ja.
- T-36.20.3 Prüfmodus: `ui.ts` holt die Tasten für die aktive Aufgabe über `ansicht(t.type)?.tasten?.(t)`; im Prüfmodus sind es Formen bzw. Zahlen der Station. Erwartet: ja.
- T-36.20.4 Kleine Ziffer der Taste als eigenes Element, sichtbar nur in `@media (hover:hover)`. Erwartet: ja.
- T-36.20.5 Siehe T-36.8.4 (andere Spiele bytegleich). Erwartet: ja.

**AK-36.21 Gelöst, Einheit, Aufstieg, Flussfahrt**
- T-36.21.1 `geloestSatz` je Zeichenart wörtlich (Formen, Zahlen ohne Kästchen, mit Kästchen, siehe AK-36.21); `nachLoesenMs` 0; `fensterZeile` leer. Erwartet: ja.
- T-36.21.2 Einheit 5 Aufgaben; Aufstieg 1a → 1b nach 5 gelöst und 4 von 5 sicher; 3c bleibt; «Automatisch weiterkommen» aus → kein Aufstieg. Erwartet: ja.
- T-36.21.3 Angebot «Leichtere Aufgabe»: 2a → 1c (Formen, mit Zeichenwahl), 3a → 2d, 1a bleibt 1a. Erwartet: ja.
- T-36.21.4 `fluss.offen = "S"` wird gespeichert und geladen; «Noch 5 Aufgaben» startet S. Erwartet: ja.
- T-36.21.5 Startsätze wörtlich (Detail-Design, ersetzt durch «UX: Klärungen vor dem Bau», Variante A, bestätigt von der Pädagogin). k = 0: 1a «In jeder Zeile fehlt ein Zeichen. Welches?»; 1b «Jetzt sind es 4 Zeichen. Schau in jede Zeile und jede Spalte.»; 1c «Schau Zeile und Spalte zusammen an. Dann weisst du es.»; 2a «Jetzt mit Zahlen. Die Regel bleibt gleich.»; 2b «Mehr Lücken! Fang dort an, wo schon viele Zahlen stehen.»; 2c «Neu: die dicken Linien. Auch im Kästchen steht jede Zahl einmal.»; 2d «Nur wenige Zahlen sind da. Du schaffst das!»; 3a «Jetzt bis 6. Fang dort an, wo fast alles voll ist.»; 3b «Neu: Wo kann eine Zahl noch hin? Manchmal passt sie nur an einen Platz.»; 3c «Ein grosses Rätsel. Nimm dir Zeit.». k = 1 / k = 2: Formen (1a bis 1c) «Tippe ein leeres Feld an. Dann tippe auf ein Zeichen.» / bei Formen «Magst du lieber Otter-Bilder? Tippe oben auf den Fisch.», bei Otter «Magst du lieber Formen? Tippe oben auf den Kreis.» (Wahl beim Start der Aufgabe); Zahlen ohne Kästchen (2a, 2b) «Fang dort an, wo schon viele Zahlen stehen.» / «Schau Zeile und Spalte zusammen an.»; mit Kästchen (2c bis 3c) «Schau auch in die Kästchen. Wo stehen schon viele Zahlen?» / «Zeile, Spalte, Kästchen: Jede Zahl einmal.». Deterministisch. Erwartet: genau so.

**AK-36.22 Pfad**
- T-36.22.1 `flussPfad("S")` und `klassenLage("S")`: 3 / 4 / 3, keine leere Klasse; `pfadHtml` mit 10 Stationen, «Station 1 von 10». Erwartet: ja.
- T-36.22.2 Pfade von M, R, H, K, U, Z gleich wie auf der Basis (feste Werte im Test). Erwartet: gleich.

**AK-36.23 Startseite**
- T-36.23.1 `SPIELE[6]` = `{ id: "S", name: "Otter-Sudoku", satz: "Jedes Zeichen einmal pro Reihe.", pfad: true, seit: 6, artikel: "das", anzeigen: ["formen", "otter"] }`; `NEUESTER_STAND` = 6. Erwartet: ja.
- T-36.23.2 `neuSatz(5)` = «Neu: das Otter-Sudoku!»; `neuSatz(4)` = «Neu: das Zauberquadrat und das Otter-Sudoku!»; `neuSatz(6)` = «». Erwartet: genau so.
- T-36.23.3 Neues Kind: `hinweise.spiele` = 6, kein Satz; einmal gezeigt → 6 gespeichert. Erwartet: ja.
- T-36.23.4 Kartenbild nur mit den erlaubten Klassen, `aria-hidden`, ohne feste Farbe. Erwartet: ja.

**AK-36.24 Elternseite** (Text-Probe von `ui.ts` und, wo möglich, erzeugtes HTML)
- T-36.24.1 Fehlertabelle: Kopf «Station, Aufgaben, Zehnerfehler, Knapp daneben, Zahlendreher, Andere, Doppelt»; Zeile «Otter-Sudoku k» je Station mit Ergebnissen (k = Nummer in `STATIONS.S`, wie bei allen Spielen); bei anderen Spielen Spalte Doppelt = 0. Erwartet: ja.
- T-36.24.2 `ERR_LABEL.doppelt` = ["Doppelt", "Im Otter-Sudoku steht ein Zeichen in einer Zeile, Spalte oder einem Kästchen zweimal. Gezählt werden nur echte Doppel, keine Folgefehler."]. Erwartet: wörtlich.
- T-36.24.3 Empfehlung bei `doppelt` am häufigsten: «Doppelte Zeichen im Otter-Sudoku: Vor dem Prüfen jede Zeile und Spalte mit dem Finger abfahren lassen und fragen: Steht ein Zeichen zweimal? Hilfe 2 zeigt, welche Zeichen dort schon stehen.» (nicht der Satz «Gemischte Fehler …»). Erwartet: wörtlich.
- T-36.24.4 Kachel «Sudokus gelöst» mit `stats.solved.S`; Station setzen bietet 1a bis 3c. Erwartet: ja.

**AK-36.25 Speicher**
- T-36.25.1 Leerer Speicher: S bei 1a, `stats.solved.S` 0, `stats.errors.doppelt` 0, `anzeige` leer, `anzeigeVon(stand, "S")` = «formen». Erwartet: ja.
- T-36.25.2 Feste Probe: echter v3-Stand von der Basis e55a9d4 als JSON-Text im Test (mit M, R, H, K, U, Z, Fischen, Futter, `fluss` mit `kindTempo` und `offen`, `muschel` mit Zählern, `hinweise.spiele` 5, Ergebnissen mit `errs`; ohne `S`, `anzeige`, `doppelt`). Laden: alle Felder gleich, S bei 1a, `doppelt` 0, Formen; danach sieht das Kind einmal «Neu: das Otter-Sudoku!». Erwartet: kein Feld verloren.
- T-36.25.3 v3 ohne H, K, U, Z, S; v2; v1: laden wie heute, dazu S bei 1a; `migrateV1` setzt nur M und R. Erwartet: bestehende Tests grün.
- T-36.25.4 Rundreise: Stand mit S (2d, Ergebnisse mit `errs.doppelt`, `stats.solved.S` 9, `stats.errors.doppelt` 4, `anzeige.S = "otter"`, `fluss.offen = "S"`) speichern und laden. Erwartet: identisch.
- T-36.25.5 Kaputt: `anzeige` = `"blau"`, `7`, `[]`, `null`, `{ S: "blau" }`, `{ S: 3 }`, `{ X: "otter" }`; `S` als Zahl, Text, Liste; Station «1d», «4a»; `doppelt` negativ, Text, `NaN`. Erwartet: Formen bzw. bereinigt (unbekanntes Spiel fällt weg), Rest bleibt, kein Absturz.
- T-36.25.6 `localStorage` fehlt, wirft bei `getItem`/`setItem`, enthält kein JSON: App startet, Sudoku spielbar, Umschalten wirkt bis zum Neuladen, keine Ausnahme nach aussen. Erwartet: ja.
- T-36.25.7 Gespeichertes JSON enthält nichts vom Gitter (`sudoku`, `sol`, Vorlagen, Hilfe-Zustand, `anzeige` an Aufgaben); alte Schlüssel (`zahlenotter.v2`, v1) Byte für Byte unverändert. Erwartet: ja.
- T-36.25.8 `UiZustand`/`zustandAus` und das Laden in `ui.ts` führen `anzeige` mit (Text-Probe). Erwartet: ja.

**AK-36.26 Zurücksetzen**
- T-36.26.1 `zuruecksetzen` eines Stands mit `anzeige.S = "otter"`, `adaptive: false`, `fluss.tempo = "normal"`, `baseUrl` gesetzt: `anzeige` leer (Formen); `adaptive`, `fluss.tempo`, `baseUrl` bleiben; `fluss.kindTempo` leer wie bisher. Erwartet: ja.
- T-36.26.2 `reset2` in `ui.ts` setzt `S.anzeige` aus dem neuen Stand (Text-Probe), damit Formen sofort gilt. Erwartet: ja.

**AK-36.27 Papierblatt**
- T-36.27.1 `blattAnzahlFuer`: 3×3 → 6, 4×4 → 4, 6×6 → 2; `makeSheet("S1A-…")` 6 Gitter aus 1a, `S1-…` 4 aus 1c, `S3-…` 2 aus 3c. Erwartet: ja.
- T-36.27.2 Blatt-HTML 1c mit einem Stand `anzeige.S = "otter"`: nur Formen (keine Otter-SVG), schwarz umrandet und hell gefüllt, ohne Farbe ausser der Lösung. Erwartet: ja.
- T-36.27.3 Anleitung und Fuss wörtlich (UX, Befund 8). Formen (1a, 1b, 1c): «Male in jedes leere Feld das Zeichen, das fehlt. Jedes Zeichen einmal in jeder Zeile und Spalte.» Zahlen ohne Kästchen (2a, 2b): «Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile und Spalte.» Mit Kästchen (2c, 2d, 3a, 3b, 3c): «Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile, Spalte und jedem Kästchen. Die dicken Linien zeigen die Kästchen.» Fuss ohne Kästchen (1a bis 2b): «Fertig? Schau jede Zeile und Spalte nochmals an!»; mit Kästchen (2c bis 3c): «Fertig? Schau jede Zeile, Spalte und jedes Kästchen nochmals an!». Kein «Schreib» ohne e. Erwartet: genau so, je Station.
- T-36.27.4 Zeichenzeile: 1a «Diese Zeichen gibt es:» mit Kreis, Dreieck, Quadrat; 1b, 1c dazu Kreuz; je Zeichen das SVG der Form wie im Gitter (schwarz umrandet, hell gefüllt), daneben der Name; keine Unicode-Formen (○ △ □ ✕) und keine Otter-SVG, auch bei `anzeige.S = "otter"`. 2a bis 2d «Diese Zahlen gibt es: 1 2 3 4»; 3a bis 3c «Diese Zahlen gibt es: 1 2 3 4 5 6». Erwartet: genau so.
- T-36.27.5 Lösung blau (`--blatt-loesung`) nur in den Lücken; Kästchengrenzen dicker als die feinen Linien; Feldmasse aus Tokens (20 / 18 / 15 mm). Erwartet: ja.
- T-36.27.6 Bildschirm «Papierblatt»: Wahl Otter-Sudoku mit Stufe 1 bis 3; die Zeile `case "genSheet": …` unverändert (Test in `blatt.test.ts`). Erwartet: ja.

**AK-36.28 Prüfmodus, Code und QR**
- T-36.28.1 QR-Inhalt = Adresse mit dem Code; `parseCode` des Codes ergibt dasselbe Blatt wie `makeSheet`. Erwartet: ja.
- T-36.28.2 `checkHtml` für ein 1c-Blatt bei `S.anzeige.S = "otter"`: Brett und Leiste mit Formen, kein `bannerZusatz` (keine Zeichenwahl). Erwartet: ja.
- T-36.28.3 «Alles prüfen»: alles richtig → grün; ein Doppel → orange, gezählt nach AK-36.13; keine Hilfe-Knöpfe. Erwartet: ja.

**AK-36.29 bis AK-36.31 (Unit-Ebene)**
- T-36.29.1 `.spiel-s` steht am Ende der bestehenden Selektorlisten des Querrasters (kein neuer Block); die Zahl der `:has(#app>…)`-Regeln bleibt 5. Erwartet: ja.
- T-36.29.2 Formeln der Feldgrösse mit `--sd-min` (= `--touch`), `--sd-max-3/4/6`, `--sd-reserve-quer/-hoch`. Erwartet: ja.
- T-36.30.1 Alle Sätze der Ansicht (Banner, Start, Eingabe, Befund, Hilfe, Umschalten, gelöst, Blatt): höchstens 2 Sätze je Meldung (nach «falsch» gezählt ohne «Fast!» am Anfang, mit dem Zusatz höchstens 3); Zahlen als Ziffern; keine Wörter «schnell», «Zeit», «Rekord», «verlierst», «Fehler» in Sätzen an das Kind. Ausnahmen nur wörtlich benannt im Test, schon bekannt: 3c «Ein grosses Rätsel. Nimm dir Zeit.» (beruhigend, kein Zeitdruck) und die Blatt-Anleitung mit Kästchen (3 Sätze, auf Papier für Eltern und Kind, wie die Uhr 3d). Erwartet: ja.
- T-36.30.2 Startsätze ohne Versprechen (Befund 1 bis 3, Variante A, kein Filter im Vorlagen-Skript): Für jede Station, k = 0, 1, 2 und beide Zeichenwahlen ist der Startsatz einer der Sätze aus T-36.21.5. Keiner enthält die alten Wortlaute («Such eine Zeile mit nur 1 Lücke», «wo nur 1 Zahl fehlt», «Such eine Zeile, in der nur 1 Zahl fehlt», «Such ein Kästchen, in dem nur 1 Zahl fehlt», «Wo kann die 1 in dieser Zeile», «Dann wähle unten ein Zeichen») und keiner die Muster «nur 1», «die 1», «dieser Zeile», «dieser Spalte», «diesem Kästchen». Satz zur Zeichenwahl: bei Formen nie «Tippe oben auf den Kreis», bei Otter nie «Tippe oben auf den Fisch»; nach dem Umschalten ersetzt `anzeigeSatz` den Satz (T-36.18.4). 1a «In jeder Zeile fehlt ein Zeichen» ist durch T-36.4.3 gedeckt, 3b «Manchmal passt sie nur an einen Platz» durch «C nötig» (T-36.3.3). Erwartet: ja.
- T-36.30.3 Brett-HTML: `role="grid"`, `aria-label="Rätsel 4 mal 4"`; Vorlesetexte der Felder wie in AK-36.30 (leer, vorgegeben, richtig, stimmt noch nicht), mit Formen- bzw. Otter-Namen; Blase `role="status"` (bestehender Test bleibt). Erwartet: ja.
- T-36.31.1 Wächter in `kiosk.test.ts`: S hat `LOGIK` und `ANSICHT`; `ui.ts` ohne `"S"` und ohne `/\bS:/`; `sudoku.ts` importiert aus `logic.ts` nur Typen; `logic.ts` importiert kein `sudoku-ui`; `sudoku-ui.ts` importiert kein `muschel-ui`. Erwartet: grün.
- T-36.31.2 Der Pull Request enthält kein `.skip`, `.only`, `.todo`, `xit` und keine gelöschten Testfälle (Durchsicht des Diffs). Erwartet: keine.

## (b) Browserprüfungen (Playwright, nur in der Sitzung, nach dem Bau)

Fenstergrössen: **iPad quer** 1180 × 820, 1180 × 740, 1180 × 700, 1180 × 680, 1024 × 768; **iPad hoch** 820 × 1180, 820 × 1080, 768 × 1024; **Desktop** 1366 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 (über 1000 px hoch, einspaltig); **iPhone** 390 × 844, 390 × 664 (Safari-Leisten), 360 × 740. Touch-Emulation auf iPad und iPhone. iPad zuerst. Aufgaben über feste Codes, die ich nach dem Bau suche und im Bericht nenne. Bilder je Prüfung im Bericht.

- B-36.1 Startseite auf allen Grössen: 7 Karten, «Otter-Sudoku» nach dem Zauberquadrat, kein waagrechter Scrollbalken; «Los geht’s» öffnet 1a bei neuem Kind; «Pfad ansehen» zeigt 3 / 4 / 3 Stationen.
- B-36.2 Satz «Neu»: Stand mit `hinweise.spiele = 5` → einmal «Neu: das Otter-Sudoku!», nach dem Neuladen weg; neues Kind → kein Satz.
- B-36.3 Pfad: Flaggen, Fluss, «Station 1 von 10»; Pfade der anderen Spiele im Bildvergleich gegen die Basis ohne Unterschied.
- B-36.4 Spielbildschirm je Station (alle aus `STATIONS.S`) auf allen Grössen: Feldkante mit `boundingBox` gemessen und gegen die Tabelle des Detail-Designs berichtet (Richtwert, Abweichung beurteilt UX, kein «nicht bestanden» allein deswegen); kein Feld unter 54 px; alle Felder, Tasten, Knöpfe der Zeichenwahl mindestens 48 px; kein Element mit `right > innerWidth` oder `left < 0`; Formen etwa 68 % der Feldkante, Ziffern etwa die halbe Höhe.
- B-36.5 Lage: iPad quer und Desktop bis 1000 px hoch zweispaltig (Gitter links über die volle Höhe, rechts Plitsch, Code-Zeile, Leiste); iPad hoch und Desktop 1920 × 1080 einspaltig mit Leiste unten über die ganze Breite (Tasten 72 px hoch); iPhone Leiste fest unten (Tasten 56 px). Am iPad hoch und quer (alle Fenster oben, auch 768 × 1024) `scrollHeight − innerHeight` = 0 beim Start in jeder Station, besonders 3c; am Desktop gemessen und berichtet; Gitter und Plitsch nie unter der Leiste (Rechtecke überschneiden sich nicht). iPhone 390 × 664: Rollen um etwa 170 px wird gemessen und berichtet (von UX in Kauf genommen), das aktive Feld wird über die Leiste geholt.
- B-36.6 Leiste: je Gerät mit 3, 4 und 6 Zeichen die zwei Reihen wie im Detail-Design (Reihenfolge der Tasten aus den Rechtecken), iPhone ohne ←; Tastenbreite iPad quer etwa 82 / 67 / 57 px. Die Leiste von Mauer, Kiosk, Uhr, Zauberquadrat im Bildvergleich gegen die Basis ohne Unterschied (iPad quer, iPad hoch, iPhone).
- B-36.7 Ablauf 1c mit Formen über die Oberfläche: Felder antippen, Zeichen tippen, «Prüfen» mit einem Doppel → Feld orange mit gestricheltem Rand (berechnete Farbe = `--orange`/`--orange-l`, kein Rotton), Rest grün mit Haken, Band um die Linie, Satz von Plitsch, Fokus auf dem Feld. Folgefehler wie E1 über einen passenden Code: Zähler der Hilfepunkte/Fehler und Sterne am Ende entsprechend «nur echte Doppel».
- B-36.8 Kind-Sicht: Prüfen mit leerem Feld → Satz, nichts orange; Zeichen ersetzen; Löschen über Leiste, Rücktaste und Entf; Tipp auf ein Zeichen ohne aktives Feld → Satz; **schnelles Tippen** (10 Tasten der Leiste in 300 ms) → genau ein Zeichen im Feld (das letzte), kein Sprung, kein Fehler; **Doppeltippen** auf «Prüfen» zählt einmal; **Abbruch mittendrin** (Zurück, wieder «Los geht’s») → keine kaputte Anzeige, fertige Aufgaben gezählt; falsches Zeichen korrigieren → Orange und Band weg.
- B-36.9 Hilfen über die Oberfläche (1c, 2c, 3b): Stufe 1 Band sichtbar auch über grünen Feldern, Feld pulsiert dreimal; Stufe 2 durchgestrichene Tasten (schräger Strich, blass, antippbar); Aufdecken deckt das gezeigte Feld auf; Schild am Knopf («gratis» / «1 Hilfepunkt») je Klasse; mit `prefers-reduced-motion: reduce` kein Pulsieren (`getAnimations()` leer).
- B-36.10 Zeichenwahl: nur in 1a bis 1c, rechts im Auftrag; Umschalten mitten in einer Aufgabe mit grünen, orangen Feldern und Hilfe 2 → nur die Zeichen wechseln (Bildvergleich der Lage ± 1 px), Satz von Plitsch; nächste Aufgabe mit k = 2 zeigt den Satz zur Zeichenwahl passend zur Wahl («… auf den Kreis» bei Otter); gelöste Aufgabe → kein Satz; bei offenem Sterne-Fenster nicht antippbar; nach dem Neuladen bleibt Otter; iPhone nur Bilder; Grösse mindestens 48 × 48 px; Abstand zu «Prüfen» gemessen.
- B-36.11 Desktop-Tastatur: 1 bis n setzen, 0 und höhere Ziffern ohne Wirkung; Rücktaste und Entf löschen; Tab und → / ← in Leserichtung; ↑/↓ wie T-36.11.2 bis T-36.11.5 mit der echten Lage (4×4 mit Kästchen, 6×6), Seite rollt nicht; Enter prüft, im Fenster Enter = Weiter; bei offenem Fenster und im Codefeld ohne Wirkung; im Codefeld löscht Entf das Zeichen rechts vom Cursor wie gewohnt; Fokusring auf Hilfe und Prüfen sichtbar.
- B-36.12 **Entf in allen Spielen:** in Mauer, Reihe, Puzzle, Kiosk, Uhr, Zauberquadrat und Sudoku je ein Feld füllen und mit Entf löschen (im Spiel und im Prüfmodus); in Flussfahrt und Muschelsuche Entf drücken → keine Wirkung, keine Ausnahme in der Konsole.
- B-36.13 Hochformat ↔ Querformat während einer Aufgabe (auch mit Hilfe 2, orangem Feld, Otter-Bildern): Eingaben, aktives Feld, Bänder, Durchstreichen bleiben; Leiste springt von unten nach rechts; nichts ragt hinaus.
- B-36.14 Nicht nur Farbe: Bild mit `filter: grayscale(1)` und mit einer Simulation Rot-Grün-Schwäche (Deuteranopie-Filter): alle Formen und Otter-Bilder unterscheidbar; leer, vorgegeben, grün, orange und aktiv unterscheidbar (Haken, Strichelung, Ring).
- B-36.15 Speicher im Browser: mit vorgeladener Probe von der Basis starten → Fische, Futter, Stationen und Muschel-Zähler gleich, Sudoku bei 1a, Formen, Satz «Neu»; `localStorage`, das wirft (Init-Skript) → App startet, Sudoku spielbar, Umschalten wirkt; «kaputt» unter dem v3-Schlüssel → App startet; Otter wählen, «Fortschritt zurücksetzen» → Sudoku sofort mit Formen (ohne Neuladen), Tempo und «Automatisch weiterkommen» unverändert.
- B-36.16 **Druckvorschau** (`emulateMedia print`, A4) für jede Station mit und ohne Lösung, dabei Zeichenwahl auf Otter: genau 1 Seite (PDF-Seitenzahl), 6 / 4 / 2 Gitter, Feldkante 20 / 18 / 15 mm (± 0,5 mm), nichts über den Rand, keine Knöpfe, nur Formen (auch in der Zeichenzeile), Anleitung, Zeichenzeile und Fuss je Station wie T-36.27.3 und T-36.27.4, schwarz-weiss ausser der blauen Lösung, Kästchengrenzen dick. PDFs für die Handprüfung ablegen.
- B-36.17 **Code und QR:** Code vom Blatt in «Blatt prüfen» eingeben und Adresse `…/#S1-…`, `…/#S2D-…`, `…/#S3-…` direkt öffnen → dieselben Rätsel in derselben Reihenfolge; QR aus dem Bild dekodiert = Adresse mit dem Code. `…/#S1D-K7P2Q` → Meldung wie bei anderen ungültigen Codes. Alte Adressen `…/#M2-…`, `…/#Z2-…` wie vorher.
- B-36.18 Prüfmodus (iPad hoch, iPad quer, Desktop, iPhone) mit 1c-Blatt bei gewählten Otter-Bildern: Brett und Leiste mit Formen, keine Zeichenwahl; Eingabe, ↑/↓ zwischen Gittern, «Alles prüfen» mit einem Doppel richtig gewertet, keine Hilfen; beim Scrollen trifft jede Taste der klebenden Leiste sich selbst (`elementFromPoint`, wie B-31.26), auch mit 6 Zeichen.
- B-36.19 Elternseite: Kachel «Sudokus gelöst», Fehlertabelle mit Spalte «Doppelt» ohne waagrechten Überlauf am iPad hoch und iPhone, Zeile «Doppelt» unter «Fehlerarten», Empfehlung bei vielen Doppeln, Station setzen 1a bis 3c.
- B-36.20 Vorlesen (Accessibility-Snapshot): Gitter «Rätsel 4 mal 4», Felder mit Zeile, Spalte und Zustand, Tasten mit Namen, durchgestrichene Tasten «…, gibt es hier schon», Zeichenwahl als Gruppe mit `aria-pressed`; nach «Prüfen» steht der neue Satz in der Live-Region.
- B-36.21 Bestehendes: Mauer, Reihe, Puzzle, Kiosk, Uhr, Zauberquadrat je eine Aufgabe durchspielen; nach einer Sudoku-Einheit öffnet die Flussfahrt bzw. die Wahl des Otter-Spiels; «Noch 5 Aufgaben» startet das Sudoku; Muschelsuche läuft.
- B-36.22 Ende der Einheit: Sterne-Fenster sofort nach dem Lösen (innert 0,3 s), genau ein Fenster; Chip «Neue Station: Vier Zeichen» beim Aufstieg 1a → 1b; erste Aufgabe der neuen Station mit dem Startsatz k = 0.

## (c) Handprüfungen (offen, nicht automatisch prüfbar)

- H-36.1 Echtes iPad hoch und quer, auch mit Safari-Leisten: Felder (3×3 bis 6×6) und Tasten mit dem Finger treffen, kein Zoomen beim Doppeltippen, Leiste im Querformat ganz erreichbar.
- H-36.2 Erkennbarkeit der Zeichen am iPad und iPhone (Felder 54 bis 120 px, Tasten etwa 36 bis 47 px Bild): Verwechselt das Kind Stein und Muschel, Kreis und Fisch? Sehen die Formen auch bei heller Umgebung verschieden aus?
- H-36.3 Findet das Kind die Zeichenwahl, und tippt es sie mitten im Rätsel aus Versehen an?
- H-36.4 Dauer einer 6×6-Aufgabe (3c) mit dem Kind (über etwa 5 Minuten wäre die Einheit zu lang).
- H-36.5 Sprung 3a → 3b mit dem Kind (Zeichen von Überforderung nach der Pädagogin: mehr als zwei Hilfen je Aufgabe oder ab der zweiten falschen Prüfung derselben Aufgabe).
- H-36.6 Erkennt das Kind das gelbe Band als «hier schauen»? Versteht es die durchgestrichenen Tasten?
- H-36.7 Merkt das Kind beim Wechsel 1c → 2a, dass Formen und Zahlen dieselbe Regel haben? Versteht es die Namen «Viele Lücken» und «Wo kann es hin?» auf dem Pfad?
- H-36.8 Drehen des echten iPads mitten in der Aufgabe.
- H-36.9 iPhone mit Safari-Leisten: liegen aktives Feld und Plitsch nach dem Rollen richtig?
- H-36.10 Druck aus Safari (iPad) und Chrome (Desktop): eine Seite, das Kind kann die Formen in 20 / 18 mm grossen Feldern zeichnen, 6×6 mit 15 mm gross genug zum Schreiben; QR mit dem iPhone lesbar und führt zum selben Blatt.
- H-36.11 Externe Tastatur am iPad und Mac: ↑/↓, Tab, Enter, Entf (am Mac fn + ⌫).
- H-36.12 iPad-Skalierung (Textgrösse, Zoom) und Home-Leiste: nichts verdeckt.
- H-36.13 VoiceOver am iPad: Gitter, Felder, Tasten und Zeichenwahl verständlich vorgelesen.
- H-36.14 Orange: Ist neben dem orangen Knopf «Prüfen» das orange Fehlerfeld eindeutig (bekannte Unschärfe, Ticket #34)?
- H-36.15 Versteht das Kind die neuen Startsätze ohne Erklärung, besonders «Fang dort an, wo schon viele Zahlen stehen.» (1b, 2a, 2b) und 3b «Neu: Wo kann eine Zahl noch hin? …»? Tippt es in 1b oder 2b lange nichts (Annahme der Pädagogin, nur beobachten)?

## (d) Bewusst geänderte bestehende Tests (sonst nichts)

Erlaubt, jeweils mit Kommentar «Ticket 36» und gleichem Verhalten für die bisherigen Spiele:
- `tests/kiosk.test.ts`: `NEUESTER_STAND` 5 → 6 (Z. 760); `PFAD_SPIELE` + `"S"` (Z. 761); Schlüssel von `emptyStats().errors` + `"doppelt"` (Z. 374).
- `tests/puzzle.test.ts`: `NEUESTER_STAND` (Z. 748), `PFAD_SPIELE` (Z. 774), `ZO.TYPEN` (Z. 792).
- `tests/uhr.test.ts`: `NEUESTER_STAND`, `PFAD_SPIELE`, `ZO.TYPEN` (Z. 914 bis 916).
- `tests/zauber.test.ts`: `NEUESTER_STAND` (Z. 1043), `emptyState().hinweise.spiele` 5 → 6 (Z. 1053), Schlüssel von `emptyStats().errors` (Z. 689).
- `tests/start.test.ts`: Ids von `SPIELE` + `"S"` (Z. 68).
- `tests/leiste.test.ts`: die wörtlichen Selektorlisten `:has(#app>.spiel-k,#app>.spiel-z,#app>.spiel-m,#app>.spiel-h)` (Z. 223, 224) und `.spiel-k>.leiste,.spiel-z>.leiste,.spiel-m>.leiste,.spiel-h>.leiste{` (Z. 421) bekommen `.spiel-s` am Ende; die Zahl 5 der `:has(#app>…)`-Regeln (Z. 428) bleibt.
- Tests, die die Spalten der Fehlertabelle oder die Tastatur-Zeile mit `Backspace` wörtlich festhalten, falls es solche gibt (heute keine gefunden): nur um `Doppelt` bzw. `Delete` ergänzt.

Nicht erlaubt: Änderungen an Fingerabdruck-Konstanten anderer Spiele, an `VORHER`/`VORHER_31`, an `prototype-gleich.test.ts`, an den Muschel- und Flussfahrt-Fingerabdrücken; jedes `.skip`.

## Befunde vor dem Bau

Stand nach den Klärungen vom 24. Dezember 2026 (Ticket #36).

1. **Startsätze versprechen, was der Generator nicht sichert.** *Erledigt:* Variante A (UX, bestätigt von der Pädagogin): neue Wortlaute ohne Aussage über eine bestimmte Zeile, Spalte, Lücke oder Zahl; kein Filter im Vorlagen-Skript, kein `startC` (`docs/architektur.md`, «Klärungen vor dem Bau»). Geprüft mit T-36.21.5 und T-36.30.2.
2. **Satz zur Zeichenwahl auch bei gewählten Otter-Bildern.** *Erledigt:* Satz je Wahl beim Start der Aufgabe (UX, Befund 2); dazu «Tippe ein leeres Feld an. Dann tippe auf ein Zeichen.», weil die Leiste am iPad quer und Desktop rechts steht. T-36.21.5, T-36.30.2, B-36.10.
3. **Startsatz 3b.** *Erledigt:* «Neu: Wo kann eine Zahl noch hin? Manchmal passt sie nur an einen Platz.» (UX, bestätigt von der Pädagogin), gedeckt durch «C nötig». T-36.21.5, T-36.30.2.
4. **Kosten von Hilfe 2 ab Klasse 2.** *Erledigt:* einmal je Aufgabe (Michael, 24.12.), `stufe2Bezahlt` (Architekt). T-36.16.2, T-36.16.4, T-36.16.5.
5. **Reihenfolge der Einheiten.** *Erledigt:* Zeile vor Spalte vor Kästchen bestätigt (Architekt). T-36.14.2, T-36.15.2.
6. **Feldwahl der Hilfe.** *Erledigt:* aktives Feld (leer oder getippt), sonst leere vor getippten, darin A vor B vor C, dann Leserichtung; `hilfeFeld` rein (Architekt). T-36.15.5, T-36.15.10 bis T-36.15.12.
7. **Hilfeangebot.** *Erledigt:* «ab der zweiten falschen Prüfung derselben Aufgabe» (Pädagogin bestätigt). T-36.14.4, T-36.14.5.
8. **Texte auf dem Blatt.** *Erledigt:* Anleitung («Schreibe»), Zeichen- bzw. Zahlenzeile und Fuss je Blattart (UX, Befund 8). T-36.27.3, T-36.27.4, B-36.16.
9. **Feldgrössen.** *Erledigt:* Tabelle ist Richtwert; fest sind Feld ab 54 px, Touch ab 48 px, am iPad (auch 768 × 1024) kein Rollen beim Start, Gitter und Plitsch nie unter der Leiste (UX). AK-36.29, B-36.4, B-36.5. Die Lückenränder (T-36.4.2) hängen weiter von den Vorlagen ab; ohne Filter gibt es eher mehr Auswahl.
10. **Zeichenwahl nicht per Tastatur erreichbar** (bewusst, UX): zur Kenntnis, unverändert.
11. **Muschel-Bild** im Sudoku: entscheidet UX, blockiert keinen Test, unverändert offen.
12. **«Prüfen» bleibt orange** neben orangen Fehlerfeldern (Ticket #34): H-36.14, unverändert.
13. **Rückfallsatz kaum erreichbar:** kein Mangel, T-36.14.6, unverändert.

**Neu beim Nachführen (kein Hindernis für den Bau):**

14. **2b wiederholt sich:** k = 0 «Mehr Lücken! Fang dort an, wo schon viele Zahlen stehen.» und k = 1 «Fang dort an, wo schon viele Zahlen stehen.» folgen in 2b direkt aufeinander. Zur Kenntnis an UX und Pädagogin; geprüft wird der festgelegte Wortlaut.
15. **Wörter, die der Satztest sonst verbietet:** 3c «Nimm dir Zeit.» (seit dem Detail-Design) und die Blatt-Anleitung mit Kästchen mit 3 Sätzen. Beides ist gewollt und steht als wörtliche Ausnahme in T-36.30.1, damit der Test nicht still aufgeweicht wird.

## Frage an Michael

Keine offene. Frage 1 (Hilfe 2) ist entschieden: einmal je Aufgabe (24.12.).

**Zählung:** 31 Abnahmekriterien, 149 automatische Testfälle (4 neu: T-36.15.10 bis T-36.15.12, T-36.16.5), 22 Browserprüfungen, 15 Handprüfungen (neu H-36.15).

## Nach dem Bau (24. Dezember 2026, Stand 18be804)

Ergebnisse im Ticketkommentar «Tester: Prüfbericht». Feste Codes der Browserprüfung: `S1A-K7P2Q`, `S1B-K7P2Q`, `S1-K7P2Q`, `S2A-K7P2Q`, `S2B-K7P2Q`, `S2-K7P2Q`, `S2D-K7P2Q`, `S3A-K7P2Q`, `S3B-K7P2Q`, `S3-K7P2Q`. Zwei Lücken in den Testfällen, die beim Prüfen auffielen: T-36.20.4 prüft nur die CSS-Texte, nicht ob die Ziffer am Desktop wirklich sichtbar ist (Reihenfolge der Regeln); B-36.16 muss das 3×3-Blatt (1a) ausdrücklich drucken, weil «Papierblatt» nur die Standard-Stationen 1c, 2c, 3c anbietet.

## Nachprüfung (25. Dezember 2026, Stand 25e0a8b)

Ergebnisse im Ticketkommentar «Tester: Nachprüfung». Die zwei Lücken oben sind geschlossen: T-36.20.4 rechnet die Kaskade für `.taste-ziffer` nach (mit und ohne Maus), T-36.27.7 prüft die engeren Druckabstände nur für das 3×3-Blatt. Browserprüfung B-36.16 druckt alle 10 Stationen per Code (`S1A` bis `S3`, Seeds `K7P2Q` und `ZZZZZ`), mit und ohne Lösung, je 1 Seite A4.
