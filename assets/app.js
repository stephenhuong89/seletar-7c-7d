/* Seletar 7C & 7D dashboard. All content comes from data/project.js */
(function () {
  "use strict";
  var P = window.PROJECT;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var money = function (v) { return "S$" + Math.round(v).toLocaleString("en-SG"); };
  var short = function (v) { return v >= 1e6 ? "S$" + (v / 1e6).toFixed(v % 1e5 === 0 ? 1 : 2).replace(/0$/, "").replace(/\.$/, ".0") + "M" : "S$" + Math.round(v / 1000) + "k"; };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("seletar." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("seletar." + k, JSON.stringify(v)); } catch (e) {} }
  };
  var fmtDate = function (d) { return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" }); };
  var DAY = 864e5;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- header ---------------- */
  $("#status").textContent = P.meta.status;
  $("#live-text").textContent = "Updated " + P.meta.updated;
  $("#foot").textContent = "Last updated " + P.meta.updated + ". Material prices: Singapore Department of Statistics, data.gov.sg.";

  /* ---------------- facts ---------------- */
  P.facts.forEach(function (f) {
    $("#facts").appendChild(el("div", "", "<b>" + esc(f.value) + (f.unit ? "<small>" + esc(f.unit) + "</small>" : "") + "</b><span>" + esc(f.label) + "</span>"));
  });

  /* ---------------- plant: selection shared by 3D, drawing and panel ---------------- */
  var zones = P.zones, sel = store.get("zone", zones[0].id), hidden = {};
  var listeners = [];
  var App = window.App = {
    zones: zones, cats: P.cats,
    selected: function () { return sel; },
    isHidden: function (z) { return !!hidden[z.cat]; },
    select: function (id, from) { sel = id; store.set("zone", id); renderDetail(); syncPins(); listeners.forEach(function (f) { f(id, from); }); },
    onSelect: function (f) { listeners.push(f); },
    onFilter: null
  };
  var byId = function (id) { return zones.filter(function (z) { return z.id === id; })[0]; };

  Object.keys(P.cats).forEach(function (k) {
    var b = el("button", "chip", "<i style='background:" + P.cats[k].color + "'></i>" + esc(P.cats[k].name));
    b.type = "button"; b.setAttribute("aria-pressed", "true");
    b.onclick = function () {
      hidden[k] = !hidden[k]; b.classList.toggle("off", hidden[k]); b.setAttribute("aria-pressed", String(!hidden[k]));
      syncPins(); if (App.onFilter) App.onFilter();
    };
    $("#catchips").appendChild(b);
  });

  function renderDetail() {
    var z = byId(sel), c = P.cats[z.cat], i = zones.indexOf(z);
    $("#detail").innerHTML =
      "<span class='tag'><i style='background:" + c.color + "'></i>" + esc(c.name) + " · " + esc(z.unit) + "</span>" +
      "<h3>" + esc(z.name) + "</h3><p>" + esc(z.what) + "</p>" +
      "<h4>What it needs before it can run</h4><ul>" + z.needs.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
      "<p class='who'><b>Led by</b> " + esc(z.lead) + "</p>" +
      "<div class='stepper'><button type='button' id='zprev'>Previous</button><button type='button' id='znext'>Next (" + (i + 1) + " of " + zones.length + ")</button></div>";
    $("#zprev").onclick = function () { App.select(zones[(i - 1 + zones.length) % zones.length].id, "panel"); };
    $("#znext").onclick = function () { App.select(zones[(i + 1) % zones.length].id, "panel"); };
  }

  /* drawing pins: page positions are % of the full sheet; the image is a crop of it */
  var CROP = { x0: 9, x1: 96, y0: 27, y1: 86 };
  zones.forEach(function (z) {
    var b = el("button", "pin", String(z.n)); b.type = "button"; b.dataset.id = z.id;
    b.style.background = P.cats[z.cat].color; b.setAttribute("aria-label", z.name);
    b.style.left = ((z.page[0] - CROP.x0) / (CROP.x1 - CROP.x0) * 100) + "%";
    b.style.top = ((z.page[1] - CROP.y0) / (CROP.y1 - CROP.y0) * 100) + "%";
    b.onclick = function () { App.select(z.id, "dwg"); };
    $("#dwgpins").appendChild(b);
  });
  function syncPins() {
    document.querySelectorAll(".pin").forEach(function (p) {
      var z = byId(p.dataset.id);
      p.classList.toggle("on", z.id === sel);
      p.hidden = !!hidden[z.cat];
    });
  }
  App.syncPins = syncPins;
  $("#viewseg").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    $("#viewseg").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    var d = b.dataset.v === "dwg";
    $("#view3d").hidden = d; $("#viewdwg").hidden = !d;
    if (!d) window.dispatchEvent(new Event("resize"));
  };
  renderDetail(); syncPins();

  /* ---------------- cost ---------------- */
  var C = P.cost, con = store.get("con", C.constructionDefault), pm = store.get("pm", C.pmDefault);
  var feeSum = C.fees.reduce(function (s, f) { return s + (f.amount || 0); }, 0);
  var slider = $("#c-slider");
  slider.min = C.constructionLow; slider.max = C.constructionHigh; slider.value = con;
  C.pmRates.forEach(function (r) {
    var b = el("button", "", r + "% project management"); b.type = "button"; b.dataset.r = r;
    b.onclick = function () { pm = r; store.set("pm", pm); renderCost(); };
    $("#pmseg").appendChild(b);
  });
  function renderCost() {
    var pmFee = con * pm / 100, total = con + feeSum + pmFee;
    $("#c-total").textContent = "S$" + (total / 1e6).toFixed(2) + "M";
    var lo = C.constructionLow * (1 + C.pmRates[0] / 100) + feeSum, hi = C.constructionHigh * (1 + C.pmRates[C.pmRates.length - 1] / 100) + feeSum;
    $("#c-range").textContent = "likely range S$" + (lo / 1e6).toFixed(1) + "M to S$" + (hi / 1e6).toFixed(1) + "M, plus structural design";
    $("#c-con").textContent = money(con); $("#c-fee").textContent = money(feeSum); $("#c-pm").textContent = money(pmFee);
    var bars = $("#c-bar").children;
    bars[0].style.width = (con / total * 100) + "%"; bars[1].style.width = Math.max(feeSum / total * 100, .8) + "%"; bars[2].style.width = Math.max(pmFee / total * 100, .8) + "%";
    $("#pmseg").querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", +b.dataset.r === pm); });
    var share = Math.round(con / total * 100);
    $("#c-say").textContent = "Of every S$100 you spend, about S$" + share + " goes to the builder. That is why the builder is chosen by open tender: competition works on the biggest part.";
    slider.setAttribute("aria-valuetext", money(con));
  }
  slider.oninput = function () { con = +slider.value; store.set("con", con); renderCost(); };
  renderCost();

  var pmax = Math.max.apply(null, C.packages.map(function (p) { return p.high; }));
  C.packages.forEach(function (p, i) {
    var r = el("div", "pk-row", "<span>" + esc(p.name) + "<em>" + short(p.low) + " to " + short(p.high) + "</em></span><div class='pk-track'><i style='left:" + (p.low / pmax * 100) + "%;width:" + ((p.high - p.low) / pmax * 100) + "%;animation-delay:" + (i * 40) + "ms'></i></div>");
    $("#pk").appendChild(r);
  });
  C.fees.forEach(function (f) {
    $("#fees").appendChild(el("div", f.amount == null ? "tbc" : "", "<span>" + esc(f.name) + "</span><b>" + (f.amount == null ? esc(f.note) : money(f.amount)) + "</b>"));
  });
  C.checks.forEach(function (c) { $("#checks").appendChild(el("div", "", "<b>" + esc(c.title) + "</b>" + esc(c.text))); });

  /* ---------------- material prices (live from data.gov.sg, snapshot as fallback) ---------------- */
  var MAT = window.MATERIALS_SNAPSHOT, months = 36, live = false;
  var UNITS = { "Cement": "per tonne", "Steel": "per tonne", "Granite": "per tonne", "Concreting": "per tonne", "Ready": "per m³" };
  var USE = { "Cement": "Plinths and floor repairs", "Steel": "Plinths, foundations, crane supports", "Granite": "Goes into the concrete", "Concreting": "Goes into the concrete", "Ready": "Plinths, fire wall, X-ray room" };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var lab = function (m) { return m.slice(4) + " " + m.slice(0, 4); };
  function renderPrices() {
    var g = $("#pgrid"); g.innerHTML = "";
    var order = [1, 4, 0, 2, 3];
    var ms = MAT.months.slice(-months);
    order.forEach(function (idx) {
      var s = MAT.series[idx]; if (!s) return;
      var vals = s.values.slice(-months), key = s.name.split(" ")[0];
      var pts = vals.map(function (v, i) { return v == null ? null : [i, v]; }).filter(Boolean);
      var first = pts[0][1], last = pts[pts.length - 1][1], ch = (last - first) / first * 100;
      var mn = Math.min.apply(null, pts.map(function (p) { return p[1]; })), mx = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
      var W = 400, H = 120, pad = 10, n = vals.length - 1 || 1;
      var X = function (i) { return i / n * W; }, Y = function (v) { return H - pad - (v - mn) / ((mx - mn) || 1) * (H - 2 * pad - 14); };
      var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join(" ");
      var col = Math.abs(ch) < 1 ? "#86868b" : ch > 0 ? "#d70015" : "#248a3d";
      var cls = Math.abs(ch) < 1 ? "fl" : ch > 0 ? "up" : "dn";
      var word = Math.abs(ch) < 1 ? "Flat" : (ch > 0 ? "Up " : "Down ") + Math.abs(ch).toFixed(1) + "%";
      var card = el("div", "pc",
        "<h3>" + esc(s.name.replace(/\s*\(.*\)/, "")) + "</h3>" +
        "<div class='v'>S$" + last.toLocaleString("en-SG") + "<small>" + (UNITS[key] || "") + "</small></div>" +
        "<div class='d " + cls + "'>" + word + " since " + lab(ms[pts[0][0]]) + "</div>" +
        "<div class='mm'>Low S$" + mn.toLocaleString("en-SG") + " · High S$" + mx.toLocaleString("en-SG") + "</div>" +
        "<div class='tip'>" + esc(USE[key] || "") + "</div>" +
        "<svg viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none' role='img' aria-label='" + esc(s.name) + " price history'>" +
        "<path d='" + d + " L" + W + " " + H + " L0 " + H + " Z' fill='" + col + "' opacity='.1'/><path d='" + d + "' fill='none' stroke='" + col + "' stroke-width='2.2' vector-effect='non-scaling-stroke' stroke-linejoin='round'/>" +
        "<line class='cur' y1='0' y2='" + H + "' stroke='#1d1d1f' stroke-width='1' vector-effect='non-scaling-stroke' opacity='0'/></svg>");
      var svg = $("svg", card), cur = $(".cur", card), tip = $(".tip", card), rest = tip.textContent;
      svg.addEventListener("pointermove", function (e) {
        var r = svg.getBoundingClientRect(), i = Math.round((e.clientX - r.left) / r.width * n); i = Math.max(0, Math.min(n, i));
        if (vals[i] == null) return;
        cur.setAttribute("x1", X(i)); cur.setAttribute("x2", X(i)); cur.setAttribute("opacity", ".5");
        tip.innerHTML = "<b>S$" + vals[i].toLocaleString("en-SG") + "</b><br>" + lab(ms[i]);
      });
      svg.addEventListener("pointerleave", function () { cur.setAttribute("opacity", "0"); tip.textContent = rest; });
      g.appendChild(card);
    });
    var latest = lab(MAT.months[MAT.months.length - 1]);
    /* ticker tape: latest price, change on the month, change on the year */
    var SHORT = { "Cement": "CEMENT", "Steel": "STEEL BARS", "Granite": "GRANITE", "Concreting": "SAND", "Ready": "READY MIX" };
    var pct = function (a, b) { return b ? (a - b) / b * 100 : 0; };
    var arrow = function (c) { return "<i class='" + (Math.abs(c) < 0.05 ? "fl" : c > 0 ? "up" : "dn") + "'>" + (Math.abs(c) < 0.05 ? "■ 0.0%" : (c > 0 ? "▲ " : "▼ ") + Math.abs(c).toFixed(1) + "%") + "</i>"; };
    var tape = order.map(function (idx) {
      var s = MAT.series[idx], v = s.values.filter(function (x) { return x != null; }), n = v.length;
      return "<span class='tk'><b>" + SHORT[s.name.split(" ")[0]] + "</b>S$" + v[n - 1].toLocaleString("en-SG") + " " + arrow(pct(v[n - 1], v[n - 2])) + "<span>month</span> " + arrow(pct(v[n - 1], v[n - 13])) + "<span>year</span></span>";
    }).join("") + "<span class='tk'><b>TENDER PRICES</b>2025 <i class='up'>▲ 0.9%</i><span>forecast 2026</span><i class='up'>▲ 3% to 5%</i></span><span class='tk'><span>" + (live ? "Live feed" : "Saved copy") + ", " + latest + "</span></span>";
    document.getElementById("tk-run").innerHTML = tape + tape;
    $("#psrc").textContent = (live ? "Live from data.gov.sg" : "Saved copy") + ", latest month " + latest + ". Singapore Department of Statistics.";
    var steel = MAT.series[1].values, rmc = MAT.series[4].values;
    var chg = function (a) { var v = a.slice(-13).filter(function (x) { return x != null; }); return (v[v.length - 1] - v[0]) / v[0] * 100; };
    var w = function (c) { return Math.abs(c) < 1 ? "flat" : (c > 0 ? "up " : "down ") + Math.abs(c).toFixed(1) + "%"; };
    $("#pnote").innerHTML = "<b>What it means for this job.</b> Over the last 12 months steel bars are " + w(chg(steel)) + " and ready mixed concrete is " + w(chg(rmc)) +
      ". These materials feed the builder's works and the X-ray room, about S$250,000 to S$650,000 of the budget. Copper for cables is not in the official series, so we track it from the electrical quotes instead.";
  }
  $("#pseg").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return; months = +b.dataset.m;
    $("#pseg").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); }); renderPrices();
  };
  renderPrices();
  if (window.fetch) {
    fetch("https://data.gov.sg/api/action/datastore_search?resource_id=d_29f7b431ad79f61f19a731a6a86b0247&limit=20")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var res = j.result, cols = res.fields.map(function (f) { return f.id; }).filter(function (c) { return /^(19|20)\d\d[A-Z]/.test(c); });
        cols.sort(function (a, b) { return (a.slice(0, 4) * 12 + MON.indexOf(a.slice(4))) - (b.slice(0, 4) * 12 + MON.indexOf(b.slice(4))); });
        cols = cols.slice(-72);
        if (cols.length < 12 || res.records.length < 5) return;
        MAT = { months: cols, series: res.records.map(function (r) { return { name: r.DataSeries, values: cols.map(function (c) { var v = parseFloat(r[c]); return isNaN(v) ? null : v; }) }; }) };
        live = true; renderPrices();
      }).catch(function () {});
  }

  /* ---------------- map ---------------- */
  (function () {
    if (!window.L) { document.getElementById("site").hidden = true; return; }
    var home = P.places[0];
    var map = L.map("map", { zoomControl: false, scrollWheelZoom: false, attributionControl: true }).setView([home.lat, home.lng], 17);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    var sat = L.layerGroup([
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 20, maxNativeZoom: 19, attribution: "Esri World Imagery" }),
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}", { maxZoom: 20, maxNativeZoom: 19, opacity: .8 })
    ]).addTo(map);
    var street = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 20, maxNativeZoom: 19, attribution: "OpenStreetMap contributors" });
    var G = window.SITE_GEO || {};
    var outline = function (g, color, label) {
      if (!g) return;
      L.geoJSON(g, { style: { color: color, weight: 3, fillColor: color, fillOpacity: .28 } }).addTo(map)
        .bindTooltip(label, { permanent: true, direction: "center", className: "maplabel" });
    };
    outline(G.c, "#0a84ff", "7C"); outline(G.d, "#0a84ff", "7D"); outline(G.n7, "#ffffff", "No. 7");
    var km = function (a, b) { var R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); };
    P.places.forEach(function (pl, i) {
      var d = km(home, pl), dist = i === 0 ? "here" : d < 1 ? Math.round(d * 1000 / 10) * 10 + " m" : d.toFixed(1) + " km";
      var b = el("button", "pl" + (i === 0 ? " on" : ""), "<b>" + esc(pl.name) + "</b><em>" + dist + "</em><span>" + esc(pl.note) + "</span>"); b.type = "button";
      b.onclick = function () {
        document.querySelectorAll(".pl").forEach(function (x) { x.classList.toggle("on", x === b); });
        map.flyTo([pl.lat, pl.lng], pl.zoom, { duration: reduceMotion ? 0 : 1.6 });
      };
      $("#places").appendChild(b);
      if (i > 1) L.circleMarker([pl.lat, pl.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#ff9f0a", fillOpacity: 1 }).addTo(map).bindTooltip(pl.name, { className: "maplabel", direction: "top" });
    });
    $("#mapseg").onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      $("#mapseg").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      if (b.dataset.s === "sat") { map.removeLayer(street); sat.addTo(map); } else { map.removeLayer(sat); street.addTo(map); }
    };
    map.on("click", function () { map.scrollWheelZoom.enable(); });
    /* arrive from above the first time the map scrolls into view */
    if (window.IntersectionObserver && !reduceMotion) {
      map.setView([home.lat, home.lng], 14, { animate: false });
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); map.invalidateSize(); map.flyTo([home.lat, home.lng], 18, { duration: 2.4 }); } }, { threshold: .4 });
      io.observe(document.getElementById("map"));
    }
  })();

  /* ---------------- delivery ---------------- */
  var mkey = "traditional";
  Object.keys(P.models).forEach(function (k) {
    if (k === "note") return;
    var b = el("button", "", esc(P.models[k].name)); b.type = "button"; b.dataset.k = k;
    b.onclick = function () { mkey = k; renderModel(); };
    $("#mseg").appendChild(b);
  });
  function renderModel() {
    var m = P.models[mkey], t = mkey === "traditional";
    $("#mseg").querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.k === mkey); });
    var org = t
      ? "<div class='n c'>You</div><div class='ln'></div><div class='row'><div class='n us'>CVC Engineers<small>designs, gets approvals, manages</small></div><div class='n'>Builder<small>chosen by open tender</small></div></div><div class='ln'></div><div class='n us'>We inspect the builder for you</div>"
      : "<div class='n c'>You</div><div class='ln'></div><div class='n'>Design-and-build contractor<small>one price for both</small></div><div class='ln'></div><div class='n'>Its own engineers<small>answer to the builder</small></div>";
    $("#model").innerHTML =
      "<div class='m-card" + (t ? "" : " alt") + "'><span class='verdict-tag'>" + esc(m.verdict) + "</span><h3>" + esc(m.name) + "</h3><p>" + esc(m.line) + "</p><div class='org'>" + org + "</div></div>" +
      "<div class='m-card'><div class='m-rows'>" + m.rows.map(function (r) { return "<div><b><i class='" + r[1] + "'></i>" + esc(r[0]) + "</b><span>" + esc(r[2]) + "</span></div>"; }).join("") + "</div></div>";
  }
  renderModel(); $("#mnote").textContent = P.models.note;

  /* ---------------- how we work ---------------- */
  P.ways.forEach(function (w) {
    $("#way-cards").appendChild(el("div", "wy", "<h3>" + esc(w.word) + "</h3><p>" + esc(w.line) + "</p><ul>" + w.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>"));
  });

  /* ---------------- approvals ---------------- */
  P.authorities.forEach(function (a, i) {
    var b = el("button", "au", "<b>" + esc(a.code) + "</b><span>" + esc(a.name) + "</span><ul>" + a.items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "<li class='ld'>Led by " + esc(a.lead) + "</li></ul>");
    b.type = "button"; b.setAttribute("aria-expanded", i === 0 ? "true" : "false");
    b.onclick = function () {
      var open = b.getAttribute("aria-expanded") === "true";
      document.querySelectorAll(".au").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
      b.setAttribute("aria-expanded", String(!open));
    };
    $("#auth").appendChild(b);
  });

  /* ---------------- timeline ---------------- */
  var weeks = P.stageWeeks, totalW = weeks.reduce(function (a, b) { return a + b; }, 0);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var earliest = new Date(today.getTime() + totalW * 7 * DAY);
  var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var dateIn = $("#tl-date");
  dateIn.value = store.get("target", iso(new Date(earliest.getTime() + 28 * DAY)));
  function renderTL() {
    var target = new Date(dateIn.value + "T00:00:00"); if (isNaN(target)) return;
    store.set("target", dateIn.value);
    var start = new Date(target.getTime() - totalW * 7 * DAY), slack = Math.round((start - today) / DAY);
    var v = $("#tl-verdict");
    if (slack >= 0) { v.className = "verdict ok"; v.textContent = slack === 0 ? "Feasibility has to start today." : "Achievable. Feasibility has to start by " + fmtDate(start) + ", " + slack + " days from today."; }
    else { v.className = "verdict late"; v.textContent = "Too tight by " + Math.ceil(-slack / 7) + " weeks. Starting today, the earliest is " + fmtDate(earliest) + "."; }
    var t0 = Math.min(start.getTime(), today.getTime()), t1 = Math.max(target.getTime(), today.getTime()), span = t1 - t0;
    var lead = (start.getTime() - t0) / span * 100;
    var html = "<div class='tl-in'><div class='tl-track'>" + (lead > 0 ? "<div style='flex:0 0 " + lead + "%'></div>" : "");
    var cur = start.getTime();
    P.stages.forEach(function (s, i) {
      var a = cur, b = cur + weeks[i] * 7 * DAY; cur = b;
      var cls = today.getTime() >= b ? " done" : today.getTime() >= a ? " now" : "";
      html += "<div class='tl-seg" + cls + "' style='flex:" + weeks[i] + " 1 0' title='" + esc(s.name) + "'>" + esc(s.name) + "<small>" + fmtDate(new Date(a)) + " · " + weeks[i] + " wk</small></div>";
    });
    var tp = (today.getTime() - t0) / span * 100;
    html += "</div><div class='tl-today" + (tp > 80 ? " flip" : "") + "' style='left:" + tp + "%'><span>Today, " + fmtDate(today) + "</span></div></div>";
    html += "<div class='tl-list'>" + P.stages.map(function (s) { return "<div><b>" + esc(s.name) + "</b>" + esc(s.text) + "</div>"; }).join("") + "</div>";
    $("#tl").innerHTML = html;
  }
  dateIn.onchange = renderTL; dateIn.oninput = renderTL; renderTL();

  /* ---------------- savings + checklist ---------------- */
  var picks = store.get("picks", {});
  P.savings.forEach(function (s, i) {
    var b = el("button", "sv", "<b>" + esc(s.title) + "</b><span>" + esc(s.text) + "</span>"); b.type = "button";
    b.setAttribute("aria-pressed", String(!!picks[i]));
    b.onclick = function () { picks[i] = !picks[i]; b.setAttribute("aria-pressed", String(!!picks[i])); store.set("picks", picks); countFb(); };
    $("#sav").appendChild(b);
  });
  var done = store.get("asks", {});
  function ring() {
    var n = P.asks.filter(function (_, i) { return done[i]; }).length;
    $("#ringn").textContent = n + " / " + P.asks.length;
    $("#ringarc").style.strokeDashoffset = 326.7 * (1 - n / P.asks.length);
  }
  P.asks.forEach(function (a, i) {
    var li = el("li", "", "<label><input type='checkbox'" + (done[i] ? " checked" : "") + "><span>" + esc(a) + "</span></label>");
    $("input", li).onchange = function (e) { done[i] = e.target.checked; store.set("asks", done); ring(); };
    $("#todo").appendChild(li);
  });
  ring();

  /* ---------------- feedback ---------------- */
  var fb = store.get("fb", {}), sheet = $("#sheet");
  var parts = [].map.call(document.querySelectorAll("[data-fb]"), function (s) { return s.dataset.fb; });
  var LABEL = { right: "Looks right", unsure: "Not sure", wrong: "This is wrong" };
  parts.forEach(function (p) {
    var row = el("div", "fbrow", "<b>" + esc(p) + "</b><div class='seg' role='group' aria-label='" + esc(p) + "'>" +
      Object.keys(LABEL).map(function (k) { return "<button type='button' data-v='" + k + "'>" + LABEL[k] + "</button>"; }).join("") +
      "</div><input type='text' placeholder='Why? (optional)' aria-label='Comment on " + esc(p) + "'>");
    var cur = fb[p] || {};
    var paint = function () { row.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === cur.v); }); };
    row.querySelector(".seg").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cur.v = cur.v === b.dataset.v ? null : b.dataset.v; fb[p] = cur; store.set("fb", fb); paint(); countFb(); buildSend(); };
    var inp = row.querySelector("input"); inp.value = cur.t || "";
    inp.oninput = function () { cur.t = inp.value; fb[p] = cur; store.set("fb", fb); countFb(); buildSend(); };
    paint(); $("#fbrows").appendChild(row);
  });
  var note = $("#fb-note"); note.value = store.get("note", ""); note.oninput = function () { store.set("note", note.value); countFb(); buildSend(); };
  function message() {
    var lines = ["Feedback on the Seletar 7C & 7D dashboard (" + P.meta.updated + ")", ""];
    parts.forEach(function (p) { var c = fb[p]; if (c && (c.v || c.t)) lines.push("- " + p + ": " + (c.v ? LABEL[c.v] : "") + (c.t ? (c.v ? ". " : "") + c.t : "")); });
    var pk = P.savings.filter(function (_, i) { return picks[i]; }).map(function (s) { return s.title; });
    if (pk.length) lines.push("", "Savings to pursue:", pk.map(function (x) { return "- " + x; }).join("\n"));
    var sent = P.asks.filter(function (_, i) { return done[i]; });
    if (sent.length) lines.push("", "Already sent to you: " + sent.length + " of " + P.asks.length + " items");
    if (dateIn.value) lines.push("", "Target production date: " + fmtDate(new Date(dateIn.value + "T00:00:00")));
    lines.push("", "Budget tested on the page: " + money(con) + " construction, " + pm + "% project management");
    if (note.value.trim()) lines.push("", note.value.trim());
    return lines.join("\n");
  }
  function countFb() {
    var n = parts.filter(function (p) { return fb[p] && (fb[p].v || fb[p].t); }).length + (note.value.trim() ? 1 : 0);
    $("#fabn").hidden = !n; $("#fabn").textContent = n;
  }
  function buildSend() {
    var m = message(), c = P.contact || {}, h = "";
    if (c.whatsapp) h += "<a class='btn' target='_blank' rel='noopener' href='https://wa.me/" + encodeURIComponent(c.whatsapp) + "?text=" + encodeURIComponent(m) + "'>Send by WhatsApp</a>";
    if (c.email) h += "<a class='btn" + (c.whatsapp ? " g" : "") + "' href='mailto:" + encodeURIComponent(c.email) + "?subject=" + encodeURIComponent("Seletar 7C & 7D feedback") + "&body=" + encodeURIComponent(m) + "'>Send by email</a>";
    h += "<button type='button' class='btn" + (c.whatsapp || c.email ? " g" : "") + "' id='fbcopy'>Copy feedback</button><span class='fb-msg' id='fbmsg'>" + (c.whatsapp || c.email ? "Opens your own WhatsApp or email with the message ready. You press send." : "Copy it and paste it into a message to us.") + "</span>";
    $("#fbsend").innerHTML = h;
    $("#fbcopy").onclick = function () {
      var ok = function () { $("#fbmsg").textContent = "Copied. Paste it into a message to us."; };
      if (navigator.clipboard) navigator.clipboard.writeText(m).then(ok, function () { $("#fbmsg").textContent = m; }); else $("#fbmsg").textContent = m;
    };
  }
  $("#fab").onclick = function () { buildSend(); if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", ""); };
  sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.close(); });
  countFb();
})();
