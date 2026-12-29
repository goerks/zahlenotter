/* Zahlenotter – Zauberquadrat (Ticket 31): reine Logik ohne Oberfläche.
   3×3-Gitter, jede Linie (3 Reihen, 3 Spalten, 2 Diagonalen) hat dieselbe Summe. Das Kind füllt die Lücken über
   «Linie mit genau einer Lücke». Eine Aufgabe ist Typ Z + Station + Seed. Index 0 der Aufgabe ist das Schild
   (Zaubersumme), 1 bis 9 die Felder in Lesereihenfolge. Dieses Modul importiert aus logic.ts nur Typen und bekommt den
   Zufall als Argument (kein Kreis beim Laden), wie kiosk.ts und uhr.ts. */
import type { ErrorKind, HintResult, Rng, SpielLogik, Task } from "./logic";

// ---------- Linien ----------
/** Die 8 Linien in Feldern 0 bis 8 (Lage im Gitter): Reihen oben nach unten, Spalten links nach rechts, ↘, ↙ */
export const LINIEN: readonly (readonly number[])[] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** Dieselben Linien als Index der Aufgabe (1 bis 9; 0 ist das Schild) */
export const LINIEN_T: readonly (readonly number[])[] = LINIEN.map((l) => l.map((i) => i + 1));
/** Ist die Linie k eine Diagonale? */
export const istDiagonale = (k: number): boolean => k >= 6;

/** Quadrat aus Mitte c und Abständen a, b (Zaubersumme 3c), in Lesereihenfolge. Jedes 3×3-Zauberquadrat hat diese Form. */
export function quadrat(c: number, a: number, b: number): number[] {
  return [c - b, c + a + b, c - a, c - a + b, c, c + a - b, c + a, c - a - b, c + b];
}
/** Sind alle 9 Zahlen verschieden? (a ≠ 0, b ≠ 0, |a| ≠ |b|, |a| ≠ 2|b|, |b| ≠ 2|a|) */
export function verschieden(a: number, b: number): boolean {
  const x = Math.abs(a), y = Math.abs(b);
  return x !== 0 && y !== 0 && x !== y && x !== 2 * y && y !== 2 * x;
}

// ---------- Stationen ----------
export type ZauberRaum = "loshu" | "20" | "zehner" | "99";
export interface ZauberDims { raum: ZauberRaum; luecken: 2 | 4; reihenfolge: "sofort" | "noetig"; summe: "gegeben" | "finden" }
/** Stellschrauben je Station (technischer Entwurf, Abschnitt 1). Standard-Stationen 2c und 3c (für immer fest). */
export const ZAUBER_DIMS: Record<string, ZauberDims> = {
  "2a": { raum: "loshu", luecken: 2, reihenfolge: "sofort", summe: "gegeben" },
  "2b": { raum: "20", luecken: 2, reihenfolge: "sofort", summe: "gegeben" },
  "2c": { raum: "20", luecken: 4, reihenfolge: "sofort", summe: "gegeben" },
  "2d": { raum: "20", luecken: 4, reihenfolge: "noetig", summe: "gegeben" },
  "3a": { raum: "zehner", luecken: 4, reihenfolge: "noetig", summe: "gegeben" },
  "3b": { raum: "99", luecken: 4, reihenfolge: "noetig", summe: "gegeben" },
  "3c": { raum: "99", luecken: 4, reihenfolge: "noetig", summe: "finden" },
};
/** Zahlenraum: kleinste und grösste Zahl vor dem Faktor (3a: Lo-Shu mal 10, also 10 bis 90) */
const RAUM: Record<ZauberRaum, { lo: number; hi: number; f: number; etikett: number }> = {
  loshu: { lo: 1, hi: 9, f: 1, etikett: 9 },
  "20": { lo: 1, hi: 20, f: 1, etikett: 20 },
  zehner: { lo: 1, hi: 9, f: 10, etikett: 90 },
  "99": { lo: 1, hi: 99, f: 1, etikett: 99 },
};

// ---------- Listen (einmal berechnet, fest geordnet: c, dann a, dann b aufsteigend) ----------
const packe = (c: number, a: number, b: number): number => (c << 16) | ((a + 128) << 8) | (b + 128);
const entpacke = (p: number): [number, number, number] => [p >> 16, ((p >> 8) & 255) - 128, (p & 255) - 128];
const qCache = new Map<ZauberRaum, Int32Array>();
/** Alle gültigen Quadrate eines Zahlenraums als gepackte (c, a, b) */
export function quadratListe(raum: ZauberRaum): Int32Array {
  let l = qCache.get(raum);
  if (l) return l;
  const { lo, hi } = RAUM[raum];
  const out: number[] = [];
  for (let c = lo; c <= hi; c++) {
    const d = Math.min(c - lo, hi - c); // |a| + |b| ≤ Abstand zum Rand
    for (let a = -d; a <= d; a++) {
      const r = d - Math.abs(a);
      for (let b = -r; b <= r; b++) if (verschieden(a, b)) out.push(packe(c, a, b));
    }
  }
  l = Int32Array.from(out);
  qCache.set(raum, l);
  return l;
}
/** Quadrat k der Liste als 9 Zahlen (mit dem Faktor des Zahlenraums) */
export function quadratAus(raum: ZauberRaum, k: number): number[] {
  const [c, a, b] = entpacke(quadratListe(raum)[k]);
  const f = RAUM[raum].f;
  return quadrat(c, a, b).map((v) => v * f);
}

// ---------- Muster der Lücken (hängen nur von der Lage ab, nicht von den Zahlen) ----------
/** Ausbreiten über die Linien: eine Linie mit genau einer unbekannten Stelle ergibt diese. true = alles bekannt */
export function ausbreiten(unbekannt: Set<number>): boolean {
  let neu = true;
  while (neu) {
    neu = false;
    for (const l of LINIEN) { const u = l.filter((i) => unbekannt.has(i)); if (u.length === 1) { unbekannt.delete(u[0]); neu = true; } }
  }
  return unbekannt.size === 0;
}
/** Ist jede Lücke schon am Anfang die einzige Lücke einer ihrer Linien? */
export const sofortLoesbar = (luecken: readonly number[]): boolean =>
  luecken.every((g) => LINIEN.some((l) => l.includes(g) && l.filter((i) => luecken.includes(i)).length === 1));
export const volleLinien = (luecken: readonly number[]): number => LINIEN.filter((l) => l.every((i) => !luecken.includes(i))).length;
function kombis(n: number, k: number): number[][] {
  const out: number[][] = [];
  const rec = (s: number, acc: number[]) => {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let i = s; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}
const mCache = new Map<string, number[][]>();
/** Gültige Muster (Lücken in Feldern 0 bis 8) einer Station, fest geordnet */
export function musterListe(station: string): number[][] {
  let m = mCache.get(station);
  if (m) return m;
  const d = ZAUBER_DIMS[station];
  m = kombis(9, d.luecken).filter((g) => {
    if (d.summe === "finden" && volleLinien(g) < 1) return false;
    if (!ausbreiten(new Set(g))) return false;
    return d.reihenfolge === "sofort" ? sofortLoesbar(g) : !sofortLoesbar(g);
  });
  mCache.set(station, m);
  return m;
}

// ---------- Aufgabe ----------
export interface ZauberHilfe {
  /** Linie der Hilfe 1 und 2 (Index in LINIEN), null = keine */
  linie: number | null;
  /** gesuchtes Feld der Linie (Index der Aufgabe; 0 = Schild in 3c) */
  ziel: number | null;
  /** Hilfe 2: Rechenkarte zur Linie */
  karte: boolean;
  /** Rechenkarte in dieser Aufgabe schon bezahlt (ab Klasse 3, einmal je Aufgabe) */
  karteBezahlt: boolean;
}
export interface ZauberAufgabe {
  /** Zaubersumme steht im Schild (2a bis 3b); false = das Kind findet sie (3c) */
  summeGegeben: boolean;
  hilfe: ZauberHilfe;
}
const leereHilfe = (): ZauberHilfe => ({ linie: null, ziel: null, karte: false, karteBezahlt: false });

/** Genau zwei Züge aus dem Zufall: Quadrat, dann Muster. Kein Verwerfen. */
export function genZauber(rng: Rng, station: string): { sol: number[]; given: boolean[]; zauber: ZauberAufgabe } {
  const d = ZAUBER_DIMS[station];
  const qs = quadratListe(d.raum), ms = musterListe(station);
  if (!qs.length || !ms.length) throw new Error("Zauberquadrat-Generator: leere Liste (" + station + ")");
  const q = quadratAus(d.raum, Math.floor(rng() * qs.length));
  const m = ms[Math.floor(rng() * ms.length)];
  const summe = q[0] + q[1] + q[2];
  const gegeben = d.summe === "gegeben";
  return { sol: [summe, ...q], given: [gegeben, ...q.map((_, k) => !m.includes(k))], zauber: { summeGegeben: gegeben, hilfe: leereHilfe() } };
}

/** Löser: rechnet nur mit den gegebenen Zahlen (zuerst die Summe aus einer vollen Linie, dann über die Linien). */
export function loeseZauber(t: Pick<Task, "sol" | "given">): number[] | null {
  const v: (number | null)[] = t.sol.map((x, i) => (t.given[i] ? x : null));
  if (v[0] == null) {
    const l = LINIEN_T.find((l) => l.every((i) => v[i] != null));
    if (!l) return null;
    v[0] = l.reduce((a, i) => a + (v[i] as number), 0);
  }
  const S = v[0] as number;
  let neu = true;
  while (neu) {
    neu = false;
    for (const l of LINIEN_T) {
      const u = l.filter((i) => v[i] == null);
      if (u.length === 1) { v[u[0]] = S - l.reduce((a, i) => a + (v[i] ?? 0), 0); neu = true; }
    }
  }
  return v.every((x) => x != null) ? (v as number[]) : null;
}

/** Etiketten (wie überall nicht gespeichert) */
export function tagsOfZauber(t: Pick<Task, "sol" | "given" | "station">): string[] {
  const d = ZAUBER_DIMS[t.station];
  const tags = ["luecken-" + d.luecken, d.reihenfolge === "sofort" ? "sofort" : "reihenfolge", d.summe === "gegeben" ? "summe-gegeben" : "summe-finden", "zahlenraum-" + RAUM[d.raum].etikett];
  if (d.raum === "zehner") tags.push("zehnerzahlen");
  const f = t.sol.slice(1);
  if (LINIEN.some((l) => l.reduce((a, i) => a + (f[i] % 10), 0) >= 10)) tags.push("zehneruebergang");
  const luecken = f.map((_, k) => k).filter((k) => !t.given[k + 1]);
  const diag = luecken.some((g) => {
    const wege = LINIEN.map((l, k) => (l.includes(g) && l.filter((i) => luecken.includes(i)).length === 1 ? k : -1)).filter((k) => k >= 0);
    return wege.length > 0 && wege.every(istDiagonale);
  });
  if (diag) tags.push("diagonale");
  return tags;
}

// ---------- Eingabe und Prüfen ----------
const Z = (t: Task): ZauberAufgabe => t.zauber as ZauberAufgabe;
/** Felder höchstens 2 Ziffern, das Schild in 3c höchstens 3 */
export const maxStellen = (_t: Task, i: number): number => (i === 0 ? 3 : 2);
/** sicher = gegeben oder grün */
export const sicher = (t: Pick<Task, "given" | "st">, i: number): boolean => t.given[i] || t.st[i] === "ok";
const offen = (t: Task, i: number): boolean => !t.given[i] && t.st[i] !== "ok";
/** Wert eines Felds: die sichere Zahl, sonst die Eingabe des Kindes (leer = null) */
const wert = (t: Task, i: number): number | null => (sicher(t, i) ? t.sol[i] : t.val[i] === "" ? null : Number(t.val[i]));

/** Vor dem Prüfen: «leerSchild» in 3c, solange das Schild offen ist und etwas leer ist, sonst «leer» */
export function vorpruefung(t: Task): string | null {
  const leer = t.sol.some((_, i) => offen(t, i) && t.val[i] === "");
  if (!leer) return null;
  return !t.given[0] && t.st[0] !== "ok" ? "leerSchild" : "leer";
}

export interface FolgeAnalyse {
  /** orange Felder, die nicht als Folgefehler gelten (aufsteigend: Schild, dann F1 bis F9) */
  ursachen: number[];
  folge: number[];
  /** je Feld die Ursache seiner Gruppe (−1 = nicht orange) */
  gruppe: number[];
  /** erklärbares Feld → orange Bezugsfelder (0 = oranges Schild) */
  erklaert: Map<number, number[]>;
}
/** Folgefehler-Regel (Architekt: «Klärungen vor dem Bau», 8. Dezember 2026), angewendet nach dem Färben. */
export function folgeAnalyse(t: Task): FolgeAnalyse {
  const bad = t.st.map((s, i) => (s === "bad" ? i : -1)).filter((i) => i >= 0);
  const sBad = t.st[0] === "bad";
  const sw = wert(t, 0) ?? t.sol[0];
  // 1. erklärbar: eine Linie durch i, deren andere Felder voll sind, mit einem orangen Feld (oder oranges Schild), die mit S_w aufgeht
  const erklaert = new Map<number, number[]>();
  for (const i of bad) {
    if (i === 0) continue;
    const nb = new Set<number>();
    for (const l of LINIEN_T) {
      if (!l.includes(i)) continue;
      const andere = l.filter((j) => j !== i);
      if (andere.some((j) => wert(t, j) == null)) continue;
      const orange = andere.filter((j) => t.st[j] === "bad");
      if (!orange.length && !sBad) continue;
      if (wert(t, i) !== sw - andere.reduce((a, j) => a + (wert(t, j) as number), 0)) continue;
      orange.forEach((j) => nb.add(j));
      if (sBad) nb.add(0);
    }
    if (nb.size) erklaert.set(i, [...nb]);
  }
  // 2. Gruppen: über Bezugsfelder verbunden, auch über mehrere Schritte
  const p = new Map<number, number>(bad.map((i) => [i, i]));
  const wurzel = (x: number): number => { let r = x; while (p.get(r) !== r) r = p.get(r) as number; return r; };
  for (const [i, nb] of erklaert) for (const j of nb) p.set(wurzel(i), wurzel(j));
  const gruppen = new Map<number, number[]>();
  for (const i of bad) { const r = wurzel(i); gruppen.set(r, [...(gruppen.get(r) || []), i]); }
  // 3. Ursachen: nicht erklärbar (das Schild immer); eine Gruppe ohne Ursache bekommt genau eine: das erste prüfbare Feld, sonst das erste
  const ursachen: number[] = [];
  const gruppe = new Array(t.sol.length).fill(-1);
  for (const g of gruppen.values()) {
    g.sort((a, b) => a - b);
    let u = g.filter((i) => i === 0 || !erklaert.has(i));
    if (!u.length) {
      const pruefbar = g.filter((i) => LINIEN_T.some((l) => l.includes(i) && l.every((j) => j === i || sicher(t, j))));
      u = [pruefbar[0] ?? g[0]];
    }
    ursachen.push(...u);
    for (const i of g) gruppe[i] = u[0];
  }
  ursachen.sort((a, b) => a - b);
  return { ursachen, folge: bad.filter((i) => !ursachen.includes(i)), gruppe, erklaert };
}
/** Haken für checkTask: die Folgefehler (orange, zählen nicht als Fehler) */
export const folgefehler = (t: Task): readonly number[] => folgeAnalyse(t).folge;
/** Haken für die Oberfläche: nach «falsch» wird die erste Ursache aktiv (in 3c bei falschem Schild das Schild) */
export const fokusNachFehler = (t: Task): number | null => folgeAnalyse(t).ursachen[0] ?? null;

export interface ZauberBefund {
  key: "schild" | "folge" | "folgeAllgemein" | "summe" | "zehner" | "knapp" | "dreher" | "sonst";
  /** Feld im Fokus (erste Ursache) */
  feld: number | null;
  /** Folgefehler, der im Satz genannt wird («Die 15 passt zu deiner 5.») */
  folgeFeld?: number;
}
/** Satz nach «falsch» richtet sich nach der ersten Ursache: Schild → Folgefehler → Summe statt Lücke → Zehner → knapp → Dreher → sonst */
export function zauberBefund(t: Task, standard: (ans: number, sol: number) => ErrorKind): ZauberBefund {
  const a = folgeAnalyse(t);
  const u = a.ursachen[0];
  if (u == null) return { key: "sonst", feld: null };
  if (u === 0) return { key: "schild", feld: 0 };
  const ff = a.folge.filter((i) => a.gruppe[i] === u && (a.erklaert.get(i) || []).includes(u));
  if (ff.length) {
    // allgemeiner Satz, wenn eine der beiden Zahlen in einem weiteren orangen Feld steht (gegebene und grüne zählen nicht)
    const orange = t.st.map((s, i) => (s === "bad" ? Number(t.val[i]) : null)).filter((v) => v != null);
    const zweimal = (v: number) => orange.filter((x) => x === v).length > 1;
    const k = ff.find((i) => !zweimal(Number(t.val[i])));
    if (zweimal(Number(t.val[u])) || k == null) return { key: "folgeAllgemein", feld: u };
    return { key: "folge", feld: u, folgeFeld: k };
  }
  const v = Number(t.val[u]), S = t.sol[0];
  const summeZweier = LINIEN_T.some((l) => {
    if (!l.includes(u)) return false;
    const andere = l.filter((j) => j !== u);
    return andere.every((j) => sicher(t, j)) && andere.reduce((s, j) => s + t.sol[j], 0) === v;
  });
  if (v === S || summeZweier) return { key: "summe", feld: u };
  const art = standard(v, t.sol[u]);
  // «doppelt» (Ticket 36) liefert classifyError nie; die Abfrage ist nur für den Typ da, das Verhalten bleibt gleich
  return { key: art === "andere" || art === "doppelt" ? "sonst" : art, feld: u };
}

/** Gleiche Einteilung wie classifyError in logic.ts (hier ohne Import, damit zauber.ts aus logic.ts nur Typen holt;
    ein Test hält beide gleich) */
export function fehlerEinteilung(ans: number, sol: number): ErrorKind {
  const d = Math.abs(ans - sol);
  if (d !== 0 && d % 10 === 0) return "zehner";
  if (d === 1) return "knapp";
  if (String(ans).split("").reverse().join("") === String(sol) && ans !== sol) return "dreher";
  return "andere";
}

// ---------- Hilfen ----------
/** unbekannt = nicht gegeben und nicht grün (getippte, noch nicht geprüfte Zahlen zählen nicht) */
const unbekannt = (t: Task, i: number): boolean => !sicher(t, i);
/** Linien (Index in LINIEN) mit genau einem unbekannten Feld, das genau i ist (nur bei bekannter Summe sinnvoll) */
const linienMitLuecke = (t: Task, i: number): number[] =>
  LINIEN_T.map((l, k) => (l.includes(i) && l.filter((j) => unbekannt(t, j)).length === 1 ? k : -1)).filter((k) => k >= 0);
/** Passt die gespeicherte Linie noch? (Schild: Linie voll und Schild unbekannt; Feld: genau dieses Feld fehlt) */
export function linieGilt(t: Task): boolean {
  const h = Z(t).hilfe;
  if (h.linie == null || h.ziel == null || !unbekannt(t, h.ziel)) return false;
  const l = LINIEN_T[h.linie];
  if (h.ziel === 0) return l.every((j) => sicher(t, j));
  return unbekannt(t, 0) ? false : l.filter((j) => unbekannt(t, j)).length === 1 && l.includes(h.ziel);
}
/** Wahl der Linie für Hilfe 1 (technischer Entwurf, Abschnitt 4) */
export function waehleLinie(t: Task, aktiv: number | null): { linie: number; ziel: number; durchAktiv: boolean } | null {
  if (unbekannt(t, 0)) {
    const k = LINIEN_T.findIndex((l) => l.every((j) => sicher(t, j)));
    return k < 0 ? null : { linie: k, ziel: 0, durchAktiv: true };
  }
  if (aktiv != null && aktiv > 0 && unbekannt(t, aktiv)) {
    const l = linienMitLuecke(t, aktiv);
    if (l.length) return { linie: l[0], ziel: aktiv, durchAktiv: true };
  }
  // die Lücke, die in Lesereihenfolge als nächste nach dem gewählten Feld kommt; leere vor getippten
  const kandidaten = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => unbekannt(t, i) && linienMitLuecke(t, i).length > 0);
  if (!kandidaten.length) return null;
  const start = aktiv ?? 0;
  const ordnung = (i: number) => (t.val[i] === "" ? 0 : 100) + ((i - start + 9) % 9 || 9);
  const ziel = kandidaten.slice().sort((a, b) => ordnung(a) - ordnung(b))[0];
  return { linie: linienMitLuecke(t, ziel)[0], ziel, durchAktiv: aktiv == null || aktiv === 0 || !unbekannt(t, aktiv) };
}
/** Rechenkarte zur Linie in ihrer Reihenfolge: «8 + ? + 6 = 15», für das Schild «4 + 9 + 2 = ?» (Teile: Zahl oder null für «?») */
export function karteTeile(t: Task): { zahlen: (number | null)[]; summe: number | null } | null {
  const h = Z(t).hilfe;
  if (!linieGilt(t)) return null;
  const l = LINIEN_T[h.linie as number];
  if (h.ziel === 0) return { zahlen: l.map((j) => t.sol[j]), summe: null };
  return { zahlen: l.map((j) => (j === h.ziel ? null : t.sol[j])), summe: t.sol[0] };
}
/** Kosten der Rechenkarte: Klasse 2 gratis, ab Klasse 3 1 Hilfepunkt einmal je Aufgabe */
const karteKosten = (t: Task): 0 | 1 => (t.level >= 3 && !Z(t).hilfe.karteBezahlt ? 1 : 0);
export const HILFE_STUFEN = 2;

/** Hilfe der Stufe t.hintStage (Stufe 3 «Aufdecken» macht applyHint wie bei allen Spielen); null = übersprungen */
export function zauberHilfe(t: Task, aktiv?: number | null): HintResult | null {
  const h = Z(t).hilfe;
  if (t.hintStage === 0) {
    const w = waehleLinie(t, aktiv ?? null);
    if (!w) return null;
    h.linie = w.linie; h.ziel = w.ziel; h.karte = false;
    if (w.ziel === 0) return { cell: 0, text: "Diese Linie ist voll. Zähl sie zusammen." };
    return { cell: w.ziel, text: w.durchAktiv ? "Schau hier: Da fehlt nur 1 Zahl." : "Hier geht es noch nicht. Fang da an: Da fehlt nur 1 Zahl." };
  }
  if (!linieGilt(t)) {
    const w = waehleLinie(t, aktiv ?? null);
    if (!w) return null;
    h.linie = w.linie; h.ziel = w.ziel;
  }
  const k = karteKosten(t);
  if (k) { t.hintsUsed += 1; h.karteBezahlt = true; }
  h.karte = true;
  const teile = karteTeile(t);
  if (!teile) return null;
  if (teile.summe == null) return { cell: 0, text: `${teile.zahlen.join(" + ")}. Wie viel gibt das zusammen?` };
  const bekannt = teile.zahlen.filter((z): z is number => z != null);
  return { cell: h.ziel, text: `${bekannt[0]} und ${bekannt[1]} sind schon da. Wie viel fehlt bis ${teile.summe}?` };
}
/** Schild am Hilfe-Knopf: Kosten der nächsten Stufe (Stufe 1 gratis, Stufe 2 Rechenkarte, danach «Aufdecken» 1 Hilfepunkt) */
export function hilfeKosten(t: Task): 0 | 1 {
  if (t.hintStage === 0) return 0;
  if (t.hintStage === 1) return karteKosten(t);
  return 1;
}
/** Sind Linie bzw. Rechenkarte gerade zu sehen? */
export const linieSichtbar = (t: Task): boolean => linieGilt(t);
export const karteSichtbar = (t: Task): boolean => Z(t).hilfe.karte && linieGilt(t);

/** Schlüssel der sichtbaren Aufgabe: Standard (Summe und Zahlen in ihrer Lage, Regel aus Ticket 28), darum kein eigener */
export const ZAUBER_LOGIK: SpielLogik = {
  blattAnzahl: 6,
  erzeuge: (rng, station) => genZauber(rng, station),
  etiketten: (t) => tagsOfZauber(t),
  maxStellen,
  vorpruefung,
  befund: (t) => zauberBefund(t, fehlerEinteilung).key,
  hilfe: zauberHilfe,
  // Nach «Aufdecken» schliessen Linie und Rechenkarte, wie bei jeder neuen Aktion; die bezahlte Karte bleibt bezahlt
  aufgedeckt: (t) => { const h = Z(t).hilfe; h.linie = null; h.ziel = null; h.karte = false; },
  hilfeStufen: HILFE_STUFEN,
  hilfeKosten,
  folgefehler,
  fokusNachFehler,
};
