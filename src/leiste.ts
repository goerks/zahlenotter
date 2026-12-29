/* Ziffernleiste (Ticket 33): fest am unteren Rand, in allen Spielen und im Prüfmodus des Blatts.
   Ein HTML für alle Geräte, die Lage wählt nur CSS (grid-template-areas in style.css). Dazu eine reine Regel fürs Rollen:
   Welches Stück muss die Seite rollen, damit das aktive Feld (und danach Plitsch) nicht unter der Leiste liegt?
   Ohne Importe und ohne Zugriff auf den Browser, damit es ohne Browser prüfbar bleibt. */

export interface LeistenZustand {
  /** Ein Fenster ist offen (Sterne, Angebot, «Kopieren ging nicht»): Die Leiste ist gesperrt (inert). */
  gesperrt: boolean;
  /** Die Linien des Zauberquadrats leuchten: Die Leiste wird blasser, bleibt aber antippbar. */
  ruhig: boolean;
}

/** Gezeichnete Symbole (Detail-Design, Abschnitt 4): gleich gross auf jedem Gerät, Farbe aus der Taste. */
export const SYMBOLE = {
  loeschen: '<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M14 4h20a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H14L3 16z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><path d="M19.5 11.5l9 9M28.5 11.5l-9 9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  zurueck: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 16H6M14 7l-9 9 9 9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  vor: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 16h21M18 7l9 9-9 9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
} as const;

/** Ziffernfolge wie bisher: 1 … 9, 0 (Entscheid von Michael, 9.12.2026). */
export const ZIFFERN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

/** Eigene Taste statt einer Ziffer (Ticket 36, Otter-Sudoku): Wert (wie die Ziffer, gleiche Aktion), Inhalt als HTML (zum Beispiel
    SVG), Name zum Vorlesen; durch = durchgestrichen (Hilfe 2: das Zeichen gibt es hier schon), bleibt antippbar. */
export interface Taste { wert: number; inhalt: string; name: string; durch?: boolean }

/**
 * Die Leiste als HTML-Text. knoepfe ist der fertige HTML-Text der Knopfreihe (Werkzeug, Hilfe, Prüfen bzw. «Alles prüfen»)
 * und steht unverändert als letztes Kind in .knoepfe. Die Taste «Voriges Feld» ist immer im HTML; am iPhone hoch blendet
 * sie das CSS aus. Ticket 36: tasten (freiwillig) ersetzt die Ziffern 1 … 9, 0 durch eigene Tasten; die Leiste bekommt dann die
 * Klasse zeichen-N (N = Zahl der Tasten), das CSS setzt die Reihen. Ohne tasten entsteht genau das HTML wie vorher.
 */
export function leisteHtml(knoepfe: string, z: LeistenZustand, tasten?: readonly Taste[] | null): string {
  const art = tasten && tasten.length ? ` zeichen-${tasten.length}` : "";
  let h = `<div class="leiste${art}${z.ruhig ? " ruhig" : ""}" role="group" aria-label="Tasten zum Antworten"${z.gesperrt ? " inert" : ""}><div class="leiste-in">`;
  if (tasten && tasten.length) {
    for (const k of tasten) {
      h += `<button class="taste zeichen${k.durch ? " durch" : ""}" data-act="key" data-d="${k.wert}" aria-label="${k.name}${k.durch ? ", gibt es hier schon" : ""}">`;
      h += `<span class="taste-ziffer" aria-hidden="true">${k.wert}</span>${k.inhalt}</button>`;
    }
  } else for (const d of ZIFFERN) h += `<button class="taste" data-act="key" data-d="${d}">${d}</button>`;
  h += `<button class="taste aktion loeschen" data-act="back" aria-label="Löschen">${SYMBOLE.loeschen}</button>`;
  h += `<button class="taste aktion zurueck" data-act="prev" aria-label="Voriges Feld">${SYMBOLE.zurueck}</button>`;
  h += `<button class="taste aktion vor" data-act="next" aria-label="Nächstes Feld">${SYMBOLE.vor}</button>`;
  return h + `<div class="knoepfe">${knoepfe}</div></div></div>`;
}

/** Oben und unten eines Elements (wie DOMRect, Bildschirmkoordinaten). */
export interface Kante { top: number; bottom: number }
/** Ganzes Rechteck (passt zu DOMRect). */
export interface Rechteck extends Kante { left: number; right: number }
/** Sichtbarer Bereich eines Elements, senkrecht. */
export interface Bereich { oben: number; unten: number }
/** Ein Element, das ins Bild soll, mit seinem eigenen Bereich. */
export interface Ziel { kante: Kante; bereich: Bereich }

/**
 * Sichtbarer Bereich für ein Element: Überlappt es waagrecht mit der Leiste, endet er an der Oberkante der Leiste minus Abstand,
 * sonst am Fensterrand minus Abstand. Ohne Leiste (null) gilt der Fensterrand. So braucht es in der Oberfläche keinen Zweig
 * nach Lage: Liegt die Leiste über die ganze Breite, überlappt jedes Element; liegt sie rechts, nur die rechte Spalte.
 */
export function bereichFuer(el: Rechteck, leiste: Rechteck | null, fensterH: number, abstand: number): Bereich {
  const ueber = !!leiste && el.right > leiste.left && el.left < leiste.right;
  return { oben: 0, unten: (ueber && leiste ? leiste.top : fensterH) - abstand };
}

/** Weg, damit k ganz in b liegt; ist k höher als b, zählt die Oberkante. */
function wegFuer(k: Kante, b: Bereich): number {
  if (k.top < b.oben) return k.top - b.oben;
  if (k.bottom > b.unten) return Math.min(k.bottom - b.unten, k.top - b.oben);
  return 0;
}
const drin = (k: Kante, b: Bereich, dy: number): boolean => k.top - dy >= b.oben && k.bottom - dy <= b.unten;

/**
 * Weg fürs Rollen der Seite (positiv = nach unten rollen). Zuerst muss das Feld ganz in seinen Bereich, danach kommt der Zusatz
 * (Plitsch, Ergebnis), aber nur ganz und nur, wenn das Feld dabei in seinem Bereich bleibt. 0 = nichts tun.
 */
export function rollWeg(feld: Ziel | null, zusatz: Ziel | null): number {
  const d = feld ? wegFuer(feld.kante, feld.bereich) : 0;
  if (!zusatz) return d;
  const k = zusatz.kante;
  const d2 = wegFuer({ top: k.top - d, bottom: k.bottom - d }, zusatz.bereich);
  if (!d2) return d;
  const ganz = d + d2;
  if (feld && !drin(feld.kante, feld.bereich, ganz)) return d;
  return Number.isFinite(ganz) ? ganz : d;
}
