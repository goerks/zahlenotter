# Architektur

Stand: Ticket 13 (Plitschs Flussfahrt, Speicher Version 3; Nachbesserungen bis 3db7ce7), Ticket 5 (Hilfen nur auf Anfrage), Ticket 20 (Startbildschirm, Stand 87d3133) Ticket 17 (Hunderter-Puzzle, gemergt als 0e41259) Ticket 18 (Otter-Kiosk, gemergt als 70ad5ae), Ticket 24 (Pfeiltasten ↑/↓, gemergt als 2e74a78), Ticket 28 (Blätter ohne doppelte Aufgaben, gemergt als bd16445) Ticket 19 (Otter-Uhr, PR 30), Ticket 31 (Zauberquadrat, gemergt als b6dfefe) und Ticket 33 (Ziffernleiste, Zweig `feature/33-ziffernleiste`, PR 37, Stand 913807d). Diese Datei beschreibt, was im Code steht, nicht Pläne. Ausnahmen: der Abschnitt zu Ticket 38 war ein Entwurf vor dem Bau (freigegeben am 20. Dezember 2026; inzwischen mit PR 41 gemergt als e55a9d4, auf den Code noch nicht nachgeführt), und der Abschnitt zum Otter-Sudoku (Ticket 36) ist ein Entwurf vor dem Bau, abgeglichen mit `main` e55a9d4 am 24. Dezember 2026; beide sind so überschrieben.

## Module

| Datei | Inhalt |
|---|---|
| `src/logic.ts` | Zufall, Codes, Stationen, Liste `TYPEN` aller Aufgabentypen, Generator (Mustermauer und Reihenpfad, Weiche zum Puzzle), Etiketten, Prüfen, Hilfen, Sterne, `BLATT_ANZAHL`; reicht die Puzzle-Funktionen für `ui.ts` weiter (`ZO.…`). Seit Ticket 18 die Schnittstelle `SpielLogik` mit dem Register `LOGIK` (Kiosk, seit Ticket 19 auch Uhr, seit Ticket 31 Zauberquadrat) und den Eingängen `maxStellen`, `vorpruefung`, `befund`, `hilfeKosten`, `werkzeug`; seit Ticket 19 fragen `checkTask`, `applyHint` und `makeSheet` die freiwilligen Haken `richtig`, `fehlerArt`, `hilfeStufen`, `blattAnzahlFuer`, seit Ticket 31 `folgefehler`, `fokusNachFehler`, `aufgedeckt` und `applyHint(t, aktiv)`; `stufenVon`, `standardStation` darf `undefined` liefern (siehe «Spielmodul-Schnittstelle») |
| `src/kiosk.ts` | Otter-Kiosk, rein und getypt, ohne DOM: Geld-Tabelle `GELD`, Schreibweise `fmtBetrag`, `vorlesBetrag`, Stationen `KIOSK_DIMS`, Generator `genKiosk`, Etiketten, Eingabe und Prüfen (`maxStellen`, `vorpruefung`, `befund`), Hilfen, `blattStation`; `KIOSK_LOGIK` |
| `src/kiosk-ui.ts` | Otter-Kiosk, Darstellung als HTML-Text (ohne DOM): Münzen, Noten, Waren, Tresen, Band «Weg», Antwortfelder, Werkzeugknopf, Sätze, Blatt; `KIOSK_ANSICHT` |
| `src/uhr.ts` | Otter-Uhr (Ticket 19), rein und getypt, ohne DOM: Zeigerwinkel `zeigerWinkel`, Löser `leseUhr`, Zeigerabstand und Ausnahme, Stationen `UHR_DIMS`, alle gültigen Aufgaben `gueltigeAufgaben`, Generator `genUhr`, Schlüssel, Etiketten, Antwortregeln (`richtig`, `fehlerArt`, `vorpruefung`, `befund`), Hilfen in zwei Stufen, Werkzeug «Minuten zeigen», `blattStation`, `blattAnzahlFuer`, Vorlesetext; `UHR_LOGIK` |
| `src/uhr-ui.ts` | Otter-Uhr, Darstellung als HTML-Text (ohne DOM): Zifferblatt als SVG (`uhrSvg`), Zeiger, Minutenband, Hilfen in Gelb, Felder «Stunde : Minuten», zwei Uhren der Zeitspanne, Sätze mit Zahlen (`satz`), Blatt; `UHR_ANSICHT` |
| `src/zauber.ts` | Zauberquadrat (Ticket 31), rein und getypt, ohne DOM: Linien `LINIEN`/`LINIEN_T`, Formel `quadrat(c, a, b)`, `verschieden`, Stationen `ZAUBER_DIMS`, Listen `quadratListe`/`quadratAus` und `musterListe`, Generator `genZauber`, Löser `loeseZauber`, Etiketten, Eingabe (`maxStellen`, `vorpruefung`), Folgefehler (`folgeAnalyse`, `folgefehler`, `fokusNachFehler`), Befund `zauberBefund`, Hilfen in zwei Stufen (`waehleLinie`, `zauberHilfe`, `karteTeile`, `hilfeKosten`); `ZAUBER_LOGIK` |
| `src/zauber-ui.ts` | Zauberquadrat, Darstellung als HTML-Text (ohne DOM): Schild «Zaubersumme» (in 3c mit Eingabefeld), Raster mit reserviertem Rand, Linien-Bänder, Summen nach dem Lösen, Rechenkarte, Sätze mit Zahlen (`satz`), `geloestSatz`, `nachLoesenMs`, Blatt; `ZAUBER_ANSICHT` |
| `src/spielansicht.ts` | Schnittstelle `SpielAnsicht` (Darstellung je Spiel, HTML als Text), Register `ANSICHT` (K, U, Z), Liste `ALTE_WEICHEN` |
| `src/puzzle.ts` | Hunderter-Puzzle, rein und getypt, ohne DOM: Tafel (`TAFEL_START`, `zahl`), Formen und Varianten, Stationen (`PUZZLE_DIMS`), Generator `genPuzzle`, Löser `loesePuzzle`, `kanten`, Etiketten, Hilfen (Hilfe-Knopf, Pfeile), Tasten ↑/↓ (`nachbarSenkrecht`, `nachbarPuzzle`), Beschriftungen, kleine Tafel |
| `src/navigation.ts` | Pfeiltasten ↑/↓ für alle Spiele (Ticket 24), rein und getypt, ohne DOM: `FeldLage`, `feldSenkrecht` (siehe «Pfeiltasten ↑/↓») |
| `src/progress.ts` | Regeln fürs Weiterkommen: `sicher`, `aufstieg`, `angebotFaellig`, nächste und leichtere Station |
| `src/storage.ts` | Lokaler Speicher Version 3, Migrationskette v1 → v2 → v3, Ergänzung fehlender Spiele beim Laden, `load` und `save`; reine Funktionen für Futterkorb und Flussfahrt (`fischeVerdienen`, `fahrtOeffnen`, `fahrtBeginnt`, `abschnittGegessen`, `fahrtEnde`, `gezaehlt`, `tempoWirksam`, `zustandAus`, `zuruecksetzen`) |
| `src/pfad.ts` | Pfad: Zustand der Stationen, Zeilen je Klasse, Lage auf dem Spielbrett; seit Ticket 31 leere Zeilen (`flussPfad` überspringt sie, `klassenLage`) |
| `src/fluss.ts` | Flussfahrt, reine Spiel-Logik ohne DOM: Konstanten, Fahrplan aus Seed, Fahrt (`neueFahrt`, `tippen`, `schritt`, `pause`, `beenden`), Zählfrage, Fünferreihen |
| `src/fluss-ui.ts` | Flussfahrt, getypter Bildschirm: Zeichenfläche (Canvas 2D), Eingabe, Pause, Fenster, Sätze von Plitsch, Bewegung von Plitsch (`otterPose`, `wechselKurve`, `stossKurve`); `starteFluss(root, optionen)` |
| `src/spiele.ts` | Register der Spiele (getypt, nur Daten, kein DOM): `Spiel` (`id`, `name`, `satz`, `bild`, `pfad`, `seit`, `artikel`), `SPIELE` in fester Reihenfolge, `NEUESTER_STAND`, `PFAD_SPIELE`, `spielName(id)` |
| `src/start.ts` | Startseite, getypt, reine Funktionen, die HTML-Text liefern: `startHtml`, `spielKarte`, `geschenkText`, `geschenkAnteil`, `geschenkStufe`, `stationsAnteil`, `neuSatz`, `esc` (die einzige Fassung; `ui.ts` importiert sie); Konstanten `GESCHENK_STUFEN`, `GESCHENKE` |
| `src/leiste.ts` | Ziffernleiste (Ticket 33), getypt, ohne Importe und ohne DOM: `leisteHtml(knoepfe, zustand)` (ein HTML für alle Geräte, Lage nur über CSS), `SYMBOLE` (Löschen, ←, → als Inline-SVG), `ZIFFERN` (1 … 9, 0), reine Rechenregeln fürs Rollen `bereichFuer` und `rollWeg` (siehe «Ziffernleiste (Ticket 33)») |
| `src/copy.ts` | Kopieren in die Zwischenablage mit Notbehelf |
| `src/qr.ts` | QR-Encoder ohne Abhängigkeiten |
| `src/ui.ts` | Oberfläche (noch ungetypt) |

## Stationen

Jedes Spiel mit Pfad hat Stationen je Klasse: **Mustermauer 9** (1a, 1b, 2a bis 2d, 3a bis 3c), **Reihenpfad 10** (1a bis 1c, 2a bis 2c, 3a bis 3d), **Hunderter-Puzzle 8** (1a, 1b, 2a bis 2d, 3a, 3b; Standard 1b, 2d, 3b; Einzelheiten unter «Hunderter-Puzzle (Ticket 17)»), **Otter-Kiosk 10** (1a bis 1c, 2a bis 2c, 3a bis 3d; Standard 1c, 2c, 3d; Einzelheiten unter «Otter-Kiosk (Ticket 18)»), **Otter-Uhr 11** (1a bis 1d, 2a bis 2c, 3a bis 3d; Standard 1d, 2c, 3d; Einzelheiten unter «Otter-Uhr (Ticket 19)»), **Zauberquadrat 7** (2a bis 2d, 3a bis 3c; Klasse 1 leer; Standard 2c und 3c; Einzelheiten unter «Zauberquadrat (Ticket 31)»). Bei Mauer und Reihe: Die Stationen mit `standard` entsprechen genau den früheren Stufen: Mauer `1b`, `2c`, `3c`, Reihe `1c`, `2c`, `3d`. Sie benutzen unverändert den alten Zufallsstart und den alten Reihen-Generator; ein Test vergleicht sie mit dem Prototyp (je 3000 Seeds).

Zwischen zwei aufeinanderfolgenden Stationen ändert sich höchstens eine Stellschraube (`MAUER_DIMS`, `REIHE_DIMS`). Ausnahme: der Klassenwechsel der Mauer von `1b` nach `2a` (Zahlenraum grösser, Zehnerübergang beginnt neu). Ein Test prüft das an den Tabellen.

Neue Stationen benutzen einen eigenen Zufallsstart (`Typ + Station : Seed`). Der Mauer-Generator nimmt dafür eine Konfiguration je Station (`mauerCfg`), der Reihen-Generator für neue Stationen hat eigene Parameter (`REIHE_GEN`).

Die Mauer-Stationen sind am Generator gemessen (lösbar und eindeutig in je 1500 Seeds). «Bis 20 ohne Zehnerübergang» gibt es bei drei Reihen nicht, darum beginnt Klasse 1 mit «bis 10» (`1a`) und «bis 20» (`1b`).

## Codes

`<Typ><Stufe><Station>-<5 Zeichen>`, zum Beispiel `M2B-K7P2Q`. Der Stationsbuchstabe steht gross, weil `parseCode` die Eingabe in Grossbuchstaben wandelt. Bei der Standard-Station bleibt das alte Format (`M2-K7P2Q`), und der alte Code ergibt dieselbe Aufgabe wie vorher. Der Code mit Buchstabe der Standard-Station wird auf das alte Format vereinheitlicht.

Typen: `M` (Mustermauer), `R` (Reihenpfad), `H` (Hunderter-Puzzle, seit Ticket 17), `K` (Otter-Kiosk, seit Ticket 18), `U` (Otter-Uhr, seit Ticket 19), `Z` (Zauberquadrat, seit Ticket 31), zum Beispiel `H2-K7P2Q` (Standard-Station 2d) und `H2A-K7P2Q` (Station 2a). `parseCode` erkennt seit Ticket 31 `^([MRHKUZ])([1-3])([A-D]?)-…`; ein Buchstabe ohne Station (`H3C-…`, `H1C-…`, `K1D-…`, `K2D-…`, `U2D-…`) ergibt `null`. Kiosk: `K2-…` ist die Standard-Station 2c, `K3A-…` die Station 3a. Uhr: `U1-…` ist die Standard-Station 1d, `U1A-…` die Station 1a, `U3C-…` die Station 3c; `U1D-…` wird auf `U1-…` vereinheitlicht. Zauberquadrat: `Z2-…` ist die Standard-Station 2c, `Z3-…` die Standard-Station 3c, `Z2A-…`, `Z2B-…`, `Z2D-…`, `Z3A-…`, `Z3B-…` die anderen; `Z2C-…` wird `Z2-…`, `Z3C-…` wird `Z3-…`. **Ungültig (`null`)** sind `Z1-…` und `Z1A-…` bis `Z1D-…` (Klasse 1 hat keine Station: `standardStation("Z", 1)` liefert `undefined`, `parseCode` gibt dann `null`), dazu `Z3D-…`, `Z2E-…`, `Z4-…`. Der Zufallsstart folgt der bestehenden Regel (`H2:<Seed>` für die Standard-Station, `H2a:<Seed>` sonst). Ein Test vergleicht einen Fingerabdruck aller M- und R-Stationen mit dem Stand vor dem Umbau (`main` 798668d): Alte Codes ergeben bitgleich dieselbe Aufgabe. Seit Ticket 18 gibt es zusätzlich einen Fingerabdruck aller M-, R- und H-Stationen vom Stand `main` 0e41259 (`tests/kiosk.test.ts`, AK-18.12), seit Ticket 19 einen aller M-, R-, H- und K-Codes und ihrer Blätter vom Stand `main` 70ad5ae und einen der neuen U-Codes und U-Blätter (`tests/uhr.test.ts`, AK-19.14), seit Ticket 31 einen aller M-, R-, H-, K- und U-Aufgaben, ihres Verhaltens (`checkTask`, `applyHint`) und ihrer Blätter vom Stand `main` 1e04e0f und einen der neuen Z-Codes und Z-Blätter (`tests/zauber.test.ts`, AK-31.2 und AK-31.7; siehe «Zauberquadrat (Ticket 31)»). Das Papierblatt hat je Typ eine feste Zahl Aufgaben (`BLATT_ANZAHL`: M 4, R 6, H 8, K 6, U 6, Z 6; K, U und Z kommen aus `blattAnzahl` ihrer Logik). Weicht die Zahl je Station ab, fragt `makeSheet` zuerst `LOGIK[type].blattAnzahlFuer(station)` (Uhr: Blatt `U3C-…` mit 3 Paaren). Seit Ticket 28 kann eine Aufgabe eines Blatts einen Unter-Seed `<Code>/<n>/<k>` haben, wenn sie sonst eine frühere des Blatts wiederholen würde; Blatt-Codes, deren Blatt ein Doppel hatte, ergeben darum bewusst teilweise andere Aufgaben (siehe «Keine doppelten Aufgaben»).

## Etiketten

Jede Aufgabe trägt Etiketten (`task.tags`), die aus der Aufgabe berechnet werden und nicht gespeichert sind. Mauer: `addieren`, `abziehen`, `abziehen-basis`, `zehneruebergang`, `zahlenraum-N`, `hoehe-N`. Reihe: `vorwaerts` oder `rueckwaerts`, `konstant`, `wechselnd` oder `wachsend`, `schritt-N`, `regel-genannt` oder `regel-entdecken`, `bogen-gratis` oder `bogen-kostet`. Puzzle: `form-<name>`, `kaestchen-N`, `zahlenraum-20` oder `zahlenraum-100`, `gegeben-nah` oder `gegeben-rand`, `weite-N`, `waagrecht` oder `senkrecht`, `zehnerwechsel` (eine waagrechte Kante endet auf einer Zehnerzahl), `pfeile-gratis` oder `pfeile-kostet`. Kiosk: `art-betrag` oder `art-rueckgeld`; bei Betrag `stuecke-N`, `nur-franken` oder `rappen`, `fuenf-rappen`, `noten`, `buendeln` (Rappenstücke zusammen ab 1 Fr.), `geordnet` oder `durcheinander`; bei Rückgeld `bezahlt-<Wert in Rp.>`. Uhr: `art-ablesen` oder `art-spanne`; beim Ablesen `raster-60`, `raster-30`, `raster-15`, `raster-5` oder `raster-1`, dazu `zweite-haelfte` (Minuten über 30) und `zwoelf`; bei der Zeitspanne `raster-5` und `ueber-stunde`. Zauberquadrat: `luecken-2` oder `luecken-4`, `sofort` oder `reihenfolge`, `summe-gegeben` oder `summe-finden`, `zahlenraum-9`, `-20`, `-90` oder `-99`, dazu `zehnerzahlen` (3a), `zehneruebergang` (eine Linie hat zusammen 10 oder mehr Einer) und `diagonale` (eine Lücke ist am Anfang nur über eine Diagonale lösbar). Sie bereiten «Gezielt üben» vor und werden noch nicht ausgewertet.

## Speicher (Version 3, seit Ticket 13)

Schlüssel `zahlenotter.v3`, Feld `version: 3`. Gespeichert wird nur noch hier. Ein eigener Schlüssel ist nötig, weil `validateV2` streng `version === 2` prüft: Ein v3-Stand unter dem alten Schlüssel würde von einer älteren App verworfen.

**Felder aus Version 2 (unverändert):** pro Spiel aktuelle `station`, `geschafft` (Liste), `results` (letzte 200: Tag, Sterne, Fehler je Fehlerart, `revealed`, Station). Dazu `fish` (gesammelte Fische, sinkt nie, steuert die Geschenke), `stats`, `adaptive` («Automatisch weiterkommen») und `baseUrl`. «Vorausgesetzt» ist keine Liste, sondern ergibt sich aus der Lage: Stationen vor der aktuellen, die nicht geschafft sind.

**Neu in Version 3:**

| Feld | Bedeutung |
|---|---|
| `futter` | Futterkorb, ganze Zahl ≥ 0, sinkt beim Fahren |
| `fluss.fahrten` | begonnene Fahrten (mit «Los») |
| `fluss.frueh` | davon mit «Fertig für heute» beendet (höchstens `fahrten`) |
| `fluss.gegessen` | Fische, die Plitsch aus dem Korb gegessen hat |
| `fluss.entdeckt` | im Fluss entdeckte Fische (nur Statistik, nie Futter) |
| `fluss.gezaehlt`, `fluss.gezaehltRichtig` | Zählfragen am Ende und davon richtig (höchstens `gezaehlt`) |
| `fluss.offen` | `""` oder das Spiel der Einheit (`"M"`, `"R"`), die die Fahrt geöffnet hat; höchstens eine offene Fahrt |
| `fluss.tempo` | `""` (nicht gewählt), `"gemuetlich"`, `"normal"`, `"flott"`; Einstellung der Eltern |
| `hinweise.korb`, `hinweise.ersteFahrt` | Merker für Sätze, die Plitsch nur einmal sagt; `korb` wird erst gesetzt, wenn der Satz zum neuen Korb wirklich auf der Startseite steht |

**Dazu in Version 3 seit Ticket 17 (additiv, ohne neuen Schlüssel):**

| Feld | Bedeutung |
|---|---|
| `H` | Fortschritt im Hunderter-Puzzle (`GameProgress` wie `M` und `R`: `station`, `geschafft`, `results`) |
| `stats.solved.H` | gelöste Puzzles; `stats.solved` ist jetzt `Record<TaskType, number>` |
| `fluss.offen` | darf auch `"H"` sein (jeder Wert aus `TYPEN`) |
| `hinweise.spiele` | ganze Zahl ≥ 1: bis zu welchem Stand (Feld `seit` im Register) das Kind die Spiele kennt; fehlt oder ungültig = 1 (Mustermauer und Reihenpfad) |

**Dazu in Version 3 seit Ticket 18 (additiv, ohne neuen Schlüssel, ohne Migration):**

| Feld | Bedeutung |
|---|---|
| `K` | Fortschritt im Otter-Kiosk (`GameProgress` wie `M`, `R`, `H`) |
| `stats.solved.K` | gelöste Kiosk-Aufgaben |
| `fluss.offen` | darf auch `"K"` sein |
| `hinweise.spiele` | `NEUESTER_STAND` ist jetzt 3: ein leerer Stand bekommt 3; wer das Puzzle kennt (2), sieht einmal «Neu: der Otter-Kiosk!», wer bei 1 steht, «Neu: das Hunderter-Puzzle und der Otter-Kiosk!» |

**Dazu in Version 3 seit Ticket 19 (additiv, ohne neuen Schlüssel, ohne Migration):**

| Feld | Bedeutung |
|---|---|
| `U` | Fortschritt in der Otter-Uhr (`GameProgress` wie `M`, `R`, `H`, `K`) |
| `stats.solved.U` | gelöste Uhr-Aufgaben |
| `fluss.offen` | darf auch `"U"` sein |
| `hinweise.spiele` | `NEUESTER_STAND` ist jetzt 4: ein leerer Stand bekommt 4; wer bei 3 steht, sieht einmal «Neu: die Otter-Uhr!», wer weiter zurück ist, alle neueren Spiele in einem Satz |

Der Zustand der Uhr (`task.uhr`: Zeit bzw. Zeitpaar, Hilfen) wird nie gespeichert; die Fehlerarten bleiben die vier bisherigen. Fehlt `U` (jeder Stand vor Ticket 19) oder ist es kaputt, ergibt das `emptyGame("U")` (Station 1a) und `solved.U` = 0; `storage.ts` brauchte dafür nur den Typ (`U: GameProgress`), weil alles über `TYPEN` läuft. Tests: `tests/uhr.test.ts` (AK-19.15: leerer Stand, v3 mit `K` ohne `U` als feste Probe, v3 ohne `H`, `K`, `U`, v2 und v1, Rundreise, kaputte Daten, fehlender oder werfender Speicher, nichts von der Uhr gespeichert) und angepasst `tests/kiosk.test.ts`, `tests/storage.test.ts`.

**Dazu in Version 3 seit Ticket 31 (additiv, ohne neuen Schlüssel, ohne Migration):**

| Feld | Bedeutung |
|---|---|
| `Z` | Fortschritt im Zauberquadrat (`GameProgress` wie `M`, `R`, `H`, `K`, `U`); ein leerer Stand beginnt bei **2a** (erste Station, Klasse 1 ist leer) |
| `stats.solved.Z` | gelöste Zauberquadrate |
| `fluss.offen` | darf auch `"Z"` sein |
| `hinweise.spiele` | `NEUESTER_STAND` ist jetzt 5 (`SPIELE`: Zauberquadrat mit `seit: 5`): ein leerer Stand bekommt 5; wer bei 4 steht, sieht einmal «Neu: das Zauberquadrat!», wer weiter zurück ist, alle neueren Spiele in einem Satz |

Vom Quadrat selbst wird nichts gespeichert (`task.zauber`: Summe gegeben oder nicht, Linie und Rechenkarte der Hilfe); Folgefehler zählen nicht und landen darum nicht in `results`/`stats.errors`, die Fehlerarten bleiben die vier bisherigen. Fehlt `Z` (jeder Stand vor Ticket 31) oder ist es kaputt, ergibt das `emptyGame("Z")`; das ist 2a, weil `emptyGame` `STATIONS[type][0]` nimmt. Eine ungültige Station (zum Beispiel `"1a"` oder `"3d"`) ergibt ebenso 2a. `storage.ts` brauchte nur den Typ (`Z: GameProgress`) und ein `!` in `migrateV1` (`standardStation(type, level)!`; `migrateV1` bleibt bei M und R, die Klasse 1 haben). Tests: `tests/zauber.test.ts` (AK-31.21: leerer Stand, echter v3-Stand von `main` 1e04e0f mit `U` ohne `Z` als feste Probe, v3 ohne `H`, `K`, `U`, `Z`, v2 und v1, Rundreise, kaputtes `Z`, fehlender, werfender oder kaputter Speicher mit spielbarem Zauberquadrat, nichts vom Quadrat im gespeicherten JSON, alte Schlüssel unverändert).

Der Kiosk-Zustand einer Aufgabe (`task.kiosk`: Geld, Preis, Ware, Hilfen) wird nie gespeichert. Fehlerarten bleiben die vier bisherigen (je Feld über `classifyError`), darum keine Änderung am Format. Fehlt `K` (jeder Stand vor Ticket 18) oder ist es kaputt, ergibt das `emptyGame("K")` (Station 1a) und `solved.K` = 0, wie bei `H`. Tests: `tests/kiosk.test.ts` (echter v3-Stand von `main` 0e41259 ohne `K` als feste Probe, v3 ohne `H` und `K`, `emptyState().hinweise.spiele` = 3, Zurücksetzen) und `tests/storage.test.ts`.

**Ergänzung beim Laden (Migration «v3 ohne H → v3 mit H»):** `validateV2`, `validateV3`, `cleanStats`, `cleanFluss`, `save` (Kürzen auf 200), `zustandAus` und `UiZustand` laufen über `TYPEN` (Hilfsfunktion `proTyp`). Fehlt `H` (jeder ältere Stand) oder ist es kaputt, ergibt das `emptyGame("H")` (Station 1a), `solved.H` = 0; Mauer und Reihe bleiben unberührt. `migrateV1` bleibt bewusst bei `["M", "R"]` (Version 1 kannte nur diese zwei). Ein vorhandener Stand (v1, v2, v3) bekommt `hinweise.spiele` = 1 und sieht so einmal «Neu: das Hunderter-Puzzle!»; ein leerer Stand (`emptyState`, neues Kind, Zurücksetzen) bekommt `NEUESTER_STAND` und sieht keinen Satz. Dafür importiert `storage.ts` `NEUESTER_STAND` aus dem Register (`spiele.ts`, nur Daten). **Warum kein v4:** Eine ältere App liest den v3-Stand weiter und ignoriert `H`; erst wenn sie speichert, geht der Puzzle-Fortschritt verloren (nur bei einem Rückschritt der App). Ein neuer Schlüssel hätte den ganzen Fortschritt nach dem Update vor ihr verborgen. Tests: `tests/puzzle.test.ts` (AK-17.5) und `tests/storage.test.ts`.

**Laden (Kette):** `zahlenotter.v3` (bereinigt mit `validateV3`) → sonst `zahlenotter.v2` mit `validateV2` und `migrateV2` → sonst `zahlenotter.proto.v1` mit `migrateV1` und `migrateV2` → sonst leer. Defektes v3 fällt auf v2 zurück, defektes v2 auf v1. `validateV3` bereinigt die v2-Felder wie `validateV2` und die neuen Felder einzeln (negativ, Bruch, Text oder fehlend ergibt 0, `""` oder `false`).

**Migration v2 → v3 (`migrateV2`):** alle Felder bleiben gleich; `futter` = `fish` (Entscheid von Michael, 27. November 2026: der Korb startet mit den bisher gesammelten Fischen), `fluss` leer, keine Fahrt offen, Merker `false`.

**Migration v1 → v2 (`migrateV1`):** Die Stufe wird zur Standard-Station, Fische, Statistik, Einstellungen und der Verlauf der Sterne (letzte 5) bleiben erhalten. Ein neues Kind beginnt bei Station 1a.

**Alte Schlüssel bleiben:** `zahlenotter.v2` und `zahlenotter.proto.v1` werden nie verändert oder gelöscht (Rückweg zu einer älteren App; ein Test prüft sie Byte für Byte). Eine ältere App sieht dann den v2-Stand von vor dem Update.

**Ausfall:** `load` und `save` werfen nie. Ohne Speicher läuft die App ohne Fortschritt weiter; eine Fahrt geht dann mit dem Korb im Arbeitsspeicher.

**Schreiben nur über getypte Funktionen** (weil `ui.ts` ungetypt ist): `ui.ts` baut den Stand nur mit `zustandAus(S)` und verdient Fische nur mit `fischeVerdienen` (erhöht `fish` und `futter` um dieselbe Zahl; Aufgabe: Sterne, Blatt: einmal je Blatt). Tests lesen `ui.ts` und prüfen, dass es kein Speicherobjekt mit `version: 2` und kein direktes `S.fish +=` mehr gibt. **Zurücksetzen** (`zuruecksetzen`) leert Fortschritt, Korb, Fahrten und Merker; Tempo, «Automatisch weiterkommen» und Adresse bleiben.

## Weiterkommen

Aufstieg: mindestens 5 Aufgaben der Station gelöst und von den letzten 5 mindestens 4 sicher. Sicher heisst 2 oder 3 Sterne und kein Feld aufgedeckt. Es gibt keinen automatischen Abstieg. Nach zwei Aufgaben mit 1 Stern in Folge erscheint einmal je Einheit ein Angebot (leichtere Aufgabe, Pause, weiter). Papierblätter zählen nicht für den Aufstieg, nur für die Fische. Beim Wiederholen einer früheren Station gibt es Fische, der Pfad bleibt unberührt. Auf der Elternseite lässt sich die Station festlegen; der Knopf muss 2 Sekunden gehalten werden.

## Bedienung: Markieren, Kopieren, Maus und Tastatur (Ticket 8)

- **Nicht markierbar:** In `style.css` gilt `user-select: none` und `-webkit-touch-callout: none` für die ganze App. Ausnahme sind Eingabefelder (`input`, `textarea`, `select`); die Ausnahme steht spezifischer und nach der allgemeinen Regel, sonst würde sie überstimmt. `touch-action: manipulation` verhindert Zoomen durch Doppeltippen.
- **Kopieren:** `src/copy.ts` (`copyText`) probiert die Zwischenablage (`navigator.clipboard`, braucht https), dann den Notbehelf `document.execCommand("copy")`, sonst meldet es «fehler». Die Oberfläche zeigt dann ein Fenster mit dem Text markiert in einem Feld. Auf dem Papierblatt steht über dem Blatt eine Code-Karte mit «Code kopieren» und «Adresse kopieren» (die Adresse der App, wie im Feld eingestellt); in der Aufgabenansicht gibt es einen kleinen Knopf neben dem Code. Karte und Hinweis sind `noprint`.
- **Maus und Tastatur:** Hover-Regeln stehen nur in `@media (hover:hover)`, damit auf dem Tablet nichts «klebt». Gedrückt gewinnt über Darüber (`.btn:hover:active`). Der Fokusring (4 px, Petrol) gilt für `:focus-visible`.
- **Touchziele:** Knöpfe, Auswahlfelder und die bedienbaren Felder sind mindestens 48 px hoch; der Schalter «Automatisch weiterkommen» steht seit Ticket 20 auf der Elternseite und ist als ganzer Knopf mindestens 48 px hoch (`.schalter`, `min-height:var(--touch)`; siehe «Startseite (Ticket 20)»). Die gedruckten Felder des Blatts bleiben unverändert (`button.cell`, nicht `.cell`).
- **Natel:** Eigene Regeln stehen in einem einzigen Block `@media (max-width:600px)` gegen Ende von `style.css` (`tests/design.test.ts` zählt genau einen). Prioritäten bei Design-Entscheiden (Vorgabe von Michael, 9. Dezember 2026, Ticket 33, `CLAUDE.md` Regel 3; ersetzt «1. Tablet, 2. Desktop, 3. Natel» vom 27. November 2026): 1. iPad und iPhone (nichts darf auf dem iPad schlechter werden), 2. Desktop; Regeln nur fürs iPhone gelten nur für schmale Bildschirme. Deshalb ändert der Block nur schmale Bildschirme; ein Bildvergleich zeigt Tablet (768, 820, 1180 px) und Desktop (1280 px) pixelgleich zum Stand davor. Auf dem Natel bleibt die Zahlenreihe einzeilig mit weniger Abstand (Felder 38 bis 41 px breit, 48 px hoch), der Titel kann umbrechen, die Pfad-Stationen sind 52 px.
- **Kontrast:** Weisse Schrift auf Petrol, graue Zusatzschrift und dunkle Schrift auf Orange kommen auf mindestens 4,5 zu 1. `tests/design.test.ts` prüft die Stilregeln und die Farben.

## Hilfen auf Anfrage (Ticket 5)

- Alles steht in `src/logic.ts` und ist ohne Browser getestet (`tests/hilfen.test.ts`). Die Aufgabe trägt den Zustand: Reihe `arcsFree`, `arcsOn`, `arcsPaid`; Mauer `eq` (gezeigte Rechnung: Stein, Text, die zwei bekannten Steine) und `eqPaid` (Steine, für die schon bezahlt ist). Nichts davon wird gespeichert (damals Version 2, heute Version 3). Das Puzzle hat dazu `pfeileFree`, `pfeileOn`, `pfeilePaid` (siehe «Hunderter-Puzzle (Ticket 17)»).
- `REIHE_DIMS.boegen` ist `gratis` (1a bis 2b) oder `kostet` (ab 2c); die Regel «eine Stellschraube je Station» gilt weiter. `showSteps` ist am Anfang immer leer und wird nach dem Lösen gefüllt; `arcVisible` entscheidet, welcher Bogen zu sehen ist (bei verdeckter Regel nur zwischen bekannten Zahlen).
- `applyHint` hat zwei Stufen (markieren gratis, aufdecken 1 Punkt). `toggleArcs`, `showEquation`, `hideEquation`, `eqTarget`, `arcsCost` und `eqCost` bedienen die zwei neuen Knöpfe; die Oberfläche zeigt die Kosten vorher als Schild. Die Rechnung verschwindet, sobald ihr Stein richtig ist (`checkTask`, Aufdecken).
- Die Oberfläche reserviert über der Mauer einen festen Platz (`.rechnung-platz`, 60 px, Natel 48 px), damit die Mauer beim Ein- und Ausblenden nicht springt.

## Plitschs Flussfahrt (Ticket 13)

Mini-Spiel nach einer fertigen Einheit: Plitsch treibt in 3 Spuren den Fluss hinunter, das Kind tippt links oder rechts, um Hindernissen auszuweichen; entdeckte Fische werden am Ziel in Fünferreihen gezählt. Logik in `src/fluss.ts` (rein, testbar), Bildschirm in `src/fluss-ui.ts`, Einbau in `src/ui.ts` (Bildschirm `fluss`, Kasten in der Abschlussübersicht, Futterkorb und Knopf «Flussfahrt» im Kopf der Startseite, Abschnitt «Flussfahrt» auf der Elternseite).

**Aufgabe = Typ + Seed (Regel 4):** Typ `F`, Seed aus `newSeed(5)` beim Start (der einzige Zufall). Fahrplan mit `rngFrom("F:" + seed + ":" + tempo)`, Zählfrage mit `rngFrom("FZ:" + seed + ":" + n)`; eigene Namensräume, Mauer und Reihe bleiben unberührt. Im Spiel kein `Math.random`, keine Uhrzeit. Der Seed wird nicht gespeichert und erscheint nicht als Code.

**Zeit statt Pixel:** Jede Reihe hat einen Zeitpunkt `t` (Spielsekunden), an dem sie Plitsch erreicht. Die Oberfläche zeichnet sie ab `t − SICHT[tempo]` und rechnet nur die Höhe um; der Vorlauf ist so auf jedem Gerät gleich.

**Konstanten** (an einer Stelle in `fluss.ts`, mit dem Kind zu prüfen): 3 Spuren, Start in der Mitte; höchstens 5 Abschnitte à 18 s; letzte 3 s frei; erster Abschnitt ruhig (Abstand ≥ 2,5 s, nur ein Hindernis je Reihe); höchstens 20 Fische je Fahrt.

**Tempo** (Entscheid von Michael, 27. November 2026; Einzelheiten in «Koordinator: Klärungen vor der Freigabe»):

| Tempo | Mindestabstand der Reihen | Vorlauf `SICHT` |
|---|---|---|
| gemütlich | 1,8 s | 3,8 s |
| normal | 1,4 s | 3,3 s |
| flott | 1,2 s | 3,0 s |

Die Abschnitte dauern auf jeder Stufe 18 s. Ohne Wahl der Eltern gilt «normal», bei `prefers-reduced-motion` «gemütlich» (`tempoWirksam`); eine gespeicherte Wahl geht vor.

**Invarianten des Fahrplans** (`fahrplan(seed, abschnitte, tempo)`, geprüft über 2000 Seeds je Abschnittszahl, Tempo und Dichte):
1. Je Reihe 1 oder 2 Spuren gesperrt.
2. Ein Wechsel reicht: Von jeder freien Spur einer Reihe gibt es in der nächsten aktiven Reihe eine freie Spur im Abstand ≤ 1, auch von der Startspur zur ersten Reihe (`einWechselReicht`, der «Löser»). Kritisch sind nur Reihen mit einer einzigen freien Randspur; sie bekommen eine `prio` grösser als ihre Vorgängerin, damit diese bei jeder Dichte mit dabei ist.
3. Mindestabstand je Tempo.
4. Erster Abschnitt ruhig.
5. Die letzten 3 s frei; Dauer = Abschnitte × 18 s.
6. Fische nur auf freien Spuren, höchstens 20.

**Anpassung ohne Druck:** Jede Reihe hat eine feste `prio` aus dem Seed; aktiv ist sie bei `prio < dichte`. `dichte` startet bei 1, sinkt nach jedem Zusammenstoss um 0,05, nie unter 0,7, steigt nie. Weglassen macht den Weg nur freier; Fische bleiben auch in weggelassenen Reihen. Nach einem Zusammenstoss läuft die Spielzeit 2 s (Echtzeit) mit Faktor 0,6, und 1 s Spielzeit lang gibt es keinen weiteren Zusammenstoss. Das Tempo selbst bleibt fest; die Fahrt führt keinen Zähler der Zusammenstösse. Kein Verlieren.

**Schritt:** Die Oberfläche gibt `schritt(fahrt, dt)` die ganze Zeit seit dem letzten Bild (ohne eigene Grenze). `schritt` verrechnet davon höchstens `DT_SPRUNG` = 0,25 s Spielzeit je Bild, aufgeteilt in Teilschritte von höchstens `DT_MAX` = 0,05 s; jeder Teilschritt geht Reihen und Abschnittsenden der Reihe nach durch. Bis 4 Bilder je Sekunde hängen Ergebnis und Dauer nicht von der Bildrate ab; darunter holt das Spiel nicht alles nach und läuft langsamer. Die Zeichnung (Gleiten zur Spur, Sätze, springender Fisch) rechnet ebenfalls mit höchstens 0,25 s je Bild. Ereignisse: `abschnitt`, `zusammenstoss`, `fisch`, `ziel` (mit `sicherung`).

**Sicherung:** `schritt` zählt die Echtzeit ohne Pause (`echt`), je Bild höchstens `ECHT_MAX` = 1 s, auch den Teil über 0,25 s, den das Spiel nicht nachholt. Bei `SICHERUNG_S` = 120 s endet die Fahrt mit `ziel` und `sicherung: true`; über 120 s hinaus wird nicht gerechnet. Die Sicherung greift so auch auf langsamen Geräten nach 120 s Echtzeit. Nicht beendete Abschnitte werden nicht gebucht.

**Futter (Entscheid zur Abbuchung):** Abschnitte = kleinere Zahl von 5 und Korb; Korb 0 ergibt keine Fahrt (`neueFahrt` → `null`). Je beendetem Abschnitt im Moment des Ereignisses `abschnitt`: Korb −1, `fluss.gegessen` +1 (`abschnittGegessen`), sofort gespeichert. `onAbschnitt` gibt dem Bildschirm `{ korb, gegessen }` zurück; `gegessen` ist, was die Buchung wirklich abgezogen hat (Differenz von `fluss.gegessen`), und speist die Sätze am Ende. Bei «Fertig für heute» (`beenden`) und bei der Sicherung zählt der angefangene Abschnitt nicht; wird der Tab geschlossen, ist gebucht, was gefahren wurde. Der Korb wird nie negativ, `fish` sinkt nie.

**Offene Fahrt:** Die Abschlussübersicht einer fertigen Einheit setzt `fluss.offen` auf das Spiel der Einheit (`fahrtOeffnen`, höchstens eine, sammelt sich nicht an); ein Papierblatt öffnet keine Fahrt. «Los» zählt `fahrten` +1 und schliesst die offene Fahrt (`fahrtBeginnt`); «Zurück» vor «Los» lässt sie offen. Der Knopf «Flussfahrt» auf der Startseite erscheint nur bei offener Fahrt und Futter im Korb. «Noch 5 Aufgaben» am Ende startet das Spiel der Einheit.

**Pfeile:** Die beiden Tipp-Pfeile sind nur während der Fahrt zu sehen (`data-zustand="faehrt"`), nicht im Start-, Pause- oder Endfenster.

**Pause:** Knopf in der Leiste, Leertaste oder Esc; von selbst bei `visibilitychange` (verborgen), Fokusverlust des Fensters (`blur`) und Wechsel zwischen Hoch- und Querformat. In der Pause vergeht keine Spielzeit. Im Pause-Fenster «Weiter fahren» und «Fertig für heute»; Leertaste und Esc schliessen die Pause, ohne einen Knopf auszulösen.

**Zählfrage:** `zaehlFrage(seed, n)` gibt bei `n = 0` keine Frage (`null`, nur ein Satz), sonst 3 verschiedene ganze Zahlen ≥ 0, aufsteigend, die richtige genau einmal; ihre Lage (links, Mitte, rechts) kommt aus dem Seed. Die Oberfläche zeigt die Fische in Blöcken zu 10 mit Fünferreihen (`fuenferReihen`) und die Antworten als HTML-Knöpfe (auch Ziffern 1 bis 3), nicht im Canvas. Ein Versuch; richtig mit Haken, falsch orange. Antworten zählen in `fluss.gezaehlt` und `fluss.gezaehltRichtig`. Nach «Fertig für heute» gibt es keine Frage.

**Spielfeld-Grösse:** Das Spiel rechnet die Grösse des Wassers selbst in px aus dem Feld (`masse()`: Höhe des Felds, Breite höchstens 3/4 davon), setzt Breite und Höhe des Wassers und der Zeichenfläche (Auflösung bis 2-fach) und legt die Pfeile daneben (Querformat, auf dem Ufer) oder unter Plitsch (Hochformat). Prozent-Höhe und `aspect-ratio` im CSS gibt es nicht mehr, weil Safari `height:100%` in einem Flex-Kind nicht immer auflöst (Wasser 0 × 0). **Rückfall:** Misst das Feld noch 0, wird erneut gemessen im nächsten Bild, nach dem Laden der Schriften (`document.fonts.ready`), in jedem Bild der Schleife, solange die Grösse 0 ist, sowie bei `resize`, `orientationchange` und über einen `ResizeObserver` (falls vorhanden).

**Bewegung von Plitsch** (Rückmeldung von Michael, 1. Dezember 2026): `otterPose(t, wechsel, biss, wenigBewegung)` liefert die Haltung (Neigung, Schwanz, Pfoten, Auf und Ab, Kopfruck, Maul) nur aus der Spielzeit `t`; sie steht in der Pause still und hängt nicht von der Bildrate ab. Konstanten in `fluss-ui.ts`: Schaukeln `SCHAUKEL_HZ` = 0,6 Hz, `SCHAUKEL_GRAD` = 3°, `SCHWANZ_GRAD` = 8°; Spurwechsel `WECHSEL_GRAD` = 12°, `WECHSEL_SCHWANZ_GRAD` = 18° (gegengleich, 0,05 s später), Dauer `WECHSEL_S` = 0,4 s; Zuschnappen `BISS_S` = 0,25 s (Maul auf und zu, Kopf ruckt nach vorn), `BISS_STILL_S` = 0,2 s, Glitzern und Blasen `GLITZER_S` = 0,6 s. `wechselKurve(dt)` neigt in 0,08 s auf und richtet gedämpft mit kleinem Nachschwingen (höchstens etwa 10 %) auf, ab 0,4 s ist sie 0. Ein Tippen, das die Spur wirklich wechselt, setzt `wechsel` (Spielzeit und Richtung); am Rand bleibt es ohne Neigung. Das Ereignis `fisch` setzt `biss` (Spielzeit und Spur des Fischs): Der Fisch wird kleiner und verschwindet im Maul, dazu Glitzern und drei Blasen, kein Zähler.

**Zusammenstoss** (Rückmeldung von Michael, 1. Dezember 2026: «nun noch eine kleine animation, wenn eine kollision kommt»): Die frühere volle Drehung von Plitsch ist entfernt. `otterPose` hat den fünften, optionalen Parameter `stoss` (`{ t0, dir }` oder `null`, Standard `null`) und liefert zusätzlich `rueck` (Versatz nach hinten, weg vom Hindernis, in Vielfachen von Plitschs Grösse), `dreh` (leichte Drehung in Grad, Vorzeichen = `dir`) und `augenZu`. `stossKurve(dt)` (0 … 1) steigt in `STOSS_AN_S` = 0,15 s als Sinus an und fällt danach gedämpft (quadratisch) zurück, ab `STOSS_S` = 0,6 s und für `dt < 0` genau 0. Weitere Konstanten in `fluss-ui.ts`: `STOSS_RUECK` = 0,08, `STOSS_DREH_GRAD` = 18°, `AUGEN_ZU_S` = 0,4 s, `STOSS_STILL_S` = 0,3 s, `SPRITZ_S` = 0,5 s, `WACKEL_S` = 0,3 s. Das Ereignis `zusammenstoss` setzt `stoss` (Spielzeit `t0`, Richtung fest aus dem Reihenindex: ungerade Reihe +1, gerade −1, kein Zufall; getroffene Reihe; Spur von Plitsch) und sagt wie bisher einen der drei Sätze. Gezeichnet werden: Rückstoss und Drehung von Plitsch, zugekniffene Augen (Striche statt Punkte), an der Kontaktstelle 5 Tropfen (`--spritzer`) und ein Wellenring (`--blase`), die in `SPRITZ_S` auseinandergehen und verblassen, und ein kurzes seitliches Wackeln (höchstens 3 px) des getroffenen Hindernisses über `WACKEL_S`. **Weniger Bewegung:** kein Rückstoss, keine Drehung, kein Wackeln; Augen zu und Spritzer als Standbild für `STOSS_STILL_S`. Alles rechnet mit der **Spielzeit** `f.t`: Es steht in der Pause still, hängt nicht von der Bildrate ab und läuft während der Verlangsamung nach dem Zusammenstoss (Faktor 0,6) entsprechend langsamer ab.

**Weniger Bewegung:** bei `prefers-reduced-motion` kein Drehen nach dem Zusammenstoss, kein springender Fisch aus dem Korb, stilles Wasser, keine hüpfende Korbzahl. Plitsch schaukelt und neigt sich nicht; beim Fisch ist das Maul 0,2 s als Standbild offen, der Fisch fliegt nicht ins Maul, Glitzern und Blasen steigen nicht und flackern nicht.

**Testmodus über `#fluss`** (Vorgabe von Michael, 1. Dezember 2026: «im pr soll das spiel direkt spielbar sein ohne einschränkung»; seither vereinfacht): Die Adresse `…/#fluss` öffnet den Testmodus auf **jedem Host**, auch auf GitHub Pages (`fromHash` in `ui.ts`, auch bei `hashchange`). Es gibt **keinen Knopf** auf der Startseite und **keine Prüfung des Hostnamens**; die frühere Datei `src/vorschau.ts` gibt es nicht mehr. Der Testmodus (`flussTestStarten` in `ui.ts`) fährt immer 5 Abschnitte mit einem Korb im Arbeitsspeicher und **bucht nichts**: kein Futter, keine Fahrten, Zähler, offene Fahrt oder Merker, kein Speichern. Im Startfenster steht «Testfahrt: nichts wird gespeichert» mit einer Tempo-Wahl (nur für den Test, nicht gespeichert); am Ende gibt es zusätzlich «Nochmals fahren (Test)». «Noch 5 Aufgaben» startet im Testmodus `S.flussSpiel`: beim Öffnen des Testmodus das Spiel der laufenden oder letzten Sitzung (`S.session`), sonst das der offenen Fahrt (`fluss.offen`), sonst der bisherige Wert (zu Beginn «M»). Beim Verlassen wird `#fluss` aus der Adresse entfernt. Die echte Fahrt («Flussfahrt», «Ja») schaltet den Testmodus aus.

**Farben:** Die Zeichenfläche liest ihre Farben aus den Variablen in `:root` (`style.css`), keine festen Werte im Skript. Neu seit den Nachbesserungen: `--schal` (Schal auf der Zeichenfläche und im Bild von Plitsch in `ui.ts`), `--schal-streifen` (Streifen auf dem Schal im Bild von Plitsch in `ui.ts`, statt festem Weiss), `--maul`, `--glitzer`, `--blase`, `--spritzer` (Tropfen beim Zusammenstoss) und `--hindernis-rand`. **Kontrast-Ränder:** Hindernisse haben einen dunklen Rand (`--hindernis-rand`, mindestens 3 : 1 Helligkeitskontrast zum Wasser, nicht nur der Farbton). Die Pfeile haben einen vollen Rand in `--ink`; nur ihre Fläche ist halb durchsichtig (`::before` mit Deckkraft 0,55, auf dem Ufer 0,75). Die Fische der Zählfrage haben feste Grössen über `--zaehlfisch-b` und `--zaehlfisch-h` (Natel kleiner).

**Testanker** (für Browserprüfungen in der Sitzung): am Wurzelelement `.fluss` die Attribute `data-zustand` (`bereit`, `faehrt`, `pause`, `ende`), `data-spur` (0 bis 2) und `data-abschnitt`; Knöpfe mit `data-fl` (`links` bzw. `pause` in der Leiste, `los`, `weiter`, `fertig`, `zahl`, `aufgaben`, `start`, im Testmodus `tempo` und `wieder`); `window.__ZO_APP.fahrt()` liefert die laufende Fahrt. Der Vorlesebereich (`aria-live="polite"`) sagt «Abschnitt n von m» und Plitschs Sätze.

**Tests:** `tests/storage.test.ts` (Version 3, Kette, alte Schlüssel, Bereinigung, Verdienen, offene Fahrt, Zurücksetzen, Tempo, nur Zahlen gespeichert), `tests/fluss.test.ts` (Invarianten, Löser, Bildrate, Teilschritte, Sicherung auch bei wenigen Bildern, Dichte, Futter, Zählfrage, keine Netzwerkzugriffe, keine neue Abhängigkeit), `tests/fluss-ui.test.ts` (Texte, Steuerung, Pause, Bedienhilfen, Spielfeld-Grösse mit Rückfall, Vorlauf im Bild, Testmodus über `#fluss`, Bewegung von Plitsch, Zusammenstoss) und `tests/design.test.ts` (Farbvariablen, Tippziele, Natel-Block, nicht drucken).

## Flussfahrt: Tempo wählbar und automatisch schneller (Ticket 38, Entwurf vom 20. Dezember 2026, noch nicht gebaut)

**Dieser Abschnitt ist ein Entwurf vor dem Bau** (Freigabe durch Michael am 20. Dezember 2026). Er beschreibt, was gebaut werden soll, nicht was im Code steht; nach dem Bau wird er nachgeführt. Grundlage: Michaels Entscheide vom 16., 17. und 20. Dezember 2026 im Ticket, Vorschlag der Pädagogin, Detail-Design der UX, Testfälle `docs/tests/38-flussfahrt-tempo.md`. Gebaut wird auf dem Stand von Ticket 39 (Muschelsuche, PR 40). Michael hat Ticket 38 am 20. Dezember 2026 freigegeben; die Festlegungen aus den Befunden des Testers stehen unter «Nachtrag vor dem Bau».

**Kurz:** Das Kind wählt vor «Los» ein Tier (Schildkröte, Otter, Fisch). Die Eltern legen das höchste Tier fest. Ab Abschnitt 2 wird der Fluss je Abschnitt eine halbe Stufe schneller, höchstens eine Stufe über der Wahl; nach Zusammenstössen bleibt er stehen oder geht eine halbe Stufe zurück. Bei «Bewegung reduzieren» gibt es keinen Anstieg.

### Module und Schnitt

| Datei | Änderung |
|---|---|
| `src/fluss.ts` | Tempomodell (Stufen, Werte, Regel an der Abschnittsgrenze), Fahrplan mit geplantem Anstieg, Vorlauf je Reihe, Weg des Ufers. Bleibt rein, ohne DOM |
| `src/fluss-ui.ts` | Tierwahl im Startfenster (reine Funktionen für Text und HTML, dazu Klick und Tasten), Zeichnen mit Vorlauf je Reihe, Ufer und Wellen mit dem Tempo des Flusses, Bugwelle, drei Tierbilder (Name der Funktion offen, nicht `tierBild`: siehe Nachtrag, Namen) |
| `src/storage.ts` | neues Feld `fluss.kindTempo`, `cleanFluss`, `fahrtBeginnt(fluss, wahl)`, `hoechstTier`, `tierVorwahl`; `tempoWirksam` entfällt |
| `src/otterspiele.ts` | der Teil «Flussfahrt» der Elternseite zieht aus `ui.ts` hierher (`flussElternTeil`, getypt, reiner HTML-Text; in `ElternDaten` schon so vorgesehen) |
| `src/ui.ts` | nur Verdrahtung: Optionen an `starteFluss`, `onStart(wahl)`, Testmodus; `flussElternHtml` und `tempo()` entfallen |
| `src/style.css` | Baustein Tierknopf und Tokens aus dem Detail-Design (Namen legt die UX neu fest, nicht `.tier` und `--tier-…`: siehe Nachtrag, Namen), Klasse statt fester Stile für die Pillen |

Kein neues Modul, keine neue Abhängigkeit, kein neuer Schritt in der Pipeline. Die Namen im Speicher bleiben: **Schildkröte = `gemuetlich`, Otter = `normal`, Fisch = `flott`** (Typ `Tempo`); nur die Beschriftung ändert sich.

### Tempomodell

**Stufe:** Jedes Tier hat ein Grundtempo und ein Höchsttempo (eine Stufe darüber). Dazwischen liegt die halbe Stufe als Mittelwert. Der **Versatz** `h` ist 0, ½ oder 1.

| Tier (`Tempo`) | Vorlauf `SICHT` bei h = 0 / ½ / 1 | Mindestabstand `ABSTAND` bei h = 0 / ½ / 1 |
|---|---|---|
| Schildkröte (`gemuetlich`) | 3,8 / 3,55 / 3,3 s | 1,8 / 1,6 / 1,4 s |
| Otter (`normal`) | 3,3 / 3,15 / 3,0 s | 1,4 / 1,3 / 1,2 s |
| Fisch (`flott`) | 2,8 / 2,65 / 2,5 s | 1,1 / 1,05 / 1,0 s |

- `SICHT` und `ABSTAND` bleiben `Record<Tempo, number>` mit den Grundwerten (neu Fisch 2,8 und 1,1; bisher 3,0 und 1,2), dazu `SICHT_HOECHST` und `ABSTAND_HOECHST`. `sichtFuer(tier, h)` und `abstandFuer(tier, h)` liefern den Wert (halbe Stufe = Mittelwert, auf 3 Stellen gerundet).
- **`MIN_SICHT` sinkt von 3 auf 2,5 s** (Entscheid von Michael). Neu `MIN_ABSTAND` = 1,0 s als Wächter.
- Die Sichtwerte sind von Michael entschieden (16. Dezember 2026). Die Abstände für den Fisch (1,1 bis 1,0 s, im gleichen Verhältnis wie bisher, Abstand etwa 40 % des Vorlaufs) hat Michael am 20. Dezember 2026 entschieden (Entscheid b).
- Unverändert: Abschnitt 18 s, höchstens 5 Abschnitte, letzte 3 s frei, erster Abschnitt ruhig (Abstand ab 2,5 s, ein Hindernis je Reihe), erste Reihe nach 4,2 bis 5,0 s, höchstens 20 Fische, 1 Fisch aus dem Korb je Abschnitt.

**Regel an der Abschnittsgrenze** (`naechsteStufe(h, stoesse, steigt)`, rein): Am Ende von Abschnitt k (nicht am Ziel) zählt die Fahrt die Zusammenstösse dieses Abschnitts. Welcher Abschnitt eine Reihe genau auf der Grenze bekommt, steht im Nachtrag (Grenzfall).

| Zusammenstösse im Abschnitt | nächster Versatz |
|---|---|
| 0 | h + ½, höchstens 1 |
| 1 | h bleibt |
| 2 oder mehr | h − ½, nie unter 0 (Frustgrenze der Pädagogin) |

Ohne Zusammenstoss ergibt das die Folge 0, ½, 1, 1, 1. Bei `steigt = false` («Bewegung reduzieren») bleibt h immer 0. Die Grenze der Eltern spielt hier keine Rolle: sie begrenzt nur das Tier. Die bisherige Reaktion auf einen Zusammenstoss bleibt daneben unverändert (2 s mit Faktor 0,6, 1 s Schonzeit, Dichte −0,05 bis 0,7).

**Kein neuer Zähler:** Die Zahl kommt aus dem bestehenden Feld `getroffen` (Reihen des Abschnitts, deren Index darin steht). Die Fahrt bekommt nur `stufen: number[]` (Versatz je Zone, `stufen[0] = 0`). Beides lebt nur im Arbeitsspeicher der Fahrt.

**Zonen: eine sichtbare Reihe wechselt ihr Tempo nie.** Der Vorlauf gehört zur Reihe, nicht zum Bild: Jede Reihe gleitet vom Erscheinen bis zu Plitsch mit ihrem eigenen, festen Vorlauf.
- `EINPLAN_S` = 4,5 s. Zone einer Reihe: `zoneVon(t) = max(0, floor((t − EINPLAN_S) / ABSCHNITT_S))`. Zone 0 reicht bis 22,5 s, Zone 1 bis 40,5 s und so weiter.
- Der Versatz der Zone z wird an der Grenze `18 · z` festgelegt. Ihre Reihen erreichen Plitsch frühestens 4,5 s später und kommen frühestens 0,24 s nach der Grenze ins Bild (längster Zeichen-Vorlauf 3,8 s × 1,121 = 4,26 s, weil das Wasser höchstens 3/4 so breit wie hoch ist). Reihen, die an der Grenze schon zu sehen sind, gehören zur alten Zone und behalten ihren Vorlauf.
- `sichtDerReihe(f, reihe)` = `sichtFuer(tier, f.stufen[zoneVon(reihe.t)])`. `sichtbar(f, faktor, …)` rechnet je Reihe mit ihrem Vorlauf und gibt ihn mit zurück; `reiheY(vor, sicht, yP)` bleibt.
- Eine spätere Reihe überholt eine frühere vor Plitsch nie (sie ist höchstens schneller, kommt aber später an; rechnerisch gezeigt, Test über alle Stufenfolgen).
- Die Wirkung für das Kind: Das neue Tempo ist 1 bis 2 s nach der Grenze an den neuen Reihen zu sehen.

**Ufer, Wellen, Bugwelle** (Detail-Design 2.): Das Bildtempo ist `1 / SICHT` der Stufe des laufenden Abschnitts, ab der Grenze über `UEBERGANG_S` = 2 s linear überblendet. `uferWeg(f)` rechnet den zurückgelegten Weg in geschlossener Form aus Spielzeit und `stufen` (keine aufsummierte Grösse, also ohne Sprung, unabhängig von der Bildrate, steht in der Pause). `bildStufe(f)` (0 bis 1, überblendet) steuert Wellenlänge (14 bis 24 px), Deckkraft (0,35 bis 0,45) und Länge der Bugwelle. Heute läuft das Ufer fest mit `f.t * H * 0.2`; neu ist es beim Otter im Grundtempo 0,74 / 3,3 = 0,224 Bildhöhen je Sekunde, also fast gleich. In den ersten 4,5 s nach einer Grenze sind alte Reihen bis etwa 7 % langsamer als das Ufer; sonst genau gleich schnell.

**«Bewegung reduzieren»:** `steigt = false`: kein Anstieg, Fahrplan mit dem Grundabstand, die Wahl gilt die ganze Fahrt. Wasser und Ufer stehen wie bisher, keine Bugwelle. Der Satz «Unterwegs wird der Fluss etwas schneller.» erscheint dann nicht (er wäre falsch). Ebenso nicht bei einer Fahrt mit nur 1 Abschnitt (Entscheid d, siehe Nachtrag).

### Determinismus

- **Fahrplan = Seed + Abschnitte + Tier + `steigt`**, vor der Fahrt vollständig bekannt: `fahrplan(seed, abschnitte, tier = "normal", steigt = false)`. Zufall weiter aus `rngFrom("F:" + seed + ":" + tier)`, gleicher Verbrauch je Reihe. Neu ist nur der Abstand: nach einer Reihe gilt `abstandFuer(tier, planStufe(zone))` ihrer Zone, mit `planStufe(z) = steigt ? min(1, z / 2) : 0`. Der Fahrplan ist also für den Verlauf **ohne Zusammenstoss** geplant.
- **Vom Verlauf der Fahrt hängt nur ab:** der Vorlauf je Zone (`stufen`) und wie bisher die Dichte. Beides ändert nie, welche Spuren gesperrt sind oder wann eine Reihe ankommt. Darum gelten die Invarianten für jeden Verlauf: höchstens 2 von 3 Spuren gesperrt (**immer eine Spur frei**), **ein Spurwechsel je Reihe reicht** bei jeder Dichte, Fische nur auf freien Spuren.
- **Bewusste Vereinfachung:** Geht das Tempo nach Zusammenstössen zurück, fliesst der Fluss langsamer und die Dichte ist schon gesunken (2 Zusammenstösse = 10 % weniger Reihen, mehr als der Unterschied einer halben Stufe im Abstand), aber die Mindestabstände werden nicht neu geplant. Verworfen: Fahrplan je Zone erst zur Laufzeit erzeugen (Fahrplan wäre nicht mehr im Voraus prüfbar, grösserer Umbau). Von Michael so entschieden am 20. Dezember 2026 (Entscheid a).
- Gleiche Tipps ergeben dieselbe Stufenfolge, unabhängig von der Bildrate (Entscheid nur an Ereignissen in Spielzeit). Kein `Math.random`, keine Uhrzeit.
- **Standardwerte = bisheriges Verhalten:** `steigt = false` und die Tiere Schildkröte und Otter ergeben bitgleich die Reihen von heute. Der Fisch ändert sich bewusst (neuer Abstand). Seeds werden nicht gespeichert und nicht als Code gezeigt; es gibt keine alten Fahrten, die gleich bleiben müssten.

### Oberfläche (technisch)

- **`FlussOptionen`:** `tempo` entfällt; neu `hoechst: Tempo`, `vorwahl: Tempo`, `steigt: boolean`; `onStart(wahl: Tempo | "")` meldet das gewählte Tier (`""`, wenn keine Wahl gezeigt wurde). `test` behält `wiederText` und `onWieder`; `onTempo` entfällt.
- **Fahrt:** Sie wird wie heute beim Start gebaut (mit der Vorwahl) und bei jedem Antippen eines Tiers aus demselben Seed neu gebaut (rein, billig). Die Zahl der Abschnitte hängt nicht vom Tier ab, die Punkte in der Leiste bleiben.
- **Reine Funktionen in `fluss-ui.ts`** (in Vitest prüfbar): `erlaubteTiere(hoechst)`, `tempoSatz(anzahl, steigt)`, `tierWahlHtml(tiere, gewaehlt)` mit `data-fl="tier"`, `data-v`, `aria-pressed`, Name «Otter, Taste 2». Antippen wählt nur (Klassen und `aria-pressed` werden gesetzt, das Fenster wird nicht neu gezeichnet, der Fokus bleibt).
- **Tasten im Zustand `bereit`:** 1 bis 3 und Pfeil links und rechts wählen; Enter oder Leertaste auf «Los» startet.
- **Elternseite:** `flussElternTeil` in `otterspiele.ts` mit Überschrift «Höchstes Tempo», Pillen mit Tierbild, Hinweis, `aria-labelledby` und `aria-describedby`; Aktion `data-act="tempo"` bleibt. Gewählt ist die Pille von `hoechstTier(fluss.tempo)`.
- **Testmodus `#fluss`:** die normale Tierwahl mit allen drei Tieren (`hoechst = "flott"`; Vorwahl beim ersten Öffnen siehe Nachtrag), Zeile «Testfahrt: nichts wird gespeichert» bleibt, die eigene Tempo-Reihe entfällt. Die Wahl lebt nur in `S.testTempo` und bleibt für «Nochmals fahren (Test)». Es wird weiter nichts gebucht und nichts gespeichert.
- **Testanker:** `data-tier` (Wahl) und `data-stufe` (Versatz) am Wurzelelement `.fluss`, nicht sichtbar. Wellen und Bugwelle als reine Funktion, siehe Nachtrag.

### Datenformat

**Speicher bleibt Version 3, Schlüssel `zahlenotter.v3`** (additiv wie H, K, U, Z und `muschel`). Begründung: Ein neuer Schlüssel würde einer älteren App den ganzen Fortschritt nach dem Update verbergen; hier kommt ein Feld dazu, und die Werte von `fluss.tempo` bleiben dieselben.

| Feld | Bedeutung |
|---|---|
| `fluss.kindTempo` (neu) | `""` (noch nie gewählt), `"gemuetlich"`, `"normal"`, `"flott"`: letzte Wahl des Kindes, gesetzt nur mit «Los» |
| `fluss.tempo` (neue Bedeutung) | höchstes Tier, das die Eltern erlauben. Gleiche Werte wie bisher: `"gemuetlich"` = nur Schildkröte, `"normal"` = Schildkröte und Otter, `"flott"` oder `""` = alle drei |

- **Migration = Ergänzung beim Laden:** `cleanFluss` setzt ein fehlendes oder ungültiges `kindTempo` auf `""`. `fluss.tempo` wird nicht umgeschrieben; `hoechstTier(tempo) = tempo || "flott"` deutet es. `""` bleibt «Eltern haben nie gewählt».
- **Vorwahl:** `tierVorwahl(kindTempo, hoechst, wenigerBewegung)`: die letzte Wahl, sonst Otter, bei «Bewegung reduzieren» Schildkröte; liegt sie über der Grenze, das schnellste erlaubte Tier.
- **Schreiben:** `fahrtBeginnt(fluss, wahl = "")` setzt `kindTempo` nur, wenn eine Wahl gezeigt wurde (mindestens zwei Tiere). Antippen und «Zurück» speichern nichts. Bei Grenze «Schildkröte» bleibt die frühere Wahl stehen und gilt wieder, wenn die Eltern die Grenze heben.
- **Zurücksetzen:** `fluss.tempo` bleibt (Einstellung der Eltern), `kindTempo` wird leer (Entscheid c von Michael, 20. Dezember 2026).
- **Ältere App (vor Ticket 38):** liest den Stand weiter, versteht `fluss.tempo` als festes Tempo wie früher und verwirft beim Speichern `kindTempo` (nur die Vorwahl geht verloren, nur bei einem Rückschritt der App). Gleiche bekannte Grenze wie bei `muschel`.
- **Ohne Speicher:** Die Wahl gilt für die Fahrt, die Vorwahl ist beim nächsten Mal wieder der Otter.
- **Tests mit altem Stand (Regel 1):** ein echter v3-Stand vom Stand Ticket 39 ohne `kindTempo` als feste Probe (alles gleich, `kindTempo` leer, Eltern-Tempo gleich), dazu v2 und v1 über die Kette, kaputte Werte, Rundreise, alte Schlüssel Byte für Byte, fehlender und werfender Speicher.

### Datenschutz

Gespeichert wird genau ein neuer Wert, lokal: die letzte Wahl des Kindes als eine von vier kurzen Kennungen. Zusammenstösse, Stufen, Zeiten und Seeds werden nie gespeichert und verlassen `fluss.ts` nicht (`onEnde` meldet weiter nur `entdeckt` und `frueh`). Keine Übertragung, keine neue Abhängigkeit, die drei Tierbilder sind SVG im Code.

### Wirkung auf bestehende Tests und Kriterien

| Bestehend | Wirkung |
|---|---|
| AK-13.9 «das Tempo steigt nie» | abgelöst durch AK-38.6, AK-38.7, AK-38.12. T-13.9.2 (kein Feld, das das Tempo erhöht) und der Satz dazu werden umgeschrieben; T-13.9.1 (Dichte), T-13.9.3 (kein Zähler der Zusammenstösse, weder Feld noch Anzeige) und T-13.9.4 bleiben wörtlich |
| AK-13.7 «Vorlauf mindestens 3 s» (`fluss.test.ts`, `fluss-ui.test.ts`) | neu mindestens 2,5 s, für alle 9 Werte; die Tabelle `ABSTAND` im Test bekommt den neuen Fisch-Wert |
| AK-13.14 `tempoWirksam` | abgelöst durch `hoechstTier` und `tierVorwahl` (AK-38.3, AK-38.13) |
| AK-13.1, AK-13.4, AK-13.17 (`storage.test.ts`) und Proben in `kiosk`, `uhr`, `zauber`, `puzzle` | Vergleiche des Blocks `fluss` bekommen `kindTempo`; die Schleife «nur Zahlen und Kennungen» kennt das neue Feld |
| AK-39.18 Fluss-Fingerabdruck (`muschel.test.ts`) | abgelöst durch AK-38.18: vor der ersten Änderung wird ein Fingerabdruck nur über Schildkröte und Otter berechnet (Reihen und Ablauf); er bleibt mit `steigt = false` gleich. Der bisherige über drei Tempi fällt weg, ein neuer über alle Tiere mit und ohne Anstieg wird festgehalten |
| AK-39.12 T-39.12.4 (Teil «Flussfahrt» wörtlich, drei feste Stile) | abgelöst durch AK-38.13 (der Test sagt selbst «#38 räumt sie auf») |
| Testmodus `#fluss` (`fluss-ui.test.ts`) | `onStart: () => {}` wird `onStart: (t) => { S.testTempo = t; }`; weiter kein `save(`, kein `Store.`, kein `S.fluss =` |
| AK-13.15 «stilles Wasser» | die geprüfte Zeile `const scroll = weniger ? 0 :` bleibt |

### Zusammenspiel mit Ticket 39

Gemeinsamer Korb, Preis, `fluss.offen`, Wahlkasten und Fenster «Otter-Spiel» bleiben unverändert; die Tierwahl kommt erst danach im Startfenster der Flussfahrt. `OTTER_SPIELE`, `preis` und `ELTERN_ABSATZ` ändern sich nicht (die Fahrt dauert weiter 90 s, Sicherung 120 s). `otterElternHtml` bekommt den Teil «Flussfahrt» neu aus `flussElternTeil` statt aus `ui.ts`. Die Muschelsuche ist nicht berührt.

### Nachtrag vor dem Bau (20. Dezember 2026)

Nach den Testfällen (`docs/tests/38-flussfahrt-tempo.md`, Befunde 1 bis 11) und Michaels Entscheiden vom 20. Dezember 2026. Gilt für den Bau; wo es dem Text weiter oben widerspricht, gilt dieser Nachtrag.

**Entscheide von Michael (20. Dezember 2026, Befund 10).** Die drei Rückfragen aus dem Entwurf sind entschieden, dazu zwei Fragen des Testers:

| | Entscheid | Wirkung im Entwurf |
|---|---|---|
| a | Nach Zusammenstössen fliesst der Fluss nur langsamer (und es kommen weniger Hindernisse); der Fahrplan bleibt fest und ist vor der Fahrt geprüft | wie entworfen (Determinismus, «Bewusste Vereinfachung») |
| b | Fisch dichter: Mindestabstand 1,1 s, in der Fahrt bis 1,0 s | wie in der Tabelle des Tempomodells |
| c | «Fortschritt zurücksetzen» leert nur die Wahl des Kindes; das Höchsttempo der Eltern bleibt | wie unter Datenformat, «Zurücksetzen» |
| d | Fahrt mit nur 1 Abschnitt: der Satz «Unterwegs wird der Fluss etwas schneller.» fehlt, wie bei «Bewegung reduzieren» | neue reine Funktion `wirdSchneller` (unten) |
| e | Beim schnelleren Tier etwas mehr Fische im Fluss ist in Ordnung; gleiche Chance je Reihe, höchstens 20 je Fahrt; Schildkröte und Otter bleiben wie heute | Fahrplan unverändert; AK-38.12 neu gefasst (unten) |

**Satz zum Anstieg (Entscheid d).** In `fluss.ts`, rein: `wirdSchneller(steigt, abschnitte) = steigt && abschnitte >= 2`. Ab 2 Abschnitten gibt es Reihen in Zone 1 (ab 22,5 s, Fahrt 36 s, letzte Reihe spätestens bei 33 s), der Anstieg tritt also wirklich ein; bei 1 Abschnitt (18 s) nie. `tempoSatz(tiere, schneller)` in `fluss-ui.ts` bekommt als zweites Argument `wirdSchneller(steigt, fahrt.abschnitte)`, nicht mehr `steigt` allein; die Signatur bleibt zweistellig, die Fälle T-38.2.4 und T-38.10.4 gelten unverändert. Dasselbe gilt für die Ansage beim Öffnen (`sag(...)`). `fahrplan` und `naechsteStufe` behalten `steigt`; bei 1 Abschnitt hat es dort ohnehin keine Wirkung (Zone 0, keine Grenze vor dem Ziel). Gilt im Testmodus genauso. Welche Blase übrig bleibt, wenn der Satz fehlt, legt die UX fest (Befund 3).

**AK-38.12, Langfassung neu (Entscheid e, Befund 2):** «Kein Druck (ersetzt AK-13.9 in diesem Punkt): Das Tempo gibt keine Belohnung und kein Lob. Je Reihe ist die Chance auf einen Fisch bei jedem Tier gleich (45 %), höchstens 20 Fische je Fahrt, alle Fische sind gleich viel wert. Futterpreis und Zählfrage hängen nicht vom Tier ab. Schnellere Tiere haben mehr Reihen und darum im Mittel etwas mehr Fische; das ist so gewollt (Michael, 20. Dezember 2026). Zusammenstösse werden nie gezählt angezeigt. Kein Verlieren.» Ersetzt den Satz «Fische, Futterpreis und Zählfrage hängen nicht vom Tier ab».

**Testmodus `#fluss`: Vorwahl beim ersten Öffnen (Befund 4).** `S.testTempo` ist beim ersten Öffnen `""`. Vorgewählt ist dann `tierVorwahl("", "flott", wenigerBewegung())`: der Otter, bei «Bewegung reduzieren» die Schildkröte. Der Testmodus liest `fluss.kindTempo` nicht und schreibt es nicht (wie er heute nichts aus dem Speicher braucht); die Fahrt im Testmodus hängt so nicht vom Stand des Kindes ab. Ab dem ersten «Los» gilt `S.testTempo` (auch für «Nochmals fahren (Test)»), nur im Arbeitsspeicher, bis die Seite neu geladen wird.

**Grenzfall: Reihe genau auf der Abschnittsgrenze (Befund 5).** Eine Reihe gehört zum Abschnitt, in dem sie Plitsch erreicht, mit **rechts geschlossenem** Intervall: Abschnitt k (ab 0 gezählt) umfasst die Reihen mit `18 · k < t ≤ 18 · (k + 1)`. Eine Reihe mit `t = 18 · k` (k ≥ 1) zählt also zum **alten** Abschnitt, der an dieser Grenze endet. Begründung: `teilschritt` verarbeitet heute schon bei Gleichstand zuerst die Reihe (`tReihe <= tAbschnitt`), dann das Abschnittsende; der Zusammenstoss steht also in `getroffen`, wenn an derselben Grenze entschieden wird, und die Reihe ist im Moment der Grenze zu sehen (Zone < k). Umsetzung rein und ohne neuen Zähler: `abschnittDerReihe(t) = max(0, ceil(t / ABSCHNITT_S) − 1)`; an der Grenze am Ende von Abschnitt k zählt `stoesseIm(f, k)` die Indizes in `getroffen`, deren Reihe `abschnittDerReihe(reihe.t) === k` hat. Die Zeiten sind auf Millisekunden gerundet und `18 · k` ist ganzzahlig, darum ist die Division auf der Grenze exakt (`36 / 18 = 2`); kein Epsilon. Zusammenstösse in der Schonzeit stehen nicht in `getroffen` und zählen wie bisher nicht. Das Ergebnis hängt nicht von der Bildrate ab, weil die Reihenfolge in Spielzeit entschieden wird (T-38.7.8).

**Testanker Wellen und Bugwelle (Bitte des Testers, T-38.11.6 und T-38.11.7).** In `fluss-ui.ts` als reiner Export ohne DOM und ohne Zeichenfläche:

- Konstanten `WELLE_HALB = { grund: 14, hoechst: 24 }` (halbe Länge in CSS-Pixeln), `WELLE_DECKKRAFT = { grund: 0.35, hoechst: 0.45 }`, `BUGWELLE_FAKTOR = 2` (Länge bei Stufe 1 geteilt durch Länge bei Stufe 0).
- `wellenBild(stufe: number): { halb: number; deckkraft: number; bug: number }`: `stufe` wird auf [0, 1] begrenzt (`NaN` und unendlich ergeben 0), dann linear: `halb` 14 / 19 / 24, `deckkraft` 0,35 / 0,40 / 0,45, `bug` 1 / 1,5 / 2 (Faktor auf die Grundlänge), auf 3 Stellen gerundet.
- Zeichnen ruft `wellenBild(weniger ? 0 : bildStufe(f))` auf. Wellenhöhe (6 px), Abstand (60 px) und Zahl der Wellen bleiben; nur `halb` ersetzt die feste 14 und `deckkraft` die feste 0,35. Die Bugwelle ist `bug × Grundlänge × Grösse von Plitsch`; die Grundlänge (Anteil an der Grösse von Plitsch) übernimmt Dev aus dem Bild der UX (`ipad-quer-wellen.png`) als benannte Konstante. Bei `weniger` wird keine Bugwelle gezeichnet. Die Farbe kommt wie die übrigen Farben im Zeichnen aus einem Token.
- `bildStufe(f)` bleibt in `fluss.ts` (rein). Damit sind T-38.11.6 und T-38.11.7 automatisch prüfbar; ob es gut aussieht, bleibt Sichtprüfung (B-38.8) und Handprüfung (H-38.2).

**Namen (Befund 1, zur Kenntnis).** Auf dem Stand von Ticket 39 sind `--tier-…` (Farben der Muschel-Tiere, von T-39.1.5 als Familie gelesen) und `tierBild` (`muschel-ui.ts`) vergeben. Die UX legt für Tierknopf, Tokens und Tierbilder neue Namen fest; der Entwurf übernimmt sie ohne Umbau (es sind nur Namen). Vorgabe aus Sicht der Architektur: keine Vorsilbe `--tier-` und kein Export `tierBild` in `fluss-ui.ts`, damit die Tests von Ticket 39 unverändert bleiben (AK-38.18).

### Grösse, Risiko, offen

**Grösse: mittel. Risiko: mittel.** Speicher: klein (ein additives Feld). Logik: mittel (Kern eines gut getesteten Moduls; die Standardwerte halten das bisherige Verhalten). Spielgefühl: nur mit dem Kind prüfbar. Typcheck, Tests und Build prüft in der Cloud-Sitzung nur die Pipeline.

**Handprüfungen (echtes iPad, mit dem Kind):** H-38.1 Fisch mit 2,5 s Vorlauf und 1,0 s Abstand: machbar oder wildes Tippen? H-38.2 Merkt sie das schnellere Wasser, ohne Stress? H-38.3 Wirkt der Übergang an der Abschnittsgrenze ruhig (keine Reihe ruckt)? H-38.4 Tierknöpfe mit dem Finger, Hochformat, Safari-Leisten. H-38.5 Wählt sie immer den Fisch, stösst sie oft an? H-38.6 Abschnitt 1 mit dem Fisch zu lang ruhig (spätere Frage der Pädagogin)? H-38.7 «Bewegung reduzieren» am Gerät.

## Startseite (Ticket 20)

Die Startseite baut ihre Spielkarten aus einem **Register** (`src/spiele.ts`) mit reinen Funktionen in `src/start.ts`; beide sind getypt und ohne Browser getestet (`tests/start.test.ts`).

- **Register:** `SPIELE` enthält nur gebaute Spiele, heute Mustermauer (`M`), Reihenpfad (`R`), Hunderter-Puzzle (`H`, seit Ticket 17) Otter-Kiosk (`K`, seit Ticket 18, `seit: 3`, `artikel: "der"`, Satz «Zähle Franken und Rappen.») und Otter-Uhr (`U`, seit Ticket 19, `seit: 4`, `artikel: "die"`, Satz «Lies die Zeit auf der Uhr.», Bild Zifferblatt mit zwei Zeigern), alle mit `pfad: true`. Feste Reihenfolge: Mustermauer, Reihenpfad, Hunderter-Puzzle, Otter-Kiosk, Otter-Uhr. `pfad: true` heisst Chip «Station k von n», Stationsbalken, Stationsname und «Pfad ansehen»; `id` ist dann ein Aufgabentyp mit Stationen in `ZO.STATIONS` (ein Test prüft das). `spielName(id)` ist die eine Quelle für den Namen (Pfad, Elternseite, Fehlertabelle); die frühere Tabelle `GAME_NAME` in `ui.ts` gibt es nicht mehr. Seit Ticket 17 trägt jeder Eintrag `seit` (Stand, mit dem das Spiel dazukam: Mauer und Reihe 1, Puzzle 2) und `artikel` («der», «die», «das»). Abgeleitet: `NEUESTER_STAND` (höchstes `seit`) und `PFAD_SPIELE` (Kürzel der Spiele mit Pfad in der Reihenfolge des Registers; Elternseite: Kacheln, Pfad-Zeilen, Fehlertabelle).
- **Bilder:** `bild` ist SVG als Text mit `aria-hidden="true"`, ohne feste Farben: Farben nur über die Klassen `linie`, `akzent`, `flaeche`, seit Ticket 17 auch `luecke` (gestricheltes oranges Kästchen) und `ziffer` (CSS `.ico .linie{stroke:var(--teal)}` usw.), nicht über `var()` in SVG-Attributen. Ein Test prüft: kein `#…`, kein `rgb(`, kein `<script`.
- **`start.ts`:** `startHtml(daten, spiele = SPIELE)` liefert Kopf (`<header class="kopf">`: Plitsch, Blase, Fische, Geschenktext mit Balken, Futterkorb, Knopf «Flussfahrt» orange mit Korb-Bild nur bei offener Fahrt und Futter im Korb), die Liste `<ul class="spiele" aria-label="Spiele">` und `<nav class="erwachsene" aria-label="Für Erwachsene">` (Papierblatt, Blatt prüfen, Eltern). Je Karte `<li class="spiel" aria-labelledby="spiel-<id>">` mit `<h2 id="spiel-<id>">`; die Knöpfe tragen `aria-describedby="spiel-<id>"`. Aktionen unverändert: `data-act="start"` bzw. `data-act="pfad"` mit `data-type="<id>"`. Ohne Pfad (oder ohne Station) steht nur «Los geht’s», ganz breit (`.spiel-knoepfe.allein`). Alle Texte gehen durch `esc`.
- **Texte:** `geschenkText` mit Fall und Einzahl («Noch 3 Fische bis zum Schal», «Noch 1 Fisch bis zur Brille», «Plitsch hat alle Geschenke!»); Stufen `GESCHENK_STUFEN` = 0, 6, 15, 30, die `ui.ts` mitbenutzt. `stationsAnteil(k, n)` = k / n in ganzen Prozent, 0 bis 100.
- **`ui.ts`:** `homeHtml()` ist eine dünne Hülle: wählt den Satz (Korb-Satz oder Gruss; Merker-Logik in `render()` unverändert), baut `StartDaten` aus dem Zustand (`station` über `Pfad.nummer`, `ZO.STATIONS`, `ZO.stationInfo`) und ruft `Start.startHtml`. `otter()`, `fishIcon()` und `Fluss.korbIcon` gehen als Text hinein.
- **Breite:** `render()` setzt als Erstes, vor dem Rücksprung der Flussfahrt, die Klasse `start` am `#app`, nur wenn die Startseite gezeigt wird. Nur `#app.start` darf ab 1000 px bis `--app-breit-start` (1100 px) breit werden; alle anderen Seiten bleiben bei 980 px.
- **CSS:** Abschnitt `/* Startseite (Ticket 20) */` in `style.css`, Raster `repeat(auto-fill, minmax(var(--karte-min), 1fr))` (300 px: iPad hoch 2 Spalten, quer und Desktop 3, Natel 1). Neue Tokens im bestehenden `:root`: `--abstand-s/m/l`, `--rund-karte`, `--rund-ico`, `--rund-gross`, `--touch` (48 px), `--schrift-klein`, `--schrift-spiel`, `--schrift-blase`, `--karte-min`, `--ico-b`, `--ico-h`, `--plitsch-start`, `--stationsbalken`, `--erwachsene-rand`, `--spur-b`, `--spur-h`, `--knopf-schalter`, `--app-breit-start`. Ab 1000 px steht der Kopf in einer Reihe. Die Natel-Werte stehen im einen Block `@media (max-width:600px)`. Die alten Regeln der Startseite (`.hero`, `.worlds`, `.world*`, `.switch*`, `.footer-links`, `.world-btns`, `.korbzeile`) sind entfernt.
- **Schalter «Automatisch weiterkommen» auf der Elternseite:** im Bereich «Pfad», `<button class="schalter" role="switch" aria-checked="true|false" data-act="adaptive">` mit Spur und dem Zustand als Wort («an»/«aus»), darunter «4 von 5 Aufgaben sicher = nächste Station» (`aria-describedby`). Mindestens 48 px über `min-height:var(--touch)`. Hatte der Schalter den Fokus, bekommt er ihn nach dem Neuzeichnen zurück (`fokusNach` in `render()`). Die Startseite hat keinen Schalter mehr.
- **Satz «Neu: …» (seit Ticket 17):** `neuSatz(gesehen, spiele)` in `start.ts` liefert «Neu: das Hunderter-Puzzle!» für alle Spiele mit `seit > gesehen` (mehrere in einem Satz: «Neu: das Hunderter-Puzzle und der Otter-Kiosk!»), sonst leer. `render()` in `ui.ts` wählt ihn nur auf der Startseite, nur wenn kein Korb-Satz dasteht und `hinweise.spiele < NEUESTER_STAND` (Reihenfolge Korb-Satz, «Neu: …», Gruss). Gemerkt wird erst, wenn der Satz wirklich auf der Startseite steht (`hinweise.spiele = NEUESTER_STAND`, sofort gespeichert). Verlassen der Startseite oder Start der Flussfahrt leert `S.neuSatz`.
- **Aufräumen nach Ticket 20 (mit Ticket 17):** Der Stilblock der Startseite benutzt nur noch Tokens; neu im `:root`: `--plitsch-start-breit`, `--balken-h`, `--abstand-xs`, `--rand-fein`, `--rund-pille`, `--geschenk-basis`, `--geschenk-min`, `--ico-rand`, `--knopf-polster`, `--spur-rand`, `--abstand-bild`, `--schatten-karte`. `esc` steht nur noch in `start.ts`.
- **Speicher:** Ticket 20 brauchte keine Migration; `adaptive` bleibt, `zuruecksetzen` behält die Einstellung. Der Merker `hinweise.spiele` kam mit Ticket 17 (siehe «Speicher»).

## Hunderter-Puzzle (Ticket 17)

Ein Teil ist ein zusammenhängendes Stück der Hundertertafel (ab 1) bzw. des Zwanzigerfelds (Stufe 1). Nach rechts 1 mehr, nach unten 10 mehr. Genau eine Zahl ist gegeben. Logik in `src/puzzle.ts` (rein, getypt), Einbau über `logic.ts` (Typ `H`) und `ui.ts`.

**Abhängigkeit:** `puzzle.ts` importiert aus `logic.ts` nur Typen (`import type { Rng, Task }`) und bekommt den Zufall als Argument; `logic.ts` importiert `genPuzzle`, `tagsOfPuzzle`, `PUZZLE_DIMS`, `puzzleHinweis`, `hinweisText` und reicht `pfeileCost`, `togglePfeile`, `kanten`, `nachbarSenkrecht`, `nachbarPuzzle`, `zellLabel`, `tafelFelder`, `tafelLabel`, `tafelName`, `loesePuzzle` weiter. Kein Kreis beim Laden.

**Tafel:** 10 Spalten, `zahl(r, c) = TAFEL_START + 10·r + c` mit `TAFEL_START = 1`. Zahlenraum 20 = 2 Zeilen, 100 = 10 Zeilen. Das Tausenderbuch kann später als Versatz dazukommen.

**Formen:** `FORMEN` (Name und Zellen `[zeile, spalte]`) mit 16 Formen in fünf Gruppen (`GRUPPEN`): `reihe3`; `L3`; `kreuz`; `formen4bis5` (`T4`, `L4`, `quadrat`, `treppe4`, `T5`); `gross6bis7` (`rechteck6`, `treppe6`, `langesT6`, `haken6`, `U6`, `Z6`, `haus7`, `U7`). `varianten` erzeugt Drehungen und Spiegelungen ohne Doppelte, fest sortiert (Determinismus). Umriss höchstens 4 Spalten × 3 Zeilen (`MAX_BREITE`, `MAX_HOEHE`), im Zwanzigerfeld höchstens 2 Zeilen.

**Stationen** (`PUZZLE_DIMS`, Stellschrauben Zahlenraum, Teil, Lage der gegebenen Zahl, Pfeile; fett = Standard-Station):

| Id | Name | Raum | Teil | Lage | Pfeile |
|---|---|---|---|---|---|
| 1a | Nebeneinander bis 20 | 20 | `reihe3` | nah | gratis |
| **1b** | Untereinander bis 20 | 20 | `L3` | nah | gratis |
| 2a | Kreuz in der Hundertertafel | 100 | `kreuz` | nah | gratis |
| 2b | Neue Formen | 100 | `formen4bis5` | nah | gratis |
| 2c | Zahl am Rand | 100 | `formen4bis5` | `rand-2-3` | gratis |
| **2d** | Pfeile für 1 Punkt | 100 | `formen4bis5` | `rand-2-3` | kostet |
| 3a | Grosse Teile | 100 | `gross6bis7` | nah | kostet |
| **3b** | Weit weg denken | 100 | `gross6bis7` | `rand-3-4` | kostet |

Je Schritt eine Stellschraube, ausser bei den Klassenwechseln 1b → 2a (Raum und Teil, ein Kreuz passt nicht ins Zwanzigerfeld) und 2d → 3a (Teil und Lage). Der Platz 3c bleibt frei für das Tausenderbuch; die Standard-Station von Stufe 3 bleibt für immer 3b, damit `H3-…`-Codes gültig bleiben. `pfad.ts` und `progress.ts` brauchen keine Änderung (Zeilen 2, 4, 2; «Station k von 8» kommt aus `STATIONS.H`).

**Generator `genPuzzle(rng, dims)`:** Form aus der Gruppe, Variante, Lage `r0`, `c0` so, dass das Teil ganz in der Tafel liegt (kein Teil ragt über den Zeilenrand, keine Zeile von 50 zu 51). Kästchen in Lesereihenfolge (Zeile, dann Spalte), damit Tab, → und ← ohne Änderung gelten. Gegebene Zahl aus `kandidaten(zellen, lage)`: `nah` = kleinste Weite (grösste Schrittzahl bis zum entferntesten Kästchen), davon die mit den wenigsten Kästchen in dieser Weite (Mitte des Teils); `rand-a-b` = grösste Weite zwischen a und b (ein Ende des Teils). Ohne Kandidat neuer Versuch, höchstens 400, dann Fehler wie bei Mauer und Reihe.

**Löser und Eindeutigkeit:** `loesePuzzle` geht von der gegebenen Zahl über `kanten` (rechts +1, unten +10, links −1, oben −10). Eindeutig heisst: alle Kästchen erreicht und Ergebnis gleich `sol`; mit genau einer gegebenen Zahl und ohne Zeilenumbruch gibt es keine zweite Lösung.

**Felder am `Task` (nur H, nichts davon wird gespeichert):** `zellen` (Lage je Kästchen, Reihenfolge wie `sol`), `breite`, `hoehe`, `tafel` (`raum`, `r0`, `c0`), `form`, `pfeileFree`, `pfeileOn`, `pfeilePaid`. `given` hat genau ein `true`; `showSteps` ist `null`, `eq` gibt es nicht.

**Hilfen:**
- **Hilfe-Knopf** (zweistufig wie Ticket 5): `puzzleHinweis` wählt das erste leere Kästchen in Lesereihenfolge, das an eine bekannte Zahl grenzt (gegeben oder schon richtig); Bezug ist die gegebene Zahl, wenn sie daneben liegt, sonst die nächste bekannte in Lesereihenfolge. 1. Druck: «Fang hier an: gleich über der 47. …» (`lageWort`: «über der», «unter der», «links von der», «rechts von der»). 2. Druck deckt auf (1 Hilfepunkt): «Ich habe dir ein Kästchen verraten. Jetzt du!». Texte von Mauer und Reihe unverändert.
- **Pfeile:** `pfeileCost` = 0 bis Station 2c oder wenn in dieser Aufgabe schon bezahlt, sonst 1. `togglePfeile`: Einblenden kostet ab 2d einmal je Aufgabe 1 Hilfepunkt (`hintsUsed + 1`, `pfeilePaid`), Ausblenden und erneutes Zeigen gratis. `ui.ts` (`doPfeile`) zählt `stats.hints + 1` beim Einblenden. Die Schildchen («→ +1» gestapelt, «↓ +10») liegen zwischen den Kästchen, nur bei `pfeileOn`, nie auf dem Blatt; der Abstand `--pz-gap` bleibt immer gleich. Darüber im festen Platz (`.rechnung-platz`) die Legende («→ +1 ↓ +10», `role="status"`).
- **Tasten ↑/↓:** seit Ticket 24 nicht mehr «nur dieselbe Spalte», sondern `nachbarPuzzle` (zuerst dieselbe Spalte, sonst die nächste Zeile im selben Puzzle, dann die Aufgabe darüber bzw. darunter); Einzelheiten unter «Pfeiltasten ↑/↓ (Ticket 24)».
- **Vorlesen:** `zellLabel` («Kästchen über der 47, leer», entfernt «Kästchen in Zeile 2, Spalte 3»); Gitter mit `role="group"`.

**Oberfläche (`ui.ts`):** Brett über die Tabelle `BRETT = { M, R, H }` (`puzzleHtml`: CSS-Raster `.puzzle` mit `--cols`, leere Plätze unsichtbar, Kästchen über das vorhandene `cellHtml`). `platzHtml` statt `rechnungHtml` (M Rechnung, H Legende, R nichts). Sätze mit «Kästchen» statt «Feld» über `saetze(type)` (`SAETZE_FELD`, `SAETZE_KAESTCHEN`; Mauer und Reihe wörtlich gleich). Fenster nach dem Lösen mit kleiner Tafel (`tafelFelder`, `tafelLabel`, Plitsch dort 110 px). Papierblatt: 8 Teile in 2 Spalten (`.sheet .tasks.h`), Kasten «→ 1 mehr ↓ 10 mehr», keine Tafel; Name über `spielName`. Elternseite: Kachel «Puzzles gelöst» (Tabelle `GELOEST` in `ui.ts`), Pfad-Zeile und Fehlertabelle über `PFAD_SPIELE`. Prüfmodus, QR und Flussfahrt laufen unverändert (`parseCode` kennt H). Fehlerarten unverändert: eine verrutschte Zeile (67 statt 57) ist ein Zehnerfehler.

**Tokens** (`:root`, Abschnitt `/* Hunderter-Puzzle (Ticket 17) */` vor dem Natel-Block): `--pz-max` (88 px), `--pz` = `max(var(--touch), min(var(--cw), var(--pz-max)))` (quadratisch, nie unter 48 px; die Zellen von Mauer und Reihe bleiben unverändert), `--pz-gap` (30 px), `--pfeil-schrift` (13 bis 17 px), `--tafel` (30 px), `--tafel-schrift` (12 px), `--tafel-luecke`, `--legende-schrift` (24 px), `--blatt-pz` (50 px). Natel im einen Block `@media (max-width:600px)`: `--pz-gap` 24 px, `--pfeil-schrift` 12 px, `--tafel` 26 px, `--tafel-schrift` 11 px, `--legende-schrift` 20 px. Zusätzlich `@media (min-width:601px) and (max-height:950px)` (niedrige Fenster, Desktop 1280 × 900, iPad quer): `--pz-max` 76 px, `--pz-gap` 26 px. Nicht verwechseln: `--pfeil` (72 px) gehört der Flussfahrt. Druck: `.sheet .puzzle` 13 mm.

**Tests:** `tests/puzzle.test.ts` (AK-17.1 bis AK-17.17: Generator je Station, Formen, Stationen und Pfad, Codes mit Fingerabdruck, Speicher, Prüfen, Hilfen, Pfeile, Fenster, Tastatur, Tokens, Vorlesen, Blatt, Startseite, Elternseite, keine feste Liste der Spiele in `ui.ts`), dazu `tests/storage.test.ts` und `tests/start.test.ts`.

## Pfeiltasten ↑/↓ (Ticket 24)

Die Tasten ↑ und ↓ gelten in allen Aufgaben und auf dem Papierblatt «prüfen». Die Regel steht einmal, rein und getypt, in `src/navigation.ts`; die Oberfläche liefert nur die Lage der Felder.

- **Allgemeine Regel `feldSenkrecht(felder, aktiv, richtung)`** (AK-24.1): Unter den offenen Feldern (leer oder orange) mit Mittelpunkt `x`, `y` und Höhe `h` zuerst die senkrecht nächste Zeile in der Richtung, darin das waagrecht nächste Feld; bei Gleichstand (bis einen halben Punkt) das frühere in der Liste, also das linke. Gleiche Zeile heisst: Mitten weniger als eine halbe Feldhöhe auseinander. Gibt es keines, kommt `null` zurück und das aktive Feld bleibt.
- **Oberfläche (`pfeilSenkrecht` in `ui.ts`):** liest die Lage aller Felder `[data-act="cell"]` über `getBoundingClientRect` und ruft `feldSenkrecht`. So gilt die Regel ohne Weiche für Mauer, Reihe und Kiosk (und jedes neue Spiel), auch über die Grenzen der Aufgaben eines Blatts hinweg (AK-24.5). Die Seite scrollt nicht mit (`preventDefault`); das neue Feld wird nur bei Bedarf ins Bild geholt (`feldZeigen`, AK-24.7). Bei offenem Fenster oder Angebot und in Eingabefeldern wirken die Tasten nicht (AK-24.6).
- **Puzzle (`nachbarPuzzle` in `puzzle.ts`, Nachbesserung auf Michaels Wunsch, 4. Dezember 2026):** Die Lage auf dem Bildschirm genügt dort nicht, weil die gegebene Zahl und richtige Kästchen dazwischen liegen. Darum zuerst `nachbarSenkrecht` (nächstes offenes Kästchen derselben Spalte, über gegebene und richtige hinweg), sonst `feldSenkrecht` auf dem Raster des Puzzles (Zeile, Spalte als `y`, `x`), also die nächste Zeile im selben Puzzle, waagrecht am nächsten. Erst wenn das Puzzle in der Richtung nichts Offenes mehr hat, geht es über die Lage auf dem Bildschirm zur Aufgabe darüber bzw. darunter (ohne die übrigen Kästchen desselben Puzzles).
- **Feldlage über einen Rahmen (seit Ticket 31, allgemein):** Ein Feld mit `data-lage-x="rahmen"` zählt für `feldSenkrecht` waagrecht in der Mitte des nächsten umgebenden Elements mit `data-lage-rahmen` statt in seiner eigenen Mitte (`mitteX` in `pfeilSenkrecht`, `ui.ts`); senkrecht und in der Höhe zählt weiter das Feld selbst. Ohne diese Attribute bleibt alles wie bisher. Gebraucht vom Zauberquadrat: Das Eingabefeld des Schilds in 3c sitzt rechts neben «Zauber-summe», das Schild steht aber mittig über dem Quadrat; so führt ↓ aus dem Schild in die Mitte der nächsten Reihe und ↑ aus Reihe 1 ins Schild (AK-31.16, Entscheid von Michael zur Nachbesserung, 9. Dezember 2026). Keine Weiche auf den Typ, keine eigene Nachbarfunktion.
- **Regel für neue Spiele (Vorgabe von Michael, AK-24.1):** Jedes neue Spiel braucht ↑/↓ mit einem Test. Reicht die Lage auf dem Bildschirm (der Normalfall), genügt ein Test mit `feldSenkrecht` und der Lage der Felder des Spiels; braucht das Spiel eine eigene Ordnung wie das Puzzle, kommt sie als reine Funktion ins Spielmodul (nach dem Muster `nachbarPuzzle`) und wird vor `feldSenkrecht` gefragt.
- **Tests:** `tests/navigation.test.ts` (AK-24.1 bis AK-24.8), dazu `tests/puzzle.test.ts` (AK-17.11) und `tests/kiosk.test.ts`.

## Keine doppelten Aufgaben (Ticket 18 und Ticket 28)

Weder in einer Einheit noch auf einem Papierblatt kommt eine Aufgabe zweimal vor. Alles steht in `logic.ts` und ist ohne Browser getestet.

- **Schlüssel `aufgabenSchluessel(t)`:** zwei Aufgaben mit gleichem Schlüssel sind für das Kind dieselbe. **Gleiche Zahlen gelten als gleiche Aufgabe, auch mit anderen Lücken** (Entscheid von Michael, 5. Dezember 2026). Mauer und Reihe: Typ und die Lösungszahlen in ihrer Lage (`M:` bzw. `R:` + `sol`), ohne die gegebenen Felder; eine umgekehrte Reihe ist eine andere Aufgabe. Puzzle: Zahlenraum der Tafel und die Zahlen der Kästchen sortiert (`H:<raum>:…`), welche gegeben ist, zählt nicht. Spiele über die Schnittstelle liefern einen eigenen Schlüssel über das freiwillige Feld `schluessel` in `SpielLogik` (Kiosk: `schluesselKiosk`, gleiche Stücke als Multimenge bzw. gleicher Kauf).
- **Einheit `ziehAufgabe(type, station, bisher)`:** zieht neue Codes, bis der Schlüssel nicht in `bisher` steht, höchstens `DOPPEL_VERSUCHE` = 30 Versuche; danach gilt die letzte (nie eine Endlosschleife). Jede Aufgabe behält ihren eigenen gültigen Code. `ui.ts` führt die Liste `S.session.schluessel` nur im Arbeitsspeicher, auch nach «Leichtere Aufgabe»; nichts davon wird gespeichert.
- **Blatt `makeSheet(code)`, alle Spiele:** Aufgabe n hat den Zufallsstart `<Code>/<n>`; wäre sie gleich wie eine frühere des Blatts, `<Code>/<n>/2`, `<Code>/<n>/3` … (höchstens `BLATT_VERSUCHE` = 50). Bei gemischten Blättern (`blattStation`) gilt die Station der jeweiligen Aufgabe. Derselbe Code ergibt immer dasselbe Blatt, damit Druck, QR und «Blatt prüfen» weiter nur über `makeSheet(code)` laufen.
- **Alte Codes:** Blätter ohne Doppel ergeben bitgleich dieselben Aufgaben wie auf `main` 70ad5ae. Blätter, die ein Doppel hatten, ändern sich bewusst in den ersetzten Aufgaben (Entscheid von Michael, 4. und 5. Dezember 2026); ein schon gedrucktes, betroffenes Blatt passt dann beim Prüfen nicht mehr zu diesen Aufgaben. Codes einzelner Aufgaben (Einheit) ändern sich nicht. `tests/blatt.test.ts` hält mit Fingerabdrücken je Station fest, welche Blätter gleich bleiben und wie viele sich ändern, dazu zwei bewusst geänderte Beispiele (`H1-K7P2Q`, `R1B-K7P2Q`).
- **Knappe Stationen:** Reihe 1b hat nur 8 verschiedene Folgen für 6 Aufgaben je Blatt; Reihe 1a, Puzzle 1a und Mauer 1a sind ebenfalls eng. Ein Test prüft je 2000 Blätter, dass sie voll verschieden sind. Ein neues Spiel oder eine neue Station mit weniger verschiedenen Aufgaben als `blattAnzahl` würde die 50 Versuche ausschöpfen und doch ein Doppel liefern; der Test AK-28.1 über alle Stationen in `TYPEN` fängt das.
- **Speicher:** keine Änderung, keine Migration (Schlüssel und Listen leben nur im Arbeitsspeicher).
- **Tests:** `tests/blatt.test.ts` (AK-28.1 bis AK-28.3), `tests/kiosk.test.ts` (AK-18.19).

## Otter-Kiosk (Ticket 18)

Schweizer Münzen und Noten zählen («Betrag zählen», Stationen 1a bis 3b) und Rückgeld durch Ergänzen («Rückgeld», 3c und 3d). Logik in `src/kiosk.ts` (rein, getypt), Darstellung in `src/kiosk-ui.ts`, beide über die Spielmodul-Schnittstelle (nächster Abschnitt). **Alle Beträge intern in Rappen** (ganze Zahlen).

**Abhängigkeit:** `kiosk.ts` importiert aus `logic.ts` nur Typen und bekommt den Zufall als Argument (wie `puzzle.ts`); `logic.ts` importiert `KIOSK_LOGIK` und den Typ `KioskAufgabe`. `kiosk-ui.ts` importiert aus `logic.ts` und `spielansicht.ts` nur Typen, dazu `kiosk.ts` und `esc` aus `start.ts`. `logic.ts` importiert nie Oberfläche (Test).

**Geld (`GELD`):** 5, 10, 20, 50 Rp. (Rappen, glatter Ring), 1, 2, 5 Fr. (Franken, Punktkranz), Noten 10, 20, 50, 100 Fr. Münzen mit echtem Durchmesser in mm (17,15 bis 31,45), Noten mit echter Breite (126 bis 144 mm, Höhe 70 mm). Höchstens 4 gleiche Stücke (`MAX_GLEICHE`).

**Schreibweise, eine Quelle:** `fmtBetrag(rp, form)`: `felder` «12 Fr. 0 Rp.» (ab Klasse 2, Preisschild), `franken` «12 Fr.» (Klasse 1), `kurz` «3 Fr. 50 Rp.», «4 Fr.», «30 Rp.» (Band, Zählchips). `vorlesBetrag` «3 Franken 90» für Vorleser und Sätze. Nie ein Dezimalpunkt (Test).

**Stationen** (`KIOSK_DIMS`, fett = Standard-Station, für immer fest, sonst werden K-Codes ungültig):

| Id | Name | Geld | Stücke | Summe | Regel |
|---|---|---|---|---|---|
| 1a | Franken bis 10 | 1, 2, 5 Fr. | 2–5 | 3–10 Fr. | geordnet |
| 1b | Franken durcheinander | gleich | 2–5 | 3–10 Fr. | durcheinander (ab hier immer) |
| **1c** | Franken bis 20 | gleich | 3–7 | 11–20 Fr. | |
| 2a | Rappen bis 1 Franken | 10, 20, 50 Rp. | 2–6 | 30–90 Rp. | Fr. mit 0 vorgegeben |
| 2b | Franken und Rappen bis 5 Fr. | dazu 1, 2 Fr. | 3–7 | bis 5 Fr. | Franken und Rappen gemischt, Rappen zusammen unter 1 Fr. |
| **2c** | Franken und Rappen bis 10 Fr. | dazu 5 Fr. | 3–8 | bis 10 Fr. | Fünfliber in jeder Aufgabe |
| 3a | Auch 5 Rappen | dazu 5 Rp. | 3–8 | bis 10 Fr. | 5 Rp. in jeder Aufgabe, Rappen zusammen auch ab 1 Fr. |
| 3b | Noten bis 100 Fr. | dazu Noten 10, 20, 50 Fr. | 3–8 (1–3 Noten, höchstens 7 Münzen) | 11–100 Fr. | |
| 3c | Rückgeld bis 10 Fr. | bezahlt 5 oder 10 Fr. | – | Preis über 2 bzw. 5 Fr. | Waren Glace, Gipfeli, Apfel, Sirup, Weggli |
| **3d** | Rückgeld bis 100 Fr. | bezahlt 20, 50, 100 Fr. | – | Preis über 10, 20 bzw. 50 Fr. | Waren Ball, Buch, Rucksack, Spielzeugboot |

Je Schritt eine Stellschraube (Art, Geld, Ordnung), mit zwei benannten Ausnahmen: 1c → 2a (Klassenwechsel) und 3b → 3c (neue Art). Ein Test prüft das. `pfad.ts` und `progress.ts` brauchen keine Änderung.

**Generator `genKiosk(rng, station)`:** Betrag: Stücke ziehen und verwerfen, bis die Regeln der Station gelten; Anzeige gemischt aus dem Seed, ab 1b nie zufällig schon geordnet. Rückgeld: Preis in 5-Rp.-Schritten mit Rappen, über der Mindeststufe der Bezahlung, nächster ganzer Franken unter dem Bezahlten (immer zwei Sprünge), Rückgeld > 0 und ≠ Preis. Höchstens 400 Versuche, dann Fehler wie bei den anderen Spielen. `sol` im gemeinsamen Format: Klasse 1 `[Fr.]`, sonst `[Fr., Rp.]`; Station 2a `given = [true, false]` mit `sol[0] = 0`. Damit laufen `checkTask`, Sterne, `revealed`, Tab und ←/→ ohne Änderung.

**Feld am `Task`** (nur K, nichts davon wird gespeichert): `kiosk: KioskAufgabe` (`art`, `stuecke`, `geordnet`, `preis`, `bezahlt`, `ware`, `loesung`, `hilfe` mit `ordnen`, `weg`, `vorzaehlen`, `vorzBezahlt`, `spruenge`, `spruengeBezahlt`).

**Eingabe und Prüfen:** `maxStellen`: Fr. 3 Ziffern, Rp. 2 (Rp. 100 oder mehr ist nicht eingebbar). `vorpruefung` vor `checkTask`: `leer` bzw. `leer2` (ein oder beide Felder leer, nie stillschweigend 0) oder `rp5` (Rappen nicht in 5er-Schritten); kein Fehler, nichts wird orange. Danach `checkTask` je Feld wie bei allen Spielen. `befund` nach «falsch», nur für Plitschs Satz, feste Reihenfolge: `preis`, `bezahlt`, `fr1` (Klasse 1), `vertauscht`, `nurFr`, `nurRp`, `beide`. Die Fehlerarten bleiben die vier bisherigen.

**Hilfen:**
- **Werkzeug** (gratis, ein und aus, `werkzeug`): «Ordnen»/«Durcheinander» (Betrag; Noten vor Münzen, nach Wert absteigend, 50 vor 20 Rp.) bzw. «Weg zeigen»/«Weg ausblenden» (Rückgeld; Band Preis → nächster Franken → Bezahltes). In Station 1a kein Knopf. `ui.ts` (`doWerkzeug`) zählt `stats.hints + 1` beim Einschalten.
- **Hilfe Stufe 1** (`hilfe` = `kioskHilfe`): «Vorzählen» (ordnet, Zählchips mit Zwischensummen, das letzte Stück «?»), in Klasse 1 gratis, sonst 1 Hilfepunkt einmal je Aufgabe; «Sprünge zeigen» (Band mit beschrifteten Sprüngen), 1 Hilfepunkt einmal je Aufgabe. `hilfeKosten` liefert das Schild am Hilfe-Knopf (Stufe 2: 1).
- **Stufe 2** «Aufdecken» wie bei allen Spielen über `applyHint` (erstes offenes Feld, Fr. vor Rp., nicht sicher).

**Darstellung (`KIOSK_ANSICHT`):** Tresen mit Markise, Münzen als SVG mit `--d` (mm) mal `--mm`, Noten mit `--w` mal `--nm`, jedes Stück `role="img"` mit ausgeschriebenem Namen; Kauf mit Ware, Preisschild «3 Fr. 70 Rp.» und bezahltem Stück; das Band «Weg» steht im Tresen (`platz` liefert leer). Antwortfelder «Fr.» und «Rp.» (Gruppe «Antwort», Muster wie `cellHtml`). Sätze in `KIOSK_SAETZE` (mit «Feld», dazu `leer2`, `rp5`, Befund-Schlüssel, `wechsel` «Die Franken hast du. Jetzt die Rappen.» beim Wechsel ins Feld Rp.). Fenster nach dem Lösen mit `fensterZeile` («Auf dem Tresen lagen …», «Plitsch bekommt … zurück.»). Keine Farbwerte in `kiosk.ts` und `kiosk-ui.ts` (Test).

**Papierblatt:** 6 Aufgaben in 2 Spalten (`.sheet .tasks.k`), schwarz-weiss, Linien «______ Fr. ______ Rp.» (Klasse 1 nur Fr.), Fuss «Fertig? Prüfe deine Beträge!». `makeSheet` fragt `LOGIK[type].blattStation`: Blatt `K3-…` (Standard 3d) hat Aufgaben 1 bis 4 aus Station 3b und 5 bis 6 aus 3d, mit dem Zufallsstart der jeweiligen Station (`K3b:<Code>/<n>`); alle anderen Blätter sind rein. `checkAll` ruft `vorpruefung` je Aufgabe: `rp5` lässt die Aufgabe offen mit Satz, `leer` läuft wie bisher als «offen».

**Tokens und Stil** (`:root`, Abschnitt «Otter-Kiosk (Ticket 18)»): Farben `--muenze-silber`, `--muenze-silber-d`, `--muenze-gold`, `--muenze-gold-d`, `--note-10`, `--note-20`, `--note-50`, `--note-100`, `--note-rand`, `--tresen`, `--tresen-d`, `--markise`, `--markise-l`, `--schatten-geld`, `--orange-schrift`, `--druck`; Masse `--mm` (3,3 px je mm), `--nm` (1,2 px), `--feld-b`, `--einheit-schrift`, `--schild-schrift`, `--kiosk-max`, `--markise-h`, `--tresen-polster`, `--tresen-min`, `--geld-luecke`, `--zs-schrift`. Eigene Blöcke:
- `@media (orientation:landscape) and (min-width:601px) and (max-height:900px)`: Markise und Tresen schlanker.
- `@media (orientation:landscape) and (min-width:900px) and (max-height:1000px)` (Querformat-Block, seit Ticket 31 bis 1000 px Höhe): **zweispaltig** über die Klasse `spiel-k` (Tresen und Felder links, Plitsch rechts oben). Seit Ticket 33 stehen Knöpfe und Ziffern nicht mehr im Raster, sondern in der Ziffernleiste, ab 501 px Höhe rechts unter Plitsch (siehe «Ziffernleiste (Ticket 33)»). Spalten 1,1 zu 1 (vorher 1,3 zu 1).
- Natel im einen Block `@media (max-width:600px)`: `--mm` 2,55 px, `--nm` 0,82 px, `--feld-b` 76 px, kleinere Schrift.
- Blatt: `.sheet` setzt `--mm` 2,4 px, `--nm` 0,62 px und die Münzfarben auf `--card`/`--druck`; im Druck `--mm` 0,56 mm und `--nm` 0,24 mm.
- `prefers-reduced-motion`: Zählchips ohne Aufleuchten.

**Tests:** `tests/kiosk.test.ts` (AK-18.1 bis AK-18.18: Generator je Station, Grenzen, Stellschrauben, Eingabe, Vorprüfung, Prüfen, Befund, Hilfen und Kosten, Münzen und Noten, Blatt mit Mischung, Codes mit Fingerabdruck, Speicher, Startseite, Tokens, Wächter der Schnittstelle), dazu angepasst `tests/puzzle.test.ts`, `tests/start.test.ts`, `tests/storage.test.ts`.

## Otter-Uhr (Ticket 19)

Analoge Uhr ablesen (volle, halbe, Viertelstunden, Fünfer, jede Minute) und Zeitspannen («Wie lange dauert es?»). **Nur Ziffern, keine Sprechweise** (Entscheid von Michael, 3. Dezember 2026): Antworten, Fensterzeile und Stationsnamen enthalten nie «Viertel nach» oder «halb». Logik in `src/uhr.ts` (rein, getypt), Darstellung in `src/uhr-ui.ts`, beide über die Spielmodul-Schnittstelle; das zweite Spiel nach dem Kiosk, das ohne Weiche in `ui.ts` läuft.

**Abhängigkeit:** wie beim Kiosk. `uhr.ts` importiert aus `logic.ts` nur Typen und bekommt den Zufall als Argument; `logic.ts` importiert `UHR_LOGIK` und den Typ `UhrAufgabe`; `uhr-ui.ts` importiert aus `logic.ts` und `spielansicht.ts` nur Typen, dazu `uhr.ts` und `esc` aus `start.ts`.

**Zeiger, eine Quelle:** `zeigerWinkel(h, m)`: Stundenzeiger `(h mod 12) · 30° + m · 0,5°`, Minutenzeiger `m · 6°`. Generator, Löser und Zeichnung benutzen dieselbe Funktion. **Löser `leseUhr`** rechnet aus den zwei Winkeln die Zeit zurück (Stunde 1 bis 12); ein Test prüft für jede gültige Aufgabe jeder Station, dass das Ergebnis gleich der Lösung ist (eindeutig ablesbar). **Zeigerabstand:** `zeitErlaubt` verlangt mindestens 12° zwischen den Zeigern (`MIN_ABSTAND`), ausser bei 0, 15, 30, 45 Minuten (`ABSTAND_AUSNAHME`, Entscheid von Michael, 5. Dezember 2026: volle Stunden und Viertel kommen vor, auch wenn sich die Zeiger fast decken; der Minutenzeiger liegt immer oben, ist länger und schmaler).

**Stationen** (`STATIONS.U` in `logic.ts`, Stellschrauben in `UHR_DIMS`; fett = Standard-Station, für immer fest, sonst werden U-Codes ungültig):

| Id | Name | Art | Minuten |
|---|---|---|---|
| 1a | Volle Stunden | ablesen | 0 |
| 1b | Halbe Stunden | ablesen | 30 |
| 1c | Volle und halbe | ablesen | 0, 30 |
| **1d** | Alle Viertel | ablesen | 0, 15, 30, 45 |
| 2a | Fünfer bis 30 Minuten | ablesen | 5 bis 30 |
| 2b | Fünfer 35 bis 55 Minuten | ablesen | 35 bis 55 |
| **2c** | Alle Fünfer | ablesen | 0 bis 55 in Fünfern |
| 3a | Fünfer, Minuten kosten | ablesen | wie 2c, Band und Hilfe 2 kosten ab Klasse 3 |
| 3b | Jede Minute | ablesen | 0 bis 59 |
| 3c | Wie lange? Gleiche Stunde | Zeitspanne | Fünfer, Ende in derselben Stunde oder genau zur nächsten vollen |
| **3d** | Wie lange? Über die volle Stunde | Zeitspanne | Fünfer, Ende in der nächsten Stunde mit Minuten |

Zeitspannen dauern 10 bis 55 Minuten (`SPANNE_MIN`, `SPANNE_MAX`; nie genau 60). Je Schritt eine Stellschraube, mit den benannten Ausnahmen Klassenwechsel und 3b → 3c (neue Art); ein Test prüft das. `pfad.ts` und `progress.ts` brauchen keine Änderung (höchstens 4 Stationen je Klasse).

**Generator `genUhr(rng, station)`:** `gueltigeAufgaben(station)` zählt alle erlaubten Zeiten bzw. Zeitpaare in fester Reihenfolge auf (Stunde 1 bis 12, dann Minuten; einmal berechnet und zwischengespeichert), der Zufall wählt eine davon mit genau einem Zug. Es gibt darum kein Verwerfen und keine Versuchsgrenze; eine leere Liste wäre ein Fehler. `sol`: Ablesen `[Stunde, Minuten]`, Zeitspanne `[Minuten]`; `given` alles `false`.

**Feld am `Task`** (nur U, nichts davon wird gespeichert): `uhr: UhrAufgabe` (`art`, `h`, `m`, bei der Zeitspanne `von` und `bis`, `hilfe` mit `stunde`, `fuenfer`, `band`, `bandBezahlt`). Schlüssel gegen Doppel über `schluessel` in `UHR_LOGIK` (`schluesselUhr`): Ablesen dieselbe Zeit (`U:a3:45`), Zeitspanne dasselbe Zeitpaar (`U:s9:15-9:40`).

**Eingabe und Prüfen:**
- `maxStellen` 2 je Feld; eine dritte Ziffer wird nicht angenommen.
- `vorpruefung` (kein Fehler, nichts wird orange): `leer1`, `leer2`, `leerSpanne`, `stundeZuGross` (über 24), `minutenZuGross` (über 59).
- `richtig` (neuer Haken): Stunde richtig bei `h` oder `h + 12` (3 oder 15), bei 12 auch 0, nie 24; Minuten und Zeitspanne nur genau.
- `fehlerArt` (neuer Haken): die Stunde wird vor `classifyError` auf 1 bis 12 gebracht (16 gegen 3 ist «knapp» wie 4 gegen 3). Die Fehlerarten bleiben die vier bisherigen.
- `befund` nach «falsch», feste Reihenfolge: `vertauscht` (nur, wenn die Vertauschung eine gültige Eingabe ergibt), `stundeZuWeit` (nächste Zahl statt der geschafften), `zahlStattMinuten` (die Zahl, auf die der lange Zeiger zeigt, statt der Minuten), `sonst`; Zeitspanne `spanne`. Die Sätze mit Zahlen aus der Aufgabe kommen über `satz` in `UHR_ANSICHT`.

**Hilfen** (`hilfeStufen` = 2, dann «Aufdecken» wie bei allen Spielen über `applyHint`):
- **Stufe 1** (gratis): Ablesen gelber Stundenzeiger mit Feld zwischen den Zahlen und Satz `stundeSatz`; Zeitspanne Bogen mit gestricheltem altem Zeiger.
- **Stufe 2:** Fünferpunkte auf dem Band bis zum langen Zeiger bzw. entlang des Bogens. Klasse 1 und 2 gratis, ab Klasse 3 1 Hilfepunkt einmal je Aufgabe, gemeinsam mit dem Knopf «Minuten zeigen» (`bandBezahlt`).
- Eine Stufe, deren Feld schon grün ist, gibt `null` und wird übersprungen; `hilfeKosten` zeigt die Kosten der nächsten wirksamen Stufe.
- **Werkzeug «Minuten zeigen»/«Minuten ausblenden»** (`werkzeug`): Band mit 0, 5 … 55 rund um das Zifferblatt; Kosten wie Stufe 2. Der Platz für das Band ist im SVG immer reserviert (die Uhr springt nicht).

**Darstellung (`UHR_ANSICHT`):** Zifferblatt als SVG (`viewBox` −125 … 125, Blatt r = 100), Stundenzeiger kurz, breit, rund, Minutenzeiger lang, schmal, spitz und immer zuoberst. Vorlesen über `zeigerBeschreibung` (Lage der Zeiger, nie die Lösung als Zeit). Antwortfelder «Stunde : Minuten» bzw. ein Feld «Minuten»; die richtige Minute wird zweistellig gezeigt. Hilfen in Gelb, an der Uhr nie Orange (Orange bleibt für falsche Felder). `wechselSatz` beim Wechsel ins Feld «Minuten», `trennTasten` «:» und «.» springen ins nächste offene Feld (wer «3:15» tippt, landet richtig). `platz` liefert leer. Keine Farbwerte in `uhr.ts` und `uhr-ui.ts`.

**Tasten ↑/↓:** keine eigene Nachbarfunktion; die Felder sind gewöhnliche `button.cell` mit `data-act="cell"`, darum gilt die allgemeine Regel aus Ticket 24 (`feldSenkrecht`) ohne Weiche (AK-19.19).

**Papierblatt:** 6 Uhren (`blattAnzahl`), Blatt `U3C-…` 3 Paare (`blattAnzahlFuer`). Blatt `U3-…` (Standard 3d) hat Aufgaben 1 bis 4 aus Station 3b und 5 bis 6 aus 3d (`blattStation`, wie beim Kiosk); Blätter mit Stationsbuchstaben sind rein. Schwarz-weiss, ohne Band, Minutenzeiger weiss mit schwarzem Umriss; Fuss «Fertig? Prüfe deine Zeiten!».

**Tokens und Stil** (`:root`, Abschnitt «Otter-Uhr (Ticket 19)»): Farben und Masse mit Präfix `--uhr-…` (unter anderem `--uhr`, `--uhr-stunde`, `--uhr-minute`, `--uhr-hilfe`, `--uhr-ring`, `--uhr-strich`, `--uhr-zahl`, `--uhr-paar`, `--uhr-druck`) und für das Blatt `--blatt-uhr`, `--blatt-uhr-paar`, `--blatt-linie-b`, `--blatt-linie-h`. Im Querformat zweispaltig über die Klasse `spiel-u` (Uhr links; Plitsch und Felder rechts, seit Ticket 33 darunter die Ziffernleiste mit den Knöpfen), im gleichen Block wie `spiel-k`; Grösse quer `--uhr` aus der Fensterhöhe (`--sicht-h` minus `--uhr-reserve-quer`, 260 bis 440 px), am iPad hoch seit Ticket 33 ebenfalls aus der Fensterhöhe (`--uhr-reserve-hoch`, 240 bis 400 px). Natel im einen Block `@media (max-width:600px)` (Uhr bis 360 px, Paar je 46 % der Breite). `prefers-reduced-motion`: Fünferpunkte ohne Aufleuchten.

**Tests:** `tests/uhr.test.ts` (AK-19.1 bis AK-19.21: Generator, Stationen, Zeiger eindeutig, Zeitspanne, Antwortregeln, Eingabe, Prüfen, Sätze, Hilfen, Band, nur Ziffern, Einheit, keine Doppel, Codes mit Fingerabdruck, Speicher, Startseite, Elternseite, Blatt und QR, Pfeiltasten, Darstellung, Bestehendes bleibt), dazu angepasst `tests/kiosk.test.ts`, `tests/puzzle.test.ts`, `tests/start.test.ts`, `tests/storage.test.ts`.

## Zauberquadrat (Ticket 31)

3×3-Gitter, jede der 8 Linien (3 Reihen, 3 Spalten, 2 Diagonalen) gibt dieselbe Zaubersumme. Das Kind füllt die Lücken über «Linie mit genau einer Lücke»; in 3c findet es zuerst die Summe selbst. Logik in `src/zauber.ts` (rein, getypt), Darstellung in `src/zauber-ui.ts`, beide über die Spielmodul-Schnittstelle; das dritte Spiel ohne Weiche in `ui.ts`. Ab Klasse 2, Klasse 1 bleibt leer (Entscheid von Michael, 8. Dezember 2026).

**Abhängigkeit:** wie Kiosk und Uhr. `zauber.ts` importiert aus `logic.ts` nur Typen und bekommt den Zufall als Argument; `logic.ts` importiert `ZAUBER_LOGIK` und den Typ `ZauberAufgabe`; `zauber-ui.ts` importiert aus `logic.ts` und `spielansicht.ts` nur Typen, dazu `zauber.ts` und `esc` aus `start.ts`. Weil `zauber.ts` `classifyError` nicht importieren darf, hat es eine gleiche Fassung `fehlerEinteilung`; ein Test hält beide gleich.

**Aufgabe:** `sol = [S, f1 … f9]`: Index 0 ist das Schild (Zaubersumme), 1 bis 9 die Felder in Lesereihenfolge. `given[0]` = Summe gegeben (2a bis 3b `true`, 3c `false`), `given[k]` = Feld k ist keine Lücke. So ordnen sich Tab, ←/→, «erstes offenes Feld aktiv» und «Aufdecken» (erstes nicht grünes Feld, in 3c zuerst das Schild) ohne neuen Code. Feld am `Task` (nur Z, nie gespeichert): `zauber: ZauberAufgabe` (`summeGegeben`, `hilfe` mit `linie`, `ziel`, `karte`, `karteBezahlt`).

**Stationen** (`STATIONS.Z` in `logic.ts`, Stellschrauben `ZAUBER_DIMS` in `zauber.ts`: `raum`, `luecken`, `reihenfolge`, `summe`; fett = Standard-Station, **für immer fest**, sonst werden Z-Codes ungültig):

| Id | Name | Zahlen | Lücken | Reihenfolge | Summe |
|---|---|---|---|---|---|
| 2a | Zaubersumme 15 | 1 bis 9 (Lo-Shu) | 2 | sofort | gegeben |
| 2b | Zahlen bis 20 | 1 bis 20 | 2 | sofort | gegeben |
| **2c** | Vier Lücken | 1 bis 20 | 4 | sofort | gegeben |
| 2d | Eins nach dem andern | 1 bis 20 | 4 | nötig | gegeben |
| 3a | Zehnerzahlen | 10 bis 90, nur Zehner (Lo-Shu mal 10) | 4 | nötig | gegeben |
| 3b | Zahlen bis 99 | 1 bis 99 | 4 | nötig | gegeben |
| **3c** | Summe finden | 1 bis 99 | 4 und das Schild | nötig | finden, mindestens 1 Linie voll |

Je Schritt eine Stellschraube (2d → 3a ist der Klassenwechsel); ein Test prüft das an der Tabelle. Höchstens 4 Stationen je Klasse.

**Leere Klasse 1 (allgemein gelöst, keine Weiche auf Z):**
- `standardStation(type, level)` liefert seit Ticket 31 `StationInfo | undefined`. `makeCode` und `makeTask` nehmen über `stationFuer` bei leerer Klasse die erste Station des Spiels (Z: `makeTask("Z", 1, …)` und eine unbekannte Station ergeben 2a bzw. die Standard-Station der Stufe, kein Absturz); `ziehAufgabe` fällt auf `standardStation(type, 1) || STATIONS[type][0]` zurück. Für M bis U ändert sich nichts.
- `stufenVon(type)`: die Stufen, die in `STATIONS[type]` vorkommen (Z: `[2, 3]`, sonst `[1, 2, 3]`). Der Bildschirm «Papierblatt» bietet nur diese Stufen an; beim Wechsel des Typs springt `S.sheetLevel` auf die erste vorhandene Stufe.
- Pfad: `flussPfad` überspringt leere Zeilen (der Fluss beginnt bei 2a). `klassenLage(type)` liefert je Zeile `{ klasse, x, y, leer, ab }` (Lage des Klassen-Schilds wie bisher über dem ersten Platz; bei leerer Zeile `x = SLOT_X[0]`, `ab` = nächste Klasse mit Stationen). `pfadHtml` zeichnet die Klassen-Schilder daraus und bei `leer` die Pille «★ ab Klasse 2» (nicht antippbar, `role="img"`, vorgelesen «Klasse 1: Dieses Spiel beginnt ab Klasse 2.»). `plaetze`, `zeilen`, `stationStatus` und `progress.ts` bleiben unverändert.

**Generator `genZauber(rng, station)`:**
- **Formel:** `quadrat(c, a, b)` = `c−b, c+a+b, c−a / c−a+b, c, c+a−b / c+a, c−a−b, c+b` mit Zaubersumme 3c; jedes 3×3-Zauberquadrat hat diese Form. Alle 9 Zahlen sind verschieden genau dann, wenn `verschieden(a, b)` (a ≠ 0, b ≠ 0, |a| ≠ |b|, |a| ≠ 2|b|, |b| ≠ 2|a|).
- **Liste aller Quadrate** je Zahlenraum (`quadratListe`): einmal berechnet und zwischengespeichert, fest geordnet (c, dann a, dann b aufsteigend, mit |a| + |b| ≤ Abstand zum Rand), gepackt als `Int32Array`; `quadratAus` setzt den Faktor (3a: mal 10) ein. 2a und 3a haben je 8 Quadrate (alle Drehungen und Spiegelungen des Lo-Shu), 2b bis 2d 608, 3b und 3c 141 248 (gemessen beim Entwurf; der Test verlangt mindestens 400 bzw. 2900 verschiedene).
- **Liste der Lücken-Muster** je Station (`musterListe`): alle 2er- bzw. 4er-Auswahlen der 9 Felder, gefiltert. Ob ein Muster lösbar ist, hängt nur von der Lage ab: `ausbreiten` (eine Linie mit genau einer unbekannten Stelle ergibt diese) muss alles erreichen; «sofort» (`sofortLoesbar`): jede Lücke ist schon am Anfang die einzige Lücke einer ihrer Linien, «nötig»: lösbar, aber nicht sofort; 3c zusätzlich mindestens eine volle Linie (`volleLinien`). Anzahl Muster 36, 36, 41, 84, 84, 84, 72 (2a bis 3c); die 4 Ecken kommen nie vor (einziges unlösbares 4er-Muster).
- **Genau zwei Züge** aus dem Zufall: Quadrat, dann Muster. Kein Verwerfen, keine Versuchsgrenze; eine leere Liste wirft einen Fehler (Test: keine Station hat eine leere Liste).

**Löser `loeseZauber(t)`:** rechnet nur mit den gegebenen Zahlen, zuerst die Summe aus einer vollen Linie (wenn sie nicht gegeben ist), dann das Ausbreiten über die Linien. Eindeutig, weil jeder Schritt eine Linie mit genau einer Unbekannten benutzt und der Wert damit erzwungen ist. Tests: Löser = `sol` aus den gegebenen Zahlen; genau ein gültiges Quadrat des Zahlenraums passt zu den gegebenen Zahlen (AK-31.4).

**Schlüssel (keine Doppel):** kein eigener `schluessel`; es gilt der Standard `aufgabenSchluessel` = `Z:` + `sol` (Summe und Zahlen in ihrer Lage, ohne Lücken), also Michaels Regel aus Ticket 28: andere Lücken bei gleichen Zahlen = dieselbe Aufgabe, gedreht oder gespiegelt = eine andere. 2a und 3a sind mit 8 Aufgaben eng wie Reihe 1b; Einheit (30 Versuche) und Blatt (Unter-Seeds bis 50) finden trotzdem immer verschiedene, die Tests AK-28.1 und AK-18.19 laufen über alle `TYPEN` und decken Z ab.

**Eingabe und Prüfen:**
- `maxStellen`: Felder 2 Ziffern, das Schild in 3c 3 Ziffern.
- `vorpruefung`: `leerSchild` in 3c, solange das Schild offen und etwas leer ist, sonst `leer` (beide beginnen mit «leer», «Blatt prüfen» behandelt sie als offen).
- `richtig`, `fehlerArt`, `fehlerSchluessel`: Standard; die vier Fehlerarten bleiben, «Summe statt Lücke» ist nur ein Satz.
- **Folgefehler** über den neuen Haken `folgefehler` (Regel unten), **Fokus nach «falsch»** über `fokusNachFehler`: die erste Ursache (in 3c bei falschem Schild das Schild).
- `befund` (`zauberBefund`) richtet sich nach der ersten Ursache, feste Reihenfolge: `schild` (Schild orange) → `folge` (die Ursache hat einen Folgefehler, der direkt über eine Linie mit ihr erklärt ist; Satz «Die ‹Folgefehler› passt zu deiner ‹Ursache›. Prüf zuerst die ‹Ursache›.») bzw. `folgeAllgemein` (eine der beiden Zahlen steht in einem weiteren orangen Feld; gegebene und grüne zählen nicht) → `summe` (Eingabe = Zaubersumme oder = Summe der zwei sicheren Zahlen einer Linie durch das Feld) → `zehner`, `knapp`, `dreher` → `sonst`. Die Sätze mit Zahlen kommen über `satz` in `ZAUBER_ANSICHT`, alle nach dem einleitenden «Fast! Die orangen Felder stimmen noch nicht.».

**Folgefehler-Regel** (`folgeAnalyse`, Architekt «Klärungen vor dem Bau», 8. Dezember 2026; angewendet nach dem Färben). Begriffe: *sicher* = gegeben oder grün; *Wert* = die sichere Zahl, sonst die Eingabe des Kindes; *S_w* = in 3c das Schild des Kindes, sonst die echte Summe.
1. **Erklärbar:** Ein oranges Feld (nie das Schild) ist erklärbar, wenn eine Linie durch das Feld drei Bedingungen erfüllt: die beiden anderen Felder sind voll; mindestens eines davon ist orange, oder das Schild ist orange; der Wert des Felds ist S_w minus die beiden anderen Werte. Die orangen Felder dieser Linien (und das orange Schild, Index 0) sind seine *Bezugsfelder*.
2. **Gruppen:** Orange Felder, die über Bezugsfelder verbunden sind, bilden eine Gruppe, auch über mehrere Schritte (Vereinigung über Wurzeln). Ein oranges Feld ohne Verbindung ist eine eigene Gruppe.
3. **Ursachen:** jedes orange Feld, das nicht erklärbar ist; das orange Schild ist immer Ursache. Hat eine Gruppe keine Ursache, wird genau ein Feld zur Ursache: das erste Feld der Gruppe, das sich *prüfen* lässt (eine Linie durch das Feld, deren andere Felder sicher sind), sonst das erste der Gruppe («erstes» = Schild, dann F1 bis F9). Alle anderen orangen Felder sind **Folgefehler**.
4. **Zählen** (`checkTask` mit dem Haken): Zuerst werden alle offenen Felder gefärbt, dann einmal `folgefehler(t)` gefragt. Jedes orange Feld setzt `seen[i:v]`; nur eine Ursache mit neuem Schlüssel zählt (`errors`, `errLog`, `errs`). Ein Folgefehler setzt `seen` ebenfalls, zählt aber nicht, auch später nicht, solange derselbe Wert im Feld steht; erst ein anderer falscher Wert zählt. So zählt jede Prüfung mit orangem Feld mindestens einen Fehler und nie mehr neue Fehler als orange Felder (Massenprobe T-31.10.14).
5. **Fokus und Satz** zeigen auf dasselbe Feld: die erste Ursache.

**Hilfen** (`hilfeStufen` = 2, dann «Aufdecken» wie bei allen Spielen über `applyHint`). *Unbekannt* heisst nicht gegeben und nicht grün; getippte, noch nicht geprüfte Zahlen zählen nicht.
- **Stufe 1** (gratis, `waehleLinie`): In 3c, solange das Schild unbekannt ist, die erste volle Linie mit Ziel Schild («Diese Linie ist voll. Zähl sie zusammen.»). Sonst eine Linie mit genau einem unbekannten Feld durch das **aktive Feld** («Schau hier: Da fehlt nur 1 Zahl.»); gibt es keine, die Linie der Lücke, die in Lesereihenfolge als nächste nach dem aktiven Feld kommt, leere vor getippten («Hier geht es noch nicht. Fang da an: …»). Das aktive Feld kommt über das neue zweite Argument `applyHint(t, aktiv)` → `hilfe(t, aktiv)`; `doHint` in `ui.ts` übergibt es.
- **Stufe 2:** dieselbe Linie (passt sie nicht mehr, neu gewählt) mit Rechenkarte «8 + ? + 6 = 15» bzw. «4 + 9 + 2 = ?» (`karteTeile`, vorlesbar «8 plus Fragezeichen plus 6 gleich 15»). Klasse 2 gratis, ab Klasse 3 1 Hilfepunkt einmal je Aufgabe (`karteBezahlt`); ist sie bezahlt, zeigt der Knopf vor Stufe 2 «gratis». Vor «Aufdecken» steht immer 1 Hilfepunkt (`hilfeKosten`).
- Linie und Karte sind nur zu sehen, solange die Linie passt (`linieGilt`): Wird die Lücke grün, verschwinden sie von selbst. Nach «Aufdecken» schliesst der neue Haken `aufgedeckt` Linie und Karte, auch wenn ein anderes Feld aufgedeckt wurde; die bezahlte Karte bleibt bezahlt.

**Darstellung (`ZAUBER_ANSICHT`):** Schild «Zaubersumme» über dem Quadrat (Baustein `.schild` aus dem Kiosk; in 3c mit Eingabefeld `button.cell`, `data-i="0"`, `data-lage-x="rahmen"`), darunter ein Raster mit 5 Spalten und 4 Zeilen: links, rechts und unten ein Rand, der immer reserviert ist (Summen nach dem Lösen, Rechenkarte der Hilfe 2), damit nichts springt. Die Hilfe-Linie ist ein gelbes Band mit dunklem Rand hinter den drei Feldern (nicht nur Farbe). Bildschirmleser: Gruppe «Zauberquadrat», Felder «Reihe r, Feld k», Schild «Zaubersumme 15», Rechenkarte mit `role="status"`. `platz` und `werkzeugKnopf` liefern leer, `wechselSatz` `null`. Keine Farbwerte in `zauber.ts` und `zauber-ui.ts`.

**Nach dem Lösen** (neue freiwillige Haken der Ansicht): `geloestSatz` («Alle 8 Linien geben 27. Du hast gezaubert!») ersetzt `OKMSG`; `nachLoesenMs` gibt die Wartezeit vor dem Sterne-Fenster (8 Linien × 0,5 s + 0,8 s = 4,8 s; bei `prefers-reduced-motion` 1,5 s ohne Aufleuchten). `ui.ts` speichert **vor** dem Leuchten, legt das Fenster in `S.leuchten` bereit und zeigt es nach Ablauf (`leuchtenEnde`). Das Leuchten selbst ist reines CSS (Verzögerung je Linie über `--k` und `--zq-takt`), kein Zeitgeber je Linie. Tippen auf die durchsichtige Fläche über der Bühne (`data-act="leuchtenWeiter"`) oder Enter zeigt das Fenster sofort; jede Aktion aus `LEUCHTEN_GESPERRT` (Ziffern, Löschen, Feld, «Hilfe», «Prüfen», Werkzeug, Knöpfe der anderen Spiele) beendet das Leuchten ebenso und löst sonst nichts aus (Entscheid von Michael, 9. Dezember 2026). Andere Tasten der echten Tastatur wirken während dem Leuchten nicht. Der Zeitgeber wird bei `go`, `continue`, `newTask` und beim Öffnen von «Blatt prüfen» gelöscht (`leuchtenStopp`), damit nie ein Fenster an falscher Stelle erscheint. `BrettZustand` hat dafür das freiwillige Feld `leuchten`.

**Tasten ↑/↓:** keine eigene Nachbarfunktion; die allgemeine Regel `feldSenkrecht` mit der Feldlage über den Rahmen (siehe «Pfeiltasten ↑/↓ (Ticket 24)»): `.zq-buehne` trägt `data-lage-rahmen`, das Schild-Feld `data-lage-x="rahmen"` (AK-31.16).

**Papierblatt:** 6 Quadrate (`blattAnzahl`), rein je Station (kein `blattStation`): `Z2-…` sind 6 Aufgaben aus 2c, `Z3-…` 6 aus 3c. Zwei Spalten, Felder 16 mm, einfache innere Linien, schwarz-weiss, Lösung blau; in 3c ein leeres Kästchen im Schild, nicht höher als in 2c. Anleitung je nach Station, Fuss «Fertig? Rechne jede Linie nach!». Prüfmodus und QR über `makeSheet(code)` wie bei allen Spielen.

**Tokens und Stil** (`:root`): Zauberquadrat mit Präfix `--zq-…` (`--zq-feld`, `--zq-luecke`, `--zq-rand`, `--zq-halo`, `--zq-summe-schrift`, `--zq-schild-zahl`, `--zq-stern`, `--zq-linie-rand`, `--zq-linie`, `--zq-linie-l`, `--zq-linie-ink`, `--zq-takt`), fürs Blatt `--blatt-zq-feld`, `--blatt-rand`, `--blatt-linie-fein` (die beiden letzten auch für die Uhr). **Gemeinsame Hilfe-Farbe** `--hilfe`, `--hilfe-l`, `--hilfe-ink`; die Uhr-Tokens `--uhr-hilfe…` zeigen darauf, mit gleichen Werten wie vorher. **Ebene `--ebene-pad`** (5): eingeführt für den klebenden Ziffernblock (Nachbesserung, Entscheid von Michael, 9. Dezember 2026); seit Ticket 33 liegt darauf die Ziffernleiste, über den Spielbrettern und unter Fenster und Meldung. Im Querformat zweispaltig über die Klasse `spiel-z`, im selben Block wie `spiel-k` (Selektor ergänzt, nicht kopiert), Felder dort 72 bis 104 px (`--zq-feld` aus `--sicht-h` minus `--zq-reserve-quer`), am iPad hoch seit Ticket 33 ebenfalls aus der Fensterhöhe (`--zq-reserve-hoch`, höchstens 12,5 vw). Natel im einen Block `@media (max-width:600px)` (Felder 72 px; seit Ticket 33 klebt dort nichts mehr ausser der Ziffernleiste).

**Plitschs Blase** hat seit Ticket 31 `role="status"`, im Spiel und beim Blatt prüfen, in allen Spielen (Entscheid von Michael, 9. Dezember 2026).

**Fingerabdrücke** (`tests/zauber.test.ts`): AK-31.7 hält Aufgaben, Verhalten (`checkTask`, `applyHint` mit Aufdecken) und Blätter von M, R, H, K und U bitgleich zum Stand `main` 1e04e0f fest (gleiche Rechnung wie in `tests/uhr.test.ts`, dort bleiben `VORHER`, `U_FINGERABDRUCK` und `U_BLATT_FINGERABDRUCK` unverändert). Dazu prüfen zwei Tests, dass `checkTask` ohne den Haken `folgefehler` und `applyHint` ohne zweites Argument wie vorher zählen. AK-31.2 hält den Stand der Z-Codes beim Bau fest (`Z_FINGERABDRUCK`, `Z_BLATT_FINGERABDRUCK`, eine feste Aufgabe `Z2-K7P2Q`); ändert er sich, ergeben bestehende Z-Codes andere Aufgaben.

**Tests:** `tests/zauber.test.ts` (AK-31.1 bis AK-31.25: Generator, deterministisch, Stationen, Lücken und Eindeutigkeit, Codes, keine Doppel, Bisheriges bitgleich, Eingabe, Prüfen, Folgefehler, Sätze, Hilfen, Kosten und Sterne, Schild in 3c, nach dem Lösen, Tastatur und ↑/↓, Pfad, Einheit, Startseite, Elternseite, Speicher, Blatt und QR, Darstellung, Kind-Sicht), dazu angepasst `tests/kiosk.test.ts` und `tests/puzzle.test.ts` (die wörtlich geprüfte Zeile in `doCheck` mit dem neuen Fokus), `tests/uhr.test.ts`, `tests/start.test.ts`, `tests/storage.test.ts` (Stand 5, `Z` in Listen und Statistik), `tests/stationen.test.ts` (`standardStation(…)!`) und `tests/blatt.test.ts`.

## Ziffernleiste (Ticket 33)

Die Ziffernleiste ersetzt Ziffernblock (`padHtml`, `.pad`, `.pad.sticky`) und Knopfzeile (`.tools`) in Spiel und Prüfmodus. Sie steht fest am unteren Rand (`position:fixed`) und enthält die Ziffern 1 … 9, 0, Löschen, ← («Voriges Feld»), → («Nächstes Feld») und die Knopfreihe `.knoepfe` (Werkzeug, Hilfe, Prüfen bzw. «Alles prüfen»). `.tools` bleibt für den Pfad («Weiter üben») bestehen. Logik, Codes, Fingerabdrücke und Tastatur (`keydown`, `LEUCHTEN_GESPERRT`, `feldZeigen`) sind unverändert.

**Modul `src/leiste.ts`** (getypt, ohne Importe, ohne DOM, Wächter in `tests/leiste.test.ts`): `leisteHtml(knoepfe, { gesperrt, ruhig })` liefert `<div class="leiste[ ruhig]" role="group" aria-label="Tasten zum Antworten"[ inert]><div class="leiste-in">…<div class="knoepfe">…</div></div></div>`. Die Tasten sind `<button class="taste" data-act="key|back|prev|next">` mit denselben Aktionen wie vorher, die Symbole Inline-SVG mit `aria-hidden`. Ein HTML für alle Geräte; die Taste ← steht immer im HTML und wird am iPhone hoch nur per CSS ausgeblendet. Die Knopfreihe übergibt `ui.ts` als fertigen Text (`playHtml`: `helpBtnHtml(t)`, Hilfe-Knopf wörtlich wie vorher, Prüfen; `checkHtml`: nur «Alles prüfen»).

**Lage im DOM:** letztes Kind der Bildschirm-Hülle (`.noprint` bzw. `.noprint.spiel-<typ>`), nach `.code-tag`, vor den Fenstern. So laufen die Klicks über den einen Zuhörer an `#app`, der Druck blendet sie mit `.noprint` aus (zusätzlich `@media print{.leiste{display:none}}`, Polster 0), und Bildschirmleser lesen zuerst Aufgabe und Plitsch. **Regel:** Nie `transform`, `filter`, `contain` oder `will-change` auf `#app`, `.noprint` oder `.spiel-*` setzen, sonst klebt die Leiste nicht mehr am Bildschirm.

**Ebenen:** Leiste auf `--ebene-pad` (5), über den Brettern (deren eigene Ebenen 1 und 2: Zauberquadrat-Felder, `.leuchten-weiter`, Pfeil-Schildchen), unter `.overlay` (10) und `.toast` (20). Die Flussfahrt (`.fluss`, 5) hat keine Leiste.

**Gesperrt und ruhig:** Solange `S.overlay`, `S.angebot` oder `S.copyFail` gesetzt ist, trägt die Leiste `inert` (kein Tippen, kein Fokus, Bildschirmleser überspringen sie). Weil jedes Zeichnen die Leiste neu erzeugt, steht das nur im HTML-Text, ohne Setzen per Skript. Ohne `inert` (Safari vor 15.5) deckt das Fenster sie trotzdem ab. Beim Leuchten (`S.leuchten`) hat sie die Klasse `ruhig` (Deckkraft `--leiste-ruhig`, Übergang `--leiste-dauer`, bei `prefers-reduced-motion` ohne Übergang) und bleibt antippbar: Tippen beendet das Leuchten über `LEUCHTEN_GESPERRT`. Bekannt und bewusst unverändert: Beim offenen Angebot wirken die Zifferntasten der echten Tastatur weiter.

**Messen und Platz unten (`ui.ts`):** `render()` setzt zu Beginn (vor dem `return` der Flussfahrt) die Klasse `mit-leiste` an `<html>` nur für `play` und `check`; sonst `--leiste-h:0px`. Nach dem Zeichnen misst `leisteMessen()` die Höhe sofort als `--leiste-h` (auf `document.documentElement`), ein `ResizeObserver` misst bei Drehen, Fenstergrösse, Schrift und Umbruch neu und holt dann das aktive Feld ins Bild. **Keine Rückkopplung:** Die Höhe der Leiste hängt nie von `--leiste-h` ab. `html.mit-leiste` setzt `scroll-padding-bottom` und das Polster unten von `#app` auf `--leiste-h` + `--abstand-l`, die Meldung «Kopiert!» steht darüber. Ohne die Klasse bleibt jede andere Seite unverändert.

**Rollen:** `act()` merkt sich in `zeigenNach`, was nach dem Zeichnen ins Bild soll, `rollen()` führt es nach `window.scrollTo` aus (sofort, ohne Animation):

| Anlass | `zeigenNach` |
|---|---|
| Start einer Aufgabe, Öffnen des Prüfmodus, `next`, `prev`, Trenntaste, ↑ ↓, neue Höhe der Leiste | `"feld"` |
| `check` und `hint`, wenn danach kein Fenster und kein Leuchten folgt; `eq` | `"feld+plitsch"` |
| `checkAll` | `"ergebnis"` (Ergebnis-Chips und Plitsch zusammen) |

`rollen()` ruft zuerst `feldZeigen()` (wörtlich wie Ticket 24), rechnet dann mit den gemessenen Rechtecken nach: `bereichFuer(el, leiste, innerHeight, abstand)` gibt jedem Element seinen sichtbaren Bereich (überlappt es waagrecht mit der Leiste, endet er an deren Oberkante, sonst am Fensterrand; so braucht es keinen Zweig nach Lage), `rollWeg(feld, zusatz)` liefert den Weg für `scrollBy`: zuerst das Feld ganz, danach Plitsch bzw. das Ergebnis nur ganz und nur, wenn das Feld im Bild bleibt.

**Grössen-Variablen** (`:root`, Kommentar «Ziffernleiste (Ticket 33)»; feste Farben nur dort):

| Token | Bedeutung |
|---|---|
| `--taste-h`, `--taste-schrift`, `--taste-symbol`, `--leiste-knopf-h` | Tastenhöhe, je Block überschrieben: allgemein 64 px, mittel (601 bis 899 px breit) 72 px, Querformat und Natel 56 px, flach 48 px |
| `--leiste-polster-y`, `--leiste-polster-x`, `--leiste-max` | Polster und Breite der Leiste; `--leiste-max` muss gleich `max-width` von `#app` sein (980 px, Wächter) |
| `--leiste-h` | gemessene Höhe, nur aus `ui.ts` gesetzt, Startwert `0px` |
| `--sicht-h` | Fensterhöhe: `100vh`, mit `@supports (height:100svh)` `100svh` (Safari: Höhe mit Leisten, fest beim Scrollen) |
| `--app-rand-x` | seitlicher Rand von `#app` (16 px, Natel 12 px), mit `max(…, env(safe-area-inset-*))` |
| `--spalten-quer` (1,1), `--spalten-paar` (1,25) | Verhältnis der Spalten im Querraster; dieselbe Zahl steht als `minmax(0,1.1fr)` bzw. `minmax(0,1.25fr)` im Raster (`fr` darf nicht in `calc()`), Wächter prüft Gleichheit |
| `--zq-reserve-quer` (400 px), `--uhr-reserve-quer` (240 px) | Abzug von `--sicht-h` für `--zq-feld` (72 bis 104 px) bzw. `--uhr` (260 bis 440 px) im Querformat, **ohne** `--leiste-h` (die Leiste steht dort rechts) |
| `--zq-reserve-hoch` (790 px), `--uhr-reserve-hoch` (720 px) | dasselbe am iPad hoch (Block `(orientation:portrait) and (min-width:601px) and (max-width:899px)`): Zauberquadrat bis 12,5 vw, Uhr 240 bis 400 px; bei 820 × 1180 wie vorher (102,5 px, 400 px) |
| `--leiste-ruhig`, `--leiste-dauer`, `--leiste-symbol-klein`, `--leiste-schild-*`, `--leiste-pruefen-min` | Leuchten, Übergang, kleine Knöpfe am iPhone, Mindestbreite «Prüfen» |

Wiederverwendet: `--ebene-pad`, `--rund-ico`, `--rund-karte`, `--abstand-*`, `--rand-fein`, `--touch`, `--schrift-klein`, `--card`, `--ink`, `--teal*`, `--river`, `--line`. Entfallen: `.pad*`, `--tools-quer-zeile`, das Kleben im Natel-Block. Der Fokusring ist der globale `:focus-visible` (keine `--fokus-*`-Tokens).

**Blöcke in `style.css`, Reihenfolge** (sonst überstimmen sie sich): allgemein (Leiste über die ganze Breite, 11 Spalten, zweite Reihe ← → und Knöpfe) → Querformat `(orientation:landscape) and (min-width:900px) and (max-height:1000px)` (Querraster, flachere Tasten) → **«Leiste seitlich»** `(orientation:landscape) and (min-width:900px) and (min-height:501px) and (max-height:1000px)` → mittel `(min-width:601px) and (max-width:899px)` (7 Spalten, Löschen doppelt, ← → nebeneinander) → iPad hoch `(orientation:portrait) and (min-width:601px) and (max-width:899px)` (Grössen aus der Fensterhöhe) → Natel `(max-width:600px)` (6 Spalten ohne ←) → **«flach»** `(orientation:landscape) and (max-height:500px)` zuletzt (iPhone quer: eine Ziffernreihe, ← wieder da, 48 px). Die Anker `/* Natel (schmaler als 600 px)` und der Querformat-Block stehen wörtlich, mehrere Tests schneiden daran.

**Querraster und «Leiste seitlich»:** Zweispaltig sind Kiosk (`spiel-k`), Uhr (`spiel-u`), Zauberquadrat (`spiel-z`) und seit dem Befund vom 16. Dezember 2026 auch Mauer (`spiel-m`) und Puzzle (`spiel-h`); die Reihe und der Prüfmodus bleiben über die ganze Breite. Bühne links über die volle Höhe (`grid-row:3 / span 2`, Uhr `3 / span 3`), Plitsch rechts oben (`grid-row:3`), bei der Uhr die Felder darunter. Im Block «Leiste seitlich» steht die Leiste über der rechten Spalte: `left` und `right` aus `--app-innen` und `--leiste-rechts`, das je Raster aus denselben Tokens wie die Spalte gerechnet wird (Kiosk, Zauberquadrat, Mauer, Puzzle über `--spalten-quer`, Uhr über `--uhr` und `--uhr-polster`, Zeitspanne `:has(.uhr-paar)` über `--spalten-paar`); drei Reihen (`z1 … z5 lo lo` / `z6 … z0 zu vo` / Knöpfe). Die Leiste wird nur über Kind-Selektoren `.spiel-x>.leiste` angesprochen; `:has()` gibt es nur für das Polster von `#app` und den Rollrand von `html` (dort dann nur Sicherheitsrand + `--abstand-l`, weil links nichts unter der Leiste liegt). Ohne `:has()` (Safari vor 15.4) bleibt das volle Polster: zu viel Platz, nichts verdeckt. **Code-Zeile** «Aufgabe …» quer: allgemein links (`grid-column:1`); bei «Leiste seitlich» für Kiosk, Zauberquadrat, Mauer und Puzzle rechts unter Plitsch (`grid-column:2;grid-row:4`), bei der Uhr links unter der Uhr (rechts läge sie hinter der Leiste). Niedrige Querfenster bis 500 px (iPhone quer, auch Pro Max 932 × 430) behalten die Leiste über die ganze Breite.

**Welche Spiele zweispaltig sind,** steht an zwei Stellen: im CSS (Selektorlisten) und für die Spiele ohne `SpielAnsicht` in `ui.ts` (`QUER_ZWEISPALTIG = ["M", "H"]`, setzt die Klasse `spiel-m` bzw. `spiel-h` an die Hülle). Spiele über die Schnittstelle bekommen `spiel-<typ>` wie bisher aus `ansicht(t.type)`. Beim Umstellen von Mauer und Puzzle auf die Schnittstelle (Folgeticket) fällt `QUER_ZWEISPALTIG` weg (sonst steht die Klasse doppelt).

**`viewport-fit=cover`** (`index.html`, ohne `maximum-scale`): nötig für den Sicherheitsrand unten (Home-Balken) und Voraussetzung für die spätere PWA. Schutzregeln, die nur auf iOS wirken (`env()` sonst 0): Polster der Leiste mit `env(safe-area-inset-*)`, `#app` und `.fluss` seitlich bzw. unten mit `max(…, env(…))`. Im Natel-Block überschreibt `#app{padding:…}` den seitlichen Rand; am iPhone hoch sind die seitlichen Ränder 0.

**Speicher:** keine Änderung, Version 3 bleibt, keine Migration. `mit-leiste` und `--leiste-h` leben nur im DOM.

## Otter-Sudoku (Ticket 36, Entwurf vor dem Bau, Abgleich mit `main` e55a9d4 vom 24. Dezember 2026, noch nicht gebaut)

Dieser Abschnitt ist ein Plan, kein Code. Grundlage: Technischer Entwurf des Architekten vom 16. Dezember 2026 im Ticket (auf `main` b6dfefe und der Leiste aus PR 37), Michaels Entscheide vom 24. Dezember 2026, die Klärungen der Pädagogin vom 24. Dezember 2026 und der heutige `main` e55a9d4 (nach Ziffernleiste #37, Muschelsuche #40 und Flussfahrt-Tempo #41). Nach dem Bau wird er wie die Abschnitte der anderen Spiele auf den Code nachgeführt.

**Schnitt (unverändert gegenüber dem Entwurf):** viertes Spiel über die Spielmodul-Schnittstelle, Typ `S`. Neu `src/sudoku.ts` (rein, getypt, importiert aus `logic.ts` nur Typen, Zufall als Argument), `src/sudoku-vorlagen.ts` (nur Daten), `src/sudoku-ui.ts` (HTML-Text, `SUDOKU_ANSICHT`), `scripts/sudoku-vorlagen.mjs` (erzeugt die Vorlagen einmal, Node ohne Abhängigkeit), `tests/sudoku.test.ts`. Geändert: `logic.ts`, `spielansicht.ts`, `leiste.ts`, `spiele.ts`, `storage.ts`, `ui.ts`, `style.css`. Keine neue Abhängigkeit, nichts wird übertragen, Basispfad und Offline-Betrieb nicht berührt. Ein Pull Request.

### Was der Abgleich mit `main` ergeben hat

- **Kern unverändert:** `src/logic.ts`, `kiosk.ts`, `uhr.ts`, `zauber.ts` und `puzzle.ts` sind zwischen b6dfefe und e55a9d4 gleich geblieben. `SpielLogik`, `SpielAnsicht`, `checkTask` mit `folgefehler`, `applyHint`, `tippeZiffer`, die Regex `^([MRHKUZ])…` und `classifyError` sind so, wie der Entwurf sie voraussetzt. Die geplanten Haken (`erlaubt`, `aufdeckFeld`, `tasten`, `bannerZusatz`, `anzeigeSatz`, `eingabeSatz`, Regel «`maxStellen` 1 ersetzt») gelten unverändert.
- **`NEUESTER_STAND` bleibt 5:** Die Muschelsuche steht nicht in `SPIELE`, sondern im eigenen Register `OTTER_SPIELE` (`src/otterspiele.ts`). Das Sudoku bekommt darum wie geplant `seit: 6`. Kommt vorher ein anderes Spiel mit Pfad (zum Beispiel #27), rückt es eins weiter.
- **Feste Listen in Tests:** `NEUESTER_STAND` 5, `TYPEN`, `PFAD_SPIELE` und die Ids von `SPIELE` sind in `tests/kiosk.test.ts`, `tests/puzzle.test.ts`, `tests/uhr.test.ts` und `tests/start.test.ts` fest eingetragen. Diese Erwartungen ändern sich im Pull Request bewusst (wie bei Ticket 31); die Fingerabdruck-Konstanten der anderen Spiele bleiben unverändert.
- **Speicher:** Der Stand hat seit #40 und #41 den Block `muschel` und `fluss.kindTempo`. `anzeige` und `doppelt` kommen als dritter additiver Teil daneben (Version 3, ohne Migration). `fluss.offen` nimmt `"S"` von selbst an (`OffeneFahrt` = `""` oder ein Wert aus `TYPEN`, `cleanFluss` prüft über `TYPEN`). Die Wahl des Otter-Spiels nach der Einheit hängt nicht vom Spiel ab; «Noch 5 Aufgaben» startet über `S.flussSpiel` das Sudoku ohne Weiche.
- **Zwei Stellen in `ui.ts` kopieren Felder einzeln:** das Laden (`S.futter = st.futter; …`) und «Fortschritt zurücksetzen» (`reset2`). Beide brauchen `S.anzeige`, sonst wirkt das Zurücksetzen erst nach dem Neuladen. `UiZustand` und `zustandAus` bekommen `anzeige`.
- **Fehlertabelle der Elternseite** zählt die vier Fehlerarten in `ui.ts` fest auf (nicht über `KINDS`); die Spalte «Doppelt» muss dort dazu, ebenso die Zeile in `ERR_LABEL` und der Satz der Empfehlung (Texte der Pädagogin, 24. Dezember 2026).
- **Leiste:** Mit #37 gemergt (3e65f3e). `leisteHtml(knoepfe, z)` hat genau die Form, an die das dritte, freiwillige Argument `tasten` anschliesst; zwei Aufrufe in `ui.ts` (Spiel und Prüfmodus). Der Vergleich «ohne drittes Argument bytegleich» gilt gegen `main` e55a9d4. `tests/leiste.test.ts` hält die Selektorlisten des Querrasters wörtlich fest (`.spiel-k>.leiste,.spiel-z>.leiste,.spiel-m>.leiste,.spiel-h>.leiste{`, Code-Zeile) und zählt die `:has(#app>…)`-Regeln (5). **Vorgabe:** `.spiel-s` am Ende der bestehenden Listen anhängen (Erweiterungspunkt 9), keinen neuen Block; die Zahl 5 bleibt, die wörtlichen Erwartungen ändern sich bewusst. Die Tasten mit 3, 4 oder 6 Zeichen bekommen eigene `grid-template-areas` je Block über die Klassen `zeichen-3`, `zeichen-4`, `zeichen-6`; die Leiste der anderen Spiele bleibt bytegleich.
- **Tokens:** `--sd-*` stösst mit `--tier-…`, `--tempo-…`, `--sammelfisch` und `--muschel-…` nicht zusammen. Das Otter-Bild «Muschel» bekommt eigene Tokens `--sd-muschel…`; `sudoku-ui.ts` importiert `muschel-ui.ts` nicht (keine Abhängigkeit eines Lernspiels vom Belohnungsspiel). Soll die Muschel wie in der Muschelsuche aussehen, ist das Sache von UX (Form kopieren, nicht importieren). #34 ist offen und kann `--sd-aktiv` später ändern.
- **Fingerabdrücke:** Bezug für «Bisheriges bitgleich» (Aufgaben, `checkTask`, `applyHint`, Blätter von M, R, H, K, U, Z) ist `main` e55a9d4. Weil die Logik seit b6dfefe gleich ist, bleiben `Z_FINGERABDRUCK`, `U_FINGERABDRUCK`, `K_FINGERABDRUCK` und ihre Blatt-Werte gleich. `FLUSS_FINGERABDRUCK` (Muschelsuche) ist nicht berührt. Neu: `S_FINGERABDRUCK`, `S_BLATT_FINGERABDRUCK`.
- **Wächter:** In `ui.ts` heisst der Zustand `S`. Ein Wächter `not.toContain('"S"')` und `not.toMatch(/\bS:/)` passt heute (kein Treffer); `S.` bleibt erlaubt.
- **Zweig:** `feature/36-sudoku` (nicht `feature/36-otter-sudoku` wie im Entwurf).

### Entscheide vom 24. Dezember 2026 und ihre Folgen

1. **Nur echte Doppel zählen** (Michael). `folgefehler(t)` liefert die orangen Felder, deren Zeichen in keiner ihrer Einheiten noch einmal steht (Vorgabe, grün oder getippt). Sie werden orange, setzen `seen`, zählen aber nicht. `fehlerArt` wird nur für gezählte Felder gefragt und liefert darum immer `"doppelt"`; `"andere"`, `"zehner"`, `"knapp"`, `"dreher"` kommen aus dem Sudoku nie. Stehen zwei falsche Felder gegenseitig doppelt, zählen beide. Wie beim Zauberquadrat: Ein Feld, das einmal als Folgefehler gesehen wurde, zählt mit demselben Wert später nicht mehr. Weil das Rätsel eindeutig ist, hat ein volles, falsches Gitter immer mindestens ein gezähltes Feld.
2. **Prüfmodus immer Formen** (Michael). Eine Quelle: Die Ansicht liest nur `t.anzeige`; `ui.ts` setzt es beim Zeichnen des Spiels aus `S.anzeige` (über eine getypte Funktion, zum Beispiel `anzeigeVon(stand, typ)` mit Rückfall auf den ersten Wert in `anzeigen`), im Prüfmodus nie. Dort fehlt `t.anzeige`, also Formen in Brett und Leiste, und `bannerZusatz` (Zeichenwahl) wird dort nicht gezeigt. Gegenüber dem Entwurf (Setzen beim Erzeugen und beim Umschalten) ist das einfacher und kann nicht veralten.
3. **Zurücksetzen setzt die Zeichenwahl auf Formen** (Michael). `zuruecksetzen` baut auf `emptyState` auf, `anzeige` ist dort leer, also gilt Formen ohne eigenen Code; gleiches Muster wie `fluss.kindTempo` (Wahl des Kindes wird leer, Einstellungen der Eltern bleiben). Dazu `S.anzeige` in `reset2` (siehe oben). Test: Stand mit `anzeige.S = "otter"` → nach `zuruecksetzen` Formen; Tempo, «Automatisch weiterkommen» und Adresse bleiben.
4. **Entf löscht in allen Spielen** (Michael). Im `keydown` von `ui.ts` wirkt `Delete` wie `Backspace` (`act("back")`). Das gilt nur in `play` und `check` (früher Rücksprung für andere Bildschirme), nicht im Codefeld (`INPUT` kehrt vorher zurück), nicht in Flussfahrt und Muschelsuche. Test über den Text von `ui.ts`.
5. **Ein Pull Request** (Koordinator nach der Empfehlung des Architekten; Michael kann das ändern).

### Stationen (Pädagogin, 24. Dezember 2026) und Messung

| Id | Name | n | Kästchen | Zeichen | Lücken | Schritte | nötig |
|---|---|---|---|---|---|---|---|
| 1a | Drei Zeichen | 3 | – | Formen/Otter | 3, je Zeile 1 | A | – |
| 1b | Vier Zeichen | 4 | – | Formen/Otter | 4 bis 5 | A | – |
| **1c** | Zeile und Spalte | 4 | – | Formen/Otter | 6 bis 7 | A, B | B |
| 2a | Zahlen 1 bis 4 | 4 | – | Zahlen | 6 bis 7 | A, B | B |
| 2b | Mehr Lücken | 4 | – | Zahlen | 8 bis 9 | A, B | B |
| **2c** | Kästchen dazu | 4 | 2×2 | Zahlen | **8 bis 9** | A, B | – |
| 2d | Viele Lücken | 4 | 2×2 | Zahlen | **10 bis 12** | A, B | – |
| 3a | Zahlen 1 bis 6 | 6 | 3 breit × 2 hoch | Zahlen | 14 | A, B | B |
| 3b | Wo kann es hin? | 6 | 3×2 | Zahlen | **19 bis 20** | A, B, C | C |
| **3c** | Grosses Rätsel | 6 | 3×2 | Zahlen | 22 | A, B, C | C |

Fett = Standard-Station, **für immer fest** (1c, 2c, 3c), samt Lückenbereich, Vorlagen und Reihenfolge der Züge.

**Nachgemessen am 24. Dezember 2026** (eigenes Node-Skript in der Sitzung, ohne App, nach der Regel des Entwurfs: volle Lösung, Felder in Zufallsreihenfolge wegnehmen, solange der Löser der Station alles füllt, bis zur gezogenen Lückenzahl; nötiger Schritt geprüft; Eindeutigkeit per Rückverfolgung; 3000 Seeds je Station):

| Station | Erfolg je Versuch | verschiedene Rätsel | Lücken |
|---|---|---|---|
| 2c (8 bis 9) | 100 % | 2997 | 8: 1545, 9: 1455 |
| 2d (10 bis 12) | 90 % | 2693 | 10: 1040, 11: 985, 12: 678 |
| 3b (19 bis 20, C nötig) | 0,4 % | 13 (bei 20 000 Seeds: 79) | 19: 24, 20: 55 (bei 20 000) |
| übrige | wie im Entwurf (1c, 2a 42 %; 1b, 2b, 3a 100 %; 3c 2,5 %) | | |

Alle gefundenen Rätsel waren eindeutig. Für etwa 24 Vorlagen je Station reicht das bei allen Stationen; 3b braucht im Skript einige zehntausend Versuche (wenige Sekunden). Zur Laufzeit gibt es keine Suche (Vorlagen mal Symmetrie, wie im Entwurf). Ob Typcheck, Tests und Build grün sind, prüft nur die Pipeline.

**Regel «eine Stellschraube»** (Test über `n`, `kaestchen`, `zeichen`, `luecken`, `noetig`): erlaubte Ausnahmen genau 1a → 1b, 1b → 1c, 2b → 2c, 2d → 3a, 3a → 3b (Pädagogin, 24. Dezember 2026). Alle anderen Schritte ändern genau eine. Die Namen stehen nicht in den Codes; ein Test prüft, dass keiner doppelt vorkommt.

### Klärungen vor dem Bau (Befunde des Testers, 24. Dezember 2026)

- **Startsätze ohne Versprechen (Befund 1 und 3, Variante A von UX und Pädagogin, 24. Dezember 2026):** Die Startsätze machen keine Aussage mehr über eine bestimmte Zeile, Spalte, Lücke oder Zahl (zum Beispiel «Fang dort an, wo schon viele Zahlen stehen.», 3b «Neu: Wo kann eine Zahl noch hin? Manchmal passt sie nur an einen Platz.»). Darum gibt es **keinen Filter für Startsätze** im Vorlagen-Skript und keine Funktion `startC`. Der Satz von 3b braucht keine eigene Bedingung: «Manchmal» sagt nichts über den Start, und dass C in jedem Rätsel von 3b gebraucht wird, sichert schon die Regel «C nötig». **Nicht gewählt:** ein Filter, der nur Vorlagen nimmt, für die jeder Startsatz stimmt. Er wäre machbar gewesen, die Messung steht im Ticket: 1b 2559 von 3000, 2a 683 von 1270, 2b 1627 von 2998, 2c 2137 von 2997, 2d 520 von 2693, 3a 2402 von 3000, 3b 57 von 158, 3c 142 von 1233. Für 3b und 3c waren es 40 000 Seeds. Kommt später ein Satz mit einer Aussage über das Gitter dazu, wird diese Aussage Bedingung im Skript und im Test. Sie muss dann unter allen Umformungen gelten (beim 4×4 ohne Kästchen tauscht das Spiegeln Zeilen und Spalten).
- **Reihenfolge der Einheiten (Befund 5):** Zeile vor Spalte vor Kästchen, wo genau eine Einheit gewählt wird: Befund nach dem Prüfen (erstes gezähltes oranges Feld in Leserichtung), Hilfe mit A und mit C. Bei B zeigt die Hilfe alle Einheiten des Felds. Schritt eines Felds ist der einfachste der Station, A vor B vor C.
- **Feld der Hilfe (Befund 6):** `hilfeFeld(t, aktiv)` in `sudoku.ts`, rein. Zuerst das aktive Feld, wenn es nicht vorgegeben und nicht grün ist und mit den Schritten der Station aus den bekannten Feldern lösbar ist (leer oder getippt). Sonst gilt: leere Felder vor getippten, darin A vor B vor C, dann die Leserichtung. `aufdeckFeld` liefert `t.sudoku.hilfe.feld`, also dasselbe Feld.
- **Hilfe 2 einmal je Aufgabe (Michael):** `t.sudoku.stufe2Bezahlt` (wird nie gespeichert), Muster wie `karteBezahlt` beim Zauberquadrat. Ab Klasse 2 kostet die erste Stufe 2 einer Aufgabe 1 Hilfepunkt, danach zeigt `hilfeKosten` für Stufe 2 die 0. «Aufdecken» kostet jedes Mal 1.
- **Hilfeangebot (Befund 7):** «Soll ich helfen? Tippe auf Hilfe.» kommt ab der zweiten falschen Prüfung derselben Aufgabe.

### Speicher (Version 3, additiv, ohne Migration)

| Feld | Bedeutung |
|---|---|
| `S` | Fortschritt im Otter-Sudoku (`GameProgress`), leer beginnt bei 1a |
| `stats.solved.S` | gelöste Sudokus |
| `stats.errors.doppelt`, `results[].errs.doppelt` | neue Fehlerart (`KINDS` in `storage.ts` und `ErrorKind`); fehlt sie, gilt 0 |
| `anzeige` | `{ "S": "formen" \| "otter" }`; fehlt, kaputt oder unbekannt → erster Wert aus `anzeigen` im Register (Formen); unbekannte Spiele fallen beim Bereinigen weg; geschrieben nur über `anzeigeWaehlen(stand, typ, wert)` |
| `fluss.offen` | darf auch `"S"` sein (von selbst über `TYPEN`) |
| `hinweise.spiele` | `NEUESTER_STAND` wird 6: einmal «Neu: das Otter-Sudoku!» |

Bekannte Grenze (nur bei einem Rückschritt der App): Eine ältere App liest den Stand weiter und verwirft beim Speichern `S`, `anzeige` und die Zahlen `doppelt`. Ohne Speicher gilt die Zeichenwahl bis zum Neuladen. **Tests:** feste Probe eines echten v3-Stands von `main` e55a9d4 (mit `muschel` und `fluss.kindTempo`, ohne `S`, `anzeige`, `doppelt`); v3 ohne H, K, U, Z, S; v2 und v1; Rundreise mit `"otter"` und `doppelt`; kaputte Werte; fehlender, werfender, kaputter Speicher mit spielbarem Sudoku; Zurücksetzen (Entscheid 3); Zeichenwahl ändert weder Code noch Seed noch Schlüssel; nichts vom Gitter im JSON; alte Schlüssel unverändert.

### Risiken (ergänzt)

- Grösster Brocken bleibt die Leiste mit 3, 4 oder 6 Zeichen in allen Layout-Blöcken; die Leiste der anderen Spiele darf sich nicht ändern (bytegleiches HTML, CSS nur in neuen Selektoren mit `zeichen-N`).
- `ui.ts` ist auf 1069 Zeilen gewachsen und ungetypt; neue Eingänge nur über Haken, Prüfung über den Text von `ui.ts`.
- Vorlagen für immer fest: jede Vorlage wird vor dem Merge vollständig geprüft. Die Lückenbereiche der Standard-Station 2c (8 bis 9) sind damit ebenfalls fest.
- Sprung 3a → 3b (Pädagogin) und Dauer einer 6×6-Aufgabe nur mit dem Kind prüfbar; Erkennbarkeit der Zeichen, Druck A4, Drehen des iPads, Safari-Leisten und ↑/↓ mit echter Tastatur nur von Hand.
- Parallel offene Tickets #34 (Farbe des aktiven Felds) und #27 (kann `seit` verschieben).

**Grösse:** gross. **Risiko:** mittel.

## Spielmodul-Schnittstelle (seit Ticket 18)

Neue Spiele hängen sich über zwei getypte Register ein, statt neue Weichen in `logic.ts` und `ui.ts` zu brauchen. Heute laufen der Kiosk, die Uhr und das Zauberquadrat darüber; Mauer, Reihe und Puzzle bleiben auf den bisherigen Weichen (Liste `ALTE_WEICHEN = ["M", "R", "H"]`).

**`SpielLogik` in `logic.ts`, Register `LOGIK: Partial<Record<TaskType, SpielLogik>>`:** `blattAnzahl`, `erzeuge(rng, station)`, `etiketten(t)`, freiwillig `blattStation(station, nr)`, `maxStellen(t, i)`, `vorpruefung(t)`, `befund(t)`, `hilfe(t)`, `hilfeKosten(t)`, `werkzeug(t)`, `schluessel(t)`. **Seit Ticket 19 dazu, alle freiwillig, mit dem bisherigen Verhalten als Standard:** `hilfe(t)` gilt für die Stufe `t.hintStage` und darf `null` liefern (Stufe passt nicht, weiter zur nächsten); `hilfeStufen` (Zahl der Stufen vor «Aufdecken», Standard 1); `richtig(t, i, v)` (Standard `v === t.sol[i]`); `fehlerArt(t, i, v, standard)` (Standard `classifyError`); `blattAnzahlFuer(station)` (Standard `blattAnzahl`). Mauer, Reihe, Puzzle und Kiosk verhalten sich damit unverändert (Fingerabdrücke). Eingänge in `logic.ts`: `makeTask` (nach dem Zufallsstart; M, R, H verbrauchen den Zufall unverändert), `applyHint` (Stufen über `hilfe` und `hilfeStufen`), `checkTask` (`richtig`, `fehlerArt`), `makeSheet` (`blattStation`, `blattAnzahlFuer`), dazu die Funktionen `maxStellen` (Standard 3), `vorpruefung`, `befund`, `hilfeKosten`, `werkzeug` (Standard `null`). **Seit Ticket 31 dazu, alle freiwillig, mit dem bisherigen Verhalten als Standard:** `hilfe(t, aktiv?)` bekommt das gewählte Feld (`applyHint(t, aktiv?)`; Kiosk und Uhr beachten es nicht, ohne Argument wie vorher); `aufgedeckt(t)` (nach «Aufdecken» eigene Hilfen schliessen); `folgefehler(t): readonly number[]` (einmal nach dem Färben gefragt; diese orangen Felder setzen `seen`, zählen aber nicht in `errors`, `errLog`, `errs`; fehlt der Haken, läuft `checkTask` im bisherigen einen Durchgang); `fokusNachFehler(t): number | null` (Feld, das nach «falsch» aktiv wird, über `ZO.fokusNachFehler`; `null` oder fehlt = erstes oranges Feld). Dazu in `logic.ts`: `standardStation` liefert `undefined` bei leerer Klasse, `stufenVon(type)` nennt die vorhandenen Stufen.

**`SpielAnsicht` in `src/spielansicht.ts`, Register `ANSICHT`:** `brett(t, ti, o, z)` (mit `BrettOptionen` `static`, `sol` und `BrettZustand` `aktiv`, `hinweis`), `platz`, `auftrag`, `werkzeugKnopf`, `saetze`, `startSatz(t, k)`, `wechselSatz(t, nach)`, `fensterZeile`, `blattAnleitung(sheet)`, `blattFuss`, `geloest`, `blattWahl`; seit Ticket 19 freiwillig `satz(t, key)` (Satz mit Zahlen aus der Aufgabe zu einem Schlüssel aus Vorprüfung oder Befund, `null` = Satz aus `saetze`) und `trennTasten` (Tasten, die ins nächste offene Feld derselben Aufgabe springen); seit Ticket 31 freiwillig `geloestSatz(t)` (Satz von Plitsch nach dem Lösen, fehlt = `OKMSG`), `nachLoesenMs(t, wenigerBewegung)` (Wartezeit vor dem Sterne-Fenster, fehlt oder 0 = sofort) und im `BrettZustand` das Feld `leuchten`. Alles liefert HTML als Text, ohne DOM, wie `start.ts`.

**Eingänge in `ui.ts`** (je Weiche ein Eingang vor dem bisherigen Zweig, über `ansicht(t.type)`): `platzHtml`, `helpBtnHtml`, `boardHtml`, `instruction`, `saetze`, `blattAnleitung`, Fuss des Blatts, Wahl im Bildschirm «Papierblatt» (`sheetsHtml`), `GELOEST`, Startsatz, Fensterzeile (`S.overlay.zeile`), Satz beim Feldwechsel (`wechsel()` nach `cell`, `next`, `prev`), Aktion `werkzeug` (`doWerkzeug`). `digit()` fragt `ZO.maxStellen`; `doCheck` und `checkAll` rufen `ZO.vorpruefung` vor `checkTask` und nehmen nach «falsch» `ZO.befund`, wenn es einen gibt; den Text dazu holt seit Ticket 19 `satzFuer(t, key)` (zuerst `satz` der Ansicht, sonst `saetze`). Die Tastatur fragt `trennTaste`/`trennen` (nur, wenn die Ansicht `trennTasten` hat); der Hilfe-Knopf zeigt ein Schild, wenn `ZO.hilfeKosten` nicht `null` ist. Spiele über die Schnittstelle bekommen am Spielbildschirm die Klasse `spiel-<typ>` (Kiosk `spiel-k`, Uhr `spiel-u`, Zauberquadrat `spiel-z`, für das Querformat); seit Ticket 33 auch Mauer und Puzzle über die Liste `QUER_ZWEISPALTIG` (siehe «Ziffernleiste (Ticket 33)»). Seit Ticket 33 übergeben `playHtml` und `checkHtml` die Knopfreihe an `leisteHtml`; die Schnittstelle hat dafür keinen neuen Haken (der Werkzeugknopf kommt weiter aus `werkzeugKnopf`). Seit Ticket 31: `doHint` übergibt das aktive Feld an `applyHint`; `doCheck` fragt nach «falsch» `ZO.fokusNachFehler` und nach dem Lösen `geloestSatz` und `nachLoesenMs` (Leuchten mit `S.leuchten`, siehe «Zauberquadrat (Ticket 31)»); `pfeilSenkrecht` beachtet `data-lage-x`/`data-lage-rahmen`; die Stufenwahl im Bildschirm «Papierblatt» kommt aus `ZO.stufenVon`; der Pfad aus `Pfad.klassenLage`.

**Wächter-Test** (`tests/kiosk.test.ts`, für die Uhr in `tests/uhr.test.ts`): Jeder Typ in `TYPEN` hat entweder `LOGIK` und `ANSICHT` oder steht in `ALTE_WEICHEN`; in `ui.ts` steht kein `"K"` und kein `K:` (und keine Weiche für `U` und `Z`); `logic.ts` importiert weder `kiosk-ui`, `spielansicht`, `ui` noch `start`; `kiosk.ts` importiert aus `logic.ts` nur Typen.

**Folgeticket (vorgeschlagen, nicht gebaut):** Mauer, Reihe und Puzzle auf die Schnittstelle umstellen, nach Ticket 19 und zusammen mit dem Typisieren von `ui.ts`. Bis dahin gibt es zwei Wege; der Wächter hält sie auseinander.

## Erweiterungspunkte

**Neues Spiel (Muster sind der Otter-Kiosk, die Otter-Uhr und das Zauberquadrat):**
1. Eigenes Spielmodul nach Regel 4 (Aufgabe = Typ + Stufe + Seed): Generator, Löser (Eindeutigkeit), Prüfung, Darstellung, Druckblatt. Muster: `src/kiosk.ts` (Logik, rein, getypt, importiert aus `logic.ts` nur Typen, Zufall als Argument) und `src/kiosk-ui.ts` (Darstellung als HTML-Text).
2. **Ein Eintrag in `SPIELE`** (`src/spiele.ts`) an seinem Platz in der festen Reihenfolge, im selben Pull Request wie das Spiel, mit `seit` = nächster Stand (nach dem Zauberquadrat 6) und `artikel`. Dann sagt Plitsch einmal «Neu: …» ohne weitere Änderung, und `NEUESTER_STAND` steigt von selbst. Bild nach dem Muster oben (Klassen `linie`, `akzent`, `flaeche`, `luecke`, `ziffer`; neue Klassen mit Regel in `style.css`).
3. Hat das Spiel Stationen (`pfad: true`): Typ-Buchstabe in `TaskType` und `TYPEN` (`logic.ts`), Eintrag in `STATIONS`, Buchstabe in `parseCode`, ein Objekt `SpielLogik` im Register `LOGIK` (ersetzt den Zweig in `makeTask` und die Zahl in `BLATT_ANZAHL`, die aus `blattAnzahl` abgeleitet wird). Speicher, Statistik, `S.game`, `eltSel`, Elternseite und Fehlertabelle folgen dann von selbst über `TYPEN` bzw. `PFAD_SPIELE`; ein fehlendes Spiel wird beim Laden leer ergänzt (Version 3 bleibt, Test wie AK-17.5). Ohne Pfad zeigt die Karte nur «Los geht’s». **Beginnt ein Spiel erst in einer höheren Klasse** (wie das Zauberquadrat ab Klasse 2), bleibt die Klasse in `STATIONS` einfach leer: Codes dieser Stufe sind ungültig, `stufenVon` blendet sie im Bildschirm «Papierblatt» aus, der Pfad zeigt die Zeile mit der Pille «ab Klasse N», der Speicher beginnt bei der ersten Station. Vergebene Typ-Buchstaben: M, R, H, K, U, Z; `Z` bleibt beim Zauberquadrat (`S` ist für das Otter-Sudoku vorgesehen, Ticket 36, Entwurf; Vorschlag für künftige Spiele: L Zahlenstrahl, E Ergänzen, D Rechendreieck).
4. Ein Objekt `SpielAnsicht` im Register `ANSICHT` (`src/spielansicht.ts`). `ui.ts` bleibt unverändert, ausser das Spiel braucht einen Eingang, den es noch nicht gibt (dann ein neues, freiwilliges Feld in der Schnittstelle, nie ein `if` auf den Typ). Der Wächter-Test verlangt `LOGIK` und `ANSICHT` für jeden Typ ausserhalb von `ALTE_WEICHEN`. Braucht das Spiel eigene Daten an `Task`, kommen sie als ein gebündeltes, nicht gespeichertes Feld dazu (`task.kiosk`, `task.uhr`); `sol` bleibt eine Liste von Zahlen je Feld. Weicht die Antwortregel ab (mehrere richtige Werte, eigene Fehlerart, mehrere Hilfestufen, andere Blattgrösse je Station), genügen die freiwilligen Haken von Ticket 19; für Folgefehler, Fokus nach «falsch», Hilfe am gewählten Feld, eigenen Satz und Wartezeit nach dem Lösen die von Ticket 31; neue Haken nur freiwillig und mit Standard gleich dem bisherigen Verhalten.
5. Start über die bestehende Aktion `data-act="start"` mit `data-type="<id>"`; der Test der Reihenfolge in `tests/start.test.ts` und `PFAD_SPIELE` im Test werden erweitert.
6. **Tasten ↑/↓ mit Test** (Vorgabe von Michael, AK-24.1): Normalfall über `feldSenkrecht` und die Lage der Felder (liegt ein Feld nicht dort, wo es für das Kind steht, genügen `data-lage-x="rahmen"` und `data-lage-rahmen`), sonst eine eigene reine Nachbarfunktion im Spielmodul (siehe «Pfeiltasten ↑/↓ (Ticket 24)»).
7. **Keine Doppel:** Reicht «gleiche Lösungszahlen in gleicher Lage» nicht als Gleichheit, liefert das Spiel `schluessel` in `SpielLogik`. Jede Station braucht deutlich mehr verschiedene Aufgaben als `blattAnzahl` (Test AK-28.1 läuft über alle Typen).
8. **Eingabe über die Ziffernleiste** (Ticket 33): Das Spiel bekommt die Leiste ohne eigenen Code (Ziffern, Löschen, ← →, Werkzeug aus `werkzeugKnopf`, Hilfe, Prüfen). Felder sind `button.cell` mit `data-act="cell"`; ein Eingabefeld (`input`) im Spiel würde die Bildschirmtastatur öffnen und ist darum nicht vorgesehen.
9. **Querraster mit Leiste rechts** (nur wenn das Spiel im Querformat zweispaltig stehen soll): die Hülle `.spiel-<typ>` in denselben Selektorlisten ergänzen, nicht kopieren: Querraster im Querformat-Block, Block «Leiste seitlich» (Lage, Raster, Knöpfe, Code-Zeile, und `--leiste-rechts`, wenn die rechte Spalte anders gerechnet wird als über `--spalten-quer`), die zwei `:has(#app>…)`-Regeln. Alles in `style.css`, der Kern bleibt unverändert. Ohne Eintrag bleibt das Spiel über die ganze Breite mit der Leiste unten. Die Lage-Tests in `tests/leiste.test.ts` werden ergänzt; der Tester misst im Browser, dass nichts unter der Leiste liegt.

**Entschieden mit Ticket 18:** Die Spielmodul-Schnittstelle gibt es (Abschnitt oben), zuerst nur für neue Spiele. Mauer, Reihe und Puzzle laufen bis zum Folgeticket über die bisherigen `if`-Weichen und Tabellen in `ui.ts` (`BRETT`, `GELOEST`, `instruction`, `helpBtnHtml`, `platzHtml`, `saetze`, `blattAnleitung`, `sheetsHtml`).

## Entscheidungen

| Datum | Entscheid |
|---|---|
| 27. November 2026 | Migration v2 → v3: der Futterkorb startet mit den bisher gesammelten Fischen (Michael). |
| 3. Dezember 2026 | Auf der Startseite erscheint ein Spiel erst, wenn es gebaut ist; das Register hat darum kein Feld `gebaut` (Michael, Ticket 20). |
| 3. Dezember 2026 | Der Schalter «Automatisch weiterkommen» zieht von der Startseite auf die Elternseite (Michael, Ticket 20). |
| 3. Dezember 2026 | Der Satz «Neu: …» gehört nicht zu Ticket 20, er kommt mit dem ersten neuen Spiel (Michael, Ticket 20). |
| 3. Dezember 2026 | Register `src/spiele.ts` und reine Funktionen `src/start.ts` statt HTML in `ui.ts`; Bilder ohne feste Farben über Klassen; Breite 1100 px nur über die Klasse `start` am `#app` (Architekt, Ticket 20). |
| 3. Dezember 2026 | Hunderter-Puzzle: Hundertertafel ab 1; «Pfeile zeigen» kostet ab Station 2d 1 Hilfepunkt, vorher gratis; Tausenderbuch später als eigenes Ticket, Klasse 3 bleibt bis 100 (Michael, Ticket 17). |
| 3. Dezember 2026 | Hunderter-Puzzle: Typ `H`, eigenes reines Modul `src/puzzle.ts`, Liste `TYPEN` statt fester M/R-Listen, Speicher bleibt Version 3 mit Ergänzung beim Laden statt v4, Standard-Station von Stufe 3 für immer 3b (Architekt, Ticket 17). |
| 4. Dezember 2026 | Satz «Neu: das Hunderter-Puzzle!» einmal auf der Startseite, gilt auch für Kiosk und Uhr (Merker `hinweise.spiele`, Feld `seit` im Register) (Michael, Ticket 17). |
| 4. Dezember 2026 | Klasse 3 im Puzzle mit zwei Stationen 3a und 3b, der Platz 3c bleibt frei für das Tausenderbuch (Michael, Ticket 17). |
| 4. Dezember 2026 | Otter-Kiosk: Preisschild in der Form «3 Fr. 70 Rp.», Münzen so gross wie echt, «Genau bezahlen» später (Michael, Ticket 18). |
| 4. Dezember 2026 | Otter-Kiosk: Typ `K`, Standard-Stationen 1c, 2c, 3d für immer fest; Rp.-Feld 2 Ziffern; Blatt `K3-…` mit 1 bis 4 aus 3b und 5 bis 6 aus 3d; Fehlerarten unverändert (Koordinator, «Klärungen vor dem Bau», Ticket 18). |
| 4. Dezember 2026 | Spielmodul-Schnittstelle `SpielLogik`/`SpielAnsicht` mit den Registern `LOGIK` und `ANSICHT`, zuerst nur für den Kiosk; Mauer, Reihe und Puzzle später in einem Folgeticket; Speicher bleibt Version 3, `K` additiv ohne Migration (Architekt, Ticket 18). |
| 4. Dezember 2026 | Puzzle-Kästchen quadratisch mit eigener Grösse `--pz`, auf jedem Gerät mindestens 48 × 48 px, Zellen der Mauer unverändert; Station 1a mit der Zahl in der Mitte; ↑/↓ springen zum nächsten offenen Kästchen der Spalte (Koordinator mit Michael, Ticket 17). |
| 4. Dezember 2026 | Pfeiltasten ↑/↓ in allen Aufgaben über eine allgemeine Regel `feldSenkrecht` (Lage auf dem Bildschirm); im Puzzle zuerst dieselbe Spalte, dann die nächste Zeile im selben Puzzle (`nachbarPuzzle`); jedes neue Spiel braucht ↑/↓ mit Test (Michael, Ticket 24). |
| 4. Dezember 2026 | Keine doppelten Aufgaben auf Papierblättern aller Spiele mit Unter-Seeds `<Code>/<n>/<k>`; Blatt-Codes mit Doppel ändern sich bewusst (Michael, Ticket 28). |
| 5. Dezember 2026 | Gleiche Zahlen mit anderen Lücken gelten als doppelt: Schlüssel ohne gegebene Felder (Mauer, Reihe: Zahlen in Lage; Puzzle: Raum und sortierte Zahlen) (Michael, Ticket 28). |
| 3. Dezember 2026 | Otter-Uhr: nur Ziffern, keine Sprechweise in Antworten, Sätzen und Stationsnamen (Michael, Ticket 19). |
| 5. Dezember 2026 | Otter-Uhr: volle Stunden und Viertel kommen vor, auch wenn sich die Zeiger fast decken; sonst mindestens 12° Abstand; Minutenzeiger immer oben (Michael, Ticket 19). |
| 5. Dezember 2026 | Otter-Uhr: Typ `U`, Standard-Stationen 1d, 2c, 3d für immer fest; Blatt `U3-…` mit 1 bis 4 aus 3b und 5 bis 6 aus 3d, Blatt `U3C-…` mit 3 Paaren; Fehlerarten unverändert (Klärungen vor dem Bau, Ticket 19). |
| 5. Dezember 2026 | Otter-Uhr als zweites Spiel über `SpielLogik`/`SpielAnsicht`; fehlende Eingänge als freiwillige Haken mit bisherigem Verhalten als Standard (`richtig`, `fehlerArt`, `hilfeStufen`, `blattAnzahlFuer`, `satz`, `trennTasten`), keine Weiche auf den Typ in `ui.ts`; Speicher bleibt Version 3, `U` additiv ohne Migration (Architekt, Ticket 19). |
| 8. Dezember 2026 | Zauberquadrat ab Klasse 2; die Zeile «Klasse 1» bleibt sichtbar, ohne Stationen, mit Schild «ab Klasse 2»; Standard-Stationen 2c «Vier Lücken» und 3c «Summe finden» für immer fest; ein Folgefehler wird orange mit eigenem Satz und zählt für die Sterne nicht als zusätzlicher Fehler; in 3c schreibt das Kind die Zaubersumme ins Schild, sie wird geprüft wie eine Lücke (Michael, Ticket 31). |
| 8. Dezember 2026 | Zauberquadrat: Station 3a mit 10 bis 90, nur Zehner (Lo-Shu mal 10), Felder bleiben zweistellig (Pädagogin, Ticket 31). |
| 8. Dezember 2026 | Zauberquadrat: Typ `Z`, Generator aus der Liste aller Quadrate und der Liste gültiger Lücken-Muster (zwei Züge, kein Verwerfen), Löser nur über «Linie mit genau einer Lücke», kein eigener Schlüssel (Regel aus Ticket 28), leere Klasse 1 allgemein gelöst (`standardStation` darf fehlen, `stufenVon`, `klassenLage`), neue freiwillige Haken `folgefehler`, `fokusNachFehler`, `hilfe(t, aktiv)`, `geloestSatz`, `nachLoesenMs`; Speicher bleibt Version 3, `Z` additiv ohne Migration (Architekt, Ticket 31). |
| 8. Dezember 2026 | Folgefehler-Regel mit Gruppen: erklärbar über eine Linie mit orangem Bezugsfeld, Gruppen über Bezugsfelder, je Gruppe mindestens eine Ursache, Folgefehler setzen `seen` ohne zu zählen; Fokus und Satz auf der ersten Ursache; Haken `folgefehler(t)` liefert die Liste nach dem Färben (Architekt, «Klärungen vor dem Bau», Ticket 31). |
| 9. Dezember 2026 | Zauberquadrat, Nachbesserung: Felder liegen im Prüfmodus nie über dem klebenden Ziffernblock (Ebene `--ebene-pad`); ↓ aus dem Schild in 3c führt zum Feld darunter, unabhängig von der Lage des Eingabefelds (`data-lage-x`/`data-lage-rahmen`); Blatt mit einfachen inneren Linien und Einzelwerten als Token (Michael, Ticket 31). |
| 9. Dezember 2026 | Tippen auf «Hilfe», «Prüfen» oder den Ziffernblock während dem Leuchten beendet es und zeigt sofort das Sterne-Fenster, ohne sonst etwas auszulösen (Michael, Ticket 31). |
| 9. Dezember 2026 | Plitschs Blase bekommt `role="status"` in allen Spielen, im Spiel und beim Blatt prüfen (Michael, Ticket 31). |
| 9. Dezember 2026 | Freiwilliger Haken `aufgedeckt` (nach «Aufdecken» schliessen Linie und Rechenkarte, die bezahlte Karte bleibt bezahlt) und gemeinsame Hilfe-Farbe `--hilfe…` für Uhr und Zauberquadrat; gebaut von Dev (Bau und Nachbesserung PR 32), vom Architekten beim Nachführen als Teil der Schnittstelle übernommen (Ticket 31). |
| 9. Dezember 2026 | Ziffernleiste fest unten (Variante B) statt Ziffernblock, Ziffernfolge 1 … 9, 0, keine Taste ← am iPhone hoch, ← und → im iPad hoch nebeneinander; im Querformat bei Kiosk, Uhr und Zauberquadrat rechts unter Plitsch («Ja, rechts»); Prioritäten iPad und iPhone vor Desktop (`CLAUDE.md` Regel 3) (Michael, Ticket 33). |
| 9. Dezember 2026 | Ziffernleiste: eigenes reines Modul `src/leiste.ts`; Leiste als letztes Kind der Bildschirm-Hülle in `#app` (ein Klick-Zuhörer); Lage nur über CSS, keine Klasse `leiste-seite` und kein neuer Haken in `SpielAnsicht`, `:has()` nur für Polster und Rollrand; `--sicht-h` mit `100svh` über `@supports`; Rollen über `bereichFuer`/`rollWeg` mit eigenem Bereich je Element; globaler Fokusring; `viewport-fit=cover` mit Schutzregeln; Speicher bleibt Version 3 (Architekt, Ticket 33). |
| 16. Dezember 2026 | Ziel iPad quer (1180 × 820 abzüglich Safari-Leisten) in allen Spielen und im Prüfmodus ohne Scrollen, iPad hoch wenn möglich; erlaubt: verdichten, ausblenden, Grössen variabel, nie unter 48 px für Touchziele und 72 px für Felder des Zauberquadrats (Michael, Befund, Ticket 33). |
| 16. Dezember 2026 | Umsetzung des Befunds von Dev, **ändert den Entscheid vom 9. Dezember** (Mauer und Puzzle dort über die ganze Breite) und braucht Michaels Bestätigung bei der Abnahme: Mauer und Puzzle im Querformat zweispaltig mit Leiste rechts (Liste `QUER_ZWEISPALTIG` in `ui.ts`); Code-Zeile rechts unter Plitsch, bei der Uhr links; Uhr und Zauberquadrat am iPad hoch aus der Fensterhöhe (`--uhr-reserve-hoch`, `--zq-reserve-hoch`), quer `--uhr-reserve-quer` 240 px statt 210 px; Prüfmodus erreicht das Ziel «ohne Scrollen» nicht (Vorschlag eigenes Ticket) (Dev, vom Architekten im Review übernommen, Ticket 33). |
| 16. Dezember 2026 | Flussfahrt: Das Kind wählt vor «Los» Schildkröte, Otter oder Fisch, die Eltern legen das höchste Tempo fest; Fisch 2,8 s, in der Fahrt bis 2,5 s; sanft schneller je Abschnitt, höchstens eine Stufe, nach Zusammenstössen wieder etwas langsamer; die letzte Wahl ist vorgewählt. Ändert AK-13.9 (Michael, Ticket 38). |
| 17. Dezember 2026 | Flussfahrt: Tiere über dem Höchsttempo der Eltern sind ausgeblendet; bei «Bewegung reduzieren» unterwegs nicht schneller; das Höchsttempo begrenzt nur das Tier; Ticket 38 wird nach Ticket 39 auf deren Stand gebaut (Michael, Ticket 38). |
| 20. Dezember 2026 | Entwurf Ticket 38, noch nicht gebaut: Speicher bleibt Version 3 mit dem additiven Feld `fluss.kindTempo`, `fluss.tempo` behält seine Werte und bedeutet «höchstes Tier»; Vorlauf je Reihe über Zonen (`EINPLAN_S` 4,5 s), damit keine sichtbare Reihe ihr Tempo wechselt; Fahrplan fest aus Seed, Tier und `steigt`, der Verlauf ändert nur Vorlauf und Dichte; kein Zähler der Zusammenstösse (Zahl aus `getroffen`); `MIN_SICHT` 2,5 s (Architekt, Ticket 38). |
| 20. Dezember 2026 | Flussfahrt: nach Zusammenstössen nur langsamer, Fahrplan bleibt fest; Fisch Abstand 1,1 s bis 1,0 s; «Fortschritt zurücksetzen» leert nur die Wahl des Kindes; bei 1 Abschnitt fehlt der Satz «Unterwegs wird der Fluss etwas schneller.»; etwas mehr Fische beim schnelleren Tier sind in Ordnung (gleiche Chance je Reihe, höchstens 20); Freigabe zum Bau auf dem Stand von Ticket 39 (Michael, Ticket 38). |
| 20. Dezember 2026 | Nachtrag Ticket 38 vor dem Bau: `wirdSchneller(steigt, abschnitte)`; Testmodus wählt beim ersten Öffnen ohne Speicher vor (Otter, bei «Bewegung reduzieren» Schildkröte); eine Reihe genau auf der Grenze 18 · k zählt zum alten Abschnitt (`abschnittDerReihe`, rechts geschlossen); `wellenBild(stufe)` mit Konstanten als Testanker; keine Namen `--tier-…`/`tierBild` für die Flussfahrt (Architekt, Ticket 38). |
| 24. Dezember 2026 | Otter-Sudoku: nur echte Doppel zählen als Fehler (Folgefehler werden orange, zählen nicht); Prüfmodus des Papierblatts immer mit Formen, ohne Zeichenwahl; «Fortschritt zurücksetzen» setzt die Zeichenwahl auf Formen; die Taste Entf löscht in allen Spielen (Michael, Ticket 36). Ein Pull Request (Koordinator nach Empfehlung des Architekten). |
| 24. Dezember 2026 | Abgleich Ticket 36 mit `main` e55a9d4, noch nicht gebaut: `seit: 6` bleibt (Muschelsuche steht in `OTTER_SPIELE`, nicht in `SPIELE`); `anzeige` und `doppelt` additiv in Version 3 neben `muschel` und `fluss.kindTempo`; `t.anzeige` setzt `ui.ts` nur beim Zeichnen des Spiels aus `S.anzeige` (eine Quelle, im Prüfmodus nie); `folgefehler` liefert die orangen Felder ohne eigenes Doppel, `fehlerArt` dann immer `doppelt`; `.spiel-s` am Ende der bestehenden Selektorlisten der Leiste; Lückenbereiche der Pädagogin (2c 8 bis 9, 2d 10 bis 12, 3b 19 bis 20) nachgemessen (Architekt, Ticket 36). |
| 24. Dezember 2026 | Otter-Sudoku: Hilfe 2 kostet ab Klasse 2 einmal je Aufgabe 1 Hilfepunkt (Michael, Ticket 36). Klärungen vor dem Bau: Startsätze ohne Versprechen (Variante A von UX und Pädagogin), darum kein Filter für Startsätze im Vorlagen-Skript und kein `startC`. Der Satz von 3b ist durch «C nötig» gedeckt. Einheiten in der Reihenfolge Zeile vor Spalte vor Kästchen. Hilfe-Feld: zuerst das aktive Feld, sonst leere vor getippten, darin A vor B vor C, dann die Leserichtung (Architekt, Ticket 36). |

## Datenschutz

Nichts wird übertragen, es gibt keine Drittanbieter und kein Konto. Das Datum je Aufgabe ist ein Tag ohne Uhrzeit. Das Hunderter-Puzzle und der Otter-Kiosk speichern nur, was Mauer und Reihe auch speichern (Station, geschafft, Ergebnisse), und den Merker `hinweise.spiele` (eine kleine Zahl). Die Otter-Uhr speichert ebenso nur Station, geschafft und Ergebnisse; Zifferblatt und Zeiger sind eigene SVG-Zeichnungen im Code. Das Zauberquadrat speichert ebenso nur Station, geschafft und Ergebnisse; Quadrat, Lücken und Hilfen werden nie gespeichert, Stern und Startbild sind eigene SVG-Zeichnungen im Code, keine neue Abhängigkeit. Münzen, Noten und Waren des Kiosks sind eigene SVG-Zeichnungen im Code, ohne Bilder, Schriften oder Abhängigkeiten von aussen. Die Flussfahrt speichert nur Zahlen, Ja/Nein und kurze Kennungen (kein Zeitstempel, kein Seed, kein Verlauf der Fahrten); sie bringt keine neue Abhängigkeit und keine Bilder oder Schriften von aussen. Die Ziffernleiste (Ticket 33) speichert nichts, bringt keine Abhängigkeit, ihre Symbole sind Inline-SVG im Code.

## Offen

- Die Reihen-Stationen sind getestet (1500 Aufgaben je Station, gültig, im Zahlenraum, Anker passen), die Eindeutigkeit der Reihen bleibt wie bisher nur über die Anker abgesichert.
- Die Oberfläche (`ui.ts`) ist weiter ungetypt; die Bedienung ist im Browser geprüft, nicht am echten iPad.
- Maus- und Touch-Bedienung, nicht markierbarer Text und Kopier-Knöpfe: Ticket 8.
- Flussfahrt: Tempo, Vorlauf, Dauer und Spielgefühl sind nur mit dem Kind am echten iPad prüfbar; die Konstanten in `fluss.ts` sind Vorschläge.
- Flussfahrt: Unter 4 Bildern je Sekunde läuft das Spiel langsamer (die Sicherung greift trotzdem nach 120 s Echtzeit). Ein einzelnes Bild über 1 s zählt für die Sicherung nur mit 1 s.
- Flussfahrt: Bewegung von Plitsch, Zusammenstoss (Rückstoss, Spritzer) und Spielfeld-Grösse in Safari sind nur im Browser und an der Vorschau prüfbar; am echten iPad offen.
- Flussfahrt: Die Grösse des Bundles ist nicht gemessen; nur die Pipeline baut es.
- Startseite: Knöpfe unter dem Finger, Höhe mit der Safari-Leiste, grössere Systemschrift und das Finden des Spiels am Bild sind nur am echten iPad prüfbar.
- Speicher Version 3: Eine ältere App (vor Ticket 13) liest weiter `zahlenotter.v2` und sieht den Stand von vor dem Update, nicht den Fortschritt danach.
- Hunderter-Puzzle: Eine ältere App (vor Ticket 17) liest den v3-Stand ohne `H` und verwirft beim Speichern den Puzzle-Fortschritt und `hinweise.spiele` (bewusst in Kauf genommen, nur bei einem Rückschritt der App).
- Hunderter-Puzzle: Kästchen und Pfeil-Schildchen mit dem Finger, Lesbarkeit der kleinen Tafel für das Kind, Fenster auf dem iPad quer und Druck auf A4 (13 mm) sind nur am echten iPad bzw. auf Papier prüfbar.
- Hunderter-Puzzle: Typcheck, Tests und Build prüft nur die Pipeline (in der Cloud-Sitzung sind keine Pakete installierbar).
- Otter-Kiosk: Eine ältere App (vor Ticket 18) liest den v3-Stand weiter und verwirft beim Speichern `K` (wie bei `H`, nur bei einem Rückschritt der App).
- Otter-Kiosk: Lesbarkeit der kleinsten Münzen (Natel 5 Rp. etwa 44 px), Erkennen der Münzen, Vorzählen mit dem Kind, iPad quer ohne Scrollen (zweispaltig) und Druck auf A4 sind nur am echten iPad, mit dem Kind bzw. auf Papier prüfbar. Typcheck, Tests und Build prüft nur die Pipeline.
- Otter-Uhr: Eine ältere App (vor Ticket 19) liest den v3-Stand weiter und verwirft beim Speichern `U` (wie bei `H` und `K`, nur bei einem Rückschritt der App).
- Otter-Uhr: Lesbarkeit der Zeiger (besonders bei fast gedeckten Zeigern), Grösse der Uhr am iPad quer und auf dem Natel, Tippen der Felder, Fünferpunkte mit dem Kind und das Druckmass (Uhren etwa 55 mm, Paare 40 mm) sind nur am echten iPad, mit dem Kind bzw. auf Papier prüfbar. Typcheck, Tests und Build prüft nur die Pipeline.
- Otter-Uhr und Ticket 28: Die U-Blätter sind von der neuen Gleichheit aus Ticket 28 nicht betroffen, weil die Uhr einen eigenen Schlüssel hat; die Unter-Seeds gelten auch für U-Blätter.
- Pfeiltasten ↑/↓: mit echter Tastatur am iPad (Tastaturhülle) und im Zusammenspiel mit dem Scrollen in Safari nur von Hand prüfbar.
- Doppelte Aufgaben: Ein schon gedrucktes Blatt, dessen Code ein Doppel hatte, passt beim Prüfen nicht mehr zu den ersetzten Aufgaben (bewusst, Entscheid von Michael). Typcheck, Tests und Build prüft nur die Pipeline.
- Zauberquadrat: Eine ältere App (vor Ticket 31) liest den v3-Stand weiter und verwirft beim Speichern `Z` (wie bei `H`, `K` und `U`, nur bei einem Rückschritt der App). Sie kennt den Typ `Z` nicht: ein Blatt-Code `Z…` ergibt dort `null`.
- Zauberquadrat: Druckmass 3c (knapp auf A4, Safari und Chrome, je 2c und 3c), Dauer und Überspringen des Leuchtens, Folgefehler-Satz mit dem Kind, Pfad mit leerer Zeile, Prüfmodus mit Ziffernleiste und Scrollen (trifft jede Taste?), Felder bei Tablet quer mit Safari-Leisten und ↑/↓ mit echter Tastatur sind nur am echten iPad, mit dem Kind bzw. auf Papier prüfbar. Typcheck, Tests und Build prüft nur die Pipeline.
- Zauberquadrat: 2a und 3a haben nur 8 verschiedene Aufgaben; Blätter ersetzen dort fast immer Aufgaben über Unter-Seeds (gewollt, gemessen beim Entwurf).
- `standardStation` liefert seit Ticket 31 `undefined` bei leerer Klasse; neue Aufrufer müssen das beachten (bekannte Stellen: `makeCode`, `makeTask`, `ziehAufgabe`, `parseCode`, `migrateV1`).
- Zwei Wege bis zum Folgeticket: Mauer, Reihe und Puzzle über die alten Weichen in `ui.ts`, Kiosk, Uhr und Zauberquadrat über `LOGIK`/`ANSICHT`.
- Ziffernleiste: nur am echten iPad und iPhone in Safari prüfbar sind `position:fixed` beim Ein- und Ausblenden der Adressleiste, Home-Balken und Kamera-Aussparung (`viewport-fit=cover`), Drehen, Doppeltipp, das Finden der Leiste rechts und das Gefühl der Tasten mit dem Kind; echter Druck nur auf Papier (H-33.1 bis H-33.10). Typcheck, Tests und Build prüft in der Cloud-Sitzung nur die Pipeline; Lage-Tests im Browser (Playwright, WebKit) gibt es in der Pipeline noch nicht (Rückfrage 1 im Entwurf, eigenes Ticket).
- Ziffernleiste: Der Prüfmodus erreicht das Ziel «ohne Scrollen» vom 16. Dezember 2026 nicht (4 bis 8 Aufgaben untereinander); Vorschlag von Dev: eigenes Ticket «Prüfmodus im Querformat zweispaltig».
- Ziffernleiste: Mauer (4 Reihen, Basis 4 × 104 px) und Puzzle (Breite 4: 4 × 88 px + 3 Lücken à 30 px = 442 px) in der linken Spalte sind knapp: Bei 980 px Inhaltsbreite (iPad quer, alle Breiten ab 980 px) passt es rechnerisch (Spalte etwa 488 px, innen etwa 468 px), bei Fenstern von 900 bis etwa 935 px Breite reicht die linke Spalte für das breiteste Puzzle rechnerisch nicht (etwa 426 px innen). Messung durch den Tester offen.
- Ziffernleiste: In der seitlichen Lage hat `#app` unten nur den Sicherheitsrand; was rechts unter der Leiste liegt (Plitsch, Code-Zeile mit Kopierknopf, Felder der Uhr), ist nur erreichbar, wenn die linke Spalte die Seite lang genug macht. Gemessen bis 1280 × 600 (Dev); die Untergrenze `min-height:501px` ist ein technischer Wert und wird angehoben, falls der Tester darunter Verdecktes findet.
- Ziffernleiste: `QUER_ZWEISPALTIG` in `ui.ts` ist eine zweite Liste neben dem CSS; sie fällt mit dem Umstellen von Mauer und Puzzle auf die Schnittstelle weg.
- Ticket 38 (freigegeben, noch nicht gebaut): die Rückfragen sind entschieden (20. Dezember 2026, Nachtrag im Abschnitt zu Ticket 38). Vor dem Bau offen bei der UX: neue Namen für Tierknopf, Tokens und Tierbilder (Befund 1), Wortlaut der Blase ohne den Satz zum Anstieg und Zusatz im Elterntext (Befund 3), Mass der Bugwelle. Handprüfungen H-38.1 bis H-38.13 (Testdatei).
- Muschelsuche (Ticket 39): Diese Datei hat noch keinen Abschnitt dazu; er wird nach dem Merge von PR 40 nachgeführt.
