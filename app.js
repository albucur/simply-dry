/* Simply Dry v1.1.1 by Wadi Rum Charters · fractional owner and fleet ops demo app, no dependencies */
(function () {
  "use strict";

  var VERSION = "1.1.1";
  var STORE_KEY = "simply-dry-state-v1.1";
  var RATE = 5875;
  var LONDON_HOURS = 13.6;
  var PEAK_HOURS = 11.6;
  var LIFT_COST = 65000;
  var RESERVE_START = 1500000;

  var ROLES = {
    owner: { label: "Share Owner", short: "Owner", sub: "1/8th Share · 100 hrs/yr", desc: "Say it or type it: book, check the peak guarantee, and read your Open-Ledger statement." },
    dispatch: { label: "Dispatch / Fleet Ops", short: "Dispatch", sub: "The 7 Organs Control Room", desc: "Six-tail fleet board, readiness checks, flight progression, and AOG recovery." },
    ea: { label: "Family Office / EA", short: "EA", sub: "Trip sheet and manifest", desc: "Auto-synced trip card, passenger manifest, passport catch, and ground handoffs." },
    cfo: { label: "Program CFO", short: "CFO", sub: "Open-Ledger Audit", desc: "Ring-fenced reserves, recovery reserve, occupied ratio, and owner billing." }
  };
  var ROLE_ORDER = ["owner", "dispatch", "ea", "cfo"];

  var PROMPTS = {
    london: "Book Dubai DWC to London Farnborough Thursday 0800, 6 pax, return Sunday",
    peak: "Peak Eid departure Riyadh to Geneva tomorrow 1000, 8 pax",
    statement: "Show my Open-Ledger statement and reserve balance"
  };

  var PHASES = ["scheduled", "preflight", "airborne", "landed"];
  var PHASE_LABEL = { scheduled: "Scheduled", preflight: "Preflight", airborne: "Airborne", landed: "Landed" };

  var PAX_LONDON = [
    { name: "Mr. A. Rahman", role: "Principal · Share Owner", passport: "Valid to 2031" },
    { name: "Mrs. S. Rahman", role: "Spouse", passport: "Valid to 2030" },
    { name: "Y. Rahman", role: "Family", passport: "Valid to 2029" },
    { name: "Mr. K. Haddad", role: "Family Office Advisor", passport: "Expires in 4 months", warn: true },
    { name: "Ms. L. Nasser", role: "Executive Assistant", passport: "Valid to 2028" },
    { name: "Mr. O. Farouk", role: "Guest", passport: "Valid to 2032" }
  ];

  var MONTHS = [
    { m: "Oct 2026", hrs: 12.4 },
    { m: "Nov 2026", hrs: 10.6 },
    { m: "Dec 2026", hrs: 12.5 }
  ];

  /* ---------- State ---------- */
  function freshState() {
    return {
      version: VERSION,
      role: "owner",
      draft: "",
      answer: null,
      hoursUsed: 35.5,
      callout: "standard",
      eidSurge: false,
      london: null,
      peak: null,
      concierge: { catering: true, maybach: true, wifi: true },
      statementOpen: false,
      tails: [
        { id: "A6-WR1", base: "DWC", status: "Ready", note: "On standby at DWC" },
        { id: "A6-WR2", base: "AUH", status: "Airborne", note: "AUH to GVA · owner trip" },
        { id: "A6-WR3", base: "DWC", status: "Ready", note: "Assigned to Share 04" },
        { id: "A6-WR4", base: "MCT", status: "Ready", note: "Positioned at MCT" },
        { id: "A6-WR5", base: "DWC", status: "Standby", note: "Hot standby · interchange" },
        { id: "A6-WR6", base: "RUH", status: "Maintenance", note: "Scheduled 600-hr check" }
      ],
      recoveryReserve: RESERVE_START,
      supplementalDraws: 0,
      eaCopied: false,
      activity: []
    };
  }

  var state = load();
  var ui = { drop: false, overlay: null, listening: false, toastTimer: null, voiceNote: "" };

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.version === VERSION) return s;
      }
    } catch (e) { /* storage unavailable */ }
    return freshState();
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function log(text) {
    state.activity.unshift({ t: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), text: text });
    state.activity = state.activity.slice(0, 10);
  }

  /* ---------- Helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function hrs(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function tail(id) { return state.tails.filter(function (t) { return t.id === id; })[0]; }
  function remaining() { return 100 - state.hoursUsed; }

  function assignedTailId() {
    var b = state.london;
    if (b && b.confirmed && b.swapped) return "A6-WR5";
    return "A6-WR3";
  }
  function ownerPill() {
    var b = state.london;
    var id = assignedTailId();
    if (b && b.confirmed) {
      if (b.aog && !b.swapped && !b.supplemental) return { id: id, st: "AOG", cls: "aog" };
      if (b.phase === "airborne") return { id: id, st: "Airborne", cls: "air" };
      if (b.phase === "landed") return { id: id, st: "Landed FAB", cls: "" };
      if (b.swapped) return { id: id, st: "Interchange · " + PHASE_LABEL[b.phase], cls: "swap" };
      if (b.supplemental) return { id: id, st: "Supplemental Lift", cls: "swap" };
      if (b.dispatched) return { id: id, st: "DWC · " + PHASE_LABEL[b.phase], cls: "" };
      return { id: id, st: "DWC · Locked", cls: "" };
    }
    return { id: "A6-WR3", st: "DWC Ready", cls: "" };
  }
  function tripStatusText() {
    var b = state.london;
    if (!b || !b.confirmed) return "No confirmed trip";
    if (b.aog && !b.swapped && !b.supplemental) return "AOG · Recovery in progress";
    if (b.swapped && b.phase === "scheduled") return "Interchange to A6-WR5 · Scheduled";
    if (b.supplemental) return "Capped Supplemental Lift · " + PHASE_LABEL[b.phase];
    return (b.dispatched ? "Dispatched · " : "Locked · Awaiting Dispatch · ") + PHASE_LABEL[b.phase];
  }

  var ICON = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    owner: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.8 3.6-5.8 7-5.8s6.2 2 7 5.8"/></svg>',
    dispatch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5c.9 0 1.5 1.2 1.5 2.8v3.2l7.5 4.3v2l-7.5-2.2v4.6l2.3 1.7v1.6L12 19.6l-3.8.9v-1.6l2.3-1.7v-4.6L3 14.8v-2l7.5-4.3V5.3c0-1.6.6-2.8 1.5-2.8z"/></svg>',
    ea: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/></svg>',
    cfo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16"/><rect x="5.5" y="11" width="3.2" height="6.5" rx=".6"/><rect x="10.4" y="7" width="3.2" height="10.5" rx=".6"/><rect x="15.3" y="4" width="3.2" height="13.5" rx=".6"/></svg>'
  };

  function verdictHtml(label, text, kind) {
    return '<div class="verdict ' + (kind || "") + '">' + ICON.shield + '<div><b>' + esc(label) + ':</b> ' + esc(text) + '</div></div>';
  }

  /* ---------- Parsing ---------- */
  function detectIntent(text) {
    var t = " " + String(text || "").toLowerCase() + " ";
    if (/statement|ledger|reserve balance|invoice|billing/.test(t)) return "statement";
    if (/eid|peak|geneva|riyadh|ruh/.test(t)) return "peak";
    if (/book|london|farnborough|fab|dubai|dwc/.test(t)) return "london";
    return "unknown";
  }
  function runPrompt(text) {
    text = String(text || "").trim();
    if (!text) { toast("Type a request, or tap a sample prompt."); return; }
    var intent = detectIntent(text);
    state.draft = "";
    if (intent === "unknown") {
      state.answer = { kind: "unknown", text: text };
    } else {
      state.answer = { kind: intent, text: text };
      if (intent === "statement") state.statementOpen = false;
    }
    state.role = "owner";
    log("Share Owner asked: " + text);
    render();
    var card = document.querySelector("[data-answer-card]");
    if (card) { try { card.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { /* ignore */ } }
  }

  /* ---------- Owner actions ---------- */
  function confirmLondon() {
    if (state.london && state.london.confirmed) return;
    state.london = {
      confirmed: true, hours: LONDON_HOURS, quote: Math.round(LONDON_HOURS * RATE), pax: 6,
      checks: { tail: false, crew: false, slots: false, range: false },
      dispatched: false, phase: "scheduled", aog: false, swapped: false, supplemental: false
    };
    state.hoursUsed = Math.round((state.hoursUsed + LONDON_HOURS) * 10) / 10;
    state.eaCopied = false;
    log("Share Owner confirmed DWC to FAB · 13.6 occupied hrs · tail A6-WR3 locked");
  }
  function confirmPeak() {
    if (state.peak && state.peak.confirmed) return;
    state.peak = { confirmed: true, hours: PEAK_HOURS, pax: 8, phase: "scheduled" };
    state.callout = "peak";
    state.hoursUsed = Math.round((state.hoursUsed + PEAK_HOURS) * 10) / 10;
    log("Share Owner confirmed Peak Eid RUH to GVA · 24-hr peak guarantee");
  }

  /* ---------- Dispatch actions ---------- */
  function triggerAog() {
    var b = state.london;
    if (!b || !b.confirmed) {
      tail("A6-WR3").status = "AOG";
      tail("A6-WR3").note = "Technical AOG at DWC";
      state.fleetAog = true;
      log("AOG declared on A6-WR3");
      return;
    }
    if (b.swapped || b.supplemental) return;
    b.aog = true;
    tail("A6-WR3").status = "AOG";
    tail("A6-WR3").note = "Technical AOG · recovery pending";
    log("AOG declared on assigned tail A6-WR3");
  }
  function executeSwap() {
    var b = state.london;
    if (b && b.confirmed) {
      if (b.swapped) return;
      b.swapped = true;
      b.aog = true;
      b.supplemental = false;
    }
    state.fleetAog = false;
    tail("A6-WR3").status = "AOG";
    tail("A6-WR3").note = "Technical AOG · owner moved to A6-WR5";
    tail("A6-WR5").status = "Assigned";
    tail("A6-WR5").note = "Interchange for Share 04 · 90 min";
    log("Fleet interchange swap A6-WR3 to A6-WR5 in 90 mins · $0 extra to owner");
  }
  function deployLift() {
    if (state.supplementalDraws > 0 && state.london && state.london.supplemental) return;
    state.recoveryReserve -= LIFT_COST;
    state.supplementalDraws += 1;
    var b = state.london;
    if (b && b.confirmed && !b.swapped) { b.supplemental = true; b.aog = true; }
    log("Capped supplemental lift deployed · " + money(LIFT_COST) + " drawn from OpCo Recovery Reserve");
  }

  /* ---------- Exports ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function downloadCsv(name, rows) {
    var csv = rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function billingRows() {
    var rows = MONTHS.map(function (m) { return { m: m.m, hrs: m.hrs }; });
    var b = state.london;
    if (b && b.confirmed) rows[2].hrs = Math.round((rows[2].hrs + LONDON_HOURS) * 10) / 10;
    if (state.peak && state.peak.confirmed) rows[2].hrs = Math.round((rows[2].hrs + PEAK_HOURS) * 10) / 10;
    return rows;
  }
  function statementCsv(kind) {
    var rows = [["Wadi Rum Charters · Simply Dry · " + (kind === "cfo" ? "Open-Ledger Audit" : "Share Owner Statement") + " (demo data)"]];
    rows.push(["Share", "1/8th Share · 100 occupied hrs/yr"]);
    rows.push([]);
    rows.push(["Month", "Monthly Management Fee (USD)", "Occupied Hours", "Occupied Variable (USD)", "Ferry / Repositioning Billed (USD)", "Reserve Allocation (USD)"]);
    var th = 0, tf = 0, tr = 0;
    billingRows().forEach(function (r) {
      var variable = Math.round(r.hrs * RATE);
      var reserve = Math.round(r.hrs * 1150);
      th += r.hrs; tf += 32000; tr += reserve;
      rows.push([r.m, 32000, hrs(r.hrs), variable, 0, reserve]);
    });
    rows.push(["YTD", tf, hrs(th), Math.round(th * RATE), 0, tr]);
    rows.push([]);
    rows.push(["Hours remaining", hrs(remaining())]);
    rows.push(["Engine & Airframe Reserve Escrow", "100% Ring-Fenced", 486000]);
    rows.push(["OpCo Recovery Reserve (USD)", state.recoveryReserve]);
    rows.push(["Fleet Occupied Ratio", "72% occupied vs 28% repositioning absorbed by OpCo"]);
    return rows;
  }

  function tripSheetText() {
    var b = state.london;
    var id = assignedTailId();
    var lines = [
      "WADI RUM CHARTERS · SIMPLY DRY · TRIP SHEET",
      "Share 04 · 1/8th Share",
      "",
      "Thu · Leg 1: Dubai DWC 0800 to London Farnborough (FAB)",
      "Sun · Leg 2: London Farnborough to Dubai DWC",
      "Aircraft: Bombardier Challenger 650 · " + id + (b && b.swapped ? " (fleet interchange)" : ""),
      "Status: " + tripStatusText(),
      "Occupied hours: 13.6 · Ferry billed to owner: $0",
      "",
      "Passengers (6):"
    ];
    PAX_LONDON.forEach(function (p, i) { lines.push((i + 1) + ". " + p.name + " · " + p.role + (p.warn ? " · PASSPORT EXPIRES IN 4 MONTHS" : "")); });
    lines.push("");
    lines.push("Departure: Jetex DWC Terminal" + (state.concierge.maybach ? " · Ramp-Side Maybach Transfer" : ""));
    lines.push("Arrival: TAG Farnborough · Ramp-Side Maybach to Central London");
    lines.push("Catering: " + (state.concierge.catering ? "Dry / Halal VIP Catering confirmed" : "Standard catering"));
    lines.push("Wi-Fi: " + (state.concierge.wifi ? "Ka-Band High-Speed on" : "Standard"));
    lines.push("");
    lines.push("Action: Passenger 4 passport expires in 4 months. UK ETA and passport validity to be confirmed before London FAB.");
    return lines.join("\n");
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    ta.remove();
  }

  /* ---------- Rendering ---------- */
  function renderPillrow() {
    var p = ownerPill();
    var r = ROLES[state.role];
    var chip = $("header-chip") || document.querySelector('[data-testid="header-chip"]');
    // Compact aircraft + role chip; the live tail status stays on the dot and in the drop panel.
    $("chipText").textContent = p.id + " · " + r.short;
    chip.setAttribute("aria-label", "Open controls and role switcher. " + p.id + " " + p.st + ", " + r.label);
    chip.className = "statuschip tailpill " + p.cls + (ui.drop ? " open" : "");
    chip.id = "tailPill";
    chip.setAttribute("data-testid", "header-chip");
    chip.setAttribute("aria-expanded", ui.drop ? "true" : "false");
    $("chipDot").setAttribute("data-testid", "tail-status");
    $("chipDot").setAttribute("title", p.st);
    chip.setAttribute("data-status", p.st);
    var panel = $("dropPanel");
    if (!ui.drop) { panel.hidden = true; panel.innerHTML = ""; return; }
    panel.hidden = false;
    panel.innerHTML =
      '<div class="droprow">' +
      '<button class="dropbtn ops" data-action="open-ops" data-testid="call-ops"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h3.5l1.8 4.4-2.2 1.4a11 11 0 0 0 5.1 5.1l1.4-2.2L19 14.5V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg><span>Call Ops</span></button>' +
      '<button class="dropbtn tour" data-action="tour-start-auto" data-testid="tour-btn" aria-label="Demo It For Me"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>Tour</span></button>' +
      '<button class="dropbtn" data-action="open-demo" data-testid="demo-btn" aria-label="Open Live Demo Controls">Demo</button>' +
      "</div>" +
      '<div class="dropstatus" data-testid="tail-pill"><span class="dot"></span><span>Active tail</span><b>' + esc(p.id) + ' · <span class="st" data-testid="drop-tail-status">' + esc(p.st) + "</span></b></div>" +
      '<div class="droplabel">Switch Role</div>' +
      '<div class="droproles" data-testid="role-switcher">' + ROLE_ORDER.map(function (k) {
        return '<button class="droprole' + (state.role === k ? " on" : "") + '" data-action="set-role" data-role="' + k + '" data-testid="role-' + k + '">' + ICON[k] + "<span>" + esc(ROLES[k].short) + "</span></button>";
      }).join("") + "</div>";
  }

  function renderTabbar() {
    var b = state.london;
    var queue = b && b.confirmed && !b.dispatched ? 1 : 0;
    $("tabbar").innerHTML = ROLE_ORDER.map(function (k) {
      var badge = (k === "dispatch" && queue) ? '<span class="nb">' + queue + "</span>" : "";
      return '<button class="navitem' + (state.role === k ? " on" : "") + '" data-action="set-role" data-role="' + k + '" data-testid="nav-' + k + '" aria-current="' + (state.role === k ? "page" : "false") + '">' + badge + ICON[k] + "<span>" + esc(ROLES[k].short) + "</span></button>";
    }).join("");
  }

  function footer() {
    return '<div class="footer" data-testid="demo-footer"><b>SIMPLY DRY</b> · Wadi Rum Charters · Demo v' + VERSION + '<br>Privileged and Confidential · Property of Legion Air LLC</div>';
  }
  function roleHead(k) {
    var r = ROLES[k];
    return '<div class="rolehead"><span class="eyebrow">' + esc(r.sub) + "</span><h2>" + esc(r.label) + "</h2><p>" + esc(r.desc) + "</p></div>";
  }

  /* Owner */
  function ownerKpis() {
    var rem = remaining();
    var peak = state.callout === "peak" || state.eidSurge;
    return '<div class="kpis" data-testid="owner-kpis">' +
      '<div class="kpi"><div class="k">Hours Remaining</div><div class="v" data-testid="hours-remaining">' + hrs(rem) + ' <small>/ 100.0 hrs</small></div><div class="bar"><i style="width:' + Math.max(0, Math.min(100, rem)) + '%"></i></div></div>' +
      '<div class="kpi"><div class="k">Call-Out Window</div><div class="v" data-testid="callout-window">' + (peak ? "24 hrs" : "10 hrs") + '</div><div class="s">' + (peak ? "Peak · Eid window" : "Standard · 24 hrs Peak") + "</div></div>" +
      "</div>";
  }
  function commandBar() {
    return '<form class="cmd' + (ui.listening ? " listening" : "") + '" id="cmdForm" data-testid="cmd-form" autocomplete="off">' +
      '<div class="cmdtext"><span class="cmdlabel">Ask Simply Dry</span><textarea id="cmdInput" data-testid="cmd-input" rows="1" enterkeyhint="send" placeholder="Book, check peak lift, or statement…" aria-label="Type your request">' + esc(state.draft) + '</textarea></div>' +
      '<button type="submit" class="cmdgo' + (state.draft ? " show" : "") + '" id="cmdGo" data-testid="cmd-go" aria-label="Send request">' + ICON.send + "</button>" +
      '<button type="button" class="mic' + (ui.listening ? " listening" : "") + '" data-action="voice" data-testid="mic-btn" aria-label="Speak your request">' + ICON.mic + "</button>" +
      "</form>" +
      (ui.voiceNote ? '<p class="hint" data-testid="voice-note">' + esc(ui.voiceNote) + "</p>" : "") +
      '<div class="chips">' +
      '<button class="chip" data-action="chip" data-key="london" data-testid="chip-london"><b>Book</b><span>Dubai DWC to London Farnborough, return Sunday</span></button>' +
      '<button class="chip" data-action="chip" data-key="peak" data-testid="chip-peak"><b>Peak</b><span>Peak Eid departure Riyadh to Geneva</span></button>' +
      '<button class="chip" data-action="chip" data-key="statement" data-testid="chip-statement"><b>Ledger</b><span>Open-Ledger statement and reserve balance</span></button>' +
      "</div>";
  }

  function missionCard() {
    var b = state.london;
    var locked = b && b.confirmed;
    return '<section class="card hi" data-answer-card data-testid="card-mission">' +
      '<div class="cardtop"><span class="eyebrow">Mission &amp; Interchange Brief</span><span class="tag ' + (locked ? "green" : "amber") + '">' + (locked ? "Tail Locked" : "Quote Ready") + "</span></div>" +
      '<h2 class="title">Dubai DWC to London Farnborough, return Sunday</h2>' +
      '<div class="legs">' +
      '<div class="leg"><span class="legno">1</span><div><div class="legline"><b>Thu 0800</b> · DWC <span class="arr">→</span> FAB · 6 pax</div><div class="legsub">7.2 hrs · winter westbound headwind check</div></div></div>' +
      '<div class="leg"><span class="legno">2</span><div><div class="legline"><b>Sun</b> · FAB <span class="arr">→</span> DWC · 6 pax</div><div class="legsub">6.4 hrs · return leg</div></div></div>' +
      "</div>" +
      '<div class="checks">' +
      '<div class="check"><span class="ci">✓</span><div><b>Winter range check passed.</b> Challenger 650 covers DWC to FAB westbound with winter headwinds, NBAA IFR reserves intact. 7.2 + 6.4 = <b>13.6 occupied hrs</b>.</div></div>' +
      '<div class="check warn"><span class="ci">!</span><div><b>Farnborough (FAB) slot</b> requested for Thursday arrival. Luton noted only as the 2026 summer night-curfew alternate; no curfew conflict on these dates.</div></div>' +
      '<div class="check"><span class="ci">✓</span><div><b>Interchange:</b> any of the 6 Challenger 650s can fly your share. Assigned tail <b>A6-WR3</b>, hot standby A6-WR5.</div></div>' +
      "</div>" +
      '<div class="quote" data-testid="mission-quote">' +
      '<div class="qrow"><span>Occupied hours</span><span>13.6 × $5,875</span></div>' +
      '<div class="qrow"><span>Ferry / Repositioning billed to owner</span><span class="zero">$0</span></div><div class="zerobadge" data-testid="zero-ferry">$0 Ferry / Repositioning</div>' +
      '<div class="qrow total"><span>Occupied-hour quote</span><span data-testid="mission-total">$79,900</span></div>' +
      "</div>" +
      verdictHtml("Simply Dry", locked ? "Tail A6-WR3 locked. Dispatch, your EA, and the Program CFO have the booking live." : "Feasible. Lock A6-WR3 and Dispatch will run the four readiness checks.", locked ? "good" : "") +
      '<div class="actions">' +
      (locked
        ? '<button class="btn done grow" disabled data-testid="locked-state">✓ Tail ' + esc(assignedTailId()) + " Locked · " + hrs(LONDON_HOURS) + " hrs deducted</button>"
        : '<button class="btn primary grow" data-action="confirm-london" data-testid="confirm-lock">Confirm &amp; Lock Tail</button>') +
      "</div></section>";
  }

  function peakCard() {
    var p = state.peak;
    var done = p && p.confirmed;
    return '<section class="card hi" data-answer-card data-testid="card-peak">' +
      '<div class="cardtop"><span class="eyebrow">Peak-Day Call-Out &amp; Recovery Guarantee</span><span class="tag amber">Peak · Eid</span></div>' +
      '<h2 class="title">Riyadh RUH to Geneva GVA, tomorrow 1000 · 8 pax</h2>' +
      '<div class="checks">' +
      '<div class="check warn"><span class="ci">!</span><div><b>24-hr peak notice.</b> Tomorrow 1000 sits inside the 24-hr peak call-out window, and the request is accepted under the peak guarantee.</div></div>' +
      '<div class="check"><span class="ci">✓</span><div><b>Guaranteed lift</b> via fleet interchange <b>A6-WR5</b> (hot standby, DWC) or pre-vetted, capped supplemental lift.</div></div>' +
      '<div class="check"><span class="ci">✓</span><div><b>Zero surge surprise.</b> Same $5,875 occupied-hour rate, $0 ferry. Any recovery lift is funded by the OpCo Recovery Reserve, never billed to you.</div></div>' +
      "</div>" +
      '<div class="quote"><div class="qrow"><span>Occupied hours (est.)</span><span>11.6 × $5,875</span></div><div class="qrow"><span>Peak surcharge</span><span class="zero">$0</span></div><div class="qrow total"><span>Occupied-hour quote</span><span>$68,150</span></div></div>' +
      verdictHtml("Recovery Guarantee", "Your departure is guaranteed. If the assigned tail goes AOG, interchange or capped supplemental lift covers it at no extra cost.", "good") +
      '<div class="actions">' +
      (done
        ? '<button class="btn done grow" disabled data-testid="peak-confirmed">✓ Peak Request Confirmed · 24-hr Guarantee</button>'
        : '<button class="btn primary grow" data-action="confirm-peak" data-testid="confirm-peak">Confirm Peak Request</button>') +
      "</div></section>";
  }

  function statementSummaryCard() {
    return '<section class="card" data-answer-card data-testid="card-statement">' +
      '<div class="cardtop"><span class="eyebrow">Open-Ledger Summary</span><span class="tag green">Live</span></div>' +
      '<h2 class="title">Your statement and reserve balance</h2>' +
      '<div class="rows">' +
      '<div class="row"><span>Monthly management fee</span><span class="rv">$32,000/mo</span></div>' +
      '<div class="row"><span>YTD occupied hrs</span><span class="rv" data-testid="ytd-hours">' + hrs(state.hoursUsed) + " hrs</span></div>" +
      '<div class="row"><span>Ferry / repositioning billed</span><span class="rv zero">$0 ferry billed</span></div>' +
      '<div class="row"><span>Engine / airframe reserve (ring-fenced)</span><span class="rv">$486,000</span></div>' +
      "</div>" +
      '<div class="actions"><button class="btn secondary grow" data-action="open-statement" data-testid="open-statement">Open Full Statement</button>' +
      '<button class="btn primary grow" data-action="export-statement" data-testid="export-statement-inline">Export .csv</button></div>' +
      "</section>";
  }

  function unknownCard(text) {
    return '<section class="card" data-answer-card data-testid="card-unknown"><div class="cardtop"><span class="eyebrow">Simply Dry</span></div>' +
      '<h2 class="title">Let me point you to the right desk</h2><p class="body" style="margin-top:8px">I could not match “' + esc(text) + '” to a booking, a peak request, or your statement. Try one of the sample prompts above.</p></section>';
  }

  function confirmedTripCard() {
    var b = state.london;
    if (!b || !b.confirmed) return "";
    var c = state.concierge;
    function tg(key, label, sub) {
      return '<button class="toggle' + (c[key] ? " on" : "") + '" data-action="concierge" data-key="' + key + '" data-testid="concierge-' + key + '" role="switch" aria-checked="' + (c[key] ? "true" : "false") + '"><span><span class="tl">' + label + '</span><span class="ts" style="display:block">' + sub + '</span></span><span class="sw"></span></button>';
    }
    return '<section class="card" data-testid="confirmed-trip">' +
      '<div class="cardtop"><span class="eyebrow">Confirmed Trip · Concierge</span><span class="tag ' + (b.aog && !b.swapped && !b.supplemental ? "red" : "sky") + '" data-testid="owner-trip-status">' + esc(tripStatusText()) + "</span></div>" +
      '<h2 class="title">DWC → FAB · Thursday 0800 · ' + esc(assignedTailId()) + "</h2>" +
      '<div class="rows" style="margin-top:6px">' +
      tg("catering", "Dry / Halal VIP Catering", "Loaded at Jetex DWC") +
      tg("maybach", "Ramp-Side Maybach Transfer", "DWC departure and TAG Farnborough arrival") +
      tg("wifi", "Wi-Fi Ka-Band High-Speed", "Streaming and video calls en route") +
      "</div></section>";
  }

  function statementCard() {
    var rows = billingRows();
    var th = 0;
    var body = rows.map(function (r) {
      th += r.hrs;
      return "<tr><td>" + esc(r.m.replace(" 2026", "")) + "</td><td>$32,000</td><td>" + hrs(r.hrs) + '</td><td class="zero">$0</td><td>' + money(r.hrs * 1150) + "</td></tr>";
    }).join("");
    var tr = rows.reduce(function (a, r) { return a + Math.round(r.hrs * 1150); }, 0);
    return '<section class="card" data-testid="statement-card">' +
      '<div class="cardtop"><span class="eyebrow">Owner\'s Open-Ledger Statement</span><span class="tag green">100% Ring-Fenced</span></div>' +
      '<h2 class="title">Share 04 · 1/8th Share</h2>' +
      '<table class="tbl" data-testid="statement-table"><thead><tr><th>Month</th><th>Monthly Fee</th><th>Occ. Hrs</th><th>Ferry</th><th>Reserve</th></tr></thead><tbody>' +
      body +
      '<tr class="total"><td>YTD</td><td>$96,000</td><td>' + hrs(th) + '</td><td class="zero">$0</td><td>' + money(tr) + "</td></tr>" +
      "</tbody></table>" +
      '<div class="rows">' +
      '<div class="row"><span>Hours remaining</span><span class="rv">' + hrs(remaining()) + " / 100.0 hrs</span></div>" +
      '<div class="row"><span>Engine &amp; airframe reserve escrow</span><span class="rv">$486,000</span></div>' +
      '<div class="row"><span>Occupied variable rate</span><span class="rv">$5,875/hr</span></div>' +
      "</div>" +
      '<p class="note">Reserve Allocation is the engine and airframe reserve portion inside the occupied-hour rate, held in the ring-fenced escrow. Repositioning is absorbed by OpCo and never billed to the share owner.</p>' +
      '<div class="actions"><button class="btn primary full" data-action="export-statement" data-testid="export-statement">Export Statement CSV</button></div>' +
      "</section>";
  }

  function renderOwner() {
    var a = state.answer;
    var html = '<div class="stack">' + ownerKpis() + commandBar();
    if (a) {
      if (a.kind === "london") html += missionCard();
      else if (a.kind === "peak") html += peakCard();
      else if (a.kind === "statement") html += statementSummaryCard();
      else html += unknownCard(a.text);
    }
    html += confirmedTripCard();
    if (state.statementOpen || (a && a.kind === "statement" && state.statementOpen)) html += statementCard();
    if (!state.statementOpen) {
      html += '<div class="actions" style="margin-top:0"><button class="btn secondary full" data-action="open-statement" data-testid="statement-toggle">View Open-Ledger Statement</button></div>';
    }
    html += footer() + "</div>";
    return html;
  }

  /* Dispatch */
  function fleetBoard() {
    var b = state.london;
    var assigned = assignedTailId();
    return '<section class="card" data-testid="fleet-board"><div class="cardtop"><span class="eyebrow">Live 6-Tail Fleet Board</span><span class="tag">Challenger 650</span></div>' +
      '<div class="fleet">' + state.tails.map(function (t) {
        var st = t.status;
        var note = t.note;
        if (t.id === "A6-WR3" && b && b.confirmed && !b.aog && !state.fleetAog) { st = b.phase === "airborne" && !b.swapped ? "Airborne" : (b.dispatched ? PHASE_LABEL[b.phase] : "Locked"); note = "Share 04 · DWC to FAB"; }
        if ((t.id === "A6-WR5" && b && b.swapped) ) { st = b.phase === "scheduled" ? "Assigned" : PHASE_LABEL[b.phase]; }
        var cls = st === "AOG" ? "red" : st === "Maintenance" ? "amber" : st === "Airborne" ? "sky" : st === "Standby" ? "amber" : "green";
        var isAog = st === "AOG";
        var isAssigned = t.id === assigned && b && b.confirmed;
        return '<div class="tail' + (isAog ? " aog" : isAssigned ? " assigned" : "") + '" data-testid="tail-' + t.id + '"><div><div class="tid">' + t.id + '</div><div class="tmeta">' + t.base + '</div></div>' +
          '<div class="tmeta"><b>' + esc(note) + '</b><br>3.5 pilots/tail · Legal</div><span class="tag ' + cls + '" data-testid="tail-status-' + t.id + '">' + esc(st) + "</span></div>";
      }).join("") + "</div>" +
      '<p class="note">Crew standard: 3.5 pilots per tail · 21 pilots across 6 tails. Hubs DWC, AUH, MCT, RUH, plus Europe FAB and GVA.</p></section>';
  }

  function bookingQueue() {
    var b = state.london;
    var items = [];
    if (b && b.confirmed) items.push("london");
    if (state.peak && state.peak.confirmed) items.push("peak");
    var html = '<div class="sechead">Incoming Owner Bookings' + (items.length ? '<span class="badge">' + items.length + "</span>" : "") + "</div>";
    if (!items.length) {
      html += '<section class="card" data-testid="queue-empty"><p class="body">No incoming owner bookings yet. When the Share Owner taps Confirm &amp; Lock Tail, the booking lands here live.</p></section>';
    }
    if (b && b.confirmed) {
      var keys = [["tail", "Tail Assigned"], ["crew", "Crew Duty Legal"], ["slots", "Slots &amp; Overflight Permits"], ["range", "Winter Range / Fuel Plan"]];
      var all = keys.every(function (k) { return b.checks[k[0]]; });
      html += '<section class="card hi" data-testid="booking-london"><div class="cardtop"><span class="eyebrow">Share 04 · Owner Booking</span><span class="tag ' + (b.dispatched ? "green" : "amber") + '">' + (b.dispatched ? "Dispatched" : "Awaiting Dispatch") + "</span></div>" +
        '<h2 class="title">DWC → FAB · Thu 0800 · 6 pax · return Sun</h2>' +
        '<p class="small muted" style="margin-top:4px">13.6 occupied hrs · Assigned ' + esc(b.swapped ? "A6-WR5 (interchange)" : "A6-WR3") + " · $0 ferry to owner</p>" +
        '<div class="rchecks">' + keys.map(function (k) {
          return '<button class="rcheck' + (b.checks[k[0]] ? " on" : "") + '" data-action="ready-check" data-key="' + k[0] + '" data-testid="ready-' + k[0] + '" aria-pressed="' + (b.checks[k[0]] ? "true" : "false") + '"><span class="box">✓</span><span>' + k[1] + "</span></button>";
        }).join("") + "</div>" +
        '<div class="actions">' + (b.dispatched
          ? '<button class="btn done full" disabled data-testid="dispatched-state">✓ Tail ' + esc(b.swapped ? "A6-WR5" : "A6-WR3") + " Confirmed &amp; Dispatched</button>"
          : '<button class="btn primary full" data-action="confirm-dispatch" data-testid="confirm-dispatch"' + (all ? "" : "") + ">Confirm Tail &amp; Dispatch</button>") + "</div>" +
        (b.dispatched ? progression(b) : "") +
        "</section>";
      html += recoveryCard(b);
    }
    if (state.peak && state.peak.confirmed) {
      html += '<section class="card" data-testid="booking-peak"><div class="cardtop"><span class="eyebrow">Share 04 · Peak Request</span><span class="tag amber">Peak · 24-hr</span></div>' +
        '<h2 class="title">RUH → GVA · Tomorrow 1000 · 8 pax</h2><p class="small muted" style="margin-top:4px">Guaranteed lift via interchange A6-WR5 or capped supplemental lift · zero surge to owner.</p></section>';
    }
    return html;
  }

  function progression(b) {
    var idx = PHASES.indexOf(b.phase);
    return '<div class="sechead" style="padding-top:12px">Live Flight Progression</div><div class="prog" data-testid="progression">' + PHASES.map(function (p, i) {
      return '<button class="pstep' + (i === idx ? " now" + (p === "airborne" ? " air" : "") : i < idx ? " past" : "") + '" data-action="set-phase" data-phase="' + p + '" data-testid="phase-' + p + '">' + PHASE_LABEL[p] + "</button>";
    }).join("") + '</div><p class="note">Scheduled → Preflight → Airborne → Landed. The Owner tail pill and the EA trip card sync live.</p>';
  }

  function recoveryCard(b) {
    var status = b.swapped ? '<span class="tag amber">Swapped to A6-WR5</span>' : b.supplemental ? '<span class="tag amber">Supplemental Lift</span>' : b.aog ? '<span class="tag red">AOG</span>' : '<span class="tag green">No AOG</span>';
    var msg = "";
    if (b.swapped) msg = verdictHtml("Recovery", "Fleet interchange swap A6-WR3 → A6-WR5 completed in 90 mins at $0 extra to owner. Owner tail pill now shows A6-WR5.", "good");
    else if (b.supplemental) msg = verdictHtml("Recovery", "Capped supplemental lift deployed. $65,000 drawn from the OpCo Recovery Reserve, $0 billed to the owner.", "good");
    else if (b.aog) msg = verdictHtml("AOG", "Assigned tail A6-WR3 is AOG. Execute the fleet interchange swap or deploy capped supplemental lift.", "bad");
    return '<section class="card' + (b.aog && !b.swapped && !b.supplemental ? " alert" : "") + '" data-testid="recovery-card"><div class="cardtop"><span class="eyebrow">AOG / Peak-Day Recovery</span>' + status + "</div>" +
      '<h2 class="title">Recovery without owner delay</h2>' + msg +
      '<div class="actions"><button class="btn danger full" data-action="trigger-aog" data-testid="trigger-aog"' + (b.aog ? " disabled" : "") + ">" + (b.aog ? "AOG Declared on A6-WR3" : "Trigger AOG on Assigned Tail") + "</button></div>" +
      '<div class="actions" style="margin-top:9px"><button class="btn primary small" data-action="swap" data-testid="swap-interchange"' + (b.swapped ? " disabled" : "") + ">Execute Fleet Interchange Swap</button>" +
      '<button class="btn secondary small" data-action="deploy-lift" data-testid="deploy-lift"' + (b.supplemental ? " disabled" : "") + ">Deploy Capped Supplemental Lift</button></div>" +
      '<p class="note">Interchange: A6-WR3 → standby A6-WR5 in 90 mins at $0 extra to owner. Supplemental lift draws $65,000 from the ' + money(state.recoveryReserve) + " OpCo Recovery Reserve.</p></section>";
  }

  function renderDispatch() {
    return '<div class="stack">' + roleHead("dispatch") +
      (state.eidSurge ? '<section class="card hi" data-testid="eid-banner"><div class="cardtop"><span class="eyebrow">Eid Peak-Day Surge</span><span class="tag amber">Injected</span></div><p class="body" style="margin-top:6px">Peak demand across RUH, DWC, and AUH. Call-out window moves to 24 hrs Peak. Hot standby A6-WR5 held for interchange.</p></section>' : "") +
      fleetBoard() + bookingQueue() + footer() + "</div>";
  }

  /* EA */
  function renderEa() {
    var b = state.london;
    var html = '<div class="stack">' + roleHead("ea");
    if (!b || !b.confirmed) {
      html += '<section class="card" data-testid="ea-empty"><p class="body">No confirmed trip yet. Once the Share Owner confirms a booking, the trip card, manifest, and handoffs appear here automatically.</p></section>';
      html += footer() + "</div>";
      return html;
    }
    var id = assignedTailId();
    var st = tripStatusText();
    html += '<section class="card hi" data-testid="ea-trip"><div class="cardtop"><span class="eyebrow">Trip Card · Synced Live</span><span class="tag ' + (b.aog && !b.swapped && !b.supplemental ? "red" : b.phase === "airborne" ? "sky" : "green") + '" data-testid="ea-status">' + esc(st) + "</span></div>" +
      '<h2 class="title">Dubai DWC → London Farnborough</h2>' +
      '<div class="legs">' +
      '<div class="leg"><span class="legno">1</span><div><div class="legline"><b>Thu 0800</b> · DWC <span class="arr">→</span> FAB</div><div class="legsub">Challenger 650 · ' + esc(id) + (b.swapped ? " · fleet interchange" : "") + "</div></div></div>" +
      '<div class="leg"><span class="legno">2</span><div><div class="legline"><b>Sun</b> · FAB <span class="arr">→</span> DWC</div><div class="legsub">Return · 6 pax</div></div></div>' +
      "</div></section>";
    html += '<section class="card" data-testid="ea-manifest"><div class="cardtop"><span class="eyebrow">Passenger Manifest</span><span class="tag">6 pax</span></div><div class="rows" style="margin-top:6px">' +
      PAX_LONDON.map(function (p, i) {
        return '<div class="pax"><span class="pn">' + (i + 1) + '</span><span class="pname">' + esc(p.name) + "<small>" + esc(p.role) + " · " + esc(p.passport) + "</small></span>" + (p.warn ? '<span class="tag amber">Check</span>' : '<span class="tag green">OK</span>') + "</div>";
      }).join("") + "</div>" +
      '<div class="warnbox" data-testid="passport-warning"><span>⚠</span><div><b>UK ETA / Passport Expiry Catch:</b> Passenger 4 passport expires in 4 months – flag before London FAB. UK ETA and six-month validity rule to be confirmed.</div></div></section>';
    html += '<section class="card" data-testid="ea-handoff"><div class="cardtop"><span class="eyebrow">FBO &amp; Ground Handoff</span></div><div class="rows">' +
      '<div class="row"><span>Departure FBO</span><span class="rv">Jetex DWC Terminal</span></div>' +
      '<div class="row"><span>Arrival FBO</span><span class="rv">TAG Farnborough</span></div>' +
      '<div class="row"><span>Ground car</span><span class="rv">' + (state.concierge.maybach ? "Ramp-Side Maybach" : "Standard sedan") + "</span></div>" +
      '<div class="row"><span>Handoff</span><span class="rv">Jetex DWC → TAG FAB Maybach</span></div>' +
      '<div class="row"><span>Halal VIP catering</span><span class="rv ' + (state.concierge.catering ? "zero" : "") + '" data-testid="ea-catering">' + (state.concierge.catering ? "Confirmed · Dry / Halal VIP" : "Standard catering") + "</span></div>" +
      "</div>" +
      '<div class="actions"><button class="btn primary full' + (state.eaCopied ? " done" : "") + '" data-action="copy-trip" data-testid="copy-trip">' + (state.eaCopied ? "✓ Trip Sheet Copied" : "Copy Trip Sheet") + "</button></div>" +
      (state.eaCopied ? '<pre class="sheetpre" data-testid="trip-sheet-preview">' + esc(tripSheetText()) + "</pre>" : "") +
      "</section>";
    html += footer() + "</div>";
    return html;
  }

  /* CFO */
  function renderCfo() {
    var rows = billingRows();
    var th = 0;
    var body = rows.map(function (r) {
      th += r.hrs;
      return "<tr><td>" + esc(r.m.replace(" 2026", "")) + "</td><td>$32,000</td><td>" + hrs(r.hrs) + '</td><td class="zero">$0</td><td>' + money(r.hrs * 1150) + "</td></tr>";
    }).join("");
    var tr = rows.reduce(function (a, r) { return a + Math.round(r.hrs * 1150); }, 0);
    var drawn = RESERVE_START - state.recoveryReserve;
    return '<div class="stack">' + roleHead("cfo") +
      '<div class="kpis3">' +
      '<div class="kpi" data-testid="cfo-escrow"><div class="k">Engine &amp; Airframe Reserve Escrow</div><div class="v">$486,000</div><div class="s" style="color:#5BE39A;font-weight:600">100% Ring-Fenced</div></div>' +
      '<div class="kpi" data-testid="cfo-recovery"><div class="k">OpCo Recovery Reserve</div><div class="v" data-testid="recovery-balance">' + money(state.recoveryReserve) + '</div><div class="s">' + (drawn ? money(drawn) + " drawn · supplemental lift" : "Starting balance · fully funded") + "</div></div>" +
      "</div>" +
      '<section class="card" data-testid="cfo-ratio"><div class="cardtop"><span class="eyebrow">Fleet Occupied Ratio</span><span class="tag">6 tails</span></div>' +
      '<div class="ratio"><i style="width:72%"></i><u></u></div>' +
      '<div class="legend"><span><span class="lk"></span><b>72%</b> occupied</span><span><span class="lk b"></span><b>28%</b> repositioning</span></div>' +
      '<p class="note">Repositioning is absorbed by OpCo, never billed to share owner. Owners pay occupied hours only, at $5,875/hr.</p></section>' +
      '<section class="card" data-testid="cfo-billing"><div class="cardtop"><span class="eyebrow">Owner YTD Monthly Billing</span><span class="tag">Share 04</span></div>' +
      '<table class="tbl" data-testid="cfo-table"><thead><tr><th>Month</th><th>Monthly Fee</th><th>Occ. Hrs</th><th>Ferry</th><th>Reserve</th></tr></thead><tbody>' + body +
      '<tr class="total"><td>YTD</td><td>$96,000</td><td data-testid="cfo-ytd-hrs">' + hrs(th) + '</td><td class="zero">$0</td><td>' + money(tr) + "</td></tr></tbody></table>" +
      '<div class="actions"><button class="btn primary full" data-action="export-ledger" data-testid="export-ledger">Export Open-Ledger CSV</button></div></section>' +
      (state.activity.length ? '<section class="card" data-testid="activity-log"><div class="cardtop"><span class="eyebrow">Open-Ledger Activity</span></div><div class="rows">' + state.activity.map(function (a) { return '<div class="row"><span>' + esc(a.text) + '</span><span class="rv muted">' + esc(a.t) + "</span></div>"; }).join("") + "</div></section>" : "") +
      footer() + "</div>";
  }

  function render(keepScroll) {
    var view = $("view");
    var top = view.scrollTop;
    renderPillrow();
    renderTabbar();
    var html = state.role === "dispatch" ? renderDispatch() : state.role === "ea" ? renderEa() : state.role === "cfo" ? renderCfo() : renderOwner();
    view.innerHTML = html;
    view.scrollTop = keepScroll ? top : 0;
    renderOverlay();
    renderNarrator();
    save();
    if (tour.active && tour.spotSel) spot(tour.spotSel, true);
    fitCmd();
  }
  function fitCmd() {
    var inp = $("cmdInput");
    if (!inp || inp.tagName !== "TEXTAREA") return;
    inp.style.height = "auto";
    inp.style.height = Math.max(44, inp.scrollHeight) + "px";
  }

  /* ---------- Overlays ---------- */
  function renderOverlay() {
    var o = $("overlay");
    if (!ui.overlay) { o.hidden = true; o.innerHTML = ""; return; }
    o.hidden = false;
    if (ui.overlay === "roles") {
      o.innerHTML = '<div class="sheet" role="dialog" aria-label="Switch role"><div class="grab"></div><div class="sheethead"><h2>Switch Role</h2><button class="xbtn" data-action="close-overlay" aria-label="Close">×</button></div>' +
        ROLE_ORDER.map(function (k) {
          return '<button class="roleopt' + (state.role === k ? " on" : "") + '" data-action="set-role" data-role="' + k + '" data-testid="role-' + k + '"><span class="ri">' + ICON[k] + '</span><span class="rt"><b>' + esc(ROLES[k].label) + "</b><small>" + esc(ROLES[k].desc) + "</small></span></button>";
        }).join("") + "</div>";
    } else if (ui.overlay === "ops") {
      o.innerHTML = '<div class="sheet" role="dialog" aria-label="Call Ops" data-testid="ops-sheet"><div class="grab"></div><div class="sheethead"><h2>Call Ops</h2><button class="xbtn" data-action="close-overlay" aria-label="Close">×</button></div>' +
        '<p class="body">Reach the Wadi Rum Charters Operations Desk, 24/7. Dispatch confirms your tail, crew, slots, and recovery lift.</p>' +
        '<div class="rows"><div class="row"><span>Ops Desk</span><span class="rv">24/7 · DWC Operations</span></div><div class="row"><span>Assigned tail</span><span class="rv">' + esc(ownerPill().id + " · " + ownerPill().st) + '</span></div><div class="row"><span>Recovery line</span><span class="rv">Fleet interchange · A6-WR5 standby</span></div></div>' +
        '<form id="opsForm" class="demogrid"><button type="submit" class="btn primary full" data-testid="ops-callback">Request Ops Callback</button></form>' +
        '<p class="note" id="opsDone"></p>' +
        '<div class="footer">Privileged and Confidential · Property of Legion Air LLC</div></div>';
    } else if (ui.overlay === "demo") {
      o.innerHTML = '<div class="sheet" role="dialog" aria-label="Demo Controls" data-testid="demo-drawer"><div class="grab"></div><div class="sheethead"><h2>Demo Controls</h2><button class="xbtn" data-action="close-overlay" aria-label="Close">×</button></div>' +
        '<p class="note" style="margin-top:0">Drive the live demo by hand. Every change syncs across all four roles.</p>' +
        '<div class="demogrid">' +
        '<button class="btn primary full" data-action="tour-start-auto" data-testid="demo-tour-auto">Demo It For Me · Auto-Play</button>' +
        '<button class="btn secondary full" data-action="tour-start-step" data-testid="demo-tour-step">Demo It For Me · Click-to-Advance</button>' +
        '<button class="btn secondary full" data-action="inject-eid" data-testid="inject-eid">Inject Eid Peak-Day Surge</button>' +
        '<button class="btn secondary full" data-action="trigger-aog" data-testid="demo-trigger-aog">Trigger AOG on Active Tail</button>' +
        '<button class="btn secondary full" data-action="deploy-lift" data-testid="demo-deploy-lift">Deploy Capped Supplemental Lift (−$65k Recovery Reserve)</button>' +
        '<button class="btn danger full" data-action="reset-demo" data-testid="reset-demo">Reset Demo</button>' +
        "</div>" +
        '<div class="rows"><div class="row"><span>OpCo Recovery Reserve</span><span class="rv" data-testid="demo-reserve">' + money(state.recoveryReserve) + '</span></div><div class="row"><span>Assigned tail</span><span class="rv">' + esc(ownerPill().id + " · " + ownerPill().st) + "</span></div></div>" +
        '<div class="footer">Privileged and Confidential · Property of Legion Air LLC</div></div>';
    }
  }

  function toast(text) {
    var t = $("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(function () { t.hidden = true; }, 2000);
  }

  /* ---------- Actions ---------- */
  var actions = {
    "set-role": function (el) { state.role = el.dataset.role; ui.overlay = null; ui.drop = false; render(); },
    "open-roles": function () { ui.drop = !ui.drop; renderPillrow(); },
    "toggle-drop": function () { ui.drop = !ui.drop; renderPillrow(); },
    "open-ops": function () { ui.drop = false; ui.overlay = "ops"; renderPillrow(); renderOverlay(); },
    "open-demo": function () { ui.drop = false; ui.overlay = "demo"; renderPillrow(); renderOverlay(); },
    "close-overlay": function () { ui.overlay = null; renderOverlay(); },
    "chip": function (el) { runPrompt(PROMPTS[el.dataset.key]); },
    "voice": function () { startVoice(); },
    "confirm-london": function () { confirmLondon(); render(true); toast("Tail A6-WR3 locked · posted to Dispatch, EA, and CFO."); },
    "confirm-peak": function () { confirmPeak(); state.callout = "peak"; render(true); toast("Peak request confirmed under the 24-hr guarantee."); },
    "concierge": function (el) { var k = el.dataset.key; state.concierge[k] = !state.concierge[k]; render(true); },
    "open-statement": function () { state.statementOpen = true; render(true); var c = document.querySelector('[data-testid="statement-card"]'); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); },
    "export-statement": function () { downloadCsv("simply-dry-owner-statement.csv", statementCsv("owner")); toast("Statement CSV downloaded."); },
    "export-ledger": function () { downloadCsv("simply-dry-open-ledger.csv", statementCsv("cfo")); toast("Open-Ledger CSV downloaded."); },
    "ready-check": function (el) { var b = state.london; if (!b) return; var k = el.dataset.key; b.checks[k] = !b.checks[k]; render(true); },
    "confirm-dispatch": function () {
      var b = state.london; if (!b || !b.confirmed) return;
      b.checks = { tail: true, crew: true, slots: true, range: true };
      b.dispatched = true; b.phase = "scheduled";
      log("Dispatch confirmed tail A6-WR3 and dispatched");
      render(true); toast("Tail A6-WR3 confirmed and dispatched.");
    },
    "set-phase": function (el) {
      var b = state.london; if (!b) return;
      b.phase = el.dataset.phase;
      log("Flight status " + PHASE_LABEL[b.phase] + " · " + assignedTailId());
      render(true);
    },
    "trigger-aog": function () { triggerAog(); ui.overlay = null; render(true); toast("AOG declared on A6-WR3."); },
    "swap": function () { executeSwap(); render(true); toast("Interchange swap to A6-WR5 · $0 extra to owner."); },
    "deploy-lift": function () { deployLift(); ui.overlay = null; render(true); toast("Supplemental lift deployed · −$65,000 Recovery Reserve."); },
    "inject-eid": function () { state.eidSurge = true; state.callout = "peak"; log("Eid Peak-Day Surge injected"); ui.overlay = null; render(); toast("Eid Peak-Day Surge injected · 24-hr peak call-out."); },
    "copy-trip": function () {
      copyText(tripSheetText()).then(function () {
        state.eaCopied = true; render(true); toast("Trip sheet copied · ready to paste into iMessage or WhatsApp.");
      });
    },
    "reset-demo": function () {
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      state = freshState(); ui.overlay = null; ui.voiceNote = "";
      render(); toast("Demo reset.");
    }
  };

  document.addEventListener("click", function (e) {
    if (tour.active && !tour.done && e.isTrusted && !e.target.closest("#narrator")) {
      if (tour.mode === "auto" && tour.playing) {
        tour.playing = false;
        stopTourTimers();
        cancelSpeech();
        renderNarrator();
      }
    }
    if (ui.drop && !e.target.closest("#dropPanel") && !e.target.closest("#slimbar")) { ui.drop = false; renderPillrow(); }
    var overlay = $("overlay");
    if (e.target === overlay) { ui.overlay = null; renderOverlay(); return; }
    var el = e.target.closest("[data-action]");
    if (!el) return;
    var fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el); }
  });

  document.addEventListener("submit", function (e) {
    if (e.target.id === "opsForm") { e.preventDefault(); $("opsDone").textContent = "Callback requested. Wadi Rum Ops will call you shortly."; log("Ops callback requested"); save(); return; }
    if (e.target.id === "cmdForm") { e.preventDefault(); runPrompt($("cmdInput").value); }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "cmdInput") {
      state.draft = e.target.value;
      var go = $("cmdGo");
      if (go) go.classList.toggle("show", !!state.draft);
      fitCmd();
      save();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.id === "cmdInput" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); runPrompt(e.target.value); }
  });

  function startVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { ui.voiceNote = "Voice input is not available in this browser. Type your request, or tap a sample prompt."; render(true); return; }
    try {
      var rec = new SR();
      rec.lang = "en-US"; rec.interimResults = false;
      ui.listening = true; ui.voiceNote = ""; render(true);
      rec.onresult = function (ev) {
        var text = ev.results[0][0].transcript;
        ui.listening = false;
        runPrompt(text);
      };
      rec.onerror = function () { ui.listening = false; ui.voiceNote = "Could not hear that. Try again, or type your request."; render(true); };
      rec.onend = function () { if (ui.listening) { ui.listening = false; render(true); } };
      rec.start();
    } catch (e) {
      ui.listening = false; ui.voiceNote = "Voice input is not available right now. Type your request instead."; render(true);
    }
  }

  /* ---------- Demo It For Me tour ---------- */
  var tour = { active: false, mode: "auto", playing: false, speed: 1, beat: 0, timer: null, typing: null, done: false, gen: 0, spotSel: null, voice: false };

  function tourDelay(ms) {
    return new Promise(function (resolve) {
      clearTimeout(tour.timer);
      tour.timer = setTimeout(resolve, ms / (tour.speed || 1));
    });
  }
  function clearSpot() {
    tour.spotSel = null;
    document.querySelectorAll(".spot").forEach(function (el) { el.classList.remove("spot"); });
  }
  function spot(sel, noScroll) {
    document.querySelectorAll(".spot").forEach(function (el) { el.classList.remove("spot"); });
    tour.spotSel = sel;
    var el = document.querySelector(sel);
    if (!el) return;
    el.classList.add("spot");
    if (!noScroll) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* ignore */ } }
  }
  function typeInto(text) {
    return new Promise(function (resolve) {
      var gen = tour.gen;
      var words = String(text).split(" ");
      var i = 0;
      state.draft = "";
      var form = $("cmdForm");
      if (form) { try { form.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ } }
      spot("#cmdForm");
      var input = $("cmdInput");
      if (input) input.value = "";
      function show(v) {
        state.draft = v;
        var inp = $("cmdInput");
        if (inp) {
          inp.value = v;
          fitCmd();
          var go = $("cmdGo");
          if (go) go.classList.toggle("show", !!v);
        }
      }
      function tick() {
        if (!tour.active || gen !== tour.gen) return resolve();
        i += 1;
        show(words.slice(0, i).join(" "));
        if (i >= words.length) {
          tour.typedDone = true;
          speak(text);
          // Hold so the viewer can read the finished request before it submits.
          tour.typing = setTimeout(function () { resolve(); }, 1400 / (tour.speed || 1));
          return;
        }
        tour.typing = setTimeout(tick, 340 / (tour.speed || 1));
      }
      tour.typing = setTimeout(tick, 420 / (tour.speed || 1));
    });
  }

  /* ---------- Voice narration (Web Speech API) ---------- */
  function speechOk() { return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function"; }
  function unlockSpeech() {
    if (!speechOk()) return;
    try {
      var u = new window.SpeechSynthesisUtterance(" ");
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
  function cancelSpeech() {
    if (!speechOk()) return;
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  function speak(text) {
    if (!tour.voice || !speechOk() || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text).replace(/&amp;/g, "and"));
      u.rate = tour.speed || 1;
      u.lang = "en-US";
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  var BEATS = [
    {
      cap: "Share Owner asks in plain English: a Mission Brief with the winter range check and $0 ferry.",
      run: async function () {
        state.role = "owner"; ui.overlay = null; state.answer = null; render();
        spot("#cmdForm");
        await typeInto(PROMPTS.london);
        if (!tour.active) return;
        runPrompt(PROMPTS.london);
        spot('[data-testid="card-mission"]');
      }
    },
    {
      cap: "Confirm & Lock Tail deducts 13.6 hrs and posts live to Dispatch, EA, and CFO.",
      run: async function () {
        state.role = "owner"; render(true);
        spot('[data-testid="confirm-lock"]');
        await tourDelay(1800);
        if (!tour.active) return;
        if (!(state.london && state.london.confirmed)) confirmLondon();
        render(true);
        spot('[data-testid="locked-state"]');
      }
    },
    {
      cap: "Dispatch confirms A6-WR3. An AOG hits, interchange swaps to A6-WR5 in 90 mins at $0 extra, then Airborne.",
      run: async function () {
        if (!(state.london && state.london.confirmed)) confirmLondon();
        state.role = "dispatch"; ui.overlay = null; render();
        spot('[data-testid="header-chip"]');
        await tourDelay(1150);
        var b = state.london;
        var keys = ["tail", "crew", "slots", "range"];
        for (var i = 0; i < keys.length; i++) {
          if (!tour.active) return;
          b.checks[keys[i]] = true;
          render(true);
          spot('[data-testid="ready-' + keys[i] + '"]');
          await tourDelay(700);
        }
        spot('[data-testid="confirm-dispatch"]');
        await tourDelay(1250);
        if (!tour.active) return;
        b.dispatched = true;
        log("Dispatch confirmed tail A6-WR3 and dispatched");
        render(true);
        spot('[data-testid="dispatched-state"]');
        await tourDelay(2100);
        if (!tour.active) return;
        if (!b.aog) { triggerAog(); render(true); }
        spot('[data-testid="trigger-aog"]');
        await tourDelay(1650);
        if (!tour.active) return;
        if (!b.swapped) { executeSwap(); render(true); }
        spot('[data-testid="recovery-card"]');
        await tourDelay(2100);
        if (!tour.active) return;
        b.phase = "airborne";
        log("Flight status Airborne · A6-WR5");
        render(true);
        spot('[data-testid="phase-airborne"]');
      }
    },
    {
      cap: "The EA has the synced trip, flags the Passenger 4 passport warning, and copies the trip sheet.",
      run: async function () {
        state.role = "ea"; ui.overlay = null; render();
        spot('[data-testid="passport-warning"]');
        await tourDelay(2400);
        if (!tour.active) return;
        spot('[data-testid="copy-trip"]');
        await tourDelay(1150);
        if (!tour.active) return;
        state.eaCopied = true;
        render(true);
        spot('[data-testid="copy-trip"]');
        toast("Trip sheet copied · ready to paste into iMessage or WhatsApp.");
      }
    },
    {
      cap: "CFO Open-Ledger: ring-fenced escrow, $0 ferry billed to the owner, live Recovery Reserve.",
      run: async function () {
        state.role = "cfo"; ui.overlay = null; render();
        spot('[data-testid="cfo-escrow"]');
        await tourDelay(2100);
        if (!tour.active) return;
        spot('[data-testid="cfo-recovery"]');
        await tourDelay(1950);
        if (!tour.active) return;
        spot('[data-testid="cfo-billing"]');
      }
    },
    {
      cap: "Back with the Share Owner: Peak Eid Riyadh to Geneva shows the 24-hr Peak Guarantee.",
      run: async function () {
        state.role = "owner"; ui.overlay = null; state.answer = null; state.statementOpen = false; render();
        spot("#cmdForm");
        await typeInto(PROMPTS.peak);
        if (!tour.active) return;
        runPrompt(PROMPTS.peak);
        spot('[data-testid="card-peak"]');
      }
    }
  ];

  function renderNarrator() {
    var n = $("narrator");
    if (!tour.active) { n.hidden = true; n.innerHTML = ""; document.getElementById("phone").classList.remove("touring"); return; }
    document.getElementById("phone").classList.add("touring");
    n.hidden = false;
    var voiceBtn = '<button class="nbtn voice' + (tour.voice ? " on" : "") + '" data-action="tour-voice" data-testid="tour-voice" aria-pressed="' + (tour.voice ? "true" : "false") + '" aria-label="Toggle voice narration">' + (tour.voice ? "🔊 Voice" : "🔇 Muted") + "</button>";
    var speeds = '<div class="nspeed" role="group" aria-label="Auto-Play speed" data-testid="tour-speed-group">' +
      [0.75, 1, 1.25].map(function (sp) {
        return '<button class="nbtn spd' + (tour.speed === sp ? " on" : "") + '" data-action="tour-speed" data-speed="' + sp + '" data-testid="tour-speed-' + String(sp).replace(".", "") + '" aria-pressed="' + (tour.speed === sp ? "true" : "false") + '">' + sp + "x</button>";
      }).join("") + "</div>";
    if (tour.done) {
      n.innerHTML = '<div class="nrow"><div class="tourdone" data-testid="tour-complete">Tour Complete – Try It Yourself</div></div>' +
        '<div class="nctrls"><button class="nbtn primary" data-action="tour-replay" data-testid="tour-replay">Replay</button>' +
        '<button class="nbtn" data-action="tour-close" data-testid="tour-close">Close</button></div>';
      return;
    }
    var beat = BEATS[tour.beat];
    var pauseLabel = tour.playing ? "Pause" : "Resume";
    n.innerHTML = '<div class="nbeat" data-testid="tour-beat">Beat ' + (tour.beat + 1) + " of " + BEATS.length + (tour.mode === "step" ? " · Click-to-Advance" : " · Auto-Play") + (tour.playing || tour.mode === "step" ? "" : " · Paused") + "</div>" +
      '<div class="ncap" data-testid="tour-caption">' + esc(beat ? beat.cap : "") + "</div>" +
      '<div class="nctrls">' +
      (tour.mode === "auto" ? '<button class="nbtn" data-action="tour-pause" data-testid="tour-pause">' + pauseLabel + "</button>" : '<button class="nbtn' + (tour.mode === "step" ? " on" : "") + '" data-action="tour-mode-auto" data-testid="tour-mode-auto">Auto</button>') +
      '<button class="nbtn primary" data-action="tour-next" data-testid="tour-next">Next</button>' +
      '<button class="nbtn" data-action="tour-close" data-testid="tour-stop" aria-label="Stop tour">Stop</button>' +
      voiceBtn + speeds +
      "</div>";
  }

  function stopTourTimers() { clearTimeout(tour.timer); tour.timer = null; }
  function stopTourTyping() { clearTimeout(tour.typing); tour.typing = null; }

  async function playBeat(index) {
    if (!tour.active) return;
    tour.beat = index;
    tour.done = false;
    renderNarrator();
    speak(BEATS[index].cap);
    var gen = tour.gen;
    await BEATS[index].run();
    if (!tour.active || gen !== tour.gen) return;
    renderNarrator();
    if (tour.mode === "auto" && tour.playing) {
      await tourDelay(4000);
      if (!tour.active || gen !== tour.gen || !tour.playing) return;
      if (index + 1 >= BEATS.length) finishTour();
      else playBeat(index + 1);
    }
  }

  function finishTour() {
    cancelSpeech();
    tour.done = true;
    tour.playing = false;
    clearSpot();
    renderNarrator();
  }

  function startTour(mode) {
    stopTourTimers();
    stopTourTyping();
    tour.gen += 1;
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    state = freshState();
    ui.overlay = null; ui.voiceNote = "";
    tour.active = true;
    tour.mode = mode || "auto";
    tour.playing = tour.mode === "auto";
    tour.speed = 1;
    tour.beat = 0;
    ui.drop = false;
    tour.done = false;
    tour.spotSel = null;
    render();
    playBeat(0);
  }

  function closeTour() {
    cancelSpeech();
    stopTourTimers();
    stopTourTyping();
    tour.gen += 1;
    tour.active = false;
    tour.playing = false;
    tour.done = false;
    clearSpot();
    renderNarrator();
  }

  actions["tour-start-auto"] = function () { unlockSpeech(); startTour("auto"); };
  actions["tour-voice"] = function () {
    tour.voice = !tour.voice;
    if (tour.voice) { unlockSpeech(); if (!tour.done) speak(BEATS[tour.beat] ? BEATS[tour.beat].cap : ""); }
    else cancelSpeech();
    renderNarrator();
  };
  actions["tour-start-step"] = function () { unlockSpeech(); startTour("step"); };
  actions["tour-replay"] = function () { startTour(tour.mode); };
  actions["tour-close"] = function () { closeTour(); };
  actions["tour-mode-auto"] = function () {
    tour.mode = "auto"; tour.playing = true; renderNarrator();
    if (!tour.done) {
      var gen = tour.gen;
      tourDelay(900).then(function () {
        if (!tour.active || gen !== tour.gen || !tour.playing || tour.mode !== "auto") return;
        if (tour.beat + 1 >= BEATS.length) finishTour(); else playBeat(tour.beat + 1);
      });
    }
  };
  actions["tour-mode-step"] = function () { tour.mode = "step"; tour.playing = false; stopTourTimers(); renderNarrator(); };
  actions["tour-pause"] = function () {
    if (tour.playing) { tour.playing = false; stopTourTimers(); cancelSpeech(); }
    else {
      tour.playing = true;
      var gen = tour.gen;
      tourDelay(500).then(function () {
        if (!tour.active || gen !== tour.gen || !tour.playing) return;
        if (tour.beat + 1 >= BEATS.length) finishTour(); else playBeat(tour.beat + 1);
      });
    }
    renderNarrator();
  };
  actions["tour-speed"] = function (el) {
    var sp = parseFloat(el.dataset.speed);
    if (sp === 0.75 || sp === 1 || sp === 1.25) tour.speed = sp;
    renderNarrator();
  };
  actions["tour-next"] = function () {
    if (tour.done) return;
    cancelSpeech();
    stopTourTimers();
    stopTourTyping();
    tour.gen += 1;
    if (tour.beat + 1 >= BEATS.length) finishTour();
    else { tour.playing = tour.mode === "auto"; playBeat(tour.beat + 1); }
  };

  /* ---------- Boot ---------- */
  render();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () { /* offline support optional */ }); });
  }
  window.SimplyDry = { version: VERSION, getState: function () { return JSON.parse(JSON.stringify(state)); } };
})();
