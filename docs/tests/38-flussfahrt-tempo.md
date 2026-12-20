## Tester: Testfälle

Flussfahrt: Tempo wählbar und automatisch schneller (Ticket #38), geschrieben **vor dem Bau**. Nachgeführt am 20. Dezember 2026 nach dem Bau (PR #41, Stand c98c9c0): siehe Abschnitt «Nach dem Bau» am Ende. Die Ergebnisse stehen im Ticketkommentar «Tester: Prüfbericht».

Grundlage: Ticket #38 mit allen Kommentaren (Vorschlag der Pädagogin, Entscheide von Michael vom 16., 17. und 20. Dezember 2026, Detail-Design der UX, «Architekt: Technischer Entwurf»), der Abschnitt «Flussfahrt: Tempo wählbar und automatisch schneller (Ticket 38, Entwurf …)» in `docs/architektur.md` (Zweig `feature/38-flussfahrt-tempo`, Stand 1521dfa) und die Abnahmekriterien AK-38.1 bis AK-38.19 aus dem Koordinator-Kommentar vom 20. Dezember 2026. Gelesen habe ich dazu den Stand der Muschelsuche (`origin/feature/39-muschelsuche`, 233667c), auf dem gebaut wird: `src/fluss.ts`, `src/fluss-ui.ts`, `src/storage.ts`, `src/otterspiele.ts`, `src/ui.ts`, `tests/`.

Abkürzungen: **T** = automatisch (Vitest, Testname mit AK- und T-Nummer; läuft in der Pipeline), **B** = Browserprüfung (Playwright, nur in der Sitzung, nicht in der Pipeline), **H** = Handprüfung (offen, bis Michael sie gemacht hat: echtes iPad, iPhone, mit dem Kind, VoiceOver). **Basis** = der Stand, von dem der Bau-Zweig abgeht (Muschelsuche gemergt; heute 233667c). **h** = Versatz der Stufe (0, ½, 1). **Tiere:** Schildkröte = `gemuetlich`, Otter = `normal`, Fisch = `flott`.

Wo der Entwurf Namen nennt (`naechsteStufe`, `sichtFuer`, `tierVorwahl` …), gelten diese; benennt Dev um, passt Dev die Testnamen an, die Erwartung bleibt. Unit-Tests der Logik schreibt Dev nach dieser Liste; die Browserprüfungen mache ich.

**Drei Rückfragen des Architekten sind entschieden (20. Dezember 2026)** und in den Fällen so eingebaut: (1) nach Zusammenstössen fliesst der Fluss nur langsamer, der Fahrplan bleibt fest; (2) Fisch-Mindestabstand 1,1 s, in der Fahrt bis 1,0 s; (3) «Fortschritt zurücksetzen» leert die Wahl des Kindes, das Höchsttempo der Eltern bleibt.

## Abnahmekriterien (Kurzfassung des Koordinators, 20. Dezember 2026)

Der Koordinator hat den Vorschlag des Architekten «übernommen», aber gekürzt. Wo die Langfassung im Entwurf mehr sagt, prüfe ich die Langfassung (siehe Befund 9).

- **AK-38.1** Tierwahl: drei Knöpfe (Schildkröte, Otter, Fisch) mit Bild und Wort; Antippen wählt nur, gestartet wird nur mit «Los».
- **AK-38.2** Grenze der Eltern: Tiere darüber fehlen ganz; Grenze Otter zeigt zwei Knöpfe; Grenze Schildkröte zeigt keine Wahl und keine Frage.
- **AK-38.3** Vorwahl: die letzte Wahl; sonst der Otter, bei «Bewegung reduzieren» die Schildkröte; liegt die letzte Wahl über der Grenze, das schnellste erlaubte Tier.
- **AK-38.4** Gespeichert wird die Wahl erst mit «Los»; war keine Wahl zu sehen, bleibt der Wert.
- **AK-38.5** Tempowerte laut Tabelle im technischen Entwurf; kein Vorlauf unter 2,5 s; Abschnitt 18 s, Fahrt 90 s und Futterpreis sind bei jedem Tier gleich.
- **AK-38.6** Sanft schneller: ab Abschnitt 2 je Abschnitt eine halbe Stufe, höchstens eine Stufe über der Wahl, auch beim Grenz-Tier.
- **AK-38.7** Nach Zusammenstössen: bei 1 im Abschnitt bleibt das Tempo, bei 2 oder mehr geht es eine halbe Stufe zurück, nie unter das Grundtempo; die bisherige Reaktion auf einen Zusammenstoss bleibt.
- **AK-38.8** Keine sichtbare Reihe wechselt ihr Tempo; keine Reihe überholt eine andere vor Plitsch.
- **AK-38.9** Deterministisch und fair: gleicher Seed, gleiches Tier und gleiche Tipps ergeben dieselbe Fahrt; immer ist eine Spur frei, ein Spurwechsel je Reihe reicht, bei jedem Tier und jedem Verlauf.
- **AK-38.10** «Bewegung reduzieren»: kein Anstieg, der Satz «Unterwegs wird der Fluss etwas schneller.» fehlt, das Wasser steht, keine Bugwelle.
- **AK-38.11** Sichtbar am Wasser: Ufer und Wellen ziehen im Tempo des Flusses, Übergang über etwa 2 s ohne Sprung, längere Wellen und Bugwelle; keine Zahl, kein Tacho, kein Ton, keine neue Ansage.
- **AK-38.12** Kein Druck (ersetzt AK-13.9 in diesem Punkt): keine Belohnung und kein Lob fürs Tempo, keine Anzeige von Zusammenstössen, kein Verlieren.
- **AK-38.13** Elternseite: «Höchstes Tempo» mit drei Pillen mit Bild und dem Hinweistext aus dem Detail-Design; alte Werte werden abgebildet (gemütlich = Schildkröte, normal = Otter, flott oder leer = Fisch); keine festen Stile mehr im HTML.
- **AK-38.14** Speicher und Migration: Version 3 bleibt; ein alter Stand ohne das neue Feld lädt unverändert; Stände der Versionen 1 und 2 laden; kaputte Werte ergeben «leer»; die App läuft ohne Speicher; «Fortschritt zurücksetzen» lässt das Höchsttempo der Eltern und leert die Wahl des Kindes.
- **AK-38.15** Datenschutz: neu gespeichert wird nur `fluss.kindTempo`; keine Zusammenstösse, Stufen, Zeiten oder Seeds; kein Netzwerk, keine neue Abhängigkeit.
- **AK-38.16** Tastatur und Vorlesen: Tasten 1 bis 3, Pfeil links und rechts, Fokus beim Öffnen auf «Los», Tab-Reihenfolge, `aria-pressed`, Name «Otter, Taste 2», Ansage mit der Frage.
- **AK-38.17** Testmodus `#fluss`: alle drei Tiere wählbar, nichts wird gebucht oder gespeichert, «Nochmals fahren (Test)» behält die Wahl.
- **AK-38.18** Bestehendes bleibt: Korb, Preis, Wahlkasten und Muschelsuche unverändert; Schildkröte und Otter ohne Anstieg ergeben denselben Fahrplan wie heute; der neue Fingerabdruck ist festgehalten.
- **AK-38.19** Kind-Sicht: Tierknöpfe mindestens 104 px (iPhone 88 px), «gewählt» ist nie orange, nur Tokens, das Startfenster passt auf iPad quer, iPad hoch und iPhone.

## (a) Automatische Testfälle (Vitest)

Dateien: `tests/fluss.test.ts` (Tempomodell, Fahrplan, Fahrt), `tests/fluss-ui.test.ts` (Tierwahl, Sätze, Tasten, Zeichnen), `tests/storage.test.ts` (Feld, Migration, Vorwahl), `tests/otterspiele.test.ts` (Elternseite), `tests/design.test.ts` (Tokens, Grössen), `tests/muschel.test.ts` (Fingerabdruck). Logik-Tests über mindestens **2000 Seeds** (dieselbe Seed-Liste wie heute in `fluss.test.ts`). Erwartungen rechnet der Test selbst nach (eigene kleine Tabelle der Werte, eigene Stufenrechnung), nicht mit den Funktionen aus `fluss.ts`, die er prüft.

**Hilfen für die Fahrt-Tests** (im Test, nicht in `src/`): der **Löser** (weicht vor jeder aktiven Reihe mit einem Wechsel aus, wie heute), der **Rempler** (fährt in die nächste aktive Reihe) und neu der **Fahrer nach Muster**: Er bekommt je Abschnitt eine Zahl 0, 1 oder 2, rempelt in diesem Abschnitt genau so oft und löst sonst. Für 5 Abschnitte gibt es 4 Entscheide (nach Abschnitt 1 bis 4), also **3⁴ = 81 Muster**. Lässt sich ein Muster bei einem Seed nicht fahren (zu wenig aktive Reihen im Abschnitt), wird der Seed für dieses Muster übersprungen und gezählt; erwartet: mindestens 95 % fahrbar, sonst ist der Test rot.

### AK-38.1 Tierwahl

- T-38.1.1 `erlaubteTiere("flott")`. Erwartet: `["gemuetlich", "normal", "flott"]`, in dieser Reihenfolge (langsam nach schnell).
- T-38.1.2 `tierWahlHtml(["gemuetlich","normal","flott"], "normal")`. Erwartet: genau drei `<button>` mit Klasse `tier`, `data-fl="tier"`, `data-v` in der Reihenfolge oben; jeder mit einem Bild (`<svg … aria-hidden="true">`) **und** dem sichtbaren Wort «Schildkröte», «Otter», «Fisch».
- T-38.1.3 Tierbilder: SVG im Code, ohne `<script>`, ohne `href`, ohne externe Adresse, ohne feste Farbwerte (nur `var(--…)`). Der Fisch benutzt das Token des blauen Sammelfischs (Wert `#4FB0C6`), nicht `--gold`; `fishIcon()` in `ui.ts` benutzt dasselbe Token. Erwartet: ja.
- T-38.1.4 Antippen wählt nur: Der Zweig für `data-fl="tier"` im Klick-Horcher ruft weder `onStart` noch die Start-Funktion noch `save`; er setzt Klasse und `aria-pressed` und zeichnet das Fenster nicht neu (kein `fenster(`/`zeigeBereit(` in diesem Zweig). Erwartet: ja (Quelltext), Bedienung in B-38.1.
- T-38.1.5 `onStart` wird genau an einer Stelle gerufen: im Zweig für `data-fl="los"`. Erwartet: ja.
- T-38.1.6 Neue Blase: `tempoSatz(3, true)` und `tempoSatz(2, true)`. Erwartet wörtlich: «Wie schnell schwimmen wir? Unterwegs wird der Fluss etwas schneller.»
- T-38.1.7 Reihenfolge im Startfenster: Plitsch, die bisherigen Blasen aus `startSaetze` (Text unverändert), die neue Blase, die Tierknöpfe, zuletzt «Los». Erwartet: ja (Reihenfolge im erzeugten HTML). Offen bei nur 1 Abschnitt: siehe Frage 1.
- T-38.1.8 `startSaetze(futter, ersteFahrt)` liefert für alle bisherigen Fälle (Korb 1, 3, 5; erste Fahrt ja/nein) dieselben Sätze wie auf der Basis. Erwartet: gleich.

### AK-38.2 Grenze der Eltern

- T-38.2.1 `hoechstTier("")`, `("flott")`, `("normal")`, `("gemuetlich")`. Erwartet: `flott`, `flott`, `normal`, `gemuetlich`.
- T-38.2.2 `erlaubteTiere("normal")` und `erlaubteTiere("gemuetlich")`. Erwartet: `["gemuetlich","normal"]` und `["gemuetlich"]`.
- T-38.2.3 `tierWahlHtml(["gemuetlich","normal"], "normal")`. Erwartet: genau zwei Knöpfe; die Zeichenkette enthält weder `data-v="flott"` noch «Fisch» noch `disabled` noch `aria-disabled`.
- T-38.2.4 Grenze Schildkröte: Das Startfenster enthält keinen Knopf `data-fl="tier"`, keine Gruppe und nicht «Wie schnell schwimmen wir?»; `tempoSatz(1, true)` ist wörtlich «Unterwegs wird der Fluss etwas schneller.» Erwartet: ja.
- T-38.2.5 Kein Schloss, kein Freischalten: In `fluss-ui.ts` und im Stilblock der Tierknöpfe kommen «Schloss», `lock`, «gesperrt», «freischalten» nicht vor. Erwartet: ja.
- T-38.2.6 Die Fahrt bei Grenze Schildkröte läuft mit der Schildkröte (Tier der Fahrt = `gemuetlich`), auch wenn `kindTempo` = `flott` gespeichert ist. Erwartet: ja.

### AK-38.3 Vorwahl

- T-38.3.1 `tierVorwahl(kindTempo, hoechst, wenigerBewegung)` für alle 4 × 3 × 2 = 24 Eingaben. Erwartet:

| `kindTempo` | Grenze Fisch | Grenze Otter | Grenze Schildkröte |
|---|---|---|---|
| leer, ohne «Bewegung reduzieren» | Otter | Otter | Schildkröte |
| leer, mit «Bewegung reduzieren» | Schildkröte | Schildkröte | Schildkröte |
| Schildkröte (mit und ohne) | Schildkröte | Schildkröte | Schildkröte |
| Otter (mit und ohne) | Otter | Otter | Schildkröte |
| Fisch (mit und ohne) | Fisch | Otter | Schildkröte |

- T-38.3.2 Das Ergebnis liegt für jede Eingabe in `erlaubteTiere(hoechst)`. Erwartet: ja.
- T-38.3.3 Im Startfenster hat genau ein Tierknopf `aria-pressed="true"` und die Klasse «gewählt», nämlich die Vorwahl; die anderen `aria-pressed="false"`. Erwartet: ja.
- T-38.3.4 Grenze senken und wieder heben: `kindTempo` = Fisch, Grenze Otter: Vorwahl Otter; danach Grenze Fisch: Vorwahl wieder Fisch (der gespeicherte Wert wurde nie umgeschrieben). Erwartet: ja.
- T-38.3.5 Ungültige Eingabe für `kindTempo` (`"schnell"`, `undefined`, `null`, `5`) wirkt wie leer. Erwartet: Otter bzw. Schildkröte, keine Ausnahme.

### AK-38.4 Speichern erst mit «Los»

- T-38.4.1 `fahrtBeginnt(fluss, "flott")` mit `kindTempo` leer. Erwartet: `kindTempo` = `flott`, `fahrten` + 1, `offen` = "", alle anderen Felder gleich; die Eingabe ist nicht verändert (neues Objekt).
- T-38.4.2 `fahrtBeginnt(fluss)` und `fahrtBeginnt(fluss, "")` mit `kindTempo` = `flott`. Erwartet: `kindTempo` bleibt `flott`; `fahrten` + 1.
- T-38.4.3 `fahrtBeginnt(fluss, "turbo" as never)`. Erwartet: `kindTempo` unverändert, keine Ausnahme.
- T-38.4.4 In `ui.ts`: `onStart: (wahl) => …` reicht die Wahl an `fahrtBeginnt(S.fluss, wahl)` und speichert; `onZurueck` enthält weder `save(` noch `kindTempo` noch `fahrtBeginnt`. Erwartet: ja (Quelltext).
- T-38.4.5 In `fluss-ui.ts`: `onStart` bekommt `""`, wenn weniger als zwei Tiere gezeigt wurden, sonst das gewählte Tier. Erwartet: ja.
- T-38.4.6 Der Zweig «Tier antippen» schreibt nichts (kein `localStorage`, kein Aufruf einer `on…`-Funktion der Optionen). Erwartet: ja.

### AK-38.5 Tempowerte

- T-38.5.1 `sichtFuer(tier, h)` für alle 9 Paare. Erwartet genau: Schildkröte 3,8 / 3,55 / 3,3; Otter 3,3 / 3,15 / 3,0; Fisch 2,8 / 2,65 / 2,5 (Sekunden).
- T-38.5.2 `abstandFuer(tier, h)` für alle 9 Paare. Erwartet genau: Schildkröte 1,8 / 1,6 / 1,4; Otter 1,4 / 1,3 / 1,2; Fisch 1,1 / 1,05 / 1,0.
- T-38.5.3 `SICHT` = `{ gemuetlich: 3.8, normal: 3.3, flott: 2.8 }`, `ABSTAND` = `{ gemuetlich: 1.8, normal: 1.4, flott: 1.1 }`, `MIN_SICHT` = 2,5, `MIN_ABSTAND` = 1,0. Erwartet: gleich.
- T-38.5.4 Kein Wert unter der Grenze: alle 9 Sichtwerte ≥ `MIN_SICHT`, alle 9 Abstände ≥ `MIN_ABSTAND`; auch für unerwartete `h` (−1, 0,25, 2, `NaN`) liefert `sichtFuer` nie weniger als 2,5 s und `abstandFuer` nie weniger als 1,0 s. Erwartet: ja.
- T-38.5.5 Unverändert: `ABSCHNITT_S` 18, `MAX_ABSCHNITTE` 5, `ENDE_FREI` 3, `RUHIG_ABSTAND` 2,5, `MAX_FISCHE` 20, `SICHERUNG_S` 120, `LANGSAM_FAKTOR` 0,6, `LANGSAM_ECHT` 2, `SCHONZEIT` 1, `DICHTE_SCHRITT` 0,05, `MIN_DICHTE` 0,7. Erwartet: gleich.
- T-38.5.6 `fahrplan(s, a, tier, steigt).dauer` = a × 18 für a = 1 bis 5, alle Tiere, mit und ohne Anstieg; mit dem Löser endet die Fahrt mit `ziel` bei Spielzeit = Dauer (5 Abschnitte: 90 s). Erwartet: über 300 Seeds ja.
- T-38.5.7 Futterpreis gleich: `neueFahrt(s, korb, tier, steigt).abschnitte` = kleinere Zahl von 5 und Korb für Korb 1, 2, 3, 5, 12 und jedes Tier; je Abschnitt genau ein Ereignis `abschnitt`, je Ereignis bucht `abschnittGegessen` genau 1 Fisch. `preis("fluss", korb)` unverändert. Erwartet: ja.
- T-38.5.8 Vorlauf im Bild (ersetzt den Test «AK-13.7 Vorlauf im Bild»): für alle 9 Sichtwerte und die Feldgrössen 600×800, 370×700, 300×400, 820×1100 ist `sichtbarVorher(sicht, yP, …)` ≥ 2,5 s und ≥ dem Sichtwert selbst; `reiheY` und `zeichenVorlauf` wie bisher. Erwartet: ja.
- T-38.5.9 Abstand im Fahrplan: Der Abstand nach einer Reihe ist mindestens `abstandFuer(tier, planStufe(zone der Reihe))`, mit `planStufe(z)` = 0 ohne Anstieg, sonst 0 / ½ / 1 / 1 / 1. Über 2000 Seeds ist der kleinste Abstand beim Fisch mit Anstieg ≥ 1,0 s und in Zone 0 ≥ 1,1 s. Erwartet: ja. (Hinweis: Der Abstand folgt der **geplanten** Stufe, nicht der gefahrenen, siehe Befund 8.)
- T-38.5.10 Erste Reihe bei jedem Tier nach 4,2 bis 5,0 s; Abschnitt 1 (t < 18 s) bei jedem Tier ruhig: ein Hindernis je Reihe, Abstand ≥ 2,5 s. Erwartet: über 2000 Seeds ja.

### AK-38.6 Sanft schneller

- T-38.6.1 `naechsteStufe(0, 0, true)`, `(0.5, 0, true)`, `(1, 0, true)`. Erwartet: 0,5, 1, 1.
- T-38.6.2 Löser, 5 Abschnitte, jedes Tier, `steigt = true`. Erwartet: `stufen` = `[0, 0.5, 1, 1, 1]`, über 300 Seeds.
- T-38.6.3 Löser mit Korb 1, 2, 3, 4. Erwartet: `stufen` = `[0]`, `[0, 0.5]`, `[0, 0.5, 1]`, `[0, 0.5, 1, 1]`; am Ziel fällt kein Entscheid mehr (Länge = Zahl der Abschnitte).
- T-38.6.4 `zoneVon(t)`: 0 → 0; 4,5 → 0; 22,499 → 0; 22,5 → 1; 40,499 → 1; 40,5 → 2; 76,5 → 4; negative Zeit → 0. `EINPLAN_S` = 4,5. Erwartet: gleich.
- T-38.6.5 `sichtDerReihe(f, reihe)` in der Löser-Fahrt: Reihen mit t < 22,5 haben den Grundwert, 22,5 ≤ t < 40,5 die halbe Stufe, danach die ganze Stufe. Erwartet für den Fisch: 2,8 / 2,65 / 2,5; für Otter und Schildkröte entsprechend.
- T-38.6.6 Grenz-Tier: Die Regel kennt die Grenze der Eltern nicht (`naechsteStufe` hat keinen solchen Parameter, in `fluss.ts` kommt `hoechst` nicht vor). Otter bei Grenze Otter erreicht 3,0 s, Schildkröte bei Grenze Schildkröte 3,3 s. Erwartet: ja.
- T-38.6.7 Nie über eine Stufe: 10 000 beliebige Folgen von Zusammenstoss-Zahlen (aus festem Seed) durch `naechsteStufe`. Erwartet: jeder Wert in {0, 0,5, 1}.
- T-38.6.8 Abschnitt 1 hat immer h = 0 (`stufen[0]` = 0), bei jedem Tier und jedem Muster. Erwartet: ja.

### AK-38.7 Nach Zusammenstössen

- T-38.7.1 `naechsteStufe(h, n, true)` für h ∈ {0, 0,5, 1} und n ∈ {0, 1, 2, 3, 10}. Erwartet: n = 0: 0,5 / 1 / 1; n = 1: 0 / 0,5 / 1; n ≥ 2: 0 / 0 / 0,5.
- T-38.7.2 Alle 81 Muster mit dem Fahrer nach Muster, 3 Tiere, 200 Seeds. Erwartet: `stufen` gleich der eigenen Rechnung des Tests. Feste Beispiele: (0,0,0,0) → 0, ½, 1, 1, 1 · (1,0,0,0) → 0, 0, ½, 1, 1 · (2,0,0,0) → 0, 0, ½, 1, 1 · (0,2,0,0) → 0, ½, 0, ½, 1 · (0,0,2,2) → 0, ½, 1, ½, 0 · (0,0,1,2) → 0, ½, 1, 1, ½ · (0,1,1,1) → 0, ½, ½, ½, ½ · (2,2,2,2) → 0, 0, 0, 0, 0.
- T-38.7.3 Nie unter das Grundtempo: Rempler-Fahrt (bisher «50 Zusammenstösse»). Erwartet: jedes `stufen[z]` ≥ 0; keine Reihe ist langsamer als das Grundtempo des Tiers (Vorlauf der Schildkröte nie über 3,8 s, Otter nie über 3,3 s, Fisch nie über 2,8 s).
- T-38.7.4 Gezählt wird je Abschnitt: 1 Zusammenstoss in Abschnitt 2 und 1 in Abschnitt 3. Erwartet: beide Male «bleibt», kein Rückschritt (die Zahlen werden nicht zusammengezählt).
- T-38.7.5 Fahrplan fest: Für jedes der 81 Muster sind die Reihen der Fahrt (Zeit, gesperrte Spuren, Art, Fisch, `prio`) tief gleich dem Fahrplan vor der Fahrt. Erwartet: ja; der Verlauf ändert nur `stufen` und `dichte`.
- T-38.7.6 Bisherige Reaktion bleibt: nach einem Zusammenstoss 2 s Echtzeit mit Faktor 0,6, 1 s Schonzeit (ein zweiter Treffer in der Schonzeit zählt nicht und steht nicht in `getroffen`), Dichte − 0,05 bis 0,7. T-13.9.1 bleibt wörtlich grün.
- T-38.7.7 Kein neuer Zähler: Die Schlüssel der Fahrt sind die bisherigen plus genau `stufen`; kein Schlüssel passt auf `/stoss|crash|bump|fehler/i` (T-13.9.3 bleibt wörtlich).
- T-38.7.8 Reihe genau auf der Abschnittsgrenze (Spielzeit = 18 · k): Ein Zusammenstoss dort wird genau einem Abschnitt zugerechnet, nie beiden und nie keinem; das Ergebnis ist bei 30, 60 und 120 Bildern je Sekunde gleich. **Welchem** Abschnitt, legt der Architekt fest (Befund 5).

### AK-38.8 Keine Reihe wechselt ihr Tempo

- T-38.8.1 Für jedes der 81 Muster, jedes Tier, 100 Seeds, Bild für Bild (1/60 s): Der von `sichtbar(…)` gelieferte Vorlauf einer Reihe ist vom ersten Bild, in dem sie erscheint, bis sie Plitsch erreicht, derselbe Wert. Erwartet: ja.
- T-38.8.2 Im Moment der Grenze 18 · z gehören alle sichtbaren Reihen zu einer Zone < z. Reihen der Zone z erscheinen frühestens 0,2 s nach der Grenze (gerechnet mit dem breitesten Feld, Breite = ¾ der Höhe). Erwartet: ja.
- T-38.8.3 Die Reserve stimmt: `EINPLAN_S` (4,5 s) > grösster Zeichen-Vorlauf = 3,8 s × (1 + Rand / yP) beim Seitenverhältnis 3 : 4, gerechnet mit `zeichenVorlauf` aus `fluss-ui.ts`. Die Zeile, die das Feld auf höchstens ¾ der Höhe begrenzt (`Math.floor((FH * 3) / 4)`), ist noch da. Erwartet: ja (etwa 4,26 s < 4,5 s).
- T-38.8.4 Kein Überholen: Für alle 81 Muster × 3 Tiere × 100 Seeds, Bild für Bild: Von zwei Reihen, die Plitsch beide noch nicht erreicht haben, ist die frühere immer weiter unten (näher bei Plitsch) als die spätere. Erwartet: ja, auch beim Rückschritt um eine halbe Stufe (spätere Reihe langsamer).
- T-38.8.5 Jede Reihe gleitet gleichmässig: Ihre Lage wächst je Spielsekunde um yP / Vorlauf, ohne Rücksprung und ohne Sprung nach vorn, auch über die Abschnittsgrenze. Erwartet: ja (Abweichung < 0,5 px bei 60 Bildern je Sekunde).
- T-38.8.6 Ankunft unverändert: Jede Reihe erreicht Plitsch genau zu ihrer Zeit aus dem Fahrplan, bei jedem Muster. Erwartet: ja.

### AK-38.9 Deterministisch und fair (Generator-Invarianten)

- T-38.9.1 Determinismus Fahrplan: `fahrplan(s, a, tier, steigt)` zweimal, tief gleich. Erwartet: 300 Seeds × a 1 bis 5 × 3 Tiere × mit/ohne Anstieg ja.
- T-38.9.2 Invarianten 1 bis 6 über **2000 Seeds** × a 1 bis 5 × 3 Tiere × mit/ohne Anstieg × Dichte 1, 0,85, 0,7: (1) höchstens 2 von 3 Spuren gesperrt, also **immer eine Spur frei**; (2) **ein Spurwechsel je Reihe reicht**, auch von der Startspur; (3) Mindestabstand nach T-38.5.9; (4) Abschnitt 1 ruhig; (5) die letzten 3 s frei; (6) Fische nur auf freien Spuren, höchstens 20. Erwartet: kein Verstoss.
- T-38.9.3 Invariante 2 bei jeder Dichte von 0,70 bis 1,00 in Schritten von 0,01, 500 Seeds × 3 Tiere × mit/ohne Anstieg. Erwartet: kein Verstoss (Weglassen macht den Weg nur freier).
- T-38.9.4 Invarianten **im Verlauf**: Für alle 81 Muster × 3 Tiere × 200 Seeds zeichnet der Test auf, welche Reihen Plitsch wirklich aktiv begegnet sind (die Dichte sinkt unterwegs). Erwartet: In dieser Folge reicht von Reihe zu Reihe ein Spurwechsel, nie sind 3 Spuren gesperrt, Fische liegen auf freien Spuren.
- T-38.9.5 Wer richtig ausweicht, kommt ohne Zusammenstoss ans Ziel: Löser über 2000 Seeds × 3 Tiere × mit/ohne Anstieg × a = 1 und 5. Erwartet: 0 Zusammenstösse, letztes Ereignis `ziel` ohne Sicherung.
- T-38.9.6 Nach Zusammenstössen wieder fair: Nach 1, 2 oder 5 erzwungenen Zusammenstössen (an beliebiger Stelle) fährt der Löser den Rest ohne weiteren Zusammenstoss. Erwartet: 300 Seeds × 3 Tiere ja.
- T-38.9.7 Gleiche Tipps, gleiche Fahrt, unabhängig von der Bildrate: Tipps zu festen Spielzeiten, gefahren mit 30, 60, 120 Bildern je Sekunde und mit unregelmässigen Schritten (bis 0,25 s). Erwartet: gleiche Ereignisse, gleiches `stufen`, gleiche `dichte`, `entdeckt`, `ende`.
- T-38.9.8 Dieselbe Fahrt zweimal mit denselben Tipps. Erwartet: beide Fahrt-Objekte tief gleich.
- T-38.9.9 Umentscheiden vor «Los»: Otter → Fisch → Otter aus demselben Seed ergibt denselben Fahrplan wie direkt Otter; die Zahl der Abschnitte ändert sich durch die Wahl nie. Erwartet: ja.
- T-38.9.10 Kein Zufall, keine Uhrzeit: `Math.random` ist während `fahrplan`, `neueFahrt`, `schritt`, `tippen`, `naechsteStufe`, `uferWeg` gesperrt (Spy wirft); `fluss.ts` und `fluss-ui.ts` ohne `Math.random` und ohne `Date` (T-13.7.10 bleibt wörtlich). Erwartet: kein Aufruf.
- T-38.9.11 Namensraum bleibt: Quelltext benutzt `rngFrom("F:" + seed + ":" + tier)`; Mauer und Reihe unverändert (T-13.7.9 bleibt).
- T-38.9.12 Mit und ohne Anstieg aus demselben Seed und Tier: Die Reihen sind gleich bis und mit der ersten Reihe der Zone 1 (t ≥ 22,5 s); erst danach unterscheiden sich die Abstände. Erwartet: ja (der Anstieg ändert nichts am ruhigen Anfang).
- T-38.9.13 `neueFahrt(s, korb, tier, steigt)` für Korb 0, −1, `NaN`, "3". Erwartet: `null` wie bisher, bei jedem Tier, keine Ausnahme.

### AK-38.10 «Bewegung reduzieren»

- T-38.10.1 `naechsteStufe(h, n, false)` für alle h und n. Erwartet: 0.
- T-38.10.2 Fahrt mit `steigt = false`, Löser und Rempler, jedes Tier. Erwartet: `stufen` nur Nullen; jede Reihe hat den Grundwert (Fisch 2,8 s die ganze Fahrt).
- T-38.10.3 `fahrplan(s, a, tier, false)`: Abstand in allen Zonen der Grundwert (Fisch 1,1 s, nie 1,0 s). Erwartet: ja.
- T-38.10.4 Sätze: `tempoSatz(3, false)` und `tempoSatz(2, false)` enthalten «Unterwegs wird der Fluss etwas schneller.» nicht; `tempoSatz(1, false)` ergibt keine Blase. Die Ansage beim Öffnen enthält den Satz ebenfalls nicht. Erwartet: ja. **Der genaue Wortlaut der übrig bleibenden Blase («Wie schnell schwimmen wir?») ist von UX noch nicht festgelegt** (Befund 3).
- T-38.10.5 In `ui.ts` wird `steigt` aus `wenigerBewegung()` abgeleitet (`steigt: !wenigerBewegung()`), in der echten Fahrt und im Testmodus. Erwartet: ja.
- T-38.10.6 Wasser steht: Die Zeile `const scroll = weniger ? 0 :` bleibt (AK-13.15); bei `weniger` wird keine Bugwelle gezeichnet und die Wellen haben die Grundlänge. Erwartet: ja (Quelltext), Bild in B-38.10.
- T-38.10.7 Vorwahl ohne frühere Wahl ist die Schildkröte (T-38.3.1); das Kind kann trotzdem Otter oder Fisch wählen, die Wahl gilt die ganze Fahrt. Erwartet: ja.

### AK-38.11 Sichtbar am Wasser

- T-38.11.1 Tempo des Ufers: Ausserhalb des Übergangs legt das Ufer je Spielsekunde denselben Weg zurück wie eine Reihe mit dem Vorlauf der Stufe des laufenden Abschnitts (yP / Vorlauf; beim Otter im Grundtempo 0,74 / 3,3 = 0,224 Bildhöhen je Sekunde). Erwartet: für alle 9 Werte gleich (Abweichung < 0,1 %).
- T-38.11.2 Übergang: An der Grenze gilt noch das alte Tempo, 2 s später (`UEBERGANG_S` = 2) das neue, dazwischen linear; geprüft für schneller (0 → ½, ½ → 1) und langsamer (1 → ½, ½ → 0). Erwartet: ja.
- T-38.11.3 Ohne Sprung: `uferWeg(f)` in Schritten von 1 ms von 1 s vor bis 3 s nach jeder Grenze. Erwartet: jeder Zuwachs ≤ grösstes Tempo × Schritt, nie negativ.
- T-38.11.4 Geschlossene Form: `uferWeg` ist für dieselbe Spielzeit und dasselbe `stufen` gleich, egal ob mit 30, 60, 120 Bildern oder grossen Sprüngen gefahren; in der Pause bleibt der Wert stehen; nach einem Zusammenstoss wächst er 2 s lang mit Faktor 0,6. Erwartet: ja.
- T-38.11.5 Bleibt die Stufe gleich (1 Zusammenstoss im Abschnitt), gibt es an der Grenze keine Tempoänderung. Erwartet: ja.
- T-38.11.6 Wellen: halbe Länge 14 px bei `bildStufe` 0, 19 px bei ½, 24 px bei 1, nie mehr als 24 px; Deckkraft 0,35 / 0,40 / 0,45; gleich viele Wellen wie bisher. Erwartet: ja. (Dafür müssen Länge und Deckkraft als reine Funktion oder Konstante lesbar sein, siehe «Testanker».)
- T-38.11.7 Bugwelle: Länge bei `bildStufe` 1 das 1,8- bis 2,2-Fache der Länge bei 0, dazwischen stetig wachsend; Farbe über ein Token. Erwartet: ja.
- T-38.11.8 `bildStufe(f)` liegt immer in [0, 1] und wechselt nur im Übergang (2 s nach einer Grenze). Erwartet: ja, für alle 81 Muster.
- T-38.11.9 Keine Zahl, kein Tacho: `fluss-ui.ts` schreibt weder `stufen` noch `sicht` noch das Tier in sichtbaren Text (`fillText`, `innerHTML`, `textContent`, `aria-label`) während der Fahrt; `data-tier` und `data-stufe` stehen nur als Attribut am Wurzelelement. Erwartet: ja.
- T-38.11.10 Kein Ton: kein `Audio`, `AudioContext`, `navigator.vibrate` in `fluss-ui.ts` und `fluss.ts`. Erwartet: ja.
- T-38.11.11 Keine neue Ansage im Fluss: Die Menge der Texte, die `sag(…)` während der Fahrt bekommt, ist dieselbe wie auf der Basis («Abschnitt k von n», `satzNachAbschnitt`, die drei Sätze zum Zusammenstoss); die bestehenden Satz-Tests (AK-13.9, AK-13.13) bleiben wörtlich grün. Erwartet: ja.

### AK-38.12 Kein Druck

- T-38.12.1 Kein Lob fürs Tempo: Ausser `tempoSatz` enthält kein Satz in `fluss-ui.ts` «schnell», «Tempo», «mutig», «Turbo», «Rekord», «flott», «langsam»; `tempoSatz` selbst lobt nicht. Erwartet: ja.
- T-38.12.2 Die Sätze am Ende und unterwegs hängen nicht vom Tier ab: `satzNachAbschnitt`, `korbSatz`, `fruehSatz`, `zaehlAntwort` haben das Tier nicht als Eingabe und liefern dieselben Texte wie auf der Basis. Erwartet: ja.
- T-38.12.3 Fische gleich viel wert: Die Chance je Reihe (45 %) und der Deckel (20) sind bei jedem Tier gleich; alle Fische sind gleich (T-13.9.4 bleibt wörtlich); `zaehlFrage(seed, n)` hängt nicht vom Tier ab. Erwartet: ja. (Die **Zahl** der Fische im Fluss ist nicht bei jedem Tier gleich, siehe Befund 2 und Frage 2.)
- T-38.12.4 Keine Anzeige von Zusammenstössen: T-13.9.3 bleibt wörtlich (kein Feld, `getroffen.length` kommt in `fluss-ui.ts` nicht vor); `onEnde` meldet nur `entdeckt` und `frueh`. Erwartet: ja.
- T-38.12.5 Kein Verlieren: Rempler-Fahrt bei jedem Tier endet mit `ziel` oder `sicherung`, nie vorher (T-13.9.1 bleibt, zusätzlich für Schildkröte und Fisch). Erwartet: ja.
- T-38.12.6 Keine Belohnung, kein Freischalten: `erlaubteTiere` hängt nur von der Grenze der Eltern ab (nicht von Fahrten, Fischen, Geschenken); der Speicher führt keine Zahl je Tier; Startseite und Elternseite zeigen keine Auswertung nach Tier. Erwartet: ja.
- T-38.12.7 Ersatz für T-13.9.2: Ohne Zusammenstoss bleibt die Dichte 1; das einzige Feld der Fahrt, das das Tempo hebt, ist `stufen`, und es ist durch 1 begrenzt. Erwartet: ja.

### AK-38.13 Elternseite

- T-38.13.1 `flussElternTeil(…)`: Überschrift wörtlich «Höchstes Tempo»; in `.seg` genau drei `.pill` mit `data-act="tempo"`, `data-v` = `gemuetlich`, `normal`, `flott`, `aria-pressed`, je einem Tierbild und dem Wort «Schildkröte», «Otter», «Fisch». Erwartet: ja.
- T-38.13.2 Hinweis wörtlich: «Dein Kind wählt vor jeder Fahrt ein Tier: Schildkröte (ruhig), Otter (mittel) oder Fisch (flott). Hier legst du fest, wie schnell es höchstens wählen kann. Unterwegs wird der Fluss je Abschnitt etwas schneller, höchstens eine Stufe. Nach Zusammenstössen wird er wieder ruhiger.» Erwartet: gleich. (Ob ein Satz zu «Bewegung reduzieren» dazukommt, ist offen: Befund 3.)
- T-38.13.3 Abbildung alter Werte: `tempo` = `gemuetlich` → Pille Schildkröte gewählt; `normal` → Otter; `flott` → Fisch; leer → Fisch. Immer genau eine Pille mit `aria-pressed="true"` und Klasse `on`. Erwartet: ja.
- T-38.13.4 Vorlesen: Die Gruppe hat `aria-labelledby` auf die Überschrift und `aria-describedby` auf den Hinweis; beide Kennungen gibt es genau einmal. Erwartet: ja.
- T-38.13.5 Keine festen Stile: Die Ausgabe von `flussElternTeil` und `otterspiele.ts` enthalten kein `style=`; in `ui.ts` gibt es `flussElternHtml`, den Helfer `tempo()` und `tempoWirksam` nicht mehr; «gemütlich», `<b>Tempo</b>` und `padding:0 18px` kommen dort nicht mehr vor. Erwartet: ja.
- T-38.13.6 Kennzahlen unverändert: «N Fahrten (davon k früher beendet)» und «Fische gezählt» mit «a von b richtig» bzw. «0», gleicher Wortlaut wie auf der Basis. Erwartet: ja.
- T-38.13.7 Klick auf eine Pille ändert nur `fluss.tempo` und speichert; `kindTempo` bleibt, auch wenn es jetzt über der Grenze liegt. Klick auf «Fisch» bei leerem Wert speichert `flott`. Erwartet: ja.
- T-38.13.8 Die Pille mit Bild ist eine Klasse in `style.css` mit Tokens (Bild 30 px über Token); keine neue Regel ausserhalb des einen Blocks `@media (max-width:600px)` fürs iPhone. Erwartet: ja.
- T-38.13.9 `otterElternHtml` bekommt den Teil aus `flussElternTeil`; Kopf, Absatz (`ELTERN_ABSATZ`) und Teil «Muschelsuche» sind wörtlich wie auf der Basis (T-39.12.1 bis T-39.12.3 bleiben grün). Erwartet: ja.

### AK-38.14 Speicher und Migration (alte Stände)

**Probe P4:** feste JSON-Zeichenkette, auf der Basis (vor der ersten Änderung von #38) mit `save()` erzeugt, nicht mit dem neuen Code. Alle Felder belegt: Spiele M, R, H, K, U, Z mit Ergebnissen, `fish`, `futter: 7`, `fluss: { fahrten: 3, frueh: 1, gegessen: 12, entdeckt: 30, gezaehlt: 2, gezaehltRichtig: 1, offen: "M", tempo: "normal" }`, `muschel: { spiele: 2, frueh: 1, gegessen: 3 }`, `hinweise`; **ohne** `kindTempo`. **Probe P3:** der echte v3-Stand von `main` 3e65f3e aus T-39.9.1 (ohne `muschel` und ohne `kindTempo`).

- T-38.14.1 `load` mit P4. Erwartet: jedes alte Feld tief gleich (Fortschritt, Fische, Korb 7, Zähler, Merker "M", `muschel`, `tempo` = `normal`), dazu `fluss.kindTempo` = "". `version` 3, Schlüssel `zahlenotter.v3`.
- T-38.14.2 P4 mit `tempo` = "", `gemuetlich`, `normal`, `flott`: nach Laden **und** nach Laden + Speichern steht derselbe Wert im JSON (leer bleibt leer, nichts wird umgeschrieben). Erwartet: ja.
- T-38.14.3 `load` mit P3. Erwartet: alles gleich wie in T-39.9.1, dazu `kindTempo` = "".
- T-38.14.4 v2-Stand und v1-Stand (die bestehenden Proben, Kette v1 → v2 → v3). Erwartet: laden wie bisher, `fluss.tempo` = "", `kindTempo` = "", `muschel` leer. Leerer Speicher: dasselbe.
- T-38.14.5 Kaputte Werte für `kindTempo`: fehlend, `null`, `5`, `true`, `[]`, `{}`, `"schnell"`, `"Fisch"`, `"FLOTT"`, `" flott"`. Erwartet: jeweils "", der Rest des Stands (Fluss-Zähler, `tempo`, Korb, Spiele, `muschel`) unverändert.
- T-38.14.6 Gültige Werte bleiben: "", `gemuetlich`, `normal`, `flott`. Erwartet: gleich nach dem Laden.
- T-38.14.7 Kaputtes `fluss` als Ganzes (`null`, Text, Zahl, `[]`): `emptyFluss()` mit `kindTempo` = "", der Rest bleibt. Kaputtes `tempo` neben gültigem `kindTempo`: `tempo` = "", `kindTempo` bleibt. Erwartet: ja.
- T-38.14.8 Rundlauf: speichern, laden, speichern ergibt dieselbe Zeichenkette; `zustandAus(S).fluss` hat genau die Schlüssel `fahrten`, `frueh`, `gegessen`, `entdeckt`, `gezaehlt`, `gezaehltRichtig`, `offen`, `tempo`, `kindTempo`. Erwartet: ja.
- T-38.14.9 Alte Schlüssel `zahlenotter.v2` und `zahlenotter.proto.v1` bleiben nach Laden, Fahrt mit Wahl und Speichern Byte für Byte gleich; es entsteht kein neuer Schlüssel. Erwartet: ja.
- T-38.14.10 Speicher fehlt (`null`) oder wirft beim Lesen und beim Schreiben: keine Ausnahme; Vorwahl Otter; eine Fahrt mit gewähltem Fisch läuft bis `ziel`; `fahrtBeginnt` im Arbeitsspeicher setzt die Wahl. Erwartet: ja.
- T-38.14.11 Defektes v3 (kein JSON, `version: 4`, kein Objekt) fällt wie bisher auf den migrierten v2-Stand zurück (T-13.1.4), mit `kindTempo` = "". Erwartet: ja.
- T-38.14.12 `zuruecksetzen` bei `tempo` = "", `gemuetlich`, `normal`, `flott` und `kindTempo` = `flott`. Erwartet: `tempo` bleibt, `kindTempo` = "", sonst wie T-13.4.5 (Korb, Zähler, Merker leer, `muschel` leer, `adaptive` und Adresse bleiben).
- T-38.14.13 Rückschritt (bekannte Grenze): Ein Stand mit `kindTempo` wird von der Bereinigung der Basis gelesen, ohne Fehler; nur `kindTempo` fällt weg. Erwartet: Korb, Fische, Fortschritt, `tempo` gleich. (Lässt sich die alte Bereinigung im Test nicht nachstellen: im Prüfbericht «nicht prüfbar».)
- T-38.14.14 Aus P4: Startdaten wie vor dem Update (Knopf «Otter-Spiel» da, Korb 7); Vorwahl nach T-38.3.1 mit Grenze Otter = Otter; nach «Los» mit Otter: `kindTempo` = `normal`, `fahrten` 4, Merker "". Erwartet: ja.

### AK-38.15 Datenschutz

- T-38.15.1 Nach drei Fahrten (jedes Tier einmal, davon eine mit Zusammenstössen, eine früh beendet): Das gespeicherte JSON unterscheidet sich vom Stand davor nur in den bisherigen Zählern, im Korb und in `fluss.kindTempo`. Erwartet: ja.
- T-38.15.2 Im JSON kommen nicht vor: `stufen`, `stufe`, `stoss`, `getroffen`, `seed`, der Seed der Fahrt, `zeit`, `dauer`, ein Datum. Nur Zahlen, Ja/Nein und kurze Kennungen (T-13.17.1, die Schleife kennt `kindTempo`). Erwartet: ja.
- T-38.15.3 `kindTempo` ist nach jeder Fahrt einer von vier Werten. Erwartet: ja.
- T-38.15.4 `fluss.ts`, `fluss-ui.ts`, `otterspiele.ts`: kein `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, keine externe Adresse, kein `sessionStorage`, kein `document.cookie`, kein `indexedDB`; `fluss.ts` ohne DOM und ohne `localStorage` (T-13.17.2 bleibt). Erwartet: ja.
- T-38.15.5 `package.json`: `dependencies` leer, `devDependencies` unverändert (T-13.17.3 bleibt); `.github/workflows/pages.yml` ohne Änderung. Erwartet: ja.
- T-38.15.6 `onEnde` und die anderen Rückrufe der Optionen geben weder `stufen` noch Zusammenstösse nach aussen. Erwartet: ja (Typ und Quelltext).

### AK-38.16 Tastatur und Vorlesen

- T-38.16.1 Namen: `aria-label` «Schildkröte, Taste 1», «Otter, Taste 2», «Fisch, Taste 3»; bei zwei Tieren «Schildkröte, Taste 1», «Otter, Taste 2». Erwartet: gleich.
- T-38.16.2 Gruppe `role="group"` mit dem Namen «Wie schnell schwimmen wir?»; jeder Knopf mit `aria-pressed` «true» oder «false». Erwartet: ja.
- T-38.16.3 Tasten im Zustand `bereit`: «1», «2», «3» wählen Schildkröte, Otter, Fisch; bei zwei Tieren hat «3» keine Wirkung, bei Grenze Schildkröte hat keine der Tasten eine Wirkung. Gehaltene Taste (`repeat`) löst nichts mehrfach aus. Erwartet: ja.
- T-38.16.4 Pfeil links wählt das langsamere, Pfeil rechts das schnellere Tier; die Seite scrollt nicht (`preventDefault`). Am Ende der Reihe bleibt die Wahl stehen (meine Lesart, kein Umlauf: Befund 7). Erwartet: ja.
- T-38.16.5 Keine Taste startet die Fahrt ausser Enter oder Leertaste auf dem Knopf «Los» (kein eigener Horcher, der im Zustand `bereit` auf Enter startet). In der Fahrt und in der Pause wählen «1» bis «3» nichts; am Ende beantworten sie wie bisher die Zählfrage. Erwartet: ja.
- T-38.16.6 Fokus beim Öffnen auf «Los» (`fenster(…, '[data-fl="los"]')`); eine Wahl per Taste oder Tippen verschiebt den Fokus nicht. Erwartet: ja.
- T-38.16.7 Ansage beim Öffnen: Der Text an `sag(…)` enthält die bisherigen Sätze und die Frage (bei Anstieg mit dem Satz dazu). Erwartet: ja.

### AK-38.17 Testmodus `#fluss`

- T-38.17.1 `flussTestStarten` übergibt `hoechst: "flott"` fest, unabhängig von `S.fluss.tempo`. Erwartet: ja (Quelltext).
- T-38.17.2 Nichts wird gebucht oder gespeichert: Der Abschnitt enthält weder `save(` noch `Store.` noch `S.futter =` noch `S.fluss =` noch `S.hinweise`; `onStart: (t) => { S.testTempo = t; }`; `futter: 5`; `onEnde` und `onGezaehlt` leer. Erwartet: ja.
- T-38.17.3 «Nochmals fahren (Test)» (genau einmal im Quelltext) baut die Fahrt neu mit der Vorwahl aus `S.testTempo`. Erwartet: ja.
- T-38.17.4 Die Zeile «Testfahrt: nichts wird gespeichert» bleibt; die alte Tempo-Reihe ist weg (`Tempo (nur Test)`, `data-fl="tempo"`, `onTempo` kommen nicht mehr vor). Erwartet: ja.
- T-38.17.5 `#fluss` weiter auf jedem Host und bei `hashchange`, kein Testknopf auf der Startseite (die bestehenden Tests bleiben wörtlich). Erwartet: ja.
- T-38.17.6 Vorwahl beim ersten Öffnen des Testmodus: **nicht festgelegt** (Befund 4). Geprüft wird, was der Architekt festlegt; in jedem Fall liest oder schreibt der Testmodus `kindTempo` nicht.

### AK-38.18 Bestehendes bleibt

- T-38.18.1 **Fingerabdruck «alt» (Schildkröte und Otter):** Dev berechnet auf der Basis, vor der ersten Änderung, einen Hash über `fahrplan(s, a, t)` für 300 Seeds × a 1 bis 5 × die Tiere `gemuetlich` und `normal`, und über den Ablauf (30 Seeds × Korb 1, 3, 7 × 2 Tiere, feste Tipps, Ereignisse, Ende, entdeckte Fische, Buchung) wie in T-39.18.1. Erwartet: nach dem Bau mit `steigt = false` derselbe Hash. Im Prüfbericht rechne ich ihn auf der Basis selbst nach.
- T-38.18.2 **Fingerabdruck «neu»:** Hash über alle 3 Tiere × mit/ohne Anstieg (Fahrplan und Ablauf) ist im Test festgehalten. Erwartet: ein fester Wert im Test, im Prüfbericht nachgerechnet.
- T-38.18.3 Der Fisch ändert sich bewusst: `fahrplan(s, 5, "flott")` ist nicht mehr gleich wie auf der Basis (neuer Abstand 1,1 s); der alte Hash über drei Tempi (`FLUSS_FINGERABDRUCK` aus T-39.18.1) ist ersetzt und markiert, nicht still gelöscht. Erwartet: ja.
- T-38.18.4 Standardwerte = bisheriges Verhalten: `fahrplan(s, a)` und `neueFahrt(s, korb)` ohne weitere Angaben ergeben den Otter ohne Anstieg. Erwartet: ja.
- T-38.18.5 Korb, Preis, Wahlkasten: `OTTER_SPIELE`, `preis`, `ELTERN_ABSATZ`, `wahlKastenHtml` liefern dasselbe wie auf der Basis (T-39.10.1 bis T-39.10.8 bleiben wörtlich grün). Erwartet: ja.
- T-38.18.6 Muschelsuche unberührt: `src/muschel.ts` und `src/muschel-ui.ts` ohne Änderung gegenüber der Basis; `tests/muschel-ui.test.ts` ohne Änderung grün; in `tests/muschel.test.ts` ändert sich nur der Block AK-39.18. Der Muschel-Fingerabdruck (Seed K7P2Q) bleibt. Erwartet: ja.
- T-38.18.7 Übrige Fingerabdrücke bleiben (`uhr.test.ts`, `kiosk.test.ts`, `zauber.test.ts`, `blatt.test.ts`, `prototype-gleich.test.ts`); Zählfrage `zaehlFrage` unverändert. Erwartet: grün ohne Änderung der Werte.
- T-38.18.8 Alle übrigen bestehenden Tests grün; geändert ist nur, was die Tabelle «Abgelöste und anzupassende Tests» nennt. Kein Test ist übersprungen oder abgeschaltet (`it.skip`, `describe.skip`, `it.only`, `it.todo` kommen in `tests/` nicht vor). Erwartet: ja.

### AK-38.19 Kind-Sicht (Stil)

- T-38.19.1 Tokens in `:root`: Tierknopf 104px, Bild 56px, Schrift 18px, Rand 3px, Rand gewählt 4px, Haken 30px; im Block `@media (max-width:600px)`: 88px, 44px, 16px. Weiterhin genau ein solcher Block. Erwartet: ja. (Die **Namen** der Tokens sind offen, siehe Befund 1.)
- T-38.19.2 Regel des Tierknopfs: Mindestbreite **und** Mindesthöhe über das Token; im Abschnitt «Ticket 38» von `style.css` keine Farbwerte (`#…`, `rgb(`, `hsl(`) und keine festen px-Werte ausser in den Token-Zeilen. Erwartet: ja.
- T-38.19.3 «Gewählt» ist nie orange: Die Regeln für den gewählten Tierknopf benutzen `--teal-l` (Fläche) und `--teal` (Rand, 4 px über Token); in keiner Regel des Tierknopfs kommt `--orange` vor. Erwartet: ja.
- T-38.19.4 Nicht nur Farbe: Der gewählte Knopf zeigt einen Haken (eigenes Element oder Pseudo-Element), der nicht gewählte keinen. Erwartet: ja.
- T-38.19.5 Kontrast (gerechnet wie in `design.test.ts`): Wort (`--ink`) auf Weiss und auf `--teal-l` ≥ 4,5 : 1; Haken weiss auf `--teal` ≥ 4,5 : 1; Rand `--teal` gegen Weiss ≥ 3 : 1. Erwartet: ja.
- T-38.19.6 Abstand zwischen den Knöpfen 12 px, auf dem iPhone 8 px, aus vorhandenen Tokens. Erwartet: ja.
- T-38.19.7 Die Flussfahrt wird weiter nicht gedruckt (`.fluss` mit `noprint`, bestehender Test). Erwartet: ja.

## (b) Browserprüfungen (Playwright, in der Sitzung)

Gegen `npm run build` + `vite preview` des Bau-Zweigs. Fenster: **iPad quer** 1180×740 (dazu 1180×680, 1180×820, 1133×640), **iPad hoch** 820×1180 (dazu 820×1080, 744×1060), **iPhone** 390×664 mit Safari-Leisten (dazu 390×844, 375×553, quer 844×340), **Desktop** 1024×700, 1280×800, 1440×900; iPad und iPhone mit `hasTouch`. Start über `#fluss` oder über eine echte Einheit mit vorbereitetem Speicher. Das gewählte Tier und die Stufe lese ich aus `data-tier` und `data-stufe` am Element `.fluss`. Je Prüfung Bilder für den Bericht. Die Bilder der UX (`docs/ux/38/`) liegen noch nicht im Repo (Befund 6).

- **B-38.1 Tierwahl** (AK-38.1): Startfenster auf iPad quer, iPad hoch, iPhone. Jedes Tier antippen. Erwartet: drei Knöpfe mit Bild und Wort, Schildkröte links, Fisch rechts; die Wahl wechselt (Haken, Rand, Fläche), das Fenster bleibt offen, keine Fahrt beginnt, auch nach 5 s nicht; «Los» startet mit dem zuletzt gewählten Tier (`data-tier`).
- **B-38.2 Grenze der Eltern** (AK-38.2): Speicher mit `tempo` = "", `flott`, `normal`, `gemuetlich`. Erwartet: 3, 3, 2, 0 Knöpfe; bei 2 Knöpfen beide etwas breiter und mittig, kein grauer Knopf, kein Schloss; bei Grenze Schildkröte keine Frage, nur «Unterwegs wird der Fluss etwas schneller.», die Fahrt läuft mit der Schildkröte. Vergleich mit den Bildern `…-start-zwei.png`, `…-start-eins.png`.
- **B-38.3 Vorwahl** (AK-38.3): Speicher mit den Zeilen der Tabelle in T-38.3.1, je einmal mit `reducedMotion: "reduce"`. Erwartet: der vorgewählte Knopf wie in der Tabelle.
- **B-38.4 Speichern erst mit «Los»** (AK-38.4): (a) Fisch antippen, dann «Zurück»; (b) Fisch antippen, Seite neu laden; (c) Fisch antippen, «Los»; (d) Grenze Schildkröte mit gespeichertem `flott`, «Los». Erwartet: `localStorage` in (a) und (b) Byte für Byte wie vorher (Merker bleibt offen, Knopf «Otter-Spiel» wieder da); in (c) `kindTempo` = `flott` sofort nach «Los», beim nächsten Öffnen ist der Fisch vorgewählt; in (d) bleibt `flott`.
- **B-38.5 Ganze Fahrt je Tier** (AK-38.5, AK-38.12): echte Fahrt mit Korb 7, je Tier einmal, ohne Eingabe bis ans Ziel. Erwartet: 5 Abschnitte, Korb-Chip 7 → 2, je Abschnitt 1 Fisch, Zählfrage und Sätze wie bisher, Dauer 90 s bis höchstens 120 s (Sicherung), bei jedem Tier gleich viele Abschnitte; nirgends ein Wort zum Tempo ausser im Startfenster.
- **B-38.6 Stufen im Lauf** (AK-38.6, AK-38.7): `data-stufe` an jeder Abschnittsgrenze mitschreiben, einmal ohne Eingabe (Zusammenstösse kommen von selbst) und einmal mit Hin-und-her-Tippen. Erwartet: Start 0; jeder Wechsel höchstens eine halbe Stufe; nie über 1, nie unter 0; die Folge passt zu den Sätzen «Hoppla!» usw., die im selben Abschnitt gezählt wurden (0 → schneller, 1 → gleich, ≥ 2 → langsamer). **Eine Fahrt ganz ohne Zusammenstoss kann ich im Browser nicht sicher steuern** (Zeichenfläche, zufälliger Seed); die Folge 0, ½, 1, 1, 1 ist durch T-38.6.2 abgedeckt.
- **B-38.7 Übergang im Bild** (AK-38.8, AK-38.11): Bildfolge (10 Bilder je Sekunde) von 2 s vor bis 5 s nach einer Abschnittsgrenze mit Stufenwechsel, iPad quer und hoch. Erwartet nach Augenschein: keine Reihe ruckt oder springt, keine überholt eine andere, Ufer und Wellen werden sanft schneller, Wellen und Bugwelle länger; keine Zahl, kein Tacho im Bild. Gemessen wird nur, was sich sicher messen lässt (Lage des Ufers in zwei Bildern mit bekanntem Abstand); der Rest ist Sichtprüfung mit Bildern für UX und bleibt Handprüfung H-38.2 und H-38.3.
- **B-38.8 Standbilder der Stufen** (AK-38.11): je ein Bild bei `data-stufe` 0, 0,5 und 1. Erwartet: Vergleich mit `ipad-quer-wellen.png`; Abweichungen werden benannt (UX schaut drauf).
- **B-38.9 Kein Ton, kein Netz** (AK-38.11, AK-38.15): Netzwerk-Mitschnitt und Konsole über Startfenster, Fahrt und Ende. Erwartet: keine Anfrage ausser den Dateien der App vom eigenen Ursprung, kein Audio-Element, keine Fehler in der Konsole.
- **B-38.10 «Bewegung reduzieren»** (AK-38.10): `reducedMotion: "reduce"`, leerer Speicher, alle drei Grenzen. Erwartet: Schildkröte vorgewählt; der Satz «Unterwegs wird der Fluss etwas schneller.» fehlt (bei Grenze Schildkröte gar keine Blase zum Tempo); `data-stufe` bleibt die ganze Fahrt 0, auch mit gewähltem Fisch; zwei Bilder im Abstand von 1 s zeigen Ufer und Wellen an derselben Stelle; keine Bugwelle; keine laufende Animation im Fenster.
- **B-38.11 Elternseite** (AK-38.13): iPad hoch 820×1180, iPhone 390×844 und 390×664, Desktop 1280×800, mit `tempo` = "", `gemuetlich`, `normal`, `flott`. Erwartet: «Höchstes Tempo», drei Pillen mit Bild in einer Reihe, mindestens 48 px hoch, nichts ragt hinaus, Hinweistext ganz lesbar; gewählte Pille nach T-38.13.3; kein `style`-Attribut im Kasten «Otter-Spiele»; Klick speichert; Vergleich mit `ipad-hoch-eltern.png`, `iphone-eltern.png`.
- **B-38.12 Alter Stand im Browser** (AK-38.14): P4 und P3 in `localStorage` legen, App laden. Erwartet: keine Fehler in der Konsole; Startseite mit «Otter-Spiel»; Elternseite mit allen alten Zahlen, Pille nach altem Wert (P4: Otter); Startfenster mit zwei Tieren, Otter vorgewählt; nach «Los» steht `kindTempo` im Speicher, alles andere wie vorher plus die Buchung.
- **B-38.13 Defekter Speicher** (AK-38.14): (a) `localStorage` gesperrt (Zugriff wirft), (b) kaputtes JSON unter `zahlenotter.v3`, (c) `fluss: "kaputt"`, (d) `kindTempo: 42`. Erwartet: App startet, `#fluss` spielbar, Wahl gilt für die Fahrt, keine Ausnahme in der Konsole; in (a) ist beim nächsten Öffnen wieder der Otter vorgewählt.
- **B-38.14 Zurücksetzen** (AK-38.14): Grenze Otter, Kind hat Otter gewählt, auf der Elternseite «Fortschritt zurücksetzen». Erwartet: Pille «Otter» bleibt gewählt, `kindTempo` leer, Zähler leer.
- **B-38.15 Tastatur** (AK-38.16): Desktop 1280×800 und iPad quer mit Tastatur. Erwartet: Fokus beim Öffnen auf «Los»; Tab-Reihenfolge Zurück, Schildkröte, Otter, Fisch, Los; Fokusrahmen 4 px türkis sichtbar (Bild, Vergleich mit `ipad-quer-start-fokus.png`); «1», «2», «3» und Pfeil links/rechts wählen, der Fokus bleibt auf «Los»; Enter auf einem Tierknopf wählt nur; Enter oder Leertaste auf «Los» startet mit der Wahl; Esc im Startfenster startet nichts und speichert nichts (Befund 7).
- **B-38.16 Vorlesen** (AK-38.16): Barrierebaum (`page.accessibility.snapshot`) des Startfensters bei 3, 2 und 0 Tieren und der Elternseite. Erwartet: Gruppe «Wie schnell schwimmen wir?», Knöpfe «Schildkröte, Taste 1» usw. mit gedrückt ja/nein, Live-Region mit der Frage; Elternseite: Gruppe mit Namen «Höchstes Tempo» und Beschreibung. (Echtes VoiceOver: H-38.9.)
- **B-38.17 Testmodus** (AK-38.17): `…/#fluss` auf leerem Speicher und auf einem Speicher mit Grenze Schildkröte und `kindTempo` = `gemuetlich`. Erwartet: drei Tiere, Zeile «Testfahrt: nichts wird gespeichert», keine alte Tempo-Reihe; Fisch wählen, fahren, «Nochmals fahren (Test)»: Fisch ist vorgewählt; `localStorage` vorher und nachher Byte für Byte gleich; danach zeigt die echte Fahrt wieder nur die Schildkröte.
- **B-38.18 Grössen und Platz** (AK-38.19): alle Fenster der Liste oben. Erwartet: Tierknöpfe ≥ 104 × 104 px ab 600 px Breite, ≥ 88 × 88 px darunter; alle drei in einer Reihe, auch bei 390 und 375 px; Abstand 12 bzw. 8 px; Wort nicht abgeschnitten, nicht getrennt; «Los», «Zurück» und alle übrigen Knöpfe ≥ 48 px. Mit den drei üblichen Blasen passt das Fenster **ohne Scrollen** auf 1180×740, 820×1180 und 390×664 (Messwerte der UX: 582 px und 517 px hoch, ± 10 px, Abweichung wird gemeldet).
- **B-38.19 Startfenster mit mehr Blasen** (AK-38.19): Korb 1 (Satz zu wenig Futter), erste Fahrt (Satz zum Korb), beides zusammen, Testmodus (Hinweiszeile), auf iPad quer 1180×680, iPhone 390×664, 375×553 und quer 844×340. Erwartet: nichts ist abgeschnitten; wird es zu hoch, scrollt das Fenster, Tierknöpfe und «Los» sind erreichbar. Was hier «passt» heisst, ist nicht festgelegt (Befund 6).
- **B-38.20 Farben** (AK-38.19): berechnete Stile des gewählten und des nicht gewählten Knopfs. Erwartet: gewählt Fläche `--teal-l`, Rand 4 px `--teal`, Haken oben rechts; nicht gewählt weiss, Rand 3 px `--line`; nirgends Orange ausser auf «Los»; Fisch blau, nicht gold.
- **B-38.21 Bestehendes im Browser** (AK-38.18): Kasten nach der Einheit, Fenster «Otter-Spiel», Muschelsuche (eine Runde), je iPad quer und iPhone. Erwartet: Bildvergleich mit der Basis ohne Unterschied; die Tierwahl kommt erst nach der Wahl «Flussfahrt».
- **B-38.22 Druck, Blatt und QR** (AK-38.18): Druckvorschau (`emulateMedia print`) der Startseite, der Elternseite und eines Papierblatts (Mauer Stufe 2). Erwartet: Flussfahrt und Tierwahl erscheinen nie im Druck; das Blatt ist gleich wie auf der Basis (Bildvergleich); **Blatt-Code und QR führen zur selben Aufgabe** (Code eintippen und QR-Adresse öffnen); `#fluss` wird weiter nicht als Blatt-Code gelesen.

### Kind-Sicht (Browser)

- **B-38.23 Falsche Eingabe:** in ein Hindernis fahren; am Ende die Zählfrage falsch beantworten. Erwartet: wie bisher kurze Sätze («Hoppla!»), nichts in Rot, kein Zähler, Plitsch zählt bei falscher Antwort vor; der Fluss wird danach höchstens ruhiger, ohne Hinweis darauf.
- **B-38.24 Hilfe und Pause:** Die Flussfahrt hat keine Hilfe-Taste (unverändert). Pause über Knopf, Leertaste, Esc und Hintergrund (`visibilitychange`), auch 1 s nach einer Abschnittsgrenze im Übergang. Erwartet: Ufer, Wellen und Reihen stehen; nach «Weiter fahren» geht es ohne Sprung weiter, `data-stufe` gleich.
- **B-38.25 Abbruch mittendrin:** (a) «Zurück» vor «Los»; (b) Pause → «Fertig für heute» in Abschnitt 1 und in Abschnitt 3; (c) Neuladen mitten in der Fahrt; (d) Tab schliessen und neu öffnen. Erwartet: (a) nichts gespeichert; (b) bis (d) `kindTempo` ist gespeichert (es wurde «Los» gedrückt), gebucht sind nur fertige Abschnitte, keine offene Fahrt, keine Stufe im Speicher; die nächste Fahrt beginnt wieder bei Stufe 0.
- **B-38.26 Ziffer löschen:** In der Flussfahrt gibt es keine Zifferneingabe. Erwartet: Die Ziffernleiste der Spiele ist unberührt (bestehende Tests grün, eine Aufgabe «Zahlenmauer» mit Tippen und Löschen als Gegenprobe auf iPad quer).
- **B-38.27 Schnelles Tippen:** 10 Tipps in 200 ms auf dasselbe Tier; drei Tiere in 100 ms nacheinander; zwei Finger gleichzeitig auf zwei Tieren; Tier und «Los» gleichzeitig; «Los» doppelt. Erwartet: immer genau ein Tier gewählt; genau eine Fahrt, `fluss.fahrten` + 1 genau einmal; das Tier der Fahrt ist das beim Start gewählte; kein Fehler in der Konsole.
- **B-38.28 Querformat und Hochformat:** iPad 1180×820 ↔ 820×1180 und iPhone 390×844 ↔ 844×390, (a) bei offenem Startfenster mit geänderter Wahl, (b) mitten in der Fahrt kurz nach einer Grenze. Erwartet: (a) die Wahl bleibt, die Knöpfe bleiben in einer Reihe und gross genug; (b) Verhalten wie auf der Basis, `data-stufe` gleich, keine Reihe springt.

## (c) Handprüfungen (offen, bis Michael sie gemacht hat; nie «bestanden» ohne Hand)

H-38.1 bis H-38.7 stammen aus dem technischen Entwurf; H-38.8 bis H-38.13 habe ich ergänzt.

- **H-38.1** Mit dem Kind, echtes iPad: Fisch mit 2,5 s Vorlauf und 1,0 s Abstand: machbar, oder tippt sie wild?
- **H-38.2** Mit dem Kind: Merkt sie das schnellere Wasser (Ufer, Wellen, Bugwelle), ohne dass es sie stresst?
- **H-38.3** Echtes iPad: Wirkt der Übergang an der Abschnittsgrenze ruhig, ruckt keine Reihe, läuft das Bild flüssig?
- **H-38.4** Echtes iPad, quer und hoch, mit Safari-Leisten: Tierknöpfe mit dem Finger gut zu treffen, Fenster ganz im Bild.
- **H-38.5** Mit dem Kind: Wählt sie immer den Fisch? Stösst sie dann oft an? Erkennt sie die drei Tiere und versteht sie «Wie schnell schwimmen wir?» ohne Erklärung?
- **H-38.6** Mit dem Kind: Ist der ruhige Abschnitt 1 mit dem Fisch zu lang? (spätere Frage der Pädagogin, nicht Teil dieses Tickets)
- **H-38.7** Echtes iPad mit «Bewegung reduzieren» (Einstellungen → Bedienungshilfen): Schildkröte vorgewählt, Wasser steht, es wird nicht schneller.
- **H-38.8** Echtes iPhone, hoch, mit Safari-Leisten: drei Tierknöpfe in einer Reihe, gut zu treffen, «Los» ohne Scrollen erreichbar; Elternseite mit den drei Pillen lesbar.
- **H-38.9** VoiceOver am iPad kurz: Frage wird vorgelesen, Tier ansagen und wählen («gewählt»), «Los»; während der Fahrt keine neue Ansage zum Tempo.
- **H-38.10** Update am echten iPad mit dem alten Stand (vor dem Merge den Stand von Pages benutzen, nach dem Merge laden): Fische, Korb, Fortschritt gleich; Elternseite zeigt das frühere Tempo als Tier; Hinweis: Haben die Eltern nie ein Tempo gewählt, ist jetzt auch der Fisch wählbar.
- **H-38.11** Desktop (Michael): Tierwahl nur mit der Tastatur (1 bis 3, Pfeile, Tab, Enter), von der Wahl bis zum Ziel.
- **H-38.12** Mit dem Kind: Schildkröte mit vielen Zusammenstössen. Kommen die Reihen ab der Mitte der Fahrt zu dicht? (Der Fluss fliesst dann langsam, der Fahrplan ist aber für den schnelleren Verlauf geplant; Befund 8.)
- **H-38.13** Mit dem Kind: Fehlen ihr beim Fisch die Fische im letzten Abschnitt? (Der Deckel von 20 Fischen ist beim Fisch oft früh erreicht; Befund 2.)

Typcheck, Tests und Build prüft nur die Pipeline auf GitHub; in der Sitzung lassen sich keine Pakete installieren.

## Abgelöste und anzupassende Tests (ersetzen und markieren, nicht löschen)

Der Testname behält die alte Nummer und bekommt den Hinweis «abgelöst durch AK-38.n (Ticket #38)»; der Inhalt prüft das neue Verhalten und schliesst das alte aus. Weitere Anpassungen nur mit Eintrag in dieser Tabelle.

| Datei, Test | Was sich ändert | Ersatz |
|---|---|---|
| `fluss.test.ts` «AK-13.7: Invarianten auf jeder Tempo-Stufe, Vorlauf immer mindestens 3 s (T-13.7.11)» | Grenze 2,5 s statt 3 s, alle 9 Werte; `ABSTAND` mit Fisch 1,1 | T-38.5.3, T-38.5.4, T-38.9.2 |
| `fluss.test.ts` Hilfsfunktion `verstoss` (Abstand `F.ABSTAND[p.tempo]`) | Abstand je Zone nach der geplanten Stufe | T-38.5.9 |
| `fluss.test.ts` «AK-13.7 … (T-13.7.1 bis T-13.7.8)» | bleiben für den Otter ohne Anstieg wörtlich; dazu dieselben Prüfungen für alle Tiere mit und ohne Anstieg | T-38.9.1 bis T-38.9.5 |
| `fluss.test.ts` «AK-13.9: … es gibt kein Feld, das das Tempo erhöht (T-13.9.2)» | Satz und Erwartung umgeschrieben | T-38.12.7, T-38.6.2 |
| `fluss.test.ts` T-13.9.1, T-13.9.3, T-13.9.4 | bleiben wörtlich | T-38.7.6, T-38.7.7, T-38.12.3 bis T-38.12.5 |
| `fluss-ui.test.ts` «AK-13.7: auf jeder Stufe … mindestens 3 s vor Plitsch im Bild» | 2,5 s, alle 9 Werte | T-38.5.8 |
| `fluss-ui.test.ts` «der Testmodus bucht nichts …» | `onStart: () => {}` wird `onStart: (t) => { S.testTempo = t; }`; sonst gleich | T-38.17.2 |
| `fluss-ui.test.ts` «AK-13.15: bei weniger Bewegung … stilles Wasser» | bleibt (die Zeile `const scroll = weniger ? 0 :` bleibt) | T-38.10.6 |
| `storage.test.ts` «AK-13.14: Tempo gemütlich, normal, flott; Standard normal; weniger Bewegung macht gemütlich nur ohne Wahl» | `tempoWirksam` entfällt | T-38.2.1, T-38.3.1 |
| `storage.test.ts` «AK-13.14: das Tempo wird gespeichert, Kennzahlen zählen richtig» | Vergleich des Blocks `fluss` bekommt `kindTempo` | T-38.13.7, T-38.14.8 |
| `storage.test.ts` «AK-13.4: Zurücksetzen leert … das Tempo bleibt (T-13.4.5)» | Vergleich bekommt `kindTempo: ""` | T-38.14.12 |
| `storage.test.ts` «AK-13.1 … (T-13.1.7)», «… zustandAus(S) … (T-13.1.8)» | Liste der Schlüssel und kaputte Werte kennen `kindTempo` | T-38.14.5, T-38.14.8 |
| `storage.test.ts` «AK-13.17: … nur Zahlen, Ja/Nein und kurze Kennungen … (T-13.17.1)» | die Schleife kennt `kindTempo` | T-38.15.2 |
| Proben in `kiosk.test.ts`, `uhr.test.ts`, `zauber.test.ts`, `puzzle.test.ts` (Vergleich des Blocks `fluss`) | bekommen `kindTempo` | T-38.14.8 |
| `muschel.test.ts` «AK-39.18: Fluss-Fingerabdruck gleich wie auf main 3e65f3e (T-39.18.1)» | der Hash über drei Tempi fällt weg | T-38.18.1 (alt, zwei Tiere), T-38.18.2 (neu), T-38.18.3 |
| `otterspiele.test.ts` «AK-39.12: Teil «Flussfahrt» … wie auf main 3e65f3e; keine neuen festen Stile (T-39.12.4)» | Teil zieht nach `otterspiele.ts`, «Tempo» wird «Höchstes Tempo», drei feste Stile fallen weg | T-38.13.1 bis T-38.13.6 |
| `start.test.ts` «AK-20.12: Speicher bleibt Version 3 …» (falls dort der Block `fluss` verglichen wird) | `kindTempo` dazu | T-38.14.8 |
| `storage.test.ts` «AK-39.9: Probe P3 lädt ohne Verlust … (T-39.9.1)» (nachgetragen nach dem Bau, fehlte vor dem Bau in dieser Tabelle) | Vergleich des Blocks `fluss` bekommt `kindTempo: ""`, sonst gleich streng | T-38.14.3 |
| `storage.test.ts` «AK-39.9: Rückschritt (bekannte Grenze) … (T-39.9.11)» (nachgetragen nach dem Bau) | gespeicherter Block `fluss` hat zusätzlich `kindTempo: ""` | T-38.14.13 |

`tests/muschel-ui.test.ts` bleibt ganz unverändert.

## Testanker (Bitte an Architekt und Dev, damit die Fälle prüfbar sind)

- `data-tier` und `data-stufe` am Wurzelelement `.fluss` (im Entwurf vorgesehen).
- Wellenlänge, Deckkraft und Länge der Bugwelle als reine Funktion oder Konstante lesbar (für T-38.11.6 und T-38.11.7); sonst sind diese zwei Fälle nur als Sichtprüfung möglich.
- Ein fester Seed für die Flussfahrt ist im Browser weiter nicht über die Adresse erreichbar (gewollt). B-38.6 und B-38.7 arbeiten deshalb mit zufälligen Seeds.

## Befunde vor dem Bau

Ich habe nichts davon gelöst und nichts angenommen, wo ein Entscheid fehlt. Zahlen in Befund 2 stammen aus einer eigenen Nachrechnung in der Sitzung (Fahrplan nach dem Entwurf nachgebildet, 2000 Seeds; die Nachbildung ergibt für Schildkröte und Otter ohne Anstieg bitgleich die Reihen von heute, 3000 von 3000). Sie sind eine Abschätzung, kein Prüfergebnis.

1. **Namen der Tokens stossen mit der Muschelsuche zusammen (UX, Architekt).** Das Detail-Design nennt `--tier`, `--tier-ico`, `--tier-schrift`, `--tier-rand`, `--tier-rand-on`, `--tier-haken` und die Klasse `.tier`. Auf dem Stand von #39 ist `--tier-…` schon die Farbfamilie der neun Muschel-Tiere (`--tier-ente`, `--tier-umriss` …), und T-39.1.5 liest **alle** Tokens `--tier-…` als Tierfarben. Dazu gibt es `tierBild` schon in `muschel-ui.ts` (für die neun Tiere); der Entwurf nennt für `fluss-ui.ts` denselben Namen. Das Detail-Design wurde gegen `main` geschrieben, gebaut wird auf #39. Bitte Namen vor dem Bau festlegen (zum Beispiel eine eigene Familie für den Tierknopf).
2. **Die Zahl der Fische im Fluss hängt vom Tier ab (Pädagogin; Frage 2).** Die Langfassung von AK-38.12 sagt «Fische … hängen nicht vom Tier ab». Je Reihe ist die Chance gleich, aber schnellere Tiere haben mehr Reihen: bei 5 Abschnitten mit Anstieg im Mittel etwa 17,7 Fische (Schildkröte), 18,9 (Otter), 19,7 (Fisch); bei 3 Abschnitten 9,7 / 10,8 / 12,2. Das ist ein kleiner Anreiz, das schnellste Tier zu wählen. Zweite Folge: Beim Fisch ist der Deckel von 20 in etwa 86 % der Fahrten erreicht, und in etwa 40 % der Fahrten gibt es im letzten Abschnitt keinen Fisch mehr (Otter 17 %, Schildkröte 6 %). Ich prüfe «gleiche Chance, gleicher Deckel, gleiche Fische» (T-38.12.3), nicht «gleiche Zahl».
3. **Wortlaut bei «Bewegung reduzieren» und Zusatz im Elterntext sind offen (UX, Pädagogin).** (a) AK-38.10 sagt nur, dass der Satz fehlt; was dann in der Blase steht («Wie schnell schwimmen wir?» allein; bei Grenze Schildkröte gar keine Blase), steht nirgends wörtlich. (b) Der Architekt schlägt für den Hinweis auf der Elternseite einen Zusatzsatz zu «Bewegung reduzieren» vor; AK-38.13 verlangt den Text «aus dem Detail-Design» wörtlich. Bitte vor der Freigabe festlegen, sonst prüft T-38.13.2 den Text ohne Zusatz.
4. **Testmodus: erste Vorwahl nicht festgelegt (Architekt).** `S.testTempo` ist beim ersten Öffnen leer. Vorgewählt ist dann der Otter (bzw. die Schildkröte bei «Bewegung reduzieren») oder die gespeicherte Wahl des Kindes? Beides ist mit AK-38.17 vereinbar.
5. **Reihe genau auf der Abschnittsgrenze (Architekt).** Zeiten sind auf 3 Stellen gerundet, eine Reihe kann genau bei 18 · k liegen. Der Code verarbeitet dann die Reihe vor dem Abschnittsende; ob ihr Zusammenstoss zum alten oder zum neuen Abschnitt zählt, sagt der Entwurf nicht. Für die Regel 0 / 1 / 2 muss das eindeutig sein (T-38.7.8).
6. **«Das Startfenster passt» ist nur für drei Ansichten mit drei Blasen gemessen (UX).** Mit dem Satz zu wenig Futter, dem Satz zur ersten Fahrt oder im Testmodus hat das Fenster bis zu fünf Blasen; die UX schreibt selbst «nicht nachgemessen, darf scrollen». iPhone quer ist nicht genannt. Ich prüfe «ohne Scrollen» nur für die drei gemessenen Ansichten und sonst «nichts abgeschnitten, Los erreichbar» (B-38.19). Dazu: Die Bilder der UX liegen noch nicht unter `docs/ux/38/` im Repo; ohne sie gibt es keinen Bildvergleich.
7. **Kleine Lücken bei den Tasten (UX).** Pfeil links bei der Schildkröte und Pfeil rechts beim schnellsten Tier: Ich lese «bleibt stehen» (kein Umlauf). Esc im Startfenster der Flussfahrt ist weiter nicht festgelegt (in #39 bewusst offen gelassen); ich prüfe nur, dass Esc nichts startet und nichts speichert.
8. **Folge von Entscheid 1, zur Kenntnis (Pädagogin).** Der Fahrplan ist für die Fahrt ohne Zusammenstoss geplant. Stösst das Kind in jedem Abschnitt an, fliesst der Fluss im Grundtempo, die Reihen kommen ab etwa 40 s aber mit dem Abstand der vollen Stufe (Schildkröte 1,4 s statt 1,8 s wie heute bei «gemütlich»). Gemildert wird das nur durch die Dichte (5 % weniger Reihen je Zusammenstoss, höchstens 30 %). AK-38.5 («Abstand laut Tabelle») gilt damit für die geplante, nicht für die gefahrene Stufe; so prüfe ich es (T-38.5.9). Beobachten in H-38.12.
9. **Kurzfassung und Langfassung der Kriterien (Koordinator).** Der Koordinator-Kommentar kürzt den Vorschlag des Architekten («übernommen»). In der Kurzfassung fehlen unter anderem: «unabhängig von der Bildrate», «kein Zufall und keine Uhrzeit» (AK-38.9), «die Wahl gilt die ganze Fahrt» (AK-38.10), «Fische, Futterpreis und Zählfrage hängen nicht vom Tier ab» (AK-38.12). Ich prüfe die Langfassung, ausser beim Punkt aus Befund 2.
10. **`docs/architektur.md` ist noch auf dem Stand vor den Entscheiden vom 20. Dezember (Architekt).** Der Abschnitt zu Ticket 38 nennt die drei Punkte noch «Rückfrage 1 bis 3», die Entscheid-Liste endet mit dem Entwurf, und unter «Offen» stehen die drei Rückfragen noch als offen.
11. **Der Satz «Unterwegs wird der Fluss etwas schneller.» stimmt bei Korb 1 nicht (Frage 1).** Mit einem Fisch im Korb hat die Fahrt einen Abschnitt; schneller wird es frühestens 22,5 s nach dem Start, die Fahrt ist nach 18 s zu Ende. Plitsch kündigt also etwas an, das nicht eintritt.

## Fragen an Michael (als Auswahlfrage, Empfehlung zuerst)

1. **Flussfahrt mit nur 1 Fisch im Korb (1 Abschnitt): Sagt Plitsch trotzdem «Unterwegs wird der Fluss etwas schneller.»?**
   (a) Nein, der Satz fehlt, wenn die Fahrt nur 1 Abschnitt hat, wie bei «Bewegung reduzieren» (Empfehlung: Plitsch sagt nur, was stimmt) ·
   (b) Ja, der Satz steht immer da.
2. **Beim schnelleren Tier schwimmen etwas mehr Fische im Fluss (5 Abschnitte: etwa 18 / 19 / 20, 3 Abschnitte: etwa 10 / 11 / 12). In Ordnung?**
   (a) Ja, so lassen und mit dem Kind beobachten; das Kriterium heisst dann «gleiche Chance je Reihe, gleicher Deckel» (Empfehlung: der Unterschied ist klein und besteht schon heute zwischen den Tempi; die Fahrpläne von Schildkröte und Otter bleiben wie heute) ·
   (b) Nein, bei jedem Tier sollen im Mittel gleich viele Fische kommen (mehr Umbau; die Fahrpläne von Schildkröte und Otter sind dann nicht mehr gleich wie heute, AK-38.18 müsste angepasst werden).

Die übrigen Befunde (1, 3 bis 10) brauchen aus meiner Sicht keinen Entscheid von Michael, sondern eine Festlegung von UX, Pädagogin oder Architekt vor der Freigabe.

## Nach dem Bau (20. Dezember 2026, PR #41, Stand c98c9c0)

- **Ablage der Tests:** Dev hat die neuen Fälle gesammelt in `tests/fluss-tempo.test.ts` (149 Tests, Name mit AK- und T-Nummer) statt verteilt auf die oben genannten Dateien. Die Erwartungen sind gleich; die Liste oben gilt weiter.
- **Namen:** Es gelten die Namen aus dem UX-Nachtrag vor dem Bau (`.tempotiere`, `.tempotier`, `.on`, `.tempotier-haken`, `.tempopille`, `.fluss-start`, Tokens `--tempo-…`, `--sammelfisch`), nicht die Namen aus dem Detail-Design.
- **Satz zum Anstieg:** Er steht nur bei Anstieg und mindestens 2 Abschnitten (Entscheid von Michael 20.12.2026; Befund 11 erledigt). Bei Grenze Schildkröte ohne Anstieg gibt es keine Blase zum Tempo.
- **Testmodus:** Erste Vorwahl ist der Otter (bei «Bewegung reduzieren» die Schildkröte), die Wahl des Kindes wird nicht gelesen (Befund 4 erledigt).
- **Pipeline:** Lauf 50641306964 am Stand c98c9c0 grün (Typcheck, 1080 von 1080 Tests in 24 Dateien, Build).
- **Browser (Sitzung, Bau mit Bun, Chromium):** B-38.1 bis B-38.4, B-38.6 (mit eigener Prüfseite und festem Seed, ohne Änderung an `src/`), B-38.8, B-38.9, B-38.10, B-38.11, B-38.13, B-38.14, B-38.15, B-38.16, B-38.17, B-38.18, B-38.19, B-38.20, B-38.22 (nur Flussfahrt nicht im Druck), B-38.27, B-38.28 (nur Startfenster) gemacht. Nicht gemacht: B-38.5 (ganze Fahrt je Tier mit Zählfrage im echten Ablauf), B-38.7 (Bildfolge an der Grenze), B-38.12 mit P3, B-38.21 (Bildvergleich mit der Basis), B-38.23 bis B-38.26.
- **Gemessen, Abweichung zu B-38.18:** Testmodus scrollt auf iPad quer 1180 × 740 um 15 px (UX: «passt»), auf iPhone 390 × 664 um 52 px, auf Desktop 1280 × 800 um 53 px. Grund: Der Testmodus zeigt immer die Blase zur ersten Fahrt und die Testzeile.
- **Gemessen, Abweichung zu B-38.15:** Tab-Reihenfolge Zurück, Spielfeld, Schildkröte, Otter, Fisch, Los (das Spielfeld `.fluss-feld` mit `tabindex="0"` liegt dazwischen).
