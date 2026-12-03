/* Market: the official prices behind the cost estimate.
   One chart: today's fit-out re-priced through every month since 2000, and its projected path to the month the tender closes.
   One board: every series that drives a package, read live. Click any tile to put it on the chart. */
(function () {
  "use strict";
  var A = window.App, P = A.P, K = P.market, $ = A.$, $$ = A.$$, esc = A.esc, mk = A.mk;
  var root = $("#m-market"); if (!root || !mk) return;

  var focus = "basket", range = 120, fanOn = true, cmpOn = false, cmp = [], award = 12, allRows = false;
  var COL = ["#4da3ff", "#3ddbb0", "#ffab1a", "#c58bff"];
  var DRV = mk.DRV;

  /* ---------- numbers ---------- */
  function pct(x, dp) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x * 100).toFixed(dp == null ? 1 : dp) + "%"; }
  function dir(x) { return x > 0.0005 ? "up" : x < -0.0005 ? "dn" : ""; }
  function arrow(x) { return x > 0.0005 ? "▲" : x < -0.0005 ? "▼" : "•"; }
  function signed(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + A.short(Math.abs(v)); }
  function quant(r, p) { if (!r.length) return 1; var x = (r.length - 1) * p, a = Math.floor(x), b = Math.ceil(x); return r[a] + (r[b] - r[a]) * (x - a); }

  /* share of the construction figure that rides on each series, from the cost estimate as it stands now */
  function weights(m) {
    var w = {}, tot = 0;
    m.secs.forEach(function (s) {
      var mix = K.mix[s.s.ref]; if (!mix || !s.work) return;
      Object.keys(mix).forEach(function (id) { w[id] = (w[id] || 0) + s.work * mix[id]; }); tot += s.work;
    });
    Object.keys(w).forEach(function (id) { w[id] /= tot || 1; });
    return w;
  }
  /* today's construction figure, re-priced at each month's official prices */
  var bCache = null;
  function basket() {
    var m = A.calc(), key = mk.ver() + "|" + Math.round(m.work.con) + "|" + JSON.stringify(A.S.sw);
    if (bCache && bCache.key === key) return bCache;
    var w = weights(m), ids = Object.keys(w), S = ids.map(function (id) { return mk.series(id); }), n = mk.n(), end = n - 1, f = new Array(n), first = -1;
    for (var i = 0; i < n; i++) {
      var a = 0, ws = 0;
      for (var k = 0; k < ids.length; k++) { var x = S[k].f; if (x[i] != null && x[end] != null) { a += w[ids[k]] * x[i] / x[end]; ws += w[ids[k]]; } }
      f[i] = ws > 0.6 ? m.work.con * a / ws : null;
      if (f[i] != null && first < 0) first = i;
    }
    return bCache = { key: key, f: f, w: w, con: m.work.con, lastI: end, firstI: first };
  }
  function view(id) {
    if (id === "basket") { var b = basket(); return { id: id, name: "Your fit-out, re-priced every month", f: b.f, lastI: b.lastI, firstI: b.firstI, money: true, d: { g: "basket" }, b: b }; }
    var s = mk.series(id); return { id: id, name: s.d.name, f: s.f, lastI: s.lastI, firstI: s.firstI, d: s.d };
  }
  function val(v, x) { return v.money ? A.short(x) : mk.fmt(v.d, x); }
  function chg(v, m) { var a = v.f[v.lastI], b = v.f[v.lastI - m]; return a != null && b ? a / b - 1 : null; }
  function span10(v) {
    var lo = Infinity, hi = -Infinity;
    for (var i = Math.max(v.firstI, v.lastI - 120); i <= v.lastI; i++) { var x = v.f[i]; if (x == null) continue; if (x < lo) lo = x; if (x > hi) hi = x; }
    var now = v.f[v.lastI]; return { lo: lo, hi: hi, pos: hi > lo ? (now - lo) / (hi - lo) : 0.5 };
  }
  /* the projected path: every change this same series made over h months in the lookback window. mid = the middle one (the path),
     lo2..hi2 = the middle half (drawn), lo..hi = eight in ten (quoted on the pointer and in the method note) */
  function fan(v) {
    var H = K.horizon, from = Math.max(v.firstI, v.lastI - K.lookback), lo = [], mid = [], hi = [], lo2 = [], hi2 = [], n = 0;
    for (var h = 1; h <= H; h++) {
      var r = [];
      for (var i = from; i + h <= v.lastI; i++) if (v.f[i] > 0 && v.f[i + h] != null) r.push(v.f[i + h] / v.f[i]);
      r.sort(function (a, b) { return a - b; }); if (h === 12) n = r.length;
      lo.push(quant(r, 0.1)); mid.push(quant(r, 0.5)); hi.push(quant(r, 0.9)); lo2.push(quant(r, 0.25)); hi2.push(quant(r, 0.75));
    }
    return { lo: lo, mid: mid, hi: hi, lo2: lo2, hi2: hi2, from: from, n: n };
  }

  /* the part of the cost range closed by decisions and answers before a tender opens: same arithmetic as "Why the range is this wide" */
  function cleared() {
    var m = A.calc(), g = 0;
    m.secs.forEach(function (s) { s.lines.forEach(function (l) { if (!l.off && (l.kind === "C" || l.kind === "A")) g += l.high - l.low; }); });
    var conGap = m.high.con - m.low.con; return conGap ? g * (m.high.total - m.low.total) / conGap : 0;
  }

  /* ---------- three orders, worked out from the figures ---------- */
  function orders() {
    var b = basket(), out = "", hot = null, vb = view("basket"), f = fan(vb);
    Object.keys(b.w).forEach(function (id) {
      if (b.w[id] < 0.02 || id === "ulc") return;
      var v = view(id), s = span10(v), y = chg(v, 12);
      if (!hot || s.pos > hot.s.pos || (s.pos === hot.s.pos && y > hot.y)) hot = { v: v, s: s, y: y, w: b.w[id] };
    });
    if (hot) {
      var top = hot.s.pos > 0.97;
      out += "<li class='order hot'><em>Fix this price first</em><b>" + esc(hot.v.name) + " is " + (top ? "at its highest in 10 years" : "at " + Math.round(hot.s.pos * 100) + "% of its 10-year range") +
        (hot.y != null ? ", " + (hot.y >= 0 ? "up " : "down ") + Math.abs(hot.y * 100).toFixed(0) + "% in a year" : "") + ".</b>" +
        esc(hot.v.d.where) + " ride on it, about " + A.short(b.con * hot.w) + " of your cost. Ask tenderers to hold that price from tender to order, and keep the tender validity short." +
        "<button type='button' class='linkbtn' data-focus='" + hot.v.id + "'>Show it on the chart ›</button></li>";
    }
    var h = award, mid = b.con * (f.mid[h - 1] - 1), cl = cleared();
    out += "<li class='order time'><em>Design and approvals first, then tender</em><b>" + signed(mid) + " projected price movement in the " + h + " months to tender.</b>" +
      "That is the projected path of official prices on today's " + A.short(b.con) + " of construction. In the same months your decisions and answers close about " + A.short(cl) + " of the range in the cost estimate. " +
      "A tender called before then is priced with that range still open." +
      "<button type='button' class='linkbtn' data-focus='basket'>Set the tender month ›</button></li>";
    var u = view("usd"), us = span10(u), uy = chg(u, 12);
    out += "<li class='order fx'><em>For the machines you buy</em><b>US$1 costs S$" + u.f[u.lastI].toFixed(4) + (us.pos < 0.1 ? ", close to its lowest in 10 years" : us.pos > 0.9 ? ", close to its highest in 10 years" : "") + ".</b>" +
      "Ten-year range S$" + us.lo.toFixed(4) + " to S$" + us.hi.toFixed(4) + (uy != null ? "; " + (uy < 0 ? "down " : "up ") + Math.abs(uy * 100).toFixed(1) + "% in a year" : "") + ". " +
      "A machine priced at US$1 million costs " + A.short(Math.abs(u.f[u.lastI] - u.f[u.lastI - 12]) * 1e6) + (uy < 0 ? " less" : " more") + " in Singapore dollars than a year ago." +
      "<button type='button' class='linkbtn' data-focus='usd'>Show it on the chart ›</button></li>";
    $("#mk-orders").innerHTML = out;
  }

  /* ---------- the focus panel ---------- */
  function head() {
    var v = view(focus), now = v.f[v.lastI], s = span10(v), per = v.d.q ? 3 : 1, steps = [[per, v.d.q ? "in a quarter" : "in a month"], [12, "in a year"], [60, "in 5 years"], [120, "in 10 years"]];
    var chips = steps.map(function (st) { var c = chg(v, st[0]); return c == null ? "" : "<span class='" + dir(c) + "'>" + arrow(c) + " " + Math.abs(c * 100).toFixed(1) + "% <i>" + st[1] + "</i></span>"; }).join("");
    var sub, meta;
    if (v.money) {
      sub = "Today's " + A.short(v.b.con) + " of construction from the cost estimate, priced at each month's official prices for the materials, plant and labour inside it. It follows every switch you flip in the cost estimate.";
      meta = "Built from " + Object.keys(v.b.w).length + " official series, weighted by your cost estimate";
    } else {
      sub = v.d.where + (v.d.u === "index" ? ". Official import price index, 2023 = 100." : v.d.g === "labour" ? ". Official index of labour cost per unit of construction work, 2015 = 100, averaged over the last four quarters." : ".");
      meta = "Official series: " + P.market.sources[mk.raw(v.id).set] + (mk.raw(v.id).name !== v.name ? ", “" + mk.raw(v.id).name + "”" : "");
    }
    if (cmpOn) $("#mk-head").innerHTML = "<div><h3>Side by side</h3><p>Every line starts at 100 on the left edge of the period you pick, so you can see which price ran furthest and which stayed put.</p></div>";
    else $("#mk-head").innerHTML =
      "<div><h3>" + esc(v.name) + "</h3><p>" + esc(sub) + "</p></div>" +
      "<div class='mk-now'><b>" + val(v, now) + "</b><span>" + (v.money ? "construction, at " : (v.d.u === "index" ? "index, " : esc(v.d.u) + ", ")) + mk.label(v.lastI) + " prices</span></div>" +
      "<div class='mk-chg'>" + chips + "</div>" +
      "<div class='mk-span'><span>10-year low " + val(v, s.lo) + "</span><i><b style='left:" + (s.pos * 100).toFixed(1) + "%'></b></i><span>high " + val(v, s.hi) + "</span></div>" +
      "<p class='mk-meta'>" + esc(meta) + ". " + (mk.live(v.money ? "ipi" : mk.raw(v.id).set) ? "<u>Read live from data.gov.sg</u>" : "Saved copy, live figures not reached yet") + ".</p>";
    $("#mk-home").hidden = focus === "basket" && !cmpOn;
    $("#mk-fan").hidden = cmpOn || v.d.g === "heat";
    $("#mk-fan").setAttribute("aria-pressed", fanOn);
    $("#mk-cmp").setAttribute("aria-pressed", cmpOn);
    $$("#mk-range button").forEach(function (x) { x.setAttribute("aria-pressed", +x.dataset.r === range); });
  }

  function ticks(lo, hi, n) {
    var raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag, step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
    for (var t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(t);
    return out;
  }
  var G = null; /* geometry of the last drawing, for the pointer */
  function draw() {
    var box = $("#mk-chart"), W = box.clientWidth; if (!W) return;
    var Hh = W < 560 ? 270 : Math.max(320, Math.min(440, Math.round(window.innerHeight * 0.44)));
    var L = 6, R = 74, T = 22, B = 26, pw = W - L - R, ph = Hh - T - B;
    var v0 = view(focus), comparing = cmpOn && cmp.length > 0, lines = comparing ? cmp.map(function (id, k) { return { v: view(id), color: COL[k] }; }) : [{ v: v0, color: COL[0] }];
    var end = Math.max.apply(null, lines.map(function (l) { return l.v.lastI; })), first = Math.min.apply(null, lines.map(function (l) { return l.v.firstI; }));
    var i0 = range ? Math.max(first, end - range) : first, showFan = fanOn && !comparing && v0.d.g !== "heat", f = showFan ? fan(v0) : null, i1 = end + (showFan ? K.horizon : 0);
    var lo = Infinity, hi = -Infinity;
    lines.forEach(function (l) {
      var s = Math.max(i0, l.v.firstI), base = comparing ? l.v.f[s] / 100 : 1; l.base = base; l.pts = [];
      for (var i = s; i <= l.v.lastI; i++) { var x = l.v.f[i]; if (x == null) continue; x /= base; l.pts.push([i, x]); if (x < lo) lo = x; if (x > hi) hi = x; }
    });
    var now = v0.f[v0.lastI];
    if (f) { f.lo2.forEach(function (q) { if (q * now < lo) lo = q * now; }); f.hi2.forEach(function (q) { if (q * now > hi) hi = q * now; }); }
    var padv = (hi - lo) * 0.08 || 1; lo -= padv; hi += padv;
    var X = function (i) { return L + (i - i0) / (i1 - i0) * pw; }, Y = function (x) { return T + (1 - (x - lo) / (hi - lo)) * ph; };
    var fmt = comparing ? function (x) { return x.toFixed(0); } : function (x) { return v0.money ? A.short(x) : mk.fmt(v0.d, x); };
    var s = "<svg viewBox='0 0 " + W + " " + Hh + "' height='" + Hh + "' role='img' aria-label='" + esc(comparing ? "Comparison of selected series" : v0.name) + " over time'>";
    var keep = []; /* heights already taken by the end-of-line and end-of-band labels */
    if (f) { keep.push(Y(now * f.mid[f.mid.length - 1])); }
    else lines.forEach(function (l) { keep.push(Y(l.pts[l.pts.length - 1][1])); });
    ticks(lo, hi, 5).forEach(function (t) {
      var yy = Y(t), clash = keep.some(function (k) { return Math.abs(k - yy) < 14; });
      s += "<line class='g' x1='" + L + "' x2='" + (L + pw) + "' y1='" + yy.toFixed(1) + "' y2='" + yy.toFixed(1) + "'/>" + (clash ? "" : "<text class='ax' x='" + (L + pw + 8) + "' y='" + (yy + 4).toFixed(1) + "'>" + fmt(t) + "</text>");
    });
    var y0 = Math.ceil(i0 / 12), y1 = Math.floor(i1 / 12), stepY = Math.max(1, Math.ceil((y1 - y0 + 1) / (W < 560 ? 5 : 10)));
    for (var y = y0; y <= y1; y += stepY) { var xx = X(y * 12); s += "<line class='g v' x1='" + xx.toFixed(1) + "' x2='" + xx.toFixed(1) + "' y1='" + T + "' y2='" + (T + ph) + "'/><text class='ax' text-anchor='middle' x='" + xx.toFixed(1) + "' y='" + (Hh - 7) + "'>" + (2000 + y) + "</text>"; }
    if (f) {
      var xe = X(end), band = "M" + xe.toFixed(1) + "," + Y(now).toFixed(1), midp = band, k;
      for (k = 0; k < f.hi2.length; k++) band += "L" + X(end + k + 1).toFixed(1) + "," + Y(now * f.hi2[k]).toFixed(1);
      for (k = f.lo2.length - 1; k >= 0; k--) band += "L" + X(end + k + 1).toFixed(1) + "," + Y(now * f.lo2[k]).toFixed(1);
      for (k = 0; k < f.mid.length; k++) midp += "L" + X(end + k + 1).toFixed(1) + "," + Y(now * f.mid[k]).toFixed(1);
      s += "<rect class='fut' x='" + xe.toFixed(1) + "' y='" + T + "' width='" + (L + pw - xe).toFixed(1) + "' height='" + ph + "'/>" +
        (W < 560 ? "" : "<text class='ax tl' x='" + (xe + 8).toFixed(1) + "' y='" + (T + 14) + "'>Next 3 years: projected path</text>") +
        "<path class='band' d='" + band + "Z'/><path class='mid' d='" + midp + "'/>";
      var last = f.mid.length - 1;
      s += "<text class='ax fl' x='" + (L + pw + 8) + "' y='" + (Y(now * f.mid[last]) + 4).toFixed(1) + "'>" + fmt(now * f.mid[last]) + "</text>";
      if (v0.money) {
        var xa = X(end + award), a = award - 1;
        var yt = Math.max(T + 46, Y(now * f.hi2[a]) - 26), far = xa > L + pw - 70;
        s += "<line class='aw' x1='" + xa.toFixed(1) + "' x2='" + xa.toFixed(1) + "' y1='" + yt.toFixed(1) + "' y2='" + (T + ph) + "'/>" +
          "<circle class='awd' cx='" + xa.toFixed(1) + "' cy='" + Y(now * f.mid[a]).toFixed(1) + "' r='5.5'/>" +
          "<text class='ax gate' text-anchor='" + (far ? "end" : "middle") + "' x='" + (far ? xa + 4 : xa).toFixed(1) + "' y='" + (yt - 7).toFixed(1) + "'>Tender closes · " + fmt(now * f.mid[a]) + "</text>";
      }
    }
    s += "<line class='today' x1='" + X(end).toFixed(1) + "' x2='" + X(end).toFixed(1) + "' y1='" + T + "' y2='" + (T + ph) + "'/>";
    var ends = [];
    lines.forEach(function (l) {
      var d = ""; l.pts.forEach(function (p, j) { d += (j ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); });
      var e = l.pts[l.pts.length - 1];
      s += "<path class='ln' stroke='" + l.color + "' d='" + d + "'/><circle cx='" + X(e[0]).toFixed(1) + "' cy='" + Y(e[1]).toFixed(1) + "' r='4.5' fill='" + l.color + "' stroke='#0b1215' stroke-width='2'/>";
      ends.push({ y: Y(e[1]), t: fmt(e[1]), c: l.color });
    });
    if (!f) {
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var q = 1; q < ends.length; q++) if (ends[q].y - ends[q - 1].y < 14) ends[q].y = ends[q - 1].y + 14;
      ends.forEach(function (e) { s += (comparing ? "<circle cx='" + (L + pw + 10) + "' cy='" + e.y.toFixed(1) + "' r='3.5' fill='" + e.c + "'/>" : "") + "<text class='ax end' x='" + (L + pw + (comparing ? 18 : 8)) + "' y='" + (e.y + 4).toFixed(1) + "'>" + e.t + "</text>"; });
    }
    s += "<g id='mk-x' visibility='hidden'><line class='xh' y1='" + T + "' y2='" + (T + ph) + "'/>" + lines.map(function (l) { return "<circle r='5' fill='" + l.color + "' stroke='#fff' stroke-width='1.5'/>"; }).join("") + "</g>";
    s += "<rect id='mk-hit' x='" + L + "' y='" + T + "' width='" + pw + "' height='" + ph + "' fill='transparent'/></svg><div class='mk-tip' id='mk-tip' hidden></div>";
    box.innerHTML = s;
    G = { L: L, pw: pw, i0: i0, i1: i1, end: end, X: X, Y: Y, lines: lines, f: f, now: now, v0: v0, comparing: comparing, W: W };
    $("#mk-legend").innerHTML = comparing
      ? lines.map(function (l) { return "<button type='button' data-drop='" + l.v.id + "' title='Remove'><i style='background:" + l.color + "'></i>" + esc(l.v.name) + " <em>" + pct(l.pts[l.pts.length - 1][1] / 100 - 1) + "</em> ×</button>"; }).join("") + "<span>Start of the period = 100. Pick up to four from the board below.</span>"
      : cmpOn ? "<span>Pick up to four series from the board below to compare them from the same starting line.</span>"
      : f ? "<span><i class='lg-l'></i>Actual, to " + mk.label(end) + "</span><span><i class='lg-m'></i>Projected path: the middle of what this line did over the same stretch in the past " + Math.round((v0.lastI - f.from) / 12) + " years</span><span><i class='lg-b'></i>Likely range: half of those stretches</span>" : "";
  }
  function point(e) {
    if (!G) return; var box = $("#mk-chart"), r = box.getBoundingClientRect(), px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    var i = Math.round(G.i0 + (px - G.L) / G.pw * (G.i1 - G.i0)); i = Math.max(G.i0, Math.min(G.i1, i));
    var gx = $("#mk-x"), tip = $("#mk-tip"), x = G.X(i), rows = "", dots = gx.querySelectorAll("circle"), ln = gx.querySelector("line");
    ln.setAttribute("x1", x); ln.setAttribute("x2", x);
    if (i <= G.end) {
      G.lines.forEach(function (l, k) {
        var j = Math.min(i, l.v.lastI), raw = l.v.f[j];
        if (raw == null) { dots[k].setAttribute("visibility", "hidden"); return; }
        var shown = raw / l.base; dots[k].setAttribute("visibility", "inherit"); dots[k].setAttribute("cx", G.X(j)); dots[k].setAttribute("cy", G.Y(shown));
        rows += "<div><i style='background:" + l.color + "'></i>" + (G.comparing ? esc(l.v.name) + " " : "") + "<b>" + val(l.v, raw) + "</b>" + (G.comparing ? " <em>" + shown.toFixed(0) + "</em>" : "") + "</div>";
      });
      if (!G.comparing && i < G.end) { var c = G.now / G.lines[0].v.f[i] - 1; if (isFinite(c)) rows += "<small>" + pct(c) + " from then to " + mk.label(G.end) + "</small>"; }
    } else if (G.f) {
      var h = i - G.end - 1; dots[0].setAttribute("visibility", "inherit"); dots[0].setAttribute("cx", x); dots[0].setAttribute("cy", G.Y(G.now * G.f.mid[h]));
      rows = "<div>Projected <b>" + val(G.v0, G.now * G.f.mid[h]) + "</b></div><div>Likely " + val(G.v0, G.now * G.f.lo2[h]) + " to " + val(G.v0, G.now * G.f.hi2[h]) + "</div><small>" + (h + 1) + " months ahead. Eight times in ten: " + val(G.v0, G.now * G.f.lo[h]) + " to " + val(G.v0, G.now * G.f.hi[h]) + ".</small>";
    }
    gx.setAttribute("visibility", "visible");
    tip.innerHTML = "<span>" + mk.label(i) + "</span>" + rows; tip.hidden = false;
    var tw = tip.offsetWidth, left = x + 14 + tw > G.W ? x - tw - 14 : x + 14; tip.style.left = Math.max(0, left) + "px";
  }
  function unpoint() { var gx = $("#mk-x"), tip = $("#mk-tip"); if (gx) gx.setAttribute("visibility", "hidden"); if (tip) tip.hidden = true; }

  /* ---------- tender month: the projected construction figure when the tender closes, after approvals are cleared ---------- */
  function awardBox() {
    var box = $("#mk-award"); box.hidden = focus !== "basket" || cmpOn || !fanOn; if (box.hidden) return;
    if (!$("#mk-aw")) box.innerHTML = "<div class='aw-ctl'><label for='mk-aw' id='aw-lab'></label><input type='range' id='mk-aw' min='1' max='" + K.horizon + "' step='1' value='" + award + "'></div><ul class='aw-out' id='aw-out'></ul>";
    awardOut();
  }
  function awardOut() {
    var v = view("basket"), f = fan(v), a = award - 1, now = v.b.con, lo = now * f.lo2[a], mid = now * f.mid[a], hi = now * f.hi2[a], cl = cleared();
    $("#aw-lab").innerHTML = "Tender closes in <b>" + mk.label(v.lastI + award) + "</b><span>, " + award + (award === 1 ? " month" : " months") + " after the latest prices. Set it to the month the approvals are cleared.</span>";
    $("#aw-out").innerHTML =
      "<li><em>Likely low</em><b>" + A.short(lo) + "</b><span class='" + dir(lo - now) + "'>" + signed(lo - now) + "</span></li>" +
      "<li class='m'><em>Projected at tender</em><b>" + A.short(mid) + "</b><span class='" + dir(mid - now) + "'>" + signed(mid - now) + "</span></li>" +
      "<li><em>Likely high</em><b>" + A.short(hi) + "</b><span class='" + dir(hi - now) + "'>" + signed(hi - now) + "</span></li>" +
      "<li class='w'><em>Closed in the cost range before tender</em><b>" + A.short(cl) + "</b><span>by your decisions and answers, against " + signed(mid - now) + " of projected price movement</span></li>";
  }

  function side() {
    var b = basket(), rows = [], tot = 0, max = 0;
    Object.keys(b.w).forEach(function (id) {
      var v = view(id), y = chg(v, 12), c = y == null ? 0 : b.con * b.w[id] * (1 - 1 / (1 + y));
      rows.push({ id: id, v: v, w: b.w[id], y: y, c: c }); tot += c; if (Math.abs(c) > max) max = Math.abs(c);
    });
    rows.sort(function (x, y) { return y.w - x.w; });
    var html = "<h3>What your " + A.short(b.con) + " rides on</h3><p class='sub'>Prices moved this fit-out by <b class='" + dir(tot) + "'>" + signed(tot) + "</b> in the last 12 months. The longer bar is the share of your cost; the figure on the right is what that one price did to it.</p><ul class='ride'>";
    var rest = 0, restC = 0;
    rows.forEach(function (r, k) {
      if (!allRows && k >= 8) { rest += r.w; restC += r.c; return; }
      html += "<li><button type='button' data-focus='" + r.id + "'" + (focus === r.id ? " aria-current='true'" : "") + "><span>" + esc(r.v.name) + "</span><em>" + (r.w * 100 < 1 ? "<1" : (r.w * 100).toFixed(0)) + "%</em>" +
        "<i><u style='width:" + (r.w / rows[0].w * 100).toFixed(1) + "%'></u></i><b class='" + dir(Math.abs(r.c) < 500 ? 0 : r.c) + "'>" + (Math.abs(r.c) < 500 ? "S$0" : signed(r.c)) + "</b></button></li>";
    });
    if (rows.length > 8) html += "<li><button type='button' id='mk-all'><span>" + (allRows ? "Show the eight biggest only" : (rows.length - 8) + " smaller ones ›") + "</span><em>" + (allRows ? "" : (rest * 100).toFixed(0) + "%") + "</em><b class='" + (allRows ? "" : dir(restC)) + "'>" + (allRows ? "" : signed(restC)) + "</b></button></li>";
    $("#mk-side").innerHTML = html + "</ul><p class='fine'>The shares are our working split of each package into what drives its price. The quantity surveyor replaces them with measured quantities at tender.</p>";
  }

  /* ---------- the board ---------- */
  function spark(v) {
    var s = Math.max(v.firstI, v.lastI - 120), lo = Infinity, hi = -Infinity, i, d = "";
    for (i = s; i <= v.lastI; i++) { var x = v.f[i]; if (x == null) continue; if (x < lo) lo = x; if (x > hi) hi = x; }
    for (i = s; i <= v.lastI; i++) { if (v.f[i] == null) continue; d += (d ? "L" : "M") + ((i - s) / (v.lastI - s) * 120).toFixed(1) + "," + (30 - (v.f[i] - lo) / ((hi - lo) || 1) * 28).toFixed(1); }
    return "<svg viewBox='0 0 120 32' preserveAspectRatio='none' aria-hidden='true'><path d='" + d + "'/></svg>";
  }
  function board() {
    var b = basket(), html = "";
    K.groups.forEach(function (g) {
      var ds = K.drivers.filter(function (d) { return d.g === g.id; }); if (!ds.length) return;
      html += "<section><h4>" + esc(g.name) + "</h4><div class='tiles'>";
      ds.forEach(function (d) {
        var v = view(d.id), y = chg(v, 12), s = span10(v), on = cmpOn ? cmp.indexOf(d.id) >= 0 : focus === d.id;
        html += "<button type='button' class='tile' data-tile='" + d.id + "' aria-pressed='" + on + "'>" +
          "<span class='t-n'>" + esc(d.name) + "</span>" + (b.w[d.id] ? "<span class='t-w'>" + (b.w[d.id] * 100 < 1 ? "under 1" : (b.w[d.id] * 100).toFixed(0)) + "% of your cost</span>" : "<span class='t-w'></span>") +
          "<span class='t-row'><b class='t-v'>" + mk.fmt(d, v.f[v.lastI]) + "</b><em class='t-c " + dir(y) + "'>" + (y == null ? "" : arrow(y) + " " + Math.abs(y * 100).toFixed(1) + "% in a year") + "</em></span>" +
          spark(v) + "<span class='t-r' title='Where today sits between the 10-year low and high'><i style='left:" + (s.pos * 100).toFixed(1) + "%'></i></span>" +
          "<small>" + esc(d.where) + "</small><span class='t-u'>" + (d.u === "index" ? "Index" : esc(d.u)) + " · " + mk.label(v.lastI) + "</span></button>";
      });
      html += "</div></section>";
    });
    $("#mk-board").innerHTML = html;
  }

  /* ---------- how it is worked out, folded away ---------- */
  function method() {
    var vb = view("basket"), f = fan(vb), names = {}; K.drivers.forEach(function (d) { names[d.id] = d.name; });
    var mix = P.cost.sections.map(function (s) {
      var m = K.mix[s.ref] || {}; return "<li><b>" + s.ref + " " + esc(s.name) + "</b> " + Object.keys(m).map(function (id) { return esc(names[id]) + " " + Math.round(m[id] * 100) + "%"; }).join(", ") + "</li>";
    }).join("");
    var src = Object.keys(P.market.sources).map(function (k) {
      var id = K.drivers.filter(function (d) { return mk.raw(d.id).set === k; })[0], v = id && view(id.id);
      return "<li><b>" + esc(P.market.sources[k]) + "</b> Latest: " + (v ? mk.label(mk.series(id.id).lastI) : "") + ". " + (mk.live(k) ? "Read live." : "Saved copy.") + "</li>";
    }).join("");
    $("#mk-method").innerHTML = "<summary>How this is worked out, and the sources</summary>" +
      "<p><b>Re-pricing.</b> Each cost package is split into the prices that drive it (list below). For any past month, each share is scaled by that month's official price against the latest one, and the shares are added back up. The result is what today's scope would have cost at that month's prices. It is not a record of what builders tendered.</p>" +
      "<p><b>The projected path.</b> For every number of months ahead, we take every change the same line made over that many months since " + mk.label(f.from) + " (" + f.n + " twelve-month stretches, which overlap). The projected path is the middle one. The shaded range holds the middle half of them, and the wider figures on the pointer hold eight in ten. It is a projection from past movement, not a guarantee: if the next three years fall outside what the last " + Math.round((vb.lastI - f.from) / 12) + " held, it will be wrong.</p>" +
      "<p><b>Why the tender month.</b> The projected movement in prices to the tender month is set beside the part of the cost range that the Employer's decisions and answers close before a tender opens (the first two parts of “Why the range is this wide” in the cost estimate). The first is a few per cent a year. The second is the larger figure, and it stays in any price agreed before it is closed.</p>" +
      "<p><b>Labour.</b> The labour line is the official index of labour cost per unit of construction work, published quarterly. We show the average of the last four quarters, because the raw figure jumps every bonus season. It moves with productivity as well as wages.</p>" +
      "<p><b>What each package rides on</b> (our working split):</p><ul class='mlist'>" + mix + "</ul><p><b>Sources</b>, all published by the Singapore Department of Statistics through data.gov.sg:</p><ul class='mlist'>" + src + "</ul>";
  }

  function paint() { orders(); head(); draw(); awardBox(); side(); board(); method(); $("#mk-stamp").textContent = "Latest official month " + mk.label(mk.n() - 1) + (mk.at() ? ". Read live at " + mk.at().toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore", hour: "2-digit", minute: "2-digit" }) + ", Singapore time." : ". Showing the saved copy until the live figures arrive."); }
  function setFocus(id) { focus = id; cmpOn = false; paint(); $("#mk-focus").scrollIntoView({ block: "nearest", behavior: "smooth" }); }

  root.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tile]"), id;
    if (t) {
      id = t.dataset.tile;
      if (!cmpOn) { setFocus(id); return; }
      var k = cmp.indexOf(id); if (k >= 0) cmp.splice(k, 1); else if (cmp.length < 4) cmp.push(id);
      head(); draw(); board(); return;
    }
    t = e.target.closest("[data-focus]"); if (t) { setFocus(t.dataset.focus); return; }
    t = e.target.closest("[data-drop]"); if (t) { cmp.splice(cmp.indexOf(t.dataset.drop), 1); head(); draw(); board(); return; }
    t = e.target.closest("#mk-range button"); if (t) { range = +t.dataset.r; head(); draw(); return; }
    if (e.target.closest("#mk-fan")) { fanOn = !fanOn; head(); draw(); awardBox(); return; }
    if (e.target.closest("#mk-cmp")) { cmpOn = !cmpOn; if (cmpOn && !cmp.length && focus !== "basket") cmp = [focus]; paint(); return; }
    if (e.target.closest("#mk-all")) { allRows = !allRows; side(); return; }
    if (e.target.closest("#mk-home")) { setFocus("basket"); }
  });
  root.addEventListener("input", function (e) { if (e.target.id === "mk-aw") { award = +e.target.value; draw(); awardOut(); orders(); } });
  var chartBox = $("#mk-chart");
  chartBox.addEventListener("mousemove", point); chartBox.addEventListener("touchstart", point, { passive: true }); chartBox.addEventListener("touchmove", point, { passive: true });
  chartBox.addEventListener("mouseleave", unpoint);
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (A.mods.market.on) draw(); }, 150); });

  A.mods.market = { on: false, show: function (arg) { if (arg && arg.focus) { focus = arg.focus; cmpOn = false; } paint(); } };
  A.on(function () { if (A.mods.market.on) paint(); });
})();
