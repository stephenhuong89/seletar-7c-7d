/* Shared engine: saved state, the cost model, module switching, clock and live price feed. */
(function () {
  "use strict";
  var P = window.PROJECT, C = P.cost;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- state, kept on this device ---------- */
  var KEY = "seletar7cd.v2", S = { asks: {}, sw: {}, pm: C.pmDefault, land: C.landAt, cont: 0, gst: false };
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
    var b = e.target.closest("[data-mod]"); if (b) { go(b.dataset.mod); return; }
    var g = e.target.closest("[data-go]"); if (g) go(g.dataset.go);
  });

  /* ---------- status bar ---------- */
  function paintStatus() {
    var m = calc();
    $("#st-total").textContent = short(m.work.total);
    $("#st-open").textContent = openAsks() + " of " + P.asks.length;
  }
  subs.push(paintStatus);
  var nextAt = 0;
  function clock() {
    $("#sgt").textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore" });
    var s = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
    $("#nxt").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    if (s === 0 && nextAt) poll();
  }

  /* ---------- live material prices: Singapore Department of Statistics, through data.gov.sg ---------- */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MAT = window.MATERIALS_SNAPSHOT, live = false;
  var SHORT = [[/^cement/i, "Cement", "per tonne"], [/^steel/i, "Steel bars", "per tonne"], [/granite/i, "Granite", "per tonne"], [/sand/i, "Concreting sand", "per tonne"], [/ready mixed/i, "Ready mixed concrete", "per m³"]];
  function ticker() {
    if (!MAT) return;
    var n = MAT.months.length, last = MAT.months[n - 1], label = last.slice(4) + " " + last.slice(0, 4), html = "";
    MAT.series.forEach(function (s) {
      var nm = SHORT.filter(function (x) { return x[0].test(s.name); })[0] || [0, s.name, ""], v = s.values[n - 1], m1 = s.values[n - 2], y1 = s.values[n - 13];
      if (v == null) return;
      var dm = m1 ? (v / m1 - 1) * 100 : 0, dy = y1 ? (v / y1 - 1) * 100 : 0;
      var arrow = function (d) { return (d > 0.05 ? "▲" : d < -0.05 ? "▼" : "•") + " " + Math.abs(d).toFixed(1) + "%"; };
      html += "<span><i class='" + (dm > 0.05 ? "up" : dm < -0.05 ? "dn" : "") + "'></i><b>" + nm[1] + "</b> S$" + v.toFixed(1) + " " + nm[2] + " · " + arrow(dm) + " in a month · " + arrow(dy) + " in a year</span>";
    });
    html += "<span><i></i>" + (live ? "Live from data.gov.sg" : "Saved copy of official prices") + ", " + label + "</span>";
    var t = $("#ticker"); t.innerHTML = html + html; t.style.animationDuration = Math.max(40, t.textContent.length / 9) + "s";
    $("#foot").textContent = "Material prices: Singapore Department of Statistics, " + label + ".";
  }
  function poll() {
    nextAt = Date.now() + 15 * 60 * 1000;
    if (!window.fetch) return;
    fetch("https://data.gov.sg/api/action/datastore_search?resource_id=d_29f7b431ad79f61f19a731a6a86b0247&limit=20")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var res = j.result, cols = res.fields.map(function (f) { return f.id; }).filter(function (c) { return /^(19|20)\d\d[A-Z]/.test(c); });
        cols.sort(function (a, b) { return (a.slice(0, 4) * 12 + MON.indexOf(a.slice(4))) - (b.slice(0, 4) * 12 + MON.indexOf(b.slice(4))); });
        if (cols.length < 13 || res.records.length < 5) return;
        MAT = { months: cols, series: res.records.map(function (r) { return { name: r.DataSeries, values: cols.map(function (c) { var v = parseFloat(r[c]); return isNaN(v) ? null : v; }) }; }) };
        live = true; window.MATERIALS_LIVE = MAT;
        $("#chk").textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Singapore", hour: "2-digit", minute: "2-digit" });
        ticker();
      }).catch(function () { $("#chk").textContent = "offline"; });
  }

  window.App = {
    P: P, S: S, $: $, $$: $$, money: money, short: short, calc: calc, baseline: baseline, zoneCost: zoneCost, openAsks: openAsks, SW: SW,
    on: function (f) { subs.push(f); }, emit: emit, go: go, mods: mods,
    set: function (k, v, what) { S[k] = v; emit(what || k); },
    tick: function (n, on) { if (on) S.asks[n] = 1; else delete S.asks[n]; emit("asks"); },
    flip: function (id, on) { if (on) S.sw[id] = 1; else delete S.sw[id]; emit("sw"); },
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  };

  document.addEventListener("DOMContentLoaded", function () {
    paintStatus(); ticker(); poll(); clock(); setInterval(clock, 1000);
    var h = (location.hash || "").slice(1); go(h && document.getElementById("m-" + h) ? h : "command");
  });
})();
