/* Zahlenotter – Otter-Kiosk (Ticket 18): Darstellung als HTML-Text (ohne DOM, in Vitest testbar).
   Münzen und Noten sind eigene, vereinfachte Zeichnungen (keine echten Motive). Farben nur über Klassen und Tokens in
   style.css; hier steht kein Farbwert. Franken-Münzen tragen einen Punktkranz, Rappen-Münzen einen glatten Ring
   (ohne Farbe unterscheidbar). Grösse wie echt über --d (mm) mal --mm bzw. --w mal --nm. */
import type { Level, Task } from "./logic";
import type { BrettOptionen, BrettZustand, SpielAnsicht } from "./spielansicht";
import type { KioskAufgabe } from "./kiosk";
import { anzeigeStuecke, fmtBetrag, geldName, geldStueck, hatWerkzeug, istNote, mitStueck, spruenge, vorlesBetrag, WARE_ARTIKEL, wegPunkte, zwischensummen } from "./kiosk";
import { esc } from "./start";

const K = (t: Task): KioskAufgabe => t.kiosk as KioskAufgabe;
/** Schreibweise der Antwort: Klasse 1 «12 Fr.», sonst «12 Fr. 0 Rp.» */
const formAntwort = (t: Task) => (t.level === 1 ? "franken" : "felder") as "franken" | "felder";

// ---------- Münzen und Noten ----------
/** Eine Münze: Wert gross in der Mitte, Einheit darunter; Franken mit Punktkranz, Rappen mit glattem Ring */
export function muenzeHtml(wert: number, zusatz = ""): string {
  const g = geldStueck(wert)!;
  const fr = g.art === "franken";
  const zahl = fr ? String(wert / 100) : String(wert);
  let rand = "";
  if (fr) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rand += `<circle class="kranz" cx="${(50 + 39 * Math.cos(a)).toFixed(2)}" cy="${(50 + 39 * Math.sin(a)).toFixed(2)}" r="2.8"/>`; }
  else rand = '<circle class="ring" cx="50" cy="50" r="39"/>';
  const lang = zahl.length > 1;
  return `<span class="stueck"><span class="muenze ${fr ? "fr" : "rp"}${wert === 5 ? " gold" : ""}" style="--d:${g.mm}" role="img" aria-label="${geldName(wert)}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="f" cx="50" cy="50" r="46"/>${rand}<text class="w" x="50" y="${lang ? 57 : 61}" font-size="${lang ? 36 : 46}">${zahl}</text><text class="e" x="50" y="${lang ? 78 : 81}" font-size="17">${fr ? "Fr." : "Rp."}</text></svg></span>${zusatz}</span>`;
}
/** Eine Note: Rechteck mit dicker Kontur, Wert links, «Franken» darunter, neutrales Wellenmuster rechts */
export function noteHtml(wert: number, zusatz = ""): string {
  const g = geldStueck(wert)!;
  return `<span class="stueck"><span class="note n${wert / 100}" style="--w:${g.breite}" role="img" aria-label="${geldName(wert)}"><span class="wl"><span class="wert">${wert / 100}</span><span class="einh">Franken</span></span><svg class="motiv" viewBox="0 0 60 80" aria-hidden="true"><path d="M5 20 q10 -10 20 0 t20 0 t20 0"/><path d="M5 40 q10 -10 20 0 t20 0 t20 0"/><path d="M5 60 q10 -10 20 0 t20 0 t20 0"/><circle cx="40" cy="30" r="12"/></svg></span>${zusatz}</span>`;
}
export const stueckHtml = (wert: number, zusatz = ""): string => (istNote(wert) ? noteHtml(wert, zusatz) : muenzeHtml(wert, zusatz));

/** Geld auf dem Tresen: Noten in einer eigenen Reihe über den Münzen; mit Vorzählen Zwischensummen unter jedem Stück.
    leuchten: die Zählchips leuchten der Reihe nach auf (nur gleich nach «Hilfe», nicht bei jedem Neuzeichnen) */
export function geldHtml(stuecke: number[], zaehl: (number | null)[] | null, leuchten = false): string {
  const chip = (i: number) => {
    if (!zaehl) return "";
    const v = zaehl[i];
    return v === null ? `<span class="zs q" style="--i:${i}" role="img" aria-label="Das zählst du">?</span>` : `<span class="zs" style="--i:${i}">${esc(fmtBetrag(v, "kurz")).replace(" Fr. ", " Fr.<br>")}</span>`;
  };
  const html = stuecke.map((v, i) => stueckHtml(v, chip(i)));
  const noten = html.filter((_, i) => istNote(stuecke[i])), muenzen = html.filter((_, i) => !istNote(stuecke[i]));
  const cls = "geld" + (zaehl ? " zaehlt" + (leuchten ? " leuchtet" : "") : "");
  return (noten.length ? `<div class="${cls} noten">${noten.join("")}</div>` : "") + (muenzen.length ? `<div class="${cls}">${muenzen.join("")}</div>` : "");
}

// ---------- Waren (einfache Zeichnungen, keine Marken) ----------
const WARE_BILD: Record<string, string> = {
  Glace: '<path class="w4" d="M20 44 L37 92 L54 44Z"/><circle class="w1" cx="28" cy="34" r="14"/><circle class="w5" cx="46" cy="34" r="14"/><circle class="w3" cx="37" cy="20" r="14"/>',
  Gipfeli: '<path class="w4" d="M6 70 Q18 30 37 32 Q56 30 68 70 Q58 60 50 63 Q44 48 37 48 Q30 48 24 63 Q16 60 6 70Z"/>',
  Apfel: '<path class="w3" d="M37 34 C14 24 6 56 18 76 C26 90 34 86 37 84 C40 86 48 90 56 76 C68 56 60 24 37 34Z"/><path class="l" d="M37 34 Q38 22 44 16"/><path class="w3" d="M40 24 Q52 14 60 22 Q50 30 40 24Z"/>',
  Sirup: '<path class="w2" d="M28 14 H46 V26 Q56 34 56 46 V88 H18 V46 Q18 34 28 26Z"/><rect class="w1" x="18" y="52" width="38" height="20"/>',
  Weggli: '<ellipse class="w4" cx="37" cy="62" rx="31" ry="22"/><path class="l" d="M37 42 V82"/>',
  Ball: '<circle class="w2" cx="37" cy="56" r="30"/><path class="l" d="M7 56 H67 M37 26 Q22 56 37 86 M37 26 Q52 56 37 86"/>',
  Buch: '<rect class="w1" x="12" y="26" width="50" height="62" rx="4"/><path class="l" d="M22 26 V88 M30 44 H54 M30 54 H50"/>',
  Rucksack: '<rect class="w3" x="14" y="30" width="46" height="58" rx="12"/><path class="l" d="M27 30 Q27 16 37 16 Q47 16 47 30"/><rect class="w5" x="22" y="54" width="30" height="20" rx="5"/>',
  Spielzeugboot: '<path class="w2" d="M6 62 H68 L58 84 H16Z"/><path class="w5" d="M36 16 V58 H14Z"/><path class="w1" d="M40 24 V58 H60Z"/>',
};
export const wareHtml = (ware: string): string =>
  `<svg class="ware" viewBox="0 0 74 96" width="74" height="96" aria-hidden="true">${WARE_BILD[ware] || ""}</svg>`;

/** Kauf beim Rückgeld: Ware mit Preisschild, Pfeil, das Geldstück, mit dem Plitsch bezahlt */
function kaufHtml(k: KioskAufgabe): string {
  return `<div class="kauf"><div class="preis">${wareHtml(k.ware!)}<div class="schild" role="img" aria-label="${esc(k.ware!)} kostet ${esc(vorlesBetrag(k.preis!))}">${esc(fmtBetrag(k.preis!, "felder"))}</div><span class="lbl">kostet</span></div><span class="pfeilk" aria-hidden="true">→</span>
    <div class="preis">${stueckHtml(k.bezahlt!)}<span class="lbl">Plitsch bezahlt</span></div></div>`;
}
/** Band «Weg»: Preis → nächster Franken → Bezahltes; Sprünge «+ ?» bzw. beschriftet («+ 30 Rp.», «+ 1 Fr.»).
    neu: das Band ist eben erschienen oder hat sich geändert, nur dann als Live-Region (sonst bei jeder Ziffer neu angesagt) */
export function wegHtml(t: Task, neu = false): string {
  const w = wegPunkte(t), sp = spruenge(t), mit = K(t).hilfe.spruenge;
  const sprung = (i: number) => `<span class="sprung">${mit ? "+ " + esc(fmtBetrag(sp[i], "kurz")) : "+ ?"}<i aria-hidden="true">⟶</i></span>`;
  const label = `Weg: von ${vorlesBetrag(w[0])} bis ${vorlesBetrag(w[1])}, dann bis ${vorlesBetrag(w[2])}` + (mit ? `. Sprünge: ${sp.map(vorlesBetrag).join(" und ")}` : "");
  return `<div class="weg" role="${neu ? "status" : "group"}" aria-label="${esc(label)}"><span class="halt">${esc(fmtBetrag(w[0], "kurz"))}</span>${sprung(0)}<span class="halt">${esc(fmtBetrag(w[1], "kurz"))}</span>${sprung(1)}<span class="halt">${esc(fmtBetrag(w[2], "kurz"))}</span></div>`;
}

// ---------- Antwortfelder (Muster wie cellHtml in ui.ts) ----------
const FELD_NAME = ["Franken", "Rappen"];
function feldHtml(t: Task, ti: number, i: number, z: BrettZustand): string {
  if (t.given[i]) return `<div class="cell given" role="img" aria-label="${FELD_NAME[i]}: ${t.sol[i]}">${t.sol[i]}</div>`;
  const st = t.st[i];
  let cls = "cell blank" + (st === "ok" ? " ok" : st === "bad" ? " bad" : "");
  if (z.aktiv === i) cls += " active";
  if (z.hinweis === i) cls += " hint";
  return st === "ok"
    ? `<div class="${cls}" role="img" aria-label="${FELD_NAME[i]}: ${esc(t.val[i])}">${esc(t.val[i])}</div>`
    : `<button class="${cls}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${FELD_NAME[i]}">${esc(t.val[i])}</button>`;
}
function antwortHtml(t: Task, ti: number, z: BrettZustand): string {
  let h = `<div class="betrag" role="group" aria-label="Antwort">${feldHtml(t, ti, 0, z)}<span class="einheit" aria-hidden="true">Fr.</span>`;
  if (t.sol.length > 1) h += `${feldHtml(t, ti, 1, z)}<span class="einheit" aria-hidden="true">Rp.</span>`;
  return h + "</div>";
}
/** Papierblatt: Linien «______ Fr. ______ Rp.» (Klasse 1 nur Fr.), mit Lösung für die Eltern */
function linienHtml(t: Task, sol: boolean): string {
  const teil = (i: number) => (t.given[i] ? String(t.sol[i]) : sol ? `<b class="sol">${t.sol[i]}</b>` : "______");
  const vor = K(t).art === "rueckgeld" ? "Rückgeld: " : "";
  return `<div class="antwort">${vor}${teil(0)} Fr.${t.sol.length > 1 ? ` ${teil(1)} Rp.` : ""}</div>`;
}

export function brettHtml(t: Task, ti: number, o: BrettOptionen, z: BrettZustand): string {
  const k = K(t);
  let tresen: string;
  if (k.art === "betrag") {
    const zaehl = !o.static && k.hilfe.vorzaehlen ? zwischensummen(t) : null;
    tresen = geldHtml(o.static ? k.stuecke : anzeigeStuecke(t), zaehl, !!z.frisch);
  } else tresen = kaufHtml(k) + (!o.static && k.hilfe.weg ? wegHtml(t, !!z.frisch) : "");
  if (o.static) return `<div class="kiosk blatt"><div class="tresen">${tresen}</div>${linienHtml(t, !!o.sol)}</div>`;
  return `<div class="kiosk"><div class="markise" aria-hidden="true"></div><div class="tresen">${tresen}</div></div>${antwortHtml(t, ti, z)}`;
}

// ---------- Werkzeug, Sätze ----------
const ordnenIcon = '<svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="5" cy="15" r="4"/><circle cx="14" cy="13" r="6"/><circle cx="21.5" cy="17" r="3"/><path d="M2 3h22" stroke-linecap="round"/></svg>';
const wegIcon = '<svg width="28" height="20" viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M2 16h24"/><path d="M4 16 Q9 3 14 16"/><path d="M14 16 Q20 3 26 16"/></svg>';
/** Schild am Knopf, gleiches Muster wie costBadge in ui.ts */
export const kostenSchild = (cost: 0 | 1): string => `<span class="badge${cost ? " cost" : ""}">${cost ? "1 Hilfepunkt" : "gratis"}</span>`;

export function werkzeugKnopf(t: Task): string {
  if (!hatWerkzeug(t)) return ""; // Station 1a: das Geld liegt schon geordnet
  const k = K(t);
  const [on, icon, an, aus] = k.art === "betrag" ? [k.hilfe.ordnen, ordnenIcon, "Ordnen", "Durcheinander"] : [k.hilfe.weg, wegIcon, "Weg zeigen", "Weg ausblenden"];
  return on
    ? `<button class="btn alt on" data-act="werkzeug" aria-pressed="true">${icon}<span>${aus}</span></button>`
    : `<button class="btn alt" data-act="werkzeug" aria-pressed="false">${icon}<span>${an}</span>${kostenSchild(0)}</button>`;
}

export const KIOSK_SAETZE: Record<string, string> = {
  leer: "Fülle erst alle leeren Felder aus, dann prüfe ich.",
  leer1: "Tippe zuerst eine Zahl ins leere Feld.",
  leerRp: "Keine Rappen? Dann tippe 0.",
  leer2: "Fülle erst beide Felder aus. Keine Rappen? Dann tippe 0.",
  rp5: "Rappen gibt es nur in 5er-Schritten: 0, 5, 10, 15 … 95.",
  fast: "Fast! Die orangen Felder stimmen noch nicht.",
  knapp: " Ganz knapp daneben. Zähle nochmals nach.",
  tippen: "Trage die Beträge von deinem Papierblatt ein. Tippe ein leeres Feld an.",
  blatt: "Tippe ein leeres Feld an und gib deinen Betrag vom Papier ein.",
  nurFr: "Die Rappen stimmen! Zähle die Franken nochmals.",
  nurRp: "Die Franken stimmen! Zähle die Rappen nochmals.",
  beide: "Fast! Die orangen Felder stimmen noch nicht. Fang beim grössten Stück an.",
  fr1: "Fast! Das orange Feld stimmt noch nicht. Fang beim grössten Stück an.",
  vertauscht: "Schau nochmals: Die Franken kommen ins erste Feld, die Rappen ins zweite.",
  preis: "Das ist der Preis. Wie viel bekomme ich zurück?",
  bezahlt: "So viel habe ich bezahlt. Wie viel ist übrig?",
  wechsel: "Die Franken hast du. Jetzt die Rappen.",
};

export function auftrag(t: Task): string {
  if (K(t).art === "rueckgeld") return "Wie viel Rückgeld bekommt Plitsch?";
  return t.level === 1 ? "Wie viele Franken liegen auf dem Tresen?" : "Wie viel Geld liegt auf dem Tresen?";
}
const START_ZWEI = ["Zähle alles zusammen. Tipp zuerst die Franken ein.", "Fang beim grössten Stück an.", "Schau gut hin: Franken oder Rappen?"];
export function startSatz(t: Task, k: number): string {
  const a = K(t);
  if (a.art === "rueckgeld") return `Ich kaufe ${WARE_ARTIKEL[a.ware!] || "ein"} ${a.ware}. Ich bezahle ${mitStueck(a.bezahlt!)}.`;
  if (t.level === 1) return "Zähle die Franken." + (a.stuecke.includes(500) ? " Der Fünfliber ist 5 Franken wert." : "");
  if (a.stuecke.some(istNote)) return "Fang bei den Noten an. Dann kommen die Münzen.";
  return START_ZWEI[k % 3];
}
export function fensterZeile(t: Task): string {
  const k = K(t), b = `<b>${esc(fmtBetrag(k.loesung, formAntwort(t)))}</b>`;
  return k.art === "rueckgeld" ? `Plitsch bekommt ${b} zurück.` : `Auf dem Tresen lagen ${b}.`;
}
export function blattAnleitung(sheet: { level: Level; station: string }): string {
  const text = sheet.station === "3d" ? "1 bis 4: Wie viel Geld ist es? 5 und 6: Wie viel Rückgeld gibt es?"
    : sheet.station === "3c" ? "Wie viel Rückgeld gibt es? Schreibe den Betrag auf die Linie."
    : "Wie viel Geld ist es? Schreibe den Betrag auf die Linie.";
  return `<p class="instr">${text}</p>`;
}

export const KIOSK_ANSICHT: SpielAnsicht = {
  brett: brettHtml,
  platz: () => "",
  auftrag,
  werkzeugKnopf,
  saetze: KIOSK_SAETZE,
  startSatz,
  // Wechsel ins Feld Rp., wenn die Franken schon dastehen
  wechselSatz: (t, nach) => (nach === 1 && t.sol.length > 1 && !t.given[0] && t.val[0] !== "" && t.st[1] !== "ok" ? KIOSK_SAETZE.wechsel : null),
  fensterZeile,
  blattAnleitung,
  blattFuss: "Fertig? Prüfe deine Beträge!",
  geloest: "Kiosk-Aufgaben gelöst",
  blattWahl: "Otter-Kiosk (6 Aufgaben)",
};
