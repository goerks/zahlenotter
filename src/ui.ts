/* Zahlenotter – Oberfläche (aus dem Prototyp übernommen, Verhalten unverändert).
   TODO: schrittweise typisieren und in Bausteine aufteilen. */
// @ts-nocheck
import * as ZO from "./logic";
import * as QR from "./qr";
import * as P from "./progress";
import * as Store from "./storage";
import * as Pfad from "./pfad";
import * as Copy from "./copy";
import * as Fluss from "./fluss-ui";
import * as Muschel from "./muschel-ui";
import * as Otter from "./otterspiele";
import * as Start from "./start";
import { esc } from "./start";
import { ANSICHT } from "./spielansicht";
import { feldSenkrecht } from "./navigation";
import { spielName, PFAD_SPIELE, NEUESTER_STAND } from "./spiele";
import { leisteHtml, bereichFuer, rollWeg } from "./leiste";
import "./style.css";

(function () {
  const $app = document.getElementById("app");
  const STAGES = Start.GESCHENK_STUFEN;
  const GIFTS = Start.GESCHENKE;
  const ERR_LABEL = {
    zehner: ["Zehnerfehler", "Ziffern stimmen, aber die Zehnerstelle ist um 1, 2 … verschoben (z. B. 17 statt 27). Typisch beim Zehnerübergang."],
    knapp: ["Knapp daneben", "Das Ergebnis ist um genau 1 falsch. Meist ein Zählfehler."],
    dreher: ["Zahlendreher", "Ziffern vertauscht (z. B. 61 statt 16)."],
    andere: ["Andere Fehler", "Kein erkennbares Muster, zum Beispiel falsche Rechenart."],
    // Ticket 36 (Text der Pädagogin, 24.12.2026)
    doppelt: ["Doppelt", "Im Otter-Sudoku steht ein Zeichen in einer Zeile, Spalte oder einem Kästchen zweimal. Gezählt werden nur echte Doppel, keine Folgefehler."],
  };

  // Ein Wert je Aufgabentyp (Mauer, Reihe, Puzzle): die Liste der Typen steht nur in logic.ts (ZO.TYPEN).
  const proTyp = (f) => Object.fromEntries(ZO.TYPEN.map((t) => [t, f(t)]));
  const S = {
    screen: "home", game: proTyp(Store.emptyGame), adaptive: true, fish: 0,
    stats: Store.emptyStats(), pfadType: "M", pfadMsg: "", offerDue: false, angebot: false, eltSel: proTyp(() => ""), eltMsg: "", copied: null, toast: "", copyFail: "",
    session: null, tasks: [], active: null, hintCell: null, msg: "", mood: "happy", overlay: null,
    sheet: null, sheetType: "M", sheetLevel: 2, showSol: false, codeInput: "", codeError: "", baseUrl: "", checkResult: null, confirmReset: false,
    // Flussfahrt (Ticket 13): Futterkorb, Zähler, Merker; flussWahl = Antwort im Kasten der Abschlussübersicht
    futter: 0, fluss: Store.emptyFluss(), hinweise: Store.emptyHinweise(), flussWahl: null, flussSpiel: "M", korbSatz: false,
    // Satz «Neu: das Hunderter-Puzzle!» (Ticket 17): steht gerade auf der Startseite (leer = nein)
    neuSatz: "",
    // Hilfe oder Werkzeug eben benutzt (Ticket 18, Nachbesserung): gilt nur für das nächste Zeichnen des Bretts
    brettFrisch: false,
    // Testmodus der Flussfahrt, nur über die Adresse …/#fluss (für Michael, kein Knopf für das Kind): nichts wird gebucht
    // Ticket 38: im Testmodus die letzte Wahl im Test (nur Arbeitsspeicher, nie gespeichert); leer = noch keine
    flussTest: false, testTempo: "",
    // Nach dem Lösen, bevor das Fenster kommt (Ticket 31, Zauberquadrat: die Linien leuchten); null = nein. Hält das Fenster bereit.
    leuchten: null,
    // Muschelsuche (Ticket 39): Zähler der Elternseite; Fenster «Otter-Spiel» auf der Startseite; Testmodus nur über …/#muscheln;
    // fester Seed nur für Tests (Option, nie aus der Adresse)
    muschel: Store.emptyMuschel(), otterFenster: false, muschelTest: false, muschelSeed: null,
    // Zeichenwahl des Kindes je Spiel (Ticket 36, Otter-Sudoku: Formen oder Otter-Bilder); leer = erster Wert im Register
    anzeige: {},
  };

  function load() {
    const st = Store.load();
    S.adaptive = st.adaptive; S.fish = st.fish; S.stats = st.stats; S.baseUrl = st.baseUrl;
    S.game = proTyp((t) => st[t]);
    S.futter = st.futter; S.fluss = st.fluss; S.muschel = st.muschel; S.hinweise = st.hinweise; S.anzeige = st.anzeige;
  }
  // Gespeichert wird nur über zustandAus (Speicher Version 3, mit Futterkorb und Flussfahrt).
  function save() {
    Store.save(Store.zustandAus(S));
  }
  // Jeder verdiente Fisch zählt bei den gesammelten Fischen und im Futterkorb.
  function verdienen(n) {
    const v = Store.fischeVerdienen({ fish: S.fish, futter: S.futter }, n);
    S.fish = v.fish; S.futter = v.futter;
  }
  const wenigerBewegung = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // Ticket 38: vorgewähltes Tier (letzte Wahl, sonst Otter, bei weniger Bewegung Schildkröte, höchstens die Grenze der Eltern)
  const tierVorwahl = (kind, hoechst) => Store.tierVorwahl(kind, hoechst, wenigerBewegung());

  const fmt = (d) => (d < 0 ? "−" : "+") + Math.abs(d);
  const stageOf = (f) => STAGES.reduce((s, th, i) => (f >= th ? i : s), 0);

  // ---------- Grafiken ----------
  function otter(mood, stage, size) {
    const brown = "#8A5A3B", belly = "#EBD6B5", dark = "#2B1E17";
    const eyes = mood === "cheer"
      ? `<path d="M70 80 Q78 68 86 80" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M114 80 Q122 68 130 80" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : `<circle cx="78" cy="78" r="7" fill="${dark}"/><circle cx="122" cy="78" r="7" fill="${dark}"/><circle cx="${mood === "think" ? 80 : 80}" cy="${mood === "think" ? 74 : 75}" r="2.4" fill="#fff"/><circle cx="${mood === "think" ? 124 : 124}" cy="${mood === "think" ? 74 : 75}" r="2.4" fill="#fff"/>`;
    const brow = mood === "think" ? `<path d="M112 63 L132 58" stroke="${dark}" stroke-width="3.5" stroke-linecap="round"/>` : mood === "oops" ? `<path d="M67 68 L88 61 M112 61 L133 68" stroke="${dark}" stroke-width="3.5" stroke-linecap="round"/>` : "";
    const mouth = mood === "cheer"
      ? `<path d="M84 104 Q100 130 116 104 Z" fill="#7A2E2E"/><path d="M92 117 Q100 124 108 117" fill="#E8767A"/>`
      : mood === "think" ? `<path d="M92 111 Q100 107 108 111" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : mood === "oops" ? `<path d="M90 113 Q100 106 110 113" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `<path d="M88 106 Q100 119 112 106" stroke="${dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    const arms = mood === "cheer"
      ? `<ellipse cx="46" cy="112" rx="13" ry="24" fill="${brown}" transform="rotate(-25 46 112)"/><ellipse cx="154" cy="112" rx="13" ry="24" fill="${brown}" transform="rotate(25 154 112)"/>`
      : `<ellipse cx="58" cy="150" rx="13" ry="22" fill="${brown}" transform="rotate(12 58 150)"/><ellipse cx="142" cy="150" rx="13" ry="22" fill="${brown}" transform="rotate(-12 142 150)"/>`;
    const scarf = stage >= 1 ? `<path d="M60 124 Q100 146 140 124 L138 138 Q100 160 62 138Z" fill="var(--schal)"/><path d="M122 140 L134 172 L146 166 L136 138Z" fill="var(--schal)"/><path d="M80 134 L84 146 M96 140 L100 152 M112 140 L116 152" stroke="var(--schal-streifen)" stroke-width="3" opacity=".7"/>` : "";
    const glasses = stage >= 2 ? `<g fill="rgba(255,255,255,.35)" stroke="#23355B" stroke-width="4"><circle cx="78" cy="78" r="15"/><circle cx="122" cy="78" r="15"/></g><path d="M93 78 H107" stroke="#23355B" stroke-width="4"/>` : "";
    const crown = stage >= 3 ? `<path d="M70 46 L76 22 L90 38 L100 16 L110 38 L124 22 L130 46Z" fill="#F4B942" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="30" r="3.5" fill="#E4572E"/>` : "";
    return `<svg class="otter" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M150 170 Q196 170 190 130 Q186 156 150 154Z" fill="${brown}"/>
      <ellipse cx="100" cy="150" rx="52" ry="44" fill="${brown}"/>
      <ellipse cx="100" cy="158" rx="32" ry="30" fill="${belly}"/>
      ${arms}
      <circle cx="58" cy="52" r="13" fill="${brown}"/><circle cx="142" cy="52" r="13" fill="${brown}"/>
      <circle cx="58" cy="52" r="6" fill="${belly}"/><circle cx="142" cy="52" r="6" fill="${belly}"/>
      <circle cx="100" cy="86" r="48" fill="${brown}"/>
      <ellipse cx="100" cy="102" rx="30" ry="22" fill="${belly}"/>
      <ellipse cx="100" cy="94" rx="10" ry="7" fill="${dark}"/>
      <path d="M62 100 H44 M62 106 L46 114 M138 100 H156 M138 106 L154 114" stroke="${dark}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      ${eyes}${brow}${mouth}${scarf}${glasses}${crown}</svg>`;
  }
  const fishIcon = (s) => `<svg width="${s || 22}" height="${s || 22}" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16 Q14 3 24 14 L30 8 V24 L24 18 Q14 29 3 16Z" fill="var(--sammelfisch)"/><circle cx="9" cy="14" r="1.8" fill="#fff"/></svg>`;
  const starIcon = (on) => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="${on ? "#F4B942" : "#E3E7EF"}" stroke="${on ? "#C98A12" : "#C9CFDB"}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  const copyIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const checkIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
  const backIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const bulb = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1 1.2 1 2.1h5c0-.9.3-1.5 1-2.1A6 6 0 0 0 12 3z"/></svg>';

  const arcIcon = '<svg viewBox="0 0 32 20" width="28" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M3 18 Q9 2 16 18"/><path d="M16 18 Q23 2 29 18"/></svg>';
  const eqIcon = '<svg viewBox="0 0 28 22" width="26" height="20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="8" y="2" width="12" height="8" rx="2"/><rect x="2" y="12" width="12" height="8" rx="2"/><rect x="14" y="12" width="12" height="8" rx="2"/></svg>';
  const pfeilIcon = '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h14M13 4l4 4-4 4"/><path d="M22 10v14M18 20l4 4 4-4"/></svg>';
  const costBadge = (cost) => `<span class="badge${cost ? " cost" : ""}">${cost ? "1 Hilfepunkt" : "gratis"}</span>`;

  // ---------- Bretter ----------
  // Spiele über die Schnittstelle (Ticket 18, zuerst der Otter-Kiosk): je Weiche ein Eingang vor dem bisherigen Zweig
  const ansicht = (type) => ANSICHT[type] || null;
  const brettZustand = (ti) => ({ aktiv: S.active && S.active.t === ti ? S.active.i : null, hinweis: S.hintCell && S.hintCell.t === ti ? S.hintCell.i : null, leuchten: !!S.leuchten, frisch: S.brettFrisch });
  function cellHtml(t, ti, i, o) {
    let cls = "cell", txt = "", interactive = false;
    if (!o.static && t.eq) { if (t.eq.known.includes(i)) cls += " eqk"; if (t.eq.cell === i) cls += " eqt"; }
    if (t.given[i]) { cls += " given"; txt = t.sol[i]; }
    else if (o.static) { cls += " blank"; if (o.sol) { cls += " sol"; txt = t.sol[i]; } }
    else {
      const st = t.st[i];
      cls += " blank" + (st === "ok" ? " ok" : st === "bad" ? " bad" : "");
      txt = t.val[i];
      interactive = st !== "ok";
      if (S.active && S.active.t === ti && S.active.i === i) cls += " active";
      if (S.hintCell && S.hintCell.t === ti && S.hintCell.i === i) cls += " hint";
    }
    // Puzzle: Beschriftung mit Lage zur gegebenen Zahl und Zustand (Ticket 17), sonst wie bisher «Feld n»
    const label = t.type === "H" && !o.static ? esc(ZO.zellLabel(t, i)) : null;
    return interactive
      ? `<button class="${cls}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${label || "Feld " + (i + 1)}">${esc(txt)}</button>`
      : label ? `<div class="${cls}" role="img" aria-label="${label}">${esc(txt)}</div>` : `<div class="${cls}">${esc(txt)}</div>`;
  }
  function mauerHtml(t, ti, o) {
    let h = '<div class="pyr">';
    for (let r = 0; r < t.n; r++) {
      h += '<div class="prow">';
      for (let i = 0; i <= r; i++) h += cellHtml(t, ti, ZO.mid(r, i), o);
      h += "</div>";
    }
    return h + "</div>";
  }
  function reiheHtml(t, ti, o) {
    let h = `<div class="rrow${o.static ? " st" : ""}">`;
    for (let i = 0; i < 8; i++) {
      let arc = "";
      if (i < 7 && !o.static) {
        const on = ZO.arcVisible(t, i);
        arc = `<span class="arc${on ? " on" : ""}"><b>${on ? fmt(t.diffs[i]) : ""}</b><svg viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M4 26 Q50 -10 96 26" vector-effect="non-scaling-stroke"/></svg></span>`;
      }
      h += `<div class="rc">${cellHtml(t, ti, i, o)}${arc}</div>`;
    }
    return h + "</div>";
  }
  // Hunderter-Puzzle (Ticket 17): Gitter mit so vielen Spalten und Zeilen wie der Umriss; leere Plätze unsichtbar.
  // Pfeil-Schildchen zwischen den Kästchen nur auf Anfrage, nie auf dem Blatt; der Abstand bleibt immer gleich.
  function puzzleHtml(t, ti, o) {
    const z = t.zellen;
    let h = `<div class="puzzle" style="--cols:${t.breite}" role="group" aria-label="Puzzleteil aus ${t.tafel.raum === 20 ? "dem Zwanzigerfeld" : "der Hundertertafel"}">`;
    for (let r = 0; r < t.hoehe; r++) for (let c = 0; c < t.breite; c++) {
      const i = z.findIndex((p) => p.r === r && p.c === c);
      h += i < 0 ? '<div class="leer" aria-hidden="true"></div>' : cellHtml(t, ti, i, o);
    }
    if (t.pfeileOn && !o.static) {
      for (const k of ZO.kanten(t)) {
        const p = z[k.a];
        h += k.richtung === "rechts"
          ? `<span class="pz-pfeil h" aria-hidden="true" style="left:calc(${p.c + 1} * (var(--cw) + var(--pz-gap)) - var(--pz-gap) / 2);top:calc(${p.r} * (var(--cw) + var(--pz-gap)) + var(--cw) / 2)"><span>→</span><span>+1</span></span>`
          : `<span class="pz-pfeil" aria-hidden="true" style="top:calc(${p.r + 1} * (var(--cw) + var(--pz-gap)) - var(--pz-gap) / 2);left:calc(${p.c} * (var(--cw) + var(--pz-gap)) + var(--cw) / 2)">↓ +10</span>`;
      }
    }
    return h + "</div>";
  }
  // Kleine Tafel im Fenster nach dem Lösen: das Teil an seinem Ort (Belohnung durch Einsicht)
  function tafelHtml(t) {
    const felder = ZO.tafelFelder(t).map((f) => `<span${f.imTeil ? ` class="teil${f.gegeben ? " gegeben" : ""}"` : ""}>${f.zahl}</span>`).join("");
    return `<div class="tafel" role="img" aria-label="${esc(ZO.tafelLabel(t))}">${felder}</div><p class="tafel-satz">So liegt dein Teil ${t.tafel.raum === 20 ? "im Zwanzigerfeld" : "in der Hundertertafel"}.</p>`;
  }
  // Freier Platz über dem Brett (Ticket 5, Variante B1): Mauer mit Rechnung, Puzzle mit Legende; der Platz bleibt
  // frei, damit das Brett nicht springt. Die Reihe hat keinen Platz.
  function platzHtml(t) {
    if (ansicht(t.type)) return ansicht(t.type).platz(t);
    if (t.type === "H") {
      const legende = t.pfeileOn ? '<div class="rechnung legende" role="status" aria-label="Nach rechts plus 1, nach unten plus 10">→ <span class="k">+1</span> ↓ <span class="k">+10</span></div>' : "";
      return `<div class="rechnung-platz">${legende}</div>`;
    }
    if (t.type !== "M") return "";
    let inner = "";
    if (t.eq) {
      const [a, op, b] = t.eq.eq.split(" ");
      inner = `<div class="rechnung" role="status" aria-label="Rechnung ${esc(t.eq.eq)}"><span class="k">${esc(a)}</span><span>${esc(op)}</span><span class="k">${esc(b)}</span><span>=</span><span class="q">?</span></div>`;
    }
    return `<div class="rechnung-platz">${inner}</div>`;
  }
  function helpBtnHtml(t) {
    if (ansicht(t.type)) return ansicht(t.type).werkzeugKnopf(t);
    if (t.type === "H") {
      return t.pfeileOn
        ? `<button class="btn alt on" data-act="pfeile" aria-pressed="true">${pfeilIcon}<span>Pfeile ausblenden</span></button>`
        : `<button class="btn alt" data-act="pfeile" aria-pressed="false">${pfeilIcon}<span>Pfeile zeigen</span>${costBadge(ZO.pfeileCost(t))}</button>`;
    }
    if (t.type === "R") {
      return t.arcsOn
        ? `<button class="btn alt on" data-act="arcs" aria-pressed="true">${arcIcon}<span>Bögen ausblenden</span></button>`
        : `<button class="btn alt" data-act="arcs" aria-pressed="false">${arcIcon}<span>Bögen zeigen</span>${costBadge(ZO.arcsCost(t))}</button>`;
    }
    if (t.eq) return `<button class="btn alt on" data-act="eq" aria-pressed="true">${eqIcon}<span>Rechnung ausblenden</span></button>`;
    const target = ZO.eqTarget(t, S.active ? S.active.i : null);
    return `<button class="btn alt" data-act="eq" aria-pressed="false">${eqIcon}<span>Rechnung zeigen</span>${target ? costBadge(ZO.eqCost(t, target.cell)) : ""}</button>`;
  }
  const BRETT = { M: mauerHtml, R: reiheHtml, H: puzzleHtml };
  const boardHtml = (t, ti, o) => (ansicht(t.type) ? ansicht(t.type).brett(t, ti, o || {}, brettZustand(ti)) : BRETT[t.type](t, ti, o || {}));
  const instruction = (t) =>
    ansicht(t.type) ? ansicht(t.type).auftrag(t)
    : t.type === "M"
      ? t.level === 1 ? "Zähle die zwei Steine unten zusammen – das ergibt den Stein darüber." : "Jeder Stein ist die Summe der zwei Steine darunter. Manchmal musst du abziehen!"
      : t.type === "H" ? (t.level === 1 ? "Ein Stück aus dem Zwanzigerfeld. Fülle die leeren Kästchen aus." : "Ein Stück aus der Hundertertafel. Fülle die leeren Kästchen aus.")
      : t.text;
  // Sätze, die im Puzzle «Kästchen» statt «Feld» sagen (Ticket 17); Mauer und Reihe wörtlich wie bisher
  const SAETZE_FELD = {
    leer: "Fülle erst alle leeren Felder aus, dann prüfe ich.", fast: "Fast! Die orangen Felder stimmen noch nicht.", knapp: " Ganz knapp daneben. Rechne nochmal nach.",
    tippen: "Trage die Zahlen von deinem Papierblatt ein. Tippe ein leeres Feld an.", blatt: "Tippe ein leeres Feld an und gib deine Zahl vom Papier ein.",
  };
  const SAETZE_KAESTCHEN = {
    leer: "Fülle erst alle leeren Kästchen aus, dann prüfe ich.", fast: "Fast! Die orangen Kästchen stimmen noch nicht.", knapp: " Ganz knapp daneben. Zähle nochmal nach.",
    tippen: "Trage die Zahlen von deinem Papierblatt ein. Tippe ein leeres Kästchen an.", blatt: "Tippe ein leeres Kästchen an und gib deine Zahl vom Papier ein.",
  };
  const saetze = (type) => (ansicht(type) ? ansicht(type).saetze : type === "H" ? SAETZE_KAESTCHEN : SAETZE_FELD);
  // Satz zu einem Schlüssel aus Vorprüfung oder Befund; Spiele über die Schnittstelle dürfen Zahlen der Aufgabe einsetzen (Ticket 19)
  const satzFuer = (t, key) => (ansicht(t.type) && ansicht(t.type).satz && ansicht(t.type).satz(t, key)) || saetze(t.type)[key];

  // Spiele ohne Schnittstelle, die im Querformat zweispaltig stehen (Ticket 33); die Reihe braucht die ganze Breite
  const QUER_ZWEISPALTIG = ["M", "H"];
  // Ziffernleiste (Ticket 33): gesperrt, solange ein Fenster offen ist; blasser, solange die Linien leuchten (antippbar)
  const leistenZustand = () => ({ gesperrt: !!(S.overlay || S.angebot || S.copyFail), ruhig: !!S.leuchten });
  // Ticket 36: eigene Tasten der Leiste (Otter-Sudoku: nur die Zeichen des Rätsels); null = Ziffern 1 … 9, 0 wie bisher
  const tastenFuer = (t) => (t && ansicht(t.type) && ansicht(t.type).tasten ? ansicht(t.type).tasten(t) : null);
  // Ticket 36: Darstellung, die das Kind gewählt hat (eine Quelle: S.anzeige). Nur im Spiel gesetzt, im Prüfmodus nie (dort Formen).
  const spielAnzeige = (t) => { t.anzeige = Store.anzeigeVon(S, t.type) || undefined; };

  // ---------- Bildschirme ----------
  // Startseite (Ticket 20): dünne Hülle um start.ts; hier wird nur der Satz gewählt und der Zustand übergeben.
  function homeHtml() {
    // Ticket 39 (UX-Nachtrag 2.): der Korb gilt für alle Otter-Spiele
    const gruss = S.korbSatz ? "Neu: mein Futterkorb! Die Fische darin esse ich bei den Otter-Spielen. Deine gesammelten Fische bleiben immer." : S.neuSatz || "Hallo! Ich bin Plitsch. Was wollen wir heute knobeln?";
    return Start.startHtml({
      fish: S.fish, futter: S.futter, fahrtOffen: !!S.fluss.offen, gruss,
      station: (id) => (ZO.STATIONS[id] && S.game[id] ? { nummer: Pfad.nummer(id, S.game[id].station), von: ZO.STATIONS[id].length, name: ZO.stationInfo(id, S.game[id].station).name } : null),
      plitsch: otter("happy", stageOf(S.fish), 104), fischBild: fishIcon(), korbBild: Fluss.korbIcon,
    }) + otterFensterHtml();
  }
  // Fenster «Otter-Spiel» über der Startseite (Ticket 39, UX-Nachtrag 1.): derselbe Inhalt wie der Kasten nach der Einheit
  function otterFensterHtml() {
    if (!S.otterFenster || !S.fluss.offen || S.futter <= 0) return "";
    return `<div class="overlay noprint otter-ov"><div class="modal wahlfenster" role="dialog" aria-modal="true" aria-label="Otter-Spiel" aria-describedby="otter-wahl-satz" tabindex="-1">${Otter.wahlKastenHtml({ futter: S.futter, zustand: "fragt", plitsch: otter("happy", stageOf(S.fish), 64), korbBild: Fluss.korbIcon, fenster: true })}</div></div>`;
  }

  function playHtml() {
    const t = S.tasks[0], se = S.session;
    spielAnzeige(t);
    // Ticket 36: HTML rechts im Auftrag (Zeichenwahl im Otter-Sudoku), gesperrt wie die Leiste, solange ein Fenster offen ist
    const zusatz = ansicht(t.type) && ansicht(t.type).bannerZusatz ? ansicht(t.type).bannerZusatz(t) : "";
    const dots = Array.from({ length: se.total }, (_, i) => `<span class="dot${i < se.stars.length ? " done" : i === se.stars.length ? " now" : ""}"></span>`).join("");
    let ov = "";
    if (S.overlay) {
      const o = S.overlay;
      ov = `<div class="overlay"><div class="modal"><div class="bounce">${otter("cheer", stageOf(S.fish), o.tafel ? 110 : 150)}</div>
        <h2>${["Gut gemacht!", "Super!", "Wow, fantastisch!"][o.stars - 1]}</h2>
        <div class="stars">${[1, 2, 3].map((n) => starIcon(n <= o.stars)).join("")}</div>
        <div class="chip">${fishIcon()} +${o.stars} Fische</div>
        ${o.tafel ? tafelHtml(t) : ""}
        ${o.rule ? `<p>Die Regel war: <b>${esc(o.rule)}</b></p>` : ""}
        ${o.zeile ? `<p>${o.zeile}</p>` : ""}
        ${o.note ? `<p class="chip" style="background:var(--green-l)">${esc(o.note)}</p>` : ""}
        ${o.gift ? `<p class="chip" style="background:#FFF3CF">Neues Geschenk: ${o.gift}!</p>` : ""}
        <div style="margin-top:14px"><button class="btn orange" data-act="continue">Weiter</button></div></div></div>`;
    }
    if (S.angebot) {
      ov = `<div class="overlay"><div class="modal">${otter("think", stageOf(S.fish), 150)}
        <h2>Das war knifflig!</h2><p style="margin:8px 0 14px">Magst du eine leichtere Aufgabe oder eine kleine Pause?</p>
        <div class="stack"><button class="btn" data-act="angebotEasy">Leichtere Aufgabe</button><button class="btn alt" data-act="angebotPause">Pause</button><button class="btn alt" data-act="angebotWeiter">Weiter so</button></div></div></div>`;
    }
    // Spiele über die Schnittstelle bekommen eine eigene Klasse (Ticket 18: iPad quer zweispaltig, siehe style.css).
    // Ticket 33 (Befund von Michael 16.12.2026, iPad quer ohne Scrollen): auch Mauer und Puzzle stehen quer zweispaltig.
    return `<div class="noprint${ansicht(t.type) ? " spiel-" + t.type.toLowerCase() : ""}${QUER_ZWEISPALTIG.includes(t.type) ? " spiel-" + t.type.toLowerCase() : ""}">
      <div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><div class="dots" aria-label="Fortschritt">${dots}</div><span class="chip">${fishIcon()} ${S.fish}</span></div>
      <div class="banner${zusatz ? " mit-zusatz" : ""}">${zusatz ? `<span>${esc(instruction(t))}</span><div class="banner-zusatz"${leistenZustand().gesperrt ? " inert" : ""}>${zusatz}</div>` : esc(instruction(t))}</div>
      <div class="stage${S.leuchten ? " leuchtet" : ""}">${platzHtml(t)}${boardHtml(t, 0)}${S.leuchten ? '<button class="leuchten-weiter" data-act="leuchtenWeiter" aria-label="Weiter"></button>' : ""}</div>
      <div class="coach">${otter(S.mood, stageOf(S.fish), 84)}<div class="bubble msg" role="status">${esc(S.msg)}</div></div>
      <div class="code-tag"><span>Aufgabe ${t.code} · ${esc(ZO.stationInfo(t.type, t.station).name)}</span>${copyBtn("task", t.code, "Code kopieren")}</div>
      ${leisteHtml(`${helpBtnHtml(t)}<button class="btn alt" data-act="hint">${bulb} Hilfe${ZO.hilfeKosten(t) != null ? costBadge(ZO.hilfeKosten(t)) : ""}</button><button class="btn orange" data-act="check">Prüfen</button>`, leistenZustand(), tastenFuer(t))}${ov}</div>`;
  }

  function flagIcon() {
    return '<svg class="flag" viewBox="0 0 40 44" aria-hidden="true"><path d="M8 4v38" stroke="#23355B" stroke-width="3" stroke-linecap="round"/><path d="M10 6h24v18H10z" fill="#fff" stroke="#23355B" stroke-width="2"/><path d="M10 6h8v6h-8zM26 6h8v6h-8zM18 12h8v6h-8zM10 18h8v6h-8zM26 18h8v6h-8z" fill="#23355B"/></svg>';
  }
  const abStern = '<svg class="stern" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.6L21 9l-5.4 4.2L17.6 20 12 16.2 6.4 20l2-6.8L3 9l6.8-.4z"/></svg>';
  function pfadHtml() {
    const type = S.pfadType, g = S.game[type], pl = Pfad.plaetze(type), rows = Pfad.zeilen(type), n = ZO.STATIONS[type].length;
    const mini = otter("happy", stageOf(S.fish), 54);
    const dots = pl.map((q) => {
      const st = Pfad.stationStatus(type, g, q.id);
      return `<button class="tdot ${st}" style="left:${q.x}%;top:${q.y}px" data-act="pfadStation" data-id="${q.id}" aria-label="${esc(Pfad.stationLabel(type, q.id, st))}">${st === "now" ? mini : Pfad.nummer(type, q.id)}</button>`;
    }).join("");
    // Klassen-Schilder aus Pfad.klassenLage (Ticket 31); eine leere Zeile bekommt die Pille «ab Klasse 2» (nicht antippbar)
    const klass = Pfad.klassenLage(type).map((k) => `<span class="klass" style="left:max(6px, calc(${k.x}% - 44px));top:${k.y - 76}px">Klasse ${k.klasse}</span>`
      + (k.leer && k.ab ? `<span class="ab-klasse" style="top:${k.y}px" role="img" aria-label="Klasse ${k.klasse}: Dieses Spiel beginnt ab Klasse ${k.ab}.">${abStern}<span aria-hidden="true">ab Klasse ${k.ab}</span></span>` : "")).join("");
    const lastRow = rows[2], flag = lastRow.length < Pfad.SLOT_X.length ? `<span class="flagpos" style="left:${Pfad.SLOT_X[lastRow.length]}%;top:${Pfad.ZEILE_Y[2]}px">${flagIcon()}</span>` : "";
    const info = ZO.stationInfo(type, g.station);
    return `<div class="noprint"><div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><h2>Dein Pfad: ${spielName(type)}</h2><span class="chip">${fishIcon()} ${S.fish}</span></div>
      <div class="board" style="height:${Pfad.BRETT_HOEHE}px"><svg class="river" viewBox="0 0 100 ${Pfad.BRETT_HOEHE}" preserveAspectRatio="none" aria-hidden="true"><path d="${Pfad.flussPfad(type)}" fill="none" stroke="var(--river)" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${Pfad.flussPfad(type)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${klass}${dots}${flag}</div>
      <div class="legend"><span><i class="lg done"></i>geschafft</span><span><i class="lg vor"></i>vorausgesetzt</span><span><i class="lg now"></i>jetzt</span><span><i class="lg todo"></i>kommt noch</span></div>
      <div class="banner">Jetzt: Station ${Pfad.nummer(type, g.station)} von ${n}. ${esc(info.name)}</div>
      ${S.pfadMsg ? `<div class="coach">${otter("think", stageOf(S.fish), 70)}<div class="bubble msg">${esc(S.pfadMsg)}</div></div>` : ""}
      <div class="tools"><button class="btn orange" data-act="pfadWeiter">Weiter üben</button></div></div>`;
  }

  // Kasten in der Abschlussübersicht (Ticket 13; seit Ticket 39 die Wahl der Otter-Spiele aus otterspiele.ts)
  function otterKastenHtml() {
    const zustand = S.futter <= 0 ? "leer" : S.flussWahl === "spaeter" ? "spaeter" : "fragt";
    return `<div class="flusskasten noprint">${Otter.wahlKastenHtml({ futter: S.futter, zustand, plitsch: otter("happy", stageOf(S.fish), 64), korbBild: Fluss.korbIcon })}</div>`;
  }
  function summaryHtml() {
    const se = S.session, tot = se.stars.reduce((a, b) => a + b, 0);
    const fragt = !S.flussWahl && S.futter > 0;
    return `<div class="noprint"><div class="panel" style="text-align:center"><div class="bounce">${otter("cheer", stageOf(S.fish), 170)}</div>
      <h1>Das war stark!</h1><p>Du hast ${se.total} Aufgaben geschafft und <b>${tot}</b> Fische gesammelt.</p>
      <div class="stars sm">${se.stars.map((s) => `<span class="mini" title="${s} von 3 Sternen">${[1, 2, 3].map((n) => starIcon(n <= s)).join("")}</span>`).join("")}</div>
      ${otterKastenHtml()}
      ${fragt ? "" : `<div class="row wrap" style="justify-content:center;margin-top:12px"><button class="btn" data-act="start" data-type="${se.type}">Noch 5 Aufgaben</button><button class="btn alt" data-act="go" data-to="home">Zur Startseite</button></div>`}</div></div>`;
  }

  function baseUrl() { return S.baseUrl || location.href.split("#")[0]; }
  // Kopieren-Knopf: zeigt nach dem Kopieren zwei Sekunden «Kopiert!» (Haken und Farbe, nicht nur Farbe)
  function copyBtn(kind, text, label) {
    const ok = S.copied === kind;
    return `<button class="copybtn${ok ? " ok" : ""}" data-act="copy" data-kind="${kind}" data-text="${esc(text)}">${ok ? checkIcon : copyIcon}<span>${ok ? "Kopiert!" : label}</span></button>`;
  }
  function codeCardHtml(sheet) {
    return `<div class="codecard noprint"><div class="codeinfo"><span class="lbl">Code dieses Blatts</span><span class="big">${esc(sheet.code)}</span></div>${copyBtn("code", sheet.code, "Code kopieren")}${copyBtn("addr", baseUrl(), "Adresse kopieren")}</div>`;
  }
  // Hinweis unten und Ersatz, wenn das Kopieren nicht klappt (Feld mit markiertem Text)
  function extrasHtml() {
    let h = "";
    if (S.toast) h += `<div class="toast noprint" role="status">${checkIcon}<span>${esc(S.toast)}</span></div>`;
    if (S.copyFail) h += `<div class="overlay noprint" role="dialog" aria-modal="true" aria-label="Kopieren ging nicht"><div class="modal" style="text-align:left"><h2>Kopieren ging nicht</h2><p style="margin:8px 0 12px">Dein Gerät erlaubt das Kopieren hier nicht. Tippe in das Feld und kopiere den Text von Hand.</p><input class="txt copyfield" data-copyfield readonly value="${esc(S.copyFail)}" aria-label="Text zum Kopieren"><div style="margin-top:14px;display:flex;justify-content:flex-end"><button class="btn" data-act="copyClose">Fertig</button></div></div></div>`;
    return h;
  }
  let copyTimer = null;
  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.className = "copyhelper";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function doCopy(kind, text) {
    const res = await Copy.copyText(text, { clipboard: typeof navigator !== "undefined" ? navigator.clipboard : null, legacy: legacyCopy });
    if (res === "fehler") { S.copyFail = text; S.copied = null; S.toast = ""; }
    else {
      S.copied = kind; S.toast = Copy.copiedMessage(kind, text);
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { S.copied = null; S.toast = ""; render(); }, 2000);
    }
    render();
  }
  // Anleitung auf dem Blatt je Typ; das Puzzle mit der Legende in Worten (keine Tafel, sie verriete die Lösung)
  function blattAnleitung(sheet) {
    if (ansicht(sheet.type)) return ansicht(sheet.type).blattAnleitung(sheet);
    if (sheet.type === "M") return '<p class="instr">Jeder Stein ist die Summe der zwei Steine darunter. Schreibe die fehlenden Zahlen in die leeren Steine.</p>';
    if (sheet.type === "H") return `<p class="instr">Jedes Teil ist ein Stück aus ${sheet.level === 1 ? "dem Zwanzigerfeld" : "der Hundertertafel"}. Schreibe die fehlenden Zahlen in die leeren Kästchen.</p><div class="blatt-legende"><span>→ 1 mehr</span><span>↓ 10 mehr</span></div>`;
    return '<p class="instr">Fülle die leeren Kästchen aus.</p>';
  }
  function sheetHtml(sheet, sol) {
    const name = spielName(sheet.type);
    const url = baseUrl() + "#" + sheet.code;
    let qr = "";
    try { qr = QR.svg(url); } catch (e) { qr = `<div>QR nicht möglich</div>`; }
    const tasks = sheet.tasks.map((t, i) => `<div><div class="tasknum">${i + 1})</div>${sheet.type === "R" ? `<div class="instr">${esc(t.text)}</div>` : ""}<div class="stage">${boardHtml(t, i, { static: true, sol })}</div></div>`).join("");
    return `<section class="sheet"><header><div><h2>Zahlenotter · ${name}</h2><div class="small">Stufe ${sheet.level} · Name: ______________________</div></div><div class="code">${sheet.code}</div></header>
      ${blattAnleitung(sheet)}
      <div class="tasks ${sheet.type.toLowerCase()}">${tasks}</div>
      <footer>${qr}<div><b>${ansicht(sheet.type) && ansicht(sheet.type).blattFussFuer ? ansicht(sheet.type).blattFussFuer(sheet) : ansicht(sheet.type) ? ansicht(sheet.type).blattFuss : "Fertig? Prüfe deine Zahlen!"}</b><br>Scanne den QR-Code oder gib den Code <b>${sheet.code}</b> in Zahlenotter ein.</div></footer></section>`;
  }

  function sheetsHtml() {
    const seg = (cur, key, vals) => `<div class="seg">${vals.map(([v, l]) => `<button class="pill${cur === v ? " on" : ""}" style="flex:0 0 auto;padding:0 18px" data-act="${key}" data-v="${v}">${l}</button>`).join("")}</div>`;
    return `<div class="noprint"><div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><h2>Papierblatt</h2><span></span></div>
      <div class="panel"><div class="grid2"><div><b>Übung</b>${seg(S.sheetType, "sheetType", [["M", "Mustermauer (4 Mauern)"], ["R", "Reihenpfad (6 Reihen)"], ["H", "Hunderter-Puzzle (8 Teile)"], ...Object.entries(ANSICHT).map(([id, a]) => [id, a.blattWahl])])}</div>
      <div><b>Stufe</b>${seg(S.sheetLevel, "sheetLevel", ZO.stufenVon(S.sheetType).map((l) => [l, "Stufe " + l]))}</div></div>
      <div class="row wrap" style="margin-top:14px"><button class="btn" data-act="genSheet">Neues Blatt erzeugen</button>
      ${S.sheet ? `<button class="btn alt" data-act="print">Drucken</button><button class="btn alt" data-act="toggleSol">${S.showSol ? "Lösung ausblenden" : "Lösung anzeigen (Eltern)"}</button><button class="btn orange" data-act="checkSheet">Am Tablet prüfen</button>` : ""}</div>
      <div style="margin-top:14px"><b class="small">Adresse der App für den QR-Code</b><input class="txt" data-bind="baseUrl" value="${esc(S.baseUrl)}" placeholder="${esc(location.href.split("#")[0])}"><div class="small muted">Leer lassen = aktuelle Adresse. Für gedruckte Blätter später die öffentliche Adresse eintragen (z. B. GitHub Pages).</div></div>
      ${S.printNote ? `<p class="small muted">${esc(S.printNote)}</p>` : ""}</div>${S.sheet ? codeCardHtml(S.sheet) : ""}</div>
      ${S.sheet ? sheetHtml(S.sheet, S.showSol) : '<div class="noprint panel muted">Erzeuge ein Blatt: Du siehst es genau so, wie es gedruckt wird. Jedes Blatt hat einen Code, mit dem die Lösung später am Tablet geprüft wird.</div>'}`;
  }

  function codeHtml() {
    return `<div class="noprint"><div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><h2>Blatt prüfen</h2><span></span></div>
      <div class="panel"><div class="row" style="align-items:flex-end">${otter("happy", stageOf(S.fish), 90)}<div style="flex:1"><p style="margin:0 0 8px">Tippe den Code vom Blatt ein (zum Beispiel <b>M2-K7P2Q</b>) oder scanne den QR-Code mit der Kamera.</p>
      <input class="txt" data-bind="code" value="${esc(S.codeInput)}" placeholder="Code vom Blatt" autocapitalize="characters" autocomplete="off" spellcheck="false"></div></div>
      ${S.codeError ? `<p style="color:#a55a12;font-weight:700">${esc(S.codeError)}</p>` : ""}
      <div style="margin-top:12px"><button class="btn orange" data-act="loadCode">Prüfen</button></div></div></div>`;
  }

  // Ticket 36: Tasten der aktiven Aufgabe im Prüfmodus (Otter-Sudoku: Zeichen der Station, immer Formen, weil t.anzeige fehlt)
  const pruefTasten = () => tastenFuer(S.sheet.tasks[S.active ? S.active.t : 0]);
  function checkHtml() {
    const sh = S.sheet, r = S.checkResult;
    const chips = r ? `<div class="resultchips">${r.map((x, i) => `<span class="rchip ${x}">Aufgabe ${i + 1}: ${x === "ok" ? "richtig" : x === "bad" ? "noch nicht ganz" : "offen"}</span>`).join("")}</div>` : "";
    return `<div class="noprint"><div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><h2>Blatt ${esc(sh.code)}</h2><span class="chip">${fishIcon()} ${S.fish}</span></div>
      <div class="banner">${saetze(sh.type).tippen}</div>
      ${sh.tasks.map((t, i) => `<div class="panel"><div class="tasknum">Aufgabe ${i + 1}</div>${sh.type === "R" ? `<div class="small muted" style="margin-bottom:6px">${esc(t.text)}</div>` : ""}<div class="stage" style="box-shadow:none;padding:6px 0">${boardHtml(t, i)}</div></div>`).join("")}
      ${chips}<div class="coach">${otter(S.mood, stageOf(S.fish), 84)}<div class="bubble msg" role="status">${esc(S.msg)}</div></div>
      ${leisteHtml('<button class="btn orange" data-act="checkAll">Alles prüfen</button>', leistenZustand(), pruefTasten())}</div>`;
  }

  function pfadZeile(type) {
    const g = S.game[type], sel = S.eltSel[type] || g.station, last5 = g.results.slice(-5);
    const stars = last5.length ? last5.map((x) => `<span class="mini" title="${x.stars} von 3 Sternen${x.revealed ? ", Feld aufgedeckt" : ""}">${[1, 2, 3].map((k) => starIcon(k <= x.stars)).join("")}</span>`).join(" ") : '<span class="small muted">Noch keine Aufgaben</span>';
    return `<div class="rowp"><div><b>${spielName(type)}: Station ${Pfad.nummer(type, g.station)} von ${ZO.STATIONS[type].length}</b><div class="small muted">${esc(ZO.stationInfo(type, g.station).name)}</div><div class="stars sm" style="justify-content:flex-start;margin:6px 0 0">${stars}</div></div>
      <div class="festlegen"><select class="txt" data-bind="station-${type}" aria-label="Station festlegen für ${spielName(type)}">${ZO.STATIONS[type].map((x, k) => `<option value="${x.id}"${x.id === sel ? " selected" : ""}>Station ${k + 1}: ${esc(x.name)}</option>`).join("")}</select>
      <button class="btn alt small holdbtn" data-hold-act="stationSet" data-type="${type}" aria-label="Station festlegen, 2 Sekunden gedrückt halten"><span>Festlegen (2 s halten)</span></button></div></div>`;
  }
  function fehlerTabelle() {
    const rows = [];
    for (const type of PFAD_SPIELE) {
      const by = {};
      S.game[type].results.forEach((x) => { const b = (by[x.station] = by[x.station] || { n: 0, zehner: 0, knapp: 0, dreher: 0, andere: 0, doppelt: 0 }); b.n++; for (const k of ["zehner", "knapp", "dreher", "andere", "doppelt"]) b[k] += (x.errs && x.errs[k]) || 0; });
      ZO.STATIONS[type].forEach((st, k) => { const b = by[st.id]; if (b) rows.push(`<tr><td>${spielName(type)} ${k + 1}</td><td>${b.n}</td><td>${b.zehner}</td><td>${b.knapp}</td><td>${b.dreher}</td><td>${b.andere}</td><td>${b.doppelt}</td></tr>`); });
    }
    if (!rows.length) return '<p class="small muted">Noch keine Aufgaben im neuen Pfad gelöst.</p>';
    return `<div style="overflow-x:auto"><table class="fe"><tr><th>Station</th><th>Aufgaben</th><th>Zehnerfehler</th><th>Knapp daneben</th><th>Zahlendreher</th><th>Andere</th><th>Doppelt</th></tr>${rows.join("")}</table></div>`;
  }
  // Kasten «Otter-Spiele» der Elternseite (Ticket 39): Kopf und Muschelsuche aus otterspiele.ts, dazwischen der Teil Flussfahrt
  // (seit Ticket 38 ebenfalls aus otterspiele.ts: Kennzahlen und «Höchstes Tempo»)
  function otterElternHtml() {
    return Otter.otterElternHtml({ futter: S.futter, flussGegessen: S.fluss.gegessen, muschel: S.muschel, flussTeil: Otter.flussElternTeil(S.fluss) });
  }
  // Schalter «Automatisch weiterkommen» (Ticket 20): ganzer Knopf, Zustand auch als Wort, mindestens 48 px
  function schalterHtml() {
    return `<div class="schalter-zeile"><button class="schalter" role="switch" aria-checked="${S.adaptive ? "true" : "false"}" aria-describedby="schalter-regel" data-act="adaptive"><span class="spur" aria-hidden="true"></span><span>Automatisch weiterkommen: <span class="zustand">${S.adaptive ? "an" : "aus"}</span></span></button><span class="small muted" id="schalter-regel">4 von 5 Aufgaben sicher = nächste Station</span></div>`;
  }
  const GELOEST = { M: "Mauern gelöst", R: "Reihen gelöst", H: "Puzzles gelöst" };
  for (const [id, a] of Object.entries(ANSICHT)) GELOEST[id] = a.geloest;
  function parentsHtml() {
    const e = S.stats.errors, totE = Object.values(e).reduce((a, b) => a + b, 0);
    const top = Object.entries(e).sort((a, b) => b[1] - a[1])[0];
    const tip = totE && top[1] ? (top[0] === "zehner" ? "Zehnerfehler häufen sich: Aufgaben mit Zehnerübergang in Ruhe üben, zum Beispiel in der Mustermauer die Stationen «Einmal über den Zehner rechnen» und «Über den Zehner rechnen». Hilfreich: erst die Zehner, dann die Einer rechnen." : top[0] === "dreher" ? "Zahlendreher: Zahlen beim Schreiben laut mitsprechen lassen." : top[0] === "knapp" ? "Knappe Fehler: Reihen mit dem Finger auf dem Zahlenstrahl abzählen." : top[0] === "doppelt" ? "Doppelte Zeichen im Otter-Sudoku: Vor dem Prüfen jede Zeile und Spalte mit dem Finger abfahren lassen und fragen: Steht ein Zeichen zweimal? Hilfe 2 zeigt, welche Zeichen dort schon stehen." : "Gemischte Fehler: Aufgaben langsamer und mit Hilfe 2 (Rechenweg) bearbeiten.") : "Noch keine Fehler erfasst.";
    return `<div class="noprint"><div class="topbar"><button class="btn alt small" data-act="go" data-to="home">${backIcon} Zurück</button><h2>Eltern</h2><span></span></div>
      <div class="panel"><div class="grid2">${PFAD_SPIELE.map((id) => `<div class="stat"><b>${S.stats.solved[id]}</b>${GELOEST[id]}</div>`).join("")}<div class="stat"><b>${S.fish}</b>Fische gesammelt</div><div class="stat"><b>${S.stats.hints}</b>Hilfen genutzt</div></div></div>
      <div class="panel"><h3>Fehlerarten</h3><p class="muted small">Die App merkt sich, was schiefgeht, nicht nur ob. Daraus ergibt sich, was als Nächstes geübt werden sollte.</p>
      ${Object.keys(ERR_LABEL).map((k) => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--line)"><div><b>${ERR_LABEL[k][0]}</b><div class="small muted">${ERR_LABEL[k][1]}</div></div><b style="font-size:24px">${e[k]}</b></div>`).join("")}
      <p><b>Empfehlung:</b> ${esc(tip)}</p></div>
      <div class="panel"><h3>Pfad</h3>${schalterHtml()}<p class="muted small">Hier siehst du, wo dein Kind steht. Das Kind kann Stationen wiederholen; weiter geht es über die Regel (4 von 5 Aufgaben sicher) oder über dich.</p>
      ${PFAD_SPIELE.map(pfadZeile).join("")}${S.eltMsg ? `<p class="small" style="color:var(--teal-d);font-weight:700">${esc(S.eltMsg)}</p>` : ""}
      <h3 style="margin-top:16px">Fehlerarten je Station</h3>${fehlerTabelle()}</div>
      ${otterElternHtml()}
      <div class="panel"><h3>Daten</h3><p class="small muted">Daten bleiben nur auf diesem Gerät (kein Konto, keine Übertragung).</p>
      ${S.confirmReset ? `<button class="btn orange small" data-act="reset2">Wirklich alles zurücksetzen</button> <button class="btn alt small" data-act="reset0">Abbrechen</button>` : `<button class="btn alt small" data-act="reset1">Fortschritt zurücksetzen</button>`}</div></div>`;
  }

  // ---------- Rendern ----------
  // Die Muschelsuche (Ticket 39) zeichnet ihren Bildschirm selbst (muschel-ui.ts), wie die Flussfahrt; ein eigener Regler.
  let muschelCtl = null;
  function muschelStarten() {
    S.korbSatz = false; S.neuSatz = "";
    $app.innerHTML = '<div class="muschel noprint"></div>';
    window.scrollTo(0, 0);
    if (S.muschelTest) { muschelCtl = muschelTestStarten(); return; }
    const zurStart = () => { S.screen = "home"; fokusNach = '[data-act="otterWahl"]'; render(); };
    muschelCtl = Muschel.starteMuschel($app.firstChild, {
      seed: ZO.newSeed(5), futter: S.futter, wenigerBewegung: wenigerBewegung(), plitsch: (m, g) => otter(m, stageOf(S.fish), g),
      onStart: () => { const v = Store.sucheBeginnt({ fluss: S.fluss, muschel: S.muschel }); S.fluss = v.fluss; S.muschel = v.muschel; save(); },
      onRunde: () => {
        const r = Store.rundeGegessen({ futter: S.futter, muschel: S.muschel });
        S.futter = r.stand.futter; S.muschel = r.stand.muschel; save();
        return { korb: r.korb, gegessen: r.gegessen };
      },
      onEnde: (e) => { S.muschel = Store.sucheEnde(S.muschel, e.frueh); save(); },
      onZurueck: zurStart,
      onAufgaben: () => { startSession(S.flussSpiel); render(); },
      onStartseite: zurStart,
    });
  }
  // Testmodus (nur über …/#muscheln, auf jedem Host): Korb 5 nur zur Ansicht, immer 2 Runden, bucht nichts (kein Futter,
  // keine Zähler, kein Merker, kein Speichern). Fester Seed nur über S.muschelSeed (Tests), nie aus der Adresse.
  function muschelTestStarten() {
    let korb = 5;
    const neu = () => { const c = muschelCtl; muschelCtl = null; c?.stoppen(); S.muschelSeed = null; $app.innerHTML = '<div class="muschel noprint"></div>'; muschelCtl = muschelTestStarten(); };
    const raus = () => { S.muschelTest = false; if (location.hash === "#muscheln") history.replaceState(null, "", location.pathname + location.search); };
    return Muschel.starteMuschel($app.firstChild, {
      seed: S.muschelSeed || ZO.newSeed(5), futter: 5, wenigerBewegung: wenigerBewegung(), plitsch: (m, g) => otter(m, stageOf(S.fish), g),
      onStart: () => {}, onRunde: () => { korb = Math.max(0, korb - 1); return { korb, gegessen: 1 }; }, onEnde: () => {},
      onZurueck: () => { raus(); S.screen = "home"; render(); },
      onAufgaben: () => { raus(); startSession(S.flussSpiel); render(); },
      onStartseite: () => { raus(); S.screen = "home"; render(); },
      test: { wiederText: "Nochmal suchen", onWieder: neu },
    });
  }
  function muschelTestOeffnen() {
    if (muschelCtl) { const c = muschelCtl; muschelCtl = null; c.stoppen(); }
    S.muschelTest = true; S.otterFenster = false; S.screen = "muschel";
    // «Noch 5 Aufgaben» startet danach das zuletzt geübte Spiel (wie #fluss)
    S.flussSpiel = S.session ? S.session.type : S.fluss.offen || S.flussSpiel;
    return true;
  }
  // Die Flussfahrt zeichnet ihren Bildschirm selbst (fluss-ui.ts); render() lässt ihn in Ruhe, solange sie läuft.
  let flussCtl = null;
  function flussStarten() {
    S.korbSatz = false; S.neuSatz = "";
    $app.innerHTML = '<div class="fluss noprint"></div>';
    window.scrollTo(0, 0);
    if (S.flussTest) { flussCtl = flussTestStarten(); return; }
    // Ticket 38: Tiere bis zur Grenze der Eltern, Vorwahl aus der letzten Wahl des Kindes; gespeichert wird die Wahl erst mit «Los»
    const hoechst = Store.hoechstTier(S.fluss.tempo);
    flussCtl = Fluss.starteFluss($app.firstChild, {
      seed: ZO.newSeed(5), futter: S.futter, hoechst, vorwahl: tierVorwahl(S.fluss.kindTempo, hoechst), steigt: !wenigerBewegung(), wenigerBewegung: wenigerBewegung(),
      ersteFahrt: !S.hinweise.ersteFahrt, geschenke: stageOf(S.fish), plitsch: (m, g) => otter(m, stageOf(S.fish), g),
      onStart: (wahl) => { S.fluss = Store.fahrtBeginnt(S.fluss, wahl); S.hinweise.ersteFahrt = true; save(); },
      onAbschnitt: () => {
        const v = Store.abschnittGegessen({ futter: S.futter, fluss: S.fluss });
        const gegessen = v.fluss.gegessen - S.fluss.gegessen; // was die Buchung wirklich abgezogen hat
        S.futter = v.futter; S.fluss = v.fluss; save();
        return { korb: S.futter, gegessen };
      },
      onEnde: (e) => { S.fluss = Store.fahrtEnde(S.fluss, e.entdeckt, e.frueh); save(); },
      onGezaehlt: (ok) => { S.fluss = Store.gezaehlt(S.fluss, ok); save(); },
      // Ticket 39 (UX-Nachtrag 1.): nach «Zurück» liegt der Fokus wieder auf «Otter-Spiel»
      onZurueck: () => { S.screen = "home"; fokusNach = '[data-act="otterWahl"]'; render(); },
      onAufgaben: () => { startSession(S.flussSpiel); render(); },
      onStartseite: () => { S.screen = "home"; render(); },
    });
  }
  // Testmodus (nur über …/#fluss, auf jedem Host): immer 5 Abschnitte, beliebig oft, bucht nichts (kein Futter, keine Zähler, keine
  // offene Fahrt, keine Merker), damit der echte Ablauf daneben unverändert testbar bleibt. Ticket 38: alle drei Tiere; vorgewählt
  // ist zuerst der Otter (bei weniger Bewegung die Schildkröte), danach die letzte Wahl im Test. Die Wahl des Kindes wird weder
  // gelesen noch geschrieben.
  function flussTestStarten() {
    let korb = 5;
    const neu = () => { const c = flussCtl; flussCtl = null; c?.stoppen(); $app.innerHTML = '<div class="fluss noprint"></div>'; flussCtl = flussTestStarten(); };
    const raus = () => { S.flussTest = false; if (location.hash === "#fluss") history.replaceState(null, "", location.pathname + location.search); };
    return Fluss.starteFluss($app.firstChild, {
      seed: ZO.newSeed(5), futter: 5, hoechst: "flott", vorwahl: S.testTempo || tierVorwahl("", "flott"), steigt: !wenigerBewegung(), wenigerBewegung: wenigerBewegung(),
      ersteFahrt: true, geschenke: stageOf(S.fish), plitsch: (m, g) => otter(m, stageOf(S.fish), g),
      onStart: (t) => { S.testTempo = t; }, onAbschnitt: () => { korb = Math.max(0, korb - 1); return { korb, gegessen: 1 }; },
      onEnde: () => {}, onGezaehlt: () => {},
      onZurueck: () => { raus(); S.screen = "home"; render(); },
      onAufgaben: () => { raus(); startSession(S.flussSpiel); render(); },
      onStartseite: () => { raus(); S.screen = "home"; render(); },
      test: { wiederText: "Nochmals fahren (Test)", onWieder: neu },
    });
  }
  function flussTestOeffnen() {
    S.flussTest = true; S.screen = "fluss";
    // «Noch 5 Aufgaben» startet danach das zuletzt geübte Spiel (laufende oder letzte Einheit), sonst die offene Fahrt
    S.flussSpiel = S.session ? S.session.type : S.fluss.offen || S.flussSpiel;
    return true;
  }
  let fokusNach = null; // Selektor, der nach dem Zeichnen den Fokus zurückbekommt (Schalter auf der Elternseite)
  function render() {
    // Nur die Startseite darf ab 1000 px breiter sein (Ticket 20); jede andere Seite bleibt bei 980 px.
    $app.classList.toggle("start", S.screen === "home");
    // Ziffernleiste (Ticket 33): nur in Spiel und Prüfmodus; vor der Flussfahrt zurücksetzen, sonst bleibt unten Polster stehen
    const mitLeiste = S.screen === "play" || S.screen === "check";
    document.documentElement.classList.toggle("mit-leiste", mitLeiste);
    if (!mitLeiste) leisteMessen(null);
    if (S.screen === "fluss") { if (!flussCtl) flussStarten(); return; }
    if (flussCtl) { const c = flussCtl; flussCtl = null; c.stoppen(); }
    if (S.screen === "muschel") { if (!muschelCtl) muschelStarten(); return; }
    if (muschelCtl) { const c = muschelCtl; muschelCtl = null; c.stoppen(); }
    if (S.screen !== "home") S.otterFenster = false;
    // Satz zum neuen Korb: einmal erklärt; gemerkt wird er erst, wenn er wirklich auf der Startseite steht
    if (S.screen !== "home") { S.korbSatz = false; S.neuSatz = ""; }
    else if (!S.hinweise.korb && S.futter > 0) S.korbSatz = true;
    // Satz «Neu: …» zu neuen Spielen (Ticket 17): einmal, nach dem Korb-Satz; gemerkt erst, wenn er wirklich dasteht
    if (S.screen === "home" && !S.korbSatz && !S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) S.neuSatz = Start.neuSatz(S.hinweise.spiele);
    const y = window.scrollY;
    const map = { home: homeHtml, pfad: pfadHtml, play: playHtml, summary: summaryHtml, sheets: sheetsHtml, code: codeHtml, check: checkHtml, parents: parentsHtml };
    $app.innerHTML = map[S.screen]() + extrasHtml();
    S.brettFrisch = false; // Zählchips leuchten und das Band «Weg» wird angesagt nur einmal, gleich nach Hilfe oder Werkzeug
    if (S.screen === "home" && S.korbSatz && !S.hinweise.korb) { S.hinweise.korb = true; save(); }
    if (S.screen === "home" && S.neuSatz && S.hinweise.spiele < NEUESTER_STAND) { S.hinweise.spiele = NEUESTER_STAND; save(); }
    if (mitLeiste) leisteMessen($app.querySelector(".leiste"));
    window.scrollTo(0, y);
    if (zeigenNach && mitLeiste) rollen(zeigenNach);
    zeigenNach = null;
    // Fenster «Otter-Spiel» (Ticket 39): die Startseite dahinter ist inert, der Fokus liegt auf dem Fenster selbst
    const otterOv = S.screen === "home" && $app.querySelector(".otter-ov");
    if (otterOv) { for (const c of $app.children) if (c !== otterOv) c.inert = true; }
    if (S.copyFail) { const f = $app.querySelector("[data-copyfield]"); if (f) { f.focus(); f.select(); } }
    else if (otterOv) otterOv.querySelector(".modal").focus();
    else if (fokusNach) { const f = $app.querySelector(fokusNach); if (f) f.focus(); }
    fokusNach = null;
  }

  // Ticket 33: was nach dem Zeichnen über die Leiste gerollt wird: "feld", "feld+plitsch" oder "ergebnis" (null = nichts)
  let zeigenNach = null;
  // Höhe der Ziffernleiste als --leiste-h (Platz für den Inhalt unten). Gemessen sofort nach dem Zeichnen und wieder,
  // wenn sich die Höhe ändert (Drehen, Fenstergrösse, Schrift, Umbruch eines Knopfs); dann kommt das aktive Feld ins Bild.
  let leisteBeob = null, leisteH = 0;
  function leisteHoehe(px) { leisteH = px; document.documentElement.style.setProperty("--leiste-h", px + "px"); }
  function leisteMessen(el) {
    if (leisteBeob) leisteBeob.disconnect();
    if (!el) { leisteHoehe(0); return; }
    leisteHoehe(Math.ceil(el.getBoundingClientRect().height));
    if (typeof ResizeObserver === "undefined") return;
    if (!leisteBeob) leisteBeob = new ResizeObserver(() => {
      const l = $app.querySelector(".leiste");
      if (!l) return;
      const h = Math.ceil(l.getBoundingClientRect().height);
      if (Math.abs(h - leisteH) > 1) { leisteHoehe(h); rollen("feld"); }
    });
    leisteBeob.observe(el);
  }

  // ---------- Aktionen ----------
  function blanksList() {
    const l = [];
    S.tasks.forEach((t, ti) => t.sol.forEach((_, i) => { if (!t.given[i] && t.st[i] !== "ok") l.push([ti, i]); }));
    return l;
  }
  function step(dir) {
    const l = blanksList();
    if (!l.length) return;
    let k = S.active ? l.findIndex(([a, b]) => a === S.active.t && b === S.active.i) : -1;
    k = k < 0 ? 0 : (k + dir + l.length) % l.length;
    S.active = { t: l[k][0], i: l[k][1] };
  }
  function newTask() {
    const se = S.session, type = se.type;
    // Übt das Kind nicht eine bestimmte Station, folgt die Einheit der aktuellen Station (auch nach einem Aufstieg).
    let station = se.practice ? se.station : S.game[type].station;
    if (se.easy) { station = P.leichtereStation(type, station); se.easy = false; }
    // Keine Aufgabe doppelt in der Einheit (Ticket 18, AK-18.19), auch nach «Leichtere Aufgabe»
    const { code, task: t } = ZO.ziehAufgabe(type, station, se.schluessel);
    se.schluessel.push(ZO.aufgabenSchluessel(t));
    t.code = code;
    leuchtenStopp();
    S.tasks = [t]; S.active = null; step(1); S.hintCell = null; S.overlay = null;
    zeigenNach = "feld"; // Ticket 33: das Startfeld liegt nie unter der Leiste (iPhone mit Safari-Leisten)
    // Puzzle (Ticket 17, Nachbesserung): am Start ist das Kästchen aktiv, das die Hilfe 1 wählen würde (neben der gegebenen Zahl)
    if (type === "H") { const k = ZO.startKaestchen(t); if (k != null) S.active = { t: 0, i: k }; }
    S.mood = "happy";
    if (ansicht(type)) { spielAnzeige(t); S.msg = ansicht(type).startSatz(t, S.session.stars.length); return; }
    const startSaetze = type === "H"
      ? [`Du schaffst das! Fang bei einem Kästchen neben der ${t.sol[t.given.indexOf(true)]} an.`, "Los geht’s! Tipp ein leeres Kästchen an und gib die Zahl ein.", "Schau zuerst auf die Zahl, die schon dasteht."]
      : ["Du schaffst das! Fang bei einem Feld an, das du kennst.", "Los geht’s! Tipp ein Feld an und gib die Zahl ein.", "Schau erst, wo du schon etwas ausrechnen kannst."];
    S.msg = startSaetze[S.session.stars.length % 3];
  }
  function startSession(type, station) {
    const front = S.game[type].station;
    S.session = { type, total: 5, stars: [], station: station || front, practice: !!station && station !== front, easy: false, offered: false, schluessel: [] };
    S.offerDue = false; S.angebot = false;
    S.screen = "play";
    newTask();
  }
  function digit(d) {
    const a = S.active;
    if (!a) { eingabeSatz(S.tasks[0], null, false); return; } // Ticket 36: Satz «Tippe zuerst ein leeres Feld an.»
    const t = S.tasks[a.t];
    if (t.st[a.i] === "ok" || t.given[a.i]) eingabeSatz(t, null, false);
    if (t.st[a.i] === "ok" || t.given[a.i]) return;
    if (!ZO.erlaubt(t, a.i, d)) return; // Ticket 36: Otter-Sudoku nur 1 bis n; ohne Haken jede Ziffer wie bisher
    const warLeer = t.val[a.i] === "";
    if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; } // falsche Zahl wird ersetzt, nicht erweitert
    t.val[a.i] = ZO.tippeZiffer(t, a.i, d); // «0» ersetzen oder anhängen bis maxStellen; Uhr behält «00», «03»
    S.hintCell = null;
    eingabeSatz(t, a.i, warLeer);
  }
  // Satz beim Tippen (Ticket 36, nur im Spiel und nur für Spiele mit dem Haken eingabeSatz); sonst schweigt Plitsch wie bisher
  function eingabeSatz(t, i, gefuellt) {
    if (S.screen !== "play" || !t || !ansicht(t.type) || !ansicht(t.type).eingabeSatz) return;
    const m = ansicht(t.type).eingabeSatz(t, i, gefuellt);
    if (m) { S.msg = m; S.mood = "think"; }
  }
  // Zeichenwahl (Ticket 36): nur die Darstellung wechselt; Eingaben, Farben, aktives Feld, Hilfen und Sterne bleiben
  function anzeigeWechseln(wert) {
    const t = S.tasks[0];
    if (S.screen !== "play" || !t || leistenZustand().gesperrt) return;
    const vorher = Store.anzeigeVon(S, t.type);
    S.anzeige = Store.anzeigeWaehlen({ anzeige: S.anzeige }, t.type, wert).anzeige;
    const jetzt = Store.anzeigeVon(S, t.type);
    if (jetzt === vorher) return;
    spielAnzeige(t);
    const m = ansicht(t.type) && ansicht(t.type).anzeigeSatz ? ansicht(t.type).anzeigeSatz(t, jetzt) : null;
    if (m) { S.msg = m; S.mood = "happy"; }
    save();
  }
  function backspace() {
    const a = S.active;
    if (!a) return;
    const t = S.tasks[a.t];
    if (t.st[a.i] === "ok") return;
    if (t.st[a.i] === "bad") { t.st[a.i] = ""; t.val[a.i] = ""; return; }
    t.val[a.i] = t.val[a.i].slice(0, -1);
  }
  const OKMSG = ["Das stimmt alles!", "Richtig, super gerechnet!", "Genau so geht das!"];
  function recordErrors(errs) { errs.forEach((k) => (S.stats.errors[k] = (S.stats.errors[k] || 0) + 1)); }
  function errMsg(errs, type) {
    const st = saetze(type);
    let m = st.fast;
    if (errs.includes("zehner")) m += " Schau bei den Zehnern nochmal genau hin.";
    else if (errs.includes("dreher")) m += " Prüfe die Reihenfolge der Ziffern.";
    else if (errs.includes("knapp")) m += st.knapp;
    return m;
  }
  function doCheck() {
    const t = S.tasks[0];
    // Vorprüfung (Ticket 18): leeres Feld oder Rappen nicht in 5er-Schritten ist kein Fehler, nichts wird orange
    const vp = ZO.vorpruefung(t);
    if (vp) { S.msg = satzFuer(t, vp); S.mood = "think"; return; }
    const r = ZO.checkTask(t);
    if (r.status === "incomplete") { S.msg = saetze(t.type).leer; S.mood = "think"; return; }
    recordErrors(r.errs);
    t.hintStage = 0; S.hintCell = null;
    if (r.status === "wrong") { const bf = ZO.befund(t); S.msg = bf ? satzFuer(t, bf) : errMsg(r.errs, t.type); S.mood = "oops"; S.active = null; const f = ZO.fokusNachFehler(t); const b = f != null ? [0, f] : blanksList().find(([, i]) => t.st[i] === "bad"); if (b) S.active = { t: b[0], i: b[1] }; save(); return; }
    // geloest
    const stars = ZO.starsOf(t), type = t.type;
    verdienen(stars); S.stats.solved[type]++; S.session.stars.push(stars);
    const g = S.game[type];
    const errs = {}; t.errLog.forEach((k) => (errs[k] = (errs[k] || 0) + 1));
    g.results.push({ day: P.heute(), stars, errs, revealed: t.revealed.length > 0, station: t.station });
    if (g.results.length > Store.MAX_RESULTS) g.results.splice(0, g.results.length - Store.MAX_RESULTS);
    const prevStage = stageOf(S.fish - stars), nowStage = stageOf(S.fish);
    let note = "";
    const wasDone = g.geschafft.includes(g.station);
    if (S.adaptive && !S.session.practice && t.station === g.station && !wasDone && P.aufstieg(g.results, g.station)) {
      g.geschafft.push(g.station);
      const nx = P.naechsteStation(type, g.station);
      if (nx) { g.station = nx; note = `Neue Station: ${ZO.stationInfo(type, nx).name}`; }
      else note = "Alle Stationen geschafft!";
    }
    S.offerDue = !S.session.offered && S.session.stars.length < S.session.total && P.angebotFaellig(S.session.stars);
    if (type === "R") t.showSteps.fill(true);
    const a = ansicht(type);
    S.mood = "cheer"; S.msg = (a && a.geloestSatz && a.geloestSatz(t)) || OKMSG[stars - 1] || OKMSG[0]; S.active = null;
    S.overlay = { stars, rule: type === "R" && !t.announced ? t.rule : null, note, gift: nowStage > prevStage ? GIFTS[nowStage - 1] : "", tafel: type === "H", zeile: ansicht(type) ? ansicht(type).fensterZeile(t) : "" };
    save(); // gespeichert wird vor dem Leuchten: wer jetzt die Seite verlässt, verliert nichts
    // Leuchten vor dem Fenster (Ticket 31): das Fenster wartet, Tippen auf die Bühne oder Enter zeigt es sofort
    const ms = a && a.nachLoesenMs ? a.nachLoesenMs(t, wenigerBewegung()) : 0;
    if (ms > 0) { S.leuchten = { overlay: S.overlay }; S.overlay = null; leuchtenTimer = setTimeout(leuchtenEnde, ms); }
  }
  let leuchtenTimer = null;
  function leuchtenEnde() {
    clearTimeout(leuchtenTimer); leuchtenTimer = null;
    if (!S.leuchten) return;
    const o = S.leuchten.overlay; S.leuchten = null;
    if (S.screen === "play") { S.overlay = o; render(); }
  }
  // Zeitgeber löschen (go, continue, newTask, Blatt prüfen): danach erscheint nie ein Fenster an falscher Stelle
  function leuchtenStopp() { clearTimeout(leuchtenTimer); leuchtenTimer = null; S.leuchten = null; }
  function doHint() {
    const t = S.tasks[0];
    const r = ZO.applyHint(t, S.active && S.active.t === 0 ? S.active.i : null); // Zauberquadrat: Linie durch das gewählte Feld
    S.stats.hints++;
    S.brettFrisch = true;
    S.msg = r.text; S.mood = "think";
    S.hintCell = r.cell != null ? { t: 0, i: r.cell } : null;
    if (t.hintStage === 0 && r.cell != null) { // Feld wurde aufgedeckt
      S.hintCell = null;
      if (ZO.blanksOf(t).every((i) => t.st[i] === "ok")) doCheck();
      else { S.active = null; step(1); }
    } else if (r.cell != null) S.active = { t: 0, i: r.cell };
    save();
  }
  // Bögen (Reihe) bzw. Rechnung (Mauer) auf Anfrage (Ticket 5)
  function doArcs() {
    const t = S.tasks[0];
    const r = ZO.toggleArcs(t);
    if (r.on) S.stats.hints++;
    S.msg = r.text; S.mood = "think";
    save();
  }
  // Pfeile im Puzzle (Ticket 17): wie die Bögen der Reihe, ab Station 2d einmal je Aufgabe 1 Hilfepunkt
  function doPfeile() {
    const t = S.tasks[0];
    const r = ZO.togglePfeile(t);
    if (r.on) S.stats.hints++;
    S.msg = r.text; S.mood = "think";
    save();
  }
  // Werkzeugknopf der Spiele über die Schnittstelle (Ticket 18: «Ordnen» bzw. «Weg zeigen», gratis)
  function doWerkzeug() {
    const t = S.tasks[0];
    const r = ZO.werkzeug(t);
    if (!r) return;
    if (r.on) S.stats.hints++;
    S.brettFrisch = true;
    S.msg = r.text; S.mood = r.on ? "think" : "happy";
    save();
  }
  function doEq() {
    const t = S.tasks[0];
    if (t.eq) { ZO.hideEquation(t); S.msg = "Die Rechnung ist weg. Du kannst sie wieder zeigen, wenn du willst."; S.mood = "happy"; return; }
    const r = ZO.showEquation(t, S.active ? S.active.i : null);
    S.msg = r.text; S.mood = "think";
    if (r.eq) { S.stats.hints++; S.active = { t: 0, i: r.eq.cell }; S.hintCell = null; }
    save();
  }
  function checkAll() {
    const sh = S.sheet, res = [];
    let allErrs = [], solvedAll = true;
    let vorSatz = "";
    sh.tasks.forEach((t) => {
      // Vorprüfung (Ticket 18): Rappen nicht in 5er-Schritten lässt die Aufgabe offen, ohne Fehler
      const vp = ZO.vorpruefung(t);
      if (vp && !vp.startsWith("leer")) { vorSatz = satzFuer(t, vp); res.push("open"); return; }
      const r = ZO.checkTask(t);
      allErrs = allErrs.concat(r.errs);
      res.push(r.status === "incomplete" ? "open" : r.status === "ok" ? "ok" : "bad");
    });
    recordErrors(allErrs);
    S.checkResult = res;
    solvedAll = res.every((x) => x === "ok");
    if (solvedAll) {
      if (!sh.awarded) {
        sh.awarded = true;
        const gain = sh.tasks.reduce((a, t) => a + ZO.starsOf(t), 0);
        verdienen(gain); sh.tasks.forEach(() => S.stats.solved[sh.type]++);
        S.msg = `Alles richtig! Plitsch bekommt ${gain} Fische.`;
      } else S.msg = "Alles richtig!";
      S.mood = "cheer";
    } else if (res.includes("bad")) { S.msg = errMsg(allErrs, sh.type); S.mood = "oops"; }
    else if (vorSatz) { S.msg = vorSatz; S.mood = "think"; }
    else { S.msg = "Einige Aufgaben sind noch offen. Trage alle Zahlen ein."; S.mood = "think"; }
    save();
  }
  function openCheck(code) {
    const sh = ZO.makeSheet(code);
    if (!sh) return false;
    leuchtenStopp();
    S.sheet = sh; S.tasks = sh.tasks; S.checkResult = null; S.active = null; step(1);
    zeigenNach = "feld"; // Ticket 33
    S.msg = saetze(sh.type).blatt; S.mood = "happy";
    S.screen = "check";
    return true;
  }

  // Satz beim Wechsel des Felds (Ticket 18, Kiosk: «Die Franken hast du. Jetzt die Rappen.»), nur im Spiel
  function wechsel() {
    const a = S.active, t = a && S.tasks[a.t];
    if (S.screen !== "play" || !t || !ansicht(t.type)) return;
    const m = ansicht(t.type).wechselSatz(t, a.i);
    if (m) { S.msg = m; S.mood = "happy"; }
  }
  // Während dem Leuchten (Ticket 31) lösen Eingabe, Hilfe und Prüfen nichts aus: Das Tippen beendet das Leuchten und zeigt
  // sofort das Fenster mit den Sternen (Entscheid von Michael, 9.12.2026), genau wie ein Tippen auf die Bühne
  const LEUCHTEN_GESPERRT = ["key", "back", "next", "prev", "cell", "hint", "check", "werkzeug", "arcs", "pfeile", "eq"];
  // Gelöst heisst: Fenster oder Leuchten folgt; dann soll nichts springen (Ticket 33)
  const geloest = () => !!(S.overlay || S.leuchten);
  function act(a, d) {
    if (S.leuchten && LEUCHTEN_GESPERRT.includes(a)) { leuchtenEnde(); return; }
    if (a === "next" || a === "prev") zeigenNach = "feld"; // Ticket 33: das neue Feld über die Leiste holen
    switch (a) {
      case "copy": doCopy(d.kind, d.text); break;
      case "copyClose": S.copyFail = ""; break;
      case "leuchtenWeiter": leuchtenEnde(); return;
      case "go": leuchtenStopp(); S.screen = d.to; S.overlay = null; S.angebot = false; S.offerDue = false; S.codeError = ""; S.confirmReset = false; S.eltMsg = ""; break;
      case "pfad": S.screen = "pfad"; S.pfadType = d.type; S.pfadMsg = ""; break;
      case "pfadStation": {
        const type = S.pfadType, g = S.game[type], st = Pfad.stationStatus(type, g, d.id);
        const hint = Pfad.tippHinweis(st);
        if (hint) { S.pfadMsg = hint; break; }
        startSession(type, d.id);
        break;
      }
      case "pfadWeiter": startSession(S.pfadType); break;
      case "stationSet": {
        const type = d.type, g = S.game[type], sel = S.eltSel[type] || g.station, idx = ZO.stationIndex(type, sel);
        if (idx < 0) break;
        g.station = sel;
        g.geschafft = g.geschafft.filter((id) => ZO.stationIndex(type, id) < idx);
        S.eltMsg = `${spielName(type)}: Station ${idx + 1} festgelegt (${ZO.stationInfo(type, sel).name}).`;
        save();
        break;
      }
      case "angebotEasy": S.angebot = false; S.session.easy = true; newTask(); break;
      case "angebotWeiter": S.angebot = false; newTask(); break;
      case "angebotPause": S.angebot = false; S.session = null; S.screen = "home"; break;
      case "adaptive":
        if (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.act === "adaptive") fokusNach = '[data-act="adaptive"]';
        S.adaptive = !S.adaptive; save(); break;
      case "start": startSession(d.type); break;
      case "fluss": if (S.fluss.offen && S.futter > 0) { S.flussTest = false; S.flussSpiel = S.fluss.offen; S.screen = "fluss"; } break;
      // Ticket 39: Wahl der Otter-Spiele (Kasten nach der Einheit und Fenster auf der Startseite); der Merker gilt für beide
      case "otterWahl": if (S.fluss.offen && S.futter > 0) S.otterFenster = true; break;
      case "otterZu": S.otterFenster = false; fokusNach = '[data-act="otterWahl"]'; break;
      case "otterSpiel":
        S.otterFenster = false;
        if (!S.fluss.offen || S.futter <= 0) break;
        S.flussTest = false; S.muschelTest = false; S.flussSpiel = S.fluss.offen;
        if (d.v === "fluss") S.screen = "fluss";
        else if (d.v === "muschel") S.screen = "muschel";
        break;
      case "flussSpaeter": S.flussWahl = "spaeter"; break;
      case "tempo": if (Store.TEMPI.includes(d.v)) { S.fluss = { ...S.fluss, tempo: d.v }; save(); } break;
      case "cell": S.active = { t: +d.t, i: +d.i }; wechsel(); break;
      case "anzeige": anzeigeWechseln(d.v); break;
      case "key": digit(d.d); break;
      case "back": backspace(); break;
      case "next": step(1); wechsel(); break;
      case "prev": step(-1); wechsel(); break;
      case "hint": doHint(); if (!geloest()) zeigenNach = "feld+plitsch"; break;
      case "arcs": doArcs(); break;
      case "pfeile": doPfeile(); break;
      case "eq": doEq(); zeigenNach = "feld+plitsch"; break;
      case "werkzeug": doWerkzeug(); break;
      case "check": doCheck(); if (!geloest()) zeigenNach = "feld+plitsch"; break;
      case "continue":
        leuchtenStopp();
        S.overlay = null;
        if (S.session.stars.length >= S.session.total) {
          // Eine fertige Einheit öffnet eine Fahrt (höchstens eine), sobald die Abschlussübersicht erscheint.
          S.screen = "summary"; S.flussWahl = null;
          S.fluss = Store.fahrtOeffnen(S.fluss, S.session.type); save();
        }
        else if (S.offerDue) { S.offerDue = false; S.session.offered = true; S.angebot = true; }
        else newTask();
        break;
      case "sheetType": S.sheetType = d.v; if (!ZO.stufenVon(S.sheetType).includes(S.sheetLevel)) S.sheetLevel = ZO.stufenVon(S.sheetType)[0]; break;
      case "sheetLevel": S.sheetLevel = +d.v; break;
      case "genSheet": S.sheet = ZO.makeSheet(ZO.makeCode(S.sheetType, S.sheetLevel)); S.showSol = false; S.printNote = ""; break;
      case "toggleSol": S.showSol = !S.showSol; break;
      case "print":
        try { window.print(); S.printNote = ""; } catch (e) { S.printNote = "Drucken wird hier blockiert. Öffne die App direkt im Browser und drücke dort Drucken (A4, ohne Kopf-/Fusszeilen)."; }
        break;
      case "checkSheet": openCheck(S.sheet.code); break;
      case "loadCode":
        if (!openCheck(S.codeInput)) S.codeError = "Dieser Code ist nicht gültig. Er sieht so aus: M2-K7P2Q.";
        break;
      case "checkAll": checkAll(); zeigenNach = "ergebnis"; break;
      case "reset1": S.confirmReset = true; break;
      case "reset0": S.confirmReset = false; break;
      case "reset2":
      {
        // Fortschritt, Korb, Fahrten und Merker zurück; das Tempo der Eltern bleibt, die Wahl des Kindes wird leer (Ticket 38, Ticket 36).
        const st = Store.zuruecksetzen(Store.zustandAus(S));
        S.fish = st.fish; S.futter = st.futter; S.fluss = st.fluss; S.muschel = st.muschel; S.hinweise = st.hinweise; S.anzeige = st.anzeige; // Ticket 36: Zeichenwahl sofort zurück auf Formen
        S.game = proTyp((t) => st[t]); S.stats = st.stats; S.eltSel = proTyp(() => "");
        S.confirmReset = false; save(); break;
      }
    }
    render();
  }

  $app.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el) act(el.dataset.act, el.dataset);
  });
  $app.addEventListener("change", (e) => {
    const b = e.target.dataset && e.target.dataset.bind;
    const typ = b && b.startsWith("station-") ? b.slice(8) : "";
    if (ZO.TYPEN.includes(typ)) S.eltSel[typ] = e.target.value;
  });
  // Knöpfe, die 2 Sekunden gehalten werden müssen (Schutz gegen Versehen, zum Beispiel auf der Elternseite)
  let holdTimer = null;
  function holdCancel() {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    document.querySelectorAll(".holding").forEach((x) => x.classList.remove("holding"));
  }
  function holdStart(el) {
    holdCancel();
    el.classList.add("holding");
    holdTimer = setTimeout(() => { holdTimer = null; el.classList.remove("holding"); act(el.dataset.holdAct, el.dataset); }, 2000);
  }
  $app.addEventListener("pointerdown", (e) => { const el = e.target.closest("[data-hold-act]"); if (el) holdStart(el); });
  document.addEventListener("pointerup", holdCancel);
  document.addEventListener("pointercancel", holdCancel);
  $app.addEventListener("keydown", (e) => { const el = e.target.closest && e.target.closest("[data-hold-act]"); if (el && (e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); holdStart(el); } });
  $app.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") holdCancel(); });
  $app.addEventListener("input", (e) => {
    const b = e.target.dataset.bind;
    if (b === "code") S.codeInput = e.target.value;
    if (b === "baseUrl") { S.baseUrl = e.target.value.trim(); save(); }
  });
  // Tab bleibt im Fenster «Otter-Spiel»: Flussfahrt, Muschelsuche, Später, dann wieder Flussfahrt (UX-Nachtrag #39)
  function otterFokusFalle(e) {
    const knoepfe = [...document.querySelectorAll(".otter-ov .modal button")];
    if (!knoepfe.length) return;
    const i = knoepfe.indexOf(document.activeElement);
    const naechster = e.shiftKey ? (i <= 0 ? knoepfe.length - 1 : i - 1) : (i < 0 || i === knoepfe.length - 1 ? 0 : i + 1);
    e.preventDefault();
    knoepfe[naechster].focus();
  }
  document.addEventListener("keydown", (e) => {
    if (S.copyFail) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); act("copyClose", {}); } return; }
    // Fenster «Otter-Spiel» (Ticket 39): Esc schliesst wie «Später», einmal je Druck
    if (S.screen === "home" && S.otterFenster) {
      if (e.key === "Escape") { e.preventDefault(); if (!e.repeat) act("otterZu", {}); }
      else if (e.key === "Tab") otterFokusFalle(e);
      return;
    }
    if (e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT" || e.target.isContentEditable) return;
    if (e.target.tagName === "INPUT") { if (e.key === "Enter" && S.screen === "code") act("loadCode", {}); return; }
    if (S.screen !== "play" && S.screen !== "check") return;
    if (S.overlay) { if (e.key === "Enter") act("continue", {}); return; }
    if (S.leuchten) { if (e.key === "Enter") { e.preventDefault(); act("leuchtenWeiter", {}); } return; }
    if (/^[0-9]$/.test(e.key)) act("key", { d: e.key });
    else if (trennTaste(e.key)) { e.preventDefault(); trennen(); }
    else if (e.key === "Backspace" || e.key === "Delete") act("back", {}); // Ticket 36: Entf löscht in allen Spielen (Entscheid von Michael)
    else if (e.key === "ArrowRight" || e.key === "Tab") { e.preventDefault(); act("next", {}); }
    else if (e.key === "ArrowLeft") act("prev", {});
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      // Ticket 24: die Seite scrollt nicht mit (AK-24.7); kein Fenster offen (AK-24.6)
      e.preventDefault();
      if (!S.angebot) pfeilSenkrecht(e.key === "ArrowUp" ? "auf" : "ab");
    }
    else if (e.key === "Enter") act(S.screen === "play" ? "check" : "checkAll", {});
  });
  // Trenntasten (Ticket 19, Otter-Uhr «:» und «.»): ins nächste offene Feld derselben Aufgabe, im letzten ohne Wirkung
  function trennTaste(key) {
    const a = S.active, t = a && S.tasks[a.t];
    return !!(t && ansicht(t.type) && ansicht(t.type).trennTasten && ansicht(t.type).trennTasten.includes(key));
  }
  function trennen() {
    const a = S.active, t = S.tasks[a.t];
    const j = t.sol.findIndex((_, i) => i > a.i && !t.given[i] && t.st[i] !== "ok");
    zeigenNach = j >= 0 ? "feld" : null; // Ticket 33: das neue Feld über die Leiste holen
    if (j >= 0) act("cell", { t: a.t, i: j });
  }
  // Pfeiltasten ↑ ↓ (Ticket 24): zum nächsten offenen Feld darüber bzw. darunter, nach Lage auf dem Bildschirm (AK-24.1).
  function pfeilSenkrecht(richtung) {
    const a = S.active, t = a && S.tasks[a.t];
    if (!t) return;
    zeigenNach = "feld"; // Ticket 33: das Zeichnen nach act("cell") holt das Feld über die Leiste
    // Puzzle (AK-24.4, Nachbesserung): zuerst dieselbe Spalte, sonst die nächste Zeile im selben Puzzle (nachbarPuzzle)
    if (t.type === "H") {
      const j = ZO.nachbarPuzzle(t, a.i, richtung);
      if (j != null) { act("cell", { t: a.t, i: j }); feldZeigen(); return; }
    }
    // Ein Feld mit data-lage-x="rahmen" zählt waagrecht in der Mitte seines Rahmens [data-lage-rahmen] (Zauberquadrat: das Schild
    // steht mittig über dem Quadrat, auch wenn sein Eingabefeld rechts neben «Zauber-summe» sitzt; AK-31.16)
    const mitteX = (el, r) => {
      const rahmen = el.dataset.lageX === "rahmen" && el.closest("[data-lage-rahmen]");
      const b = rahmen ? rahmen.getBoundingClientRect() : r;
      return b.left + b.width / 2;
    };
    const felder = [...$app.querySelectorAll('[data-act="cell"]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { key: el.dataset.t + ":" + el.dataset.i, t: +el.dataset.t, i: +el.dataset.i, x: mitteX(el, r), y: r.top + r.height / 2, h: r.height };
    });
    const aktiv = felder.find((f) => f.t === a.t && f.i === a.i);
    if (!aktiv) return;
    // Hat das Puzzle in der Richtung kein offenes Kästchen mehr, führt ↑ ↓ zur Aufgabe darüber bzw. darunter (AK-24.5)
    const ziel = feldSenkrecht(t.type === "H" ? felder.filter((f) => f.t !== a.t || f === aktiv) : felder, aktiv, richtung);
    if (ziel) { act("cell", { t: ziel.t, i: ziel.i }); feldZeigen(); }
    zeigenNach = null;
  }
  // Das neue aktive Feld bleibt sichtbar (AK-24.7): gescrollt wird nur, wenn es nicht ganz im Bild ist.
  function feldZeigen() {
    const el = $app.querySelector(".cell.active");
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  // Ticket 33: nach feldZeigen() mit der gemessenen Leiste nachrechnen (seitliche Leiste, Safari ohne scroll-padding),
  // danach Plitsch bzw. Ergebnis dazu, aber nur ganz und nur, wenn das Feld im Bild bleibt. Sofort, ohne Animation.
  function rollen(art) {
    const leiste = $app.querySelector(".leiste");
    const lr = leiste ? leiste.getBoundingClientRect() : null;
    const abstand = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--abstand-l")) || 0;
    const ziel = (r) => (r ? { kante: r, bereich: bereichFuer(r, lr, window.innerHeight, abstand) } : null);
    const rechteck = (sel) => { const el = $app.querySelector(sel); return el ? el.getBoundingClientRect() : null; };
    let feld = null, zusatz = null;
    if (art === "ergebnis") {
      const a = rechteck(".resultchips"), b = rechteck(".coach");
      zusatz = ziel(a && b ? { top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom), left: Math.min(a.left, b.left), right: Math.max(a.right, b.right) } : a || b);
    } else {
      feldZeigen();
      feld = ziel(rechteck(".cell.active"));
      if (art === "feld+plitsch") zusatz = ziel(rechteck(".coach"));
    }
    const dy = rollWeg(feld, zusatz);
    if (dy) window.scrollBy(0, dy);
  }
  // Gibt true zurück, wenn die Adresse einen Bildschirm geöffnet hat (Blatt-Code, #fluss oder #muscheln für die Testmodi).
  function fromHash() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (h === "fluss" && flussTestOeffnen()) { render(); return true; }
    if (h === "muscheln" && muschelTestOeffnen()) { render(); return true; }
    const c = ZO.parseCode(h);
    if (c && openCheck(c.code)) { render(); return true; }
    return false;
  }
  window.addEventListener("hashchange", fromHash);

  load();
  window.__ZO_APP = { S, render, act, fahrt: () => (flussCtl ? flussCtl.fahrt() : null), suche: () => (muschelCtl ? muschelCtl.suche() : null) };
  // Erst die Adresse, dann die Startseite: wer über einen Code einsteigt, sieht die Startseite nicht kurz (und
  // verpasst den Satz zum neuen Korb nicht).
  if (!fromHash()) render();
})();
