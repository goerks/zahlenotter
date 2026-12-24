/* Zahlenotter – Otter-Sudoku (Ticket 36): Darstellung als HTML-Text (ohne DOM, in Vitest testbar).
   Gitter als CSS-Raster: feine Linien sind die Lücke (--sd-luecke), Rand und Kästchengrenzen dicke Rahmen (.sd-kasten) über
   den Lücken, Bänder der Hilfe und des Doppels (.sd-band) als gestrichelte gelbe Rahmen über den Feldern. Zeichen als SVG im
   Code: Formen (Kreis, Dreieck, Quadrat, Kreuz) oder Otter-Bilder (Fisch, Muschel, Stein, Seerose), Farben nur über Klassen und
   die Tokens --sd-… in style.css; hier steht kein Farbwert und kein px-Wert. Auf dem Papier immer Formen (Entscheid von Michael).
   Importiert muschel-ui.ts nicht (kein Lernspiel hängt vom Belohnungsspiel ab). */
import type { Level, Task } from "./logic";
import type { BrettOptionen, BrettZustand, SpielAnsicht } from "./spielansicht";
import type { Taste } from "./leiste";
import type { EinheitRef, SudokuAufgabe } from "./sudoku";
import { SUDOKU_DIMS, doppelSichtbar, durchgestrichen, hilfeSichtbar, kaestchenMass, sicher } from "./sudoku";

const SD = (t: Task): SudokuAufgabe => t.sudoku as SudokuAufgabe;
export type Darstellung = "formen" | "otter" | "zahlen";

// ---------- Zeichen ----------
/** Formen (Detail-Design UX): 1 Kreis, 2 Dreieck, 3 Quadrat, 4 Kreuz; jede Form hat Füllung und dunklen Rand (.f) */
const FORMEN: readonly string[] = [
  '<circle class="f" cx="50" cy="50" r="38"/>',
  '<path class="f" d="M50 11 L90 85 H10 Z"/>',
  '<rect class="f" x="15" y="15" width="70" height="70" rx="6"/>',
  '<path class="f" d="M31 14 L50 33 L69 14 L86 31 L67 50 L86 69 L69 86 L50 67 L31 86 L14 69 L33 50 L14 31 Z"/>',
];
/** Otter-Bilder: 1 Fisch, 2 Muschel, 3 Stein, 4 Seerose (Seerose ohne grüne Blätter: nie grün oder orange) */
const OTTER: readonly string[] = [
  '<path class="f" d="M8 50 Q30 22 62 34 L88 18 L82 50 L88 82 L62 66 Q30 78 8 50 Z"/><circle class="a" cx="27" cy="46" r="5"/>',
  '<path class="f" d="M50 88 L12 44 Q16 14 50 12 Q84 14 88 44 Z"/><path class="r" d="M50 86 L26 22 M50 86 L50 14 M50 86 L74 22 M50 86 L16 42 M50 86 L84 42"/>',
  '<path class="f" d="M14 64 Q10 42 28 30 Q42 18 62 24 Q86 30 90 54 Q92 76 68 82 Q40 88 22 80 Q14 74 14 64 Z"/><ellipse class="l" cx="40" cy="40" rx="12" ry="6"/>',
  '<g class="f"><ellipse cx="50" cy="26" rx="12" ry="22"/><ellipse cx="50" cy="26" rx="12" ry="22" transform="rotate(72 50 50)"/><ellipse cx="50" cy="26" rx="12" ry="22" transform="rotate(144 50 50)"/><ellipse cx="50" cy="26" rx="12" ry="22" transform="rotate(216 50 50)"/><ellipse cx="50" cy="26" rx="12" ry="22" transform="rotate(288 50 50)"/></g><circle class="m" cx="50" cy="50" r="12"/>',
];
const FORM_NAME = ["Kreis", "Dreieck", "Quadrat", "Kreuz"], FORM_KLASSE = ["kreis", "dreieck", "quadrat", "kreuz"];
const OTTER_NAME = ["Fisch", "Muschel", "Stein", "Seerose"], OTTER_KLASSE = ["fisch", "muschel", "stein", "seerose"];
const FORM_ARTIKEL = ["der", "das", "das", "das"], OTTER_ARTIKEL = ["der", "die", "der", "die"];

/** Darstellung einer Aufgabe: Zahlen ab 2a; in 1a bis 1c die Wahl des Kindes (t.anzeige), ohne Wahl Formen */
export const darstellung = (t: Task): Darstellung => (SD(t).zeichen === "zahlen" ? "zahlen" : t.anzeige === "otter" ? "otter" : "formen");
/** Name eines Werts zum Vorlesen: «Kreis», «Fisch», «3» */
export function zeichenName(d: Darstellung, v: number): string {
  return d === "zahlen" ? String(v) : (d === "otter" ? OTTER_NAME : FORM_NAME)[v - 1];
}
/** Name mit Artikel für Sätze: «der Kreis», «die Muschel», «die 3» */
export function zeichenMitArtikel(d: Darstellung, v: number): string {
  if (d === "zahlen") return "die " + v;
  return d === "otter" ? `${OTTER_ARTIKEL[v - 1]} ${OTTER_NAME[v - 1]}` : `${FORM_ARTIKEL[v - 1]} ${FORM_NAME[v - 1]}`;
}
/** Zeichen als HTML: SVG (Form oder Otter-Bild) bzw. Ziffer */
export function zeichenHtml(d: Darstellung, v: number): string {
  if (d === "zahlen") return `<span class="sd-ziffer">${v}</span>`;
  const otter = d === "otter";
  const klasse = (otter ? OTTER_KLASSE : FORM_KLASSE)[v - 1];
  return `<svg class="sd-z sd-${klasse}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${(otter ? OTTER : FORMEN)[v - 1]}</svg>`;
}
const HAKEN = '<svg class="sd-haken" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 13l4 4L19 7"/></svg>';

// ---------- Gitter ----------
/** Lage im Raster: zwischen den Kästchen liegt eine schmale Spur (dicke Grenze), darum zählt jede Grenze eine Spur mehr */
function spuren(t: Task): { r: (z: number) => number; c: (s: number) => number; vorlage: (n: number, k: number) => string } {
  const s = SD(t), { b, h } = s.kaestchen ? kaestchenMass(s.n) : { b: s.n, h: s.n };
  const vorlage = (n: number, k: number): string => Array.from({ length: n }, (_, i) => (i > 0 && i % k === 0 ? "var(--sd-kgrenze) " : "") + "var(--sd-feld)").join(" ");
  return { r: (z) => z + Math.floor(z / h) + 1, c: (sp) => sp + Math.floor(sp / b) + 1, vorlage };
}
/** Grid-Bereich einer Einheit (für Rahmen und Bänder) */
function bereich(t: Task, e: EinheitRef): string {
  const s = SD(t), sp = spuren(t), n = s.n;
  if (e.art === "zeile") return `grid-row:${sp.r(e.nr)};grid-column:1 / -1`;
  if (e.art === "spalte") return `grid-column:${sp.c(e.nr)};grid-row:1 / -1`;
  const { b, h } = kaestchenMass(n), proZeile = n / b;
  const r0 = Math.floor(e.nr / proZeile) * h, c0 = (e.nr % proZeile) * b;
  return `grid-row:${sp.r(r0)} / span ${h};grid-column:${sp.c(c0)} / span ${b}`;
}
const zustandWort = (st: string): string => (st === "ok" ? ", richtig" : st === "bad" ? ", stimmt noch nicht" : "");

function feldHtml(t: Task, ti: number, i: number, z: BrettZustand, d: Darstellung): string {
  const n = SD(t).n, r = Math.floor(i / n), c = i % n, sp = spuren(t);
  const lage = `grid-row:${sp.r(r)};grid-column:${sp.c(c)}`;
  const wo = `Zeile ${r + 1}, Spalte ${c + 1}`;
  if (t.given[i]) return `<div class="cell sd-feld given" style="${lage}" role="gridcell" aria-label="${wo}: ${zeichenName(d, t.sol[i])}, vorgegeben">${zeichenHtml(d, t.sol[i])}</div>`;
  const st = t.st[i], v = st === "ok" ? t.sol[i] : t.val[i] === "" ? 0 : Number(t.val[i]);
  const inhalt = v ? zeichenHtml(d, v) : "";
  const name = `${wo}: ${v ? zeichenName(d, v) : "leer"}${zustandWort(st)}`;
  if (st === "ok") return `<div class="cell sd-feld blank ok" style="${lage}" role="gridcell" aria-label="${name}">${inhalt}${HAKEN}</div>`;
  let cls = "cell sd-feld blank" + (st === "bad" ? " bad" : "");
  if (z.aktiv === i) cls += " active";
  if (z.hinweis === i) cls += " sd-hilfe" + (z.frisch ? " puls" : "");
  return `<button class="${cls}" style="${lage}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${name}">${inhalt}</button>`;
}

/** Papierblatt: immer Formen (Entscheid von Michael), schwarz umrandet und hell gefüllt; Lösung blau für die Eltern */
function blattHtml(t: Task, sol: boolean): string {
  const s = SD(t), n = s.n, { b, h } = s.kaestchen ? kaestchenMass(n) : { b: n, h: n };
  const d: Darstellung = s.zeichen === "zahlen" ? "zahlen" : "formen";
  const zellen = t.sol.map((v, i) => {
    const r = Math.floor(i / n), c = i % n;
    const cls = ["cell"];
    if (c < n - 1 && (c + 1) % b === 0) cls.push("kr");
    if (r < n - 1 && (r + 1) % h === 0) cls.push("ku");
    if (c === n - 1) cls.push("letzte-spalte");
    if (r === n - 1) cls.push("letzte-zeile");
    if (t.given[i]) return `<div class="${cls.join(" ")} given">${zeichenHtml(d, v)}</div>`;
    return `<div class="${cls.join(" ")} blank">${sol ? `<span class="sol">${zeichenHtml(d, v)}</span>` : ""}</div>`;
  }).join("");
  return `<div class="sd-blatt sd-n${n}" style="--sd-n:${n}">${zellen}</div>`;
}

export function brettHtml(t: Task, ti: number, o: BrettOptionen, z: BrettZustand): string {
  if (o.static) return blattHtml(t, !!o.sol);
  const s = SD(t), n = s.n, sp = spuren(t), d = darstellung(t);
  const { b, h } = s.kaestchen ? kaestchenMass(n) : { b: n, h: n };
  const zeilen = Array.from({ length: n }, (_, r) => `<div class="sd-zeile" role="row">${Array.from({ length: n }, (_, c) => feldHtml(t, ti, r * n + c, z, d)).join("")}</div>`).join("");
  // Rahmen: ohne Kästchen einer um alles, mit Kästchen je Kästchen einer (die Lücken dazwischen werden so dick und dunkel)
  const rahmen = s.kaestchen
    ? Array.from({ length: n }, (_, k) => `<div class="sd-kasten" style="${bereich(t, { art: "kaestchen", nr: k })}" aria-hidden="true"></div>`).join("")
    : '<div class="sd-kasten" style="grid-row:1 / -1;grid-column:1 / -1" aria-hidden="true"></div>';
  const hilfe = hilfeSichtbar(t), doppel = doppelSichtbar(t);
  const baender = (hilfe ? hilfe.einheiten : doppel ? [doppel.einheit] : [])
    .map((e) => `<div class="sd-band" style="${bereich(t, e)}" aria-hidden="true"></div>`).join("");
  // Platz für Linien und Rand in der Breite bzw. Höhe (für die Formel der Feldgrösse in style.css)
  const linien = (k: number) => `calc(${n - 1} * var(--sd-luecke) + ${n / k - 1} * var(--sd-kgrenze) + 2 * var(--sd-rand))`;
  const stil = `--sd-n:${n};--sd-linien:${linien(b)};--sd-linien-h:${linien(h)};grid-template-columns:${sp.vorlage(n, b)};grid-template-rows:${sp.vorlage(n, h)}`;
  return `<div class="sd-buehne"><div class="sd-gitter sd-n${n}${s.kaestchen ? " mit-kaestchen" : ""}${t.solved ? " geloest" : ""}" role="grid" aria-label="Rätsel ${n} mal ${n}" style="${stil}">${zeilen}${rahmen}${baender}</div></div>`;
}

// ---------- Leiste ----------
/** Tasten der Leiste: nur die Zeichen des Rätsels (Entscheid von Michael), in 1a bis 1c Formen bzw. Otter-Bilder, sonst Zahlen;
    im Prüfmodus fehlt t.anzeige, also Formen. Durchgestrichen bei Hilfe 2. */
export function tasten(t: Task): readonly Taste[] {
  const d = darstellung(t), durch = durchgestrichen(t);
  return Array.from({ length: SD(t).n }, (_, k) => {
    const v = k + 1;
    return { wert: v, inhalt: zeichenHtml(d, v), name: zeichenName(d, v), durch: durch.includes(v) };
  });
}

// ---------- Zeichenwahl ----------
const WAHL_FORMEN = '<svg class="sd-wahl-bild" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g class="sd-z sd-kreis"><circle class="f" cx="34" cy="38" r="24"/></g><g class="sd-z sd-dreieck"><path class="f" d="M68 46 L92 90 H44 Z"/></g></svg>';
const WAHL_OTTER = `<svg class="sd-wahl-bild sd-z sd-fisch" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${OTTER[0]}</svg>`;
/** Zeichenwahl rechts im Auftrag, nur in 1a bis 1c (Detail-Design UX, Abschnitt 3); Knöpfe mit aria-pressed */
export function bannerZusatz(t: Task): string {
  if (SD(t).zeichen !== "formen") return "";
  const otter = t.anzeige === "otter";
  const knopf = (wert: string, bild: string, wort: string, name: string, an: boolean) =>
    `<button class="sd-wahl-knopf${an ? " on" : ""}" data-act="anzeige" data-v="${wert}" aria-pressed="${an}" aria-label="${name}">${bild}<span class="sd-wahl-wort" aria-hidden="true">${wort}</span></button>`;
  return `<div class="sd-wahl" role="group" aria-label="Zeichen wählen">${knopf("formen", WAHL_FORMEN, "Formen", "Formen", !otter)}${knopf("otter", WAHL_OTTER, "Otter", "Otter-Bilder", otter)}</div>`;
}
/** Satz nach dem Umschalten; bei gelöster Aufgabe schweigt Plitsch */
export const anzeigeSatz = (t: Task, wert: string): string | null =>
  t.solved ? null : wert === "otter" ? "Jetzt mit Otter-Bildern. Deine Antworten bleiben." : "Jetzt mit Formen. Deine Antworten bleiben.";

// ---------- Sätze ----------
export const SUDOKU_SAETZE: Record<string, string> = {
  leer: "Fülle erst alle leeren Felder aus, dann prüfe ich.",
  fast: "Fast! Die orangen Felder stimmen noch nicht.",
  // Wird im Sudoku nie gebraucht (keine Fehlerart «knapp»); mit Leerzeichen vorne wie in allen Spielen
  knapp: "",
  tippen: "Trage ein, was auf deinem Papierblatt steht. Tippe ein leeres Feld an.",
  blatt: "Tippe ein leeres Feld an und wähle, was auf deinem Papier steht.",
};
const ZUSATZ = " Soll ich helfen? Tippe auf Hilfe.";
const IN_DER: Record<string, string> = { doppelZeile: "In dieser Zeile", doppelSpalte: "In dieser Spalte", doppelKaestchen: "In diesem Kästchen" };
/** Sätze nach «falsch» mit dem Namen des Zeichens (Detail-Design UX); ab der zweiten falschen Prüfung das Angebot der Hilfe */
export function satz(t: Task, key: string): string | null {
  const s = SD(t), zusatz = s.falsch >= 2 ? ZUSATZ : "";
  if (IN_DER[key] && s.doppel) return `Fast! ${IN_DER[key]} ist ${zeichenMitArtikel(darstellung(t), s.doppel.wert)} zweimal.${zusatz}`;
  if (key === "fast" || IN_DER[key]) return SUDOKU_SAETZE.fast + zusatz;
  return SUDOKU_SAETZE[key] ?? null;
}

export function auftrag(t: Task): string {
  const s = SD(t);
  if (s.zeichen === "formen") return "Jedes Zeichen einmal in jeder Zeile und Spalte.";
  return s.kaestchen ? "Jede Zahl einmal in jeder Zeile, Spalte und jedem Kästchen." : "Jede Zahl einmal in jeder Zeile und Spalte.";
}
/** Startsatz der ersten Aufgabe je Station (k = 0) erklärt das Neue (UX, Klärungen vor dem Bau, Variante A) */
const START: Record<string, string> = {
  "1a": "In jeder Zeile fehlt ein Zeichen. Welches?",
  "1b": "Jetzt sind es 4 Zeichen. Schau in jede Zeile und jede Spalte.",
  "1c": "Schau Zeile und Spalte zusammen an. Dann weisst du es.",
  "2a": "Jetzt mit Zahlen. Die Regel bleibt gleich.",
  "2b": "Mehr Lücken! Fang dort an, wo schon viele Zahlen stehen.",
  "2c": "Neu: die dicken Linien. Auch im Kästchen steht jede Zahl einmal.",
  "2d": "Nur wenige Zahlen sind da. Du schaffst das!",
  "3a": "Jetzt bis 6. Fang dort an, wo fast alles voll ist.",
  "3b": "Neu: Wo kann eine Zahl noch hin? Manchmal passt sie nur an einen Platz.",
  "3c": "Ein grosses Rätsel. Nimm dir Zeit.",
};
export function startSatz(t: Task, k: number): string {
  const s = SD(t), j = k % 3;
  if (j === 0) return START[t.station];
  if (s.zeichen === "formen") {
    if (j === 1) return "Tippe ein leeres Feld an. Dann tippe auf ein Zeichen.";
    return t.anzeige === "otter" ? "Magst du lieber Formen? Tippe oben auf den Kreis." : "Magst du lieber Otter-Bilder? Tippe oben auf den Fisch.";
  }
  if (s.kaestchen) return j === 1 ? "Schau auch in die Kästchen. Wo stehen schon viele Zahlen?" : "Zeile, Spalte, Kästchen: Jede Zahl einmal.";
  return j === 1 ? "Fang dort an, wo schon viele Zahlen stehen." : "Schau Zeile und Spalte zusammen an.";
}
export function geloestSatz(t: Task): string {
  const s = SD(t);
  if (s.zeichen === "formen") return "Jedes Zeichen steht in jeder Zeile und Spalte genau einmal. Super geknobelt!";
  return s.kaestchen ? "Jede Zahl steht in jeder Zeile, Spalte und jedem Kästchen genau einmal. Super geknobelt!" : "Jede Zahl steht in jeder Zeile und Spalte genau einmal. Super geknobelt!";
}
/** Satz beim Tippen: ohne offenes Feld ein Hinweis, nach dem letzten leeren Feld «Prüfen»; sonst schweigt Plitsch */
export function eingabeSatz(t: Task, i: number | null, gefuellt: boolean): string | null {
  if (i == null) return "Tippe zuerst ein leeres Feld an.";
  if (gefuellt && t.sol.every((_, j) => sicher(t, j) || t.val[j] !== "")) return "Alle Felder sind voll. Tippe auf Prüfen.";
  return null;
}

// ---------- Papierblatt ----------
/** Zeichen- bzw. Zahlenzeile und Anleitung (UX, Klärungen vor dem Bau, Befund 8) */
export function blattAnleitung(sheet: { level: Level; station: string }): string {
  const d = SUDOKU_DIMS[sheet.station] || SUDOKU_DIMS["1c"];
  if (d.zeichen === "formen") {
    const formen = Array.from({ length: d.n }, (_, k) => `<span class="sd-zz">${zeichenHtml("formen", k + 1)}${FORM_NAME[k]}</span>`).join("");
    return `<p class="instr">Male in jedes leere Feld das Zeichen, das fehlt. Jedes Zeichen einmal in jeder Zeile und Spalte.</p><div class="sd-zeichenzeile">Diese Zeichen gibt es:${formen}</div>`;
  }
  const text = d.kaestchen
    ? "Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile, Spalte und jedem Kästchen. Die dicken Linien zeigen die Kästchen."
    : "Schreibe in jedes leere Feld die Zahl, die fehlt. Jede Zahl einmal in jeder Zeile und Spalte.";
  return `<p class="instr">${text}</p><div class="sd-zeichenzeile">Diese Zahlen gibt es: ${Array.from({ length: d.n }, (_, k) => k + 1).join(" ")}</div>`;
}
export const blattFussFuer = (sheet: { level: Level; station: string }): string =>
  (SUDOKU_DIMS[sheet.station] || SUDOKU_DIMS["1c"]).kaestchen ? "Fertig? Schau jede Zeile, Spalte und jedes Kästchen nochmals an!" : "Fertig? Schau jede Zeile und Spalte nochmals an!";

export const SUDOKU_ANSICHT: SpielAnsicht = {
  brett: brettHtml,
  platz: () => "",
  auftrag,
  werkzeugKnopf: () => "",
  saetze: SUDOKU_SAETZE,
  satz,
  startSatz,
  wechselSatz: () => null,
  fensterZeile: () => "",
  blattAnleitung,
  blattFuss: "Fertig? Schau jede Zeile und Spalte nochmals an!",
  blattFussFuer,
  geloest: "Sudokus gelöst",
  blattWahl: "Otter-Sudoku (2 bis 6 Gitter)",
  geloestSatz,
  nachLoesenMs: () => 0,
  tasten,
  bannerZusatz,
  anzeigeSatz,
  eingabeSatz,
};
