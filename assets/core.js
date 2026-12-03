/* Shared engine: saved state, the cost model, module switching, clock and live price feed. */
(function () {
  "use strict";
  var P = window.PROJECT, C = P.cost;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- state, kept on this device ---------- */
  var KEY = "seletar7cd.v2", S = { asks: {}, sw: {}, pm: C.pmDefault, land: C.landAt, cont: 0, gst: false, pri: null, sign: null };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved) Object.keys(S).forEach(function (k) { if (saved[k] != null) S[k] = saved[k]; }); } catch (e) {}
  var subs = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function emit(what) { save(); subs.forEach(function (f) { f(what); }); }

  /* ---------- money ---------- */
  function money(v) { return "S$" + Math.round(v).toLocaleString("en-SG"); }
  function short(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return "S$" + (v / 1e6).toFixed(2) + "M";
    if (a >= 1e3) return "S$" + Math.round(v / 1e3) + "k";
    return "S$" + Math.round(v);
  }

  /* ---------- the cost model ---------- */
  var SW = {}; C.switches.forEach(function (s) { SW[s.id] = s; });
  function lineCalc(l) {
    var o = l[7] || {}, low = l[4], high = l[5], off = false, changed = false;
    if (o.sw && S.sw[o.sw]) {
      var sw = SW[o.sw];
      if (l[6] === "C") { low = 0; high = 0; off = true; }
      else if (sw.to) { low = sw.to[0]; high = sw.to[1]; changed = true; }
    }
    var work = low + (high - low) * S.land / 100;
    return { ref: l[0], name: l[1], qty: l[2], unit: l[3], low: low, high: high, work: work, kind: l[6], o: o, off: off, changed: changed, low0: l[4], high0: l[5] };
  }
  function calc() {
    var secs = C.sections.map(function (s) {
      var lines = s.lines.map(lineCalc), t = { low: 0, work: 0, high: 0 };
      lines.forEach(function (l) { t.low += l.low; t.work += l.work; t.high += l.high; });
      return { s: s, lines: lines, low: t.low, work: t.work, high: t.high };
    });
    var con = { low: 0, work: 0, high: 0 };
    secs.forEach(function (s) { con.low += s.low; con.work += s.work; con.high += s.high; });
    var fee = 0; C.fees.forEach(function (f) { if (f.amount) fee += f.amount; });
    var k = function (c) { var cont = c * S.cont / 100, pm = c * S.pm / 100, sub = c + cont + fee + pm; return { con: c, cont: cont, fee: fee, pm: pm, sub: sub, gst: S.gst ? sub * C.gst / 100 : 0, total: sub * (S.gst ? 1 + C.gst / 100 : 1) }; };
    return { secs: secs, low: k(con.low), work: k(con.work), high: k(con.high), nLines: secs.reduce(function (n, s) { return n + s.lines.length; }, 0) };
  }
  /* the same model with nothing switched and the default settings, to show what a decision saved */
  function baseline() {
    var keep = S; S = { asks: keep.asks, sw: {}, pm: keep.pm, land: keep.land, cont: keep.cont, gst: keep.gst };
    var r = calc(); S = keep; return r;
  }
  /* the figure with every setting at its starting position, and what the viewer has moved since */
  function base0() {
    var keep = S; S = { asks: keep.asks, sw: {}, pm: C.pmDefault, land: C.landAt, cont: 0, gst: false };
    var r = calc(); S = keep; return r;
  }
  function moved() {
    var a = [], n = Object.keys(S.sw).length;
    if (n) a.push(n + (n > 1 ? " decisions" : " decision") + " switched on");
    if (S.pm !== C.pmDefault) a.push("management at " + S.pm + "%");
    if (S.land !== C.landAt) a.push("range slider at " + S.land + "%");
    if (S.cont) a.push("contingency at " + S.cont + "%");
    if (S.gst) a.push("GST added");
    return a;
  }
  function reset() {
    Object.keys(S.sw).forEach(function (k) { delete S.sw[k]; });
    S.pm = C.pmDefault; S.land = C.landAt; S.cont = 0; S.gst = false; emit("reset");
  }
  /* share of the construction money that lands on each system: a package is split equally across the systems it serves */
  function zoneCost(m) {
    var z = {}; m = m || calc();
    m.secs.forEach(function (s) { var n = s.s.zones.length; s.s.zones.forEach(function (id) { z[id] = (z[id] || 0) + s.work / n; }); });
    return z;
  }
  function openAsks() { var n = 0; P.asks.forEach(function (a, i) { if (!S.asks[i + 1]) n++; }); return n; }

  /* ---------- modules ---------- */
  var mods = {}, current = "command";
  function go(name, arg) {
    if (!$("#m-" + name)) return;
    current = name; Object.keys(mods).forEach(function (k) { mods[k].on = k === name; });
    $$(".mod").forEach(function (m) { m.hidden = m.id !== "m-" + name; });
    $$("#rail-nav button").forEach(function (b) { if (b.dataset.mod === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    document.body.dataset.mod = name;
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    if (mods[name] && mods[name].show) mods[name].show(arg);
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-reset]")) { reset(); return; }
    var b = e.target.closest("button[data-mod]"); if (b) { go(b.dataset.mod); return; }
    var g = e.target.closest("[data-go]");
    if (g) { if (g.tagName === "A") e.preventDefault(); go(g.dataset.go, g.dataset.at ? { at: g.dataset.at } : g.hasAttribute("data-home") ? { home: true } : undefined); }
  });

  /* ---------- status bar ---------- */
  function paintStatus() {
    var m = calc();
    $("#st-total").textContent = short(m.work.total); $("#st-lab").textContent = moved().length ? "Your settings" : "Est. total";
    $("#st-open").textContent = openAsks() + " of " + P.asks.length;
    var lq = $("#lq"); if (lq) { lq.classList.toggle("hot", openAsks() > 0); $("#lq-n").textContent = openAsks() || ""; }
  }
  subs.push(paintStatus);
  var nextAt = 0;
  function clock() {
    $("#sgt").textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore" });
    var s = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
    $("#nxt").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    if (s === 0 && nextAt) poll();
  }

  /* ---------- live prices: official Singapore series, through data.gov.sg ---------- */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SNAP = window.MARKET_SNAPSHOT, MK = { n: 0, s: {}, live: {}, at: null, ver: 0 }, DRV = {}, cache = {};
  (P.market ? P.market.drivers : []).forEach(function (d) { DRV[d.id] = d; });
  if (SNAP) { MK.n = SNAP.months.length; Object.keys(SNAP.series).forEach(function (id) { var s = SNAP.series[id]; MK.s[id] = { name: s.name, raw: s.raw, row: s.row, set: s.set, v: s.v.slice() }; }); }
  /* a column name such as 2026Oct or 20263Q, as months counted from January 2000; a quarter sits on its last month */
  function mIdx(c) {
    var m = /^(\d{4})([A-Z][a-z]{2})$/.exec(c); if (m) return (m[1] - 2000) * 12 + MON.indexOf(m[2]);
    var q = /^(\d{4})([1-4])Q$/.exec(c); return q ? (q[1] - 2000) * 12 + q[2] * 3 - 1 : -1;
  }
  function mLabel(i) { return MON[((i % 12) + 12) % 12] + " " + (2000 + Math.floor(i / 12)); }
  /* one series, ready to use: gaps carried forward, and a running total where the series is a monthly flow */
  function series(id) {
    var c = cache[id]; if (c && c.ver === MK.ver) return c;
    var s = MK.s[id], d = DRV[id] || {}, n = MK.n, raw = s.v, f = new Array(n), last = null, lastI = -1, firstI = -1, i, k;
    if (d.roll) {
      var src = raw; raw = new Array(n);
      for (i = 0; i < n; i++) { var sum = 0, ok = i >= d.roll - 1; for (k = 0; ok && k < d.roll; k++) { if (src[i - k] == null) ok = false; else sum += src[i - k]; } raw[i] = ok ? sum : null; }
    }
    if (d.avg) { /* a quarterly series with a bonus season in it: use the average of the last four quarters */
      var q = raw; raw = new Array(n);
      for (i = 0; i < n; i++) { raw[i] = null; if (q[i] == null) continue; var tot = 0, cnt = 0; for (k = 0; k < d.avg; k++) if (q[i - 3 * k] != null) { tot += q[i - 3 * k]; cnt++; } if (cnt === d.avg) raw[i] = tot / cnt; }
    }
    for (i = 0; i < n; i++) { if (raw[i] != null) { last = raw[i]; lastI = i; if (firstI < 0) firstI = i; } f[i] = last; }
    return cache[id] = { ver: MK.ver, f: f, lastI: lastI, firstI: firstI, d: d };
  }
  function fmtV(d, v) {
    var n = v.toLocaleString("en-SG", { minimumFractionDigits: d.dp || 0, maximumFractionDigits: d.dp || 0 });
    if (/^S\$ million/.test(d.u) && v >= 1000) return "S$" + (v / 1000).toFixed(1) + " billion";
    if (/^thousand /.test(d.u) && v >= 1000) return (v / 1000).toFixed(1) + " million " + d.u.replace(/^thousand /, "").replace(/ in 12 months$/, "");
    if (/^S\$ /.test(d.u)) return "S$" + n + (/^S\$ per/.test(d.u) ? "" : d.u.slice(2).replace(/ in 12 months$/, ""));
    if (d.u === "index") return n;
    return n + " " + d.u.replace(/ in 12 months$/, "");
  }
  function ticker() {
    if (!MK.n) return;
    var html = "", latest = 0;
    Object.keys(DRV).forEach(function (id) {
      var d = DRV[id]; if (!d.tick || !MK.s[id]) return;
      var s = series(id), v = s.f[s.lastI], step = d.q ? 3 : 1, m1 = s.f[s.lastI - step], y1 = s.f[s.lastI - 12]; if (v == null) return;
      if (s.lastI > latest) latest = s.lastI;
      var dm = m1 ? (v / m1 - 1) * 100 : 0, dy = y1 ? (v / y1 - 1) * 100 : 0;
      var arrow = function (x) { return (x > 0.05 ? "▲" : x < -0.05 ? "▼" : "•") + " " + Math.abs(x).toFixed(1) + "%"; };
      html += "<span><i class='" + (dy > 0.05 ? "up" : dy < -0.05 ? "dn" : "") + "'></i><b>" + d.name + "</b> " + fmtV(d, v) + (/^S\$ per/.test(d.u) ? d.u.slice(2) : d.u === "index" ? " index" : "") +
        " · " + arrow(dm) + (d.q ? " in a quarter" : " in a month") + " · " + arrow(dy) + " in a year</span>";
    });
    html += "<span><i></i>" + (Object.keys(MK.live).length ? "Live from data.gov.sg" : "Saved copy of official figures") + ", latest month " + mLabel(latest) + "</span>";
    var t = $("#ticker"); t.innerHTML = html + html; t.style.animationDuration = Math.max(60, t.textContent.length / 9) + "s";
    $("#foot").textContent = "Prices: Singapore Department of Statistics, through data.gov.sg, latest month " + mLabel(latest) + ".";
  }
  /* ask the data service for just the rows we use, one dataset after another so we stay inside its limits.
     What it returns is kept on this device for a quarter of an hour, so reloading the page does not ask again. */
  var MKEY = "seletar7cd.market";
  function applySet(key, rows) {
    var hit = 0;
    Object.keys(rows).forEach(function (id) { var s = MK.s[id]; if (!s || s.set !== key) return; s.v = rows[id]; if (rows[id].length > MK.n) MK.n = rows[id].length; hit++; });
    if (hit) MK.live[key] = true; return hit;
  }
  function landed(at) {
    MK.ver++; MK.at = new Date(at);
    $("#chk").textContent = MK.at.toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore", hour: "2-digit", minute: "2-digit" });
    ticker(); emit("market");
  }
  function poll() {
    nextAt = Date.now() + 15 * 60 * 1000;
    if (!window.fetch || !SNAP) return;
    var queue = Object.keys(SNAP.sets), tries = {}, got = 0, kept = null;
    try { kept = JSON.parse(localStorage.getItem(MKEY) || "null"); } catch (e) {}
    if (kept && Date.now() - kept.at < 14 * 60 * 1000) {
      queue = queue.filter(function (key) { return !(kept.sets[key] && applySet(key, kept.sets[key])); });
      if (queue.length < Object.keys(SNAP.sets).length) { landed(kept.at); nextAt = kept.at + 15 * 60 * 1000; }
    } else kept = { at: 0, sets: {} };
    (function next() {
      if (!queue.length) {
        if (got) { kept.at = Date.now(); try { localStorage.setItem(MKEY, JSON.stringify(kept)); } catch (e) {} landed(kept.at); }
        else if (!MK.at) $("#chk").textContent = "offline";
        return;
      }
      var key = queue.shift(), ids = Object.keys(MK.s).filter(function (id) { return MK.s[id].set === key; }), names = [], ok = false;
      ids.forEach(function (id) { if (names.indexOf(MK.s[id].raw) < 0) names.push(MK.s[id].raw); });
      fetch("https://data.gov.sg/api/action/datastore_search?resource_id=" + SNAP.sets[key] + "&limit=60&filters=" + encodeURIComponent(JSON.stringify({ DataSeries: names })))
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) {
          var recs = j.result.records, rows = {};
          ids.forEach(function (id) {
            var s = MK.s[id], rec = recs.filter(function (r) { return r._id === s.row; })[0];
            if (!rec || String(rec.DataSeries).trim() !== s.name) return;
            var v = [], any = 0;
            Object.keys(rec).forEach(function (c) { var i = mIdx(c); if (i < 0) return; var x = parseFloat(rec[c]); if (!isNaN(x)) { v[i] = x; any++; } });
            if (any < 24) return;
            for (var i = 0; i < v.length; i++) if (v[i] === undefined) v[i] = null;
            rows[id] = v;
          });
          if (applySet(key, rows)) { kept.sets[key] = rows; got++; ok = true; }
        })
        .catch(function () {})
        .then(function () {
          if (!ok && (tries[key] = (tries[key] || 0) + 1) < 3) queue.push(key);   /* refused or unreachable: try again at the back of the line */
          setTimeout(next, ok ? 1600 : 7000);
        });
    })();
  }

  window.App = {
    P: P, S: S, $: $, $$: $$, money: money, short: short, calc: calc, baseline: baseline, base0: base0, moved: moved, reset: reset, zoneCost: zoneCost, openAsks: openAsks, SW: SW,
    on: function (f) { subs.push(f); }, emit: emit, go: go, mods: mods,
    set: function (k, v, what) { S[k] = v; emit(what || k); },
    tick: function (n, on) { if (on) S.asks[n] = 1; else delete S.asks[n]; emit("asks"); },
    flip: function (id, on) { if (on) S.sw[id] = 1; else delete S.sw[id]; emit("sw"); },
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    mk: SNAP ? {
      DRV: DRV, series: series, fmt: fmtV, label: mLabel,
      n: function () { return MK.n; }, ver: function () { return MK.ver; }, raw: function (id) { return MK.s[id]; },
      live: function (set) { return !!MK.live[set]; }, at: function () { return MK.at; }
    } : null
  };

  document.addEventListener("DOMContentLoaded", function () {
    paintStatus(); ticker(); poll(); clock(); setInterval(clock, 1000);
    var h = (location.hash || "").slice(1); go(h && document.getElementById("m-" + h) ? h : "command");
    window.addEventListener("hashchange", function () { var n = (location.hash || "").slice(1); if (n && n !== current && document.getElementById("m-" + n)) go(n); });
  });
})();

/* When this platform was last updated, and how often in the past day: read from its public repository, where every update is recorded. */
(function () {
  "use strict";
  var el = document.getElementById("st-upd"), out = document.getElementById("st-upd-t"), wth = document.getElementById("st-upd-w"), repo = window.PROJECT.meta.repo;
  if (!el || !repo || !window.fetch) return;
  var KEY = "seletar7cd.upd", d = null;
  function ago(ms) { var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), dd = Math.floor(h / 24); return m < 1 ? "just now" : m < 60 ? m + " min ago" : h < 24 ? h + " h ago" : dd + (dd === 1 ? " day ago" : " days ago"); }
  function show() {
    if (!d || !d.last) return;
    out.textContent = ago(Date.now() - d.last); wth.textContent = d.ai ? " with Claude" : "";
    el.title = d.n24 + (d.n24 === 1 ? " update" : " updates") + " in the 24 hours before this page was opened"; el.hidden = false;
  }
  try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (d && Date.now() - d.at < 600000) show();
  else fetch("https://api.github.com/repos/" + repo + "/commits?per_page=100").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) {
    if (!Array.isArray(a) || !a.length) return;
    var now = Date.now(), t = function (c) { return Date.parse(c.commit.committer.date); };
    d = { at: now, last: t(a[0]), n24: a.filter(function (c) { return now - t(c) < 86400000; }).length, ai: /Claude/.test(a[0].commit.message) };
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    show();
  }).catch(function () { if (d) show(); });
  setInterval(show, 30000);
})();
