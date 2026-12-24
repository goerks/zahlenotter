// Plitschs Flussfahrt (Ticket 13): Texte, Einstieg, Bedienung und Bedienhilfen der Oberfläche.
// Die Bedienung im Browser ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as U from "../src/fluss-ui";
import * as F from "../src/fluss";
import * as Start from "../src/start";
import * as Otter from "../src/otterspiele";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const fui = readFileSync(new URL("../src/fluss-ui.ts", import.meta.url), "utf8");
// Seit Ticket 20 baut start.ts das Markup der Startseite; ui.ts übergibt nur den Zustand.
const start = readFileSync(new URL("../src/start.ts", import.meta.url), "utf8");

describe("AK-13.5 Kasten in der Abschlussübersicht", () => {
  // Ticket 39: abgelöst durch AK-39.10 (T-39.10.3, T-39.10.4, T-39.10.5): Einladung zu einem Otter-Spiel statt zur Fahrt
  it("AK-13.5: Einladung, Knöpfe «Ja, fahren» und «Später», Satz nach «Später» (Texte exakt), abgelöst durch AK-39.10 (Ticket #39)", () => {
    const k = (futter: number, zustand: Otter.KastenZustand) => Otter.wahlKastenHtml({ futter, zustand, plitsch: "", korbBild: "" });
    // «Otter-Spiel» steht in einem Span ohne Umbruch (UX-Review K5); der Satz selbst ist gleich
    expect(Otter.kastenSatz(12, "fragt")).toBe("Ich habe Lust auf ein Otter-Spiel. Was spielen wir?");
    expect(k(12, "fragt")).toContain('Ich habe Lust auf ein <span class="ganz">Otter-Spiel</span>. Was spielen wir?');
    expect(k(12, "fragt")).toContain('data-act="otterSpiel" data-v="fluss"');
    expect(k(12, "fragt")).toContain('data-act="flussSpaeter">Später</button>');
    expect(Otter.kastenSatz(12, "spaeter")).toBe("Das Otter-Spiel wartet auf der Startseite.");
    expect(k(12, "spaeter")).toContain('Das <span class="ganz">Otter-Spiel</span> wartet auf der Startseite.');
    // das alte Verhalten gibt es nicht mehr
    for (const src of [ui, k(12, "fragt"), k(12, "spaeter")]) {
      expect(src).not.toContain("Ich habe Lust auf eine Flussfahrt.");
      expect(src).not.toContain("Ja, fahren");
      expect(src).not.toContain('data-act="flussJa"');
      expect(src).not.toContain("Die Flussfahrt wartet auf der Startseite.");
    }
  });
  it("AK-13.5: Texte für wenig und kein Futter", () => {
    expect(U.wenigFutterSatz(3)).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte. Fahren wir?");
    expect(U.wenigFutterSatz(1)).toBe("Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt. Fahren wir?");
    expect(U.wenigFutterSatz(5)).toBe("");
    expect(U.wenigFutterSatz(0)).toBe("");
    // vor «Los» ohne die Frage (UX N5): der Knopf heisst «Los»
    expect(U.wenigFutterSatz(3, false)).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte.");
    expect(U.startSaetze(3, false)[0]).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte.");
    expect(U.startSaetze(3, false).join(" ")).not.toContain("Fahren wir?");
    // Ticket 39: der Satz bei leerem Korb kommt aus otterspiele.ts (Text gleich, T-39.10.3)
    expect(Otter.kastenSatz(0, "leer")).toBe("Mein Korb ist leer. Nach den nächsten Aufgaben habe ich wieder Futter.");
  });
  // Ticket 39: abgelöst durch AK-39.10 (T-39.10.6): flussKastenHtml entfällt, der Kasten kommt aus wahlKastenHtml
  it("AK-13.5: der Fokus springt nicht auf «Ja, fahren»; andere Knöpfe sind ausgeblendet, solange Plitsch fragt, abgelöst durch AK-39.10 (Ticket #39)", () => {
    expect(ui).not.toContain("function flussKastenHtml");
    const otterSrc = readFileSync(new URL("../src/otterspiele.ts", import.meta.url), "utf8");
    const kasten = otterSrc.slice(otterSrc.indexOf("export function wahlKastenHtml"), otterSrc.indexOf("// ---------- Elternseite"));
    expect(kasten.length).toBeGreaterThan(100);
    expect(kasten).not.toMatch(/autofocus|\.focus\(/);
    const summary = ui.slice(ui.indexOf("function summaryHtml"), ui.indexOf("function baseUrl"));
    expect(summary).toContain('${fragt ? "" :');
  });
});

describe("AK-13.6 Startseite", () => {
  // Ticket 39: der Teil Knopf «Flussfahrt» ist abgelöst durch AK-39.11 (T-39.11.1, T-39.11.2); Fische und Korb-Chip bleiben
  it("AK-13.6: «N Fische gesammelt», Korb-Chip «Im Futterkorb: N», Knopf «Flussfahrt» nur mit offener Fahrt und Futter, Knopf abgelöst durch AK-39.11 (Ticket #39)", () => {
    // Ticket 20: Knopf neu orange mit Korb-Bild, Regel unverändert (offenes Otter-Spiel und Futter im Korb); Ticket 39: «Otter-Spiel»
    expect(start).toContain("${fische(d.fish)} gesammelt");
    expect(start).toContain("Im Futterkorb: ${d.futter}");
    expect(start).toContain('d.fahrtOffen && d.futter > 0 ? `<button class="btn orange small fahrt noprint" data-act="otterWahl">${d.korbBild}<span class="ganz">Otter-Spiel</span></button>`');
    expect(ui).toContain("futter: S.futter, fahrtOffen: !!S.fluss.offen");
    const d = (fish: number, futter: number, fahrtOffen: boolean) => Start.startHtml({ fish, futter, fahrtOffen, gruss: "Hallo", station: () => null, plitsch: "", fischBild: "", korbBild: "<svg></svg>" });
    expect(d(1, 3, true)).toContain("1 Fisch gesammelt");
    expect(d(23, 12, false)).toContain("23 Fische gesammelt");
    expect(d(23, 12, false)).toContain("Im Futterkorb: 12");
    expect(d(23, 12, true)).toContain('data-act="otterWahl"');
    expect(d(23, 0, true)).not.toContain('data-act="otterWahl"');
    expect(d(23, 12, false)).not.toContain('data-act="otterWahl"');
    for (const h of [d(23, 12, true), d(23, 0, true), d(23, 12, false)]) expect(h).not.toContain('data-act="fluss"');
  });
  it("AK-13.6: der Satz zum neuen Korb erscheint einmal und wird erst gemerkt, wenn er auf der Startseite steht, Wortlaut abgelöst durch Ticket 39 (UX-Nachtrag 2.)", () => {
    // Ticket 39: Wortlaut nach dem UX-Nachtrag 7820559661, Punkt 2 («bei den Otter-Spielen» statt «auf der Flussfahrt»); Regel gleich
    expect(ui).toContain("Neu: mein Futterkorb! Die Fische darin esse ich bei den Otter-Spielen. Deine gesammelten Fische bleiben immer.");
    expect(ui).not.toContain("Die Fische darin esse ich auf der Flussfahrt.");
    expect(ui).toContain("else if (!S.hinweise.korb && S.futter > 0) S.korbSatz = true;");
    const r = ui.slice(ui.indexOf("  function render() {"), ui.indexOf("// ---------- Aktionen"));
    // gemerkt nach dem Zeichnen der Startseite, nicht vorher
    expect(r.indexOf("if (S.screen === \"home\" && S.korbSatz && !S.hinweise.korb) { S.hinweise.korb = true; save(); }")).toBeGreaterThan(r.indexOf("$app.innerHTML = map[S.screen]()"));
  });
  it("AK-13.6: Einstieg über einen Code (QR, Blatt): die Startseite wird nicht vorher gezeichnet, der Korb-Satz geht nicht verloren (Tester G1)", () => {
    expect(ui).toContain("if (!fromHash()) render();");
    expect(ui).not.toMatch(/\n  render\(\);\n  fromHash\(\);/);
  });
});

describe("AK-13.9 und AK-13.13 Sätze von Plitsch", () => {
  it("AK-13.9: Zusammenstoss nur mit kurzen Sätzen, nichts wird gezählt oder angezeigt", () => {
    expect(fui).toContain('["Hoppla!", "Uff, weiter geht’s!", "Autsch, nicht schlimm!"]');
    expect(fui).not.toMatch(/Zusammenstösse|Treffer|Leben|Punkte:/);
  });
  it("AK-13.9: Sätze nach den Abschnitten (5 Abschnitte wie im Entwurf, weniger Abschnitte sinngemäss)", () => {
    // «Die Hälfte» nur, wenn sie stimmt (Pädagogin 1): 2 von 5 ist nicht die Hälfte
    expect([1, 2, 3, 4].map((k) => U.satzNachAbschnitt(k, 5))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Schon 2 geschafft!", "Bald bin ich zu Hause!", "Gleich geschafft!"]);
    for (let a = 1; a <= 5; a++) for (let k = 1; k < a; k++) if (U.satzNachAbschnitt(k, a) === "Schon die Hälfte!") expect(2 * k).toBe(a);
    expect([1, 2].map((k) => U.satzNachAbschnitt(k, 3))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Gleich geschafft!"]);
    expect([1, 2, 3].map((k) => U.satzNachAbschnitt(k, 4))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Schon die Hälfte!", "Gleich geschafft!"]);
  });
  it("AK-13.13: Ende mit Zählen: Frage, richtig, falsch, keine Fische, Korb, früher beendet (Texte exakt)", () => {
    expect(fui).toContain("Zu Hause! Diese Fische habe ich unterwegs entdeckt. Wie viele sind es?");
    expect(U.zaehlAntwort(9, true)).toBe("Genau, 9 Fische! In Fünferreihen kann man gut zählen.");
    expect(U.zaehlAntwort(9, false)).toBe("Zählen wir zusammen: 5 und 4. Es sind 9 Fische.");
    expect(U.zaehlAntwort(12, false)).toBe("Zählen wir zusammen: 5 und 5 und 2. Es sind 12 Fische.");
    // bis 5 Fische einzeln vorzählen (Pädagogin 2, UX M1)
    expect(U.zaehlAntwort(4, false)).toBe("Zählen wir zusammen: 1, 2, 3, 4. Es sind 4 Fische.");
    expect(U.zaehlAntwort(5, false)).toBe("Zählen wir zusammen: 1, 2, 3, 4, 5. Es sind 5 Fische.");
    expect(U.zaehlAntwort(2, false)).toBe("Zählen wir zusammen: 1, 2. Es sind 2 Fische.");
    expect(U.zaehlAntwort(1, false)).toBe("Schau: 1 Fisch.");
    expect(U.zaehlAntwort(6, false)).toBe("Zählen wir zusammen: 5 und 1. Es sind 6 Fische.");
    expect(fui).toContain("Heute habe ich keine Fische entdeckt. Macht nichts!");
    expect(U.korbSatz(5)).toBe("Aus dem Korb habe ich 5 Fische gegessen. Danke!");
    expect(U.korbSatz(1)).toBe("Aus dem Korb habe ich 1 Fisch gegessen. Danke!");
    expect(U.fruehSatz(2)).toBe("Danke fürs Mitfahren! Ich habe nur 2 Fische aus dem Korb gegessen. Die anderen bleiben drin.");
    expect(U.fruehSatz(0)).toBe("Danke fürs Mitfahren! Aus dem Korb habe ich nichts gegessen.");
    expect(fui).toContain(">Noch 5 Aufgaben</button>");
    expect(fui).toContain(">Zurück zum Start</button>");
    expect(fui).toContain("Der Fluss trägt mich jetzt nach Hause.");
    // Korb-Satz in Plitschs Sprechblase (UX N2)
    expect(fui).toContain("${blase(korbSatz(gegessen))}${endKnoepfe}");
    expect(fui).not.toContain("fluss-korbsatz");
  });
  it("AK-13.10: der Satz «gegessen» kommt aus der Buchung abschnittGegessen, nicht aus einem eigenen Zähler (Architekt 2)", () => {
    expect(fui).toContain("const b = o.onAbschnitt(e.nr, e.von); korb = b.korb; gegessen += b.gegessen;");
    expect(ui).toContain("const gegessen = v.fluss.gegessen - S.fluss.gegessen;");
    expect(ui).toContain("return { korb: S.futter, gegessen };");
  });
  it("AK-13.5: Startfenster in Plitschs Ich-Form, mit dem Ziel der Fahrt (Pädagogin 3 und 4)", () => {
    const s = U.startSaetze(5, true);
    expect(s).toEqual([
      "Tippe links oder rechts. Dann schwimme ich zur Seite.",
      "Ich suche Fische im Fluss. Zu Hause zählen wir sie.",
      "Die Fische im Fluss gehören dem Fluss. Aus deinem Korb esse ich nur einen pro Abschnitt.",
    ]);
    expect(U.startSaetze(5, false)).toHaveLength(2);
    expect(fui).not.toContain("schwimmt Plitsch");
  });
  it("AK-13.13: richtig grün mit Haken, falsch orange, kein zweiter Versuch; keine Frage bei 0 Fischen und «Fertig für heute»", () => {
    expect(fui).toContain('b.classList.add("ok"); b.insertAdjacentHTML("beforeend", hakenIcon)');
    expect(fui).toContain('b.classList.add("falsch")');
    expect(fui).toContain("if (!frage || beantwortet) return;");
    const frueh = fui.slice(fui.indexOf("function zeigeFrueh"), fui.indexOf("// ---------- Ablauf"));
    expect(frueh).not.toContain("zaehlFrage");
  });
});

describe("AK-13.11 Steuerung", () => {
  it("AK-13.11: jede Berührung ist ein Spurwechsel, auch ein zweiter Finger; bei der Maus nur die linke Taste (UX H1)", () => {
    expect(fui).not.toContain("isPrimary");
    expect(fui).toContain('if (e.pointerType === "mouse" && e.button !== 0) return;');
  });
  it("AK-13.15: Pfeile im Hochformat unter Plitsch, nicht auf seiner Höhe (UX M3)", () => {
    expect(fui).toContain("const unter = Math.max(H * 0.74 + W * 0.075 * 2.2, H * 0.88 - p / 2);");
    expect(fui).toContain("(innen ? Math.min(H - p - rand, unter) : H * 0.74 - p / 2)");
  });
  it("AK-13.11: Tippen auf die Hälfte des ganzen Felds (mit Ufer), Pfeiltasten; Halten wiederholt nichts", () => {
    expect(fui).toContain('feld.addEventListener("pointerdown", onPointer)');
    expect(fui).toContain("tippen(e.clientX < r.left + r.width / 2 ? -1 : 1)");
    expect(fui).toContain('if (e.key === "ArrowLeft") { e.preventDefault(); if (!e.repeat) tippen(-1); }');
    expect(fui).toContain('else if (e.key === "ArrowRight") { e.preventDefault(); if (!e.repeat) tippen(1); }');
    expect(fui).not.toMatch(/pointermove|touchmove|setInterval/);
  });
});

describe("AK-13.12 Pause", () => {
  it("AK-13.12: Knopf, Leertaste, Esc und von selbst bei Hintergrund, Fokusverlust und Drehen", () => {
    expect(fui).toContain('else if (istLeer(e) || e.key === "Escape") { e.preventDefault(); if (!e.repeat) pauseAn(); }');
    expect(fui).toContain('document.addEventListener("visibilitychange", onSichtbar)');
    expect(fui).toContain('window.addEventListener("blur", onBlur)');
    expect(fui).toContain("if (q !== quer) { quer = q; pauseAn(); }");
    expect(fui).toContain('blase("Ich warte auf dich.")');
    expect(fui).toContain('data-fl="weiter">Weiter fahren</button>');
    expect(fui).toContain('data-fl="fertig">Fertig für heute</button>');
  });
  it("AK-13.12: die Leertaste löst in der Pause keinen Knopf zusätzlich aus", () => {
    expect(fui).toContain("e.preventDefault(); e.stopPropagation(); if (!e.repeat) pauseAus();");
    expect(fui).toContain('document.addEventListener("keyup", onKeyUp, true)');
  });
});

describe("AK-13.16 Bedienhilfen", () => {
  it("AK-13.16: Vorlesebereich höflich mit «Abschnitt n von m» und Plitschs Sätzen", () => {
    expect(fui).toContain('class="sr-only" aria-live="polite"');
    expect(fui).toContain("sag(`Abschnitt 1 von ${f.abschnitte}`, false)");
    expect(fui).toContain("`Abschnitt ${n} von ${f.abschnitte}`");
  });
  it("AK-13.16: Ziffern 1 bis 3 wählen beim Zählen; Fokus auf dem Hauptknopf, nach dem Fenster zurück aufs Spielfeld", () => {
    expect(fui).toContain("/^[1-3]$/.test(e.key)");
    expect(fui).toContain('\'[data-fl="los"]\'');
    expect(fui).toContain('\'[data-fl="weiter"]\'');
    expect(fui).toContain("function fensterZu() { ov.hidden = true; ov.innerHTML = \"\"; feld.focus(); }");
  });
  it("AK-13.16: Sätze im Fluss 3 s sichtbar, Schrift mindestens 18 px, Schrift der App statt eines festen Namens (UX M4, N7)", () => {
    expect(U.SATZ_S).toBeGreaterThanOrEqual(3);
    expect(U.SATZ_PX).toBeGreaterThanOrEqual(18);
    expect(fui).toContain("satzZeit = SATZ_S;");
    expect(fui).toContain("Math.max(SATZ_PX, Math.round(W * 0.04))");
    expect(fui).not.toContain("Trebuchet");
  });
  it("AK-13.15: bei weniger Bewegung kein Drehen, kein springender Fisch, stilles Wasser", () => {
    // Zusammenstoss: Rückstoss und Drehung nur ohne «weniger Bewegung» (Kurven in otterPose, siehe AK-13.9-Tests)
    expect(U.otterPose(5.1, null, null, true, { t0: 5, dir: 1 }).rueck).toBe(0);
    expect(fui).toContain("if (weniger || !stoss || stoss.reihe !== i) return 0;");
    expect(fui).toContain("if (!weniger) sprung = 0;");
    expect(fui).toContain("const scroll = weniger ? 0 :");
  });
});

describe("AK-13.15 Spielfeld in jedem Browser sichtbar (Meldung von Michael zur Vorschau, 1. Dezember 2026)", () => {
  it("AK-13.15: die Grösse kommt aus dem Feld in px, mit Rückfall im nächsten Bild, nach den Schriften und in der Schleife", () => {
    expect(fui).toContain("const FH = feld.clientHeight, FW = feld.clientWidth;");
    expect(fui).toContain('wasser.style.width = nW + "px"');
    expect(fui).toContain('wasser.style.height = nH + "px"');
    expect(fui).toContain("requestAnimationFrame(() => { if (laufend) masse(); });");
    expect(fui).toContain("document.fonts?.ready?.then(");
    expect(fui).toContain("if (!W || !H) masse();");
    expect(fui).toContain("ro?.observe(feld);");
  });
});

describe("AK-13.7 Vorlauf im Bild (Tester G4)", () => {
  // Ticket 38: Grenze 2,5 s statt 3 s, alle 9 Werte (Tier × Stufe, eigene Tabelle) (T-38.5.8)
  it("AK-13.7: auf jeder Stufe, auch «flott», ist ein Hindernis mindestens 3 s vor Plitsch im Bild zu sehen, abgelöst durch AK-38.5 (Ticket #38): mindestens 2,5 s", () => {
    for (const sicht of [3.8, 3.55, 3.3, 3.3, 3.15, 3.0, 2.8, 2.65, 2.5]) {
      for (const [W, H] of [[600, 800], [370, 700], [300, 400], [820, 1100]]) {
        const yP = H * 0.74, s = W * 0.085;
        // flachstes Hindernis: Ast mit halber Höhe 0,38 s
        expect(U.sichtbarVorher(sicht, yP, s * 0.38)).toBeGreaterThanOrEqual(2.5);
        expect(U.sichtbarVorher(sicht, yP, s * 0.38)).toBeGreaterThanOrEqual(sicht);
        // bei vor = Sichtzeit liegt die Mitte am oberen Rand, gezeichnet wird schon vorher (gleitet herein)
        expect(U.reiheY(sicht, sicht, yP)).toBeCloseTo(0, 9);
        expect(U.reiheY(0, sicht, yP)).toBeCloseTo(yP, 9);
        expect(U.zeichenVorlauf(sicht, yP, s * 1.4)).toBeGreaterThan(sicht);
        expect(U.reiheY(U.zeichenVorlauf(sicht, yP, s * 1.4), sicht, yP)).toBeCloseTo(-s * 1.4, 6);
      }
    }
  });
});

describe("Testmodus der Flussfahrt nur über …/#fluss (Abnahme von Michael mit Auflage, Dezember 2026)", () => {
  it("auf der Startseite gibt es keinen Testknopf, auf keinem Host; für das Kind kommt die Fahrt nur über das Belohnungssystem", () => {
    expect(ui).not.toMatch(/flussTest"|Flussfahrt testen|vorschau-test/);
    expect(ui).not.toMatch(/istVorschau|VORSCHAU|location\.hostname/);
    expect(fui).not.toMatch(/location\.hostname/);
    const home = ui.slice(ui.indexOf("function homeHtml"), ui.indexOf("function playHtml"));
    expect(home).not.toMatch(/Test/);
    // seit Ticket 20 steht das Markup der Startseite in start.ts
    expect(start).not.toMatch(/Test|flussTest|data-act="fluss(Test|test)/);
  });
  it("#fluss startet den Testmodus auf jedem Host, auch auf goerks.github.io (keine Bedingung an den Hostnamen)", () => {
    expect(ui).toContain('if (h === "fluss" && flussTestOeffnen())');
    const o = ui.slice(ui.indexOf("function flussTestOeffnen"), ui.indexOf("  function render() {"));
    expect(o).toContain("S.flussTest = true; S.screen = \"fluss\";");
    expect(o).not.toMatch(/return false|hostname|if \(/);
  });
  // Ticket 38: «Los» merkt die Wahl im Test nur im Arbeitsspeicher (S.testTempo), sonst gleich (T-38.17.2)
  it("der Testmodus bucht nichts: kein Speichern, kein Futter, keine Zähler, keine Merker; immer 5 Abschnitte (onStart nach AK-38.17, Ticket #38)", () => {
    const t = ui.slice(ui.indexOf("function flussTestStarten"), ui.indexOf("function flussTestOeffnen"));
    expect(t).not.toMatch(/save\(|Store\.|S\.futter\s*=|S\.fluss\s*=|S\.hinweise/);
    expect(t).toContain("futter: 5");
    expect(t).toContain("onStart: (t) => { S.testTempo = t; }");
    expect(t).toContain("onEnde: () => {}, onGezaehlt: () => {}");
    expect(t).toContain('wiederText: "Nochmals fahren (Test)"');
    expect(fui).toContain("Testfahrt: nichts wird gespeichert");
  });
});

describe("AK-13.15 Plitsch bewegt sich natürlich (Rückmeldung von Michael, 1. Dezember 2026)", () => {
  const zeiten = Array.from({ length: 2001 }, (_, i) => i * 0.013);
  it("AK-13.15 Plitsch bewegt sich natürlich: Schwimmen schaukelt sanft und ruhig, alles in Grenzen", () => {
    for (const t of zeiten) {
      const p = U.otterPose(t, null, null, false);
      expect(Math.abs(p.neigung)).toBeLessThanOrEqual(U.SCHAUKEL_GRAD + 1e-9);
      expect(Math.abs(p.schwanz)).toBeLessThanOrEqual(U.SCHWANZ_GRAD + 1e-9);
      expect(Math.abs(p.pfote)).toBeLessThanOrEqual(1);
      expect(Math.abs(p.auf)).toBeLessThanOrEqual(0.05);
      expect(p.kopf).toBe(0); expect(p.maul).toBe(0);
    }
    // es bewegt sich wirklich, ruhig: Schaukeln zwischen 0,5 und 0,8 Hz
    expect(U.SCHAUKEL_HZ).toBeGreaterThanOrEqual(0.5); expect(U.SCHAUKEL_HZ).toBeLessThanOrEqual(0.8);
    const n = zeiten.map((t) => U.otterPose(t, null, null, false).neigung);
    expect(Math.max(...n) - Math.min(...n)).toBeGreaterThan(4);
    // Schwanz phasenversetzt zur Neigung
    expect(Math.sign(U.otterPose(0, null, null, false).schwanz)).not.toBe(0);
    expect(U.otterPose(0, null, null, false).neigung).toBeCloseTo(0, 9);
  });
  it("AK-13.15 Plitsch bewegt sich natürlich: Spurwechsel neigt in die Fahrtrichtung, Schwanz gegengleich, nach ≤ 0,5 s wieder aufrecht", () => {
    for (const t0 of [1, 7.3, 42.05]) for (const dir of [-1, 1] as const) {
      const ohne = (t: number) => U.otterPose(t, null, null, false);
      const mit = (t: number) => U.otterPose(t, { t0, dir }, null, false);
      const extra = (t: number) => mit(t).neigung - ohne(t).neigung;
      const spitze = extra(t0 + 0.08);
      expect(Math.sign(spitze)).toBe(dir);
      expect(Math.abs(spitze)).toBeGreaterThanOrEqual(10);
      expect(Math.abs(spitze)).toBeLessThanOrEqual(15);
      expect(Math.sign(mit(t0 + 0.13).schwanz - ohne(t0 + 0.13).schwanz)).toBe(-dir);
      for (let d = 0; d <= 1; d += 0.01) {
        expect(Math.abs(mit(t0 + d).neigung)).toBeLessThanOrEqual(15 + 1e-9);
        // kleines Nachschwingen höchstens 2°
        if (d > 0.08) expect(-dir * extra(t0 + d)).toBeLessThanOrEqual(2);
        if (d >= 0.5) { expect(extra(t0 + d)).toBeCloseTo(0, 9); expect(mit(t0 + d).schwanz).toBeCloseTo(ohne(t0 + d).schwanz, 9); }
      }
      // vor dem Wechsel: nichts
      expect(extra(t0 - 0.1)).toBeCloseTo(0, 9);
    }
    expect(U.WECHSEL_S).toBeLessThanOrEqual(0.4);
  });
  it("AK-13.15 Plitsch bewegt sich natürlich: Zuschnappen öffnet und schliesst das Maul innerhalb von 0,35 s, Kopf ruckt nach vorn", () => {
    const b = 12.4;
    const m = (d: number) => U.otterPose(b + d, null, b, false);
    expect(m(-0.01).maul).toBe(0);
    expect(m(U.BISS_S / 2).maul).toBeCloseTo(1, 6);
    expect(m(U.BISS_S / 2).kopf).toBeGreaterThan(0.9);
    for (let d = 0; d <= 1; d += 0.005) { expect(m(d).maul).toBeGreaterThanOrEqual(0); expect(m(d).maul).toBeLessThanOrEqual(1); if (d >= 0.35) { expect(m(d).maul).toBe(0); expect(m(d).kopf).toBe(0); } }
    expect(U.BISS_S).toBeLessThanOrEqual(0.35);
  });
  it("AK-13.15 Plitsch bewegt sich natürlich: bei weniger Bewegung kein Schaukeln, keine Neigung; der Biss als kurzes Standbild", () => {
    for (const t of zeiten) {
      const p = U.otterPose(t, { t0: 3, dir: 1 }, null, true);
      expect([p.neigung, p.schwanz, p.pfote, p.auf, p.kopf, p.maul]).toEqual([0, 0, 0, 0, 0, 0]);
    }
    expect(U.otterPose(5.1, null, 5, true).maul).toBe(1);
    expect(U.otterPose(5 + U.BISS_STILL_S + 0.01, null, 5, true).maul).toBe(0);
    expect(U.BISS_STILL_S).toBeLessThanOrEqual(0.25);
  });
  it("AK-13.15 Plitsch bewegt sich natürlich: deterministisch, nur Spielzeit (steht in der Pause, unabhängig von der Bildrate)", () => {
    for (const t of [0, 0.5, 3.21, 77.7]) expect(U.otterPose(t, { t0: 3.1, dir: -1 }, 3.15, false)).toEqual(U.otterPose(t, { t0: 3.1, dir: -1 }, 3.15, false));
    expect(fui).toContain("const pose = otterPose(f.t, wechsel, biss ? biss.t0 : null, weniger, stoss);");
    expect(fui).toContain("if (f.spur !== vor) wechsel = { t0: f.t, dir };");
    expect(fui).toContain('else if (e.art === "fisch")');
    // beim Fangen kein Zähler und keine Zahl
    const sn = fui.slice(fui.indexOf("function schnappen("), fui.indexOf("function zeichne()"));
    expect(sn).not.toMatch(/fillText|entdeckt|gefangen\.length/);
  });
});

describe("AK-13.9 und AK-13.15 Zusammenstoss: sanfter Rückstoss statt Drehen (Rückmeldung von Michael, 1. Dezember 2026)", () => {
  const ohne = (t: number) => U.otterPose(t, null, null, false);
  it("AK-13.9: Rückstoss nach hinten und Drehung begrenzt, nach ≤ 0,7 s wieder bei 0", () => {
    for (const t0 of [2, 31.7]) for (const dir of [-1, 1] as const) {
      const p = (d: number) => U.otterPose(t0 + d, null, null, false, { t0, dir });
      expect(p(-0.01).rueck).toBe(0); expect(p(-0.01).dreh).toBe(0);
      const spitze = p(U.STOSS_AN_S);
      expect(spitze.rueck).toBeGreaterThanOrEqual(0.06); expect(spitze.rueck).toBeLessThanOrEqual(0.1);
      expect(Math.sign(spitze.dreh)).toBe(dir); expect(Math.abs(spitze.dreh)).toBeLessThanOrEqual(20);
      for (let d = 0; d <= 1.2; d += 0.005) {
        const q = p(d);
        expect(q.rueck).toBeGreaterThanOrEqual(0); expect(q.rueck).toBeLessThanOrEqual(0.1 + 1e-12);
        expect(Math.abs(q.dreh)).toBeLessThanOrEqual(20 + 1e-9);
        if (d >= 0.7) { expect(q.rueck).toBe(0); expect(q.dreh).toBe(0); }
        // Schwimmen und Wechsel bleiben unberührt
        expect(q.neigung).toBeCloseTo(ohne(t0 + d).neigung, 12);
      }
      // weg in ≤ 0,15 s, dann gedämpft zurück (monoton fallend)
      for (let d = U.STOSS_AN_S; d < U.STOSS_S; d += 0.01) expect(p(d + 0.01).rueck).toBeLessThanOrEqual(p(d).rueck + 1e-12);
    }
    expect(U.STOSS_AN_S).toBeLessThanOrEqual(0.15); expect(U.STOSS_S).toBeLessThanOrEqual(0.7);
  });
  it("AK-13.15: Augen nur im Zeitfenster zugekniffen (0,4 s)", () => {
    const p = (d: number) => U.otterPose(10 + d, null, null, false, { t0: 10, dir: 1 });
    expect(p(-0.01).augenZu).toBe(false);
    expect(p(0).augenZu).toBe(true); expect(p(0.39).augenZu).toBe(true);
    expect(p(U.AUGEN_ZU_S).augenZu).toBe(false); expect(p(2).augenZu).toBe(false);
    expect(ohne(10.1).augenZu).toBe(false);
  });
  it("AK-13.15: weniger Bewegung: kein Versatz, keine Drehung; Augen zu als kurzes Standbild", () => {
    for (let k = -10; k <= 100; k++) {
      const d = k / 100;
      const q = U.otterPose(4 + d, null, null, true, { t0: 4, dir: -1 });
      expect(q.rueck).toBe(0); expect(q.dreh).toBe(0); expect(q.neigung).toBe(0);
      const ds = 4 + d - 4; // gleiche Rechnung wie in otterPose (Gleitkomma)
      expect(q.augenZu).toBe(ds >= 0 && ds < U.STOSS_STILL_S);
    }
    expect(fui).toContain("const dauer = weniger ? STOSS_STILL_S : SPRITZ_S;");
  });
  it("AK-13.9: deterministisch, Spielzeit-basiert; Drehrichtung aus der Reihe, kein volles Drehen mehr, kein Wackeln des Bildschirms", () => {
    expect(U.otterPose(3.3, { t0: 3, dir: 1 }, 3.1, false, { t0: 3.2, dir: -1 })).toEqual(U.otterPose(3.3, { t0: 3, dir: 1 }, 3.1, false, { t0: 3.2, dir: -1 }));
    expect(fui).toContain("stoss = { t0: e.t, dir: e.reihe % 2 ? 1 : -1, reihe: e.reihe, spur: f.spur };");
    expect(fui).not.toMatch(/\bspin\b|Math\.PI \* 2 :/);
    expect(fui).toContain("sag(ZUSAMMENSTOSS[stossNr++ % 3]);");
    expect(fui).toContain("hindernis(c, reihe.art[k], spurX(sp) + wackeln(i), y, s)");
    // nur das Hindernis wackelt, nicht die Seite
    expect(fui).not.toMatch(/translate\([^)]*wackel|style\.transform/);
  });
});

describe("Testmodus: «Noch 5 Aufgaben» startet das zuletzt geübte Spiel (Architekt)", () => {
  it("der Testmodus übernimmt das Spiel der laufenden oder letzten Einheit, sonst die offene Fahrt", () => {
    const t = ui.slice(ui.indexOf("function flussTestOeffnen"), ui.indexOf("  function render() {"));
    expect(t).toContain("S.flussSpiel = S.session ? S.session.type : S.fluss.offen || S.flussSpiel;");
    expect(ui).toContain("onAufgaben: () => { raus(); startSession(S.flussSpiel); render(); }");
  });
});
