// Wächter über die Stilregeln der Bedienung (Ticket 8): Markieren, Touchziele, Hover, Fokus, Kontrast.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");
const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");

const token = (name: string): string => {
  const m = new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{6})").exec(css);
  if (!m) throw new Error("Farbe fehlt: --" + name);
  return m[1];
};
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rule = (selector: string): string => {
  const i = css.indexOf(selector + "{");
  if (i < 0) throw new Error("Regel fehlt: " + selector);
  return css.slice(i, css.indexOf("}", i));
};

describe("AK-2.1 Text ist nicht markierbar", () => {
  it("die ganze App: user-select none und kein Markierungsmenü auf dem iPad", () => {
    const r = rule("html,body,#app,#app *");
    expect(r).toContain("user-select:none");
    expect(r).toContain("-webkit-user-select:none");
    expect(r).toContain("-webkit-touch-callout:none");
  });
  it("kein Zoomen durch Doppeltippen", () => {
    expect(rule("html")).toContain("touch-action:manipulation");
  });
});

describe("AK-2.2 Eingabefelder bleiben markierbar", () => {
  it("die Ausnahme ist spezifischer als die allgemeine Regel (sonst würde sie überstimmt)", () => {
    const sel = "input,textarea,select,#app input,#app textarea,#app select";
    const r = rule(sel);
    expect(r).toContain("user-select:text");
    expect(r).toContain("-webkit-user-select:text");
    expect(css.indexOf(sel)).toBeGreaterThan(css.indexOf("html,body,#app,#app *"));
  });
});

describe("AK-1.1 Touchziele mindestens 48 px", () => {
  it("Stufen-Schalter, kleine Knöpfe, Felder, Halten-Knopf", () => {
    expect(rule(".pill")).toContain("min-height:48px");
    expect(rule(".btn.small")).toContain("min-height:48px");
    expect(rule("button.cell")).toContain("min-height:48px");
    expect(rule(".btn.holdbtn")).toContain("min-height:48px");
    expect(rule(".copybtn")).toContain("min-height:48px");
    expect(rule(".btn")).toContain("min-height:48px");
  });
  // Ticket 20 ersetzt die alte Tippfläche über ::before: der Schalter ist jetzt ein ganzer Knopf mit 48 px (T-20.8e)
  it("AK-20.8: der Schalter «Automatisch weiterkommen» ist mindestens 48 px hoch (ganzer Knopf, Spur über Variablen)", () => {
    expect(css).toMatch(/--touch:48px/);
    expect(rule(".schalter")).toContain("min-height:var(--touch)");
    expect(rule(".schalter .spur")).toContain("width:var(--spur-b);height:var(--spur-h)");
    expect(css).not.toContain(".switch button");
  });
});

describe("AK-1.2 Maus und Tastatur", () => {
  it("jede Hover-Regel steht im Block @media (hover:hover), damit auf dem Tablet nichts «klebt»", () => {
    const start = css.indexOf("@media (hover:hover){");
    expect(start).toBeGreaterThan(-1);
    let depth = 0, end = start;
    for (let i = css.indexOf("{", start); i < css.length; i++) { if (css[i] === "{") depth++; if (css[i] === "}") { depth--; if (depth === 0) { end = i; break; } } }
    const block = css.slice(start, end);
    expect((block.match(/:hover/g) || []).length).toBe((css.match(/:hover/g) || []).length);
    expect(block).toContain(".btn:hover");
    expect(block).toContain(".btn:hover:active"); // Gedrückt gewinnt über Darüber
  });
  it("Tastatur-Fokus: dicker Ring nur bei :focus-visible", () => {
    expect(rule(":focus-visible")).toContain("outline:4px solid var(--teal)");
  });
  it("Gedrückt: Knöpfe und Stufen senken sich", () => {
    expect(css).toContain(".btn:active{transform:translateY(2px)");
    expect(css).toContain(".pill:active{transform:translateY(2px)}");
  });
});

describe("Kontrast mindestens 4,5 zu 1", () => {
  it("weisse Schrift auf Petrol", () => expect(contrast("#FFFFFF", token("teal"))).toBeGreaterThanOrEqual(4.5));
  it("graue Zusatzschrift auf Creme und auf Weiss", () => {
    expect(contrast(token("muted"), token("bg"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("muted"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
  it("dunkle Schrift auf Orange (Knopf und aktive Stufe)", () => {
    expect(contrast(token("ink"), token("orange"))).toBeGreaterThanOrEqual(4.5);
    expect(rule(".btn.orange")).toContain("color:var(--ink)");
    expect(rule(".pill.on")).toContain("color:var(--ink)");
  });
  it("«Kopiert!»: dunkelgrüne Schrift auf hellgrün", () => expect(contrast("#1d6b43", token("green-l"))).toBeGreaterThanOrEqual(4.5));
});

describe("AK-5.1 Das Druckblatt bleibt unverändert", () => {
  it("Code-Karte und Hinweis sind «nicht drucken»", () => {
    expect(ui).toContain('class="codecard noprint"');
    expect(ui).toContain('class="toast noprint"');
    expect(css).toContain(".noprint{display:none!important}");
  });
  it("die Tippfläche 48 px gilt nur für Knöpfe, nicht für die gedruckten Felder", () => {
    expect(css).toContain("button.cell{min-height:48px}");
    expect(css).not.toContain(".sheet .cell{min-height");
  });
});

describe("Natel: eigene Regeln nur unterhalb von 600 px (Prioritäten Tablet, Desktop, Natel)", () => {
  const start = css.indexOf("@media (max-width:600px){");
  let end = start;
  if (start >= 0) { let depth = 0; for (let i = css.indexOf("{", start); i < css.length; i++) { if (css[i] === "{") depth++; if (css[i] === "}") { depth--; if (depth === 0) { end = i; break; } } } }
  const block = css.slice(start, end);
  it("es gibt genau einen Block für das Natel", () => {
    expect(start).toBeGreaterThan(-1);
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
  });
  it("der Titel schiebt den Fisch-Chip nicht mehr über den Rand", () => {
    expect(block).toContain(".topbar h2{flex:1;min-width:0;");
  });
  it("die Zahlenreihe rückt zusammen, die Pfad-Stationen bleiben mindestens 48 px", () => {
    expect(block).toContain(".rrow{--g:3px;");
    expect(block).toMatch(/\.tdot\{width:(4[89]|[5-9]\d)px;height:(4[89]|[5-9]\d)px/);
    // Ticket 33: statt .pad button die Ziffernleiste, Tasten über das Token --taste-h (mindestens 48 px)
    expect(block).toMatch(/--taste-h:(4[89]|[5-9]\d)px/);
  });
  it("die Natel-Regeln stehen nach den allgemeinen Regeln (sonst würden sie überstimmt)", () => {
    expect(start).toBeGreaterThan(css.indexOf(".tdot{position:absolute"));
    expect(start).toBeGreaterThan(css.indexOf(".topbar{"));
  });
});

describe("AK-13.15 Flussfahrt: Farben als Variablen, Tippziele, Natel nur im Natel-Block", () => {
  const fui = readFileSync(new URL("../src/fluss-ui.ts", import.meta.url), "utf8");
  const start = css.indexOf("/* Flussfahrt (Ticket 13): Futterkorb, Kasten im Abschluss");
  const ende = css.indexOf("/* Natel (schmaler als 600 px)");
  const block = css.slice(start, ende);
  it("die neuen Farben stehen als Variablen in :root (Korb, Wasser, Ufer und die Formen im Fluss)", () => {
    for (const n of ["korb", "korb-ink", "korb-line", "water", "water-d", "bank", "bank-d", "stone", "stone-l", "log", "log-l", "leaf", "leaf-l", "fisch-rand", "otter", "otter-d", "otter-belly"]) token(n);
  });
  it("der Stilblock der Flussfahrt und die Zeichenfläche benutzen keine festen Farbwerte", () => {
    expect(start).toBeGreaterThan(-1);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(fui).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
  it("keine neue Farbe aus der Rot-Familie (falsch ist orange, nie rot)", () => {
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (!d) return { h: 0, s: 0 };
      const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(mx + mn - 1)) };
    };
    for (const n of ["korb", "korb-ink", "korb-line", "water", "water-d", "bank", "bank-d", "stone", "stone-l", "log", "log-l", "leaf", "leaf-l", "fisch-rand", "otter", "otter-d", "otter-belly", "hindernis-rand", "maul", "glitzer", "blase", "spritzer"]) {
      const { h, s } = hue(token(n));
      expect(s < 0.25 || (h > 20 && h < 340), "--" + n + " wirkt rot").toBe(true);
    }
  });
  it("Kontrast: Korb-Schrift auf dem Korb-Chip mindestens 4,5 zu 1", () => {
    expect(contrast(token("korb-ink"), token("korb"))).toBeGreaterThanOrEqual(4.5);
    expect(rule(".chip.korb")).toContain("color:var(--korb-ink)");
  });
  it("Antwortknöpfe und Pfeile mindestens 64 px, Antworten mit Form (Haken, gestrichelter Rand), nicht nur Farbe", () => {
    expect(css).toMatch(/--pfeil:(6[4-9]|[7-9]\d)px/);
    expect(css).toMatch(/--zahl:(6[4-9]|[7-9]\d)px/);
    expect(block).toContain(".zahl{position:relative;min-width:var(--zahl);min-height:var(--zahl)");
    expect(block).toContain(".fluss-pfeil{position:absolute;width:var(--pfeil);height:var(--pfeil)");
    expect(block).toContain(".zahl.falsch{border:4px dashed var(--orange)");
  });
  it("im Spiel scrollt nichts: fester Bildschirm, Wasser hochkant 3:4, Tippfläche ohne Zoom und Scrollen", () => {
    expect(rule(".fluss")).toContain("position:fixed;inset:0");
    expect(rule(".fluss")).toContain("overflow:hidden");
    expect(rule(".fluss-feld")).toContain("touch-action:none");
    // Wasser hochkant 3:4: die Grösse rechnet masse() in px aus dem Feld (Safari löst height:100% im Flex-Kind nicht immer auf)
    const fui = readFileSync(new URL("../src/fluss-ui.ts", import.meta.url), "utf8");
    expect(fui).toContain("const nH = FH, nW = Math.min(FW, Math.floor((FH * 3) / 4));");
    expect(rule(".fluss-wasser")).not.toContain("height:100%");
    expect(rule(".fluss-wasser")).not.toContain("aspect-ratio");
    expect(fui).toContain('cv.style.width = W + "px"; cv.style.height = H + "px";');
  });
  it("weniger Bewegung: keine hüpfende Korbzahl, kein aufspringendes Fenster", () => {
    expect(block).toContain("@media (prefers-reduced-motion:reduce){.chip.hupf{animation:none}.fluss-modal{animation:none}}");
  });
  it("Natel-Regeln der Flussfahrt stehen nur im Natel-Block", () => {
    const natel = css.slice(ende);
    expect(natel).toContain(":root{--pfeil:64px;--zahl:68px;");
    expect(block).not.toContain("max-width:600px");
  });
  it("Kontrast: Hindernisse und Pfeile mindestens 3 zu 1 zum Wasser (UX H2, M2; Tester M2)", () => {
    expect(contrast(token("hindernis-rand"), token("water"))).toBeGreaterThanOrEqual(3);
    expect(fui).toContain('c.strokeStyle = farbe["hindernis-rand"]');
    // jeder Hindernis-Körper bekommt den Rand (Stein, Ast, Laub)
    const h = fui.slice(fui.indexOf("function hindernis("), fui.indexOf("function plitsch("));
    expect((h.match(/c\.fill\(\); c\.stroke\(\);/g) || []).length).toBe(3);
    // Pfeil: Rand und Zeichen voll deckend (dunkel), nur die helle Füllung halb durchsichtig
    expect(contrast(token("ink"), token("water"))).toBeGreaterThanOrEqual(3);
    const p = rule(".fluss-pfeil");
    expect(p).toContain("border:3px solid var(--ink)");
    expect(p).toContain("color:var(--ink)");
    expect(p).not.toContain("opacity");
    expect(rule(".fluss-pfeil:before")).toContain("opacity:.55");
  });
  it("AK-13.9: Spritzer beim Zusammenstoss als Variable; Streifen auf Plitschs Schal als Variable statt #fff", () => {
    token("spritzer");
    expect(fui).toContain('"blase", "spritzer"]');
    expect(token("schal-streifen")).toBe("#FFFFFF");
    expect(ui).toContain('stroke="var(--schal-streifen)"');
    expect(ui).not.toMatch(/M80 134[^>]*stroke="#fff"/);
  });
  it("AK-13.15: Maul, Glitzern und Blasen beim Zuschnappen als Variablen in :root", () => {
    for (const n of ["maul", "glitzer", "blase"]) token(n);
    expect(fui).toContain('"maul", "glitzer", "blase", "spritzer"]');
  });
  it("Pfeile sind ausgeblendet, solange ein Fenster offen ist (UX N4)", () => {
    expect(css).toContain('.fluss:not([data-zustand="faehrt"]) .fluss-pfeil{visibility:hidden}');
  });
  it("Fische beim Zählen etwa 36 × 24 px als Variable (UX M5, Pädagogin 5)", () => {
    expect(css).toContain("--zaehlfisch-b:36px; --zaehlfisch-h:24px;");
    expect(rule(".zfisch")).toContain("width:var(--zaehlfisch-b);height:var(--zaehlfisch-h)");
  });
  it("Schal im Spiel wie in der App: eine Variable --schal, im Bild von Plitsch und auf der Zeichenfläche (UX N1)", () => {
    expect(token("schal")).toBe("#E4572E");
    expect(ui).toContain('fill="var(--schal)"');
    expect(ui).not.toMatch(/M60 124[^>]*fill="#E4572E"/);
    expect(fui).toContain("c.strokeStyle = farbe.schal;");
  });
  it("Flussfahrt und Korb-Zeile werden nicht gedruckt", () => {
    // Ticket 20: Korb-Chip und Knopf «Flussfahrt» der Startseite tragen noprint selbst (start.ts)
    const start = readFileSync(new URL("../src/start.ts", import.meta.url), "utf8");
    expect(start).toContain('class="chip korb noprint"');
    expect(start).toContain('class="btn orange small fahrt noprint"');
    expect(ui).toContain('class="flusskasten noprint"');
    expect(fui).toContain('root.className = "fluss noprint"');
  });
});

// ---------- Ticket 39: Muschelsuche ----------
describe("AK-39.13 und AK-39.19 Muschelsuche: Raster, Grössen, Tokens", () => {
  const start = css.indexOf("/* Muschelsuche (Ticket 39): Wahl der Otter-Spiele");
  const ende = css.indexOf("/* Ziffernleiste mittel (Ticket 33)");
  const block = css.slice(start, ende);
  const natel = (() => { const s = css.indexOf("@media (max-width:600px){"); let d = 0; for (let i = css.indexOf("{", s); i < css.length; i++) { if (css[i] === "{") d++; if (css[i] === "}") { d--; if (d === 0) return css.slice(s, i + 1); } } return ""; })();
  const quer = css.slice(css.indexOf("/* Muschelsuche, Handy quer (Ticket 39)"), css.indexOf("/* Druckblatt */"));
  const root = rule(":root");
  it("AK-39.13: Spalten je Runde und Geräteklasse: R1 3, R2 4 ab 600 px, 3 darunter, 6 bei Handy quer (T-39.13.1)", () => {
    expect(block).toContain(".m-raster{--spalten:3;");
    expect(block).toContain("grid-template-columns:repeat(var(--spalten),var(--m-seite))");
    expect(block).toContain(".m-raster.r2{--spalten:4}");
    expect(natel).toContain(".m-raster.r2{--spalten:3}");
    expect(quer).toContain("@media (orientation:landscape) and (max-height:500px){ .m-raster.r2{--spalten:6}");
    // Handy quer steht nach dem Natel-Block, damit kleine Handys quer ebenfalls 6 × 2 bekommen
    expect(css.indexOf("/* Muschelsuche, Handy quer")).toBeGreaterThan(css.indexOf("@media (max-width:600px){"));
  });
  it("AK-39.13: Seitenlänge clamp(80 px, …, 200 px), Abstand 12 px, Ufer 64 px; Ufer fällt auf niedrigem Handy hoch und quer weg (T-39.13.2)", () => {
    expect(block).toContain("--m-seite:clamp(var(--muschel-min),var(--m),var(--muschel-max))");
    expect(block).toContain(".mkarte{position:relative;width:var(--m-seite);height:var(--m-seite);");
    for (const t of ["muschel-min:80px", "muschel-max:200px", "muschel-luecke:var(--abstand-m)", "ufer-h:64px"]) expect(root).toContain("--" + t);
    expect(root).toContain("--abstand-m:12px");
    expect(natel).toContain("@media (max-height:600px){.m-ufer{display:none}}");
    expect(quer).toContain(".m-ufer{display:none}");
    expect(quer).toContain("grid-template-columns:var(--coach-quer-b) minmax(0,1fr)");
  });
  it("AK-39.13: Knöpfe des Spiels mindestens 48 px (Bestand .btn), Wahlknöpfe 88 px, Muscheln nie unter 80 px (T-39.13.3)", () => {
    expect(rule(".btn")).toContain("min-height:48px");
    expect(root).toContain("--wahl-h:88px");
    expect(block).toContain("min-height:var(--wahl-h)");
    expect(block).not.toMatch(/min-height:\s*([0-3]?\d|4[0-7])px/);
  });
  it("AK-39.19: alle Tokens aus dem Detail-Design in :root; im Abschnitt keine Farbwerte und keine festen px-Werte (T-39.19.1)", () => {
    const tokens = ["sand", "sand-d", "muschel", "muschel-d", "muschel-rille", "muschel-min", "muschel-max", "muschel-luecke", "muschel-rand", "muschel-tiefe", "muschel-dreh",
      "muschel-name-min", "muschel-name-max", "karte-offen", "karte-gefunden", "karte-gefunden-rand", "haken-gr", "ufer-h", "ufer-tier", "ende-tier", "ende-tier-b", "ende-max",
      "wahl-bild", "coach-quer-b", "tier-umriss", "tier-ente", "tier-biber", "tier-libelle", "tier-schwan", "tier-schnecke", "tier-maus", "tier-kaefer", "tier-fledermaus", "tier-wurm"];
    for (const t of tokens) expect(root, t).toMatch(new RegExp("--" + t + ":"));
    expect(root).toContain("--karte-gefunden:var(--green-l)");
    expect(root).toContain("--karte-gefunden-rand:var(--green)");
    expect(start).toBeGreaterThan(-1);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(block.replace(/\.\d+s/g, "")).not.toMatch(/\d+px/);
    expect(quer.slice(quer.indexOf("{"))).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|\d+px/);
  });
  it("AK-39.19: weiterhin genau ein Natel-Block; Hover der Muschel im einen Hover-Block (T-39.19.2)", () => {
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
    expect(block).not.toContain(":hover");
    expect(css).toContain(".mkarte:not(.offen):not(.gefunden):hover .zu{border-color:var(--teal)}");
  });
  it("AK-39.15: Fokusring 4 px türkis (Bestand), die Muschel ist ein echter Knopf mit Rundung", () => {
    expect(rule(":focus-visible")).toContain("outline:4px solid var(--teal)");
    expect(block).toContain("border-radius:var(--rund-karte)}");
  });
});

// ---------- Ticket 39, Nachbesserung nach UX-Review und Prüfbericht ----------
describe("AK-39.13, AK-39.15 und AK-39.11 Muschelsuche: Endfenster, Korb, «Otter-Spiel»", () => {
  const root = rule(":root");
  const natel = (() => { const s = css.indexOf("@media (max-width:600px){"); let d = 0; for (let i = css.indexOf("{", s); i < css.length; i++) { if (css[i] === "{") d++; if (css[i] === "}") { d--; if (d === 0) return css.slice(s, i + 1); } } return ""; })();
  const flach = (() => { const k = css.indexOf("/* Muschelsuche, Endfenster auf niedrigen Fenstern"); const s = css.indexOf("@media", k); return css.slice(s, css.indexOf("} }", s) + 3); })();
  it("AK-39.13: Endfenster bis 600 px Höhe ohne Plitsch, Freunde 32 px über ein Token, ohne feste Werte (UX-Review K3)", () => {
    expect(root).toContain("--ende-tier-klein:32px");
    expect(root).toContain("--ende-tier:40px");
    expect(flach.startsWith("@media (max-height:600px){")).toBe(true);
    expect(flach).toContain(".modal.m-ende{--ende-tier:var(--ende-tier-klein);");
    expect(flach).toContain(".m-ende>.otter{display:none}");
    // nur Variablen, keine Einzelwerte; gilt nicht für das iPad (alle iPad-Fenster sind höher als 600 px)
    expect(flach.slice(flach.indexOf("{"))).not.toMatch(/\d+px|#[0-9a-fA-F]{3,8}\b/);
    expect(flach).not.toMatch(/min-width|max-width:\d/);
  });
  it("AK-39.13: Freunde im Endfenster 72 px breit, damit «Schwan» und «Schnecke» nicht zusammenstossen (UX-Review K4)", () => {
    expect(root).toContain("--ende-tier-b:72px");
    expect(css).toContain(".m-freunde figure{margin:0;display:flex;flex-direction:column;align-items:center;font-size:var(--schrift-klein);font-weight:700;width:var(--ende-tier-b)}");
  });
  it("AK-39.15: am iPhone bleibt «Im Futterkorb:» für Bildschirmleser stehen (wie .sr-only, nicht display:none; Prüfbericht B1)", () => {
    expect(natel).toContain(".m-titel,.m-ufer-lbl{display:none}");
    expect(natel).not.toMatch(/\.m-korb-lang[^{]*\{display:none\}|,\.m-korb-lang[,{]/);
    expect(natel).toContain(".m-korb-lang{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}");
    const mui = readFileSync(new URL("../src/muschel-ui.ts", import.meta.url), "utf8");
    expect(mui).toContain('<span class="m-korb-lang">Im Futterkorb: </span><span data-ms-korbzahl>');
  });
  it("AK-39.11: «Otter-Spiel» bricht nicht am Bindestrich um (white-space:nowrap, UX-Review K5)", () => {
    expect(rule(".ganz")).toContain("white-space:nowrap");
  });
});
