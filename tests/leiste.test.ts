// Ziffernleiste (Ticket 33): Baustein, Zustände, Rollen, Stilregeln und die Stellen in ui.ts.
// Die Lage im Browser (nichts verdeckt, Tasten ≥ 48 px, ohne Scrollen am iPad) misst der Tester in der Sitzung mit Playwright,
// nicht in der Pipeline (Entscheid Ticket 13).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { leisteHtml, bereichFuer, rollWeg, SYMBOLE, type Rechteck } from "../src/leiste";

const roh = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const css = roh.replace(/\s+/g, " ");
const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const leisteSrc = readFileSync(new URL("../src/leiste.ts", import.meta.url), "utf8");
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");

/** Block ab Kopf bis zur passenden schliessenden Klammer */
const block = (kopf: string, text = css): string => {
  const start = text.indexOf(kopf);
  if (start < 0) throw new Error("Block fehlt: " + kopf);
  let tiefe = 0;
  for (let i = text.indexOf("{", start); i < text.length; i++) {
    if (text[i] === "{") tiefe++;
    if (text[i] === "}") { tiefe--; if (tiefe === 0) return text.slice(start, i + 1); }
  }
  return text.slice(start);
};
const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
const QUER = "@media (orientation:landscape) and (min-width:900px) and (max-height:1000px){";
const SEITLICH = "@media (orientation:landscape) and (min-width:900px) and (min-height:501px) and (max-height:1000px){";
// Ticket 33, Befund B1: die Otter-Uhr steht erst ab 620 px Höhe mit der Leiste rechts (eigener Block)
const SEITLICH_UHR = "@media (orientation:landscape) and (min-width:900px) and (min-height:620px) and (max-height:1000px){";
const MITTEL = "@media (min-width:601px) and (max-width:899px){";
const NATEL = "@media (max-width:600px){";
const FLACH = "@media (orientation:landscape) and (max-height:500px){";
// Abschnitt «Ziffernleiste (Ticket 33)» bis zum nächsten Abschnittskommentar (Zeilenanfang «/* »)
const abschnitt = (() => {
  const a = roh.indexOf("\n/* Ziffernleiste (Ticket 33): fest am unteren Rand") + 1;
  const ende = roh.indexOf("*/", a) + 2;
  return roh.slice(a, roh.indexOf("\n/* ", ende));
})();
const fn = (name: string, bis: string) => ui.slice(ui.indexOf(name), ui.indexOf(bis, ui.indexOf(name)));
const AUS = { gesperrt: false, ruhig: false };

describe("AK-33.1 Ein Baustein für alle Geräte (leisteHtml)", () => {
  const h = leisteHtml("", AUS);
  it("AK-33.1: T-33.1.1 Hülle .leiste mit Gruppe und Namen, innen .leiste-in, weder ruhig noch inert", () => {
    expect(h.match(/class="leiste"/g)!.length).toBe(1);
    expect(h).toContain('<div class="leiste" role="group" aria-label="Tasten zum Antworten">');
    expect(h.match(/class="leiste-in"/g)!.length).toBe(1);
    expect(h).not.toContain("ruhig");
    expect(h).not.toContain("inert");
  });
  it("AK-33.1: T-33.1.2 zehn Ziffertasten in der Folge 1 … 9, 0, Text gleich der Ziffer, ohne aria-label", () => {
    const tasten = [...h.matchAll(/<button class="taste" data-act="key" data-d="(\d)">(\d)<\/button>/g)];
    expect(tasten.map((m) => m[1]).join(",")).toBe("1,2,3,4,5,6,7,8,9,0");
    for (const m of tasten) expect(m[2]).toBe(m[1]);
    expect(h.match(/data-act="key"/g)!.length).toBe(10);
  });
  it("AK-33.1: T-33.1.3 Löschen, Voriges Feld, Nächstes Feld je einmal, als Aktionstasten; Voriges Feld in jedem Zustand", () => {
    expect(h).toContain('<button class="taste aktion loeschen" data-act="back" aria-label="Löschen">');
    expect(h).toContain('<button class="taste aktion zurueck" data-act="prev" aria-label="Voriges Feld">');
    expect(h).toContain('<button class="taste aktion vor" data-act="next" aria-label="Nächstes Feld">');
    for (const a of ["back", "prev", "next"]) expect(h.split(`data-act="${a}"`).length - 1).toBe(1);
    for (const z of [{ gesperrt: true, ruhig: false }, { gesperrt: false, ruhig: true }, { gesperrt: true, ruhig: true }]) expect(leisteHtml("", z)).toContain('data-act="prev"');
  });
  it("AK-33.1: T-33.1.4 gezeichnete Symbole (Inline-SVG, aria-hidden, Pfade aus dem Detail-Design, currentColor), keine Schriftzeichen", () => {
    expect(h.match(/<svg/g)!.length).toBe(3);
    expect(h.match(/<svg[^>]*aria-hidden="true"/g)!.length).toBe(3);
    const knopf = (a: string) => h.slice(h.indexOf(`data-act="${a}"`), h.indexOf("</button>", h.indexOf(`data-act="${a}"`)));
    expect(knopf("back")).toContain('viewBox="0 0 40 32"');
    expect(knopf("back")).toContain('d="M14 4h20a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H14L3 16z"');
    expect(knopf("back")).toContain('d="M19.5 11.5l9 9M28.5 11.5l-9 9"');
    expect(knopf("next")).toContain('d="M5 16h21M18 7l9 9-9 9"');
    expect(knopf("prev")).toContain('d="M27 16H6M14 7l-9 9 9 9"');
    for (const s of Object.values(SYMBOLE)) { expect(s).toContain('stroke="currentColor"'); expect(s).not.toMatch(/#[0-9a-fA-F]{3}/); }
    expect(h).not.toMatch(/[⌫←→]/);
  });
  it("AK-33.1: T-33.1.5 die Knopfreihe steht unverändert als letztes in .knoepfe (nicht .tools)", () => {
    const k = leisteHtml('<b id="x"></b>', AUS);
    expect(k).toContain('<div class="knoepfe"><b id="x"></b></div>');
    expect(k.indexOf('<div class="knoepfe">')).toBeGreaterThan(k.lastIndexOf("</button>"));
    expect(k).not.toContain('class="tools"');
  });
  it("AK-33.1: T-33.1.6 öffnende und schliessende div, button, svg sind ausgeglichen", () => {
    for (const tag of ["div", "button", "svg"]) expect((h.match(new RegExp(`<${tag}[ >]`, "g")) || []).length, tag).toBe((h.match(new RegExp(`</${tag}>`, "g")) || []).length);
  });
  it("AK-33.1: T-33.1.7 leiste.ts ohne Import, ohne Browser, ohne Speicher, Netz, Zufall und feste Farben", () => {
    expect(leisteSrc).not.toMatch(/^\s*import\s/m);
    for (const w of ["document", "window", "localStorage", "fetch", "Math.random"]) expect(leisteSrc, w).not.toContain(w);
    expect(leisteSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("AK-33.1: T-33.1.8 padHtml gibt es nicht mehr; playHtml und checkHtml rufen leisteHtml", () => {
    expect(ui).not.toContain("padHtml");
    expect(fn("  function playHtml() {", "  function flagIcon()")).toContain("leisteHtml(");
    expect(fn("  function checkHtml() {", "  function pfadZeile(")).toContain("leisteHtml(");
  });
});

describe("AK-33.2 Knopfreihe je Spiel", () => {
  const play = fn("  function playHtml() {", "  function flagIcon()");
  const chk = fn("  function checkHtml() {", "  function pfadZeile(");
  it("AK-33.2: T-33.2.1 Reihenfolge Werkzeug, Hilfe, Prüfen im Aufruf von leisteHtml", () => {
    const aufruf = play.slice(play.indexOf("leisteHtml("));
    const i = aufruf.indexOf("helpBtnHtml(t)"), j = aufruf.indexOf('data-act="hint"'), k = aufruf.indexOf('<button class="btn orange" data-act="check">Prüfen</button>');
    expect(i).toBeGreaterThan(-1);
    expect(j).toBeGreaterThan(i);
    expect(k).toBeGreaterThan(j);
  });
  it("AK-33.2: T-33.2.2 der Hilfe-Knopf ist Zeichen für Zeichen der bisherige", () => {
    expect(play).toContain('<button class="btn alt" data-act="hint">${bulb} Hilfe${ZO.hilfeKosten(t) != null ? costBadge(ZO.hilfeKosten(t)) : ""}</button>');
  });
  it("AK-33.2: T-33.2.3 Prüfmodus: nur «Alles prüfen», keine Hilfe und kein Werkzeug", () => {
    // Ticket 36: drittes Argument mit den Tasten der aktiven Aufgabe (Otter-Sudoku: Zeichen; sonst null, Leiste bytegleich)
    expect(chk).toContain(`leisteHtml('<button class="btn orange" data-act="checkAll">Alles prüfen</button>', leistenZustand(), pruefTasten())`);
    expect(chk).not.toContain('data-act="hint"');
    expect(chk).not.toContain("helpBtnHtml");
  });
});

describe("AK-33.3 Gesperrt und ruhig", () => {
  it("AK-33.3: T-33.3.1 bis T-33.3.3 inert bei offenem Fenster, Klasse ruhig beim Leuchten, beides zusammen", () => {
    const g = leisteHtml("", { gesperrt: true, ruhig: false });
    expect(g).toContain(' inert>');
    expect(g).not.toContain("ruhig");
    const r = leisteHtml("", { gesperrt: false, ruhig: true });
    expect(r).toContain('class="leiste ruhig"');
    expect(r).not.toContain("inert");
    const b = leisteHtml("", { gesperrt: true, ruhig: true });
    expect(b).toContain('<div class="leiste ruhig" role="group" aria-label="Tasten zum Antworten" inert>');
  });
  it("AK-33.3: T-33.3.4 gesperrt aus Fenster, Angebot und «Kopieren ging nicht», ruhig aus dem Leuchten", () => {
    expect(ui).toContain("const leistenZustand = () => ({ gesperrt: !!(S.overlay || S.angebot || S.copyFail), ruhig: !!S.leuchten });");
  });
  it("AK-33.3: T-33.3.5 LEUCHTEN_GESPERRT steht wörtlich wie vorher", () => {
    expect(ui).toContain('const LEUCHTEN_GESPERRT = ["key", "back", "next", "prev", "cell", "hint", "check", "werkzeug", "arcs", "pfeile", "eq"];');
    expect(ui).toContain("if (S.leuchten && LEUCHTEN_GESPERRT.includes(a)) { leuchtenEnde(); return; }");
  });
  it("AK-33.3: T-33.3.6 ruhig = Deckkraft 55 %, bleibt antippbar", () => {
    expect(css).toContain(".leiste.ruhig{opacity:var(--leiste-ruhig)}");
    expect(root).toContain("--leiste-ruhig:.55;");
    expect(css).not.toMatch(/\.leiste\.ruhig\{[^}]*pointer-events/);
  });
});

describe("AK-33.4 Lage und ein Verhalten", () => {
  it("AK-33.4: T-33.4.1 fest unten, Ebene --ebene-pad unter Fenster und Meldung", () => {
    expect(css).toContain(".leiste{position:fixed;left:0;right:0;bottom:0;z-index:var(--ebene-pad);");
    expect(root).toContain("--ebene-pad:5;");
    expect(css).toMatch(/\.overlay\{[^}]*z-index:10;/);
    expect(css).toMatch(/\.toast\{[^}]*z-index:20/);
  });
  it("AK-33.4: T-33.4.2 kein .pad mehr und nichts klebt im Natel-Block", () => {
    expect(css).not.toContain(".pad.sticky");
    expect(css).not.toMatch(/\.pad[ {.:]/);
    expect(block(NATEL)).not.toContain("position:sticky");
  });
  it("AK-33.4: T-33.4.3 in playHtml steht die Leiste nach der Code-Zeile und vor dem Fenster", () => {
    const play = fn("  function playHtml() {", "  function flagIcon()");
    const ret = play.slice(play.indexOf("return `<div class=\"noprint"));
    expect(ret.indexOf("leisteHtml(")).toBeGreaterThan(ret.indexOf('class="code-tag"'));
    expect(ret.indexOf("${ov}")).toBeGreaterThan(ret.indexOf("leisteHtml("));
  });
  it("AK-33.4: T-33.4.4 kein transform, filter, contain oder will-change auf #app, .noprint, .spiel-*", () => {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].split(",").map((x: string) => x.trim());
      if (!sel.some((x: string) => /^(#app|\.noprint|\.spiel-[a-z]+)$/.test(x))) continue;
      expect(m[2], m[1]).not.toMatch(/(^|;)\s*(transform|filter|contain|will-change):/);
    }
  });
});

describe("AK-33.5 Raster je Gerät (nur CSS)", () => {
  it("AK-33.5: T-33.5.1 genau ein Natel-Block, Anker wörtlich", () => {
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
    expect(css).toContain("/* Natel (schmaler als 600 px)");
  });
  it("AK-33.5: T-33.5.2 Natel: Tasten 56 px, ohne ←, 6 Spalten ohne Bereich zu", () => {
    const n = block(NATEL);
    expect(n).toMatch(/--taste-h:56px/);
    expect(n).toContain(".leiste .taste.zurueck{display:none}");
    expect(n).toContain('.leiste-in{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-areas:"z1 z2 z3 z4 z5 lo" "z6 z7 z8 z9 z0 vo" "kn kn kn kn kn kn"}');
  });
  it("AK-33.5: T-33.5.3 Natel: kein Kleben, keine .pad-Regel, Uhr wie bisher", () => {
    const n = block(NATEL);
    expect(n).not.toContain("sticky");
    expect(n).not.toContain(".pad");
    expect(n).toContain(":root{--uhr:clamp(240px,min(88vw,42vh),300px);");
  });
  it("AK-33.5: T-33.5.4 «flach» nach dem Natel-Block, Tasten 48 px, ← sichtbar", () => {
    expect(css.indexOf(FLACH)).toBeGreaterThan(css.indexOf(NATEL));
    const f = block(FLACH);
    expect(f).toContain("--taste-h:48px");
    expect(f).not.toContain("zurueck");
    expect(f).toContain('"zu vo kn kn kn kn kn kn kn kn kn"');
  });
  it("AK-33.5: T-33.5.5 Reihenfolge Querformat, Leiste seitlich, mittel, Natel, flach", () => {
    const folge = [QUER, SEITLICH, SEITLICH_UHR, MITTEL, "/* Natel (schmaler als 600 px)", FLACH].map((k) => css.indexOf(k));
    for (const i of folge) expect(i).toBeGreaterThan(-1);
    expect([...folge].sort((a, b) => a - b)).toEqual(folge);
  });
  it("AK-33.5: T-33.5.6 genau ein Block «Leiste seitlich»; «flach» setzt nichts von dort zurück", () => {
    expect(css.split("(min-width:900px) and (min-height:501px) and (max-height:1000px)").length - 1).toBe(1);
    // Ticket 33, Befund B1: dazu genau ein Block für die Otter-Uhr ab 620 px
    expect(css.split("(min-width:900px) and (min-height:620px) and (max-height:1000px)").length - 1).toBe(1);
    const f = block(FLACH);
    expect(f).not.toMatch(/left:|right:|:has\(/);
  });
  it("AK-33.5: mittel (iPad hoch): 7 Spalten, Löschen doppelt breit, ← und → nebeneinander, Tasten 72 px", () => {
    const m = block(MITTEL);
    expect(m).toContain("--taste-h:72px");
    expect(m).toContain('grid-template-areas:"z1 z2 z3 z4 z5 lo lo" "z6 z7 z8 z9 z0 zu vo" "kn kn kn kn kn kn kn"');
  });
  it("AK-33.5: Breit (allgemein): 11 Spalten, Löschen oben rechts, ← → links unten, Knöpfe rechts", () => {
    expect(css).toContain('.leiste-in{max-width:var(--leiste-max);margin:0 auto;display:grid;gap:var(--taste-luecke);grid-template-columns:repeat(11,minmax(0,1fr));grid-template-areas:"z1 z2 z3 z4 z5 z6 z7 z8 z9 z0 lo" "zu vo kn kn kn kn kn kn kn kn kn"}');
    expect(css).toContain(".knoepfe{grid-area:kn;display:flex;gap:var(--taste-luecke);justify-content:flex-end;min-width:0}");
  });
});

describe("AK-33.7 Platz für den Inhalt", () => {
  it("AK-33.7: T-33.7.1 Polster und Rollrand mit --leiste-h, bei «Leiste seitlich» nur Sicherheitsrand, ohne !important", () => {
    expect(root).toContain("--leiste-h:0px;");
    expect(css).toContain("html.mit-leiste{scroll-padding-bottom:calc(var(--leiste-h) + var(--abstand-l))}");
    expect(css).toContain("html.mit-leiste #app{padding-bottom:calc(var(--leiste-h) + var(--abstand-l))}");
    // Ticket 33, Befund B1: Otter-Uhr im eigenen Block ab 620 px
    const s = block(SEITLICH), u = block(SEITLICH_UHR);
    // Ticket 36: Otter-Sudoku (.spiel-s) am Ende der Liste angehängt (Vorgabe Architekt, T-36.29.1)
    expect(s).toContain("html.mit-leiste:has(#app>.spiel-k,#app>.spiel-z,#app>.spiel-m,#app>.spiel-h,#app>.spiel-s) #app{padding-bottom:calc(env(safe-area-inset-bottom) + var(--abstand-l))}");
    expect(s).toContain("html.mit-leiste:has(#app>.spiel-k,#app>.spiel-z,#app>.spiel-m,#app>.spiel-h,#app>.spiel-s){scroll-padding-bottom:calc(env(safe-area-inset-bottom) + var(--abstand-l))}");
    expect(u).toContain("html.mit-leiste:has(#app>.spiel-u) #app{padding-bottom:calc(env(safe-area-inset-bottom) + var(--abstand-l))}");
    expect(u).toContain("html.mit-leiste:has(#app>.spiel-u){scroll-padding-bottom:calc(env(safe-area-inset-bottom) + var(--abstand-l))}");
    expect(css).toContain("html.mit-leiste .toast{bottom:calc(var(--leiste-h) + var(--abstand-m))}");
    expect(abschnitt + s + u).not.toContain("!important");
  });
  it("AK-33.7: T-33.7.2 render() setzt mit-leiste vor dem Rücksprung der Flussfahrt; ohne Leiste 0px und disconnect", () => {
    const r = fn("  function render() {", "  // Ticket 33: was nach dem Zeichnen");
    expect(r.indexOf('classList.toggle("mit-leiste"')).toBeGreaterThan(-1);
    expect(r.indexOf('classList.toggle("mit-leiste"')).toBeLessThan(r.indexOf('if (S.screen === "fluss") { if (!flussCtl) flussStarten(); return; }'));
    expect(r.indexOf("if (!mitLeiste) leisteMessen(null);")).toBeLessThan(r.indexOf('if (S.screen === "fluss")'));
    const m = fn("  function leisteMessen(el) {", "  // ---------- Aktionen");
    expect(m).toContain("if (leisteBeob) leisteBeob.disconnect();");
    expect(m).toContain("if (!el) { leisteHoehe(0); return; }");
    expect(ui).toContain('document.documentElement.style.setProperty("--leiste-h", px + "px")');
  });
  it("AK-33.7: T-33.7.3 gemessen nach innerHTML und vor scrollTo; ein ResizeObserver, je Zeichnen neu beobachtet, abgesichert", () => {
    const r = fn("  function render() {", "  // Ticket 33: was nach dem Zeichnen");
    const a = r.indexOf("$app.innerHTML = "), b = r.indexOf("leisteMessen($app.querySelector(\".leiste\"))"), c = r.indexOf("window.scrollTo(0, y);");
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(ui.split("new ResizeObserver").length - 1).toBe(1);
    expect(ui).toContain("Math.ceil(el.getBoundingClientRect().height)");
    expect(ui).toContain('if (typeof ResizeObserver === "undefined") return;');
    expect(ui).toContain("leisteBeob.observe(el);");
  });
  it("AK-33.7: T-33.7.4 keine Regel der Leiste selbst benutzt --leiste-h (keine Rückkopplung)", () => {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\.leiste|\.taste|\.knoepfe/.test(m[1]) && !/html\.mit-leiste/.test(m[1])) expect(m[2], m[1]).not.toContain("--leiste-h");
    }
  });
});

describe("AK-33.8 Rollen: bereichFuer und rollWeg", () => {
  const L: Rechteck = { top: 600, bottom: 800, left: 0, right: 1000 };
  const S: Rechteck = { top: 400, bottom: 800, left: 560, right: 1000 };
  const B = { oben: 0, unten: 600 };
  const k = (top: number, bottom: number) => ({ top, bottom });
  it("AK-33.8: T-33.8.1 Leiste über die ganze Breite ergibt Fenster minus Leiste minus Abstand", () => {
    expect(bereichFuer({ top: 100, bottom: 160, left: 50, right: 150 }, L, 800, 16)).toEqual({ oben: 0, unten: 584 });
  });
  it("AK-33.8: T-33.8.2 bis T-33.8.4 links neben der seitlichen Leiste, rechts darüber, ohne Leiste", () => {
    expect(bereichFuer({ top: 700, bottom: 760, left: 50, right: 150 }, S, 800, 16)).toEqual({ oben: 0, unten: 784 });
    expect(bereichFuer({ top: 300, bottom: 360, left: 600, right: 700 }, S, 800, 16)).toEqual({ oben: 0, unten: 384 });
    expect(bereichFuer({ top: 300, bottom: 360, left: 600, right: 700 }, null, 800, 16)).toEqual({ oben: 0, unten: 784 });
  });
  it("AK-33.8: T-33.8.5 nichts zu tun ergibt 0", () => {
    expect(rollWeg(null, null)).toBe(0);
    expect(rollWeg({ kante: k(100, 160), bereich: B }, null)).toBe(0);
  });
  it("AK-33.8: T-33.8.6 Feld unten verdeckt bzw. oben ausserhalb", () => {
    expect(rollWeg({ kante: k(580, 640), bereich: B }, null)).toBe(40);
    expect(rollWeg({ kante: k(-30, 30), bereich: B }, null)).toBe(-30);
  });
  it("AK-33.8: T-33.8.7 Plitsch dazu nur ganz und nur, wenn das Feld drin bleibt", () => {
    expect(rollWeg({ kante: k(300, 360), bereich: B }, { kante: k(500, 650), bereich: B })).toBe(50);
    expect(rollWeg({ kante: k(100, 160), bereich: B }, { kante: k(500, 800), bereich: B })).toBe(0);
    expect(rollWeg({ kante: k(580, 640), bereich: B }, { kante: k(650, 700), bereich: B })).toBe(100);
  });
  it("AK-33.8: T-33.8.8 nur Zusatz: höher als der Bereich zählt die Oberkante; oberhalb nach oben", () => {
    expect(rollWeg(null, { kante: k(700, 1500), bereich: B })).toBe(700);
    expect(rollWeg(null, { kante: k(-200, -50), bereich: B })).toBe(-200);
  });
  it("AK-33.8: T-33.8.9 und T-33.8.10 verschiedene Bereiche je Element", () => {
    expect(rollWeg({ kante: k(700, 760), bereich: { oben: 0, unten: 784 } }, { kante: k(350, 450), bereich: { oben: 0, unten: 384 } })).toBe(66);
    expect(rollWeg({ kante: k(400, 460), bereich: { oben: 0, unten: 384 } }, null)).toBe(76);
  });
  it("AK-33.8: T-33.8.11 Bereich der Höhe 0 bricht nicht ab", () => {
    const d = rollWeg({ kante: k(10, 20), bereich: { oben: 0, unten: 0 } }, { kante: k(30, 40), bereich: { oben: 0, unten: 0 } });
    expect(Number.isFinite(d)).toBe(true);
  });
  it("AK-33.8: T-33.8.12 wann gerollt wird (Quelltext), immer sofort, ohne Zweig nach Lage", () => {
    expect(ui).toContain('case "check": doCheck(); if (!geloest()) zeigenNach = "feld+plitsch"; break;');
    expect(ui).toContain('case "hint": doHint(); if (!geloest()) zeigenNach = "feld+plitsch"; break;');
    expect(ui).toContain('case "eq": doEq(); zeigenNach = "feld+plitsch"; break;');
    expect(ui).toContain('case "checkAll": checkAll(); zeigenNach = "ergebnis"; break;');
    expect(ui).toContain('if (a === "next" || a === "prev") zeigenNach = "feld";');
    expect(ui).toContain('zeigenNach = j >= 0 ? "feld" : null;');
    expect(fn("function pfeilSenkrecht(richtung)", "function feldZeigen()")).toContain('zeigenNach = "feld";');
    expect(ui).toContain('case "cell": S.active = { t: +d.t, i: +d.i }; wechsel(); break;');
    expect(ui).toContain("const geloest = () => !!(S.overlay || S.leuchten);");
    // neue Aufgabe und Blatt prüfen: das Startfeld wird über die Leiste geholt
    expect(fn("  function newTask() {", "  function startSession(")).toContain('zeigenNach = "feld";');
    expect(fn("  function openCheck(code) {", "  // Satz beim Wechsel")).toContain('zeigenNach = "feld";');
    const r = fn("  function rollen(art) {", "  // Gibt true zurück");
    expect(r.indexOf("feldZeigen();")).toBeLessThan(r.indexOf('rechteck(".cell.active")'));
    expect(r).toContain("bereichFuer(r, lr, window.innerHeight, abstand)");
    expect(r).toContain('leiste.getBoundingClientRect()');
    expect(r).not.toMatch(/spiel-|S\.screen|innerHeight -/);
    expect(ui + leisteSrc).not.toContain("smooth");
  });
  it("AK-33.8: T-33.8.13 feldZeigen() bleibt wörtlich", () => {
    expect(ui).toContain('if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });');
  });
});

describe("AK-33.9 Sicherheitsrand", () => {
  it("AK-33.9: T-33.9.1 viewport-fit=cover, Zoomen bleibt erlaubt", () => {
    expect(indexHtml).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
    expect(indexHtml).not.toContain("maximum-scale");
    expect(indexHtml).not.toContain("user-scalable");
  });
  it("AK-33.9: T-33.9.2 Leiste unten, links, rechts mit env(); Flussfahrt mit max(…, env(…))", () => {
    const l = css.slice(css.indexOf(".leiste{position:fixed"), css.indexOf("}", css.indexOf(".leiste{position:fixed")));
    for (const s of ["bottom", "left", "right"]) expect(l).toContain(`env(safe-area-inset-${s})`);
    expect(css).toContain(".fluss{padding-left:max(var(--abstand-l),env(safe-area-inset-left));padding-right:max(var(--abstand-l),env(safe-area-inset-right));");
    expect(css).toContain("padding-bottom:max(14px,env(safe-area-inset-bottom))}"); // wie bisher 14 px, solange env() 0 ist
  });
  it("AK-33.9: T-33.9.3 #app behält max-width 980 px; seitlicher Schutz als eigene, spätere Regel", () => {
    const erst = css.indexOf("#app{");
    expect(css.slice(erst, css.indexOf("}", erst))).toContain("max-width:980px");
    const schutz = css.indexOf("#app{padding-left:max(var(--app-rand-x),env(safe-area-inset-left));padding-right:max(var(--app-rand-x),env(safe-area-inset-right))}");
    expect(schutz).toBeGreaterThan(erst);
    expect(root).toContain("--app-rand-x:16px;");
    expect(block(NATEL)).toContain("--app-rand-x:12px");
  });
});

describe("AK-33.10 Tastenbild und Tokens", () => {
  it("AK-33.10: T-33.10.1 alle Tokens in :root, keine --fokus-*, kein --tools-quer-zeile", () => {
    for (const n of ["taste-h", "taste-schrift", "taste-symbol", "taste-rund", "taste-luecke", "taste-flaeche", "taste-ink", "taste-rand", "taste-rand-breite", "taste-tiefe", "taste-schatten", "taste-aktion", "taste-aktion-ink", "taste-aktion-rand", "taste-druck", "taste-aktion-druck", "taste-hover-rand", "leiste-flaeche", "leiste-rand", "leiste-schatten", "leiste-max", "leiste-polster-y", "leiste-polster-x", "leiste-knopf-h", "leiste-knopf-schrift", "leiste-pruefen-min", "leiste-ruhig", "leiste-h", "leiste-dauer", "sicht-h", "app-rand-x"]) expect(root, n).toContain(`--${n}:`);
    for (const t of ["--spalten-quer:1.1;", "--spalten-paar:1.25;", "--zq-reserve-quer:400px;", "--uhr-reserve-quer:240px;"]) expect(root).toContain(t);
    expect(css).not.toContain("--fokus-");
    expect(css).not.toContain("--tools-quer-zeile");
  });
  it("AK-33.10: T-33.10.2 der Abschnitt Ziffernleiste hat keine festen Werte; feste Farben nur in :root", () => {
    expect(abschnitt.length).toBeGreaterThan(500);
    expect(abschnitt).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(abschnitt).not.toMatch(/font-size:[1-9]|(?:gap|padding|border-radius|margin):[1-9]/);
    expect(abschnitt).not.toMatch(/--orange|--hilfe|\bred\b/);
    for (const f of ["#AEBBD0", "#8CC7C3", "#EEF2F8", "rgba(35,53,91,.12)"]) { expect(css.split(f).length - 1, f).toBe(1); expect(root).toContain(f); }
  });
  it("AK-33.10: T-33.10.3 Maus darüber nur im ersten @media (hover:hover), nur der Rand", () => {
    const h = block("@media (hover:hover){");
    expect(h).toContain(".taste:hover{border-color:var(--taste-hover-rand)}");
    expect(css.split(".taste:hover").length - 1).toBe(1);
    expect(css).not.toContain(".pad button:hover");
  });
  it("AK-33.10: T-33.10.4 gedrückt sinkt die Taste ein; Fokus über den globalen Ring", () => {
    expect(css).toContain(".taste:active{background:var(--taste-druck);transform:translateY(var(--taste-tiefe));box-shadow:none}");
    expect(css).toContain(".taste.aktion:active{background:var(--taste-aktion-druck)}");
    expect(css).toContain(":focus-visible{outline:4px solid var(--teal);outline-offset:3px}");
    expect(css).not.toMatch(/\.leiste :focus-visible|\.taste:focus-visible|\.taste:focus\{/);
  });
  it("AK-33.10: T-33.10.5 kein Markieren, kein Zoomen beim Doppeltipp", () => {
    const l = css.slice(css.indexOf(".leiste{position:fixed"), css.indexOf("}", css.indexOf(".leiste{position:fixed")));
    for (const t of ["-webkit-user-select:none", "user-select:none", "-webkit-touch-callout:none", "touch-action:manipulation"]) expect(l).toContain(t);
  });
  it("AK-33.10: T-33.10.6 Übergang über --leiste-dauer, aus bei weniger Bewegung", () => {
    expect(css).toContain("transition:opacity var(--leiste-dauer)");
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.leiste{transition:none}}");
  });
  it("AK-33.10: T-33.10.7 Tastenhöhen: Breit 64, mittel 72, Querformat 56, flach 48, Natel 56", () => {
    expect(root).toContain("--taste-h:64px;");
    expect(block(MITTEL)).toContain("--taste-h:72px");
    expect(block(QUER)).toContain(":root{--taste-h:56px;--taste-schrift:28px;--taste-symbol:28px;--leiste-polster-y:var(--abstand-s);--leiste-knopf-h:56px}");
    expect(block(FLACH)).toContain("--taste-h:48px");
    expect(block(NATEL)).toContain("--taste-h:56px");
  });
  it("AK-33.10: T-33.10.9 kein !important im Abschnitt und im Block «Leiste seitlich»", () => {
    expect(abschnitt).not.toContain("!important");
    expect(block(SEITLICH)).not.toContain("!important");
    expect(block(SEITLICH_UHR)).not.toContain("!important"); // Ticket 33: Befund B1
  });
});

describe("AK-33.11 Querraster und Leiste im Querformat", () => {
  // Ticket 33, Befund B1: s umfasst beide Blöcke «Leiste seitlich» (allgemein ab 501 px, Otter-Uhr ab 620 px)
  const q = block(QUER), s = block(SEITLICH) + block(SEITLICH_UHR);
  it("AK-33.11: T-33.11.1 Formeln ohne --leiste-h, Untergrenze 72 px", () => {
    expect(q).toContain(":root{--zq-feld:clamp(72px,calc((var(--sicht-h) - env(safe-area-inset-bottom) - var(--zq-reserve-quer)) / 3),104px)}");
    expect(q).toContain(":root{--uhr:clamp(260px,calc(var(--sicht-h) - env(safe-area-inset-bottom) - var(--uhr-reserve-quer)),440px);");
    expect(q).not.toContain("--leiste-h");
    expect(q).not.toContain("--touch),calc");
  });
  it("AK-33.11: T-33.11.2 Fensterhöhe --sicht-h: 100vh, mit @supports 100svh", () => {
    expect(root).toContain("--sicht-h:100vh;");
    expect(css).toContain("@supports (height:100svh){:root{--sicht-h:100svh}}");
  });
  it("AK-33.11: T-33.11.3 und T-33.11.4 Raster: Bühne links über die volle Höhe, Plitsch rechts oben, keine .tools und .pad", () => {
    expect(q).toContain(".spiel-k,.spiel-s{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:auto auto auto 1fr auto;"); // Ticket 36: .spiel-s am Ende der Liste
    // Ticket 36: Otter-Sudoku (.spiel-s) am Ende der Liste angehängt (Vorgabe Architekt, T-36.29.1)
    expect(q).toContain(".spiel-z,.spiel-m,.spiel-h,.spiel-k,.spiel-s{");
    expect(q).toContain(".spiel-z>.stage,.spiel-m>.stage,.spiel-h>.stage,.spiel-k>.stage,.spiel-s>.stage{grid-column:1;grid-row:3 / span 2}");
    expect(q).toContain(".spiel-z>.coach,.spiel-m>.coach,.spiel-h>.coach,.spiel-k>.coach,.spiel-s>.coach{grid-column:2;grid-row:3}");
    expect(q).toContain(".spiel-u .uhr-buehne{grid-column:1;grid-row:3 / span 3;");
    expect(q).toContain("grid-template-rows:auto auto auto auto 1fr auto;");
    expect(q).toContain(".spiel-u:has(.uhr-paar){grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);");
    expect(q + s).not.toMatch(/>\.tools|>\.pad/);
  });
  it("AK-33.11: T-33.11.5 Code-Zeile: links bei der Leiste über die ganze Breite, rechts unter Plitsch bei «Leiste seitlich» (Uhr: links unter der Uhr)", () => {
    // Ticket 36: Otter-Sudoku (.spiel-s) am Ende der Liste angehängt (Vorgabe Architekt, T-36.29.1)
    expect(q).toContain(".spiel-z>.code-tag,.spiel-m>.code-tag,.spiel-h>.code-tag,.spiel-k>.code-tag,.spiel-u>.code-tag,.spiel-s>.code-tag{grid-column:1}");
    expect(s).toContain(".spiel-k>.code-tag,.spiel-z>.code-tag,.spiel-m>.code-tag,.spiel-h>.code-tag,.spiel-s>.code-tag{grid-column:2;grid-row:4;align-self:start}");
    expect(s).toContain(".spiel-u>.code-tag{grid-column:1;grid-row:6;align-self:start}");
  });
  it("AK-33.11: T-33.11.6 Lage der Leiste über der rechten Spalte, aus denselben Tokens wie das Raster", () => {
    // Ticket 33, Befund B1: Uhr im eigenen Block, gleiche Regel
    // Ticket 36: Otter-Sudoku (.spiel-s) am Ende der Liste angehängt (Vorgabe Architekt, T-36.29.1)
    for (const sel of [".spiel-k>.leiste,.spiel-z>.leiste,.spiel-m>.leiste,.spiel-h>.leiste,.spiel-s>.leiste{", ".spiel-u>.leiste{"]) expect(s).toContain(sel + "--app-innen:calc(min(100%,var(--leiste-max)) - 2 * var(--app-rand-x));left:calc(50% + var(--app-innen) / 2 - var(--leiste-rechts) - var(--leiste-polster-x));right:calc(50% - var(--app-innen) / 2 - var(--leiste-polster-x))}");
    expect(s).toContain("--leiste-rechts:calc((var(--app-innen) - var(--abstand-l)) / (1 + var(--spalten-quer)))");
    expect(s).toContain(".spiel-u>.leiste{--leiste-rechts:calc(var(--app-innen) - var(--abstand-l) - var(--uhr) - 2 * var(--uhr-polster))}");
    expect(s).toContain(".spiel-u:has(.uhr-paar)>.leiste{--leiste-rechts:calc((var(--app-innen) - var(--abstand-l)) / (1 + var(--spalten-paar)))}");
    expect(s).toContain('grid-template-columns:repeat(7,minmax(0,1fr));grid-template-areas:"z1 z2 z3 z4 z5 lo lo" "z6 z7 z8 z9 z0 zu vo" "kn kn kn kn kn kn kn"');
    expect(css).not.toMatch(/html:has\([^{]*\.leiste/);
    // je zwei Regeln in den beiden Blöcken «Leiste seitlich» (Ticket 33, Befund B1) und eine im Druckblock (Polster 0 auch dort)
    expect(css.split(":has(#app>").length - 1).toBe(5);
  });
  it("AK-33.11: T-33.11.7 gleiche Zahlen in Token und Raster", () => {
    const zahl = (n: string) => new RegExp(`--${n}:([0-9.]+)`).exec(root)![1];
    expect(q).toContain(`.spiel-k,.spiel-s{display:grid;grid-template-columns:minmax(0,${zahl("spalten-quer")}fr) minmax(0,1fr)`); // Ticket 36: .spiel-s am Ende der Liste
    expect(q).toContain(`.spiel-u:has(.uhr-paar){grid-template-columns:minmax(0,${zahl("spalten-paar")}fr) minmax(0,1fr)`);
    const app = css.slice(css.indexOf("#app{"), css.indexOf("}", css.indexOf("#app{")));
    expect(app).toContain(`max-width:${/--leiste-max:(\d+px)/.exec(root)![1]}`);
    expect(app).toContain(`padding:14px ${/--app-rand-x:(\d+px)/.exec(root)![1]} 40px`);
  });
  it("AK-33.11: T-33.11.8 keine Klasse leiste-seite; die Hüllklasse aus ansicht(t.type) bleibt; Mauer und Puzzle quer zweispaltig", () => {
    expect(ui).not.toContain("leiste-seite");
    expect(ui).toContain('${ansicht(t.type) ? " spiel-" + t.type.toLowerCase() : ""}');
    expect(ui).toContain('const QUER_ZWEISPALTIG = ["M", "H"];');
    expect(ui).toContain('${QUER_ZWEISPALTIG.includes(t.type) ? " spiel-" + t.type.toLowerCase() : ""}');
  });
  it("AK-33.11: iPad hoch mit Safari-Leisten: Uhr und Zauberquadrat mit der Fensterhöhe kleiner, nie unter 72 px bzw. 240 px", () => {
    const m = block("@media (orientation:portrait) and (min-width:601px) and (max-width:899px){");
    expect(css.indexOf("@media (orientation:portrait) and (min-width:601px)")).toBeGreaterThan(css.indexOf(MITTEL));
    expect(m).toContain("--uhr:clamp(240px,min(88vw,44vh,calc(var(--sicht-h) - var(--uhr-reserve-hoch))),400px)");
    expect(m).toContain("--zq-feld:clamp(72px,min(12.5vw,calc((var(--sicht-h) - var(--zq-reserve-hoch)) / 3)),104px)");
    expect(root).toContain("--zq-reserve-hoch:790px; --uhr-reserve-hoch:720px;");
  });
});

describe("AK-33.12 Tastatur unverändert", () => {
  it("AK-33.12: T-33.12.1 der keydown-Zuhörer ist wörtlich wie vorher", () => {
    for (const z of [
      'if (S.copyFail) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); act("copyClose", {}); } return; }',
      'if (/^[0-9]$/.test(e.key)) act("key", { d: e.key });',
      'else if (trennTaste(e.key)) { e.preventDefault(); trennen(); }',
      'else if (e.key === "Backspace" || e.key === "Delete") act("back", {});', // Ticket 36: Entf wie die Rücktaste (AK-36.10)
      'else if (e.key === "ArrowRight" || e.key === "Tab") { e.preventDefault(); act("next", {}); }',
      'else if (e.key === "ArrowLeft") act("prev", {});',
      'if (!S.angebot) pfeilSenkrecht(e.key === "ArrowUp" ? "auf" : "ab");',
      'else if (e.key === "Enter") act(S.screen === "play" ? "check" : "checkAll", {});',
    ]) expect(ui).toContain(z);
  });
  it("AK-33.12: T-33.12.2 kein Eingabefeld und kein positiver tabindex in der Leiste", () => {
    const h = leisteHtml("", AUS);
    expect(h).not.toMatch(/<input|<textarea|contenteditable|tabindex="[1-9]/);
  });
});

describe("AK-33.13 Ohne Leiste und Druck", () => {
  it("AK-33.13: T-33.13.1 leisteHtml nur in Spiel und Prüfmodus", () => {
    const stellen = [...ui.matchAll(/leisteHtml\(/g)].map((m) => m.index!);
    expect(stellen.length).toBe(2);
    const play = ui.indexOf("  function playHtml() {"), flag = ui.indexOf("  function flagIcon()");
    const chk = ui.indexOf("  function checkHtml() {"), pfad = ui.indexOf("  function pfadZeile(");
    expect(stellen[0] > play && stellen[0] < flag).toBe(true);
    expect(stellen[1] > chk && stellen[1] < pfad).toBe(true);
  });
  it("AK-33.13: T-33.13.2 Druck: keine Leiste, kein Polster unten", () => {
    const p = block("@media print{");
    expect(p).toContain(".leiste{display:none}");
    expect(p).toContain("html.mit-leiste #app,html.mit-leiste:has(#app>.noprint) #app{padding-bottom:0}");
    expect(p).toContain(".noprint{display:none!important}");
  });
});

describe("AK-33.14 Logik, Codes, Speicher unverändert", () => {
  it("AK-33.14: T-33.14.2 die Oberfläche schreibt Leiste und Klasse nicht in den Speicher", () => {
    expect(ui).toContain("Store.save(Store.zustandAus(S));");
    const speicher = readFileSync(new URL("../src/storage.ts", import.meta.url), "utf8");
    expect(speicher).not.toMatch(/leiste/i);
  });
});

describe("AK-33.6 Nichts verdeckt: Otter-Uhr in niedrigen Querfenstern (Befund B1)", () => {
  it("AK-33.6: Uhr erst ab 620 px Höhe mit der Leiste rechts, darunter Leiste über die ganze Breite (Seite rollt)", () => {
    const s = block(SEITLICH), u = block(SEITLICH_UHR);
    // im Block ab 501 px steht keine Regel der Uhr, sonst läge die Zeitspanne unter 620 px unter der Leiste
    expect(s).not.toContain("spiel-u");
    // der Uhr-Block hat dieselben Teile wie der allgemeine: Lage, Raster der Tasten, Knöpfe, Prüfen, Code-Zeile, Polster, Rollrand
    for (const teil of [".spiel-u>.leiste{--app-innen:", ".spiel-u>.leiste .leiste-in{grid-template-columns:repeat(7,", ".spiel-u>.leiste .knoepfe>.btn{flex:1 1 0;",
      '.spiel-u>.leiste .knoepfe>[data-act="check"]{min-width:0;', ".spiel-u>.code-tag{", "html.mit-leiste:has(#app>.spiel-u) #app{", "html.mit-leiste:has(#app>.spiel-u){"]) expect(u).toContain(teil);
    // gleiche Regeln wie im allgemeinen Block (kopiert, weil die Grenze der Höhe anders ist): Rumpf jeder geteilten Regel identisch
    const rumpf = (text: string, sel: string) => { const i = text.indexOf(sel); expect(i).toBeGreaterThan(-1); const a = text.indexOf("{", i); return text.slice(a, text.indexOf("}", a) + 1); };
    for (const [sel, allg] of [[".spiel-u>.leiste{--app-innen", ".spiel-s>.leiste{--app-innen"], [".spiel-u>.leiste .leiste-in{", ".spiel-h>.leiste .leiste-in{"],
      [".spiel-u>.leiste .knoepfe>.btn{", ".spiel-s>.leiste .knoepfe>.btn{"], ['.spiel-u>.leiste .knoepfe>[data-act="check"]{', '.spiel-s>.leiste .knoepfe>[data-act="check"]{'],
      ["html.mit-leiste:has(#app>.spiel-u) #app{", "#app>.spiel-s) #app{"], ["html.mit-leiste:has(#app>.spiel-u){", "#app>.spiel-s){"]] /* Ticket 36: .spiel-s am Ende der Liste */) expect(rumpf(u, sel)).toBe(rumpf(s, allg));
    // nur die Uhr im Uhr-Block
    expect(u.replace(/spiel-u/g, "")).not.toMatch(/spiel-[kzmh]/);
    // die Grenze bleibt unter dem kleinsten iPad quer (1180 × 680), damit dort die Leiste rechts bleibt
    expect(Number(/min-height:(\d+)px/.exec(SEITLICH_UHR)![1])).toBeLessThan(680);
    expect(Number(/min-height:(\d+)px/.exec(SEITLICH_UHR)![1])).toBeGreaterThanOrEqual(620);
  });
});
