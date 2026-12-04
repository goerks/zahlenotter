/* Zahlenotter – Otter-Kiosk (Ticket 18): reine Logik ohne Oberfläche.
   Schweizer Münzen und Noten zählen («Betrag zählen») und Rückgeld durch Ergänzen («Rückgeld»).
   Alle Beträge intern in Rappen (ganze Zahlen). Dieses Modul importiert aus logic.ts nur Typen und bekommt den
   Zufall als Argument (kein Kreis beim Laden), wie puzzle.ts. */
import type { HintResult, Rng, SpielLogik, Task } from "./logic";

// ---------- Geld ----------
export type GeldArt = "rappen" | "franken" | "note";
export interface GeldStueck { wert: number; art: GeldArt; mm: number; breite?: number }
/** Echte Schweizer Werte (Rappen), fest sortiert. Münzen mit Durchmesser in mm, Noten mit Breite in mm (Höhe 70 mm). */
export const GELD: readonly GeldStueck[] = [
  { wert: 5, art: "rappen", mm: 17.15 },
  { wert: 10, art: "rappen", mm: 19.15 },
  { wert: 20, art: "rappen", mm: 21.05 },
  { wert: 50, art: "rappen", mm: 18.2 },
  { wert: 100, art: "franken", mm: 23.2 },
  { wert: 200, art: "franken", mm: 27.4 },
  { wert: 500, art: "franken", mm: 31.45 },
  { wert: 1000, art: "note", mm: 70, breite: 126 },
  { wert: 2000, art: "note", mm: 70, breite: 130 },
  { wert: 5000, art: "note", mm: 70, breite: 137 },
  { wert: 10000, art: "note", mm: 70, breite: 144 },
];
export const geldStueck = (wert: number): GeldStueck | undefined => GELD.find((g) => g.wert === wert);
export const istNote = (wert: number): boolean => wert >= 1000;

// ---------- Schreibweise (eine Quelle) ----------
/** «felder»: wie die Antwortfelder ab Klasse 2 («12 Fr. 0 Rp.», «0 Fr. 30 Rp.»); «franken»: Klasse 1 («12 Fr.»);
    «kurz»: Wegmarken, Sprünge und Zwischensummen ohne Nullteil («4 Fr.», «30 Rp.», «3 Fr. 50 Rp.»). Nie ein Dezimalpunkt. */
export type BetragForm = "felder" | "franken" | "kurz";
export function fmtBetrag(rp: number, form: BetragForm = "felder"): string {
  const fr = Math.floor(rp / 100), r = rp % 100;
  if (form === "franken") return `${fr} Fr.`;
  if (form === "kurz") return fr && r ? `${fr} Fr. ${r} Rp.` : fr ? `${fr} Fr.` : `${r} Rp.`;
  return `${fr} Fr. ${r} Rp.`;
}
/** Zum Vorlesen und in Plitschs Sätzen: «3 Franken 90», «4 Franken», «50 Rappen» */
export function vorlesBetrag(rp: number): string {
  const fr = Math.floor(rp / 100), r = rp % 100;
  return fr && r ? `${fr} Franken ${r}` : fr ? `${fr} Franken` : `${r} Rappen`;
}
/** Name eines Stücks für den Vorleser: «50 Rappen», «20 Franken» */
export const geldName = (wert: number): string => (wert >= 100 ? `${wert / 100} Franken` : `${wert} Rappen`);

// ---------- Stationen ----------
export type KioskArt = "betrag" | "rueckgeld";
export interface KioskDims {
  art: KioskArt;
  /** erlaubte Münzen (Betrag) */
  muenzen: number[];
  /** erlaubte Noten auf dem Tresen (Betrag) */
  noten: number[];
  stuecke: [number, number];
  /** Bereich der Summe in Rappen */
  summe: [number, number];
  geordnet: boolean;
  /** mindestens ein Franken- und ein Rappenstück (Münzen) */
  gemischt: boolean;
  /** Rappenstücke zusammen unter 1 Fr. */
  rappenUnter1: boolean;
  /** dieses Stück liegt in jeder Aufgabe */
  pflicht: number | null;
  /** Noten: Anzahl und höchstens so viele Münzen */
  notenAnzahl: [number, number];
  maxMuenzen: number;
  /** Rückgeld: Bezahlung und Mindestpreis je Bezahlung */
  bezahlt: number[];
  preisUeber: Record<number, number>;
  waren: string[];
}
const B = (d: Partial<KioskDims>): KioskDims => ({
  art: "betrag", muenzen: [], noten: [], stuecke: [2, 5], summe: [0, 0], geordnet: false, gemischt: false, rappenUnter1: false,
  pflicht: null, notenAnzahl: [0, 0], maxMuenzen: 8, bezahlt: [], preisUeber: {}, waren: [], ...d,
});
const FR = [100, 200, 500];
/** Stellschrauben je Station (technischer Entwurf, Abschnitt 3). Standard-Stationen 1c, 2c, 3d (für immer fest). */
export const KIOSK_DIMS: Record<string, KioskDims> = {
  "1a": B({ muenzen: FR, stuecke: [2, 5], summe: [300, 1000], geordnet: true }),
  "1b": B({ muenzen: FR, stuecke: [2, 5], summe: [300, 1000] }),
  "1c": B({ muenzen: FR, stuecke: [3, 7], summe: [1100, 2000] }),
  "2a": B({ muenzen: [10, 20, 50], stuecke: [2, 6], summe: [30, 90] }),
  "2b": B({ muenzen: [10, 20, 50, 100, 200], stuecke: [3, 7], summe: [5, 500], gemischt: true, rappenUnter1: true }),
  "2c": B({ muenzen: [10, 20, 50, 100, 200, 500], stuecke: [3, 8], summe: [5, 1000], gemischt: true, rappenUnter1: true, pflicht: 500 }),
  "3a": B({ muenzen: [5, 10, 20, 50, 100, 200, 500], stuecke: [3, 8], summe: [5, 1000], gemischt: true, pflicht: 5 }),
  "3b": B({ muenzen: [5, 10, 20, 50, 100, 200, 500], noten: [1000, 2000, 5000], stuecke: [3, 8], summe: [1100, 10000], notenAnzahl: [1, 3], maxMuenzen: 7 }),
  "3c": B({ art: "rueckgeld", bezahlt: [500, 1000], preisUeber: { 500: 200, 1000: 500 }, waren: ["Glace", "Gipfeli", "Apfel", "Sirup", "Weggli"] }),
  "3d": B({ art: "rueckgeld", bezahlt: [2000, 5000, 10000], preisUeber: { 2000: 1000, 5000: 2000, 10000: 5000 }, waren: ["Ball", "Buch", "Rucksack", "Spielzeugboot"] }),
};
/** Höchstens so viele gleiche Stücke auf dem Tresen */
export const MAX_GLEICHE = 4;

/** Artikel für Plitschs Satz «Ich kaufe ein Glace.» */
export const WARE_ARTIKEL: Record<string, string> = {
  Glace: "ein", Gipfeli: "ein", Apfel: "einen", Sirup: "einen", Weggli: "ein",
  Ball: "einen", Buch: "ein", Rucksack: "einen", Spielzeugboot: "ein",
};
/** «mit einem Fünfliber», «mit einer 10er-Note» */
export const mitStueck = (wert: number): string => (wert === 500 ? "mit einem Fünfliber" : `mit einer ${wert / 100}er-Note`);

// ---------- Aufgabe ----------
export interface KioskHilfe { ordnen: boolean; weg: boolean; vorzaehlen: boolean; vorzBezahlt: boolean; spruenge: boolean; spruengeBezahlt: boolean }
export interface KioskAufgabe {
  art: KioskArt;
  /** Betrag: Geld auf dem Tresen in Anzeige-Reihenfolge (Rp.) */
  stuecke: number[];
  /** Station 1a: von Anfang an geordnet */
  geordnet: boolean;
  preis?: number;
  bezahlt?: number;
  ware?: string;
  /** Betrag bzw. Rückgeld in Rp. */
  loesung: number;
  hilfe: KioskHilfe;
}
const leereHilfe = (): KioskHilfe => ({ ordnen: false, weg: false, vorzaehlen: false, vorzBezahlt: false, spruenge: false, spruengeBezahlt: false });

const ri = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T>(r: Rng, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
function mischen<T>(r: Rng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Ordnen: Noten vor Münzen, dann nach Wert absteigend (50 Rp. vor 20 Rp., obwohl kleiner), gleiche Stücke nebeneinander */
export const geordnet = (stuecke: readonly number[]): number[] => stuecke.slice().sort((a, b) => b - a);
const gleicheListe = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const summe = (a: readonly number[]) => a.reduce((s, v) => s + v, 0);

function betragGueltig(d: KioskDims, st: number[]): boolean {
  const s = summe(st);
  if (s < d.summe[0] || s > d.summe[1]) return false;
  const anz = new Map<number, number>();
  for (const v of st) anz.set(v, (anz.get(v) || 0) + 1);
  if ([...anz.values()].some((n) => n > MAX_GLEICHE)) return false;
  const rappen = st.filter((v) => v < 100), franken = st.filter((v) => v >= 100 && v < 1000);
  if (d.gemischt && (!rappen.length || !franken.length)) return false;
  if (d.rappenUnter1 && summe(rappen) >= 100) return false;
  if (d.pflicht != null && !st.includes(d.pflicht)) return false;
  return true;
}
/** Liegt ein Stück mehr als die Hälfte aller Stücke da (zum Beispiel 20 Rp. + 20 Rp.)? */
export const einStueckUeberwiegt = (st: readonly number[]): boolean => {
  const anz = new Map<number, number>();
  for (const v of st) anz.set(v, (anz.get(v) || 0) + 1);
  return Math.max(...anz.values()) * 2 > st.length;
};
/** Gewicht einer Menge beim Ziehen (Ticket 18, Rückmeldung von Michael «20 Rp. + 20 Rp.»): gemischte Mengen (kein Stück mehr als
    die Hälfte) 6, Mengen mit einem überwiegenden Stück 2, lauter gleiche Stücke 1. Die Grenzen der Station (AK-18.2) bleiben, und
    jede gültige Menge kann weiter vorkommen, nur seltener. */
export const mengenGewicht = (st: readonly number[]): number => (new Set(st).size === 1 ? 1 : einStueckUeberwiegt(st) ? 2 : 6);
/** Alle gültigen Mengen (Multimengen, absteigend sortiert) einer Münz-Station, einmal berechnet */
const mengenCache = new Map<KioskDims, { mengen: number[][]; gewichte: number[]; total: number }>();
export function gueltigeMengen(d: KioskDims): number[][] {
  return mengen(d).mengen;
}
function mengen(d: KioskDims): { mengen: number[][]; gewichte: number[]; total: number } {
  let c = mengenCache.get(d);
  if (c) return c;
  const werte = d.muenzen.slice().sort((a, b) => b - a);
  const liste: number[][] = [];
  const cur: number[] = [];
  const geh = (start: number) => {
    if (cur.length >= d.stuecke[0] && betragGueltig(d, cur)) liste.push(cur.slice());
    if (cur.length === d.stuecke[1]) return;
    for (let i = start; i < werte.length; i++) {
      if (cur.filter((v) => v === werte[i]).length >= MAX_GLEICHE) continue;
      cur.push(werte[i]); geh(i); cur.pop();
    }
  };
  geh(0);
  const gewichte = liste.map(mengenGewicht);
  c = { mengen: liste, gewichte, total: gewichte.reduce((a, b) => a + b, 0) };
  mengenCache.set(d, c);
  return c;
}
function zieheMenge(rng: Rng, d: KioskDims): number[] {
  const c = mengen(d);
  if (!c.mengen.length) throw new Error("Kiosk-Generator: keine Aufgabe gefunden (Betrag)");
  let x = rng() * c.total;
  for (let i = 0; i < c.mengen.length; i++) { x -= c.gewichte[i]; if (x < 0) return c.mengen[i].slice(); }
  return c.mengen[c.mengen.length - 1].slice();
}
function genBetrag(rng: Rng, d: KioskDims): number[] {
  let st: number[] | null = null;
  if (d.noten.length) {
    // Mit Noten (3b) ist die Auswahl gross genug: wie bisher Stücke einzeln ziehen und prüfen
    for (let versuch = 0; versuch < 400 && !st; versuch++) {
      const nN = ri(rng, d.notenAnzahl[0], d.notenAnzahl[1]);
      const nM = ri(rng, Math.max(0, d.stuecke[0] - nN), Math.min(d.maxMuenzen, d.stuecke[1] - nN));
      const z = [...Array.from({ length: nN }, () => pick(rng, d.noten)), ...Array.from({ length: nM }, () => pick(rng, d.muenzen))];
      if (betragGueltig(d, z)) st = z;
    }
    if (!st) throw new Error("Kiosk-Generator: keine Aufgabe gefunden (Betrag)");
  } else {
    // Nur Münzen (1a bis 3a): eine der gültigen Mengen, gemischte bevorzugt (mehr Vielfalt, Ticket 18)
    st = zieheMenge(rng, d);
  }
  if (d.geordnet) return geordnet(st);
  // Anzeige-Reihenfolge aus dem Seed; liegen mindestens zwei verschiedene Werte da, nie zufällig schon geordnet
  const sortiert = geordnet(st);
  let anz = mischen(rng, st);
  if (new Set(st).size > 1 && gleicheListe(anz, sortiert)) anz = mischen(rng, st);
  if (new Set(st).size > 1 && gleicheListe(anz, sortiert)) anz = [...anz.slice(1), anz[0]];
  return anz;
}
function genRueckgeld(rng: Rng, d: KioskDims): { preis: number; bezahlt: number; ware: string } {
  for (let versuch = 0; versuch < 400; versuch++) {
    const bezahlt = pick(rng, d.bezahlt);
    const unten = d.preisUeber[bezahlt];
    // Preis in 5-Rp.-Schritten, über der nächstkleineren Zahlungsstufe, unter (bezahlt − 1 Fr.): zwei Sprünge im Weg
    const preis = ri(rng, unten / 5 + 1, (bezahlt - 105) / 5) * 5;
    if (preis % 100 === 0) continue; // kein glatter Franken
    if (Math.ceil(preis / 100) * 100 >= bezahlt) continue;
    const rueck = bezahlt - preis;
    if (rueck <= 0 || rueck === preis) continue; // Rückgeld nie gleich dem Preis, immer grösser als 0
    return { preis, bezahlt, ware: pick(rng, d.waren) };
  }
  throw new Error("Kiosk-Generator: keine Aufgabe gefunden (Rückgeld)");
}

/** Lösung als Felder: Klasse 1 [Fr.], sonst [Fr., Rp.] */
export const felderAus = (rp: number, level: number): number[] => (level === 1 ? [Math.floor(rp / 100)] : [Math.floor(rp / 100), rp % 100]);

export function genKiosk(rng: Rng, station: string): { sol: number[]; given: boolean[]; kiosk: KioskAufgabe } {
  const d = KIOSK_DIMS[station];
  const level = +station[0];
  let kiosk: KioskAufgabe;
  if (d.art === "betrag") {
    const st = genBetrag(rng, d);
    kiosk = { art: "betrag", stuecke: st, geordnet: d.geordnet, loesung: summe(st), hilfe: leereHilfe() };
  } else {
    const r = genRueckgeld(rng, d);
    kiosk = { art: "rueckgeld", stuecke: [], geordnet: false, preis: r.preis, bezahlt: r.bezahlt, ware: r.ware, loesung: r.bezahlt - r.preis, hilfe: leereHilfe() };
  }
  const sol = felderAus(kiosk.loesung, level);
  // Station 2a: Fr. ist mit 0 vorgegeben, damit das Kind die Form «0 Fr. 70 Rp.» sieht
  const given = sol.map((_, i) => station === "2a" && i === 0);
  return { sol, given, kiosk };
}

/** Schlüssel der sichtbaren Aufgabe (AK-18.19): Betrag = dieselben Stücke (Reihenfolge egal), Rückgeld = derselbe Kauf
    (Preis und Bezahlung; eine andere Ware mit denselben Zahlen gilt als dieselbe Aufgabe) */
export function schluesselKiosk(k: KioskAufgabe): string {
  return k.art === "betrag" ? "b" + geordnet(k.stuecke).join("+") : "r" + k.preis + "/" + k.bezahlt;
}

export function tagsOfKiosk(k: KioskAufgabe): string[] {
  const tags = ["art-" + k.art];
  if (k.art === "betrag") {
    tags.push("stuecke-" + k.stuecke.length);
    const rappen = k.stuecke.filter((v) => v < 100);
    if (!rappen.length) tags.push("nur-franken"); else tags.push("rappen");
    if (k.stuecke.includes(5)) tags.push("fuenf-rappen");
    if (k.stuecke.some(istNote)) tags.push("noten");
    if (summe(rappen) >= 100) tags.push("buendeln");
    tags.push(k.geordnet ? "geordnet" : "durcheinander");
  } else tags.push("bezahlt-" + k.bezahlt);
  return tags;
}

// ---------- Eingabe und Prüfen ----------
const K = (t: Task): KioskAufgabe => t.kiosk as KioskAufgabe;
/** Fr. höchstens 3 Ziffern, Rp. höchstens 2 */
export const maxStellen = (_t: Task, i: number): number => (i === 1 ? 2 : 3);
/** Wert eines Felds, wie es gerade dasteht (vorgegeben oder richtig: die Lösung) */
const feldWert = (t: Task, i: number): number => (t.given[i] || t.st[i] === "ok" ? t.sol[i] : Number(t.val[i]));
const offen = (t: Task, i: number): boolean => !t.given[i] && t.st[i] !== "ok";

/** Vor dem Prüfen (kein Fehler, nie stillschweigend 0): «leer2» (beide Felder leer), «leerRp» (nur noch das Feld Rp. leer,
    Franken eingetippt), «leer1» (genau ein leeres Feld, z. B. Klasse 1 oder 2a) oder «rp5» (Rappen nicht 0, 5 … 95). */
export function vorpruefung(t: Task): string | null {
  const leer = t.sol.map((_, i) => i).filter((i) => offen(t, i) && t.val[i] === "");
  if (leer.length > 1) return "leer2";
  if (leer.length === 1) return leer[0] === 1 && !t.given[0] ? "leerRp" : "leer1";
  if (t.sol.length === 2 && offen(t, 1) && Number(t.val[1]) % 5 !== 0) return "rp5";
  return null;
}
/** Nach «falsch»: welcher Satz von Plitsch passt (nur Rückmeldung, wird nicht gespeichert). Feste Reihenfolge. */
export function befund(t: Task): string {
  const k = K(t);
  const zwei = t.sol.length === 2;
  const fr = feldWert(t, 0), rp = zwei ? feldWert(t, 1) : 0;
  const antwort = fr * 100 + rp;
  if (k.art === "rueckgeld" && antwort === k.preis) return "preis";
  if (k.art === "rueckgeld" && antwort === k.bezahlt) return "bezahlt";
  if (!zwei) return "fr1";
  if (fr !== rp && fr === t.sol[1] && rp === t.sol[0]) return "vertauscht";
  const badFr = t.st[0] === "bad", badRp = t.st[1] === "bad";
  if (badFr && !badRp) return "nurFr";
  if (badRp && !badFr) return "nurRp";
  return "beide";
}

// ---------- Hilfen ----------
/** Zwischensummen beim Vorzählen in geordneter Reihenfolge; die letzte bleibt offen (null = «?») */
export function zwischensummen(t: Task): (number | null)[] {
  let s = 0;
  const st = geordnet(K(t).stuecke);
  return st.map((v, i) => { s += v; return i === st.length - 1 ? null : s; });
}
/** Weg beim Rückgeld: Preis, nächster ganzer Franken, Bezahltes */
export function wegPunkte(t: Task): number[] {
  const k = K(t);
  return [k.preis!, Math.ceil(k.preis! / 100) * 100, k.bezahlt!];
}
export function spruenge(t: Task): number[] {
  const w = wegPunkte(t);
  return [w[1] - w[0], w[2] - w[1]];
}
/** Anzeige-Reihenfolge jetzt: geordnet (1a, «Ordnen», «Vorzählen») oder wie aus dem Seed */
export const anzeigeStuecke = (t: Task): number[] => {
  const k = K(t);
  return k.geordnet || k.hilfe.ordnen ? geordnet(k.stuecke) : k.stuecke.slice();
};
/** Gibt es einen Werkzeugknopf? Nicht in Station 1a (das Geld liegt schon geordnet). */
export const hatWerkzeug = (t: Task): boolean => !K(t).geordnet;

export function ordnenSatz(t: Task): string {
  const st = K(t).stuecke;
  return "Ich lege das Geld der Reihe nach, vom grössten Wert zum kleinsten." + (st.includes(50) && st.includes(20) ? " Achtung: Das 50-Rappen-Stück ist klein, aber mehr wert." : "");
}
export function wegSatz(t: Task): string {
  const w = wegPunkte(t);
  return `Zähle vom Preis weiter: erst bis ${vorlesBetrag(w[1])}, dann bis ${vorlesBetrag(w[2])}.`;
}

/** Werkzeug (gratis, ein und aus): «Ordnen»/«Durcheinander» bzw. «Weg zeigen»/«Weg ausblenden» */
export function werkzeug(t: Task): { on: boolean; cost: 0 | 1; text: string } {
  const k = K(t);
  if (k.art === "betrag") {
    if (k.hilfe.ordnen) { k.hilfe.ordnen = false; k.hilfe.vorzaehlen = false; return { on: false, cost: 0, text: "Das Geld liegt wieder wie vorher. Du kannst es wieder ordnen, wenn du willst." }; }
    k.hilfe.ordnen = true;
    return { on: true, cost: 0, text: ordnenSatz(t) };
  }
  if (k.hilfe.weg) { k.hilfe.weg = false; return { on: false, cost: 0, text: "Der Weg ist weg. Du kannst ihn wieder zeigen, wenn du willst." }; }
  k.hilfe.weg = true;
  return { on: true, cost: 0, text: wegSatz(t) };
}

/** Kosten der Hilfe Stufe 1: Vorzählen in Klasse 1 gratis, sonst 1 Hilfepunkt einmal je Aufgabe; Sprünge 1 Hilfepunkt einmal */
export function hilfeKosten(t: Task): 0 | 1 {
  if (t.hintStage > 0) return 1; // Stufe 2: Feld aufdecken
  const k = K(t);
  if (k.art === "betrag") return t.level === 1 || k.hilfe.vorzBezahlt ? 0 : 1;
  return k.hilfe.spruengeBezahlt ? 0 : 1;
}

/** Hilfe Stufe 1 (Stufe 2 «Aufdecken» macht applyHint wie bei allen Spielen) */
export function kioskHilfe(t: Task): HintResult {
  const k = K(t);
  const cell = t.sol.findIndex((_, i) => offen(t, i));
  if (k.art === "betrag") {
    const kosten = hilfeKosten(t);
    if (kosten) { t.hintsUsed += 1; k.hilfe.vorzBezahlt = true; }
    k.hilfe.ordnen = true; k.hilfe.vorzaehlen = true;
    const zs = zwischensummen(t).filter((v): v is number => v !== null).slice(0, 3).map(vorlesBetrag);
    const letztes = geordnet(k.stuecke).slice(-1)[0];
    const schluss = istNote(letztes) ? "Die letzte Note zählst du!" : "Die letzte Münze zählst du!";
    return { cell: cell < 0 ? null : cell, text: (zs.length ? `Ich zähle vor: ${zs.join(", ")} … ` : "") + schluss };
  }
  if (!k.hilfe.spruengeBezahlt) { t.hintsUsed += 1; k.hilfe.spruengeBezahlt = true; }
  k.hilfe.weg = true; k.hilfe.spruenge = true;
  return { cell: cell < 0 ? null : cell, text: "Zähle die zwei Sprünge zusammen." };
}

/** Papierblatt Stufe 3 (Standard 3d): Aufgaben 1 bis 4 aus Station 3b, 5 und 6 aus 3d. Blätter mit Stationsbuchstaben sind rein. */
export const blattStation = (station: string, nr: number): string => (station === "3d" ? (nr <= 4 ? "3b" : "3d") : station);

export const KIOSK_LOGIK: SpielLogik = {
  blattAnzahl: 6,
  erzeuge: (rng, station) => genKiosk(rng, station),
  etiketten: (t) => tagsOfKiosk(K(t)),
  schluessel: (t) => schluesselKiosk(K(t)),
  blattStation,
  maxStellen,
  vorpruefung,
  befund,
  hilfe: kioskHilfe,
  hilfeKosten,
  werkzeug,
};
