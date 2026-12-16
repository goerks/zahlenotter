# Testfälle Ziffernleiste (Ticket #33)

Rolle: Tester. Diese Datei gibt den aktuellen Stand der Abnahmekriterien und Testfälle wieder, zusammengeführt aus zwei Kommentaren im Ticket #33: «Tester: Abnahmekriterien und Testfälle Ziffernleiste» (7553049361) und «Tester: Testfälle nachgeführt» (7558322528, beide 9. Dezember 2026). Wo der zweite Kommentar etwas ersetzt, steht hier die neue Fassung.

Grundlage: Designvorschlag Variante B, Michaels Entscheide vom 9. Dezember 2026 (Variante B; keine Taste ← am iPhone; Orange in #34; Ziffernfolge 1 … 9, 0; am iPad hoch ← und → nebeneinander unter dem breiten Löschen; Querformat «Ja, rechts»), Detail-Design und Klärungen der UX, technischer Entwurf und Nachtrag des Architekten, Freigabe vom 9. Dezember 2026.

**Nachgeführt am 16. Dezember 2026** (Bau auf `feature/33-ziffernleiste`, Stand 913807d): Michaels Befund vom 16. Dezember 2026 («iPad quer ohne Scrollen», Koordinator 7771884869) und die fünf Abweichungen im Bericht von Dev (7773122605) stehen unten im Abschnitt «Abweichungen im Bau». Die Kriterien selbst sind **nicht** an den Bau angepasst: Ob eine Abweichung gilt, entscheidet Michael bei der Abnahme. Ergebnisse stehen im Kommentar «Tester: Prüfbericht» in #33 (7773988837, Stand 913807d).

**Abkürzungen:** **T** = automatisch (Vitest, schreibt Dev, `tests/leiste.test.ts` bzw. die genannte Datei; Testname mit AK- und T-Nummer), **B** = Browserprüfung (Playwright, nur in der Sitzung, Tester; Werte im Prüfbericht), **H** = Handprüfung (offen, nur am Gerät oder mit dem Kind; wird nie als bestanden gemeldet).

**Spiele (7):** Mustermauer (M), Reihenpfad (R), Hunderter-Puzzle (H), Otter-Kiosk (K), Otter-Uhr (U), Zauberquadrat (Z), Prüfmodus des Blatts (C, Einstieg über `#<Blatt-Code>`).

**Fenstergrössen:**
- iPad hoch 820 × 1180, iPad quer 1180 × 820, iPhone hoch 390 × 844, iPhone quer 844 × 390, Desktop 1366 × 768.
- Mit nachgestellten Safari-Leisten: iPhone 390 × 664, iPad hoch 820 × 1106, iPad quer 1180 × 746, Desktop 1280 × 720.
- Zusätzlich (Nachtrag): 1024 × 768, 1440 × 900, iPhone Pro Max quer 932 × 430 und Plus 926 × 428, Laptop 1366 × 657 und 1280 × 600.
- Zusätzlich (Befund vom 16. Dezember 2026): iPad quer 1180 × 740, 1180 × 700, 1180 × 680; iPad hoch 820 × 1080; dazu 768 × 1024 (älteres iPad, AK-31.23).
- iPad und iPhone mit Touch-Emulation (`hasTouch`, `isMobile` beim iPhone).

**Sichtbar und nicht verdeckt** heisst überall: Das Rechteck des Elements liegt ganz im Fenster, und seine Unterkante liegt über der Oberkante der Leiste, sofern es waagrecht mit ihr überlappt (`elementFromPoint` in der Mitte trifft das Element selbst, nicht die Leiste).

## Abnahmekriterien

- **AK-33.1 Ein Baustein für alle Geräte:** `src/leiste.ts` (getypt, ohne `import`, ohne DOM) liefert `leisteHtml(knoepfe, z)`: Hülle `.leiste` mit `role="group"` und `aria-label="Tasten zum Antworten"`, innen `.leiste-in`; zehn Ziffertasten in der Folge 1 … 9, 0 (`class="taste"`, `data-act="key"`, `data-d`, kein `aria-label`); Löschen (`back`, «Löschen»), Voriges Feld (`prev`, «Voriges Feld»), Nächstes Feld (`next`, «Nächstes Feld») mit gezeichneten Symbolen (Inline-SVG, `aria-hidden="true"`, Pfade aus dem Detail-Design, `currentColor`); am Ende `<div class="knoepfe">` mit der übergebenen Knopfreihe. Die Taste ← ist immer im HTML. `padHtml` gibt es nicht mehr.
- **AK-33.2 Knopfreihe je Spiel:** Reihenfolge Werkzeug · Hilfe · Prüfen (Prüfen ganz rechts, `.btn.orange`). M «Rechnung zeigen», R «Bögen zeigen», H «Pfeile zeigen», K «Ordnen» bzw. «Weg zeigen» (1a ohne Werkzeug), U «Minuten zeigen», jeweils mit «… ausblenden» bzw. «Durcheinander» im Zustand an; Z ohne Werkzeug; C nur «Alles prüfen». Der Hilfe-Knopf ist Zeichen für Zeichen der bisherige. Keine neuen Texte.
- **AK-33.3 Gesperrt und ruhig:** Solange `S.overlay`, `S.angebot` oder `S.copyFail` gesetzt ist, trägt die Leiste `inert`. Während `S.leuchten` trägt sie die Klasse `ruhig` (Deckkraft `--leiste-ruhig`, 55 %), bleibt aber antippbar: Tippen beendet das Leuchten und zeigt sofort das Sterne-Fenster, es wird nichts eingetragen und nichts gezählt. `LEUCHTEN_GESPERRT` und `act()` bleiben unverändert.
- **AK-33.4 Lage und ein Verhalten:** In allen 7 Spielen liegt die Leiste fest am unteren Rand (`position:fixed`, `bottom:0`, Ebene `--ebene-pad`, unter `.overlay` und `.toast`), auch beim Scrollen. Im DOM steht sie in der Hülle nach `.code-tag` und vor dem Fenster. Nichts klebt mehr ausser der Leiste. Kein halb durchsichtiger Block über den Aufgaben im Prüfmodus.
- **AK-33.5 Raster je Gerät** (Fassung vom 9. Dezember 2026, nachmittags): Die Lage wechselt nur per CSS (ein HTML, beim Drehen wird nicht neu gezeichnet).
  - **iPad hoch** (601 bis 899 px): `1 2 3 4 5 ⌫⌫` / `6 7 8 9 0 ← →`, Tasten 72 px hoch, Knopfreihe als eigene Reihe.
  - **Querformat über die ganze Breite** (ab 900 px Breite, bis 1000 px Höhe; Mauer, Reihe, Puzzle, Prüfmodus): `1 … 9 0 ⌫` / `← →`, Knöpfe rechts, flacher: Tasten 56 px, Polster `--abstand-s`, Leiste etwa 158 px am iPad quer und 138 px am Desktop 1366 × 768. In hohen Fenstern (über 1000 px Höhe) 64 px.
  - **Querformat «Leiste seitlich»** (ab 900 px Breite, 501 bis 1000 px Höhe; Kiosk, Uhr, Zauberquadrat): Leiste unten in der rechten Spalte unter Plitsch, bündig (höchstens 2 px daneben, auch mit Bildlaufleiste). Raster wie am iPad hoch, darunter Werkzeug, Hilfe, Prüfen in einer Reihe, Schild unter dem Wort. Tasten mindestens 56 × 56 px. Die linke Spalte (Bühne) hat die volle Höhe und liegt nie unter der Leiste. Gilt auch für die Zeitspanne.
  - **iPhone hoch** (bis 600 px): `1 2 3 4 5 ⌫` / `6 7 8 9 0 →`, ohne ← (`display:none`), Tasten 56 px, Knöpfe gleich breit, Schild unter dem Wort.
  - **iPhone quer** (Querformat bis 500 px Höhe, auch 932 × 430 und 926 × 428): über die ganze Breite, nie seitlich, mit ←, Tasten 48 px.
  - Löschen immer oben rechts, → immer rechts unten bzw. neben ←.
- **AK-33.6 Nichts verdeckt:** In allen 7 Spielen und allen Fenstergrössen (auch mit Safari-Leisten) sind beim Start das aktive Feld, «Hilfe» und «Prüfen» bzw. «Alles prüfen» sichtbar und nicht verdeckt. iPhone quer: das aktive Feld nach dem Rollen. Kein waagrechter Überlauf.
- **AK-33.7 Platz für den Inhalt:** `html` trägt mit Leiste die Klasse `mit-leiste`; `--leiste-h` ist die gemessene Höhe (aufgerundet, ±1 px), in jeder Lage. Leiste über die ganze Breite: `#app` unten `--leiste-h` + `--abstand-l` Polster, `html` derselbe Wert als `scroll-padding-bottom`. Bei «Leiste seitlich» beide nur `env(safe-area-inset-bottom)` + `--abstand-l`. Ohne `:has()` bleibt das volle Polster. Ändert sich die Höhe, wird neu gemessen und das aktive Feld ins Bild geholt. «Kopiert!» steht in jeder Lage über `--leiste-h`. Die Höhe der Leiste hängt nie von `--leiste-h` ab.
- **AK-33.8 Rollen:** Jedes Element hat seinen eigenen sichtbaren Bereich (`bereichFuer(el, leiste, fensterH, abstand)`); `rollWeg(feld, zusatz)` holt zuerst das Feld ganz in seinen Bereich, danach den Zusatz, aber nur ganz und nur, wenn das Feld drin bleibt. Nach «Prüfen» mit «falsch» oder Vorprüfung, «Hilfe» und `eq`: Feld, dann Plitsch; nach «Prüfen» gelöst: nichts; nach «Alles prüfen»: Ergebnis-Chips und Plitsch; nach ←, →, Trenntaste und ↑/↓: das Feld. `rollWeg` korrigiert nach jedem `feldZeigen()`. Antippen eines Felds rollt nicht. Immer sofort, ohne Zweig nach der Lage.
- **AK-33.9 Sicherheitsrand:** `index.html` hat `viewport-fit=cover`, ohne `maximum-scale`. Die Leiste hält unten, links und rechts `env(safe-area-inset-*)` ein; `#app` (seitlich, `--app-rand-x`), `.fluss` und `.toast` haben die Schutzregeln aus dem Entwurf. «Kopiert!» erscheint im Spiel über der Leiste. Am Desktop ändert sich nichts.
- **AK-33.10 Tastenbild und Tokens:** Zustände normal, Maus darüber (nur `@media (hover:hover)`, Rand `--taste-hover-rand`), gedrückt (`--taste-druck` bzw. `--taste-aktion-druck`, sinkt um `--taste-tiefe`, kein Schatten). Fokus: der bestehende globale Ring `:focus-visible{outline:4px solid var(--teal);outline-offset:3px}`, keine `--fokus-*`-Tokens, keine Regel `.leiste :focus-visible`. Kein Rot, Orange oder Gelb in den Tasten. Masse und Farben als Tokens in `:root`, feste Farben nur dort. `user-select:none`, `-webkit-touch-callout:none`, `touch-action:manipulation`; kein Übergang bei `prefers-reduced-motion`. Touchziele mindestens 48 px, am iPhone hoch und an den iPads mindestens 56 px.
- **AK-33.11 Querraster von Kiosk, Uhr, Zauberquadrat:**
  - Im Querformat-Block fallen `.tools`, `.pad` und `--tools-quer-zeile` weg.
  - Kiosk und Zauberquadrat: Spalten `minmax(0,1.1fr) minmax(0,1fr)`, Reihen `auto auto auto 1fr auto`, Bühne `grid-row:3 / span 2`, Plitsch `grid-column:2;grid-row:3`.
  - Uhr: Spalten wie bisher, `.uhr-buehne` `grid-row:3 / span 3`; Zeitspanne im Verhältnis `--spalten-paar` (1,25).
  - Code-Zeile in allen drei Spielen links (`grid-column:1`).
  - Formeln ohne `--leiste-h`, Untergrenze 72 px: `--zq-feld:clamp(72px,calc((var(--sicht-h) - env(safe-area-inset-bottom) - var(--zq-reserve-quer)) / 3),104px)` mit `--zq-reserve-quer:400px`; `--uhr:clamp(260px,calc(var(--sicht-h) - env(safe-area-inset-bottom) - var(--uhr-reserve-quer)),440px)` mit `--uhr-reserve-quer:210px`.
  - Natel: Uhr `clamp(240px,min(88vw,42vh),300px)`, nur das Kleben fällt weg.
  - Sollwerte beim Start: Zauberquadrat 104 px und Uhr 440 px bei 1180 × 820, 1180 × 746, 1024 × 768, 1366 × 768, 1280 × 720, 1440 × 900; Zauberquadrat 102,5 px bei 820 × 1180, 72 px bei 390 × 844 und 390 × 664; Uhr 300 px bei 390 × 844, 279 px bei 390 × 664. Kein Feld kleiner als vorher, keines unter 72 px.
  - In allen Querfenstern (501 bis 1000 px Höhe) liegt die Bühne ganz im Bild, auch in 3c. Plitsch und die Felder der Uhr liegen über der Leiste; die Leiste überlappt weder Bühne noch die Karte mit den zwei Uhren.
  - Lage per CSS über `.spiel-k>.leiste`, `.spiel-u>.leiste`, `.spiel-z>.leiste`; `:has(#app>…)` nur in den zwei Regeln für Polster und Rollrand; `render()` setzt keine weitere Klasse.
- **AK-33.12 Tastatur unverändert:** Der `keydown`-Zuhörer ist Zeichen für Zeichen gleich (Ziffern, Rücktaste, → und Tab, ←, ↑/↓, «:» und «.» bei der Uhr, Enter). Die Tasten der Leiste sind per Tab nicht erreichbar. In Spiel und Prüfmodus gibt es kein Eingabefeld.
- **AK-33.13 Ohne Leiste und Druck:** Startseite, Pfad, Papierblatt, Eltern, Code-Eingabe und Flussfahrt haben keine Leiste, keine Klasse `mit-leiste`, `--leiste-h` = 0 und sind pixelgleich wie vorher, auch direkt nach dem Verlassen eines Spiels. Beim Drucken keine Leiste, kein Polster unten, jedes Blatt auf **einer** A4-Seite.
- **AK-33.14 Logik, Codes, Speicher unverändert:** Die Dateien, die der Architekt als «nicht angefasst» nennt, stehen nicht im Diff, keine Fingerabdruck-Konstante ändert sich. Generator lösbar, eindeutig, reproduzierbar, im Zahlenraum; Blatt-Code und QR führen zur selben Aufgabe. Speicher Version 3 ohne neue Eigenschaft und ohne Migration; alte Stände laden, fehlender oder defekter `localStorage` bricht nichts. `--leiste-h` und `mit-leiste` leben nur im DOM.
- **AK-33.15 Bestehende Tests:** Alle bisherigen Tests grün. Geändert nur die Zeilen aus dem Entwurf (Abschnitt 7) und dem Nachtrag (Abschnitt E), jede mit Kommentar «Ticket 33: …». Genau ein Block `@media (max-width:600px)`.
- **AK-33.16 Kind-Sicht und Zugang:** Falsche Eingabe, Ziffer löschen, Hilfe, Abbruch mittendrin und schnelles Tippen wirken wie vorher; Doppeltipp zoomt nicht und gibt zwei Ziffern; langer Druck markiert nichts. Löschen unterscheidet sich von ← durch Form und Lage. Der Bildschirmleser liest erst Aufgabe und Plitsch, dann die Tasten; Plitschs Satz bleibt `role="status"`.
- **AK-33.17 Dokumente:** Bilder der UX unter `docs/ux/33/`, `docs/architektur.md` nachgeführt (Architekt), `CLAUDE.md` Regel 3 mit den neuen Prioritäten (Koordinator), diese Datei (Tester).

## Automatische Testfälle (T, Vitest, schreibt Dev)

Wortlaut und Beispielwerte stehen in den beiden Kommentaren; hier die Liste mit Kern.

- **AK-33.1:** T-33.1.1 Hülle, Gruppe, Name · T-33.1.2 Ziffern 1 … 9, 0 · T-33.1.3 Löschen, Voriges, Nächstes je einmal · T-33.1.4 SVG-Pfade wörtlich, keine Schriftzeichen · T-33.1.5 Knopfreihe als letztes in `.knoepfe` · T-33.1.6 Tags ausgeglichen · T-33.1.7 `leiste.ts` ohne Import, Browser, Speicher, Netz, Zufall, Farbe · T-33.1.8 kein `padHtml`.
- **AK-33.2:** T-33.2.1 Reihenfolge im Aufruf · T-33.2.2 Hilfe-Knopf wörtlich · T-33.2.3 Prüfmodus nur «Alles prüfen» · T-33.2.4 Texte der Werkzeuge unverändert.
- **AK-33.3:** T-33.3.1 bis T-33.3.3 `inert`, `ruhig`, beides · T-33.3.4 Quelle der Zustände · T-33.3.5 `LEUCHTEN_GESPERRT` wörtlich · T-33.3.6 `.leiste.ruhig{opacity:var(--leiste-ruhig)`, kein `pointer-events:none`.
- **AK-33.4:** T-33.4.1 `.leiste{position:fixed;left:0;right:0;bottom:0;…z-index:var(--ebene-pad)` · T-33.4.2 kein `.pad`, kein Kleben im Natel-Block · T-33.4.3 Leiste nach `code-tag`, vor `${ov}` · T-33.4.4 kein `transform`, `filter`, `contain`, `will-change` auf `#app`, `.noprint`, `.spiel-*`.
- **AK-33.5:** T-33.5.1 genau ein Natel-Block, Anker wörtlich · T-33.5.2 Natel 56 px, ohne ←, 6 Spalten · T-33.5.3 Natel ohne Kleben, Uhr `clamp(240px,min(88vw,42vh),300px)` · T-33.5.4 «flach» nach dem Natel-Block, 48 px, ← sichtbar · T-33.5.5 Reihenfolge Querformat → «Leiste seitlich» → mittel → Natel → «flach» · T-33.5.6 genau ein Block «Leiste seitlich», «flach» setzt nichts zurück.
- **AK-33.7:** T-33.7.1 Polster und Rollrand (breit mit `--leiste-h`, seitlich mit `env()`), ohne `!important` · T-33.7.2 `mit-leiste` vor dem Rücksprung der Flussfahrt · T-33.7.3 Messung nach `innerHTML`, vor `scrollTo`, ein `ResizeObserver` · T-33.7.4 keine Rückkopplung.
- **AK-33.8:** T-33.8.1 bis T-33.8.11 `bereichFuer` und `rollWeg` mit den Beispielwerten aus 7558322528 · T-33.8.12 wann gerollt wird (Quelltext), kein `smooth` · T-33.8.13 `feldZeigen()` wörtlich.
- **AK-33.9:** T-33.9.1 `viewport-fit=cover`, kein `maximum-scale` · T-33.9.2 `env()` an Leiste, Flussfahrt, Meldung · T-33.9.3 `#app` behält `max-width:980px`, Schutzregel als eigene Regel.
- **AK-33.10:** T-33.10.1 Tokens ohne `--fokus-*` und ohne `--tools-quer-zeile` · T-33.10.2 keine festen Werte im Abschnitt · T-33.10.3 `.taste:hover` im ersten `@media (hover:hover)`, nur Rand · T-33.10.4 gedrückt, globaler Fokusring · T-33.10.5 kein Markieren · T-33.10.6 Übergang über `--leiste-dauer`, aus bei weniger Bewegung · T-33.10.7 `--taste-h`: allgemein 64, mittel 72, Querformat 56, «flach» 48, Natel 56 · T-33.10.8 Design-Wächter grün · T-33.10.9 kein `!important`, Grenzen 72/104/260/440 nur in den Formeln.
- **AK-33.11:** T-33.11.1 Formeln wörtlich · T-33.11.2 `--sicht-h` mit `@supports` · T-33.11.3 Raster Kiosk und Zauberquadrat · T-33.11.4 Raster Uhr · T-33.11.5 Code-Zeile `grid-column:1` · T-33.11.6 Lage der Leiste, `:has(#app>` genau zweimal · T-33.11.7 gleiche Zahlen in Token und Raster · T-33.11.8 keine Klasse `leiste-seite`, die vier UI-Dateien nicht im Diff.
- **AK-33.12:** T-33.12.1 `keydown` wörtlich · T-33.12.2 kein Eingabefeld, kein positiver `tabindex`.
- **AK-33.13:** T-33.13.1 `leisteHtml(` nur in `playHtml` und `checkHtml` · T-33.13.2 Druck: `.leiste{display:none}`, kein Polster.
- **AK-33.14:** T-33.14.1 Fingerabdrücke grün, Konstanten nicht im Diff · T-33.14.2 Speicher-Tests grün, Version 3 · T-33.14.3 Wächter in `leiste.test.ts`.
- **AK-33.15:** T-33.15.1 Kommentar «Ticket 33: …» an jeder geänderten Zeile (Prüfung im Diff) · T-33.15.2 Zeilen, die wörtlich bleiben (siehe 7558322528).

## Browserprüfungen (B, Playwright, in der Sitzung)

Ablauf: Build von `main` und vom Zweig, beide auf eigenem Server; frischer Browserzustand je Fenstergrösse; Spiel über `window.__ZO_APP` (Station setzen, «start»), Prüfmodus über `#<Blatt-Code>`. Gemessen werden **alle Stationen** aller sechs Spiele (55) und 17 Blätter je Fenster.

- **B-33.1 Nichts verdeckt (AK-33.6):** Je Spiel und Grösse beim Start aktives Feld, «Hilfe» und «Prüfen» bzw. «Alles prüfen» sichtbar und nicht verdeckt; kein waagrechter Überlauf. iPhone quer: nach dem Rollen.
- **B-33.2 Jede Taste trifft sich selbst (AK-33.5, AK-33.10):** `elementFromPoint` in der Mitte jeder Taste und jedes Knopfs trifft ihn selbst; Tippen auf jede Ziffer schreibt sie ins aktive Feld, Löschen nimmt sie, → und ← wechseln; Masse gemäss AK-33.5, mindestens 48 px (iPhone hoch und iPads 56 px); keine Überlappung, nichts ausserhalb.
- **B-33.3 Raster und Drehen (AK-33.5):** iPad hoch Löschen doppelt breit über ← →; iPhone hoch ohne ←; quer mit ←. Drehen 820 × 1180 ↔ 1180 × 820, 390 × 844 ↔ 844 × 390, 820 × 1080 → 1180 × 700: dieselben DOM-Knoten, aktives Feld sichtbar.
- **B-33.4 `--leiste-h` und Polster (AK-33.7):** `--leiste-h` = `Math.ceil` der Höhe (±1 px); Polster und Rollrand breit `--leiste-h` + `--abstand-l`, seitlich `--abstand-l`. Sollhöhen: iPad hoch 270 bis 276, iPad quer 158, Desktop 138, iPhone hoch 236 bis 249, iPhone quer 143 px; seitlich und hohe Fenster nur messen.
- **B-33.5 Rollen (AK-33.8):** In 390 × 664, 820 × 1106, 1180 × 680, 1366 × 657, 1280 × 600, 844 × 390 und mit `reduced-motion`: Prüfen falsch, Hilfe (Feld sichtbar; Plitsch, wenn beides passt), gelöst (`scrollY` gleich), → und ← durch alle Felder (jedes sichtbar), Antippen rollt nicht; Prüfmodus mit → durch alle Felder und «Alles prüfen» (Chips und Plitsch sichtbar).
- **B-33.6 Fenster offen (AK-33.3):** Sterne-Fenster, Angebot und «Kopieren ging nicht»: `inert`; Klick auf eine Ziffer ändert nichts; danach wieder bedienbar.
- **B-33.7 Leuchten (AK-33.3):** Zauberquadrat gelöst: Klasse `ruhig`, Deckkraft 0,55; Tippen auf Ziffer, Löschen, «Hilfe», «Prüfen» zeigt sofort das Fenster, nichts ändert sich; `reduced-motion` ohne Übergang.
- **B-33.8 Druck (AK-33.13):** `emulateMedia print` in Spiel und Prüfmodus: Leiste weg, Polster 0. Papierblatt je Spiel (Z 2 und 3, U 1 und 3) als PDF A4: genau eine Seite, wie auf `main`.
- **B-33.9 Ohne Leiste pixelgleich (AK-33.13):** Startseite, Pfad, Papierblatt, Eltern, Code-Eingabe, Startseite nach einem Spiel, in 5 Grössen gegen `main`; Flussfahrt nach einem Spiel ohne Leiste, ohne Polster, `scrollHeight` = `innerHeight`.
- **B-33.10 Tastatur (AK-33.12):** Desktop, je Spiel ein Blatt (gleicher Code): dieselbe Tastenfolge ergibt dieselbe Folge von aktivem Feld und Inhalt wie `main`; Tab nie in der Leiste; Klick zeigt keinen Fokusring; Enter prüft.
- **B-33.11 ← nur am iPhone hoch weg (AK-33.5, AK-33.12).**
- **B-33.12 Querraster (AK-33.11):** 1180 × 820, 1180 × 746, 1024 × 768, 1366 × 768, 1280 × 720, 1440 × 900: Zauberquadrat 104 px (±0,5), Uhr 440 px (±1), kein Wert kleiner als auf `main`; Leiste bündig über der rechten Spalte (±2 px, auch mit Bildlaufleiste); Leiste überlappt die Bühne nicht; Code-Zeile nicht verdeckt; Mauer, Reihe, Puzzle, Prüfmodus über die ganze Breite.
- **B-33.13 Sicherheitsrand (AK-33.9):** `env()` lässt sich in Chromium nicht echt erzeugen; am Desktop wirkt es als 0. «Kopiert!» über der Leiste.
- **B-33.14 Kind-Sicht (AK-33.16):** schnelles Tippen (Spur gleich wie `main`), Doppeltipp (zwei Ziffern, Zoom 1), Abbruch und Wiedereinstieg fünfmal (Leiste und Höhe stabil), Barrierebaum (Gruppe nach Plitschs Status, Namen der Tasten).
- **B-33.15 Blatt-Code und QR (AK-33.14):** Code-Eingabe und `#<Code>` öffnen dieselben Aufgaben wie auf `main`; Leiste nur mit «Alles prüfen».
- **B-33.16 Zeitspanne:** 1180 × 820 und 1366 × 768: Leiste überlappt die Karte mit zwei Uhren nicht, bündig, Uhren so gross wie auf `main`.
- **B-33.17 iPhone Pro Max quer** 932 × 430 und 926 × 428: Leiste über die ganze Breite, flach (48 px), mit ←; Feld nach dem Rollen sichtbar; kein Überlauf.
- **B-33.18 Niedrige Laptop-Fenster** 1366 × 657 und 1280 × 600 (Kiosk, Uhr, Zauberquadrat, dazu Mauer, Reihe, Puzzle): nichts bleibt dauerhaft verdeckt; Zauberquadrat mindestens 72 px. Bleibt etwas verdeckt, ist das ein Befund an Dev (Grenze `min-height` des Blocks «Leiste seitlich» anheben).
- **B-33.19 (neu, Befund vom 16. Dezember 2026) Alles auf einen Blick am iPad:** 1180 × 820, 1180 × 740, 1180 × 700, 1180 × 680 (quer) sowie 820 × 1180 und 820 × 1080 (hoch), alle Stationen: `scrollHeight − innerHeight` ≤ 0, Aufgabe, Plitsch, «Hilfe», «Prüfen» und die Leiste ganz sichtbar; dazu im Prüfmodus (Ziel von Michael).

## Handprüfungen (H, offen)

- **H-33.1** Echtes iPad (hoch und quer) in Safari: Lage der Leiste beim Ein- und Ausblenden der Adressleiste und mit Tab-Leiste, Nachfedern am Seitenende, Abstand zum Home-Balken, Drehen mitten in einer Aufgabe, **ohne Scrollen alles auf einen Blick** (Befund von Michael).
- **H-33.2** Echtes iPhone (hoch und quer) in Safari: dasselbe, dazu schwebende Werkzeugleiste neuerer iOS-Fassungen.
- **H-33.3** iPhone quer: Kamera-Aussparung, weder Tasten noch Inhalt darunter.
- **H-33.4** Tastengrösse mit dem Kind: trifft es Löschen und → ohne Verwechslung mit ←?
- **H-33.5** Zauberquadrat-Leuchten mit dem Kind: fällt das Leuchten auf, stört das Tippen auf die gedimmte Leiste?
- **H-33.6** Wirkt die Leiste wie «die Tastatur», oder stört sie (iPad hoch, Mauer und Uhr)?
- **H-33.7** Echter Druck eines Blatts (je ein Spiel, auch Zauberquadrat 3c) auf A4: eine Seite, keine Leiste.
- **H-33.8** Doppeltipp und langer Druck am echten iPad: kein Zoom, kein Markieren, kein Kontextmenü.
- **H-33.9** iPad quer mit dem Kind: Findet es die Leiste in der rechten Spalte sofort (seit dem Bau auch bei Mauer und Puzzle, aber nicht bei der Reihe)?
- **H-33.10** iPad mitten in einer Aufgabe drehen: Sprung der Leiste stört nicht, aktives Feld bleibt sichtbar.

## Zuordnung

| AK | T | B | H |
|---|---|---|---|
| 33.1 | 1.1 bis 1.8 | 2, 14 | – |
| 33.2 | 2.1 bis 2.4 | 1, 3 | – |
| 33.3 | 3.1 bis 3.6 | 6, 7 | 5 |
| 33.4 | 4.1 bis 4.4 | 1 | 1, 2 |
| 33.5 | 5.1 bis 5.6, 10.7, 11.6 | 2, 3, 4, 11, 12, 17 | 4, 9, 10 |
| 33.6 | – | 1, 18, 19 | 1, 2 |
| 33.7 | 7.1 bis 7.4 | 4 | 1 |
| 33.8 | 8.1 bis 8.13 | 5, 18 | – |
| 33.9 | 9.1 bis 9.3 | 13 | 1, 2, 3 |
| 33.10 | 10.1 bis 10.9 | 2 | 4, 8 |
| 33.11 | 11.1 bis 11.8 | 12, 16, 17, 18 | 9, 10 |
| 33.12 | 12.1, 12.2 | 10, 11 | – |
| 33.13 | 13.1, 13.2 | 8, 9 | 7 |
| 33.14 | 14.1 bis 14.3 | 15 | – |
| 33.15 | 15.1, 15.2 | – | – |
| 33.16 | – | 14 | 4, 6, 8 |
| 33.17 | – (Prüfung im Diff) | – | – |
| 31.23 (Wortlaut) | 11.1 | 12 | – |

## Abweichungen im Bau (Stand 913807d, offen bis zur Abnahme)

Gemeldet von Dev (7773122605), begründet mit Michaels Befund vom 16. Dezember 2026. Sie widersprechen dem Wortlaut der Kriterien oben; ob sie gelten, entscheidet Michael.

1. **Mauer und Puzzle quer zweispaltig, Leiste rechts** (AK-33.5, AK-33.11; Entscheid vom 9. Dezember: über die ganze Breite). Die Liste steht als `QUER_ZWEISPALTIG = ["M", "H"]` in `ui.ts` und zusätzlich in den Selektoren von `style.css`.
2. **Code-Zeile quer:** bei Mauer, Puzzle, Kiosk und Zauberquadrat rechts unter Plitsch (AK-33.11 verlangt links), bei der Uhr links.
3. **Grössen variabel:** Zauberquadrat quer 72 bis 104 px (1180 × 700: 100, 1180 × 680: 93,3); Uhr und Zauberquadrat am Tablet hoch mit der Fensterhöhe kleiner (neuer Block `(orientation:portrait) and (min-width:601px) and (max-width:899px)`, Tokens `--zq-reserve-hoch`, `--uhr-reserve-hoch`). Dazu, im Bericht nicht genannt: `--uhr-reserve-quer` 240 px statt 210 px.
4. **Tasten der seitlichen Leiste bei der Zeitspanne** 52 px breit statt mindestens 56 px (AK-33.5, AK-33.10).
5. **Prüfmodus:** nicht alles auf einen Blick (Ziel vom 16. Dezember 2026); Vorschlag eigenes Ticket.

Zusätzlich im Diff: `:has(#app>` kommt dreimal vor (T-33.11.6: zweimal); die dritte Stelle ist die Druckregel.
