/* Pfeiltasten ↑ ↓ in allen Aufgaben (Ticket #24).
   Reine Wahl des Zielfelds nach Lage auf dem Bildschirm; die Oberfläche liest die Lage der offenen Felder
   (getBoundingClientRect) und gibt sie hier hinein. So gilt die Regel für jedes Spiel, auch für kommende. */

/** Ein offenes Feld (leer oder orange) mit Mittelpunkt und Höhe in Bildschirmpunkten */
export interface FeldLage<K = unknown> {
  key: K;
  x: number;
  y: number;
  h: number;
}

export type Senkrecht = "auf" | "ab";

/**
 * Nächstes offenes Feld oberhalb («auf») bzw. unterhalb («ab») des aktiven Felds (AK-24.1):
 * zuerst die senkrecht nächste Zeile, darin das waagrecht nächste Feld; bei Gleichstand (bis einen halben Punkt) das frühere in
 * der Liste (Reihenfolge auf der Seite, also links). Felder gelten als gleiche Zeile, wenn ihre Mitten weniger als eine halbe
 * Feldhöhe auseinanderliegen. Gibt es in der Richtung keines, kommt null zurück (das aktive Feld bleibt).
 */
export function feldSenkrecht<K>(felder: readonly FeldLage<K>[], aktiv: FeldLage<K>, richtung: Senkrecht): FeldLage<K> | null {
  const tol = aktiv.h / 2;
  const kandidaten = felder.filter((f) => f.key !== aktiv.key && (richtung === "auf" ? aktiv.y - f.y : f.y - aktiv.y) > tol);
  if (!kandidaten.length) return null;
  const naechsteZeile = Math.min(...kandidaten.map((f) => Math.abs(f.y - aktiv.y)));
  let best: FeldLage<K> | null = null;
  for (const f of kandidaten) {
    if (Math.abs(f.y - aktiv.y) - naechsteZeile > tol) continue;
    // Halber Punkt Spielraum: Rundungen beim Zeichnen sollen den Gleichstand (Mauer: zwei Steine) nicht kippen.
    if (best === null || Math.abs(f.x - aktiv.x) < Math.abs(best.x - aktiv.x) - 0.5) best = f;
  }
  return best;
}
