/* Zahlenotter – Zauberquadrat (Ticket 31): Darstellung als HTML-Text (ohne DOM, in Vitest testbar).
   Schild «Zaubersumme» über dem Quadrat (Baustein .schild aus dem Kiosk), Raster mit 5 Spalten und 4 Zeilen: links und rechts
   ein Rand, in der Mitte die 3 Felder, unten ein Band. Der Rand ist immer reserviert (Summen nach dem Lösen, Rechenkarte der
   Hilfe 2), damit nichts springt. Farben nur über Klassen und die Tokens --zq-…, --hilfe… in style.css; hier steht kein Farbwert. */
import type { Level, Task } from "./logic";
import type { BrettOptionen, BrettZustand, SpielAnsicht } from "./spielansicht";
import type { ZauberAufgabe } from "./zauber";
import { LINIEN, LINIEN_T, fehlerEinteilung, istDiagonale, karteSichtbar, karteTeile, linieSichtbar, zauberBefund } from "./zauber";
import { esc } from "./start";

const Z = (t: Task): ZauberAufgabe => t.zauber as ZauberAufgabe;
const STERN = '<svg class="stern" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.6L21 9l-5.4 4.2L17.6 20 12 16.2 6.4 20l2-6.8L3 9l6.8-.4z"/></svg>';
/** Name eines Felds für den Bildschirmleser: «Reihe 1, Feld 2» (Index der Aufgabe 1 bis 9) */
export const feldName = (i: number): string => `Reihe ${Math.floor((i - 1) / 3) + 1}, Feld ${((i - 1) % 3) + 1}`;
/** Lage im Raster (Spalte 1 und 5 sind der Rand) */
const lage = (i: number): string => `grid-row:${Math.floor((i - 1) / 3) + 1};grid-column:${((i - 1) % 3) + 2}`;

function feldHtml(t: Task, ti: number, i: number, z: BrettZustand, inLinie: boolean): string {
  const il = inLinie ? " in-linie" : "";
  if (t.given[i]) return `<div class="cell given${il}" style="${lage(i)}" role="img" aria-label="${feldName(i)}: ${t.sol[i]}">${t.sol[i]}</div>`;
  const st = t.st[i];
  let cls = "cell blank" + (st === "ok" ? " ok" : st === "bad" ? " bad" : "") + il;
  if (z.aktiv === i) cls += " active";
  if (z.hinweis === i) cls += " hint";
  const txt = esc(t.val[i]);
  return st === "ok"
    ? `<div class="${cls}" style="${lage(i)}" role="img" aria-label="${feldName(i)}: ${txt}">${txt}</div>`
    : `<button class="${cls}" style="${lage(i)}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${feldName(i)}">${txt}</button>`;
}

/** Schild «Zaubersumme»: Zahl (2a bis 3b) oder Eingabefeld (3c, Feld 0 der Aufgabe). Für ↑/↓ zählt das Eingabefeld
    waagrecht in der Mitte der Bühne, also über F2 (data-lage-x, AK-31.16), auch wenn es rechts neben «Zauber-summe» sitzt. */
function schildHtml(t: Task, ti: number, z: BrettZustand, hilfe: boolean): string {
  const lbl = '<span class="zs-lbl" aria-hidden="true">Zauber-<br>summe</span>';
  const cls = "schild zq-schild" + (hilfe ? " hilfe" : "");
  if (t.given[0]) return `<div class="${cls}" role="img" aria-label="Zaubersumme ${t.sol[0]}">${STERN}${lbl}<b class="zs-zahl" aria-hidden="true">${t.sol[0]}</b></div>`;
  const st = t.st[0];
  let c = "cell blank" + (st === "ok" ? " ok" : st === "bad" ? " bad" : "");
  if (z.aktiv === 0) c += " active";
  if (z.hinweis === 0) c += " hint";
  const txt = esc(t.val[0]);
  const feld = st === "ok"
    ? `<div class="${c}" role="img" aria-label="Zaubersumme: ${txt}">${txt}</div>`
    : `<button class="${c}" data-act="cell" data-t="${ti}" data-i="0" aria-label="Zaubersumme" data-lage-x="rahmen">${txt}</button>`;
  return `<div class="${cls}">${STERN}${lbl}${feld}</div>`;
}

/** Band hinter einer Linie: Reihe (z), Spalte (s) oder Diagonale (d, gedreht) */
function bandHtml(k: number, cls: string, extra = ""): string {
  if (istDiagonale(k)) return `<div class="zq-linie d ${cls}" style="--w:${k === 6 ? 45 : -45}deg${extra}"></div>`;
  return `<div class="zq-linie ${k < 3 ? "z" : "s"} ${cls}" style="--i:${k % 3}${extra}"></div>`;
}
/** Lage des Summen-Schildchens am Ende der Linie k: Reihen rechts, Spalten unten, ↘ unten rechts, ↙ unten links */
const summenLage = (k: number): string =>
  k < 3 ? `grid-row:${k + 1};grid-column:5` : k < 6 ? `grid-row:4;grid-column:${k - 1}` : k === 6 ? "grid-row:4;grid-column:5" : "grid-row:4;grid-column:1";

/** Rechenkarte der Hilfe 2: «8 + ? + 6 = 15» bzw. «4 + 9 + 2 = ?», vorlesbar «8 plus Fragezeichen plus 6 gleich 15» */
export function karteHtml(t: Task): string {
  const k = karteTeile(t);
  if (!k) return "";
  const teile = [...k.zahlen, k.summe];
  const sicht = teile.map((v) => (v == null ? '<span class="q">?</span>' : `<span class="k">${v}</span>`));
  const html = `${sicht[0]}<span>+</span>${sicht[1]}<span>+</span>${sicht[2]}<span>=</span>${sicht[3]}`;
  const wort = teile.map((v) => (v == null ? "Fragezeichen" : String(v)));
  return `<div class="rechnung" role="status" aria-label="${wort[0]} plus ${wort[1]} plus ${wort[2]} gleich ${wort[3]}">${html}</div>`;
}

/** Papierblatt: Schild mit Summe (3c leeres Kästchen), Gitter mit einfachen Linien, Lösung blau für die Eltern */
function blattHtml(t: Task, sol: boolean): string {
  const lbl = '<span class="zs-lbl">Zaubersumme</span>';
  const schild = t.given[0]
    ? `<div class="schild zq-schild">${lbl}<b class="zs-zahl">${t.sol[0]}</b></div>`
    : `<div class="schild zq-schild">${lbl}<span class="leer">${sol ? `<b class="sol">${t.sol[0]}</b>` : ""}</span></div>`;
  const zellen = t.sol.slice(1).map((n, k) => (t.given[k + 1] ? `<div class="cell given">${n}</div>` : `<div class="cell blank">${sol ? `<span class="sol">${n}</span>` : ""}</div>`)).join("");
  return `<div class="zq-blatt">${schild}<div class="zq-raster">${zellen}</div></div>`;
}

export function brettHtml(t: Task, ti: number, o: BrettOptionen, z: BrettZustand): string {
  if (o.static) return blattHtml(t, !!o.sol);
  const h = Z(t).hilfe;
  const linie = linieSichtbar(t) ? (h.linie as number) : null;
  const inLinie = new Set(linie == null ? [] : LINIEN_T[linie]);
  let kern = linie == null ? "" : bandHtml(linie, "hilfe");
  let summen = "";
  if (t.solved) {
    // Nach dem Lösen: alle 8 Summen; während dem Leuchten zusätzlich die Bänder, nacheinander (Verzögerung je Linie aus --zq-takt)
    for (let k = 0; k < LINIEN.length; k++) {
      if (z.leuchten) kern += bandHtml(k, "fertig", `;--k:${k}`);
      summen += `<div class="zq-summe${istDiagonale(k) ? " diag" : ""}" style="${summenLage(k)};--k:${k}"><b>${t.sol[0]}</b></div>`;
    }
  }
  const zellen = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => feldHtml(t, ti, i, z, inLinie.has(i))).join("");
  const unten = karteSichtbar(t) ? `<div class="zq-unten">${karteHtml(t)}</div>` : "";
  return `<div class="zq-buehne" data-lage-rahmen>${schildHtml(t, ti, z, linie != null && h.ziel === 0)}<div class="zq-feldrand${t.solved && z.leuchten ? " leuchtet" : ""}" role="group" aria-label="Zauberquadrat"><div class="zq-kern" aria-hidden="true">${kern}</div>${zellen}${summen}${unten}</div></div>`;
}

// ---------- Sätze ----------
export const ZAUBER_SAETZE: Record<string, string> = {
  leer: "Fülle erst alle Felder aus, dann prüfe ich.",
  leerSchild: "Fülle erst das Schild und alle Felder aus, dann prüfe ich.",
  fast: "Fast! Die orangen Felder stimmen noch nicht.",
  // Mit Leerzeichen vorne wie in allen Spielen: «Blatt prüfen» hängt ihn an «fast» an (errMsg), satz() ebenso
  knapp: " Nur 1 daneben. Rechne nochmals nach.",
  tippen: "Trage die Zahlen von deinem Papierblatt ein. Tippe ein leeres Feld an.",
  blatt: "Tippe ein leeres Feld an und gib deine Zahl vom Papier ein.",
  schild: "Fast! Die orangen Felder stimmen noch nicht. Prüf zuerst das Schild: Zähl die volle Linie zusammen.",
  folgeAllgemein: "Fast! Die orangen Felder stimmen noch nicht. Zwei orange Zahlen passen zusammen. Prüf zuerst das Feld mit dem dicken Rand.",
  zehner: "Fast! Die orangen Felder stimmen noch nicht. Schau die Zehner nochmals an.",
  dreher: "Fast! Die orangen Felder stimmen noch nicht. Sind 2 Ziffern vertauscht?",
};
const FAST = ZAUBER_SAETZE.fast;
/** Sätze mit Zahlen aus der Aufgabe (Detail-Design, Sätze zum Folgefehler); die übrigen kommen aus ZAUBER_SAETZE */
export function satz(t: Task, key: string): string | null {
  const S = t.sol[0];
  if (key === "folge") {
    const b = zauberBefund(t, fehlerEinteilung);
    if (b.key === "folge" && b.feld != null && b.folgeFeld != null) {
      const u = t.val[b.feld], f = t.val[b.folgeFeld];
      return `${FAST} Die ${f} passt zu deiner ${u}. Prüf zuerst die ${u}.`;
    }
  }
  if (key === "summe") return `${FAST} Das ist die Summe. Gesucht ist die Zahl, die noch fehlt bis ${S}.`;
  if (key === "knapp") return FAST + ZAUBER_SAETZE.knapp;
  if (key === "sonst") return `${FAST} Zähl die Linie zusammen. Gibt sie ${S}?`;
  return ZAUBER_SAETZE[key] ?? null;
}

export const auftrag = (t: Task): string => (Z(t).summeGegeben ? `Fülle die Lücken. Jede Linie gibt ${t.sol[0]}.` : "Wie viel gibt jede Linie? Schreib es ins Schild.");
export function startSatz(t: Task, k: number): string {
  if (!Z(t).summeGegeben) return "Alle Linien geben gleich viel. Wie viel? Schreib es oben ins Schild.";
  return [`Jede Linie gibt zusammen ${t.sol[0]}: quer, hoch und schräg.`, "Such eine Linie, in der nur 1 Zahl fehlt.", "Du kannst zaubern! Fang bei einer Linie mit nur 1 Lücke an."][k % 3];
}
export const geloestSatz = (t: Task): string => `Alle 8 Linien geben ${t.sol[0]}. Du hast gezaubert!`;
/** Leuchten nach dem Lösen: 8 Linien zu 0,5 s und 0,8 s Pause (4,8 s); bei weniger Bewegung 1,5 s ohne Aufleuchten */
export const TAKT_MS = 500, PAUSE_MS = 800, RUHIG_MS = 1500;
export const nachLoesenMs = (_t: Task, wenigerBewegung: boolean): number => (wenigerBewegung ? RUHIG_MS : LINIEN.length * TAKT_MS + PAUSE_MS);
export const fensterZeile = (t: Task): string => `Zaubersumme: <b>${t.sol[0]}</b>`;
export function blattAnleitung(sheet: { level: Level; station: string }): string {
  const text = sheet.station === "3c"
    ? "Zähl die volle Linie zusammen und schreib die Summe ins Schild. Dann fülle die Lücken."
    : "Jede Linie gibt die Zahl im Schild: quer, hoch und schräg. Fülle die Lücken.";
  return `<p class="instr">${text}</p>`;
}

export const ZAUBER_ANSICHT: SpielAnsicht = {
  brett: brettHtml,
  platz: () => "",
  auftrag,
  werkzeugKnopf: () => "",
  saetze: ZAUBER_SAETZE,
  satz,
  startSatz,
  wechselSatz: () => null,
  fensterZeile,
  blattAnleitung,
  blattFuss: "Fertig? Rechne jede Linie nach!",
  geloest: "Zauberquadrate gelöst",
  blattWahl: "Zauberquadrat (6 Quadrate)",
  geloestSatz,
  nachLoesenMs,
};
