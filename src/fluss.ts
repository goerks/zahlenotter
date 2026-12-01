/* Zahlenotter – Plitschs Flussfahrt: reine Spiel-Logik ohne Oberfläche (Ticket 13).
   Alles ist in Spielsekunden festgelegt, nicht in Pixeln. Jede Hindernisreihe hat einen Zeitpunkt `t`,
   an dem sie Plitsch erreicht; die Oberfläche zeichnet sie ab `t − sicht` und rechnet nur die Höhe um.
   Der Fahrplan entsteht deterministisch aus Typ F und Seed (eigener Namensraum «F:»). Kein Zufall im Spiel. */
import { rngFrom, type Rng } from "./logic";
import type { Tempo } from "./storage";

export type Spur = 0 | 1 | 2;
export type Art = "stein" | "ast" | "laub";

/** Konstanten an einer Stelle (Vorschläge, mit dem Kind zu prüfen). */
export const SPUREN = 3;
export const START_SPUR: Spur = 1;
export const MAX_ABSCHNITTE = 5;
/** Jeder Abschnitt dauert immer gleich lang, auf jeder Tempo-Stufe. */
export const ABSCHNITT_S = 18;
/** Die letzten Sekunden einer Fahrt sind frei. */
export const ENDE_FREI = 3;
/** Mindestabstand zweier Reihen je Tempo (Klärungen vor der Freigabe, Punkt 1). */
export const ABSTAND: Record<Tempo, number> = { gemuetlich: 1.8, normal: 1.4, flott: 1.2 };
/** Sichtbarer Vorlauf je Tempo: so lange ist eine Reihe zu sehen, bevor sie Plitsch erreicht (immer ≥ 3 s). */
export const SICHT: Record<Tempo, number> = { gemuetlich: 3.8, normal: 3.3, flott: 3 };
export const MIN_SICHT = 3;
/** Ruhiger erster Abschnitt: nur ein Hindernis je Reihe und mehr Abstand. */
export const RUHIG_ABSTAND = 2.5;
/** Höchstens so viele Fische je Fahrt (Fünferreihen bleiben zählbar). */
export const MAX_FISCHE = 20;
/** Anpassung: nach jedem Zusammenstoss weniger Hindernisse, nie unter MIN_DICHTE. */
export const DICHTE_SCHRITT = 0.05;
export const MIN_DICHTE = 0.7;
/** Nach einem Zusammenstoss läuft die Spielzeit 2 s (Echtzeit) mit Faktor 0,6. */
export const LANGSAM_FAKTOR = 0.6;
export const LANGSAM_ECHT = 2;
/** Danach 1 s ohne weiteren Zusammenstoss. */
export const SCHONZEIT = 1;
/** Sicherung: nach 120 s Echtzeit (ohne Pause) trägt der Fluss Plitsch nach Hause. */
export const SICHERUNG_S = 120;
/** Ein Teilschritt rechnet höchstens so viel Echtzeit (ein Ruckler lässt keine Hindernisse springen). */
export const DT_MAX = 0.05;
/** Ein einzelnes Bild rückt das Spiel höchstens so weit vor (in Teilschritten von DT_MAX). Darunter wird die
    ganze Zeit verrechnet, auch bei 4 Bildern pro Sekunde; nur riesige Sprünge holt das Spiel nicht nach. */
export const DT_SPRUNG = 0.25;
/** Für die Sicherung zählt ein einzelnes Bild höchstens so viel Echtzeit (etwa ein Sprung nach dem Sperren). */
export const ECHT_MAX = 1;

export interface Reihe {
  /** Spielzeit, zu der die Reihe Plitsch erreicht */
  t: number;
  /** gesperrte Spuren (1 oder 2) und ihre Hindernisse (gleiche Länge) */
  gesperrt: Spur[];
  art: Art[];
  /** Fisch auf einer freien Spur, oder null */
  fisch: Spur | null;
  /** feste Zahl aus dem Seed in [0, 1); die Reihe ist aktiv, wenn prio < Dichte */
  prio: number;
  /** im ruhigen ersten Abschnitt */
  ruhig: boolean;
}
export interface Fahrplan { seed: string; abschnitte: number; tempo: Tempo; dauer: number; reihen: Reihe[] }

const ARTEN: Art[] = ["stein", "stein", "ast", "laub"];
const pick = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const freieSpuren = (gesperrt: readonly Spur[]): Spur[] => ([0, 1, 2] as Spur[]).filter((s) => !gesperrt.includes(s));

/** Die Reihe ist bei dieser Dichte aktiv (sonst ist sie weggelassen; ihr Fisch bleibt). */
export const aktiv = (r: Reihe, dichte: number): boolean => r.prio < dichte;

/** Ein Wechsel reicht: von jeder freien Spur der Reihe `a` gibt es in `b` eine freie Spur im Abstand ≤ 1. */
export function einWechselReicht(a: readonly Spur[] | null, b: readonly Spur[]): boolean {
  const von = a === null ? [START_SPUR] : freieSpuren(a);
  const nach = freieSpuren(b);
  return von.every((x) => nach.some((y) => Math.abs(x - y) <= 1));
}

/** Fahrplan aus Seed, Zahl der Abschnitte (1 bis 5) und Tempo.
    Invarianten: (1) höchstens 2 Spuren gesperrt; (2) ein Wechsel reicht, auch von der Startspur und bei jeder
    Dichte (eine Reihe mit nur einer freien Randspur hat eine passende Vorgängerin mit kleinerer prio, die also
    nie fehlt); (3) Mindestabstand je Tempo; (4) erster Abschnitt ruhig; (5) die letzten 3 s frei;
    (6) Fische nur auf freien Spuren, höchstens 20. */
export function fahrplan(seed: string, abschnitte: number, tempo: Tempo = "normal"): Fahrplan {
  const a = Math.max(1, Math.min(MAX_ABSCHNITTE, Math.floor(abschnitte)));
  const dauer = a * ABSCHNITT_S;
  const r = rngFrom("F:" + seed + ":" + tempo);
  const reihen: Reihe[] = [];
  let fische = 0;
  // erste Reihe erst nach dem längsten Vorlauf, damit sie vom Start an mindestens 3 s zu sehen ist
  let t = SICHT.gemuetlich + 0.4 + r() * 0.8;
  while (t <= dauer - ENDE_FREI) {
    const ruhig = t < ABSCHNITT_S;
    const vor = reihen.length ? reihen[reihen.length - 1] : null;
    let gesperrt: Spur[];
    let prio = r();
    if (ruhig || r() >= 0.4) {
      gesperrt = [pick(r, [0, 1, 2] as Spur[])];
    } else {
      // zwei Hindernisse: meist bleibt die Mitte frei; eine freie Randspur nur, wenn die Vorgängerin passt
      let frei: Spur = r() < 0.5 ? 1 : pick(r, [0, 2] as Spur[]);
      const g = freieSpuren([frei]);
      if (frei !== 1 && !einWechselReicht(vor ? vor.gesperrt : null, g)) frei = 1;
      gesperrt = freieSpuren([frei]);
      // Randspur frei: die Vorgängerin muss immer mit dabei sein (kleinere prio), sonst passt die Kette nicht
      if (frei !== 1 && vor) prio = vor.prio + (1 - vor.prio) * prio;
    }
    if (r() < 0.5) gesperrt = gesperrt.slice().reverse();
    const art = gesperrt.map(() => pick(r, ARTEN));
    const offen = freieSpuren(gesperrt);
    let fisch: Spur | null = null;
    if (fische < MAX_FISCHE && r() < 0.45) { fisch = pick(r, offen); fische++; }
    reihen.push({ t: Math.round(t * 1000) / 1000, gesperrt, art, fisch, prio, ruhig });
    const naechstRuhig = t + ABSTAND[tempo] < ABSCHNITT_S;
    t += naechstRuhig ? RUHIG_ABSTAND + r() * 1.0 : ABSTAND[tempo] + r() * 0.9;
  }
  return { seed, abschnitte: a, tempo, dauer, reihen };
}

// ---------- Fahrt ----------

export type Ende = "ziel" | "sicherung" | "frueh";
export type Ereignis =
  | { art: "abschnitt"; nr: number; von: number }
  | { art: "zusammenstoss"; reihe: number; t: number }
  | { art: "fisch"; reihe: number; t: number }
  | { art: "ziel"; sicherung: boolean };

export interface Fahrt {
  plan: Fahrplan;
  abschnitte: number;
  /** Spielzeit in Sekunden */
  t: number;
  /** Echtzeit ohne Pause in Sekunden (für die Sicherung) */
  echt: number;
  spur: Spur;
  dichte: number;
  /** verbleibende Echtzeit, in der die Spielzeit langsamer läuft */
  langsam: number;
  /** bis zu dieser Spielzeit kein weiterer Zusammenstoss */
  schonBis: number;
  /** Index der nächsten Reihe, die Plitsch noch nicht erreicht hat */
  naechste: number;
  /** beendete Abschnitte */
  abschnitt: number;
  entdeckt: number;
  /** eingesammelte Fische und getroffene Reihen (für die Zeichnung) */
  gefangen: number[];
  getroffen: number[];
  pausiert: boolean;
  ende: Ende | null;
}

/** Neue Fahrt. Bei leerem Korb gibt es keine (null); sonst so viele Abschnitte wie Fische, höchstens 5. */
export function neueFahrt(seed: string, futter: number, tempo: Tempo = "normal"): Fahrt | null {
  const f = Number.isFinite(futter) ? Math.floor(futter) : 0;
  if (f <= 0) return null;
  const abschnitte = Math.min(MAX_ABSCHNITTE, f);
  return {
    plan: fahrplan(seed, abschnitte, tempo), abschnitte, t: 0, echt: 0, spur: START_SPUR, dichte: 1, langsam: 0, schonBis: -1,
    naechste: 0, abschnitt: 0, entdeckt: 0, gefangen: [], getroffen: [], pausiert: false, ende: null,
  };
}

/** Ein Tippen links (−1) oder rechts (+1) wechselt die Spur sofort; am Rand bleibt Plitsch stehen. */
export function tippen(f: Fahrt, dir: -1 | 1): void {
  if (f.ende || f.pausiert) return;
  f.spur = Math.max(0, Math.min(SPUREN - 1, f.spur + dir)) as Spur;
}

export function pause(f: Fahrt, an: boolean): void {
  if (f.ende) return;
  f.pausiert = an;
}

/** «Fertig für heute»: beendet die Fahrt; der angefangene Abschnitt zählt nicht. */
export function beenden(f: Fahrt): void {
  if (f.ende) return;
  f.ende = "frueh";
  f.pausiert = false;
}

const dichteNach = (d: number): number => Math.max(MIN_DICHTE, Math.round((d - DICHTE_SCHRITT) * 100) / 100);

/** Rückt die Fahrt um `dt` Sekunden Echtzeit vor. Die Zeit wird vollständig verrechnet (bis DT_SPRUNG je Bild),
    in Teilschritten von höchstens DT_MAX; jeder Teilschritt geht alle Reihen und Abschnittsenden, die er erreicht,
    der Reihe nach durch. So hängen Ergebnis, Dauer und Sicherung nicht von der Bildrate ab. Die Sicherung zählt
    die Echtzeit (je Bild höchstens ECHT_MAX), auch wenn ein sehr langsames Gerät das Spiel nicht ganz nachholt. */
export function schritt(f: Fahrt, dt: number): Ereignis[] {
  const ev: Ereignis[] = [];
  if (f.ende || f.pausiert || !(dt > 0)) return ev;
  let echt = Math.min(dt, ECHT_MAX);
  // Sicherung über die Echtzeit: nicht über 120 s hinaus rechnen
  if (f.echt + echt >= SICHERUNG_S) echt = Math.max(0, SICHERUNG_S - f.echt);
  let rest = Math.min(echt, DT_SPRUNG);
  const ueber = echt - rest; // Echtzeit, die das Spiel bei sehr grossen Sprüngen nicht nachholt
  while (rest > 1e-12 && !f.ende) {
    const teil = Math.min(rest, DT_MAX);
    rest -= teil;
    teilschritt(f, teil, ev);
  }
  if (!f.ende) f.echt += ueber;
  if (!f.ende && f.echt >= SICHERUNG_S - 1e-9) { f.ende = "sicherung"; ev.push({ art: "ziel", sicherung: true }); }
  return ev;
}

function teilschritt(f: Fahrt, dt: number, ev: Ereignis[]): void {
  let rest = dt;
  const dauer = f.plan.dauer;
  while (rest > 1e-12 && !f.ende) {
    const rate = f.langsam > 0 ? LANGSAM_FAKTOR : 1;
    // nächstes Ereignis in Spielzeit: Reihe, Abschnittsende oder Ende der Verlangsamung
    const reihe = f.plan.reihen[f.naechste];
    const tReihe = reihe ? reihe.t : Infinity;
    const tAbschnitt = (f.abschnitt + 1) * ABSCHNITT_S;
    const tZiel = Math.min(tReihe, tAbschnitt);
    let echtBis = (tZiel - f.t) / rate;
    if (f.langsam > 0) echtBis = Math.min(echtBis, f.langsam);
    const d = Math.min(rest, Math.max(0, echtBis));
    f.t += d * rate; f.echt += d; rest -= d;
    if (f.langsam > 0) f.langsam = Math.max(0, f.langsam - d);
    if (d < echtBis - 1e-12) break; // Teilschritt zu Ende, bevor das nächste Ereignis kam
    if (tZiel - f.t > 1e-9) continue; // nur die Verlangsamung ist abgelaufen
    f.t = tZiel;
    if (reihe && tReihe <= tAbschnitt) {
      const i = f.naechste++;
      if (reihe.fisch === f.spur) { f.entdeckt++; f.gefangen.push(i); ev.push({ art: "fisch", reihe: i, t: reihe.t }); }
      if (aktiv(reihe, f.dichte) && reihe.gesperrt.includes(f.spur) && f.t >= f.schonBis) {
        f.getroffen.push(i);
        f.dichte = dichteNach(f.dichte);
        f.langsam = LANGSAM_ECHT;
        f.schonBis = f.t + SCHONZEIT;
        ev.push({ art: "zusammenstoss", reihe: i, t: reihe.t });
      }
      continue;
    }
    // Abschnitt beendet
    f.abschnitt++;
    ev.push({ art: "abschnitt", nr: f.abschnitt, von: f.abschnitte });
    if (f.abschnitt >= f.abschnitte || f.t >= dauer - 1e-9) { f.ende = "ziel"; ev.push({ art: "ziel", sicherung: false }); }
  }
}

/** Reihen, die gerade zu sehen sind (für die Zeichnung): von `t − nach` bis `t + sicht`. */
export function sichtbar(f: Fahrt, sicht: number, nach = 1): { reihe: Reihe; i: number; vor: number }[] {
  const out: { reihe: Reihe; i: number; vor: number }[] = [];
  f.plan.reihen.forEach((reihe, i) => {
    const vor = reihe.t - f.t;
    if (vor <= sicht && vor >= -nach) out.push({ reihe, i, vor });
  });
  return out;
}

// ---------- Zählfrage am Ende ----------

export interface ZaehlFrage { richtig: number; optionen: number[] }

/** Drei verschiedene Zahlen ≥ 0, aufsteigend, die richtige genau einmal. Ihre Lage (links, Mitte, rechts)
    kommt aus dem Seed, damit man sie nicht ohne Zählen erraten kann. Bei 0 Fischen gibt es keine Frage. */
export function zaehlFrage(seed: string, n: number): ZaehlFrage | null {
  if (!Number.isInteger(n) || n <= 0) return null;
  const r = rngFrom("FZ:" + seed + ":" + n);
  const lagen = [0, 1, 2].filter((p) => p <= n); // links von n braucht es genug kleinere Zahlen ≥ 0
  let lage = lagen[Math.floor(r() * lagen.length)];
  const a = 1 + Math.floor(r() * 2), b = 1 + Math.floor(r() * 2);
  let optionen: number[];
  if (lage === 0) optionen = [n, n + a, n + a + b];
  else if (lage === 1) optionen = [n - Math.min(a, n), n, n + b];
  else {
    const x = Math.min(a, n - 1), y = Math.min(b, n - x);
    optionen = [n - x - y, n - x, n];
  }
  // Sicherheit: drei verschiedene Zahlen ≥ 0 (sollte nie greifen)
  if (new Set(optionen).size !== 3 || optionen.some((v) => v < 0)) { lage = 0; optionen = [n, n + 1, n + 2]; }
  return { richtig: n, optionen };
}

/** Die Fische in Fünferreihen: zum Beispiel 9 → [5, 4], 12 → [5, 5, 2]. */
export const fuenferReihen = (n: number): number[] => {
  const out: number[] = [];
  for (let i = 0; i < n; i += 5) out.push(Math.min(5, n - i));
  return out;
};
