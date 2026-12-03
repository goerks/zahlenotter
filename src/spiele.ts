/* Zahlenotter – Register der Spiele (Ticket 20): eine Quelle für Name, Satz und Bild jedes Spiels.
   Nur Daten, kein DOM. Es stehen nur gebaute Spiele darin (Entscheid von Michael, 3. Dezember 2026);
   ein neues Spiel trägt seinen Eintrag an seinem Platz in der festen Reihenfolge ein:
   Mustermauer, Reihenpfad, Hunderter-Puzzle, Otter-Kiosk, Otter-Uhr. */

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
}

const BILD_MAUER =
  '<svg class="spiel-bild" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="45" y="4" width="30" height="16" rx="4"/><rect x="30" y="24" width="30" height="16" rx="4"/><rect x="60" y="24" width="30" height="16" rx="4"/>' +
  '<rect x="15" y="44" width="30" height="16" rx="4"/><rect x="45" y="44" width="30" height="16" rx="4"/><rect x="75" y="44" width="30" height="16" rx="4"/></g></svg>';

const BILD_REIHE =
  '<svg class="spiel-bild" width="150" height="64" viewBox="0 0 150 64" aria-hidden="true"><g class="flaeche linie" stroke-width="3">' +
  '<rect x="4" y="30" width="26" height="26" rx="5"/><rect x="42" y="30" width="26" height="26" rx="5"/><rect x="80" y="30" width="26" height="26" rx="5"/><rect x="118" y="30" width="26" height="26" rx="5"/></g>' +
  '<g class="akzent" stroke-width="3" stroke-linecap="round"><path d="M17 24 Q30 6 55 24"/><path d="M55 24 Q68 6 93 24"/><path d="M93 24 Q106 6 131 24"/></g></svg>';

export const SPIELE: readonly Spiel[] = [
  { id: "M", name: "Mustermauer", satz: "Oben steht die Summe von unten.", bild: BILD_MAUER, pfad: true },
  { id: "R", name: "Reihenpfad", satz: "Finde den nächsten Schritt.", bild: BILD_REIHE, pfad: true },
];

/** Name eines Spiels über sein Kürzel; unbekannt ergibt das Kürzel selbst */
export const spielName = (id: string): string => SPIELE.find((s) => s.id === id)?.name ?? id;
