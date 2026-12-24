/* Zahlenotter – Plitschs Flussfahrt: reine Spiel-Logik ohne Oberfläche (Ticket 13).
   Alles ist in Spielsekunden festgelegt, nicht in Pixeln. Jede Hindernisreihe hat einen Zeitpunkt `t`,
   an dem sie Plitsch erreicht; die Oberfläche zeichnet sie ab `t − sicht` und rechnet nur die Höhe um.
   Der Fahrplan entsteht deterministisch aus Typ F und Seed (eigener Namensraum «F:»). Kein Zufall im Spiel.
   Ticket 38: Das Kind wählt ein Tier (Schildkröte = `gemuetlich`, Otter = `normal`, Fisch = `flott`). Ab Abschnitt 2 wird der Fluss
   je Abschnitt eine halbe Stufe schneller, höchstens eine Stufe über dem Tier; nach Zusammenstössen bleibt er gleich oder wird eine
   halbe Stufe ruhiger. Der Fahrplan ist vor der Fahrt fest (für den Verlauf ohne Zusammenstoss geplant); der Verlauf ändert nur den
   Vorlauf neuer Reihen (je Zone, siehe `zoneVon`) und wie bisher die Dichte. Eine Reihe, die schon zu sehen ist, behält ihr Tempo. */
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
/** Mindestabstand zweier Reihen je Tier im Grundtempo (Ticket 13; Fisch seit Ticket 38 1,1 s, Entscheid von Michael 20.12.2026). */
export const ABSTAND: Record<Tempo, number> = { gemuetlich: 1.8, normal: 1.4, flott: 1.1 };
/** Sichtbarer Vorlauf je Tier im Grundtempo: so lange ist eine Reihe zu sehen, bevor sie Plitsch erreicht (Fisch seit Ticket 38 2,8 s). */
export const SICHT: Record<Tempo, number> = { gemuetlich: 3.8, normal: 3.3, flott: 2.8 };
/** Ticket 38: Höchsttempo je Tier, eine Stufe über dem Grundtempo (Vorlauf und Mindestabstand). */
export const SICHT_HOECHST: Record<Tempo, number> = { gemuetlich: 3.3, normal: 3, flott: 2.5 };
export const ABSTAND_HOECHST: Record<Tempo, number> = { gemuetlich: 1.4, normal: 1.2, flott: 1 };
/** Untergrenzen (Ticket 38: Vorlauf von 3 auf 2,5 s gesenkt, Entscheid von Michael 16.12.2026). */
export const MIN_SICHT = 2.5;
export const MIN_ABSTAND = 1;
/** Zonen: der Versatz der Zone z gilt für Reihen, die Plitsch ab 18 · z + EINPLAN_S erreichen (siehe `zoneVon`). */
export const EINPLAN_S = 4.5;
/** Ufer und Wellen wechseln ihr Tempo ab der Abschnittsgrenze sanft über so viele Spielsekunden. */
export const UEBERGANG_S = 2;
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
/** `tempo`: das gewählte Tier; `steigt`: der Fluss darf unterwegs schneller werden (nicht bei «Bewegung reduzieren»). */
export interface Fahrplan { seed: string; abschnitte: number; tempo: Tempo; steigt: boolean; dauer: number; reihen: Reihe[] }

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

// ---------- Tempo (Ticket 38) ----------

const TIERE: readonly Tempo[] = ["gemuetlich", "normal", "flott"];
const tierOder = (t: unknown): Tempo => (TIERE.includes(t as Tempo) ? (t as Tempo) : "normal");
/** Versatz der Stufe: 0 (Grundtempo), ½ oder 1 (eine Stufe schneller). Unerwartetes ergibt einen Wert in [0, 1], NaN ergibt 0. */
const versatz = (h: number): number => (Number.isFinite(h) ? Math.max(0, Math.min(1, h)) : 0);
const runde3 = (x: number): number => Math.round(x * 1000) / 1000;
/** Vorlauf je Tier und Versatz: die halbe Stufe ist der Mittelwert. Nie unter MIN_SICHT. */
export function sichtFuer(tier: Tempo, h: number): number {
  const t = tierOder(tier), v = versatz(h);
  return Math.max(MIN_SICHT, runde3(SICHT[t] + (SICHT_HOECHST[t] - SICHT[t]) * v));
}
/** Mindestabstand der Reihen je Tier und Versatz. Nie unter MIN_ABSTAND. */
export function abstandFuer(tier: Tempo, h: number): number {
  const t = tierOder(tier), v = versatz(h);
  return Math.max(MIN_ABSTAND, runde3(ABSTAND[t] + (ABSTAND_HOECHST[t] - ABSTAND[t]) * v));
}
/** Regel am Ende eines Abschnitts (nicht am Ziel): 0 Zusammenstösse = eine halbe Stufe schneller (höchstens 1),
    1 = gleich, 2 oder mehr = eine halbe Stufe ruhiger (nie unter 0). Ohne Anstieg («Bewegung reduzieren») immer 0.
    Die Grenze der Eltern spielt hier keine Rolle: sie begrenzt nur das Tier. */
export function naechsteStufe(h: number, stoesse: number, steigt: boolean): number {
  if (!steigt) return 0;
  const v = versatz(h);
  const n = Number.isFinite(stoesse) ? Math.max(0, Math.floor(stoesse)) : 0;
  if (n === 0) return Math.min(1, v + 0.5);
  if (n === 1) return v;
  return Math.max(0, v - 0.5);
}
/** Wird der Fluss unterwegs wirklich schneller? Nur mit Anstieg und ab 2 Abschnitten (Entscheid von Michael 20.12.2026). */
export const wirdSchneller = (steigt: boolean, abschnitte: number): boolean => steigt && abschnitte >= 2;
/** Zone einer Reihe (Zeit, zu der sie Plitsch erreicht): Zone 0 bis 22,5 s, Zone 1 bis 40,5 s und so weiter. Der Versatz der
    Zone z wird an der Grenze 18 · z festgelegt; ihre Reihen sind dann noch nicht zu sehen (längster Zeichen-Vorlauf etwa 4,26 s). */
export function zoneVon(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((t - EINPLAN_S) / ABSCHNITT_S));
}
/** Geplanter Versatz einer Zone (Fahrplan für den Verlauf ohne Zusammenstoss): 0, ½, 1, 1, 1; ohne Anstieg immer 0. */
export const planStufe = (z: number, steigt: boolean): number => (steigt ? Math.min(1, Math.max(0, z) / 2) : 0);
/** Abschnitt (ab 0), in dem eine Reihe Plitsch erreicht; rechts geschlossen: eine Reihe genau auf 18 · k zählt zum alten Abschnitt. */
export const abschnittDerReihe = (t: number): number => Math.max(0, Math.ceil(t / ABSCHNITT_S) - 1);

/** Fahrplan aus Seed, Zahl der Abschnitte (1 bis 5), Tier und Anstieg.
    Invarianten: (1) höchstens 2 Spuren gesperrt; (2) ein Wechsel reicht, auch von der Startspur und bei jeder
    Dichte (eine Reihe mit nur einer freien Randspur hat eine passende Vorgängerin mit kleinerer prio, die also
    nie fehlt); (3) Mindestabstand je Tier nach der geplanten Stufe der Zone; (4) erster Abschnitt ruhig; (5) die letzten 3 s frei;
    (6) Fische nur auf freien Spuren, höchstens 20. Schildkröte und Otter ohne Anstieg ergeben genau die Reihen von Ticket 13. */
export function fahrplan(seed: string, abschnitte: number, tempo: Tempo = "normal", steigt = false): Fahrplan {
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
    // Abstand nach dieser Reihe: nach der geplanten Stufe ihrer Zone (ohne Anstieg der Grundwert wie bisher)
    const abstand = abstandFuer(tempo, planStufe(zoneVon(t), steigt));
    const naechstRuhig = t + abstand < ABSCHNITT_S;
    t += naechstRuhig ? RUHIG_ABSTAND + r() * 1.0 : abstand + r() * 0.9;
  }
  return { seed, abschnitte: a, tempo, steigt, dauer, reihen };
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
  /** Ticket 38: Versatz je Abschnitt (0, ½ oder 1), `stufen[0]` = 0; ein Eintrag mehr an jeder Abschnittsgrenze vor dem Ziel.
      Lebt nur im Arbeitsspeicher, wird nie gespeichert und nie angezeigt. */
  stufen: number[];
}

/** Neue Fahrt. Bei leerem Korb gibt es keine (null); sonst so viele Abschnitte wie Fische, höchstens 5.
    Die Zahl der Abschnitte hängt nicht vom Tier ab. */
export function neueFahrt(seed: string, futter: number, tempo: Tempo = "normal", steigt = false): Fahrt | null {
  const f = Number.isFinite(futter) ? Math.floor(futter) : 0;
  if (f <= 0) return null;
  const abschnitte = Math.min(MAX_ABSCHNITTE, f);
  return {
    plan: fahrplan(seed, abschnitte, tempo, steigt), abschnitte, t: 0, echt: 0, spur: START_SPUR, dichte: 1, langsam: 0, schonBis: -1,
    naechste: 0, abschnitt: 0, entdeckt: 0, gefangen: [], getroffen: [], pausiert: false, ende: null, stufen: [0],
  };
}

/** Zusammenstösse im Abschnitt k (ab 0), gelesen aus `getroffen` (kein eigener Zähler). Treffer in der Schonzeit stehen nicht darin. */
export function stoesseIm(f: Fahrt, k: number): number {
  return f.getroffen.filter((i) => { const r = f.plan.reihen[i]; return !!r && abschnittDerReihe(r.t) === k; }).length;
}
/** Versatz der Zone z; für eine Zone, die noch nicht entschieden ist (ihre Reihen sind dann noch nicht zu sehen), der letzte. */
const stufeDerZone = (stufen: readonly number[], z: number): number => stufen[Math.min(z, stufen.length - 1)] ?? 0;
/** Vorlauf einer Reihe: fest vom Erscheinen bis zu Plitsch. */
export function sichtDerReihe(f: Fahrt, reihe: Reihe): number {
  return sichtFuer(f.plan.tempo, stufeDerZone(f.stufen, zoneVon(reihe.t)));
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
    // Ticket 38: Versatz des nächsten Abschnitts aus den Zusammenstössen des beendeten (am Ziel kein Entscheid mehr)
    else f.stufen.push(naechsteStufe(f.stufen[f.stufen.length - 1], stoesseIm(f, f.abschnitt - 1), f.plan.steigt));
  }
}

/** Reihen, die gerade zu sehen sind (für die Zeichnung), jede mit ihrem eigenen Vorlauf `sicht`: von `t − sicht · nach`
    bis `t + sicht · vor` (Faktoren aus der Grösse des Felds, siehe `zeichenVorlauf` in fluss-ui.ts). */
export function sichtbar(f: Fahrt, vorFaktor: number, nachFaktor = 0.3): { reihe: Reihe; i: number; vor: number; sicht: number }[] {
  const out: { reihe: Reihe; i: number; vor: number; sicht: number }[] = [];
  f.plan.reihen.forEach((reihe, i) => {
    const vor = reihe.t - f.t;
    if (vor > EINPLAN_S * Math.max(1, vorFaktor) || vor < -SICHT.gemuetlich * Math.max(0, nachFaktor) - 1e-9) return;
    const sicht = sichtDerReihe(f, reihe);
    if (vor <= sicht * vorFaktor && vor >= -sicht * nachFaktor) out.push({ reihe, i, vor, sicht });
  });
  return out;
}

// ---------- Ufer, Wellen und Bugwelle im Tempo des Flusses (Ticket 38) ----------

/** Versatz für das Bild zur Spielzeit t: der des laufenden Abschnitts, ab der Grenze über UEBERGANG_S linear übergeblendet. */
export function bildStufeBei(stufen: readonly number[], t: number): number {
  if (!stufen.length) return 0;
  const tt = Number.isFinite(t) ? Math.max(0, t) : 0;
  const j = Math.min(stufen.length - 1, Math.floor(tt / ABSCHNITT_S));
  const s = versatz(stufen[j]);
  const d = tt - j * ABSCHNITT_S;
  if (j === 0 || d >= UEBERGANG_S) return s;
  const alt = versatz(stufen[j - 1]);
  return alt + (s - alt) * (d / UEBERGANG_S);
}
export const bildStufe = (f: Fahrt): number => bildStufeBei(f.stufen, f.t);
/** Weg des Ufers bis zur Spielzeit t, in Vielfachen der Strecke vom oberen Rand bis zu Plitsch (eine Reihe legt sie in ihrem Vorlauf
    zurück). Tempo = 1 / Vorlauf der Stufe des laufenden Abschnitts, ab der Grenze über UEBERGANG_S linear übergeblendet. Geschlossene
    Form aus Spielzeit und `stufen`: ohne Sprung, unabhängig von der Bildrate, steht in der Pause. */
export function uferWegBei(tier: Tempo, stufen: readonly number[], t: number): number {
  const tt = Number.isFinite(t) ? Math.max(0, t) : 0;
  const v = (j: number) => 1 / sichtFuer(tier, stufen[Math.min(j, stufen.length - 1)] ?? 0);
  let weg = 0;
  for (let j = 0; j * ABSCHNITT_S < tt; j++) {
    const d = Math.min(ABSCHNITT_S, tt - j * ABSCHNITT_S);
    if (j === 0 || j >= stufen.length) { weg += v(j) * d; continue; }
    const a = v(j - 1), b = v(j), u = Math.min(d, UEBERGANG_S);
    weg += a * u + ((b - a) * u * u) / (2 * UEBERGANG_S) + b * (d - u);
  }
  return weg;
}
export const uferWeg = (f: Fahrt): number => uferWegBei(f.plan.tempo, f.stufen, f.t);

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
