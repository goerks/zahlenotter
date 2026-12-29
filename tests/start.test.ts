// Startbildschirm für fünf Spiele (Ticket 20): Register, Spielkarten, Kopf, «Für Erwachsene», Schalter auf der
// Elternseite, Stilregeln. Die Darstellung im Browser ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as Pfad from "../src/pfad";
import * as P from "../src/progress";
import * as Store from "../src/storage";
import { SPIELE, spielName, type Spiel } from "../src/spiele";
import { startHtml, spielKarte, geschenkText, geschenkAnteil, stationsAnteil, esc, ganzeWoerter, GESCHENK_STUFEN, GESCHENKE, type StartDaten } from "../src/start";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const startSrc = readFileSync(new URL("../src/start.ts", import.meta.url), "utf8");
const spieleSrc = readFileSync(new URL("../src/spiele.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8").replace(/\s+/g, " ");

// Ticket 39: Wortlaut nach dem UX-Nachtrag 7820559661, Punkt 2 (der Korb gilt für alle Otter-Spiele)
const KORB_SATZ = "Neu: mein Futterkorb! Die Fische darin esse ich bei den Otter-Spielen. Deine gesammelten Fische bleiben immer.";
const GRUSS = "Hallo! Ich bin Plitsch. Was wollen wir heute knobeln?";

// Zustand wie in ui.ts: Station über Pfad.nummer, STATIONS und stationInfo
const daten = (o: Partial<StartDaten> & { stationen?: Record<string, string> } = {}): StartDaten => {
  const stationen: Record<string, string> = { M: ZO.STATIONS.M[2].id, R: ZO.STATIONS.R[0].id, H: ZO.STATIONS.H[0].id, K: ZO.STATIONS.K[0].id, U: ZO.STATIONS.U[0].id, Z: ZO.STATIONS.Z[0].id, S: ZO.STATIONS.S[0].id /* Ticket 36: Helfer kennt das neue Spiel */, ...(o.stationen || {}) };
  return {
    fish: 23, futter: 12, fahrtOffen: false, gruss: GRUSS, plitsch: '<svg class="otter"></svg>', fischBild: "<svg></svg>", korbBild: '<svg class="korb-ico"></svg>',
    station: (id) => {
      const t = id as ZO.TaskType;
      if (!ZO.STATIONS[t]) return null;
      return { nummer: Pfad.nummer(t, stationen[id]), von: ZO.STATIONS[t].length, name: ZO.stationInfo(t, stationen[id])!.name };
    },
    ...o,
  };
};
const karten = (html: string): string[] => html.split('<li class="spiel"').slice(1).map((k) => k.slice(0, k.indexOf("</li>")));

// Stilregeln lesen (wie tests/design.test.ts)
const rule = (selector: string, text = css): string => {
  const i = text.indexOf(selector + "{");
  if (i < 0) throw new Error("Regel fehlt: " + selector);
  return text.slice(i, text.indexOf("}", i));
};
const block = (kopf: string): string => {
  const start = css.indexOf(kopf);
  if (start < 0) throw new Error("Block fehlt: " + kopf);
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}") { depth--; if (depth === 0) return css.slice(start, i + 1); }
  }
  return css.slice(start);
};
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
// Abschnitt der Startseite in style.css (ohne Natel-Block)
const startCss = css.slice(css.indexOf("/* Startseite (Ticket 20): Kopf, Raster"), css.indexOf("/* Natel (schmaler als 600 px)"));
const natel = block("@media (max-width:600px){");

describe("AK-20.1 Register der Spiele", () => {
  it("AK-20.1: feste Reihenfolge Mustermauer, Reihenpfad, Hunderter-Puzzle; nur gebaute Spiele (T-20.1a, T-20.1b, AK-17.15)", () => {
    expect(SPIELE.map((s) => s.id)).toEqual(["M", "R", "H", "K", "U", "Z", "S"]); // Zauberquadrat ab Ticket 31, Otter-Sudoku ab Ticket 36
    expect(SPIELE.map((s) => s.name)).toEqual(["Mustermauer", "Reihenpfad", "Hunderter-Puzzle", "Otter-Kiosk", "Otter-Uhr", "Zauberquadrat", "Otter-Sudoku"]); // Ticket 36
    for (const s of SPIELE) {
      expect(s.name.trim().length).toBeGreaterThan(0);
      expect(s.satz.trim().length).toBeGreaterThan(0);
      expect(s.bild).toContain("<svg");
      expect(typeof s.pfad).toBe("boolean");
    }
    expect(new Set(SPIELE.map((s) => s.id)).size).toBe(SPIELE.length);
  });
  it("AK-20.1: auf der Startseite stehen keine ungebauten Spiele und kein «Kommt bald» (T-20.1b)", () => {
    const h = startHtml(daten());
    expect(karten(h).length).toBe(7); // Otter-Kiosk ab Ticket 18, Otter-Uhr ab Ticket 19, Zauberquadrat ab Ticket 31, Otter-Sudoku ab Ticket 36 (alle sieben gebaut)
    expect(h).not.toMatch(/Kommt bald/);
    expect(spieleSrc).not.toMatch(/gebaut\s*:/);
  });
  it("AK-20.1: ein weiteres Spiel erscheint an seinem Platz, die Reihenfolge hängt nicht von der Nutzung ab (T-20.1c)", () => {
    // Ticket 18: der Otter-Kiosk ist das vierte Spiel im Register; geprüft wird weiter ein weiteres Spiel an Platz 4
    const viertes: Spiel = { id: "X", name: "Viertes Spiel", satz: "Ein Satz.", bild: '<svg aria-hidden="true"></svg>', pfad: false, seit: 3, artikel: "das" };
    const liste = [...SPIELE.slice(0, 3), viertes];
    const a = karten(startHtml(daten({ fish: 0 }), liste)), b = karten(startHtml(daten({ fish: 99, stationen: { M: ZO.STATIONS.M[8].id, R: ZO.STATIONS.R[9].id, H: ZO.STATIONS.H[7].id } }), liste));
    for (const k of [a, b]) {
      expect(k.length).toBe(4);
      expect(k[0]).toContain(">Mustermauer</h2>");
      expect(k[1]).toContain(">Reihenpfad</h2>");
      expect(k[2]).toContain(">Hunderter-Puzzle</h2>");
      expect(k[3]).toContain(">Viertes Spiel</h2>");
    }
    // keine Sortierung nach Zeit oder Nutzung im Code der Startseite
    expect(startSrc).not.toMatch(/\.sort\(|zuletzt|Date\.now/);
  });
  it("AK-20.1: Spiele mit Pfad haben Stationen; Bilder ohne feste Farben und ohne Skript, als Schmuck", () => {
    for (const s of SPIELE.filter((x) => x.pfad)) expect(ZO.STATIONS[s.id as ZO.TaskType]?.length).toBeGreaterThan(0);
    for (const s of SPIELE) {
      expect(s.bild).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|<script/i);
      expect(s.bild).toContain('aria-hidden="true"');
    }
  });
  it("AK-20.1: spielName ist die eine Quelle für den Namen (GAME_NAME in ui.ts entfällt)", () => {
    expect(spielName("M")).toBe("Mustermauer");
    expect(spielName("R")).toBe("Reihenpfad");
    expect(spielName("?")).toBe("?");
    expect(ui).not.toContain("GAME_NAME");
    expect(ui).toContain("spielName(type)");
  });
});

describe("AK-20.2 Spielkarte", () => {
  it("AK-20.2: Karte Mustermauer mit Station 3: Überschrift, Satz, Station, Stationsname, Balken, Knöpfe (T-20.2a)", () => {
    const h = startHtml(daten());
    expect(h).toContain('<ul class="spiele" aria-label="Spiele">');
    const [m, r] = karten(h);
    expect(m).toContain(' aria-labelledby="spiel-M"');
    expect(m).toContain('<h2 id="spiel-M">Mustermauer</h2>');
    expect(m).toContain("<p>Oben steht die Summe von unten.</p>");
    expect(m).toContain("Station 3 von 9");
    expect(m).toContain(`<div class="stname">${esc(ZO.STATIONS.M[2].name)}</div>`);
    expect(m).toContain('<span class="stationsbalken" aria-hidden="true"><i style="width:33%"></i></span>');
    expect(m).toContain('<button class="btn alt small" data-act="pfad" data-type="M" aria-describedby="spiel-M">Pfad ansehen</button>');
    expect(m).toContain('<button class="btn" data-act="start" data-type="M" aria-describedby="spiel-M">Los geht’s</button>');
    // «Pfad ansehen» links, «Los geht’s» rechts
    expect(m.indexOf("Pfad ansehen")).toBeLessThan(m.indexOf("Los geht’s"));
    expect(r).toContain('<h2 id="spiel-R">Reihenpfad</h2>');
    expect(r).toContain("<p>Finde den nächsten Schritt.</p>");
    expect(r).toContain("Station 1 von 10");
    expect(r).toContain('data-act="start" data-type="R"');
    expect(r).toContain('data-act="pfad" data-type="R"');
  });
  it("AK-20.2: die Karte selbst ist kein Knopf, keine verschachtelten Knöpfe (T-20.2b)", () => {
    for (const k of karten(startHtml(daten()))) {
      const kopf = k.slice(0, k.indexOf(">"));
      expect(kopf).not.toMatch(/data-act|role=|tabindex/);
      expect((k.match(/<button/g) || []).length).toBe(2);
      expect(k).not.toMatch(/<button[^>]*>[^<]*<button/);
    }
  });
  it("AK-20.2: ein Spiel ohne Pfad hat keinen Chip, keinen Balken, kein «Pfad ansehen»; «Los geht’s» ganz breit", () => {
    const k = spielKarte({ id: "X", name: "Ohne Pfad", satz: "Satz.", bild: "<svg></svg>", pfad: false, seit: 1, artikel: "das" }, daten());
    expect(k).not.toMatch(/Station|stationsbalken|stname|Pfad ansehen/);
    expect(k).toContain('<div class="spiel-knoepfe allein"><button class="btn" data-act="start" data-type="X"');
  });
  it("AK-20.2: Texte werden maskiert (Stationsname mit <)", () => {
    const d = daten();
    const k = spielKarte(SPIELE[0], { ...d, station: () => ({ nummer: 1, von: 9, name: "a <b> & \"c\"" }) });
    expect(k).toContain("a &lt;b&gt; &amp; &quot;c&quot;");
    expect(k).not.toContain("<b>");
  });
  it("AK-20.2: stationsAnteil ergibt ganze Prozent zwischen 0 und 100", () => {
    expect(stationsAnteil(3, 9)).toBe(33);
    expect(stationsAnteil(2, 9)).toBe(22);
    expect(stationsAnteil(10, 10)).toBe(100);
    expect(stationsAnteil(12, 10)).toBe(100);
    expect(stationsAnteil(-1, 10)).toBe(0);
    expect(stationsAnteil(1, 0)).toBe(0);
    expect(stationsAnteil(Number.NaN, 9)).toBe(0);
    for (let k = 1; k <= 10; k++) expect(Number.isInteger(stationsAnteil(k, 7))).toBe(true);
  });
  it("AK-20.2: die Knöpfe tun dasselbe wie heute (Aktionen pfad und start in ui.ts unverändert)", () => {
    expect(ui).toContain('case "pfad": S.screen = "pfad"; S.pfadType = d.type; S.pfadMsg = ""; break;');
    expect(ui).toContain('case "start": startSession(d.type); break;');
  });
});

describe("AK-20.3 Raster und Breite", () => {
  it("AK-20.3: Raster auto-fill mit Mindestbreite 300 px", () => {
    expect(css).toContain("--karte-min:300px");
    expect(rule(".spiele")).toContain("grid-template-columns:repeat(auto-fill,minmax(var(--karte-min),1fr))");
  });
  it("AK-20.3: nur die Startseite wird ab 1000 px bis 1100 px breit, sonst bleibt #app bei 980 px", () => {
    expect(css).toContain("--app-breit-start:1100px");
    expect(rule("#app")).toContain("max-width:980px");
    const breit = block("@media (min-width:1000px){");
    expect(breit).toContain("#app.start{max-width:var(--app-breit-start)}");
    expect(css.split("#app.start").length - 1).toBe(1);
    // render() setzt die Klasse als Erstes, vor dem frühen Rücksprung der Flussfahrt
    const r = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("// ---------- Aktionen"));
    expect(r).toContain('$app.classList.toggle("start", S.screen === "home");');
    expect(r.indexOf('$app.classList.toggle("start"')).toBeLessThan(r.indexOf('if (S.screen === "fluss")'));
  });
});

describe("AK-20.4 Ohne Scrollen sichtbar, nichts ragt hinaus", () => {
  it("AK-20.4: Karten dürfen schrumpfen, Station und Spielnamen brechen nicht in die Breite aus", () => {
    expect(rule(".spiel")).toContain("min-width:0");
    expect(rule(".station .chip")).toContain("white-space:nowrap");
    // ab 1000 px steht der Kopf in einer Reihe (Platz für beide Kartenreihen)
    expect(block("@media (min-width:1000px){")).toContain('.kopf{grid-template-columns:auto minmax(0,1.1fr) minmax(0,1fr);grid-template-areas:"otter blase werte"}');
  });
});

describe("AK-20.5 Kopf", () => {
  it("AK-20.5: Geschenktext mit Fall und Einzahl bei 0, 5, 6, 14, 15, 29, 30 Fischen (T-20.5a)", () => {
    expect(geschenkText(0)).toBe("Noch 6 Fische bis zum Schal");
    expect(geschenkText(5)).toBe("Noch 1 Fisch bis zum Schal");
    expect(geschenkText(6)).toBe("Noch 9 Fische bis zur Brille");
    expect(geschenkText(14)).toBe("Noch 1 Fisch bis zur Brille");
    expect(geschenkText(15)).toBe("Noch 15 Fische bis zur Krone");
    expect(geschenkText(29)).toBe("Noch 1 Fisch bis zur Krone");
    expect(geschenkText(30)).toBe("Plitsch hat alle Geschenke!");
    expect(geschenkText(999)).toBe("Plitsch hat alle Geschenke!");
    expect(startHtml(daten({ fish: 23 }))).toContain('<span class="geschenk-text">Noch 7 Fische bis zur Krone</span>');
    // gleiche Stufen und Geschenke wie in der Belohnung nach einer Aufgabe
    expect(GESCHENK_STUFEN).toEqual([0, 6, 15, 30]);
    expect(GESCHENKE).toEqual(["Schal", "Brille", "Krone"]);
    expect(ui).toContain("const STAGES = Start.GESCHENK_STUFEN;");
  });
  it("AK-20.5: Geschenk-Balken in Prozent, Schmuck (Text steht daneben)", () => {
    expect(geschenkAnteil(0)).toBe(0);
    expect(geschenkAnteil(3)).toBe(50);
    expect(geschenkAnteil(23)).toBe(53);
    expect(geschenkAnteil(30)).toBe(100);
    expect(startHtml(daten({ fish: 23 }))).toContain('<div class="progress" aria-hidden="true"><i style="width:53%"></i></div>');
  });
  it("AK-20.5: Fischzahl mit Einzahl (T-20.5b)", () => {
    expect(startHtml(daten({ fish: 1 }))).toContain(" 1 Fisch gesammelt</span>");
    expect(startHtml(daten({ fish: 0 }))).toContain(" 0 Fische gesammelt</span>");
    expect(startHtml(daten({ fish: 23 }))).toContain(" 23 Fische gesammelt</span>");
    expect(startHtml(daten({ futter: 12 }))).toContain("<span>Im Futterkorb: 12</span>");
  });
  it("AK-20.5: Blase mit Korb-Satz oder Gruss, nie beide (T-20.5c), Wortlaut abgelöst durch Ticket 39 (UX-Nachtrag 2.)", () => {
    // Ticket 17: dazwischen steht der Satz «Neu: …» zu neuen Spielen (Vorrang: Korb-Satz, dann «Neu: …», dann Gruss)
    expect(ui).toContain(`const gruss = S.korbSatz ? "${KORB_SATZ}" : S.neuSatz || "${GRUSS}";`);
    const h = startHtml(daten({ gruss: KORB_SATZ }));
    // Ticket 39 (UX-Review K5): «Otter-Spielen» bricht nicht am Bindestrich um
    expect(h).toContain(`<div class="bubble">${KORB_SATZ.replace("Otter-Spielen", '<span class="ganz">Otter-Spielen</span>')}</div>`);
    expect(h).not.toContain(GRUSS);
    expect(startHtml(daten())).toContain(`<div class="bubble">${GRUSS}</div>`);
    // Merker-Logik in render() unverändert: gemerkt erst nach dem Zeichnen der Startseite
    expect(ui).toContain("else if (!S.hinweise.korb && S.futter > 0) S.korbSatz = true;");
  });
  // Ticket 39: Anker data-act="fluss" → data-act="otterWahl" (T-39.11.3)
  it("AK-20.5: Reihenfolge im Kopf: Plitsch, Blase, Fische, Geschenk, Korb (Quelltext = Leserichtung), Anker «Otter-Spiel» nach AK-39.11 (Ticket #39)", () => {
    const h = startHtml(daten({ fahrtOffen: true }));
    const pos = ['class="otter"', 'class="bubble"', "Fische gesammelt", 'class="geschenk-text"', "Im Futterkorb", 'data-act="otterWahl"'].map((x) => h.indexOf(x));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
});

// Ticket 39: der Knopf heisst «Otter-Spiel» und öffnet die Wahl (abgelöst durch AK-39.11 und AK-39.10, T-39.11.1, T-39.11.2,
// T-39.11.4, T-39.10.8); die Aktion «fluss» aus der Wahl bleibt unverändert
describe("AK-20.6 Knopf «Flussfahrt»", () => {
  it("AK-20.6: offene Fahrt und Futter: oranger Knopf mit Korb-Bild (T-20.6a), abgelöst durch AK-39.11 (Ticket #39)", () => {
    const h = startHtml(daten({ fahrtOffen: true, futter: 3 }));
    expect(h).toContain('<button class="btn orange small fahrt noprint" data-act="otterWahl"><svg class="korb-ico"></svg><span class="ganz">Otter-Spiel</span></button>');
    expect(h).not.toContain(">Flussfahrt<");
  });
  it("AK-20.6: ohne Futter oder ohne offene Fahrt kein Knopf (T-20.6b), abgelöst durch AK-39.11 (Ticket #39)", () => {
    for (const h of [startHtml(daten({ fahrtOffen: true, futter: 0 })), startHtml(daten({ fahrtOffen: false, futter: 12 }))]) {
      expect(h).not.toContain('data-act="otterWahl"');
      expect(h).not.toContain(">Otter-Spiel<");
      expect(h).not.toContain('data-act="fluss"');
      expect(h).not.toContain(">Flussfahrt<");
    }
  });
  it("AK-20.6: der Knopf öffnet die Fahrt wie heute (Aktion fluss unverändert), abgelöst durch AK-39.10 und AK-39.11 (Ticket #39)", () => {
    expect(ui).toContain('case "fluss": if (S.fluss.offen && S.futter > 0) { S.flussTest = false; S.flussSpiel = S.fluss.offen; S.screen = "fluss"; } break;');
    expect(ui).toContain('case "otterWahl": if (S.fluss.offen && S.futter > 0) S.otterFenster = true; break;');
    const wahl = ui.slice(ui.indexOf('case "otterSpiel":'), ui.indexOf('case "flussSpaeter"'));
    expect(wahl).toContain('if (d.v === "fluss") S.screen = "fluss";');
    expect(wahl).toContain("S.flussTest = false;");
    expect(wahl).toContain("S.flussSpiel = S.fluss.offen;");
  });
});

describe("AK-20.7 Für Erwachsene", () => {
  it("AK-20.7: nav mit Überschrift und genau drei Knöpfen, nicht gedruckt (T-20.7)", () => {
    const h = startHtml(daten());
    const i = h.indexOf('<nav class="erwachsene noprint" aria-label="Für Erwachsene">');
    expect(i).toBeGreaterThan(h.indexOf("</ul>"));
    const nav = h.slice(i, h.indexOf("</nav>", i));
    expect(nav).toContain("<h3>Für Erwachsene</h3>");
    expect((nav.match(/<button/g) || []).length).toBe(3);
    expect(nav).toContain('data-act="go" data-to="sheets">Papierblatt erstellen</button>');
    expect(nav).toContain('data-act="go" data-to="code">Blatt prüfen (Code)</button>');
    expect(nav).toContain('data-act="go" data-to="parents">Eltern</button>');
  });
  it("AK-20.7: die ruhige Gestaltung gilt nur im Bereich «Für Erwachsene», .btn.alt.small bleibt sonst wie es ist", () => {
    expect(rule(".erwachsene .btn.alt")).toContain("box-shadow:none;color:var(--muted)");
    expect(rule(".erwachsene .btn.alt")).toContain("min-height:var(--touch)");
    expect(rule(".erwachsene")).toContain("border-top:var(--rand-fein) dashed var(--erwachsene-rand)");
    expect(rule(".btn.alt")).toContain("box-shadow:0 3px 0 var(--line)");
    expect(css).not.toMatch(/(^|[ }])\.btn\.alt\.small\{/);
  });
});

describe("AK-20.8 Schalter auf der Elternseite", () => {
  const eltern = ui.slice(ui.indexOf("function schalterHtml"), ui.indexOf("// ---------- Rendern"));
  it("AK-20.8: die Startseite hat keinen Schalter mehr (T-20.8a)", () => {
    for (const h of [startHtml(daten()), startHtml(daten({ fahrtOffen: true }))]) {
      expect(h).not.toMatch(/data-act="adaptive"|role="switch"|Automatisch weiterkommen/);
    }
    const home = ui.slice(ui.indexOf("function homeHtml"), ui.indexOf("function playHtml"));
    expect(home).not.toMatch(/adaptive|switch/);
  });
  it("AK-20.8: Elternseite: genau ein Schalter role=switch, aria-checked und Wort an/aus aus S.adaptive (T-20.8b)", () => {
    expect(eltern).toContain('<button class="schalter" role="switch" aria-checked="${S.adaptive ? "true" : "false"}"');
    expect(eltern).toContain('data-act="adaptive"');
    expect(eltern).toContain('Automatisch weiterkommen: <span class="zustand">${S.adaptive ? "an" : "aus"}</span>');
    expect(eltern).toContain('<span class="spur" aria-hidden="true"></span>');
    expect((ui.match(/role="switch"/g) || []).length).toBe(1);
    expect((ui.match(/data-act="adaptive">/g) || []).length).toBe(1);
    // die Erklärung bleibt als Satz neben dem Schalter
    expect(eltern).toContain('id="schalter-regel">4 von 5 Aufgaben sicher = nächste Station</span>');
    expect(eltern).toContain('aria-describedby="schalter-regel"');
  });
  it("AK-20.8: der Schalter steht im Bereich «Pfad» zuoberst", () => {
    expect(ui).toContain('<div class="panel"><h3>Pfad</h3>${schalterHtml()}<p class="muted small">Hier siehst du, wo dein Kind steht.');
  });
  it("AK-20.8: Umschalten speichert «adaptive» in Version 3, Laden ergibt denselben Wert (T-20.8c)", () => {
    expect(ui).toContain("S.adaptive = !S.adaptive; save(); break;");
    const data: Record<string, string> = {};
    const mem: Store.StorageLike = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
    for (const wert of [false, true]) {
      const st = Store.emptyState();
      Store.save(Store.zustandAus({ ...st, game: { M: st.M, R: st.R, H: st.H, K: st.K, U: st.U, Z: st.Z, S: st.S /* Ticket 36 */ }, adaptive: wert }), mem);
      const roh = JSON.parse(data[Store.KEY_V3]);
      expect(roh.version).toBe(3);
      expect(roh.adaptive).toBe(wert);
      expect(Store.load(mem).adaptive).toBe(wert);
    }
  });
  it("AK-20.8: Wirkung wie heute: ohne «Automatisch weiterkommen» kein Aufstieg (T-20.8d)", () => {
    expect(ui).toContain("if (S.adaptive && !S.session.practice && t.station === g.station && !wasDone && P.aufstieg(g.results, g.station))");
    const r = (stars: 1 | 2 | 3) => ({ day: 0, stars, errs: {}, revealed: false, station: "1a" });
    expect(P.aufstieg([r(3), r(3), r(3), r(3), r(1)], "1a")).toBe(true);
  });
  it("AK-20.8: nach dem Umschalten mit der Tastatur bleibt der Fokus auf dem Schalter", () => {
    expect(ui).toContain(`if (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.act === "adaptive") fokusNach = '[data-act="adaptive"]';`);
    expect(ui).toContain("else if (fokusNach) { const f = $app.querySelector(fokusNach); if (f) f.focus(); }");
  });
  it("AK-20.8: Schalter mindestens 48 px, ganze Zeile tippbar (Spur und Wort im selben Knopf), Zustand nicht nur über Farbe (T-20.8e)", () => {
    expect(rule(".schalter")).toContain("min-height:var(--touch)");
    expect(rule(".schalter .spur")).toContain("width:var(--spur-b);height:var(--spur-h)");
    expect(rule('.schalter[aria-checked="true"] .spur')).toContain("background:var(--teal)");
    expect(rule(".schalter .zustand")).toContain("font-weight:700");
  });
});

describe("AK-20.9 Bilder und Farben", () => {
  it("AK-20.9: miniM und miniR ohne feste Farben, Farben über Klassen mit Variablen (T-20.9a)", () => {
    for (const src of [ui, startSrc, spieleSrc]) expect(src).not.toMatch(/#1F8A8A|#F39C4A/i);
    expect(ui).not.toMatch(/miniM|miniR/);
    expect(rule(".ico .linie")).toContain("stroke:var(--teal)");
    expect(rule(".ico .akzent")).toContain("stroke:var(--orange)");
    expect(rule(".ico .flaeche")).toContain("fill:var(--card)");
    expect(SPIELE[0].bild).toContain('class="flaeche linie"');
    expect(SPIELE[1].bild).toContain('class="akzent"');
  });
  it("AK-20.9: Stilblock der Startseite ohne feste Farbwerte; neue Werte als Tokens in :root (T-20.9b)", () => {
    expect(startCss.length).toBeGreaterThan(100);
    expect(startCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(startSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    const root = rule(":root");
    for (const t of ["abstand-s:8px", "abstand-m:12px", "abstand-l:16px", "rund-karte:24px", "rund-ico:16px", "rund-gross:28px", "touch:48px", "schrift-klein:15px", "schrift-spiel:23px", "schrift-blase:19px", "karte-min:300px", "ico-b:92px", "ico-h:68px", "stationsbalken:var(--teal)", "erwachsene-rand:var(--line)", "spur-b:60px", "spur-h:34px", "knopf-schalter:28px", "app-breit-start:1100px"]) {
      expect(root).toContain("--" + t);
    }
    // ein :root-Block für die Grundwerte (Natel überschreibt nur im Natel-Block)
    expect(css.indexOf(":root{")).toBe(css.lastIndexOf(":root{", css.indexOf("@media")));
  });
  it("AK-20.9: alte Startseiten-Regeln sind entfernt (hero, worlds, world, switch, footer-links, korbzeile)", () => {
    expect(css).not.toMatch(/\.hero|\.worlds|\.world[ {.,]|\.world-btns|\.switch|\.footer-links|\.korbzeile/);
    expect(css).toContain(".stack{display:flex;flex-direction:column;gap:10px}");
  });
});

describe("AK-20.9 Aufräumen nach dem Prüfbericht (mit Ticket 17)", () => {
  it("AK-20.9: im Stilblock der Startseite stehen keine festen px-Werte mehr, nur Tokens (Plitsch ab 1000 px, Balken, Lücken, Polster)", () => {
    const blk = css.slice(css.indexOf("/* Startseite (Ticket 20): Kopf, Raster"), css.indexOf("/* Hunderter-Puzzle (Ticket 17): Gitter")).replace("@media (min-width:1000px)", "");
    expect(blk.length).toBeGreaterThan(1000);
    expect(blk).not.toMatch(/\d+px/);
    expect(block("@media (min-width:1000px){")).toContain(".kopf .otter{width:var(--plitsch-start-breit);height:var(--plitsch-start-breit)}");
    const root = rule(":root");
    for (const t of ["plitsch-start-breit:96px", "balken-h:12px", "abstand-xs:4px", "rand-fein:2px", "rund-pille:999px", "geschenk-basis:180px", "geschenk-min:160px", "ico-rand:14px", "knopf-polster:10px", "spur-rand:3px", "abstand-bild:6px", "schatten-karte:0 4px 0 var(--line)"]) expect(root).toContain("--" + t);
  });
});

describe("AK-20.10 Natel nur im 600-px-Block", () => {
  it("AK-20.10: Natel-Werte der Startseite stehen nur im Block @media (max-width:600px) (T-20.10)", () => {
    expect(natel).toContain(":root{--ico-b:72px;--ico-h:56px;--schrift-spiel:21px;--schrift-blase:16px;--plitsch-start:72px}");
    expect(natel).toContain('.kopf{grid-template-areas:"otter blase" "werte werte";');
    expect(natel).toContain(".spiel{padding:var(--abstand-m)}");
    expect(startCss).not.toMatch(/max-width:\s*6\d\dpx/);
    // der alte 640-px-Block enthält keine Startseiten-Regeln mehr, nur noch die Sprechblase (betrifft alle Seiten)
    expect(css).toContain("@media(max-width:640px){.bubble:before{display:none}}");
    expect(css.split("@media (max-width:600px)").length - 1).toBe(1);
  });
});

describe("AK-20.11 Bedienhilfen", () => {
  it("AK-20.11: Tippziele ab 48 px: Knöpfe, Kartenknöpfe, Fussknöpfe, Schalter (T-20.11a)", () => {
    expect(rule(".btn")).toContain("min-height:48px");
    expect(rule(".btn.small")).toContain("min-height:48px");
    expect(rule(".spiel-knoepfe .btn")).toContain("min-height:var(--touch)");
    expect(rule(".erwachsene .btn.alt")).toContain("min-height:var(--touch)");
    expect(rule(".schalter")).toContain("min-height:var(--touch)");
  });
  it("AK-20.11: Kontraste mindestens 4,5 zu 1, der Geschenktext in --ink (T-20.11b)", () => {
    expect(contrast(token("ink"), token("teal-l"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("muted"), token("card"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", token("teal"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("ink"), token("orange"))).toBeGreaterThanOrEqual(4.5);
    expect(rule(".geschenk-text")).toContain("color:var(--ink)");
    expect(startHtml(daten())).not.toMatch(/class="[^"]*muted[^"]*">Noch/);
  });
  it("AK-20.11: Fokusrahmen bei :focus-visible (T-20.11c)", () => {
    expect(rule(":focus-visible")).toContain("outline:4px solid var(--teal)");
  });
  it("AK-20.11: Tab-Reihenfolge folgt dem Quelltext: Flussfahrt, je Karte Pfad und Los, dann Für Erwachsene; kein order und kein tabindex, erster Halt abgelöst durch AK-39.11 (Ticket 39)", () => {
    const h = startHtml(daten({ fahrtOffen: true }));
    const acts = [...h.matchAll(/<button[^>]*data-act="([^"]+)"(?: data-(?:type|to)="([^"]+)")?/g)].map((m) => m[1] + (m[2] ? ":" + m[2] : ""));
    // Ticket 39: an erster Stelle steht der Knopf «Otter-Spiel» (AK-39.11, gleiche Lage wie früher «Flussfahrt»)
    expect(acts).toEqual(["otterWahl", "pfad:M", "start:M", "pfad:R", "start:R", "pfad:H", "start:H", "pfad:K", "start:K", "pfad:U", "start:U", "pfad:Z", "start:Z", "pfad:S", "start:S" /* Ticket 36 */, "go:sheets", "go:code", "go:parents"]);
    expect(h).not.toContain("tabindex");
    expect(startCss).not.toMatch(/[{;]order:/);
  });
});

describe("AK-20.12 Unverändert", () => {
  it("AK-20.12: Einstieg über #fluss und Blatt-Code wie heute, die Startseite blitzt nicht auf (T-20.12a)", () => {
    expect(ui).toContain('if (h === "fluss" && flussTestOeffnen()) { render(); return true; }');
    expect(ui).toContain("if (c && openCheck(c.code)) { render(); return true; }");
    expect(ui).toContain("if (!fromHash()) render();");
  });
  it("AK-20.12: Speicher bleibt Version 3, einziges neues Spielfeld H (Ticket 17); ohne Speicher und mit defektem Speicher ein leerer Stand (T-20.12b), Schlüssel «muschel» nach AK-39.9 (abgelöst durch Ticket 39)", () => {
    // Ticket 39: dazu der Block «muschel» (Zähler der Muschelsuche, additiv in Version 3, AK-39.9)
    expect(Object.keys(Store.emptyState()).sort()).toEqual(["H", "K", "M", "R", "S", "U", "Z", "adaptive", "anzeige", "baseUrl", "fish", "fluss", "futter", "hinweise", "muschel", "stats", "version"]); // Ticket 36: S und «anzeige» (AK-36.25)
    expect(Store.emptyState().version).toBe(3);
    expect(Store.load(null).fish).toBe(0);
    const wirft: Store.StorageLike = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
    expect(Store.load(wirft).fish).toBe(0);
    expect(Store.save(Store.emptyState(), wirft)).toBe(false);
    const kaputt: Store.StorageLike = { getItem: () => "{kaputt", setItem: () => {} };
    expect(Store.load(kaputt).version).toBe(3);
    for (const src of [startSrc, spieleSrc]) expect(src).not.toMatch(/localStorage|storage/i);
  });
  it("AK-20.12: die Startseite wird nicht gedruckt (Korb, Flussfahrt und «Für Erwachsene» mit noprint)", () => {
    const h = startHtml(daten({ fahrtOffen: true }));
    expect(h).toContain('class="chip korb noprint"');
    expect(h).toContain('class="btn orange small fahrt noprint"');
    expect(h).toContain('class="erwachsene noprint"');
    expect(css).toContain(".noprint{display:none!important}");
  });
});

// ---------- Ticket 39: Knopf «Otter-Spiel» ----------
describe("AK-39.11 Knopf «Otter-Spiel» auf der Startseite", () => {
  it("AK-39.11: «Otter-Spiel», «Otter-Spiele», «Otter-Spielen» brechen nicht am Bindestrich um, in Gruss und Knopf (UX-Review K5)", () => {
    expect(ganzeWoerter("ein Otter-Spiel. Die Otter-Spiele, bei den Otter-Spielen")).toBe('ein <span class="ganz">Otter-Spiel</span>. Die <span class="ganz">Otter-Spiele</span>, bei den <span class="ganz">Otter-Spielen</span>');
    expect(ganzeWoerter("Hallo! Ich bin Plitsch.")).toBe("Hallo! Ich bin Plitsch.");
    expect(startSrc).toContain('<div class="bubble">${ganzeWoerter(esc(d.gruss))}</div>');
    expect(startSrc).toContain('<span class="ganz">Otter-Spiel</span></button>');
  });
  it("AK-39.11: Tab bleibt im Fenster «Otter-Spiel» (Flussfahrt, Muschelsuche, Später, wieder Flussfahrt; UX-Nachtrag)", () => {
    const zweig = ui.slice(ui.indexOf('if (S.screen === "home" && S.otterFenster) {'), ui.indexOf("if (e.target.tagName === \"TEXTAREA\""));
    expect(zweig).toContain('else if (e.key === "Tab") otterFokusFalle(e);');
    const falle = ui.slice(ui.indexOf("function otterFokusFalle"), ui.indexOf('document.addEventListener("keydown"'));
    expect(falle).toContain('document.querySelectorAll(".otter-ov .modal button")');
    expect(falle).toContain("e.preventDefault();");
    expect(falle).toContain("e.shiftKey");
  });
  it("AK-39.11: offenes Otter-Spiel und Futter: «Otter-Spiel» mit Korb-Bild, nicht gedruckt (T-39.11.1)", () => {
    const h = startHtml(daten({ fahrtOffen: true, futter: 3 }));
    expect(h).toContain('<button class="btn orange small fahrt noprint" data-act="otterWahl"><svg class="korb-ico"></svg><span class="ganz">Otter-Spiel</span></button>');
  });
  it("AK-39.11: Korb 0 oder kein Merker: kein Knopf, auch kein «Flussfahrt» (T-39.11.2)", () => {
    for (const h of [startHtml(daten({ fahrtOffen: true, futter: 0 })), startHtml(daten({ fahrtOffen: false, futter: 12 }))]) {
      expect(h).not.toContain("otterWahl");
      expect(h).not.toContain("Otter-Spiel");
      expect(h).not.toContain('data-act="fluss"');
      expect(h).not.toContain(">Flussfahrt<");
    }
  });
  it("AK-39.11: gleiche Lage im Kopf: Plitsch, Blase, Fische, Geschenk, Korb, Knopf (T-39.11.3)", () => {
    const h = startHtml(daten({ fahrtOffen: true }));
    const pos = ['class="otter"', 'class="bubble"', "Fische gesammelt", 'class="geschenk-text"', "Im Futterkorb", 'data-act="otterWahl"'].map((x) => h.indexOf(x));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
  it("AK-39.11: der Knopf öffnet die Wahl aus derselben Quelle; «Später» und Esc schliessen, Fokus zurück (T-39.11.4)", () => {
    expect(ui).toContain('case "otterWahl": if (S.fluss.offen && S.futter > 0) S.otterFenster = true; break;');
    expect(ui).toContain("Otter.wahlKastenHtml({ futter: S.futter, zustand: \"fragt\", plitsch: otter(\"happy\", stageOf(S.fish), 64), korbBild: Fluss.korbIcon, fenster: true })");
    expect(ui).toContain("fokusNach = '[data-act=\"otterWahl\"]'");
  });
});
