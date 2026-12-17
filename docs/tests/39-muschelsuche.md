## Tester: Testfälle

Muschelsuche (Ticket #39), vor dem Bau. Grundlage: Vorschlag der Pädagogin (7775422155), Detail-Design UX (7785003830), Technischer Entwurf (7786621205), Entscheide von Michael (7780732283, 7784533475, 7786516237, 7820233678), Freigabe (7786580447), Prototyp `muschel-detail.html` und `main` am Stand 3e65f3e. Gebaut ist nichts. Diese Fassung kommt mit dem Bau als `docs/tests/39-muschelsuche.md` in den Zweig `feature/39-muschelsuche`.

Abkürzungen: **T** = automatisch (Vitest, Testname mit AK- und T-Nummer), **B** = Browserprüfung (Playwright, nur in der Sitzung, nicht in der Pipeline), **H** = Handprüfung (offen bis geprüft: echtes iPad, iPhone, mit dem Kind). **R1** = Runde 1 (6 Muscheln, 3 Paare), **R2** = Runde 2 (12 Muscheln, 6 Paare). **Probe P3** = echter v3-Stand von `main` 3e65f3e ohne `muschel` mit offenem Merker (T-39.9.1).

Wo der Entwurf noch Namen offenlässt («Namen darf Dev anpassen»), gelten die Namen aus dem Technischen Entwurf; benennt Dev um, passt Dev die Testnamen an, die Erwartung bleibt.

## Abnahmekriterien

- **AK-39.1 Tiervorrat:** genau 9 Tiere (Ente, Biber, Libelle, Schwan, Schnecke, Maus, Marienkäfer, Fledermaus, Regenwurm) mit Name, unbestimmtem Artikel, Mehrzahl und Paarname wie im Detail-Design 2.; kein Frosch, kein Krebs, kein Fisch; keine Hauptfarbe grün oder orange; Bilder als SVG im Code, Farben nur über `--tier-…` und `--tier-umriss`; lange Namen trennen nur an der Wortfuge («Fleder-maus», «Marien-käfer», «Regen-wurm»).
- **AK-39.2 Bretter aus dem Seed:** Eine Suche ist Seed + Runde. Gleicher Seed ergibt dieselbe Tierfolge und dieselben Bretter. R1 hat 6 Karten mit den ersten 3 Tieren der Folge, R2 hat 12 Karten mit genau den 6 übrigen; jedes Tier genau zweimal je Brett; R1 und R2 ohne gemeinsames Tier, zusammen alle 9. Namensraum `MS:` (Tierfolge `MS:<seed>`, Lage `MS:<seed>:<runde>`). Kein `Math.random`, keine Uhrzeit ausser `newSeed(5)` beim Öffnen. Der Seed wird nicht gespeichert und erscheint nicht als Code.
- **AK-39.3 Aufdecken und Paare:** Erste Muschel offen; zweite gleich: Paar gefunden (grün mit Haken, nicht mehr antippbar, Tier ans Ufer); zweite ungleich: beide bleiben offen, ohne Frist, ohne Orange, bis zum nächsten Tipp. Der nächste Tipp auf eine andere Muschel deckt beide zu und öffnet die neue als erste; ein Tipp auf eine der beiden offenen deckt die andere zu, und diese zählt als erste. Gefundene oder schon offene Muscheln (ausserhalb des ungleichen Paars) und ungültige Indizes: keine Wirkung. Schnelles Doppeltippen löst nichts doppelt aus.
- **AK-39.4 Runden und Ende:** Runden = kleinere Zahl von 2 und Korb; Korb 0: keine Suche (`null`). Nach dem letzten Paar einer Runde Ereignis `runde`, Fenster nach 0,9 s (Weniger Bewegung 0,3 s); bei 2 Runden nach R1 «Weiter: 12 Muscheln» oder «Fertig für heute»; nach der letzten Runde Ereignis `ende`. Keine Zeitgrenze, keine Sicherung. «Gleich beim ersten Mal»: beide Karten beim Finden zum ersten Mal offen (eine Karte, die seit dem ersten Aufdecken offen geblieben ist, zählt als zum ersten Mal offen); bei mehreren nennt Plitsch das zuletzt gefundene (über beide Runden). Keine Zähler für Züge, keine Zeit, kein Rekord.
- **AK-39.5 Futter je Runde:** Gebucht wird im Moment des Ereignisses `runde`: Korb −1, `muschel.gegessen` +1, sofort gespeichert (`rundeGegessen`). Korb 0: nichts; Korb 1: 1 Runde, danach Korb 0; Korb 2 und mehr: höchstens 2. Eine angefangene Runde kostet nichts («Fertig für heute», Tab schliessen, Neuladen). Der Korb wird nie negativ, `fish` sinkt nie, die Muschelsuche bringt keine Fische in den Korb. Der Satz am Ende nennt, was die Buchung wirklich abgezogen hat.
- **AK-39.6 Sätze von Plitsch:** alle Sätze aus Detail-Design 4. wörtlich, mit richtigem Artikel, Einzahl und Mehrzahl, Ich-Form, ein Gedanke je Blase.
- **AK-39.7 Pause, Fertig für heute, Neuladen:** Pause über Knopf, Esc, Hintergrund (`visibilitychange`) und Drehen nur, wenn sich die Spaltenzahl ändert (gelesen aus dem berechneten Stil des Rasters, keine zweite Liste im Skript). Pause: «Weiter suchen» stellt das Brett unverändert wieder her (offene Karten, gefundene, Fokus). «Fertig für heute» aus der Pause und aus dem Rundenfenster beendet früh. Neuladen mitten im Spiel beendet die Suche, Gebuchtes bleibt, das Brett ist weg.
- **AK-39.8 Merker «Otter-Spiel offen»:** `fluss.offen` bleibt im Format gleich und bedeutet «ein Otter-Spiel ist offen». Eine fertige Einheit setzt ihn (höchstens einer). «Los» in der Flussfahrt (`fahrtBeginnt`) oder in der Muschelsuche (`sucheBeginnt`) schliesst ihn; «Zurück» vor «Los» lässt ihn offen. `spielOeffnen` ersetzt `fahrtOeffnen` (Alias erlaubt).
- **AK-39.9 Speicher Version 3, additiv:** Neuer Block `muschel` mit `spiele`, `frueh` (höchstens `spiele`), `gegessen`; `cleanMuschel` macht aus negativ, Bruch, Text, fehlend 0; fehlt `muschel` oder ist es kaputt: `emptyMuschel()`. Keine Migration, kein neuer Schlüssel; jeder ältere Stand (v3 ohne `muschel`, v2, v1, leer) lädt ohne Verlust; ein offener Fahrt-Merker bleibt offen. Alte Schlüssel bleiben Byte für Byte gleich. Vom Brett wird nichts gespeichert. Fehlender oder werfender `localStorage` bricht nichts, die Muschelsuche ist spielbar. `zuruecksetzen` leert `muschel`. Bekannte Grenze: Eine ältere App verwirft `muschel` beim Speichern.
- **AK-39.10 Kasten nach der Einheit:** Plitsch mit Blase, zwei gleich grosse orange Wahlknöpfe (Flussfahrt zuerst, Bild 64 px, Preiszeile mit Korbsymbol), Futterkorb links, «Später» rechts; kein Knopf vorgewählt; solange Plitsch fragt, sind «Noch 5 Aufgaben» und «Zur Startseite» ausgeblendet. Preis aus `preis(spiel, futter)` = kleinere Zahl von Höchstwert (5 bzw. 2) und Korb. Texte für Korb ≥ 5, 2 bis 4, 1, nach «Später», leer wie im Detail-Design 3. Wahlknöpfe nebeneinander ab 600 px, untereinander darunter, mindestens 88 px hoch.
- **AK-39.11 Knopf «Otter-Spiel» auf der Startseite:** statt «Flussfahrt», `data-act="otterWahl"`, nur bei offenem Merker **und** Korb > 0, nicht gedruckt, gleiche Lage im Kopf wie heute. Ein Tippen zeigt dieselbe Wahl wie der Kasten (Vorschlag Architekt: Fenster über der Startseite); «Später» und Esc schliessen, der Fokus kehrt auf «Otter-Spiel» zurück. **Bild und Verhalten ergänzt UX noch** (siehe offene Punkte); bis dahin gilt der Vorschlag des Architekten.
- **AK-39.12 Elternseite:** Kasten «Otter-Spiele» mit «Im Futterkorb» und «Gegessen insgesamt» (= `fluss.gegessen + muschel.gegessen`), Absatz zu beiden Spielen, Unterüberschrift «Flussfahrt» (Inhalt wie heute, #38 ändert ihn) und «Muschelsuche» mit «N Suchen (davon k früher beendet)». Zurücksetzen leert auch die Zähler der Muschelsuche.
- **AK-39.13 Raster und Grössen:** Spalten fest je Runde und Geräteklasse (Tabelle Detail-Design 1.); Muschel mindestens 80 px, höchstens 200 px, Abstand 12 px; kein Scrollen, nichts ragt hinaus; Name auf der Karte läuft nicht über; Ufer 64 px, fällt auf niedrigem Handy hoch (bis 600 px hoch) und Handy quer weg; Handy quer Plitsch links neben dem Strand. Alle anderen Knöpfe mindestens 48 px.
- **AK-39.14 Tastatur:** ein Tab-Halt für das Raster (wanderndes `tabindex`); ↑/↓ über `feldSenkrecht` (AK-24.1) mit der Lage der nicht gefundenen Muscheln, ohne Ziel bleibt der Fokus; ←/→ vorige/nächste nicht gefundene in Lesereihenfolge über das Zeilenende hinweg; Pos1/Ende erste/letzte nicht gefundene; Enter und Leertaste decken auf (Leertaste ist **keine** Pause); Esc schaltet Pause an und aus. Nach einem Paar Fokus auf die nächste offene Muschel; nach jedem Fenster zurück ins Raster; im Fenster Fokus auf dem Hauptknopf. Der Tastenhorcher wird in `stoppen()` entfernt.
- **AK-39.15 Bedienhilfen:** Namen «Muschel i von n, zu» / «…, Ente» / «…, Ente, gefunden» (mit `aria-disabled`); Gruppe «Muscheln»; Gruppe «Bei Plitsch am Ufer» mit Tiernamen; Punkte «Runde 1 von 2»; Korb «Im Futterkorb: N»; Blase oben `aria-live="polite"`; Fenster werden beim Öffnen vorgelesen; Fokusring 4 px türkis; Zustände nicht nur über Farbe (Haken, Bild, Name).
- **AK-39.16 Weniger Bewegung** (Gerät, `prefers-reduced-motion`): Karte wechselt ohne Drehen, kein Hüpfen von Korb und Ufertier, Fenster ohne Aufspringen, Rundenfenster nach 0,3 s; zusätzlich im CSS `@media (prefers-reduced-motion: reduce)`.
- **AK-39.17 Testmodus `#muscheln`:** nur über die Adresse, auf jedem Host, auch bei `hashchange`, ohne Knopf; Hinweis «Testspiel: nichts wird gespeichert»; Korb zur Ansicht 5, immer 2 Runden; bucht nichts (kein Futter, keine Zähler, kein Merker, kein Speichern); am Ende zusätzlich «Nochmal suchen» (neuer Seed); beim Verlassen verschwindet `#muscheln` aus der Adresse; «Noch 5 Aufgaben» startet das zuletzt geübte Spiel; die echte Wahl schaltet den Testmodus aus. Der feste Seed für Tests geht nur über eine Option, nicht über die Adresse.
- **AK-39.18 Flussfahrt und Bestehendes unverändert:** `src/fluss.ts` und `src/fluss-ui.ts` ohne Änderung gegenüber `main` 3e65f3e; die Fahrt spielt sich wie vorher (Fahrplan, Buchung je Abschnitt, Zählfrage, Tempo); alle Fingerabdrücke und alle bisherigen Tests grün; abgelöste Tests werden ersetzt und markiert, nicht gelöscht (Liste unten); Blatt-Codes und QR unverändert.
- **AK-39.19 Design-System und Umfang:** Tokens aus Detail-Design (Abschnitt «Muschelsuche (Ticket 39)» in `src/style.css`), keine Einzelwerte in den Bausteinen, iPhone-Regeln nur im einen Block `@media (max-width:600px)`; keine neue Abhängigkeit, kein Netzwerk, keine Bilddateien von aussen; neue Module getypt.
- **AK-39.20 Kind-Sicht, keine Dark Patterns:** kein Zeitdruck, keine Uhr, keine Zug- oder Zeitzählung, kein Rekord, kein Rot als Rückmeldung (Rot nur als Farbe des Marienkäfers), kein Orange für ein ungleiches Paar, kurze Sätze, kein «Nochmal» für das Kind (nur im Testmodus), keine Zufallsbelohnung.

## (a) Automatische Testfälle (Vitest)

Dateien: `tests/muschel.test.ts` (Logik), `tests/muschel-ui.test.ts` (Sätze, Bedienung aus dem Quelltext), `tests/otterspiele.test.ts` (Register, Kasten), `tests/storage.test.ts`, `tests/start.test.ts`, `tests/design.test.ts`, dazu die abgelösten Stellen in `tests/fluss-ui.test.ts`. Logik-Tests über mindestens **2000 Seeds**; Erwartungen rechnet der Test selbst nach (Zählen der Tiere, Paare), nicht mit Funktionen aus `muschel.ts`.

**AK-39.1 Tiervorrat**
- T-39.1.1 `TIERE` hat genau die 9 Kennungen `ente, biber, libelle, schwan, schnecke, maus, marienkaefer, fledermaus, regenwurm`, ohne Doppel; keine Kennung `frosch`, `krebs`, `forelle`, `fisch`. Erwartet: ja.
- T-39.1.2 `TIER_TEXT` je Tier wörtlich: Ein/Eine + Name, Mehrzahl, Paarname: Eine Ente / Enten / Das Entenpaar; Ein Biber / Biber / Das Biberpaar; Eine Libelle / Libellen / Das Libellenpaar; Ein Schwan / Schwäne / Das Schwanenpaar; Eine Schnecke / Schnecken / Das Schneckenpaar; Eine Maus / Mäuse / Das Mäusepaar; Ein Marienkäfer / Marienkäfer / Das Marienkäferpaar; Eine Fledermaus / Fledermäuse / Das Fledermauspaar; Ein Regenwurm / Regenwürmer / Das Regenwurmpaar. Erwartet: gleich.
- T-39.1.3 Trennstelle nur an der Wortfuge: Fleder|maus, Marien|käfer, Regen|wurm; die anderen 6 ohne Trennstelle. Erwartet: ja.
- T-39.1.4 Jedes Tierbild ist SVG im Code, ohne feste Farbe (nur `var(--tier-…)`, `var(--tier-umriss)`), ohne `<script>`, ohne externe Adresse. Erwartet: ja.
- T-39.1.5 Kein Token `--tier-…` ist gleich `--green`, `--green-l`, `--orange` oder deren Werte (Hauptfarbe nicht grün oder orange). Erwartet: ja.

**AK-39.2 Bretter aus dem Seed**
- T-39.2.1 `tierFolge(s)` zweimal und `brett(s, r)` zweimal für R1 und R2: tief gleich. Erwartet: über 2000 Seeds ja.
- T-39.2.2 `tierFolge(s)` ist eine Anordnung aller 9 Tiere (jedes genau einmal). Erwartet: ja.
- T-39.2.3 `brett(s, 1)` hat 6 Karten, jedes Tier genau zweimal, die Tiere = die ersten 3 von `tierFolge(s)`. `brett(s, 2)` hat 12 Karten, jedes Tier genau zweimal, die Tiere = die übrigen 6. Erwartet: über 2000 Seeds ja.
- T-39.2.4 R1 ∩ R2 = leer, R1 ∪ R2 = alle 9. Erwartet: ja.
- T-39.2.5 Lösbar und eindeutig: Jede Karte hat genau einen Partner mit demselben Tier; wer alle Paare der Reihe nach aufdeckt (Test-Löser über die Lage), beendet jede Runde. Erwartet: ja.
- T-39.2.6 Vielfalt: Über 2000 Seeds kommt jedes Tier in R1 vor und jedes in R2; jedes Tier liegt in R2 schon einmal auf jedem der 12 Plätze; mindestens 1900 verschiedene Lagen in R2. Erwartet: ja.
- T-39.2.7 Namensraum: Quelltext von `muschel.ts` benutzt `rngFrom("MS:" + …)` und `"MS:" + seed + ":" + runde`; kein anderer Typ, keine Station und weder `F:` noch `FZ:` beginnen mit `MS:` (kein Code `MS…` wird von `parseCode` angenommen). Erwartet: ja.
- T-39.2.8 Während `tierFolge`, `brett`, `neueSuche`, `aufdecken`, `weiter`, `beenden` und beim Zeichnen ist `Math.random` gesperrt (Spy wirft), `Date.now` und `performance.now` werden in `muschel.ts` nicht benutzt; Quelltext ohne `Math.random`, `Date`, `fetch`, `XMLHttpRequest`, `import(` von aussen. Erwartet: kein Aufruf.
- T-39.2.9 Fester Seed `"K7P2Q"`: Tierfolge und beide Bretter als Schnappschuss festgehalten (Muschel-Fingerabdruck, schützt künftige Änderungen). Erwartet: gleich.

**AK-39.3 Aufdecken und Paare** (Brett aus festem Seed; der Test sucht Partner und Nicht-Partner selbst)
- T-39.3.1 Tipp auf Karte a: Ereignis `erste`, a offen. Erwartet: ja.
- T-39.3.2 Tipp auf Partner von a: Ereignis `paar`, beide gefunden, keine Karte offen. Erwartet: ja.
- T-39.3.3 a, dann Nicht-Partner b: Ereignis `ungleich`, a und b offen. Ohne weiteren Tipp bleibt das so (kein Ereignis nach Zeit, `aufdecken` hat keine Uhr). Erwartet: ja.
- T-39.3.4 Nach T-39.3.3 Tipp auf eine dritte Karte c: a und b zu, c offen, Ereignis `erste`. Erwartet: ja.
- T-39.3.5 Nach T-39.3.3 Tipp auf b: a zu, b bleibt offen als erste, Ereignis `erste` (Satz wie bei der ersten Muschel). Danach Partner von b: `paar`. Erwartet: ja.
- T-39.3.6 Nach T-39.3.3 Tipp auf a: b zu, a erste. Erwartet: ja (symmetrisch).
- T-39.3.7 Tipp auf eine gefundene Karte, auf die gerade einzeln offene Karte, auf Index −1, 6 in R1, 12 in R2, `NaN`: keine Wirkung, kein Ereignis, Zustand tief gleich. Erwartet: ja.
- T-39.3.8 Doppeltippen: `aufdecken(a)` zweimal hintereinander ergibt einmal `erste` und dann nichts; das letzte Paar zweimal getippt ergibt genau ein `runde`. Erwartet: ja.
- T-39.3.9 Nach `runde`, in der Pause und nach `ende`/`beenden`: `aufdecken` ohne Wirkung. Erwartet: ja.

**AK-39.4 Runden und Ende**
- T-39.4.1 `neueSuche(seed, f)` für f = 0, 1, 2, 3, 5, 99, −1, 1,5, "3", `NaN`: 0 und Ungültiges (negativ, Text, `NaN`) ergeben `null`, kein Absturz; 1,5 wird wie die Bereinigung des Korbs behandelt (abgerundet: 1 Runde); 1 ergibt 1 Runde; ab 2 genau 2. Erwartet: ja.
- T-39.4.2 Löser spielt R1: nach dem 3. Paar genau ein Ereignis `runde`; bei 2 Runden danach erst `weiter(suche)` öffnet R2 mit 12 Karten; ohne `weiter` ist R2 nicht spielbar. Erwartet: ja.
- T-39.4.3 Löser spielt beide Runden: nach dem 6. Paar von R2 `runde` und `ende`; alle 9 Tiere als gefunden gemeldet. Korb 1: nach R1 `runde` und `ende`, gefunden die 3 Tiere aus R1. Erwartet: ja.
- T-39.4.4 «Gleich beim ersten Mal»: Seed mit bekanntem Brett, a und Partner sofort: `paar` mit `ersterGriff` = true. a, Nicht-Partner, dann a (wieder offen nach Zudecken), dann Partner: false. Erwartet: ja.
- T-39.4.5 Grenzfall aus AK-39.4: a (neu), b (neu, ungleich), Tipp auf b (bleibt offen, a zu), dann Partner von b (neu): `ersterGriff` = true, weil b seit dem ersten Aufdecken offen blieb. Erwartet: ja (wie Prototyp).
- T-39.4.6 Mehrere Paare «beim ersten Mal» über R1 und R2: Das Ende nennt das zuletzt gefundene. Keines: kein Satz dazu. Erwartet: ja.
- T-39.4.7 Die Suche führt keine Felder für Züge, Fehlversuche, Zeit oder Rekord (Schlüssel des Objekts geprüft, wie T-13.9.3). Erwartet: ja.
- T-39.4.8 Wartezeit vor dem Rundenfenster: `RUNDE_WARTE_S` = 0,9, `RUNDE_WARTE_STILL_S` = 0,3. Erwartet: ja.

**AK-39.5 Futter je Runde** (Speicher-Attrappe wie in `storage.test.ts`)
- T-39.5.1 Korb 7, beide Runden: Korb 5, `muschel.gegessen` +2, `fish` unverändert, Merker zu. Erwartet: ja.
- T-39.5.2 Korb 1: Korb 0, gegessen +1, Satz am Ende «Aus dem Korb habe ich 1 Fisch gegessen. Danke!». Korb nie negativ. Erwartet: ja.
- T-39.5.3 Korb 0: keine Suche, keine Buchung, kein Wahlknopf Muschelsuche. Erwartet: ja.
- T-39.5.4 «Fertig für heute» mitten in R1 (1 Paar gefunden): gebucht 0, `frueh` +1, `spiele` +1 (schon bei «Los»). Erwartet: ja.
- T-39.5.5 «Fertig für heute» im Rundenfenster nach R1 (Korb 5): gebucht 1, Korb 4, `frueh` +1. Mitten in R2: gebucht 1. Erwartet: ja.
- T-39.5.6 Die Buchung steht **direkt nach** dem letzten Paar im gespeicherten JSON (vor Ablauf der 0,9 s, vor dem Fenster); Neuladen in dieser Zeit verliert sie nicht und bucht sie nicht doppelt. Erwartet: ja.
- T-39.5.7 `rundeGegessen` gibt `{ korb, gegessen }` zurück; bei Korb 0 (z. B. Korb in einem zweiten Tab geleert) gegessen 0, Korb 0, kein Fehler. Satz am Ende nach der wirklichen Summe. Erwartet: ja.
- T-39.5.8 `rundeGegessen` und `sucheBeginnt` verändern die Eingabe nicht (neues Objekt). `fischeVerdienen` wird von der Muschelsuche nie aufgerufen (Quelltext). Erwartet: ja.

**AK-39.6 Sätze von Plitsch** (`muschel-ui.ts`, reine Funktionen, exakter Text)
- T-39.6.1 Start, 2 Runden: «Unter jeder Muschel wohnt ein Tier.» / «Tippe zwei Muscheln an. Findest du zwei gleiche?» / «Nach jeder Runde esse ich 1 Fisch aus dem Korb.» Korb 1: davor «Ich habe nur 1 Fisch im Korb. Das reicht für 1 Runde.» Erwartet: gleich.
- T-39.6.2 Nach «Los»: «Tippe auf eine Muschel.» Beginn R2: «12 Muscheln! Tippe auf eine Muschel.» Erwartet: gleich.
- T-39.6.3 Erste Muschel, für alle 9 Tiere: «Eine Ente! Wo ist die zweite?», «Ein Biber! Wo ist der zweite?», «Ein Schwan! Wo ist der zweite?», «Eine Maus! Wo ist die zweite?», «Ein Marienkäfer! Wo ist der zweite?», «Ein Regenwurm! Wo ist der zweite?» usw. Erwartet: Artikel passt zum Geschlecht.
- T-39.6.4 Paar, alle 9: «Zwei Enten! Sie kommen zu mir.», «Zwei Biber! …», «Zwei Schwäne! …», «Zwei Mäuse! …», «Zwei Marienkäfer! …», «Zwei Fledermäuse! …», «Zwei Regenwürmer! …», «Zwei Libellen! …», «Zwei Schnecken! …». Erwartet: gleich.
- T-39.6.5 Ungleich: «Eine Ente und ein Biber. Merk dir, wo sie wohnen!», «Ein Biber und eine Ente. …» (zweiter Artikel klein). Erwartet: gleich.
- T-39.6.6 Rundenfenster: «Alle 3 Paare gefunden!» / «Mjam, 1 Fisch aus dem Korb. Danke!» / «Jetzt kommen 12 Muscheln.», Knöpfe «Weiter: 12 Muscheln», «Fertig für heute». Erwartet: gleich.
- T-39.6.7 Ende 2 Runden: «Du hast alle 6 Paare gefunden.» (+ « Das Biberpaar hast du gleich beim ersten Mal gefunden.» wenn zutreffend) / «Aus dem Korb habe ich 2 Fische gegessen. Danke!» / «Das sind meine Freunde vom Ufer:» mit 9 Tieren und Namen; Knöpfe «Noch 5 Aufgaben», «Zurück zum Start». Nur 1 Runde: «Du hast alle 3 Paare gefunden.», «… 1 Fisch gegessen. Danke!», 3 Tiere. Erwartet: gleich.
- T-39.6.8 Früh fertig mit 1 Runde gegessen: «Danke fürs Suchen! Ich habe nur 1 Fisch aus dem Korb gegessen. Die anderen bleiben drin.»; ohne: «Danke fürs Suchen! Aus dem Korb habe ich nichts gegessen.»; Freunde vom Ufer nur, wenn schon ein Paar gefunden ist, sonst kein Satz «Das sind meine Freunde …». Erwartet: gleich.
- T-39.6.9 Pause: «Ich warte auf dich.», Knöpfe «Weiter suchen», «Fertig für heute». Erwartet: gleich.
- T-39.6.10 Kein Satz enthält «falsch», «leider», «schade», «schnell», «Zeit», «Sekunden», «Rekord», «Züge»; jede Blase höchstens 2 kurze Sätze. Erwartet: ja.

**AK-39.7 Pause, Fertig für heute, Neuladen** (Quelltext `muschel-ui.ts` und Steuerung mit Attrappe des DOM, wenn vorhanden)
- T-39.7.1 `pause(suche, true)`: `aufdecken` ohne Wirkung; `pause(suche, false)`: offene und gefundene Karten unverändert. Erwartet: ja.
- T-39.7.2 Esc schaltet Pause an und aus; `visibilitychange` (verborgen) schaltet an, nie aus. Erwartet: im Quelltext und in B-39.12.
- T-39.7.3 Drehen: Vergleich der Spaltenzahl aus `getComputedStyle(raster).gridTemplateColumns` vor und nach `resize`/`orientationchange`; keine Liste der Spalten im Skript (kein `QUER_ZWEISPALTIG`-Muster, keine Zahlen 3, 4, 6 als Spalten in `muschel-ui.ts`). Erwartet: ja.
- T-39.7.4 `beenden` zweimal: bucht nichts doppelt, zählt `frueh` einmal, danach kein Ereignis. Erwartet: ja.
- T-39.7.5 `stoppen()` entfernt alle Horcher (`keydown`, `visibilitychange`, `resize`, `orientationchange`) und Zeitgeber. Erwartet: gleiche Anzahl `add…`/`remove…` im Quelltext, B-39.12.

**AK-39.8 Merker** (`storage.test.ts`)
- T-39.8.1 `spielOeffnen(emptyFluss(), "M").offen` = "M"; dreimal hintereinander bleibt es ein Merker (Wert des letzten Spiels, kein Vorrat); `fahrtOeffnen` als Alias gleich. Erwartet: ja.
- T-39.8.2 `sucheBeginnt(stand)`: `fluss.offen` = "", `muschel.spiele` +1, sonst nichts geändert (Korb, Fahrt-Zähler gleich). Erwartet: ja.
- T-39.8.3 `fahrtBeginnt` wie heute: schliesst den Merker, zählt `fluss.fahrten`, nicht `muschel.spiele`. Erwartet: ja.
- T-39.8.4 In `ui.ts`: «Zurück» vor «Los» in der Muschelsuche ruft weder `sucheBeginnt` noch `save` mit geändertem Merker (Quelltext-Probe wie bei der Fahrt). Erwartet: ja.

**AK-39.9 Speicher**
- T-39.9.1 **Probe P3:** feste JSON-Zeichenkette, auf `main` 3e65f3e mit `save()` erzeugt (nicht mit dem neuen Code), mit allen Feldern belegt (M, R, H, K, U, Z mit Ergebnissen, `futter: 7`, `fluss: { fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "M", tempo: "flott" }`, `hinweise` mit `korb`, `ersteFahrt`, `spiele`), **ohne** `muschel`. `load` ergibt: jedes alte Feld gleich (tief), `fluss.offen` = "M", `muschel` = `{ spiele: 0, frueh: 0, gegessen: 0 }`. Erwartet: ja.
- T-39.9.2 Aus P3: Startdaten `fahrtOffen` true, Knopf «Otter-Spiel» erscheint (Korb 7). Danach Muschelsuche «Los»: Merker "", `muschel.spiele` 1. Gleich aus P3 Flussfahrt «Los»: Merker "", `fluss.fahrten` 4, `muschel.spiele` 0. Erwartet: ja.
- T-39.9.3 P3 mit `futter: 0`: kein Knopf, Merker bleibt "M" (nichts umgeschrieben). Erwartet: ja.
- T-39.9.4 v2-Stand und v1-Stand (bestehende Proben): laden wie bisher, `muschel` leer, Merker "". Leerer Speicher: `muschel` leer. Erwartet: ja.
- T-39.9.5 Kaputtes `muschel`: `undefined`, `null`, "Text", 5, `[]`, `{ spiele: -1, frueh: 9, gegessen: "3" }`, `{ spiele: 2.5, frueh: 3, gegessen: -4 }`: alle Werte ganze Zahlen ≥ 0, `frueh` ≤ `spiele`, der Rest des Stands (Fluss, Korb, Spiele) unverändert. Erwartet: ja.
- T-39.9.6 Rundlauf: speichern, laden, speichern ergibt dieselbe Zeichenkette; `zustandAus(S)` enthält `muschel` mit genau `spiele`, `frueh`, `gegessen`. Erwartet: ja.
- T-39.9.7 Nichts vom Brett gespeichert: Nach einer Suche mit festem Seed enthält das gespeicherte JSON weder den Seed noch Tiernamen noch `karten`, `brett`, `lage`, `offen` ausser `fluss.offen`. Nur Zahlen, Ja/Nein, kurze Kennungen (wie T-13.17.1). Erwartet: ja.
- T-39.9.8 Schlüssel `zahlenotter.v2` und `zahlenotter.proto.v1` bleiben nach Laden, Suche und Speichern Byte für Byte gleich; es entsteht kein neuer Schlüssel. Erwartet: ja.
- T-39.9.9 Speicher fehlt (`null`) oder wirft beim Lesen und Schreiben: keine Ausnahme, `muschel` leer, eine Suche mit Korb im Arbeitsspeicher läuft bis `ende`, Buchung im Arbeitsspeicher. Erwartet: ja.
- T-39.9.10 `zuruecksetzen` setzt `muschel` auf leer (wie `fluss`). Erwartet: ja.
- T-39.9.11 Rückschritt (bekannte Grenze): Der v3-Stand mit `muschel` wird von `validateV3` der alten Form gelesen, ohne Fehler; nur `muschel` fällt weg (Probe: P3 + `muschel` durch die Bereinigung von `main` gelesen, sofern im Test nachstellbar; sonst Nachweis im Prüfbericht als «nicht prüfbar»). Erwartet: Korb, Fische, Fortschritt gleich.

**AK-39.10 Kasten nach der Einheit** (`otterspiele.test.ts`, `wahlKastenHtml(d)` rein)
- T-39.10.1 `OTTER_SPIELE`: genau `fluss` (Flussfahrt, höchstens 5, Abschnitt/Abschnitte) und `muschel` (Muschelsuche, höchstens 2, Runde/Runden) in dieser Reihenfolge. Erwartet: ja.
- T-39.10.2 `preis`: Korb 0 → 0/0; 1 → 1/1; 2 → 2/2; 3 → 3/2; 4 → 4/2; 5 → 5/2; 12 → 5/2 (Flussfahrt/Muschelsuche). Gleich wie die Rundenzahl von `neueSuche` und die Abschnitte von `neueFahrt` für dieselben Korbwerte. Erwartet: ja.
- T-39.10.3 Blase: Korb 5 und 12: «Ich habe Lust auf ein Otter-Spiel. Was spielen wir?»; Korb 3: «Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte. Was spielen wir?»; Korb 2: «… 2 Fische … für 2 Abschnitte …»; Korb 1: «Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt oder 1 Runde. Was spielen wir?»; nach «Später»: «Das Otter-Spiel wartet auf der Startseite.»; Korb 0: «Mein Korb ist leer. Nach den nächsten Aufgaben habe ich wieder Futter.» Erwartet: gleich.
- T-39.10.4 Knöpfe bei Korb > 0, Zustand «fragt»: zwei `.btn.orange.wahl` mit `data-act="otterSpiel"` und `data-v="fluss"` bzw. `"muschel"`, Flussfahrt zuerst, Preiszeile «5 Fische»/«2 Fische» (Korb 1: «1 Fisch»/«1 Fisch»), `aria-label` «Flussfahrt, Plitsch isst bis 5 Fische» bzw. «Muschelsuche, Plitsch isst bis 2 Fische» (Korb 1 «… bis 1 Fisch»), dazu «Später» `data-act="flussSpaeter"`, Chip «Im Futterkorb: N». Zustand «später» und «leer»: kein Wahlknopf. Erwartet: ja.
- T-39.10.5 Der alte Text kommt nirgends mehr vor: «Ja, fahren», `data-act="flussJa"`, «Die Flussfahrt wartet auf der Startseite.», «Ich habe Lust auf eine Flussfahrt.» nicht in `ui.ts` und `otterspiele.ts`. Erwartet: ja.
- T-39.10.6 Kein Vorwählen: `wahlKastenHtml` ohne `autofocus` und ohne `.focus(`; `summaryHtml` blendet «Noch 5 Aufgaben» und «Zur Startseite» aus, solange Plitsch fragt (Ersatz für den dritten Test von AK-13.5). Erwartet: ja.
- T-39.10.7 Texte maskiert, Kasten mit `noprint`. Erwartet: ja.
- T-39.10.8 In `ui.ts`: `otterSpiel` mit `data-v="fluss"` startet die Fahrt wie bisher `flussJa` (Merker offen, Korb > 0, `S.flussTest = false`, `S.flussSpiel = S.fluss.offen`), mit `"muschel"` den Bildschirm `muschel`; ohne Merker oder Korb 0: nichts. Erwartet: ja.

**AK-39.11 Startseite** (`start.test.ts`)
- T-39.11.1 `fahrtOffen` true, Korb 3: `<button class="btn orange small fahrt noprint" data-act="otterWahl">` mit Korb-Bild und `<span>Otter-Spiel</span>`. Erwartet: ja (genaue Zeichenkette nach dem Bau festhalten).
- T-39.11.2 Korb 0 oder kein Merker: kein `otterWahl`, kein «Otter-Spiel», auch kein `data-act="fluss"` und kein «>Flussfahrt<» auf der Startseite. Erwartet: ja.
- T-39.11.3 Reihenfolge im Kopf (AK-20.5) mit Anker `data-act="otterWahl"` statt `data-act="fluss"`: Plitsch, Blase, Fische, Geschenk, Korb, Knopf. Erwartet: ja.
- T-39.11.4 `otterWahl` öffnet die Wahl mit demselben `wahlKastenHtml` (eine Quelle für Text und Preise); «Später» und Esc schliessen, Fokus auf `[data-act="otterWahl"]`. Erwartet: im Quelltext, Bedienung in B-39.7.

**AK-39.12 Elternseite** (`muschel-ui.test.ts` oder `start.test.ts`, Quelltext `ui.ts` und reine Funktion `otterElternHtml`)
- T-39.12.1 Überschrift «Otter-Spiele»; «Im Futterkorb» = Korb; «Gegessen insgesamt» = `fluss.gegessen + muschel.gegessen` (Probe 12 + 5 = 17). Erwartet: ja.
- T-39.12.2 Absatz wörtlich (Vorschlag Architekt, Wortlaut prüft UX): «Nach jeder fertigen Einheit von 5 Aufgaben wählt dein Kind ein Otter-Spiel: die Flussfahrt (höchstens 2 Minuten) oder die Muschelsuche (2 Runden, ohne Zeitgrenze). Plitsch isst dabei Fische aus dem Futterkorb, 1 je Abschnitt oder Runde. Die gesammelten Fische und Geschenke bleiben.» Erwartet: gleich.
- T-39.12.3 «Muschelsuche»: `spiele` 3, `frueh` 1 → «3 Suchen (davon 1 früher beendet)»; 1, 0 → «1 Suche»; 0 → «0 Suchen», ohne Klammer bei `frueh` 0. Erwartet: ja.
- T-39.12.4 Teil «Flussfahrt» (Fahrten, Fische gezählt, Tempo) unverändert gegenüber `main` 3e65f3e (gleiche Zeichenkette ausser Überschrift-Ebene); keine neuen festen Stile durch #39. Erwartet: ja.

**AK-39.13 Raster und Grössen** (`design.test.ts`; die Messung im Browser ist B-39.1 bis B-39.4)
- T-39.13.1 Raster im CSS: R1 3 Spalten; R2 4 Spalten ab 600 px, 3 Spalten unter 600 px breit, 6 Spalten bei Handy quer (unter 500 px hoch). Erwartet: ja.
- T-39.13.2 Seitenlänge mit `clamp(var(--muschel-min), …, var(--muschel-max))` oder gleichwertig; `--muschel-min` = 80px, `--muschel-max` = 200px, `--muschel-luecke` = 12px, `--ufer-h` = 64px. Erwartet: ja.
- T-39.13.3 Knöpfe des Spiels und des Kastens mindestens 48 px (`min-height` über Token), Wahlknöpfe mindestens 88 px. Erwartet: ja.

**AK-39.14 Tastatur** (`muschel-ui.test.ts`, Lagen als Zahlen wie in `navigation.test.ts`)
- T-39.14.1 ↑/↓ benutzen `feldSenkrecht` aus `navigation.ts` (Import im Quelltext, kein eigenes Nachbarmodul). Mit Lagen 4×3 (Plätze 1-basiert in Lesereihenfolge, gefundene entfernt): ↓ von Platz 1 → 5; ↓ von 9 → bleibt (kein Ziel); ↑ von 6, wenn 2 gefunden ist → 1 oder 3 nach `feldSenkrecht` (gleicher Abstand: das linke). Lagen 6×2 und 3×4 je ein Fall. Erwartet: wie `feldSenkrecht`.
- T-39.14.2 `naechsteMuschel(suche, i, "vor" | "zurueck" | "anfang" | "ende")` in R2 (Indizes 0-basiert) mit gefundenen 3, 4, 5: vor von 2 → 6 (über das Zeilenende hinweg); zurück von 6 → 2; anfang → 0 bzw. erste nicht gefundene; ende → 11 bzw. letzte nicht gefundene; vor von der letzten → `null`; alle gefunden → `null`. Erwartet: ja.
- T-39.14.3 Leertaste ruft nie `pause`; Esc ruft `pause`; Enter und Leertaste wirken über den echten Knopf (kein eigener Horcher, der doppelt aufdeckt). Erwartet: im Quelltext.
- T-39.14.4 Wanderndes `tabindex`: genau eine Muschel mit `tabindex="0"`, alle anderen `-1`. Erwartet: ja.
- T-39.14.5 Der allgemeine Tastenhorcher in `ui.ts` greift nur in `play` und `check` (unverändert). Erwartet: ja.

**AK-39.15 Bedienhilfen**
- T-39.15.1 `muschelName(i, n, karte)`: «Muschel 3 von 12, zu», «Muschel 3 von 12, Ente», «Muschel 3 von 12, Ente, gefunden»; gefunden mit `aria-disabled="true"`. Erwartet: gleich.
- T-39.15.2 Raster `role="group"` mit `aria-label="Muscheln"`; Ufer `aria-label="Bei Plitsch am Ufer"`, Tiere mit Namen; Punkte «Runde 1 von 2»; Korb «Im Futterkorb: 11»; Blase `aria-live="polite"`. Erwartet: ja.

**AK-39.16 Weniger Bewegung**
- T-39.16.1 Option `wenigerBewegung` steuert: keine Dreh-Klasse, kein Hüpfen von Korb und Ufertier, Wartezeit 0,3 s. CSS hat `@media (prefers-reduced-motion: reduce)` für Karte, Korb, Ufertier, Fenster. Erwartet: ja.

**AK-39.17 Testmodus `#muscheln`** (Quelltext `ui.ts`)
- T-39.17.1 `fromHash` erkennt `muscheln` vor `parseCode`, auch bei `hashchange`, ohne Bedingung an den Hostnamen; kein Knopf «muscheln» auf der Startseite. Erwartet: ja.
- T-39.17.2 `muschelTestStarten` ruft weder `save`, `rundeGegessen`, `sucheBeginnt`, `spielOeffnen` noch ändert es `S.futter` oder `S.fluss`/`S.muschel`; Korb 5, 2 Runden. Erwartet: ja.
- T-39.17.3 Beim Verlassen `history.replaceState` ohne `#muscheln`; «Noch 5 Aufgaben» startet `S.flussSpiel` (wie `#fluss`); «Nochmal suchen» (`data-ms="wieder"`) nur im Testmodus. Erwartet: ja.
- T-39.17.4 Fester Seed nur als Option von `starteMuschel`, nicht aus der Adresse gelesen. Erwartet: ja.

**AK-39.18 Flussfahrt und Bestehendes unverändert**
- T-39.18.1 **Fluss-Fingerabdruck:** Dev berechnet vor der ersten Änderung auf `main` 3e65f3e einen Hash über `fahrplan(s, a, t)` für 300 Seeds × Abschnitte 1 bis 5 × alle 3 Tempi und über `neueFahrt` + Ablauf mit festen Tipps (Ereignisse, Buchung), und hält ihn als `FLUSS_FINGERABDRUCK` fest. Erwartet: nach dem Bau gleich.
- T-39.18.2 Fingerabdrücke von Aufgaben und Blättern bleiben (`VORHER` und `U_FINGERABDRUCK` in `uhr.test.ts`, `K_FINGERABDRUCK`, `Z_FINGERABDRUCK`, `blatt.test.ts`, `prototype-gleich.test.ts`). Erwartet: grün, ohne Änderung der Werte.
- T-39.18.3 `tests/fluss.test.ts` ohne jede Änderung grün. `tests/fluss-ui.test.ts` grün; geändert nur die Stellen der Liste «Abgelöste Tests». Erwartet: ja.
- T-39.18.4 Alle übrigen bestehenden Tests grün; angepasst nur, was die Liste nennt. Erwartet: ja.

**AK-39.19 Design-System und Umfang** (`design.test.ts`, `muschel.test.ts`)
- T-39.19.1 Alle Tokens aus Detail-Design «Tokens» in `:root` im Abschnitt «Muschelsuche (Ticket 39)»; im Abschnitt keine Farbwerte (`#…`, `rgb(`, `hsl(`) ausser in den Token-Zeilen. Erwartet: ja.
- T-39.19.2 Weiterhin genau ein `@media (max-width:600px)`. Erwartet: 1.
- T-39.19.3 Keine neue Abhängigkeit in `package.json`; `muschel.ts`, `muschel-ui.ts`, `otterspiele.ts` ohne `fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, externe URL; `muschel.ts` ohne DOM. Erwartet: ja.
- T-39.19.4 Typcheck grün; die drei neuen Module ohne `any` und ohne `// @ts-nocheck`. Erwartet: ja.

**AK-39.20 Kind-Sicht**
- T-39.20.1 Ungleiches Paar setzt keine Klasse oder Farbe für Fehler (`orange`, `falsch`, `fehler`, `rot`), Zustände nur `zu`, `offen`, `gefunden`. Erwartet: ja.
- T-39.20.2 Kein Zeitgeber, der die Suche beendet oder Karten zudeckt (einziger Zeitgeber: Wartezeit vor dem Rundenfenster). Erwartet: ja.

## (b) Browserprüfungen (Playwright, in der Sitzung)

Gegen `npm run build` + `vite preview` des Zweigs. Fenster: iPad quer 1180×680, 1180×740, 1180×820; iPad hoch 820×1080, 820×1180; iPad mini 1133×640 und 744×1060; iPhone 390×844, 390×664, 375×553, quer 844×340; Desktop 1024×700, 1280×800, 1440×900; jeweils `hasTouch` für iPad und iPhone. Gestartet mit `#muscheln` (fester Seed über die Option, wo nötig) oder über eine echte Einheit mit vorbereitetem Speicher. Je Prüfung Bilder für den Bericht.

- **B-39.1 Raster ohne Scrollen, iPad quer** (AK-39.13): 1180×680, 1180×740, 1180×820, 1133×640, je R1 und R2. Erwartet: R1 3×2, R2 4×3; `document.scrollingElement.scrollHeight` ≤ Fensterhöhe; kein Element ragt hinaus; Seitenlänge ≥ 80 px und ≤ 200 px; Messwerte wie Detail-Design ±3 px (127/147/174/114 px bei R2), Abweichung wird gemeldet.
- **B-39.2 Raster ohne Scrollen, iPad hoch** (AK-39.13): 820×1080, 820×1180, 744×1060. Erwartet: R2 4×3, 182/182/163 px ±3, kein Scrollen, Ufer sichtbar.
- **B-39.3 iPhone** (AK-39.13): 390×844 (R2 3×4, 103 px, Ufer da), 390×664 (97 px), 375×553 (R2 3×4, ≥ 80 px, **kein** Ufer), 844×340 (R2 6×2, ≥ 80 px, Plitsch links, kein Ufer). Erwartet: kein Scrollen, Namen ohne Überlauf, alle Knöpfe ≥ 48 px.
- **B-39.4 Desktop** (AK-39.13): 1024×700, 1280×800, 1440×900. Erwartet: 134/167/200 px ±3, kein Scrollen, Rand beim Darüberfahren türkis.
- **B-39.5 Ganzer Ablauf mit Buchung** (AK-39.3 bis AK-39.6, AK-39.8): Speicher mit Korb 7 und Merker, Einheit beenden, Kasten, «Muschelsuche», «Los», R1 mit einem ungleichen Paar und einem Paar «beim ersten Mal», Rundenfenster, «Weiter: 12 Muscheln», R2 fertig. Erwartet: Sätze wie T-39.6, Ufer füllt sich, Korb-Chip 7 → 6 → 5, Ende mit 9 Tieren; `localStorage`: Korb 5, `muschel` `{ spiele: 1, frueh: 0, gegessen: 2 }`, Merker "", `fish` gleich.
- **B-39.6 Kasten-Zustände** (AK-39.10): Korb 12, 3, 1, 0 und nach «Später». Erwartet: Texte und Preise wie T-39.10.3/4; iPad und Desktop nebeneinander, iPhone untereinander; Wahlknöpfe ≥ 88 px; kein Fokus auf einem Wahlknopf nach dem Öffnen; «Noch 5 Aufgaben» erst nach «Später» oder bei leerem Korb.
- **B-39.7 Startseite «Otter-Spiel»** (AK-39.11): nach «Später» Startseite. Erwartet: Knopf «Otter-Spiel» an der Stelle des früheren «Flussfahrt»; Tippen zeigt die Wahl; «Später» und Esc schliessen, Fokus auf «Otter-Spiel»; «Flussfahrt» startet die Fahrt, «Muschelsuche» die Suche; Korb 0: kein Knopf.
- **B-39.8 Zurück vor Los** (AK-39.8): Wahl «Muschelsuche», im Startfenster «Zurück». Erwartet: Startseite mit «Otter-Spiel», Merker in `localStorage` weiter gesetzt, `muschel.spiele` 0.
- **B-39.8a Esc vor Los** (AK-39.8, AK-39.14; ergänzt nach dem UX-Nachtrag 7820559661, Punkt 4): Wahl «Muschelsuche» (aus dem Fenster «Otter-Spiel» und aus dem Kasten nach der Einheit), im Startfenster Esc. Erwartet: wirkt wie «Zurück»: Startseite, Fokus auf «Otter-Spiel», Korb und `muschel.spiele` unverändert, Merker in `localStorage` weiter gesetzt, nichts gebucht. Esc gehalten (Tastenwiederholung, `repeat`) löst nur einmal aus. Im Testmodus `#muscheln` verschwindet `#muscheln` aus der Adresse. Danach tut Esc auf der Startseite nichts. Abgrenzung: im Spiel schaltet Esc die Pause an und aus, im Runden- und im Endfenster tut Esc nichts. Die Flussfahrt bleibt in #39 ohne Esc vor «Los» (`fluss-ui.ts` unverändert).
- **B-39.9 Probe P3 im Browser** (AK-39.9): P3 in `localStorage` legen, App laden. Erwartet: kein Fehler in der Konsole, Startseite mit «Otter-Spiel», Elternseite mit allen alten Zahlen, «Gegessen insgesamt» 12, «0 Suchen»; Flussfahrt aus der Wahl spielbar.
- **B-39.10 Defekter Speicher** (AK-39.9): `localStorage` gesperrt (Getter wirft) und kaputtes JSON unter `zahlenotter.v3`; `muschel: "kaputt"`. Erwartet: App startet, `#muscheln` spielbar, keine Ausnahme in der Konsole.
- **B-39.11 Früh fertig und angefangene Runde** (AK-39.5, AK-39.7): (a) Pause in R1 nach 1 Paar → «Fertig für heute»; (b) Rundenfenster → «Fertig für heute»; (c) mitten in R2 → Pause → «Fertig für heute»; (d) Neuladen mitten in R1; (e) Neuladen in den 0,9 s nach dem letzten Paar von R1. Erwartet: gebucht (a) 0, (b) 1, (c) 1, (d) 0, (e) 1 genau einmal; `frueh` +1 in (a) bis (c); Sätze wie T-39.6.8; nach (d) und (e) kein offenes Spiel.
- **B-39.12 Pause** (AK-39.7): Knopf, Esc (zweimal: an, aus), `visibilitychange` (Seite verbergen), Leertaste (keine Pause). Drehen: 1180×820 → 820×1180 → keine Pause, Raster bleibt 4×3, Lage jeder Muschel gleich; 390×844 → 844×390 in R2 → Pause (3×4 ↔ 6×2); in R1 (3×2 bleibt) keine Pause. Nach «Weiter suchen»: offene und gefundene Karten wie vorher. Nach dem Verlassen keine Horcher mehr (Esc auf der Startseite tut nichts).
- **B-39.13 Schnelles Tippen** (AK-39.3): 10 Tipps in 200 ms auf dieselbe Muschel; drei verschiedene Muscheln in 100 ms; zwei Finger gleichzeitig (`touchscreen.tap` parallel); letztes Paar doppelt. Erwartet: nie mehr als 2 offene Karten, keine doppelte Buchung, kein doppeltes Rundenfenster, kein Fehler in der Konsole.
- **B-39.14 Tastatur** (AK-39.14): iPad quer und Desktop. Tab: genau ein Halt im Raster, dann nächster Knopf; ↑/↓/←/→/Pos1/Ende wie T-39.14.1/2 (mit echten Lagen); gefundene übersprungen; Enter und Leertaste decken auf; nach Paar Fokus auf die nächste offene; nach Rundenfenster und Pause Fokus im Raster; im Fenster Fokus auf dem Hauptknopf; Fokusring 4 px sichtbar.
- **B-39.15 Bedienhilfen** (AK-39.15): Barrierebaum (`page.accessibility.snapshot`): Namen der Muscheln in drei Zuständen, Gruppen «Muscheln» und «Bei Plitsch am Ufer», «Runde 1 von 2», «Im Futterkorb: N», Live-Region. Erwartet: wie AK-39.15.
- **B-39.16 Weniger Bewegung** (AK-39.16): `reducedMotion: "reduce"`. Erwartet: keine laufende Animation (`getAnimations()` leer bzw. Dauer 0) bei Aufdecken, Paar, Korb; Rundenfenster nach etwa 0,3 s (Messung ±0,15 s), ohne etwa 0,9 s.
- **B-39.17 Testmodus** (AK-39.17): `…/#muscheln` auf leerem und auf belegtem Speicher. Erwartet: Hinweis «Testspiel: nichts wird gespeichert», Korb 5, 2 Runden; `localStorage` nach beiden Runden und «Nochmal suchen» Byte für Byte gleich; «Nochmal suchen» zeigt eine andere Lage; «Zurück zum Start» entfernt `#muscheln`; Wechsel per `hashchange` von der Startseite aus öffnet den Testmodus.
- **B-39.18 Elternseite** (AK-39.12): nach B-39.5 und einer Fahrt. Erwartet: «Otter-Spiele», Summe richtig, «1 Suche», Absatz; Zurücksetzen leert die Zähler.
- **B-39.19 Flussfahrt unverändert** (AK-39.18): über die Wahl eine ganze Fahrt mit festem Seed (`#fluss` und echte Fahrt). Erwartet: Ablauf, Sätze, Zählfrage, Buchung je Abschnitt wie auf `main` 3e65f3e (Vergleich derselben Schritte auf beiden Ständen; Bilder nebeneinander).
- **B-39.20 Druck, Blatt und QR** (AK-39.18): Druckvorschau (`emulateMedia print`) der Startseite mit offenem Merker und eines Papierblatts (Mauer Stufe 2). Erwartet: kein «Otter-Spiel», kein Kasten, kein Muschelbildschirm im Druck; Blatt gleich wie auf `main` (Bildvergleich); Blatt-Code und QR führen zur selben Aufgabe (Code eintippen und QR-Adresse öffnen, gleiche Aufgabe); Eingabe eines Codes bei offenem Merker lässt den Merker offen.
- **B-39.21 Bilder** (AK-39.1, AK-39.20): Tiervorrat in hell; Bild jeder Lage wie Detail-Design (01 bis 16) zum Vergleich mit dem Prototyp `muschel-detail.html`. Erwartet: Abweichungen werden benannt (UX schaut drauf); kein Rot oder Orange bei ungleichem Paar.

## (c) Handprüfungen (offen, bis Michael sie gemacht hat)

- **H-39.1** Echtes iPad (Safari), quer und hoch: Raster ganz im Bild mit Safari-Leisten, kein Scrollen, kein Wackeln beim Tippen. Grösse der Muscheln unter dem Finger (127 bis 182 px bei 12 Muscheln) angenehm.
- **H-39.2** Echtes iPad: Drehen der Karte (3D) sauber, keine Rückseite durchscheinend, kein Flackern; Drehen des iPads mitten in R2 ohne Pause, Lage bleibt.
- **H-39.3** Echtes iPhone: Drehen in R2 macht Pause; iPhone SE oder kleines Fenster: Namen bei 13 px lesbar.
- **H-39.4** Hintergrund am iPad (Home, App-Wechsel, Bildschirm aus): Pause, Brett beim Zurückkehren gleich.
- **H-39.5** Update am echten iPad mit altem Stand und offenem Merker (vor dem Merge den alten Stand von Pages benutzen, nach dem Merge laden): «Otter-Spiel» erscheint, nichts verloren, Fische und Korb gleich.
- **H-39.6** Mit dem Kind: Versteht sie die Wahl ohne Erklärung? Welches Spiel wählt sie, wechselt sie ab? Unterscheidet und benennt sie die 9 Tiere sicher (besonders Maus/Fledermaus, Schnecke/Regenwurm, Biber/Marienkäfer)?
- **H-39.7** Mit dem Kind: Dauer der zwei Runden (Annahme der Pädagogin 1,5 bis 2 Minuten), Frust bei R2? Will sie «Nochmal»?
- **H-39.8** Mit dem Kind: schnelles Tippen mit mehreren Fingern, Tippen während der Karte dreht; nichts geht kaputt.
- **H-39.9** iPad mit «Bewegung reduzieren» (Einstellungen → Bedienungshilfen): kein Drehen, kein Hüpfen.
- **H-39.10** VoiceOver am iPad kurz: Muschel ansagen, aufdecken, Plitschs Satz wird vorgelesen.
- **H-39.11** Desktop (Michael): Tastatur von Anfang bis Ende ohne Maus.

## Abgelöste Tests (ersetzen und markieren, nicht löschen)

Der Testname behält die alte Nummer und bekommt den Hinweis «abgelöst durch AK-39.n (Ticket #39)»; der Inhalt prüft das neue Verhalten und schliesst das alte aus.

| Datei, Test | Was sich ändert | Ersatz |
|---|---|---|
| `fluss-ui.test.ts` «AK-13.5: Einladung, Knöpfe «Ja, fahren» und «Später», Satz nach «Später»» | Einladung, «Ja, fahren», `flussJa`, «Die Flussfahrt wartet …» gibt es nicht mehr | T-39.10.3, T-39.10.4, T-39.10.5 |
| `fluss-ui.test.ts` «AK-13.5: Texte für wenig und kein Futter» | `wenigFutterSatz` bleibt (Startfenster der Fahrt); nur die Zeile «Mein Korb ist leer …» liest aus der neuen Quelle (`otterspiele.ts`), Text gleich | angepasst, T-39.10.3 |
| `fluss-ui.test.ts` «AK-13.5: der Fokus springt nicht auf «Ja, fahren» …» | `flussKastenHtml` entfällt | T-39.10.6 |
| `fluss-ui.test.ts` «AK-13.6: … Knopf «Flussfahrt» nur mit offener Fahrt und Futter» | Teil Knopf «Flussfahrt»/`data-act="fluss"` auf der Startseite; Fische und Korb-Chip bleiben | T-39.11.1, T-39.11.2 |
| `start.test.ts` «AK-20.5: Reihenfolge im Kopf …» | Anker `data-act="fluss"` → `data-act="otterWahl"` | T-39.11.3 |
| `start.test.ts` «AK-20.6» (alle drei) | Knopf heisst «Otter-Spiel», Aktion `otterWahl` | T-39.11.1, T-39.11.2, T-39.11.4, T-39.10.8 (Aktion `fluss` aus der Wahl unverändert) |
| `storage.test.ts` «AK-13.1 … zustandAus(S) … (T-13.1.8)» | Liste der Schlüssel bekommt `muschel` (additiv) | T-39.9.6 |
| `storage.test.ts` «AK-13.4 Offene Fahrt» | bleibt; `fahrtOeffnen` als Alias von `spielOeffnen` | T-39.8.1 |

**Nachgetragen nach dem Bau (Stand d62a329):** Dev hat diese Tests ausserhalb der Tabelle oben angepasst. Alle sind mit «Ticket 39» im Quelltext vermerkt, keiner ist gelöscht; der Testname trägt den Hinweis «abgelöst» aber nicht (offen für Dev, siehe Prüfbericht).

| Datei, Test | Was sich ändert | Grund, Ersatz |
|---|---|---|
| `start.test.ts`, Konstante `KORB_SATZ` (benutzt von «AK-20.5: Blase mit Korb-Satz oder Gruss, nie beide (T-20.5c)») | «… esse ich auf der Flussfahrt.» → «… esse ich bei den Otter-Spielen.» | UX-Nachtrag 7820559661, Punkt 2; Regel (einmal, gemerkt nach dem Zeichnen) gleich |
| `fluss-ui.test.ts` «AK-13.6: der Satz zum neuen Korb erscheint einmal und wird erst gemerkt, wenn er auf der Startseite steht» | gleicher neuer Wortlaut, dazu: der alte Satz kommt in `ui.ts` nicht mehr vor | UX-Nachtrag, Punkt 2 |
| `start.test.ts` «AK-20.11: Tab-Reihenfolge folgt dem Quelltext …» | erster Halt `fluss` → `otterWahl` | AK-39.11, T-39.11.3 (gleiche Lage wie früher «Flussfahrt») |
| `start.test.ts` «AK-20.12: Speicher bleibt Version 3, einziges neues Spielfeld H …» | Liste der Schlüssel von `emptyState()` bekommt `muschel` | AK-39.9, T-39.9.6 (additiv) |
| `storage.test.ts` «AK-13.1: ein echter v2-Stand wird zu v3, jedes v2-Feld bleibt gleich (T-13.1.1)» | beim Vergleich mit dem v2-Stand wird `muschel` wie Korb und Fahrt ausgenommen | AK-39.9 (`migrateV2` ergänzt `muschel` leer), T-39.9.4 |

Weitere Anpassungen nur mit Eintrag in dieser Tabelle; `tests/fluss.test.ts` bleibt ganz unverändert.

## Offene Punkte vor dem Bau (für UX und Architekt, kein Entscheid von Michael nötig)

1. **Wahl auf der Startseite ohne Bild:** Das Detail-Design zeichnet das Fenster nach «Otter-Spiel» nicht; der Architekt schreibt, UX ergänzt Bild und Verhalten vor der Freigabe. Bis dahin prüfe ich nach seinem Vorschlag (Fenster, «Später» und Esc schliessen, Fokus zurück).
2. **Satz zum neuen Korb:** «Neu: mein Futterkorb! Die Fische darin esse ich auf der Flussfahrt. …» (Startseite, `start.test.ts`, AK-13.6) stimmt mit zwei Spielen nicht mehr ganz. Bleibt er, bleibt der Test; ändert UX ihn, kommt er in die Tabelle oben.
3. **Endsatz:** «Du hast alle 6 Paare gefunden.» zählt nur R2, darunter stehen 9 Tiere. Ich prüfe den Wortlaut des Detail-Designs; UX und Pädagogin sehen sich das an.
4. **Esc im Startfenster vor «Los»:** nicht festgelegt. Ich erwarte: keine Buchung, kein Absturz; ob Esc wie «Zurück» wirkt, legt UX fest.

---
_Generated by [Claude Code](https://claude.ai/code)_
