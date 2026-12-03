/* Cost estimate: a pre-tender estimate set out line by line, with the decisions that move it. */
(function () {
  "use strict";
  var A = window.App, P = A.P, C = P.cost, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, money = A.money, short = A.short;
  var open = {}, allLines = false, openLine = null;
  var KIND = { D: ["k-d", "Read off a drawing"], R: ["k-r", "Checked against a published rate"], A: ["k-a", "Allowance until you answer"], C: ["k-c", "Only if needed"] };
  function pct(v, d) { return (v * 100).toFixed(d == null ? 1 : d) + "%"; }
  function num(v) { return Math.round(v).toLocaleString("en-SG"); }
  function bar(low, work, high, max, off) {
    if (off) return "<span class='rb off'></span>";
    var l = low / max * 100, w = Math.max((high - low) / max * 100, .8), m = work / max * 100;
    return "<span class='rb'><i style='left:" + l + "%;width:" + w + "%'></i><b style='left:" + m + "%'></b></span>";
  }
  function effect(id) {
    var had = S.sw[id]; S.sw[id] = 1; var on = A.calc(); delete S.sw[id]; var off = A.calc(); if (had) S.sw[id] = 1;
    return { work: off.work.con - on.work.con, high: off.high.con - on.high.con };
  }

  function summary(m) {
    var mv = A.moved(), w = m.work, base = A.baseline(), saved = base.work.total - w.total, parts = [["Construction, paid to the builder", w.con, "c1"], ["Design and approvals", w.fee, "c2"], ["Project management, " + S.pm + "%", w.pm, "c3"]];
    if (w.cont) parts.splice(1, 0, ["Your contingency, " + S.cont + "%", w.cont, "c4"]);
    if (w.gst) parts.push(["GST, " + C.gst + "%", w.gst, "c5"]);
    $("#cp-sum").innerHTML =
      "<div class='sum-total'><em>Order of cost estimate, total project cost, " + (S.gst ? "including GST" : "excluding GST") + "</em><b>" + money(w.total) + "</b>" +
      "<span>" + money(w.con / C.area) + " per m² of construction over " + num(C.area) + " m². A feasibility estimate, not a tendered price, and subject to authority approvals. At this stage expect " + short(m.low.total) + " to " + short(m.high.total) + ".</span>" +
      "<button type='button' class='linkbtn' data-jump='cp-range'>Why the range is this wide ›</button>" +
      (mv.length ? "<p class='sum-note'>You are looking at your own settings: " + mv.join(", ") + ". With everything at its starting position the figure is <b>" + money(A.base0().work.total) + "</b>.<button type='button' class='linkbtn' data-reset>Back to starting figure</button></p>" : "") + "</div>" +
      "<div class='sum-right'><div class='sum-bar'>" + parts.map(function (p) { return "<i class='" + p[2] + "' style='flex:" + p[1] + "'></i>"; }).join("") + "</div>" +
      "<div class='sum-parts'>" + parts.map(function (p) { return "<div><i class='" + p[2] + "'></i><span>" + p[0] + "</span><b>" + money(p[1]) + "</b><em>" + pct(p[1] / w.total) + "</em></div>"; }).join("") +
      (saved > 1 ? "<div class='saved'><i></i><span>Taken off by the decisions you have switched on</span><b>" + money(saved) + "</b><em></em></div>" : "") + "</div></div>";
  }

  function controls() {
    $("#cp-ctl").innerHTML =
      "<label class='ctl wide'><span>Where tenders land in each line's range <b id='v-land'></b></span><input type='range' id='c-land' min='0' max='100' step='5' value='" + S.land + "'><small><i>Every line at its lowest</i><i>Every line at its highest</i></small></label>" +
      "<div class='ctl'><span>Project management</span><div class='seg sm' id='c-pm'>" + C.pmRates.map(function (r) { return "<button type='button' data-r='" + r + "' aria-pressed='" + (S.pm === r) + "'>" + r + "%</button>"; }).join("") + "</div></div>" +
      "<label class='ctl'><span>Your own contingency <b id='v-cont'></b></span><input type='range' id='c-cont' min='0' max='10' step='1' value='" + S.cont + "'></label>" +
      "<div class='ctl'><span>GST at " + C.gst + "%</span><div class='seg sm' id='c-gst'><button type='button' data-g='0' aria-pressed='" + !S.gst + "'>Without</button><button type='button' data-g='1' aria-pressed='" + !!S.gst + "'>With</button></div></div>";
    $("#c-land").oninput = function () { A.set("land", +this.value); };
    $("#c-cont").oninput = function () { A.set("cont", +this.value); };
    $("#c-pm").onclick = function (e) { var b = e.target.closest("button"); if (b) A.set("pm", +b.dataset.r); };
    $("#c-gst").onclick = function (e) { var b = e.target.closest("button"); if (b) A.set("gst", b.dataset.g === "1"); };
  }
  function ctlLabels() {
    $("#c-land").value = S.land; $("#c-cont").value = S.cont;
    $("#v-land").textContent = S.land === 0 ? "lowest" : S.land === 100 ? "highest" : S.land + "% of the way up";
    $("#v-cont").textContent = S.cont ? S.cont + "% of construction" : "none added";
    $$("#c-pm button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.r === S.pm); });
    $$("#c-gst button").forEach(function (b) { b.setAttribute("aria-pressed", (b.dataset.g === "1") === !!S.gst); });
  }

  function table(m) {
    var maxS = 0; m.secs.forEach(function (s) { maxS = Math.max(maxS, s.high); });
    var h = "<div class='tr th' role='row'><span>Ref</span><span>Item</span><span class='r'>Quantity</span><span class='r'>Rate</span><span class='r'>Low</span><span class='r'>Working</span><span class='r'>High</span><span>Low to high</span></div>";
    m.secs.forEach(function (s) {
      var isOpen = allLines || open[s.s.ref], asks = {}, nOpen = 0;
      s.lines.forEach(function (l) { (l.o.ask || []).forEach(function (n) { asks[n] = 1; }); });
      Object.keys(asks).forEach(function (n) { if (!S.asks[n]) nOpen++; });
      h += "<div class='tr sec" + (isOpen ? " open" : "") + "' role='row' data-sec='" + s.s.ref + "' tabindex='0' id='sec-" + s.s.ref + "'>" +
        "<span class='ref'>" + s.s.ref + "</span><span class='nm'><b>" + esc(s.s.name) + "</b><small>" + s.lines.length + " lines · " + money(s.work / C.area) + " per m²" + (nOpen ? " · <u>" + nOpen + " answer" + (nOpen > 1 ? "s" : "") + " would firm this up</u>" : " · nothing open with you") + "</small></span>" +
        "<span class='r q'></span><span class='r q'></span><span class='r'>" + num(s.low) + "</span><span class='r w'>" + num(s.work) + "</span><span class='r'>" + num(s.high) + "</span><span>" + bar(s.low, s.work, s.high, maxS) + "</span></div>";
      if (!isOpen) return;
      var maxL = 0; s.lines.forEach(function (l) { maxL = Math.max(maxL, l.high0); });
      s.lines.forEach(function (l) {
        var rate = l.unit !== "sum" && l.qty > 1 && !l.off ? money(l.work / l.qty) + " / " + (l.unit === "m²" ? "m²" : l.unit.replace(/s$/, "")) : "";
        h += "<div class='tr ln" + (l.off ? " off" : "") + (openLine === l.ref ? " on" : "") + "' role='row' data-line='" + l.ref + "' tabindex='0'>" +
          "<span class='ref'><i class='" + KIND[l.kind][0] + "' title='" + KIND[l.kind][1] + "'></i>" + l.ref + "</span><span class='nm'>" + esc(l.name) + (l.off ? " <em class='tagx'>switched off</em>" : l.changed ? " <em class='tagx'>installation only</em>" : "") + "</span>" +
          "<span class='r q'>" + (l.unit === "sum" ? "sum" : num(l.qty) + " " + l.unit) + "</span><span class='r q'>" + rate + "</span>" +
          "<span class='r'>" + num(l.low) + "</span><span class='r w'>" + num(l.work) + "</span><span class='r'>" + num(l.high) + "</span><span>" + bar(l.low, l.work, l.high, maxL, l.off) + "</span></div>";
        if (openLine === l.ref) {
          var sw = l.o.sw ? A.SW[l.o.sw] : null, spread = l.high - l.low;
          h += "<div class='tr det'><div><p><b>" + KIND[l.kind][1] + ".</b> " + esc(l.o.note || (l.kind === "R" ? "Priced from typical rates for work of this kind." : l.kind === "A" ? "An allowance. It becomes a measured price once the information below arrives." : "")) + "</p>" +
            (spread ? "<p>The gap between low and high on this line is <b>" + money(spread) + "</b>.</p>" : "") +
            ((l.o.ask || []).length ? "<p class='dk'>What firms it up</p><ul class='asks'>" + l.o.ask.map(function (n) { return "<li><label><input type='checkbox' data-ask='" + n + "'" + (S.asks[n] ? " checked" : "") + "><span>" + esc(P.asks[n - 1]) + "</span></label></li>"; }).join("") + "</ul>" : "<p class='dk'>Nothing needed from you for this line.</p>") +
            (sw ? "<p class='dk'>Decision that changes it</p><label class='swrow'><input type='checkbox' role='switch' data-sw='" + sw.id + "'" + (S.sw[sw.id] ? " checked" : "") + "><span>" + esc(sw.name) + "</span></label>" : "") + "</div></div>";
        }
      });
      h += "<div class='tr note'><div><p>" + esc(s.s.bench) + "</p><ol class='ctl3'><li><em>Before tender</em>" + esc(s.s.ctl[0]) + "</li><li><em>At tender</em>" + esc(s.s.ctl[1]) + "</li><li><em>On site</em>" + esc(s.s.ctl[2]) + "</li></ol>" +
        (s.s.zones.length ? "<button type='button' class='linkbtn' data-map='" + s.s.ref + "'>See these systems on the plant ›</button>" : "") + "</div></div>";
    });
    $("#cp-table").innerHTML = h;

    var row = function (a, b, c, d, cls) { return "<div class='tr ft " + (cls || "") + "'><span></span><span class='nm'>" + a + "</span><span></span><span></span><span class='r'>" + b + "</span><span class='r w'>" + c + "</span><span class='r'>" + d + "</span><span></span></div>"; };
    var f = row("<b>Construction works, A to L</b>", num(m.low.con), num(m.work.con), num(m.high.con), "strong");
    if (S.cont) f += row("Your contingency, " + S.cont + "% of construction", num(m.low.cont), num(m.work.cont), num(m.high.cont));
    C.fees.forEach(function (x) { f += row(esc(x.name) + (x.amount ? " <em class='tagq'>quoted</em>" : " <em class='tagx'>" + esc(x.note) + "</em>"), x.amount ? num(x.amount) : "", x.amount ? num(x.amount) : "", x.amount ? num(x.amount) : ""); });
    f += row("Project management, " + S.pm + "% of construction", num(m.low.pm), num(m.work.pm), num(m.high.pm));
    if (S.gst) { f += row("<b>Total before GST</b>", num(m.low.sub), num(m.work.sub), num(m.high.sub), "strong"); f += row("GST, " + C.gst + "%", num(m.low.gst), num(m.work.gst), num(m.high.gst)); }
    f += row("<b>Total project cost</b>", money(m.low.total), money(m.work.total), money(m.high.total), "total");
    $("#cp-foot").innerHTML = f;
  }

  /* Why the range is wide: the gap split by cause, beside the published norm for how an estimate narrows stage by stage.
     Norm: AACE International Recommended Practice 56R-08, Table 1 (building and general construction), revision of 7 August 2020.
     Each row: stage, share of design done, low side from/to, high side from/to (per cent of the estimate). */
  var STAGES = [
    ["Order of cost", "estimate", "0 to 2%", -20, -30, 30, 50],
    ["Concept", "design", "1 to 15%", -10, -20, 20, 30],
    ["Developed", "design", "10 to 40%", -5, -15, 10, 20],
    ["Tender", "documents", "30 to 75%", -5, -10, 5, 15],
    ["Pre-tender", "estimate", "65 to 100%", -3, -5, 3, 10]
  ];
  function sgn(v) { var r = Math.round(v); return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r) + "%"; }
  /* box: the element to draw in. work: today's working figure. marks: [{ i: stage, lo, hi, cls, top, bot, mid }] */
  function funnel(box, work, marks) {
    if (!box) return;
    var W = Math.max(280, Math.round(box.clientWidth || 560)), H = W < 420 ? 250 : 290, L = 40, R = 10, T = 16, B = 46;
    var hi = Math.max.apply(null, marks.map(function (k) { return k.hi; })), lo = Math.min.apply(null, marks.map(function (k) { return k.lo; }));
    var top = Math.max(60, Math.ceil((hi + 6) / 20) * 20), bot = Math.min(-40, Math.floor((lo - 6) / 20) * 20);
    var cw = (W - L - R) / STAGES.length, x = function (i) { return L + cw * (i + .5); }, y = function (v) { return T + (top - v) / (top - bot) * (H - T - B); };
    var poly = function (a, b) { var p = []; STAGES.forEach(function (s, i) { p.push(x(i).toFixed(1) + "," + y(s[a]).toFixed(1)); }); for (var i = STAGES.length - 1; i >= 0; i--) p.push(x(i).toFixed(1) + "," + y(STAGES[i][b]).toFixed(1)); return p.join(" "); };
    var at = {}; marks.forEach(function (k) { at[k.i] = (at[k.i] || 0) + 1; });
    var s = "<svg viewBox='0 0 " + W + " " + H + "' height='" + H + "' role='img' aria-label='How the typical range of an estimate narrows from layout to tender'>";
    for (var v = bot; v <= top; v += 20) s += "<line class='g' x1='" + L + "' x2='" + (W - R) + "' y1='" + y(v) + "' y2='" + y(v) + "'/><text class='ax' x='" + (L - 8) + "' y='" + (y(v) + 4) + "' text-anchor='end'>" + (v ? sgn(v) : "0") + "</text>";
    s += "<polygon class='f1' points='" + poly(6, 4) + "'/><polygon class='f2' points='" + poly(5, 3) + "'/>";
    s += "<line class='zero' x1='" + L + "' x2='" + (W - R) + "' y1='" + y(0) + "' y2='" + y(0) + "'/>";
    STAGES.forEach(function (st, i) {
      var c = "ax" + (at[i] ? " end" : "");
      s += "<line class='g v' x1='" + x(i) + "' x2='" + x(i) + "' y1='" + T + "' y2='" + (H - B) + "'/>" +
        "<text class='" + c + "' x='" + x(i) + "' y='" + (H - B + 17) + "' text-anchor='middle'>" + st[0] + "</text><text class='" + c + "' x='" + x(i) + "' y='" + (H - B + 31) + "' text-anchor='middle'>" + st[1] + "</text>";
    });
    var seen = {};
    marks.forEach(function (k) {
      var pair = at[k.i] > 1, first = !seen[k.i]; seen[k.i] = 1;
      var xk = x(k.i) + (pair ? (first ? -9 : 9) : 0), left = pair ? first : k.i >= 3, tx = xk + (left ? -10 : 10), an = left ? " text-anchor='end'" : "", c = 5;
      s += "<line class='wk " + k.cls + "' x1='" + xk + "' x2='" + xk + "' y1='" + y(k.hi) + "' y2='" + y(k.lo) + "'/><line class='wk " + k.cls + "' x1='" + (xk - c) + "' x2='" + (xk + c) + "' y1='" + y(k.hi) + "' y2='" + y(k.hi) + "'/><line class='wk " + k.cls + "' x1='" + (xk - c) + "' x2='" + (xk + c) + "' y1='" + y(k.lo) + "' y2='" + y(k.lo) + "'/>" +
        "<circle class='wd " + k.cls + "' cx='" + xk + "' cy='" + y(0) + "' r='5'/>" +
        (k.top ? "<text class='ax end' x='" + tx + "' y='" + (y(k.hi) + 4) + "'" + an + ">" + k.top + "</text>" : "") +
        (k.bot ? "<text class='ax end' x='" + tx + "' y='" + (y(k.lo) + 4) + "'" + an + ">" + k.bot + "</text>" : "") +
        (k.mid ? "<text class='ax end' x='" + tx + "' y='" + (y(0) - 7) + "'" + an + ">" + k.mid + "</text>" : "");
    });
    s += "<rect class='hit' x='" + L + "' y='" + T + "' width='" + (W - L - R) + "' height='" + (H - T) + "' fill='transparent'/></svg><div class='mk-tip' hidden></div>";
    box.classList.toggle('sm', W < 420); box.innerHTML = s; box._g = { L: L, cw: cw, W: W, work: work };
  }
  function funTip(box, e) {
    var g = box && box._g, tip = box && box.querySelector(".mk-tip"); if (!g || !tip) return;
    var r = box.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - g.L) / g.cw);
    if (i < 0 || i >= STAGES.length) { tip.hidden = true; return; }
    var st = STAGES[i];
    tip.innerHTML = "<span>" + st[0] + " " + st[1] + " \u00b7 " + st[2] + " of the design done</span>" +
      "<div>Low side<b>" + sgn(st[3]) + " to " + sgn(st[4]) + "</b></div><div>High side<b>" + sgn(st[5]) + " to " + sgn(st[6]) + "</b></div>" +
      "<small>At its widest, on today's working figure:<br>" + short(g.work * (1 + st[4] / 100)) + " to " + short(g.work * (1 + st[6] / 100)) + "</small>";
    tip.hidden = false;
    var w = tip.offsetWidth, cx = g.L + g.cw * (i + .5);
    tip.style.left = Math.max(0, Math.min(g.W - w, cx + (i < 3 ? 14 : -w - 14))) + "px";
  }
  function funBind(el) {   /* hover and tap on any funnel inside el */
    var f = function (e) { var b = e.target.closest(".rg-fun"); if (b) funTip(b, e); };
    el.addEventListener("pointermove", f); el.addEventListener("pointerdown", f);
    el.addEventListener("pointerleave", function () { $$(".mk-tip", el).forEach(function (t) { t.hidden = true; }); });
  }
  A.STAGES = STAGES; A.sgn = sgn; A.funnel = funnel; A.funBind = funBind;
  function range(m) {
    var g = { D: 0, R: 0, A: 0, C: 0 }, n = { D: 0, R: 0, A: 0, C: 0 }, nC = 0;
    m.secs.forEach(function (s) { s.lines.forEach(function (l) { if (l.kind === "C") nC++; if (l.off) return; g[l.kind] += l.high - l.low; n[l.kind]++; }); });
    var conGap = m.high.con - m.low.con, gap = m.high.total - m.low.total, f = conGap ? gap / conGap : 0;
    var lo = (m.low.total / m.work.total - 1) * 100, hi = (m.high.total / m.work.total - 1) * 100;
    var swOn = 0; C.switches.forEach(function (s) { if (S.sw[s.id]) swOn++; });
    var openN = A.openAsks(), nAsk = P.asks.length, nSw = C.switches.length;
    var rows = [
      { k: ["k-c"], v: g.C * f, name: "Items you may not need at all", n: n.C + " of " + nC + " lines still in",
        how: g.C ? "Your " + nSw + " decisions, just below. " + (swOn ? swOn + " switched on so far." : "None switched on yet.") : "Closed. Every one of these is decided.",
        who: "You, before design starts", link: g.C ? "<button type='button' class='linkbtn' data-jump='cp-sw'>Make the decisions ›</button>" : "" },
      { k: ["k-a"], v: g.A * f, name: "Allowances waiting for your answers", n: n.A + " lines",
        how: "Your " + nAsk + " answers: machine data sheets, gas cylinders, chemicals, waste water, as-built drawings. " + (openN ? openN + " still open." : "All in."),
        who: "You, as design starts", link: "" },
      { k: ["k-d", "k-r"], v: (g.D + g.R) * f, name: "The normal spread of market prices", n: (n.D + n.R) + " lines, drawn or rate-checked",
        how: "Quantities measured from finished drawings, then an open tender where every builder prices the same list.",
        who: "Our engineers and the quantity surveyor, from design to tender", link: "" }
    ];
    var segs = [["k-c", g.C], ["k-a", g.A], ["k-d", g.D], ["k-r", g.R]].filter(function (x) { return x[1] > 0; });
    $("#cp-range").innerHTML = "<h3>Why the range is this wide</h3>" +
      "<p class='sub'><b>" + short(m.work.total) + "</b> is an order of cost estimate, not a tendered price. With only a layout drawn, the honest answer is a range: <b>" + short(m.low.total) + " to " + short(m.high.total) + "</b>, " + sgn(lo) + " to " + sgn(hi) + ". Each part of that gap has a named way to close.</p>" +
      "<div class='rg-grid'><div class='rg-gap'>" +
      "<div class='rg-ends'><span>Low <b>" + short(m.low.total) + "</b></span><em><b>" + short(gap) + "</b> between them</em><span>High <b>" + short(m.high.total) + "</b></span></div>" +
      "<div class='rg-bar' aria-hidden='true'>" + segs.map(function (x) { return "<i class='" + x[0] + "' style='flex:" + x[1] + "'></i>"; }).join("") + "</div>" +
      "<ul class='rg-rows'>" + rows.map(function (r) {
        return "<li" + (r.v ? "" : " class='shut'") + "><span class='rg-k'>" + r.k.map(function (k) { return "<i class='" + k + "'></i>"; }).join("") + "</span>" +
          "<div><b>" + r.name + "</b><small>" + r.n + "</small></div><div class='rg-v'><b>" + short(r.v) + "</b><small>" + (gap ? pct(r.v / gap, 0) + " of the gap" : "") + "</small></div>" +
          "<p><em>What closes it</em>" + r.how + "</p><p><em>Who and when</em>" + r.who + "</p>" + r.link + "</li>";
      }).join("") + "</ul></div>" +
      "<div class='rg-norm'><h4>How an estimate narrows, stage by stage</h4>" +
      "<div class='mk-legend'><span><i class='lg f1'></i>Typical range at its widest</span><span><i class='lg f2'></i>at its narrowest</span><span><i class='lg me'></i>This estimate today</span></div>" +
      "<div class='mk-chart rg-fun' id='rg-fun'></div>" +
      "<p class='fine'>Published practice expects a building estimate made from a layout alone to land 20 to 30% below and 30 to 50% above its figure, and a process plant estimate up to 50% below and 100% above. This plan stands at " + sgn(lo) + " and " + sgn(hi) + ". Tap a stage for its typical range. Source: AACE International, Recommended Practices 56R-08 (building and general construction) and 18R-97 (process industries), revisions of 7 August 2020, Table 1. Typical ranges at 80% confidence, not a promise for this project.</p></div></div>" +
      "<p class='fine'>Amounts move with the switches and the slider. Each part carries the project management" + (S.gst ? " and GST" : "") + " that rides on construction, so the three add up to the gap above.</p>";
    funnel($("#rg-fun"), m.work.total, [{ i: 0, lo: lo, hi: hi, cls: "me", top: sgn(hi) + " · " + short(m.high.total), bot: sgn(lo) + " · " + short(m.low.total), mid: short(m.work.total) }]);
  }

  function switches(m) {
    var totW = 0, totH = 0, on = 0, rows = "";
    C.switches.forEach(function (s) {
      var e = effect(s.id); totW += e.work; totH += e.high; if (S.sw[s.id]) on++;
      rows += "<li class='" + (S.sw[s.id] ? "on" : "") + "'><label><input type='checkbox' role='switch' data-sw='" + s.id + "'" + (S.sw[s.id] ? " checked" : "") + "><span><b>" + esc(s.name) + "</b>" +
        "<em>" + (e.work > 0 ? "Takes " + money(e.work) + " off the working figure and " + money(e.high) + " off the high case." : "No change at this setting.") + "</em>" +
        "<small>Decided by: " + esc(s.who) + ". When: " + esc(s.when) + ". The trade-off: " + esc(s.trade) + "</small></span></label></li>";
    });
    $("#cp-sw").innerHTML = "<h3>Decisions that move the number</h3><p class='sub'>" + C.switches.length + " decisions sit inside this estimate. If every one goes your way, the working figure drops by <b>" + money(totW) + "</b> and the high case by <b>" + money(totH) + "</b>. Switch on the ones you expect.</p>" +
      "<ul class='sw'>" + rows + "</ul><p class='fine'>" + on + " of " + C.switches.length + " switched on. The amounts come from the conditional lines in the plan and move with the range slider.</p>";
  }

  function fees(m) {
    var w = m.work, spread = (m.high.con - m.low.con) / 100, gap = m.high.con - m.work.con, one = w.con / 100, n = C.sections.length;
    $("#cp-fee").innerHTML = "<h3>What the fees are paid to control</h3>" +
      "<div class='share'><i class='c1' style='flex:" + w.con + "'></i><i class='c2' style='flex:" + w.fee + "'></i><i class='c3' style='flex:" + w.pm + "'></i></div>" +
      "<p class='sub'>The builder takes <b>" + pct(w.con / w.sub) + "</b> of the money. Design and approvals take <b>" + pct(w.fee / w.sub) + "</b>, and management <b>" + pct(w.pm / w.sub) + "</b>. The small parts exist to control the large one.</p>" +
      "<ul class='sums'>" +
      "<li><b>" + money(one) + "</b><span>is 1% of the builder's price.</span></li>" +
      "<li><b>" + pct(w.fee / w.con) + "</b><span>better on the builder's price pays for every design fee quoted so far (" + money(w.fee) + ").</span></li>" +
      "<li><b>" + (w.pm / spread).toFixed(1) + " points</b><span>lower on the range slider pays for management at " + S.pm + "% (" + money(w.pm) + "). Each point is worth " + money(spread) + ".</span></li>" +
      "<li><b>" + money(gap) + "</b><span>separates the working figure from the high case. Closing that gap is the job: drawings that leave nothing to guess, a tender every builder prices the same way, and checks on site.</span></li>" +
      "</ul>" +
      "<p class='sub'><b>" + n * 3 + " named controls</b> are written into this plan: " + n + " before tender, " + n + " at tender and " + n + " on site. Open any package to read its three.</p>" +
      "<h4>What has been measured elsewhere</h4><div class='ev'>" + C.evidence.map(function (e) { return "<div><b>" + e.n + "<small>" + e.u + "</small></b><p>" + esc(e.t) + "</p><cite>" + esc(e.s) + "</cite></div>"; }).join("") + "</div>" +
      "<p class='fine'>We found no published study that measures a project-management fee against final cost directly. These are the nearest measured results, each quoted only as far as its source goes.</p>";
  }
  function checks() {
    $("#cp-chk").innerHTML = "<h3>Checked against the market</h3><ul class='chk'>" + C.checks.map(function (c) { return "<li><em>" + esc(c.k) + "</em><b>" + esc(c.v) + "</b><span>" + esc(c.t) + "</span></li>"; }).join("") + "</ul>" +
      "<p class='fine'>Sources: GeBIZ award notices; Rider Levett Bucknall, Singapore construction cost digest, 2026.</p>" +
      "<button type='button' class='linkbtn' data-go='market'>See how prices are moving, and the projected path to tender ›</button>";
  }

  function render() { var m = A.calc(); summary(m); ctlLabels(); range(m); table(m); switches(m); fees(m); }
  function jump(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }

  $("#cp-table").addEventListener("click", function (e) {
    if (e.target.closest("input")) return;
    var mp = e.target.closest("[data-map]"); if (mp) { A.go("command", { layer: "cost" }); return; }
    if (e.target.closest(".det, .note")) return;
    var ln = e.target.closest("[data-line]"); if (ln) { openLine = openLine === ln.dataset.line ? null : ln.dataset.line; table(A.calc()); return; }
    var sc = e.target.closest("[data-sec]"); if (sc) { open[sc.dataset.sec] = !open[sc.dataset.sec]; table(A.calc()); }
  });
  $("#cp-table").addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".tr")) { e.preventDefault(); e.target.click(); } });
  document.getElementById("m-cost").addEventListener("click", function (e) { var j = e.target.closest("[data-jump]"); if (j) jump(j.dataset.jump); });
  funBind($("#cp-range"));
  var rsz; window.addEventListener("resize", function () { clearTimeout(rsz); rsz = setTimeout(function () { if (A.mods.cost.on) range(A.calc()); }, 150); });
  document.getElementById("m-cost").addEventListener("change", function (e) {
    var t = e.target; if (t.dataset.sw) A.flip(t.dataset.sw, t.checked); else if (t.dataset.ask) A.tick(+t.dataset.ask, t.checked);
  });
  $("#cp-view").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; allLines = b.dataset.x === "1";
    $$("#cp-view button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); table(A.calc());
  });

  A.on(render);
  A.mods.cost = { show: function (arg) {
    range(A.calc());
    if (arg && arg.at) { var at = document.getElementById(arg.at); if (at) at.scrollIntoView({ block: "start" }); }
    if (arg && arg.open) { open[arg.open] = true; render(); var r = document.getElementById("sec-" + arg.open); if (r) r.scrollIntoView({ block: "start" }); }
  } };
  controls(); checks(); render();
})();
