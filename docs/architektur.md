# Architektur

Stand: Ticket 13 (Plitschs Flussfahrt, Speicher Version 3; Nachbesserungen bis 3db7ce7) und Ticket 5 (Hilfen nur auf Anfrage). Diese Datei beschreibt, was im Code steht, nicht Pläne.

## Module

| Datei | Inhalt |
|---|---|
| `src/logic.ts` | Zufall, Codes, Stationen, Generator (Mustermauer und Reihenpfad), Etiketten, Prüfen, Hilfen, Sterne |
| `src/progress.ts` | Regeln fürs Weiterkommen: `sicher`, `aufstieg`, `angebotFaellig`, nächste und leichtere Station |
| `src/storage.ts` | Lokaler Speicher Version 3, Migrationskette v1 → v2 → v3, `load` und `save`; reine Funktionen für Futterkorb und Flussfahrt (`fischeVerdienen`, `fahrtOeffnen`, `fahrtBeginnt`, `abschnittGegessen`, `fahrtEnde`, `gezaehlt`, `tempoWirksam`, `zustandAus`, `zuruecksetzen`) |
| `src/pfad.ts` | Pfad: Zustand der Stationen, Zeilen je Klasse, Lage auf dem Spielbrett |
| `src/fluss.ts` | Flussfahrt, reine Spiel-Logik ohne DOM: Konstanten, Fahrplan aus Seed, Fahrt (`neueFahrt`, `tippen`, `schritt`, `pause`, `beenden`), Zählfrage, Fünferreihen |
| `src/fluss-ui.ts` | Flussfahrt, getypter Bildschirm: Zeichenfläche (Canvas 2D), Eingabe, Pause, Fenster, Sätze von Plitsch, Bewegung von Plitsch (`otterPose`, `wechselKurve`, `stossKurve`); `starteFluss(root, optionen)` |
| `src/vorschau.ts` | `istVorschau(hostname)`: erkennt Vorschau und lokale Prüfung für den Testmodus der Flussfahrt |
| `src/copy.ts` | Kopieren in die Zwischenablage mit Notbehelf |
| `src/qr.ts` | QR-Encoder ohne Abhängigkeiten |
| `src/ui.ts` | Oberfläche (noch ungetypt) |

## Stationen

Jedes Spiel hat Stationen je Klasse: **Mustermauer 9** (1a, 1b, 2a bis 2d, 3a bis 3c), **Reihenpfad 10** (1a bis 1c, 2a bis 2c, 3a bis 3d). Die Stationen mit `standard` entsprechen genau den früheren Stufen: Mauer `1b`, `2c`, `3c`, Reihe `1c`, `2c`, `3d`. Sie benutzen unverändert den alten Zufallsstart und den alten Reihen-Generator; ein Test vergleicht sie mit dem Prototyp (je 3000 Seeds).

Zwischen zwei aufeinanderfolgenden Stationen ändert sich höchstens eine Stellschraube (`MAUER_DIMS`, `REIHE_DIMS`). Ausnahme: der Klassenwechsel der Mauer von `1b` nach `2a` (Zahlenraum grösser, Zehnerübergang beginnt neu). Ein Test prüft das an den Tabellen.

Neue Stationen benutzen einen eigenen Zufallsstart (`Typ + Station : Seed`). Der Mauer-Generator nimmt dafür eine Konfiguration je Station (`mauerCfg`), der Reihen-Generator für neue Stationen hat eigene Parameter (`REIHE_GEN`).

Die Mauer-Stationen sind am Generator gemessen (lösbar und eindeutig in je 1500 Seeds). «Bis 20 ohne Zehnerübergang» gibt es bei drei Reihen nicht, darum beginnt Klasse 1 mit «bis 10» (`1a`) und «bis 20» (`1b`).

## Codes

`<Typ><Stufe><Station>-<5 Zeichen>`, zum Beispiel `M2B-K7P2Q`. Der Stationsbuchstabe steht gross, weil `parseCode` die Eingabe in Grossbuchstaben wandelt. Bei der Standard-Station bleibt das alte Format (`M2-K7P2Q`), und der alte Code ergibt dieselbe Aufgabe wie vorher. Der Code mit Buchstabe der Standard-Station wird auf das alte Format vereinheitlicht.

## Etiketten

Jede Aufgabe trägt Etiketten (`task.tags`), die aus der Aufgabe berechnet werden und nicht gespeichert sind. Mauer: `addieren`, `abziehen`, `abziehen-basis`, `zehneruebergang`, `zahlenraum-N`, `hoehe-N`. Reihe: `vorwaerts` oder `rueckwaerts`, `konstant`, `wechselnd` oder `wachsend`, `schritt-N`, `regel-genannt` oder `regel-entdecken`, `bogen-gratis` oder `bogen-kostet`. Sie bereiten «Gezielt üben» vor und werden noch nicht ausgewertet.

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
- **Touchziele:** Knöpfe, Auswahlfelder und die bedienbaren Felder sind mindestens 48 px hoch; der Schalter «Automatisch weiterkommen» hat eine grössere Tippfläche über `::before`. Die gedruckten Felder des Blatts bleiben unverändert (`button.cell`, nicht `.cell`).
- **Natel:** Eigene Regeln stehen in einem einzigen Block `@media (max-width:600px)` am Ende von `style.css`. Prioritäten bei Design-Entscheiden (Vorgabe von Michael): 1. Tablet, 2. Desktop, 3. Natel. Deshalb ändert der Block nur schmale Bildschirme; ein Bildvergleich zeigt Tablet (768, 820, 1180 px) und Desktop (1280 px) pixelgleich zum Stand davor. Auf dem Natel bleibt die Zahlenreihe einzeilig mit weniger Abstand (Felder 38 bis 41 px breit, 48 px hoch), der Titel kann umbrechen, die Pfad-Stationen sind 52 px.
- **Kontrast:** Weisse Schrift auf Petrol, graue Zusatzschrift und dunkle Schrift auf Orange kommen auf mindestens 4,5 zu 1. `tests/design.test.ts` prüft die Stilregeln und die Farben.

## Hilfen auf Anfrage (Ticket 5)

- Alles steht in `src/logic.ts` und ist ohne Browser getestet (`tests/hilfen.test.ts`). Die Aufgabe trägt den Zustand: Reihe `arcsFree`, `arcsOn`, `arcsPaid`; Mauer `eq` (gezeigte Rechnung: Stein, Text, die zwei bekannten Steine) und `eqPaid` (Steine, für die schon bezahlt ist). Nichts davon wird gespeichert, das Speicherformat bleibt Version 2.
- `REIHE_DIMS.boegen` ist `gratis` (1a bis 2b) oder `kostet` (ab 2c); die Regel «eine Stellschraube je Station» gilt weiter. `showSteps` ist am Anfang immer leer und wird nach dem Lösen gefüllt; `arcVisible` entscheidet, welcher Bogen zu sehen ist (bei verdeckter Regel nur zwischen bekannten Zahlen).
- `applyHint` hat zwei Stufen (markieren gratis, aufdecken 1 Punkt). `toggleArcs`, `showEquation`, `hideEquation`, `eqTarget`, `arcsCost` und `eqCost` bedienen die zwei neuen Knöpfe; die Oberfläche zeigt die Kosten vorher als Schild. Die Rechnung verschwindet, sobald ihr Stein richtig ist (`checkTask`, Aufdecken).
- Die Oberfläche reserviert über der Mauer einen festen Platz (`.rechnung-platz`, 60 px, Natel 48 px), damit die Mauer beim Ein- und Ausblenden nicht springt.

## Plitschs Flussfahrt (Ticket 13)

Mini-Spiel nach einer fertigen Einheit: Plitsch treibt in 3 Spuren den Fluss hinunter, das Kind tippt links oder rechts, um Hindernissen auszuweichen; entdeckte Fische werden am Ziel in Fünferreihen gezählt. Logik in `src/fluss.ts` (rein, testbar), Bildschirm in `src/fluss-ui.ts`, Einbau in `src/ui.ts` (Bildschirm `fluss`, Kasten in der Abschlussübersicht, Korb-Zeile auf der Startseite, Abschnitt «Flussfahrt» auf der Elternseite).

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

**Testmodus der Vorschau** (Vorgabe von Michael, 1. Dezember 2026: «im pr soll das spiel direkt spielbar sein ohne einschränkung»): `istVorschau(hostname)` in `src/vorschau.ts` ist wahr für `….onrender.com`, `localhost` und `127.0.0.1`, auf GitHub Pages (`goerks.github.io`) nie. Nur dann zeigt die Startseite den Knopf «Flussfahrt testen (Vorschau)» (gestrichelt), und die Adresse `#fluss` öffnet den Testmodus; ausserhalb der Vorschau tut `#fluss` nichts. Der Testmodus (`flussTestStarten` in `ui.ts`) fährt immer 5 Abschnitte mit einem Korb im Arbeitsspeicher und **bucht nichts**: kein Futter, keine Fahrten, Zähler, offene Fahrt oder Merker, kein Speichern. Im Startfenster steht «Test der Vorschau: nichts wird gespeichert» mit einer Tempo-Wahl (nur für den Test, nicht gespeichert); am Ende gibt es zusätzlich «Nochmals fahren (Test)». «Noch 5 Aufgaben» startet im Testmodus `S.flussSpiel`: beim Öffnen des Testmodus das Spiel der laufenden oder letzten Sitzung (`S.session`), sonst das der offenen Fahrt (`fluss.offen`), sonst der bisherige Wert (zu Beginn «M»). Beim Verlassen wird `#fluss` aus der Adresse entfernt. Die echte Fahrt («Flussfahrt», «Ja») schaltet den Testmodus aus.

**Farben:** Die Zeichenfläche liest ihre Farben aus den Variablen in `:root` (`style.css`), keine festen Werte im Skript. Neu seit den Nachbesserungen: `--schal` (Schal auf der Zeichenfläche und im Bild von Plitsch in `ui.ts`), `--schal-streifen` (Streifen auf dem Schal im Bild von Plitsch in `ui.ts`, statt festem Weiss), `--maul`, `--glitzer`, `--blase`, `--spritzer` (Tropfen beim Zusammenstoss) und `--hindernis-rand`. **Kontrast-Ränder:** Hindernisse haben einen dunklen Rand (`--hindernis-rand`, mindestens 3 : 1 Helligkeitskontrast zum Wasser, nicht nur der Farbton). Die Pfeile haben einen vollen Rand in `--ink`; nur ihre Fläche ist halb durchsichtig (`::before` mit Deckkraft 0,55, auf dem Ufer 0,75). Die Fische der Zählfrage haben feste Grössen über `--zaehlfisch-b` und `--zaehlfisch-h` (Natel kleiner).

**Testanker** (für Browserprüfungen in der Sitzung): am Wurzelelement `.fluss` die Attribute `data-zustand` (`bereit`, `faehrt`, `pause`, `ende`), `data-spur` (0 bis 2) und `data-abschnitt`; Knöpfe mit `data-fl` (`links` bzw. `pause` in der Leiste, `los`, `weiter`, `fertig`, `zahl`, `aufgaben`, `start`, im Testmodus `tempo` und `wieder`); `window.__ZO_APP.fahrt()` liefert die laufende Fahrt. Der Vorlesebereich (`aria-live="polite"`) sagt «Abschnitt n von m» und Plitschs Sätze.

**Tests:** `tests/storage.test.ts` (Version 3, Kette, alte Schlüssel, Bereinigung, Verdienen, offene Fahrt, Zurücksetzen, Tempo, nur Zahlen gespeichert), `tests/fluss.test.ts` (Invarianten, Löser, Bildrate, Teilschritte, Sicherung auch bei wenigen Bildern, Dichte, Futter, Zählfrage, keine Netzwerkzugriffe, keine neue Abhängigkeit), `tests/fluss-ui.test.ts` (Texte, Steuerung, Pause, Bedienhilfen, Spielfeld-Grösse mit Rückfall, Vorlauf im Bild, Testmodus der Vorschau, Bewegung von Plitsch, Zusammenstoss) und `tests/design.test.ts` (Farbvariablen, Tippziele, Natel-Block, nicht drucken).

## Datenschutz

Nichts wird übertragen, es gibt keine Drittanbieter und kein Konto. Das Datum je Aufgabe ist ein Tag ohne Uhrzeit. Die Flussfahrt speichert nur Zahlen, Ja/Nein und kurze Kennungen (kein Zeitstempel, kein Seed, kein Verlauf der Fahrten); sie bringt keine neue Abhängigkeit und keine Bilder oder Schriften von aussen.

## Offen

- Die Reihen-Stationen sind getestet (1500 Aufgaben je Station, gültig, im Zahlenraum, Anker passen), die Eindeutigkeit der Reihen bleibt wie bisher nur über die Anker abgesichert.
- Die Oberfläche (`ui.ts`) ist weiter ungetypt; die Bedienung ist im Browser geprüft, nicht am echten iPad.
- Maus- und Touch-Bedienung, nicht markierbarer Text und Kopier-Knöpfe: Ticket 8.
- Flussfahrt: Tempo, Vorlauf, Dauer und Spielgefühl sind nur mit dem Kind am echten iPad prüfbar; die Konstanten in `fluss.ts` sind Vorschläge.
- Flussfahrt: Unter 4 Bildern je Sekunde läuft das Spiel langsamer (die Sicherung greift trotzdem nach 120 s Echtzeit). Ein einzelnes Bild über 1 s zählt für die Sicherung nur mit 1 s.
- Flussfahrt: Bewegung von Plitsch, Zusammenstoss (Rückstoss, Spritzer) und Spielfeld-Grösse in Safari sind nur im Browser und an der Vorschau prüfbar; am echten iPad offen.
- Flussfahrt: Die Grösse des Bundles ist nicht gemessen; nur die Pipeline baut es.
- Speicher Version 3: Eine ältere App (vor Ticket 13) liest weiter `zahlenotter.v2` und sieht den Stand von vor dem Update, nicht den Fortschritt danach.
