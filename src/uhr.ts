/* Zahlenotter – Otter-Uhr (Ticket 19): reine Logik ohne Oberfläche.
   Analoge Uhr ablesen (volle, halbe, Viertelstunden, Fünfer, jede Minute) und Zeitspannen. Nur Ziffern, keine Sprechweise
   (Entscheid von Michael, 3. Dezember 2026). Dieses Modul importiert aus logic.ts nur Typen und bekommt den Zufall als
   Argument (kein Kreis beim Laden), wie kiosk.ts. */
import type { ErrorKind, HintResult, Rng, SpielLogik, Task } from "./logic";

// ---------- Zeiger (eine Quelle für Generator, Löser und Zeichnung) ----------
/** Winkel in Grad im Uhrzeigersinn ab der 12: Stundenzeiger (h mod 12) · 30 + m · 0,5, Minutenzeiger m · 6 */
export function zeigerWinkel(h: number, m: number): { stunde: number; minute: number } {
  return { stunde: (h % 12) * 30 + m * 0.5, minute: m * 6 };
}
/** Kleinster Winkel zwischen den beiden Zeigern (0° bis 180°) */
export function zeigerAbstand(h: number, m: number): number {
  const w = zeigerWinkel(h, m);
  const d = Math.abs(w.stunde - w.minute) % 360;
  return Math.min(d, 360 - d);
}
/** Mindestabstand der Zeiger am Bildschirm (Detail-Design, Abschnitt 2) */
export const MIN_ABSTAND = 12;
/** Ausnahme (Entscheid von Michael, 5. Dezember 2026): volle Stunden und Viertel kommen vor, auch wenn sich die Zeiger
    fast decken (12:00, 3:15, 8:45 …); der Minutenzeiger liegt oben, ist länger und schmaler. */
export const ABSTAND_AUSNAHME: readonly number[] = [0, 15, 30, 45];
/** Darf diese Zeit gezeigt werden? */
export const zeitErlaubt = (h: number, m: number): boolean => ABSTAND_AUSNAHME.includes(m) || zeigerAbstand(h, m) >= MIN_ABSTAND;
/** Löser: aus den zwei Winkeln die Zeit zurückrechnen (Stunde 1 bis 12) */
export function leseUhr(w: { stunde: number; minute: number }): { h: number; m: number } {
  const m = Math.round(w.minute / 6) % 60;
  const h = Math.floor((w.stunde - m * 0.5) / 30 + 1e-9) % 12;
  return { h: h === 0 ? 12 : h, m };
}
/** Schreibweise einer Zeit: «3 : 05» (Minuten immer zweistellig) */
export const fmtZeit = (h: number, m: number): string => `${h} : ${String(m).padStart(2, "0")}`;
/** Stunde auf 1 bis 12 bringen (15 → 3, 0 → 12, 24 → 12) */
export const stunde12 = (v: number): number => (((v % 12) + 12) % 12) || 12;
/** Nächste Zahl auf dem Zifferblatt (12 → 1) */
export const naechsteZahl = (h: number): number => (h % 12) + 1;

// ---------- Stationen ----------
export type UhrArt = "ablesen" | "spanne";
export interface UhrDims { art: UhrArt; minuten: number[]; spanne?: "gleich" | "ueber" }
const FUENFER = Array.from({ length: 12 }, (_, k) => k * 5);
/** Stellschrauben je Station (technischer Entwurf, Abschnitt 3). Standard-Stationen 1d, 2c, 3d (für immer fest). */
export const UHR_DIMS: Record<string, UhrDims> = {
  "1a": { art: "ablesen", minuten: [0] },
  "1b": { art: "ablesen", minuten: [30] },
  "1c": { art: "ablesen", minuten: [0, 30] },
  "1d": { art: "ablesen", minuten: [0, 15, 30, 45] },
  "2a": { art: "ablesen", minuten: [5, 10, 15, 20, 25, 30] },
  "2b": { art: "ablesen", minuten: [35, 40, 45, 50, 55] },
  "2c": { art: "ablesen", minuten: FUENFER },
  "3a": { art: "ablesen", minuten: FUENFER },
  "3b": { art: "ablesen", minuten: Array.from({ length: 60 }, (_, k) => k) },
  "3c": { art: "spanne", minuten: FUENFER, spanne: "gleich" },
  "3d": { art: "spanne", minuten: FUENFER, spanne: "ueber" },
};
/** Grenzen der Zeitspanne in Minuten (keine Spanne von genau 60 Minuten, technischer Entwurf) */
export const SPANNE_MIN = 10, SPANNE_MAX = 55;

// ---------- Aufgabe ----------
export interface Zeit { h: number; m: number }
export interface UhrHilfe {
  /** Stufe 1: Ablesen gelber Stundenzeiger mit Feld und Ringen; Zeitspanne Bogen mit altem Zeiger */
  stunde: boolean;
  /** Stufe 2: Fünferpunkte auf dem Band (Ablesen bis zum langen Zeiger, Zeitspanne entlang des Bogens) */
  fuenfer: boolean;
  /** Knopf «Minuten zeigen»: Band 0, 5 … 55 */
  band: boolean;
  /** Band in dieser Aufgabe schon bezahlt (ab Klasse 3, gilt auch für Stufe 2 und umgekehrt) */
  bandBezahlt: boolean;
}
export interface UhrAufgabe {
  art: UhrArt;
  /** Ablesen: die gezeigte Zeit (Stunde 1 bis 12); Zeitspanne: die Zeit der zweiten Uhr */
  h: number;
  m: number;
  von?: Zeit;
  bis?: Zeit;
  hilfe: UhrHilfe;
}
const leereHilfe = (): UhrHilfe => ({ stunde: false, fuenfer: false, band: false, bandBezahlt: false });

/** Alle gültigen Aufgaben einer Station in fester Reihenfolge (einmal berechnet) */
const cache = new Map<string, { von?: Zeit; bis: Zeit }[]>();
export function gueltigeAufgaben(station: string): { von?: Zeit; bis: Zeit }[] {
  let c = cache.get(station);
  if (c) return c;
  const d = UHR_DIMS[station];
  c = [];
  for (let h = 1; h <= 12; h++) for (const m of d.minuten) {
    if (d.art === "ablesen") { if (zeitErlaubt(h, m)) c.push({ bis: { h, m } }); continue; }
    if (!zeitErlaubt(h, m)) continue;
    for (const m2 of [...d.minuten, 60]) {
      const ueber = d.spanne === "ueber";
      // gleich: Ende in derselben Stunde oder genau die nächste volle Stunde; über: Ende in der nächsten Stunde, mit Minuten
      if (!ueber && m2 <= m) continue;
      if (ueber && (m2 === 60 || m2 < 5 || m2 >= m)) continue;
      const dauer = ueber ? 60 - m + m2 : m2 - m;
      if (dauer < SPANNE_MIN || dauer > SPANNE_MAX) continue;
      const bis = ueber || m2 === 60 ? { h: naechsteZahl(h), m: m2 % 60 } : { h, m: m2 };
      if (!zeitErlaubt(bis.h, bis.m)) continue;
      c.push({ von: { h, m }, bis });
    }
  }
  cache.set(station, c);
  return c;
}
export const spanneMinuten = (von: Zeit, bis: Zeit): number => (((bis.h % 12) * 60 + bis.m - ((von.h % 12) * 60 + von.m)) % 720 + 720) % 720;

export function genUhr(rng: Rng, station: string): { sol: number[]; given: boolean[]; uhr: UhrAufgabe } {
  const d = UHR_DIMS[station];
  const alle = gueltigeAufgaben(station);
  if (!alle.length) throw new Error("Uhr-Generator: keine Aufgabe gefunden (" + station + ")");
  const a = alle[Math.floor(rng() * alle.length)];
  if (d.art === "ablesen") return { sol: [a.bis.h, a.bis.m], given: [false, false], uhr: { art: "ablesen", h: a.bis.h, m: a.bis.m, hilfe: leereHilfe() } };
  return {
    sol: [spanneMinuten(a.von!, a.bis)], given: [false],
    uhr: { art: "spanne", h: a.bis.h, m: a.bis.m, von: { ...a.von! }, bis: { ...a.bis }, hilfe: leereHilfe() },
  };
}

/** Schlüssel der sichtbaren Aufgabe (keine Doppel): Ablesen dieselbe Zeit, Zeitspanne dasselbe Zeitpaar */
export function schluesselUhr(u: UhrAufgabe): string {
  return u.art === "ablesen" ? `a${u.h}:${u.m}` : `s${u.von!.h}:${u.von!.m}-${u.bis!.h}:${u.bis!.m}`;
}
export function tagsOfUhr(u: UhrAufgabe): string[] {
  const tags = ["art-" + u.art];
  if (u.art === "spanne") { tags.push("raster-5"); if (u.bis!.h !== u.von!.h && u.bis!.m !== 0) tags.push("ueber-stunde"); return tags; }
  const m = u.m;
  tags.push("raster-" + (m === 0 ? 60 : m === 30 ? 30 : m % 15 === 0 ? 15 : m % 5 === 0 ? 5 : 1));
  if (m > 30) tags.push("zweite-haelfte");
  if (u.h === 12) tags.push("zwoelf");
  return tags;
}

// ---------- Eingabe und Prüfen ----------
const U = (t: Task): UhrAufgabe => t.uhr as UhrAufgabe;
/** Jedes Feld höchstens 2 Ziffern; eine dritte wird nicht angenommen (kein Springen) */
export const maxStellen = (): number => 2;
/** Stunde und Minuten (auch Zeitspanne) nehmen je zwei Ziffern mit führender Null: «00», «03», «05» (Wunsch von Michael, 7. Dezember 2026) */
export const fuehrendeNull = (): boolean => true;
const offen = (t: Task, i: number): boolean => !t.given[i] && t.st[i] !== "ok";

/** Stunde richtig bei h oder h + 12 (3 oder 15), bei 12 auch 0, nie 24; Minuten und Zeitspanne nur genau */
export function richtig(t: Task, i: number, v: number): boolean {
  if (U(t).art === "ablesen" && i === 0) {
    const h = t.sol[0];
    return v === h || (h === 12 ? v === 0 : v === h + 12);
  }
  return v === t.sol[i];
}
/** Fehlerart: das Feld «Stunde» wird vorher auf 1 bis 12 gebracht (16 gegen 3 ist «knapp» wie 4 gegen 3) */
export function fehlerArt(t: Task, i: number, v: number, standard: (ans: number, sol: number) => ErrorKind): ErrorKind {
  return standard(U(t).art === "ablesen" && i === 0 ? stunde12(v) : v, t.sol[i]);
}

/** Gleiche falsche Stunde zählt nur einmal (Entscheid von Michael, 7. Dezember 2026): 4 und 16 sind derselbe Fehler */
export function fehlerSchluessel(t: Task, i: number, v: number): string {
  return i + ":" + (U(t).art === "ablesen" && i === 0 ? stunde12(v) : v);
}

/** Vor dem Prüfen (kein Fehler, nichts wird orange; «leer…» zählt im Prüfmodus als offen):
    «leer2» beide Felder leer, «leer1» ein Feld leer, «leerSpanne» Zeitspanne leer,
    «stundeZuGross» Stunde über 24, «stunde24» 24 bei 12 Uhr (Entscheid von Michael, 7. Dezember 2026: kein Fehler, eigener
    Satz), «minutenZuGross» Minuten über 59 */
export function vorpruefung(t: Task): string | null {
  const u = U(t);
  const leer = t.sol.map((_, i) => i).filter((i) => offen(t, i) && t.val[i] === "");
  if (u.art === "spanne") return leer.length ? "leerSpanne" : null;
  if (leer.length) return leer.length > 1 ? "leer2" : "leer1";
  if (offen(t, 0) && Number(t.val[0]) > 24) return "stundeZuGross";
  if (offen(t, 0) && Number(t.val[0]) === 24 && t.sol[0] === 12) return "stunde24";
  if (offen(t, 1) && Number(t.val[1]) > 59) return "minutenZuGross";
  return null;
}
/** Zahl, auf die der lange Zeiger zeigt (nur im Fünferraster; 0 Minuten = 12), sonst null */
const minutenZahl = (m: number): number | null => (m % 5 === 0 ? m / 5 || 12 : null);
/** Nach «falsch»: welcher Satz von Plitsch passt (nur Rückmeldung, wird nie gespeichert). Feste Reihenfolge. */
export function befund(t: Task): string {
  const u = U(t);
  if (u.art === "spanne") return "spanne";
  const h = t.sol[0], m = t.sol[1];
  const badH = t.st[0] === "bad", badM = t.st[1] === "bad";
  const vh = Number(t.val[0]), vm = Number(t.val[1]);
  const mz = minutenZahl(m);
  // Zeiger vertauscht: nur, wenn die Vertauschung eine gültige Eingabe ergibt (Klärung 5. Dezember 2026)
  if (badH && badM && mz !== null && stunde12(vh) === mz && [h, naechsteZahl(h)].some((n) => vm === (n % 12) * 5)) return "vertauscht";
  if (badH && !badM && stunde12(vh) === naechsteZahl(h)) return "stundeZuWeit";
  if (badM && !badH && m > 0 && mz !== null && vm === mz) return "zahlStattMinuten";
  return "sonst";
}

// ---------- Hilfen ----------
/** Kosten von Stufe 2 und Band: Klasse 1 und 2 gratis, ab Klasse 3 1 Hilfepunkt einmal je Aufgabe */
const bandKosten = (t: Task): 0 | 1 => (t.level >= 3 && !U(t).hilfe.bandBezahlt ? 1 : 0);
function bandBezahlen(t: Task): 0 | 1 {
  const k = bandKosten(t);
  if (k) { t.hintsUsed += 1; U(t).hilfe.bandBezahlt = true; }
  return k;
}
/** Passt die Stufe (0 = Stunde bzw. Bogen, 1 = Fünfer) gerade? Grüne Felder werden übersprungen. */
const stufePasst = (t: Task, stufe: number): boolean => (U(t).art === "spanne" ? offen(t, 0) : offen(t, stufe));

export function stundeSatz(h: number, m: number): string {
  const n = naechsteZahl(h);
  return m === 0 ? `Der kurze Zeiger zeigt genau auf die ${h}.` : `Der kurze Zeiger ist zwischen der ${h} und der ${n}. Er hat die ${h} geschafft, die ${n} noch nicht. Also ist es ${h} Uhr und etwas.`;
}
export function fuenferSatz(m: number): string {
  const nochmals = " Drückst du nochmals auf Hilfe, verrate ich die Minuten.";
  if (m === 0) return "Der lange Zeiger steht oben bei der 12. Dort fängt das Zählen der Minuten an." + nochmals;
  if (m < 5) return "Der lange Zeiger ist noch vor der 1. Zähl die kleinen Striche ab der 12 einzeln." + nochmals;
  if (m % 5) return "Zähl in Fünfern bis vor den Zeiger, dann die kleinen Striche einzeln." + nochmals;
  return "Zähl mit mir in Fünfern bis zum langen Zeiger: 5, 10, 15 …" + nochmals;
}

/** Hilfe der Stufe t.hintStage (Stufe 3 «Aufdecken» macht applyHint wie bei allen Spielen); null = übersprungen */
export function uhrHilfe(t: Task): HintResult | null {
  const u = U(t), stufe = t.hintStage;
  if (!stufePasst(t, stufe)) return null;
  if (stufe === 0) {
    u.hilfe.stunde = true;
    if (u.art === "spanne") return { cell: 0, text: "Von hier bis hier wandert der lange Zeiger." };
    return { cell: 0, text: stundeSatz(u.h, u.m) };
  }
  bandBezahlen(t);
  u.hilfe.fuenfer = true;
  if (u.art === "spanne") { u.hilfe.stunde = true; return { cell: 0, text: "Zähl in Fünfern entlang des Bogens. Drückst du nochmals auf Hilfe, verrate ich die Minuten." }; }
  return { cell: 1, text: fuenferSatz(u.m) };
}
export const HILFE_STUFEN = 2;
/** Schild am Hilfe-Knopf: Kosten der nächsten wirksamen Stufe (übersprungene mitgerechnet) */
export function hilfeKosten(t: Task): 0 | 1 {
  let s = t.hintStage;
  while (s < HILFE_STUFEN && !stufePasst(t, s)) s++;
  if (s === 0) return 0;
  if (s === 1) return bandKosten(t);
  return 1;
}
/** Ist das Band gerade zu sehen? (Knopf oder Hilfe Stufe 2) */
export const bandSichtbar = (t: Task): boolean => U(t).hilfe.band || U(t).hilfe.fuenfer;
/** Kosten des Knopfs «Minuten zeigen» jetzt (Schild) */
export const bandKnopfKosten = (t: Task): 0 | 1 => bandKosten(t);

/** Werkzeug «Minuten zeigen» / «Minuten ausblenden»: Klasse 1 und 2 gratis, ab Klasse 3 einmal 1 Hilfepunkt */
export function werkzeug(t: Task): { on: boolean; cost: 0 | 1; text: string } {
  const h = U(t).hilfe;
  if (bandSichtbar(t)) { h.band = false; h.fuenfer = false; return { on: false, cost: 0, text: "Die Minuten sind weg. Du kannst sie wieder zeigen, wenn du willst." }; }
  const cost = bandBezahlen(t);
  h.band = true;
  return { on: true, cost, text: "Am Rand stehen jetzt die Minuten. Schau, wo der lange Zeiger hinzeigt." };
}

/** Papierblatt Stufe 3 (Standard 3d): Aufgaben 1 bis 4 aus Station 3b, 5 und 6 aus 3d. Blätter mit Stationsbuchstaben sind rein. */
export const blattStation = (station: string, nr: number): string => (station === "3d" ? (nr <= 4 ? "3b" : "3d") : station);
/** Ein reines Zeitspannen-Blatt (3c) hat 3 Paare, alle anderen 6 Uhren bzw. Aufgaben (Klärung 5. Dezember 2026) */
export const blattAnzahlFuer = (station: string): number => (station === "3c" ? 3 : 6);

// ---------- Vorlesen ----------
/** Beschreibung der Zeiger für den Bildschirmleser, nie die Lösung als Zeit (kein «:») */
export function zeigerBeschreibung(h: number, m: number): string {
  const n = naechsteZahl(h);
  const kurz = m === 0 ? `Der kurze Zeiger zeigt auf die ${h}.`
    : `Der kurze Zeiger steht zwischen ${h} und ${n}, ${m < 25 ? `nahe bei der ${h}` : m > 35 ? `nahe bei der ${n}` : "in der Mitte"}.`;
  const z = Math.floor(m / 5) || 12, r = m % 5;
  const lang = r === 0 ? `Der lange Zeiger zeigt auf die ${z}.` : `Der lange Zeiger steht ${r} ${r === 1 ? "kleinen Strich" : "kleine Striche"} nach der ${z}.`;
  return `${kurz} ${lang}`;
}

export const UHR_LOGIK: SpielLogik = {
  blattAnzahl: 6,
  blattAnzahlFuer,
  erzeuge: (rng, station) => genUhr(rng, station),
  etiketten: (t) => tagsOfUhr(U(t)),
  schluessel: (t) => schluesselUhr(U(t)),
  blattStation,
  maxStellen,
  fuehrendeNull,
  richtig,
  fehlerArt,
  fehlerSchluessel,
  vorpruefung,
  befund,
  hilfe: uhrHilfe,
  hilfeStufen: HILFE_STUFEN,
  hilfeKosten,
  werkzeug,
};
