/* Zahlenotter – Otter-Sudoku (Ticket 36): reine Logik ohne Oberfläche.
   Gitter 3×3, 4×4 oder 6×6; jedes Zeichen (Wert 1 bis n) steht in jeder Zeile und Spalte genau einmal, ab Station 2c auch in
   jedem Kästchen (4×4: 2×2; 6×6: 3 breit × 2 hoch). Eine Aufgabe ist Typ S + Station + Seed: eine Vorlage aus
   sudoku-vorlagen.ts, dann eine Umformung (Zeichen tauschen, Zeilen und Spalten in ihren Bändern und Stapeln, Bänder und
   Stapel, beim 4×4 Spiegeln an der Diagonale). Zur Laufzeit wird nichts gesucht und nichts verworfen.
   Dieses Modul importiert aus logic.ts nur Typen und bekommt den Zufall als Argument (wie kiosk.ts, uhr.ts, zauber.ts).
   Die Vorlagen erzeugt einmal das Skript scripts/sudoku-vorlagen.mjs (Node, ohne Abhängigkeit, mit eigenem Löser). */
import type { ErrorKind, HintResult, Rng, SpielLogik, Task } from "./logic";
import { SUDOKU_VORLAGEN } from "./sudoku-vorlagen";

// ---------- Gitter und Einheiten ----------
export type EinheitArt = "zeile" | "spalte" | "kaestchen";
export interface Einheit { art: EinheitArt; nr: number; felder: readonly number[] }
/** Einheit ohne Felder (so steht sie an der Aufgabe, als einfache Daten) */
export interface EinheitRef { art: EinheitArt; nr: number }
export interface Gitter { n: number; kaestchen: boolean }
/** Masse eines Kästchens: 4×4 2 breit × 2 hoch, 6×6 3 breit × 2 hoch (Detail-Design UX) */
export function kaestchenMass(n: number): { b: number; h: number } {
  return n === 6 ? { b: 3, h: 2 } : n === 4 ? { b: 2, h: 2 } : { b: n, h: n };
}
interface GitterInfo { alle: Einheit[]; vonFeld: Einheit[][] }
const gCache = new Map<string, GitterInfo>();
function info(g: Gitter): GitterInfo {
  const key = g.n + (g.kaestchen ? "k" : "");
  let x = gCache.get(key);
  if (x) return x;
  const n = g.n, alle: Einheit[] = [];
  for (let r = 0; r < n; r++) alle.push({ art: "zeile", nr: r, felder: Array.from({ length: n }, (_, c) => r * n + c) });
  for (let c = 0; c < n; c++) alle.push({ art: "spalte", nr: c, felder: Array.from({ length: n }, (_, r) => r * n + c) });
  if (g.kaestchen) {
    const { b, h } = kaestchenMass(n);
    let nr = 0;
    for (let r0 = 0; r0 < n; r0 += h) for (let c0 = 0; c0 < n; c0 += b) {
      const f: number[] = [];
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + b; c++) f.push(r * n + c);
      alle.push({ art: "kaestchen", nr: nr++, felder: f });
    }
  }
  // je Feld seine Einheiten in der Reihenfolge Zeile, Spalte, Kästchen (Architekt, Befund 5)
  const vonFeld = Array.from({ length: n * n }, (_, i) => alle.filter((e) => e.felder.includes(i)));
  x = { alle, vonFeld };
  gCache.set(key, x);
  return x;
}
/** Alle Einheiten: Zeilen oben nach unten, Spalten links nach rechts, Kästchen in Lesereihenfolge */
export const einheiten = (g: Gitter): readonly Einheit[] => info(g).alle;
/** Einheiten eines Felds: Zeile, Spalte, (Kästchen) */
export const einheitenVon = (g: Gitter, feld: number): readonly Einheit[] => info(g).vonFeld[feld];
/** Einheit aus Art und Nummer */
export const einheit = (g: Gitter, e: EinheitRef): Einheit => info(g).alle.find((x) => x.art === e.art && x.nr === e.nr) as Einheit;

// ---------- Denkschritte und Löser ----------
/** A: In der Einheit fehlt nur ein Zeichen. B: Zeile, Spalte (und Kästchen) zusammen lassen nur ein Zeichen übrig.
    C: Ein Zeichen passt in der Einheit nur an einen Platz. */
export type Schritt = "A" | "B" | "C";
export const SCHRITTE: readonly Schritt[] = ["A", "B", "C"];
export interface SchrittErgebnis { feld: number; wert: number; schritt: Schritt; einheiten: readonly Einheit[] }

/** Werte, die im Feld f noch möglich sind (raster: 0 = unbekannt) */
export function kandidaten(raster: readonly number[], g: Gitter, f: number): number[] {
  const da = new Set<number>();
  for (const e of einheitenVon(g, f)) for (const j of e.felder) if (raster[j]) da.add(raster[j]);
  const out: number[] = [];
  for (let w = 1; w <= g.n; w++) if (!da.has(w)) out.push(w);
  return out;
}
const passt = (raster: readonly number[], g: Gitter, f: number, w: number): boolean =>
  einheitenVon(g, f).every((e) => e.felder.every((j) => raster[j] !== w));

/** Der einfachste erlaubte Schritt, der genau das Feld f löst (A vor B vor C; Einheiten Zeile vor Spalte vor Kästchen) */
export function schrittFuer(raster: readonly number[], g: Gitter, f: number, schritte: readonly Schritt[]): SchrittErgebnis | null {
  if (raster[f]) return null;
  const eig = einheitenVon(g, f);
  if (schritte.includes("A")) {
    for (const e of eig) {
      if (e.felder.filter((j) => !raster[j]).length !== 1) continue;
      const da = new Set(e.felder.map((j) => raster[j]));
      for (let w = 1; w <= g.n; w++) if (!da.has(w)) return { feld: f, wert: w, schritt: "A", einheiten: [e] };
    }
  }
  if (schritte.includes("B")) {
    const k = kandidaten(raster, g, f);
    if (k.length === 1) return { feld: f, wert: k[0], schritt: "B", einheiten: eig };
  }
  if (schritte.includes("C")) {
    for (const e of eig) {
      const da = new Set(e.felder.map((j) => raster[j]));
      for (let w = 1; w <= g.n; w++) {
        if (da.has(w)) continue;
        const plaetze = e.felder.filter((j) => !raster[j] && passt(raster, g, j, w));
        if (plaetze.length === 1 && plaetze[0] === f) return { feld: f, wert: w, schritt: "C", einheiten: [e] };
      }
    }
  }
  return null;
}

/** Nächster Schritt im ganzen Gitter: zuerst ein Feld mit A, dann mit B, dann mit C (je in Lesereihenfolge) */
export function naechsterSchritt(raster: readonly number[], g: Gitter, schritte: readonly Schritt[]): SchrittErgebnis | null {
  for (const s of SCHRITTE) {
    if (!schritte.includes(s)) continue;
    for (let f = 0; f < raster.length; f++) {
      if (raster[f]) continue;
      const e = schrittFuer(raster, g, f, [s]);
      if (e) return e;
    }
  }
  return null;
}

/** Wendet die erlaubten Schritte an, bis nichts mehr geht. voll = alles gefüllt. */
export function loeseSudoku(raster: readonly number[], g: Gitter, schritte: readonly Schritt[]): { raster: number[]; voll: boolean; folge: SchrittErgebnis[] } {
  const r = raster.slice();
  const folge: SchrittErgebnis[] = [];
  for (;;) {
    const s = naechsterSchritt(r, g, schritte);
    if (!s) break;
    r[s.feld] = s.wert;
    folge.push(s);
  }
  return { raster: r, voll: r.every((v) => v > 0), folge };
}

/** Lösungen zählen per Rückverfolgung (für Tests und das Skript), höchstens bis `grenze` */
export function zaehleLoesungen(raster: readonly number[], g: Gitter, grenze = 2): number {
  const r = raster.slice();
  let anzahl = 0;
  const geh = (): void => {
    if (anzahl >= grenze) return;
    let best = -1, bestK: number[] = [];
    for (let f = 0; f < r.length; f++) {
      if (r[f]) continue;
      const k = kandidaten(r, g, f);
      if (!k.length) return;
      if (best < 0 || k.length < bestK.length) { best = f; bestK = k; }
    }
    if (best < 0) { anzahl++; return; }
    for (const w of bestK) { r[best] = w; geh(); r[best] = 0; if (anzahl >= grenze) return; }
  };
  geh();
  return anzahl;
}

// ---------- Stationen ----------
export type ZeichenArt = "formen" | "zahlen";
export interface SudokuDims {
  n: 3 | 4 | 6;
  kaestchen: boolean;
  zeichen: ZeichenArt;
  /** kleinste und grösste Zahl der Lücken */
  luecken: readonly [number, number];
  /** Schritt, ohne den die Aufgabe nicht lösbar ist ("" = keiner) */
  noetig: "" | "B" | "C";
  /** erlaubte Denkschritte (keine Stellschraube, folgt aus der Tabelle der Pädagogin) */
  schritte: readonly Schritt[];
}
/** Stellschrauben je Station (Pädagogin, 24. Dezember 2026). Standard-Stationen 1c, 2c, 3c sind für immer fest. */
export const SUDOKU_DIMS: Record<string, SudokuDims> = {
  "1a": { n: 3, kaestchen: false, zeichen: "formen", luecken: [3, 3], noetig: "", schritte: ["A"] },
  "1b": { n: 4, kaestchen: false, zeichen: "formen", luecken: [4, 5], noetig: "", schritte: ["A"] },
  "1c": { n: 4, kaestchen: false, zeichen: "formen", luecken: [6, 7], noetig: "B", schritte: ["A", "B"] },
  "2a": { n: 4, kaestchen: false, zeichen: "zahlen", luecken: [6, 7], noetig: "B", schritte: ["A", "B"] },
  "2b": { n: 4, kaestchen: false, zeichen: "zahlen", luecken: [8, 9], noetig: "B", schritte: ["A", "B"] },
  "2c": { n: 4, kaestchen: true, zeichen: "zahlen", luecken: [8, 9], noetig: "", schritte: ["A", "B"] },
  "2d": { n: 4, kaestchen: true, zeichen: "zahlen", luecken: [10, 12], noetig: "", schritte: ["A", "B"] },
  "3a": { n: 6, kaestchen: true, zeichen: "zahlen", luecken: [14, 14], noetig: "B", schritte: ["A", "B"] },
  "3b": { n: 6, kaestchen: true, zeichen: "zahlen", luecken: [19, 20], noetig: "C", schritte: ["A", "B", "C"] },
  "3c": { n: 6, kaestchen: true, zeichen: "zahlen", luecken: [22, 22], noetig: "C", schritte: ["A", "B", "C"] },
};
export const gitterVon = (station: string): Gitter => ({ n: SUDOKU_DIMS[station].n, kaestchen: SUDOKU_DIMS[station].kaestchen });
/** Schritte, mit denen die Aufgabe ohne den nötigen Schritt nicht lösbar sein darf */
export function ohneNoetig(d: SudokuDims): readonly Schritt[] | null {
  return d.noetig === "B" ? ["A"] : d.noetig === "C" ? ["A", "B"] : null;
}

// ---------- Vorlagen und Umformung ----------
/** Vorlage als Text: je Feld eine Ziffer (vorgegeben) oder ein Buchstabe a bis f (Lücke mit dem Wert 1 bis 6) */
export function vorlageLesen(s: string): { sol: number[]; given: boolean[] } {
  const sol: number[] = [], given: boolean[] = [];
  for (const ch of s) {
    if (ch >= "1" && ch <= "9") { sol.push(Number(ch)); given.push(true); }
    else { sol.push(ch.charCodeAt(0) - 96); given.push(false); }
  }
  return { sol, given };
}
/** Umgekehrt: Lösung und Vorgabe als Vorlagen-Text (Skript und Tests) */
export const vorlageText = (sol: readonly number[], given: readonly boolean[]): string =>
  sol.map((v, i) => (given[i] ? String(v) : String.fromCharCode(96 + v))).join("");

/** Mischen (Fisher-Yates), verbraucht k − 1 Züge aus dem Zufall */
function mische<T>(rng: Rng, a: T[]): T[] {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
const folge = (k: number): number[] => Array.from({ length: k }, (_, i) => i);
/** Darf die Station an der Diagonale gespiegelt werden? Nur 4×4 (Kästchen 2×2 bleiben Kästchen) und nicht 1a. */
export const spiegelbar = (station: string): boolean => SUDOKU_DIMS[station].n === 4;

/** Umformung einer Vorlage in fester Reihenfolge der Züge (für immer fest): Zeichen, Bänder, Zeilen je Band, Stapel, Spalten je
    Stapel, beim 4×4 Spiegeln. Zeilen, Spalten und Kästchen gehen auf Zeilen, Spalten und Kästchen; Eindeutigkeit, Lückenzahl und
    nötige Schritte bleiben darum gleich. Ohne Kästchen ist die ganze Seite ein Band bzw. ein Stapel. */
export function umformen(rng: Rng, v: { sol: readonly number[]; given: readonly boolean[] }, station: string): { sol: number[]; given: boolean[] } {
  const d = SUDOKU_DIMS[station], n = d.n;
  const { b, h } = d.kaestchen ? kaestchenMass(n) : { b: n, h: n };
  const zeichen = mische(rng, folge(n).map((i) => i + 1));
  const baender = mische(rng, folge(n / h));
  const inBand = baender.map(() => mische(rng, folge(h)));
  const stapel = mische(rng, folge(n / b));
  const inStapel = stapel.map(() => mische(rng, folge(b)));
  const spiegeln = spiegelbar(station) ? rng() < 0.5 : false;
  const zeilen = folge(n).map((r) => baender[Math.floor(r / h)] * h + inBand[Math.floor(r / h)][r % h]);
  const spalten = folge(n).map((c) => stapel[Math.floor(c / b)] * b + inStapel[Math.floor(c / b)][c % b]);
  const sol: number[] = [], given: boolean[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [rr, cc] = spiegeln ? [c, r] : [r, c];
    const q = zeilen[rr] * n + spalten[cc];
    sol.push(zeichen[v.sol[q] - 1]);
    given.push(v.given[q]);
  }
  return { sol, given };
}

// ---------- Aufgabe ----------
export interface SudokuHilfe {
  feld: number;
  wert: number;
  schritt: Schritt;
  /** Stufe 1 oder 2 der Hilfe */
  stufe: 1 | 2;
  /** Einheit des Schritts A bzw. C (für den Satz); bei B die Zeile */
  haupt: EinheitRef;
  /** Bänder um diese Einheiten */
  einheiten: EinheitRef[];
  /** Stufe 2: diese Werte stehen in den Einheiten schon (durchgestrichen in der Leiste) */
  durch: number[];
}
export interface SudokuDoppel { feld: number; einheit: EinheitRef; wert: number }
/** Zustand einer Sudoku-Aufgabe (wird nie gespeichert) */
export interface SudokuAufgabe {
  n: number;
  kaestchen: boolean;
  zeichen: ZeichenArt;
  schritte: readonly Schritt[];
  hilfe: SudokuHilfe | null;
  /** Hilfe 2 in dieser Aufgabe schon bezahlt (ab Klasse 2 einmal je Aufgabe, Entscheid von Michael 24.12.2026) */
  stufe2Bezahlt: boolean;
  /** Feld, Einheit und Wert des Doppels nach dem letzten falschen Prüfen */
  doppel: SudokuDoppel | null;
  /** Zahl der falschen Prüfungen in dieser Aufgabe (ab 2 kommt das Angebot «Soll ich helfen?») */
  falsch: number;
}

/** Genau zwei Schritte aus dem Zufall: Vorlage, dann Umformung. Eine leere Liste wirft einen Fehler. */
export function genSudoku(rng: Rng, station: string, vorlagen: Readonly<Record<string, readonly string[]>> = SUDOKU_VORLAGEN): { sol: number[]; given: boolean[]; sudoku: SudokuAufgabe } {
  const d = SUDOKU_DIMS[station];
  const liste = vorlagen[station];
  if (!d || !liste || !liste.length) throw new Error("Sudoku-Generator: keine Vorlage (" + station + ")");
  const v = vorlageLesen(liste[Math.floor(rng() * liste.length)]);
  const { sol, given } = umformen(rng, v, station);
  return { sol, given, sudoku: { n: d.n, kaestchen: d.kaestchen, zeichen: d.zeichen, schritte: d.schritte, hilfe: null, stufe2Bezahlt: false, doppel: null, falsch: 0 } };
}

/** Etiketten (nicht gespeichert): Grösse, Zeichenart, Kästchen, Zahl der Lücken, nötiger Schritt */
export function tagsOfSudoku(t: Pick<Task, "given" | "station">): string[] {
  const d = SUDOKU_DIMS[t.station];
  const tags = ["groesse-" + d.n, d.zeichen];
  if (d.kaestchen) tags.push("kaestchen");
  tags.push("luecken-" + t.given.filter((g) => !g).length);
  if (d.noetig === "B") tags.push("schritt-b");
  if (d.noetig === "C") tags.push("schritt-c");
  return tags;
}

// ---------- Eingabe und Prüfen ----------
export const SD = (t: Task): SudokuAufgabe => t.sudoku as SudokuAufgabe;
const gitterAus = (t: Task): Gitter => ({ n: SD(t).n, kaestchen: SD(t).kaestchen });
/** sicher = vorgegeben oder grün */
export const sicher = (t: Pick<Task, "given" | "st">, i: number): boolean => t.given[i] || t.st[i] === "ok";
/** Raster der bekannten Felder (vorgegeben oder grün; getippte Werte zählen nicht), 0 = unbekannt */
export const bekanntesRaster = (t: Task): number[] => t.sol.map((v, i) => (sicher(t, i) ? v : 0));
/** Wert eines Felds: sicher die Lösung, sonst die Eingabe des Kindes (leer = 0) */
const wertVon = (t: Task, i: number): number => (sicher(t, i) ? t.sol[i] : t.val[i] === "" ? 0 : Number(t.val[i]));

/** Nur die Zeichen 1 bis n wirken (0 und höhere Ziffern nicht), auch im Prüfmodus */
export const erlaubt = (t: Task, _i: number, d: number): boolean => Number.isInteger(d) && d >= 1 && d <= SD(t).n;
export const vorpruefung = (t: Task): string | null => (t.sol.some((_, i) => !sicher(t, i) && t.val[i] === "") ? "leer" : null);

/** Einheit, in der das Zeichen im Feld i noch einmal steht (vorgegeben, grün oder getippt); Zeile vor Spalte vor Kästchen */
export function doppelEinheit(t: Task, i: number): Einheit | null {
  const v = wertVon(t, i);
  if (!v) return null;
  for (const e of einheitenVon(gitterAus(t), i)) if (e.felder.some((j) => j !== i && wertVon(t, j) === v)) return e;
  return null;
}
export const hatDoppel = (t: Task, i: number): boolean => doppelEinheit(t, i) != null;
/** Orange Felder ohne eigenes Doppel (Folgefehler: orange, zählen aber nicht; Entscheid von Michael 24.12.2026) */
export const folgeFelder = (t: Task): number[] => t.st.map((s, i) => (s === "bad" && !hatDoppel(t, i) ? i : -1)).filter((i) => i >= 0);
/** Haken für checkTask: wird genau einmal je falscher Prüfung gefragt; zählt darum auch die falschen Prüfungen der Aufgabe */
export function folgefehler(t: Task): readonly number[] {
  SD(t).falsch += 1;
  return folgeFelder(t);
}
/** Gezählte Felder haben immer ein Doppel; «andere» nur als Rückfall, kommt im Spiel nicht vor */
export const fehlerArt = (t: Task, i: number): ErrorKind => (hatDoppel(t, i) ? "doppelt" : "andere");

/** Erstes oranges Feld mit Doppel in Lesereihenfolge (Fokus, Satz und Band zeigen darauf) */
export function ersterDoppel(t: Task): SudokuDoppel | null {
  for (let i = 0; i < t.sol.length; i++) {
    if (t.st[i] !== "bad") continue;
    const e = doppelEinheit(t, i);
    if (e) return { feld: i, einheit: { art: e.art, nr: e.nr }, wert: wertVon(t, i) };
  }
  return null;
}
const DOPPEL_KEY: Record<EinheitArt, string> = { zeile: "doppelZeile", spalte: "doppelSpalte", kaestchen: "doppelKaestchen" };
/** Satz nach «falsch»: merkt das Doppel an der Aufgabe (für Satz, Fokus und Band) */
export function befund(t: Task): string {
  const d = ersterDoppel(t);
  SD(t).doppel = d;
  return d ? DOPPEL_KEY[d.einheit.art] : "fast";
}
export const fokusNachFehler = (t: Task): number | null => ersterDoppel(t)?.feld ?? null;
/** Band des Doppels: nur solange das Feld orange ist und keine Hilfe läuft */
export function doppelSichtbar(t: Task): SudokuDoppel | null {
  const d = SD(t).doppel;
  return d && t.hintStage === 0 && t.st[d.feld] === "bad" ? d : null;
}

// ---------- Hilfen ----------
const RANG: Record<Schritt, number> = { A: 0, B: 1, C: 2 };
/** Feld der Hilfe (Architekt, Befund 6): das aktive Feld, wenn es offen ist und mit den Schritten der Station aus den bekannten
    Feldern lösbar ist (leer oder getippt); sonst leere vor getippten, darin A vor B vor C, dann Lesereihenfolge. Rein. */
export function hilfeFeld(t: Task, aktiv: number | null): SchrittErgebnis | null {
  const g = gitterAus(t), r = bekanntesRaster(t), sch = SD(t).schritte;
  if (aktiv != null && aktiv >= 0 && aktiv < t.sol.length && !sicher(t, aktiv)) {
    const e = schrittFuer(r, g, aktiv, sch);
    if (e) return e;
  }
  let best: SchrittErgebnis | null = null, bestKey = Infinity;
  for (let f = 0; f < t.sol.length; f++) {
    if (sicher(t, f)) continue;
    const e = schrittFuer(r, g, f, sch);
    if (!e) continue;
    const key = (t.val[f] === "" ? 0 : 1000) + RANG[e.schritt] * 100 + f;
    if (key < bestKey) { best = e; bestKey = key; }
  }
  return best;
}
const ref = (e: Einheit): EinheitRef => ({ art: e.art, nr: e.nr });
const IN_DER: Record<EinheitArt, string> = { zeile: "In dieser Zeile", spalte: "In dieser Spalte", kaestchen: "In diesem Kästchen" };
const in_der = (a: EinheitArt): string => IN_DER[a][0].toLowerCase() + IN_DER[a].slice(1);
/** Sätze der Hilfe 1 (Detail-Design UX, Abschnitt 4) */
function satzStufe1(t: Task, h: SudokuHilfe): string {
  const zahl = SD(t).zeichen === "zahlen";
  if (h.schritt === "A") return `${IN_DER[h.haupt.art]} fehlt nur noch 1 ${zahl ? "Zahl. Welche?" : "Zeichen. Welches?"}`;
  if (h.schritt === "B") {
    if (!zahl) return "Schau die Zeile und die Spalte an. Welches Zeichen fehlt hier noch?";
    return SD(t).kaestchen ? "Schau die Zeile, die Spalte und das Kästchen an. Welche Zahl fehlt hier noch?" : "Schau die Zeile und die Spalte an. Welche Zahl fehlt hier noch?";
  }
  return `Wo kann die ${h.wert} ${in_der(h.haupt.art)} noch hin? Nur an einen Platz.`;
}
/** Sätze der Hilfe 2 */
function satzStufe2(t: Task, h: SudokuHilfe): string {
  if (h.schritt === "C") return `Die ${h.wert} passt ${in_der(h.haupt.art)} nur hierhin. Schau, wo die ${h.wert} schon steht. Drückst du nochmals «Hilfe», verrate ich die Zahl.`;
  return SD(t).zeichen === "zahlen"
    ? "Die durchgestrichenen Zahlen gibt es hier schon. Eine bleibt übrig. Drückst du nochmals «Hilfe», verrate ich die Zahl."
    : "Die durchgestrichenen Zeichen gibt es hier schon. Eins bleibt übrig. Drückst du nochmals «Hilfe», verrate ich das Zeichen.";
}
const neueHilfe = (e: SchrittErgebnis): SudokuHilfe =>
  ({ feld: e.feld, wert: e.wert, schritt: e.schritt, stufe: 1, haupt: ref(e.einheiten[0]), einheiten: e.einheiten.map(ref), durch: [] });

/** Hilfe der Stufe t.hintStage («Aufdecken» danach macht applyHint wie bei allen Spielen) */
export function sudokuHilfe(t: Task, aktiv?: number | null): HintResult | null {
  const s = SD(t), g = gitterAus(t);
  if (t.hintStage === 0) {
    const e = hilfeFeld(t, aktiv ?? null);
    s.hilfe = e ? neueHilfe(e) : null;
    return s.hilfe ? { cell: s.hilfe.feld, text: satzStufe1(t, s.hilfe) } : null;
  }
  // Stufe 2: dasselbe Feld wie Stufe 1 (passt es nicht mehr, neu gewählt)
  if (!s.hilfe || sicher(t, s.hilfe.feld)) {
    const e = hilfeFeld(t, aktiv ?? null);
    if (!e) { s.hilfe = null; return null; }
    s.hilfe = neueHilfe(e);
  }
  const h = s.hilfe;
  if (h.schritt === "C") { h.einheiten = einheitenVon(g, h.feld).map(ref); h.durch = []; }
  else {
    const da = new Set<number>();
    for (const e of h.einheiten) for (const j of einheit(g, e).felder) if (sicher(t, j)) da.add(t.sol[j]);
    h.durch = [...da].sort((a, b) => a - b);
  }
  h.stufe = 2;
  if (stufe2Kosten(t)) { t.hintsUsed += 1; s.stufe2Bezahlt = true; }
  return { cell: h.feld, text: satzStufe2(t, h) };
}
/** Hilfe 2: Klasse 1 gratis, ab Klasse 2 1 Hilfepunkt einmal je Aufgabe */
const stufe2Kosten = (t: Task): 0 | 1 => (t.level >= 2 && !SD(t).stufe2Bezahlt ? 1 : 0);
/** Schild am Hilfe-Knopf: Kosten der nächsten Stufe (1 gratis, 2 siehe oben, «Aufdecken» 1 Hilfepunkt) */
export function hilfeKosten(t: Task): 0 | 1 {
  if (t.hintStage === 0) return 0;
  if (t.hintStage === 1) return stufe2Kosten(t);
  return 1;
}
/** «Aufdecken» zeigt dasselbe Feld wie Stufe 1 und 2 (AK-36.17); null = erstes nicht grünes Feld wie bei allen Spielen */
export function aufdeckFeld(t: Task): number | null {
  const h = SD(t).hilfe;
  return h && !sicher(t, h.feld) ? h.feld : null;
}
/** Bänder der Hilfe: nur solange eine Hilfe läuft und ihr Feld offen ist */
export function hilfeSichtbar(t: Task): SudokuHilfe | null {
  const h = SD(t).hilfe;
  return h && t.hintStage > 0 && !sicher(t, h.feld) ? h : null;
}
/** Durchgestrichene Werte in der Leiste (nur Hilfe 2) */
export const durchgestrichen = (t: Task): readonly number[] => { const h = hilfeSichtbar(t); return h && h.stufe === 2 ? h.durch : []; };
export const HILFE_STUFEN = 2;

/** Aufgaben je Blatt: 3×3 6 Gitter, 4×4 4 Gitter, 6×6 2 Gitter (Pädagogin) */
export const blattAnzahlFuer = (station: string): number => (SUDOKU_DIMS[station]?.n === 3 ? 6 : SUDOKU_DIMS[station]?.n === 6 ? 2 : 4);

/** Schlüssel der sichtbaren Aufgabe: Standard (S: und die Lösung, Regel aus Ticket 28), darum kein eigener */
export const SUDOKU_LOGIK: SpielLogik = {
  blattAnzahl: 4,
  blattAnzahlFuer,
  erzeuge: (rng, station) => genSudoku(rng, station),
  etiketten: (t) => tagsOfSudoku(t),
  maxStellen: () => 1,
  erlaubt,
  vorpruefung,
  befund,
  hilfe: sudokuHilfe,
  hilfeStufen: HILFE_STUFEN,
  hilfeKosten,
  aufdeckFeld: (t) => aufdeckFeld(t),
  aufgedeckt: (t) => { SD(t).hilfe = null; },
  fehlerArt: (t, i) => fehlerArt(t, i),
  folgefehler,
  fokusNachFehler,
};
