/* Zahlenotter – Register der Spiele (Ticket 20): eine Quelle für Name, Satz und Bild jedes Spiels.
   Nur Daten, kein DOM. Es stehen nur gebaute Spiele darin (Entscheid von Michael, 3. Dezember 2026);
   ein neues Spiel trägt seinen Eintrag an seinem Platz in der festen Reihenfolge ein:
   Mustermauer, Reihenpfad, Hunderter-Puzzle, Otter-Kiosk, Otter-Uhr, Zauberquadrat, Otter-Sudoku. */

export interface Spiel {
  /** Kürzel; bei Spielen mit Pfad der Aufgabentyp (TaskType) mit Stationen in STATIONS */
  id: string;
  /** Name, zum Beispiel «Mustermauer» */
  name: string;
  /** ein kurzer Satz unter dem Namen */
  satz: string;
  /** SVG als Text, Schmuck (aria-hidden); Farben nur über die Klassen linie, akzent, flaeche (CSS-Variablen) */
  bild: string;
  /** true: Stationen, Chip «Station k von n», Balken und «Pfad ansehen» */
  pfad: boolean;
  /** Stand, mit dem das Spiel dazukam (Mustermauer und Reihenpfad 1, Hunderter-Puzzle 2, …); für den Satz «Neu: …» */
  seit: number;
  /** Artikel für den Satz «Neu: das Hunderter-Puzzle!» */
  artikel: "der" | "die" | "das";
  /** Ticket 36, freiwillig: Darstellungen, die das Kind im Spiel wählen kann (der erste Wert gilt beim ersten Start);
      gemerkt in `anzeige` des Speichers. Otter-Sudoku: ["formen", "otter"]. */
  anzeigen?: readonly string[];
}

const BILD_MAUER =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="45" y="4" width="30" height="16" rx="4"/><rect x="30" y="24" width="30" height="16" rx="4"/><rect x="60" y="24" width="30" height="16" rx="4"/>' +
  '<rect x="15" y="44" width="30" height="16" rx="4"/><rect x="45" y="44" width="30" height="16" rx="4"/><rect x="75" y="44" width="30" height="16" rx="4"/></g></svg>';

const BILD_REIHE =
  '<svg class="spiel-bild" width="150" height="64" viewBox="0 0 150 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="4" y="30" width="26" height="26" rx="5"/><rect x="42" y="30" width="26" height="26" rx="5"/><rect x="80" y="30" width="26" height="26" rx="5"/><rect x="118" y="30" width="26" height="26" rx="5"/></g>' +
  '<g class="akzent" stroke-width="3" stroke-linecap="round"><path d="M17 24 Q30 6 55 24"/><path d="M55 24 Q68 6 93 24"/><path d="M93 24 Q106 6 131 24"/></g></svg>';

// Kreuzstück aus der Hundertertafel (Detail-Design Ticket 20): 34, 35, 45, 55 und ein gesuchtes Kästchen (orange gestrichelt)
const BILD_PUZZLE =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="30" y="4" width="18" height="18" rx="4"/><rect x="51" y="4" width="18" height="18" rx="4"/><rect x="51" y="24" width="18" height="18" rx="4"/>' +
  '<rect x="72" y="24" width="18" height="18" rx="4"/><rect x="51" y="44" width="18" height="18" rx="4"/></g>' +
  '<rect class="luecke" x="72" y="4" width="18" height="18" rx="4" stroke-width="3" stroke-dasharray="4 3"/>' +
  '<g class="ziffer" font-weight="800" font-size="10" text-anchor="middle"><text x="39" y="17">34</text><text x="60" y="17">35</text><text x="60" y="37">45</text><text x="60" y="57">55</text></g></svg>';

// Kiosk (Ticket 18): Markise oben, darunter drei Münzen verschiedener Grösse (eine mit Punktkranz wie die Franken)
const BILD_KIOSK =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true">' +
  '<path class="akzent" stroke-width="3" stroke-linecap="round" d="M8 10 H112 M8 10 Q15 20 22 10 Q29 20 36 10 Q43 20 50 10 Q57 20 64 10 Q71 20 78 10 Q85 20 92 10 Q99 20 106 10"/>' +
  '<g class="flaeche linie" stroke-width="3"><circle cx="34" cy="42" r="16"/><circle cx="66" cy="45" r="12"/><circle cx="91" cy="47" r="9"/></g>' +
  '<g class="linie" fill="none" stroke-width="2" stroke-dasharray="1.5 4" stroke-linecap="round"><circle cx="34" cy="42" r="11"/></g>' +
  '<g class="linie" fill="none" stroke-width="2"><circle cx="66" cy="45" r="8"/><circle cx="91" cy="47" r="5.5"/></g></svg>';

// Otter-Uhr (Ticket 19): Zifferblatt mit Strichen, kurzem und langem Zeiger (3 Uhr 45, der kurze Zeiger nahe der 4)
const BILD_UHR =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true">' +
  '<circle class="flaeche linie" cx="60" cy="32" r="28" stroke-width="3"/>' +
  '<g class="linie" stroke-width="3" stroke-linecap="round"><path d="M60 8 V13 M84 32 H79 M60 56 V51 M36 32 H41"/></g>' +
  '<g class="akzent" stroke-width="3.5" stroke-linecap="round"><path d="M60 32 L76 39"/></g>' +
  '<g class="linie" stroke-width="2.5" stroke-linecap="round"><path d="M60 32 H40"/></g></svg>';

// Zauberquadrat (Ticket 31): 3 × 3 Kästchen 8 1 6 / 3 5 · / 4 9 2, ein gesuchtes Kästchen (orange gestrichelt), drei Funkelsterne
const BILD_ZAUBER =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="31" y="2" width="18" height="18" rx="4"/><rect x="51" y="2" width="18" height="18" rx="4"/><rect x="71" y="2" width="18" height="18" rx="4"/>' +
  '<rect x="31" y="22" width="18" height="18" rx="4"/><rect x="51" y="22" width="18" height="18" rx="4"/>' +
  '<rect x="31" y="42" width="18" height="18" rx="4"/><rect x="51" y="42" width="18" height="18" rx="4"/><rect x="71" y="42" width="18" height="18" rx="4"/></g>' +
  '<rect class="luecke" x="71" y="22" width="18" height="18" rx="4" stroke-width="3" stroke-dasharray="4 3"/>' +
  '<g class="ziffer" font-weight="800" font-size="10" text-anchor="middle"><text x="40" y="15">8</text><text x="60" y="15">1</text><text x="80" y="15">6</text>' +
  '<text x="40" y="35">3</text><text x="60" y="35">5</text><text x="40" y="55">4</text><text x="60" y="55">9</text><text x="80" y="55">2</text></g>' +
  '<path class="akzent" stroke-width="1.6" stroke-linejoin="round" d="M104 6 Q104 14 112 14 Q104 14 104 22 Q104 14 96 14 Q104 14 104 6Z M102 41 Q102 46 107 46 Q102 46 102 51 Q102 46 97 46 Q102 46 102 41Z M16 45 Q16 50 21 50 Q16 50 16 55 Q16 50 11 50 Q16 50 16 45Z"/></svg>';

// Otter-Sudoku (Ticket 36): 4 × 4 Kästchen, oben Kreis, Dreieck, Quadrat, unten rechts ein Kreuz, ein gesuchtes Feld (orange
// gestrichelt), rechts daneben ein kleiner Fisch als Hinweis auf die Otter-Bilder
const BILD_SUDOKU =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><g class="flaeche linie" stroke-width="2">' +
  '<rect x="18" y="4" width="13" height="13" rx="3"/><rect x="32" y="4" width="13" height="13" rx="3"/><rect x="46" y="4" width="13" height="13" rx="3"/><rect x="60" y="4" width="13" height="13" rx="3"/>' +
  '<rect x="18" y="18" width="13" height="13" rx="3"/><rect x="32" y="18" width="13" height="13" rx="3"/><rect x="60" y="18" width="13" height="13" rx="3"/>' +
  '<rect x="18" y="32" width="13" height="13" rx="3"/><rect x="32" y="32" width="13" height="13" rx="3"/><rect x="46" y="32" width="13" height="13" rx="3"/><rect x="60" y="32" width="13" height="13" rx="3"/>' +
  '<rect x="18" y="46" width="13" height="13" rx="3"/><rect x="32" y="46" width="13" height="13" rx="3"/><rect x="46" y="46" width="13" height="13" rx="3"/><rect x="60" y="46" width="13" height="13" rx="3"/></g>' +
  '<rect class="luecke" x="46" y="18" width="13" height="13" rx="3" stroke-width="2.5" stroke-dasharray="3 2"/>' +
  '<g class="akzent" stroke-width="2" stroke-linejoin="round"><circle cx="24.5" cy="10.5" r="4"/><path d="M38.5 6.5 L43 14.5 H34 Z"/><rect x="48.5" y="6.5" width="8" height="8"/><path d="M63 49 L70 56 M70 49 L63 56" stroke-linecap="round"/></g>' +
  '<path class="akzent" stroke-width="2" stroke-linejoin="round" d="M84 32 Q92 24 102 29 L110 24 L108 32 L110 40 L102 35 Q92 40 84 32 Z"/></svg>';

export const SPIELE: readonly Spiel[] = [
  { id: "M", name: "Mustermauer", satz: "Oben steht die Summe von unten.", bild: BILD_MAUER, pfad: true, seit: 1, artikel: "die" },
  { id: "R", name: "Reihenpfad", satz: "Finde den nächsten Schritt.", bild: BILD_REIHE, pfad: true, seit: 1, artikel: "der" },
  { id: "H", name: "Hunderter-Puzzle", satz: "Rechts 1 mehr, unten 10 mehr.", bild: BILD_PUZZLE, pfad: true, seit: 2, artikel: "das" },
  { id: "K", name: "Otter-Kiosk", satz: "Zähle Franken und Rappen.", bild: BILD_KIOSK, pfad: true, seit: 3, artikel: "der" },
  { id: "U", name: "Otter-Uhr", satz: "Lies die Zeit auf der Uhr.", bild: BILD_UHR, pfad: true, seit: 4, artikel: "die" },
  { id: "Z", name: "Zauberquadrat", satz: "Jede Linie gibt gleich viel.", bild: BILD_ZAUBER, pfad: true, seit: 5, artikel: "das" },
  { id: "S", name: "Otter-Sudoku", satz: "Jedes Zeichen einmal pro Reihe.", bild: BILD_SUDOKU, pfad: true, seit: 6, artikel: "das", anzeigen: ["formen", "otter"] },
];
/** Höchster Stand im Register: ein neues Kind kennt alle Spiele (kein Satz «Neu: …») */
export const NEUESTER_STAND: number = Math.max(...SPIELE.map((s) => s.seit));
/** Kürzel der Spiele mit Pfad in der Reihenfolge des Registers (Elternseite, Fehlertabelle) */
export const PFAD_SPIELE: readonly string[] = SPIELE.filter((s) => s.pfad).map((s) => s.id);

/** Name eines Spiels über sein Kürzel; unbekannt ergibt das Kürzel selbst */
export const spielName = (id: string): string => SPIELE.find((s) => s.id === id)?.name ?? id;
