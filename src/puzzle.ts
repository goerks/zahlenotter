/* Zahlenotter – Hunderter-Puzzle (Ticket 17): reine Logik ohne Oberfläche.
   Ein Teil ist ein zusammenhängendes Stück der Hundertertafel (ab 1, Entscheid von Michael, 3. Dezember 2026)
   bzw. des Zwanzigerfelds (Stufe 1). Nach rechts 1 mehr, nach unten 10 mehr. Genau eine Zahl ist gegeben.
   Dieses Modul importiert aus logic.ts nur Typen und bekommt den Zufall als Argument (kein Kreis beim Laden). */
import type { Rng, Task } from "./logic";
import { feldSenkrecht } from "./navigation";

/** Erste Zahl der Tafel (oben links). Das Tausenderbuch kommt später als Versatz dazu. */
export const TAFEL_START = 1;
export const SPALTEN = 10;
/** Zahl in Zeile r, Spalte c der Tafel (beide ab 0) */
export const zahl = (r: number, c: number): number => TAFEL_START + SPALTEN * r + c;

export interface Zelle { r: number; c: number }
export interface Form { name: string; zellen: [number, number][] }
export interface Kante { a: number; b: number; richtung: "rechts" | "unten" }
export interface TafelFeld { zahl: number; imTeil: boolean; gegeben: boolean }
export interface PuzzleHinweis { cell: number; bezug: number }

// ---------- Formen ----------
const form = (name: string, ...zellen: [number, number][]): Form => ({ name, zellen });
export const FORMEN: Record<string, Form> = {
  reihe3: form("reihe3", [0, 0], [0, 1], [0, 2]),
  L3: form("L3", [0, 0], [1, 0], [1, 1]),
  kreuz: form("kreuz", [0, 1], [1, 0], [1, 1], [1, 2], [2, 1]),
  T4: form("T4", [0, 0], [0, 1], [0, 2], [1, 1]),
  L4: form("L4", [0, 0], [1, 0], [2, 0], [2, 1]),
  quadrat: form("quadrat", [0, 0], [0, 1], [1, 0], [1, 1]),
  treppe4: form("treppe4", [0, 0], [0, 1], [1, 1], [1, 2]),
  T5: form("T5", [0, 0], [0, 1], [0, 2], [1, 1], [2, 1]),
  rechteck6: form("rechteck6", [0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]),
  treppe6: form("treppe6", [0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]),
  langesT6: form("langesT6", [0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [2, 1]),
  haken6: form("haken6", [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2]),
  U6: form("U6", [0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [0, 3]),
  Z6: form("Z6", [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 3]),
  haus7: form("haus7", [0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]),
  U7: form("U7", [0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]),
};
/** Formengruppen je Station (Stellschraube «Teil») */
export const GRUPPEN: Record<string, string[]> = {
  reihe3: ["reihe3"],
  L3: ["L3"],
  kreuz: ["kreuz"],
  formen4bis5: ["T4", "L4", "quadrat", "treppe4", "T5"],
  gross6bis7: ["rechteck6", "treppe6", "langesT6", "haken6", "U6", "Z6", "haus7", "U7"],
};
export const MAX_BREITE = 4;
export const MAX_HOEHE = 3;

const norm = (z: [number, number][]): [number, number][] => {
  const r0 = Math.min(...z.map((x) => x[0])), c0 = Math.min(...z.map((x) => x[1]));
  return z.map(([r, c]) => [r - r0, c - c0] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const schluessel = (z: [number, number][]): string => z.map((x) => x.join(",")).join(";");
/** Drehungen und Spiegelungen einer Form, ohne Doppelte, fest sortiert (Determinismus) */
export function varianten(zellen: [number, number][]): [number, number][][] {
  const out = new Map<string, [number, number][]>();
  let cur = zellen.map((x) => [x[0], x[1]] as [number, number]);
  for (let k = 0; k < 4; k++) {
    cur = cur.map(([r, c]) => [c, -r] as [number, number]);
    for (const v of [cur, cur.map(([r, c]) => [r, -c] as [number, number])]) {
      const n = norm(v);
      out.set(schluessel(n), n);
    }
  }
  return [...out.keys()].sort().map((k) => out.get(k)!);
}
export const breiteVon = (z: [number, number][]): number => Math.max(...z.map((x) => x[1])) + 1;
export const hoeheVon = (z: [number, number][]): number => Math.max(...z.map((x) => x[0])) + 1;

// ---------- Abstände im Teil ----------
const benachbart = (a: Zelle, b: Zelle): boolean => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
/** Schritte über Kanten von Kästchen i zu jedem anderen Kästchen (-1 = nicht erreichbar) */
export function abstaende(zellen: Zelle[], i: number): number[] {
  const d = zellen.map(() => -1);
  d[i] = 0;
  const q = [i];
  while (q.length) {
    const a = q.shift()!;
    zellen.forEach((z, b) => { if (d[b] < 0 && benachbart(zellen[a], z)) { d[b] = d[a] + 1; q.push(b); } });
  }
  return d;
}
/** Weite eines Kästchens: grösste Zahl von Schritten bis zum entferntesten Kästchen */
export const weite = (zellen: Zelle[], i: number): number => Math.max(...abstaende(zellen, i));

// ---------- Stationen ----------
/** Stellschrauben: Zahlenraum, Teil (Formengruppe), Lage der gegebenen Zahl (nah oder am Rand mit Weite), Pfeile */
export interface PuzzleDims { raum: 20 | 100; teil: string; lage: "nah" | "rand-2-3" | "rand-3-4"; pfeile: "gratis" | "kostet" }
export const PUZZLE_DIMS: Record<string, PuzzleDims> = {
  "1a": { raum: 20, teil: "reihe3", lage: "nah", pfeile: "gratis" },
  "1b": { raum: 20, teil: "L3", lage: "nah", pfeile: "gratis" },
  "2a": { raum: 100, teil: "kreuz", lage: "nah", pfeile: "gratis" },
  "2b": { raum: 100, teil: "formen4bis5", lage: "nah", pfeile: "gratis" },
  "2c": { raum: 100, teil: "formen4bis5", lage: "rand-2-3", pfeile: "gratis" },
  "2d": { raum: 100, teil: "formen4bis5", lage: "rand-2-3", pfeile: "kostet" },
  "3a": { raum: 100, teil: "gross6bis7", lage: "nah", pfeile: "kostet" },
  "3b": { raum: 100, teil: "gross6bis7", lage: "rand-3-4", pfeile: "kostet" },
};

/** Kästchen, die als gegebene Zahl in Frage kommen.
    nah: kleinste Weite, davon die mit den wenigsten Kästchen in dieser Weite (die Mitte des Teils);
    rand-a-b: grösste Weite zwischen a und b (ein Ende des Teils). */
export function kandidaten(zellen: Zelle[], lage: PuzzleDims["lage"]): number[] {
  const info = zellen.map((_, i) => { const d = abstaende(zellen, i), w = Math.max(...d); return { i, w, fern: d.filter((x) => x === w).length }; });
  if (lage === "nah") {
    const wMin = Math.min(...info.map((x) => x.w));
    const mitte = info.filter((x) => x.w === wMin);
    const fMin = Math.min(...mitte.map((x) => x.fern));
    return mitte.filter((x) => x.fern === fMin).map((x) => x.i);
  }
  const [lo, hi] = lage.split("-").slice(1).map(Number);
  const ok = info.filter((x) => x.w >= lo && x.w <= hi);
  if (!ok.length) return [];
  const wMax = Math.max(...ok.map((x) => x.w));
  return ok.filter((x) => x.w === wMax).map((x) => x.i);
}

const ri = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T>(r: Rng, arr: T[]): T => arr[Math.floor(r() * arr.length)];

export interface PuzzleTeil {
  sol: number[]; given: boolean[]; zellen: Zelle[]; breite: number; hoehe: number;
  tafel: { raum: 20 | 100; r0: number; c0: number }; form: string; pfeileFree: boolean;
}
/** Erzeugt ein Teil: Form, Variante, Lage in der Tafel, gegebene Zahl. Kein Teil ragt über den Rand der Tafel. */
export function genPuzzle(rng: Rng, d: PuzzleDims): PuzzleTeil {
  const zeilen = d.raum / SPALTEN;
  for (let attempt = 0; attempt < 400; attempt++) {
    const f = FORMEN[pick(rng, GRUPPEN[d.teil])];
    const vars = varianten(f.zellen).filter((v) => breiteVon(v) <= MAX_BREITE && hoeheVon(v) <= Math.min(MAX_HOEHE, zeilen));
    if (!vars.length) continue;
    const v = pick(rng, vars);
    const w = breiteVon(v), h = hoeheVon(v);
    const r0 = ri(rng, 0, zeilen - h), c0 = ri(rng, 0, SPALTEN - w);
    const zellen = v.map(([r, c]) => ({ r, c })); // schon in Lesereihenfolge (Zeile, dann Spalte)
    const kand = kandidaten(zellen, d.lage);
    if (!kand.length) continue;
    const g = pick(rng, kand);
    const sol = zellen.map((z) => zahl(r0 + z.r, c0 + z.c));
    return { sol, given: sol.map((_, i) => i === g), zellen, breite: w, hoehe: h, tafel: { raum: d.raum, r0, c0 }, form: f.name, pfeileFree: d.pfeile === "gratis" };
  }
  throw new Error("Puzzle-Generator: keine Aufgabe gefunden");
}

/** Nachbarpaare im Teil (für Pfeil-Schildchen und Löser): a links von b bzw. a über b */
export function kanten(t: Pick<Task, "zellen">): Kante[] {
  const z = t.zellen!, out: Kante[] = [];
  z.forEach((p, a) => z.forEach((q, b) => {
    if (q.r === p.r && q.c === p.c + 1) out.push({ a, b, richtung: "rechts" });
    if (q.c === p.c && q.r === p.r + 1) out.push({ a, b, richtung: "unten" });
  }));
  return out;
}

/** Löser: geht von der gegebenen Zahl über die Kanten (rechts +1, unten +10, links −1, oben −10). */
export function loesePuzzle(t: Pick<Task, "zellen" | "sol" | "given">): (number | null)[] {
  const z = t.zellen!, out: (number | null)[] = z.map((_, i) => (t.given[i] ? t.sol[i] : null));
  const k = kanten(t);
  let changed = true;
  while (changed) {
    changed = false;
    for (const { a, b, richtung } of k) {
      const s = richtung === "rechts" ? 1 : SPALTEN;
      if (out[a] != null && out[b] == null) { out[b] = out[a]! + s; changed = true; }
      else if (out[b] != null && out[a] == null) { out[a] = out[b]! - s; changed = true; }
    }
  }
  return out;
}

/** Etiketten (berechnet, nicht gespeichert) */
export function tagsOfPuzzle(p: PuzzleTeil, lage: PuzzleDims["lage"]): string[] {
  const g = p.given.indexOf(true);
  const k = kanten(p);
  const tags = ["form-" + p.form, "kaestchen-" + p.sol.length, "zahlenraum-" + p.tafel.raum, lage === "nah" ? "gegeben-nah" : "gegeben-rand", "weite-" + weite(p.zellen, g)];
  tags.push(k.some((x) => x.richtung === "unten") ? "senkrecht" : "waagrecht");
  if (k.some((x) => x.richtung === "rechts" && p.sol[x.b] % 10 === 0)) tags.push("zehnerwechsel");
  tags.push(p.pfeileFree ? "pfeile-gratis" : "pfeile-kostet");
  return tags;
}

// ---------- Hilfen ----------
const bekannt = (t: Task, i: number): boolean => t.given[i] || t.st[i] === "ok";
const gegebenIndex = (t: Pick<Task, "given">): number => t.given.indexOf(true);

/** Lage des Kästchens `i` zum Kästchen `bezug`: «über der», «unter der», «links von der», «rechts von der» */
export function lageWort(t: Pick<Task, "zellen">, i: number, bezug: number): string {
  const a = t.zellen![i], b = t.zellen![bezug];
  if (a.r < b.r) return "über der";
  if (a.r > b.r) return "unter der";
  return a.c < b.c ? "links von der" : "rechts von der";
}

/** Hilfe-Knopf: erstes leeres Kästchen (Lesereihenfolge), das an eine bekannte Zahl grenzt.
    Bezug ist die gegebene Zahl, wenn sie daneben liegt, sonst die nächste bekannte in Lesereihenfolge. */
export function puzzleHinweis(t: Task): PuzzleHinweis | null {
  const z = t.zellen!, g = gegebenIndex(t);
  for (let i = 0; i < z.length; i++) {
    if (bekannt(t, i)) continue;
    const nb = z.map((_, j) => j).filter((j) => j !== i && benachbart(z[i], z[j]) && bekannt(t, j));
    if (!nb.length) continue;
    return { cell: i, bezug: nb.includes(g) ? g : nb[0] };
  }
  return null;
}
/** Startkästchen einer neuen Aufgabe (Nachbesserung Ticket 17, Entscheid von Michael, 4. Dezember 2026):
    dasselbe Kästchen, das die Hilfe 1 wählen würde, also neben der gegebenen Zahl. */
export const startKaestchen = (t: Task): number | null => puzzleHinweis(t)?.cell ?? null;
export const hinweisText = (t: Task, h: PuzzleHinweis): string =>
  `Fang hier an: gleich ${lageWort(t, h.cell, h.bezug)} ${t.sol[h.bezug]}. Drückst du nochmals «Hilfe», verrate ich die Zahl.`;

/** Was kostet «Pfeile zeigen» jetzt? 0 bis Station 2c oder wenn in dieser Aufgabe schon bezahlt, sonst 1 */
export const pfeileCost = (t: Pick<Task, "pfeileFree" | "pfeilePaid">): 0 | 1 => (t.pfeileFree || t.pfeilePaid ? 0 : 1);
export const PFEILE_AN = "Nach rechts eins mehr, nach unten zehn mehr. Nach links und oben ist es weniger.";
export const PFEILE_AUS = "Die Pfeile sind weg. Du kannst sie wieder zeigen, wenn du willst.";
/** «Pfeile zeigen» / «Pfeile ausblenden»: Einblenden kostet ab 2d einmal je Aufgabe 1 Hilfepunkt. */
export function togglePfeile(t: Task): { on: boolean; cost: 0 | 1; text: string } {
  if (t.pfeileOn) { t.pfeileOn = false; return { on: false, cost: 0, text: PFEILE_AUS }; }
  const cost = pfeileCost(t);
  if (cost) { t.hintsUsed += 1; t.pfeilePaid = true; }
  t.pfeileOn = true;
  return { on: true, cost, text: PFEILE_AN };
}

/** Tasten ↑ und ↓: nächstes noch offenes Kästchen in derselben Spalte darüber bzw. darunter (über gegebene
    und richtige hinweg), sonst null. */
export function nachbarSenkrecht(t: Task, i: number, richtung: "auf" | "ab"): number | null {
  const z = t.zellen!, p = z[i];
  let best: number | null = null;
  z.forEach((q, j) => {
    if (j === i || q.c !== p.c || bekannt(t, j)) return;
    if (richtung === "auf" ? q.r >= p.r : q.r <= p.r) return;
    if (best === null || Math.abs(q.r - p.r) < Math.abs(z[best].r - p.r)) best = j;
  });
  return best;
}

/** Tasten ↑ und ↓ im ganzen Puzzle (Nachbesserung Ticket 24, Wunsch von Michael, 4. Dezember 2026): zuerst wie bisher
    dieselbe Spalte (nachbarSenkrecht); gibt es dort keines, das nächste offene Kästchen in der nächsten Zeile darüber bzw.
    darunter, waagrecht am nächsten, bei Gleichstand das linke (dieselbe Regel wie feldSenkrecht, AK-24.1). Gibt es im
    Puzzle keines in der Richtung, kommt null zurück (dann geht es zur Aufgabe darüber bzw. darunter, AK-24.5). */
export function nachbarPuzzle(t: Task, i: number, richtung: "auf" | "ab"): number | null {
  const spalte = nachbarSenkrecht(t, i, richtung);
  if (spalte != null) return spalte;
  const z = t.zellen!;
  const offen = z
    .map((q, j) => ({ key: j, x: q.c, y: q.r, h: 1 }))
    .filter((f) => f.key === i || !bekannt(t, f.key))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  return feldSenkrecht(offen, offen.find((f) => f.key === i)!, richtung)?.key ?? null;
}

/** Vorlesbare Beschriftung eines Kästchens: Lage zur gegebenen Zahl und Zustand */
export function zellLabel(t: Task, i: number): string {
  const g = gegebenIndex(t);
  if (i === g) return `Kästchen ${t.sol[g]}, gegeben`;
  const z = t.zellen!;
  const lage = benachbart(z[i], z[g]) ? `Kästchen ${lageWort(t, i, g)} ${t.sol[g]}` : `Kästchen in Zeile ${z[i].r + 1}, Spalte ${z[i].c + 1}`;
  const v = t.val[i];
  const zustand = t.st[i] === "ok" ? `${v}, richtig` : t.st[i] === "bad" ? `${v}, stimmt noch nicht` : v === "" ? "leer" : v;
  return `${lage}, ${zustand}`;
}

/** Felder der kleinen Tafel im Fenster nach dem Lösen (Stufe 1: 1 bis 20, sonst 1 bis 100) */
export function tafelFelder(t: Pick<Task, "tafel" | "sol" | "given">): TafelFeld[] {
  const raum = t.tafel!.raum, g = t.sol[gegebenIndex(t)];
  return Array.from({ length: raum }, (_, k) => { const n = TAFEL_START + k; return { zahl: n, imTeil: t.sol.includes(n), gegeben: n === g }; });
}
export const tafelName = (t: Pick<Task, "tafel">): string => (t.tafel!.raum === 20 ? "Zwanzigerfeld" : "Hundertertafel");
export const tafelLabel = (t: Pick<Task, "tafel" | "sol">): string => `${tafelName(t)}: dein Teil liegt bei ${[...t.sol].sort((a, b) => a - b).join(", ")}`;
