/* Command: one map from the sky down to the machine. Satellite, then the client's own drawing
   placed on the two units, then every system modelled in 3D where that drawing shows it (assets/model.js). */
(function () {
  "use strict";
  var A = window.App, P = A.P, G = P.geo, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc;
  if (!window.maplibregl) { $("#map").innerHTML = "<p class='nomap'>The map could not load in this browser.</p>"; return; }

  /* ---------- drawing pixels to the earth ---------- */
  var B = G.bearing * Math.PI / 180, COS = Math.cos(G.lat * Math.PI / 180);
  function ll(x, y) {
    var dx = (x - G.p0[0]) * G.mx, dy = (y - G.p0[1]) * G.my;
    var e = dx * Math.sin(B) + dy * Math.cos(B), n = dx * Math.cos(B) - dy * Math.sin(B);
    return [G.lng + e / (111320 * COS), G.lat + n / 110574];
  }
  function rect(b) { return [[ll(b[0], b[1]), ll(b[0] + b[2], b[1]), ll(b[0] + b[2], b[1] + b[3]), ll(b[0], b[1] + b[3]), ll(b[0], b[1])]]; }
  function circ(c, r, n) { var a = [], i; n = n || 32; for (i = 0; i <= n; i++) a.push(ll(c[0] + r * Math.cos(i / n * 2 * Math.PI), c[1] + r * Math.sin(i / n * 2 * Math.PI))); return [a]; }
  function poly(p) { return p.c ? circ(p.c, p.r) : rect(p); }
  function mid(p) { return p.c ? p.c : [p[0] + p[2] / 2, p[1] + p[3] / 2]; }
  function feat(geom, props) { return { type: "Feature", properties: props, geometry: geom }; }
  function fc(a) { return { type: "FeatureCollection", features: a }; }
  var UP = G.bearing - 90;                       /* map bearing that puts the drawing upright */
  var HOME = ll(849, 700);

  /* ---------- state ---------- */
  var layer = "systems", sel = null, selLimit = null, catOff = {}, authSel = null, routeOff = {}, flat = false, view = "site", spin = true, bare = false, ready = false;
  var ZBY = {}; P.zones.forEach(function (z) { ZBY[z.id] = z; });
  var phone = function () { return window.innerWidth < 900; };
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function openOf(z) { return z.asks.filter(function (n) { return !S.asks[n]; }); }
  var DIM = "#39434b";
  function mix(a, b, t) { var p = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }, o = "#", i; for (i = 0; i < 3; i++) o += ("0" + Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16)).slice(-2); return o; }
  var costNow = {}, costMax = 1;
  function look(z) {
    if (layer === "systems") return { col: catOff[z.cat] ? DIM : P.cats[z.cat].color, h: z.h };
    if (layer === "questions") { var n = openOf(z).length; return { col: n === 0 ? "#34d058" : n === 1 ? "#ffd166" : "#ff5a3c", h: z.h, tag: n ? n + " open" : "clear" }; }
    if (layer === "approvals") {
      if (authSel) return { col: z.auth.indexOf(authSel) >= 0 ? "#ffd166" : DIM, h: z.h };
      var k = z.auth.length; return { col: k <= 1 ? "#6cc5ff" : k === 2 ? "#ffd166" : k === 3 ? "#ff9f43" : "#ff5a3c", h: z.h, tag: z.auth.join(" · ") };
    }
    if (layer === "cost") { var c = costNow[z.id] || 0, t = c / costMax; return { col: t < .5 ? mix("#3f7fc4", "#ffd166", t * 2) : mix("#ffd166", "#ff5a3c", (t - .5) * 2), h: c ? 1.2 + t * 24 : .4, tag: c ? A.short(c) : "" }; }
    return { col: DIM, h: z.h };
  }

  /* ---------- the map ---------- */
  var map = new maplibregl.Map({
    container: "map", attributionControl: false, maxPitch: 75, minZoom: 11, maxZoom: 22.4, fadeDuration: 200,
    center: HOME, zoom: 18.4, pitch: 58, bearing: UP - 22,
    style: { version: 8,
      sources: {
        sat: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 18 },
        road: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 18 },
        place: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 18 }
      },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": "#05090a" } },
        { id: "sat", type: "raster", source: "sat", paint: { "raster-brightness-max": .5, "raster-saturation": -.66, "raster-contrast": .16 } },
        { id: "road", type: "raster", source: "road", minzoom: 12.5, maxzoom: 18.2, paint: { "raster-opacity": .7 } },
        { id: "place", type: "raster", source: "place", maxzoom: 17, paint: { "raster-opacity": .9 } }
      ] }
  });
  A.map = map;
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.dragRotate.enable(); map.touchZoomRotate.enableRotation();

  function zoneData() {
    var m = A.calc(); costNow = A.zoneCost(m); costMax = 1; Object.keys(costNow).forEach(function (k) { costMax = Math.max(costMax, costNow[k]); });
    var f = [];
    P.zones.forEach(function (z) {
      var L = look(z);
      z.parts.forEach(function (p) { f.push(feat({ type: "Polygon", coordinates: poly(p) }, { id: z.id, col: L.col, h: layer === "cost" ? L.h : (p.h || z.h), sel: z.id === sel ? 1 : 0 })); });
      if (z.pad) f.push(feat({ type: "Polygon", coordinates: rect(z.pad) }, { id: z.id, col: L.col, h: .25, sel: z.id === sel ? 1 : 0 }));
    });
    return fc(f);
  }
  /* the equipment model: every solid takes its system's colour for the layer in view, shaded by its tone */
  var NEUT = { n: "#a9b5bf", k: "#232b31", s: "#d3d6da", c: "#7f888f", w: "#58c6e6" };
  function tint(col, tone) {
    if (typeof tone === "string") return col === DIM ? mix(DIM, NEUT[tone], .22) : NEUT[tone];
    return tone > 0 ? mix(col, "#ffffff", tone) : tone < 0 ? mix(col, "#05090a", -tone) : col;
  }
  function modelData() {
    var L = {}; P.zones.forEach(function (z) { var col = look(z).col; L[z.id] = col === DIM ? DIM : mix(col, "#c3ccd4", layer === "systems" ? .42 : .2); });
    return fc((A.kit || []).map(function (k) {
      return feat({ type: "Polygon", coordinates: k.g.c ? circ(k.g.c, k.g.r, k.g.r < 12 ? 12 : 20) : rect(k.g) }, { id: k.z, col: tint(L[k.z], k.c), b: k.b, t: k.t });
    }));
  }
  function limitData() { return fc(P.limits.map(function (l) { return feat({ type: "Polygon", coordinates: rect(l.box) }, { id: l.id, flag: l.flag ? 1 : 0, sel: l.id === selLimit ? 1 : 0 }); })); }
  function routeData() {
    var f = []; P.routes.forEach(function (r) { if (routeOff[r.id]) return; r.lines.forEach(function (l) { f.push(feat({ type: "LineString", coordinates: l.map(function (p) { return ll(p[0], p[1]); }) }, { id: r.id, col: r.color })); }); });
    return fc(f);
  }

  var pins = {}, flags = [], tags = [];
  function mark(el, at, anchor) { return new maplibregl.Marker({ element: el, anchor: anchor || "center" }).setLngLat(at).addTo(map); }
  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; }

  map.on("load", function () {
    var u = G.units, all = [u.d[0], u.d[1], u.d[2] + u.c[2], u.d[3]], t = 9;
    map.addSource("dwg", { type: "image", url: "img/layout-dark.jpg", coordinates: [ll(0, 0), ll(G.w, 0), ll(G.w, G.h), ll(0, G.h)] });
    map.addLayer({ id: "dwg", type: "raster", source: "dwg", paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 16.3, 0, 17.3, .97], "raster-fade-duration": 0 } });

    map.addSource("n7", { type: "geojson", data: fc([feat({ type: "Polygon", coordinates: [P.n7] }, {})]) });
    map.addLayer({ id: "n7-x", type: "fill-extrusion", source: "n7", paint: { "fill-extrusion-color": "#6f8597", "fill-extrusion-height": 12, "fill-extrusion-opacity": .55 } });
    map.addLayer({ id: "n7-l", type: "line", source: "n7", paint: { "line-color": "#cfe4ff", "line-width": 1.4, "line-opacity": .8 } });

    map.addSource("limits", { type: "geojson", data: limitData() });
    map.addLayer({ id: "limits-f", type: "fill", source: "limits", layout: { visibility: "none" }, paint: { "fill-color": ["case", ["==", ["get", "flag"], 1], "#ff5a3c", "#9fb4c4"], "fill-opacity": ["case", ["==", ["get", "sel"], 1], .42, .2] } });
    map.addLayer({ id: "limits-l", type: "line", source: "limits", layout: { visibility: "none" }, paint: { "line-color": ["case", ["==", ["get", "flag"], 1], "#ff7a5c", "#c9d6df"], "line-width": 1.6, "line-dasharray": [3, 2] } });
    map.addSource("bound", { type: "geojson", data: fc([feat({ type: "LineString", coordinates: P.boundary.map(function (p) { return ll(p[0], p[1]); }) }, {})]) });
    map.addLayer({ id: "bound", type: "line", source: "bound", layout: { visibility: "none" }, paint: { "line-color": "#ff5a3c", "line-width": 2.2, "line-dasharray": [4, 2] } });

    map.addSource("units", { type: "geojson", data: fc([feat({ type: "Polygon", coordinates: rect(u.d) }, { id: "7D" }), feat({ type: "Polygon", coordinates: rect(u.c) }, { id: "7C" })]) });
    map.addLayer({ id: "units-g", type: "line", source: "units", paint: { "line-color": "#9fd0ff", "line-width": 9, "line-blur": 9, "line-opacity": .45 } });
    map.addLayer({ id: "units-l", type: "line", source: "units", paint: { "line-color": "#e8f3ff", "line-width": 1.5, "line-opacity": .9 } });

    map.addSource("zones", { type: "geojson", data: zoneData() });
    map.addLayer({ id: "zones-f", type: "fill", source: "zones", paint: { "fill-color": ["get", "col"], "fill-opacity": .3 } });
    map.addLayer({ id: "zones-l", type: "line", source: "zones", paint: { "line-color": ["get", "col"], "line-width": 1.6 } });
    map.addLayer({ id: "zones-s", type: "line", source: "zones", filter: ["==", ["get", "sel"], 1], paint: { "line-color": "#ffffff", "line-width": 3 } });

    map.addSource("routes", { type: "geojson", data: routeData() });
    map.addLayer({ id: "routes-g", type: "line", source: "routes", layout: { visibility: "none", "line-join": "round", "line-cap": "round" }, paint: { "line-color": ["get", "col"], "line-width": 9, "line-blur": 8, "line-opacity": .5 } });
    map.addLayer({ id: "routes-l", type: "line", source: "routes", layout: { visibility: "none", "line-join": "round" }, paint: { "line-color": ["get", "col"], "line-width": 2.6, "line-dasharray": [0, 4, 3] } });

    map.addLayer({ id: "zones-x", type: "fill-extrusion", source: "zones", paint: { "fill-extrusion-color": ["get", "col"], "fill-extrusion-height": ["get", "h"], "fill-extrusion-base": 0, "fill-extrusion-vertical-gradient": true, "fill-extrusion-opacity": .84 } });
    map.addSource("model", { type: "geojson", data: modelData() });
    map.addLayer({ id: "model", type: "fill-extrusion", source: "model", paint: { "fill-extrusion-color": ["get", "col"], "fill-extrusion-height": ["get", "t"], "fill-extrusion-base": ["get", "b"], "fill-extrusion-vertical-gradient": true, "fill-extrusion-opacity": .97 } });
    map.addSource("walls", { type: "geojson", data: fc([feat({ type: "Polygon", coordinates: [rect(all)[0], rect([all[0] + t, all[1] + t, all[2] - 2 * t, all[3] - 2 * t])[0].slice().reverse()] }, {}), feat({ type: "Polygon", coordinates: rect([u.c[0] - 3, u.c[1], 6, u.c[3]]) }, {})]) });
    map.addLayer({ id: "walls", type: "fill-extrusion", source: "walls", paint: { "fill-extrusion-color": "#cfe4ff", "fill-extrusion-height": G.height, "fill-extrusion-opacity": .1 } });

    /* numbered pins on every system */
    P.zones.forEach(function (z) {
      var b = el("button", "pin", "<b>" + z.n + "</b><span></span>"); b.type = "button"; b.setAttribute("aria-label", z.name);
      b.addEventListener("click", function (e) { e.stopPropagation(); select(z.id); });
      pins[z.id] = { el: b, m: mark(b, ll.apply(null, mid(z.parts[0]))) };
    });
    /* name plates */
    tags.push(mark(el("div", "plate", "7D"), ll(576, 60))); tags.push(mark(el("div", "plate", "7C"), ll(1118, 60)));
    var n7 = P.places[1]; tags.push(mark(el("div", "place-tag", "<b>" + esc(n7.name) + "</b><span>" + esc(n7.note) + "</span>"), [n7.lng, n7.lat], "bottom"));
    P.places.slice(2).forEach(function (p) { var e = el("div", "place-tag far", "<b>" + esc(p.name) + "</b><span>" + esc(p.note) + "</span>"); mark(e, [p.lng, p.lat], "bottom"); });
    var home = el("button", "place-tag home", "<b>7C &amp; 7D</b><span>The project</span>"); home.type = "button"; home.onclick = function () { go("site"); }; mark(home, HOME, "bottom");
    /* warning flags on the limits */
    P.limits.forEach(function (l) { if (!l.flag) return; var b = el("button", "flag", "!"); b.type = "button"; b.setAttribute("aria-label", l.name); b.onclick = function (e) { e.stopPropagation(); pickLimit(l.id); }; flags.push(mark(b, ll(l.box[0] + l.box[2] / 2, l.box[1] + l.box[3] / 2))); });

    ["zones-x", "model", "zones-f"].forEach(function (id) {
      map.on("click", id, function (e) { if (e.features[0] && !e.originalEvent._hit) { e.originalEvent._hit = 1; select(e.features[0].properties.id); } });
      map.on("mouseenter", id, function () { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", id, function () { map.getCanvas().style.cursor = ""; });
    });
    map.on("click", "limits-f", function (e) { if (!e.originalEvent._hit && e.features[0]) { e.originalEvent._hit = 1; pickLimit(e.features[0].properties.id); } });
    map.on("click", function (e) { if (!e.originalEvent._hit && (sel || selLimit)) { sel = null; selLimit = null; paint(); card(); } });
    map.on("zoom", zoomClass); zoomClass();
    ["mousedown", "touchstart", "wheel"].forEach(function (ev) { map.getCanvas().addEventListener(ev, function () { setSpin(false); }, { passive: true }); });
    ready = true; paint(); go(view, true); drift(); dash();
  });

  function zoomClass() { var z = map.getZoom(), c = $("#m-command").classList; c.toggle("z-far", z < 16.2); c.toggle("z-mid", z >= 16.2 && z < 18); c.toggle("z-near", z >= 18); c.toggle("z-in", z >= 19.4); }
  function drift() { if (spin && !RM && !document.hidden && A.mods.command.on && !map.isMoving()) map.setBearing(map.getBearing() + (view === "walk" ? .045 : .02)); requestAnimationFrame(drift); }
  function setSpin(on) { spin = on; var b = $("#spin"); b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "Turning" : "Turn"; }
  $("#spin").onclick = function () { setSpin(!spin); };
  function setBare(on) { bare = on; var b = $("#marks"); b.setAttribute("aria-pressed", on ? "false" : "true"); b.textContent = on ? "Drawing only" : "Systems on"; if (ready) vis(); }
  $("#marks").onclick = function () { if (!bare && (sel || selLimit)) { sel = null; selLimit = null; card(); paint(); } setBare(!bare); };
  var DASH = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0], [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]], di = 0, dt = 0;
  function dash(t) { if (ready && layer === "routes" && !RM && t - dt > 70) { dt = t; di = (di + 1) % DASH.length; map.setPaintProperty("routes-l", "line-dasharray", DASH[di]); } requestAnimationFrame(dash); }

  /* ---------- views ---------- */
  function pad() { return phone() ? { top: document.body.classList.contains("explore") ? 150 : 430, bottom: sel || selLimit ? 380 : 90, left: 0, right: 0 } : { left: document.body.classList.contains("explore") ? 360 : 460, right: sel || selLimit ? 380 : 0, top: 96, bottom: 60 }; }
  var VIEWS = {
    sky: function () { return { center: [103.8640, 1.4098], zoom: phone() ? 13.4 : 14.3, pitch: 48, bearing: -18 }; },
    estate: function () { return { center: [103.8611, 1.4044], zoom: phone() ? 16.3 : 17.1, pitch: 52, bearing: UP - 14 }; },
    site: function () { return { center: HOME, zoom: phone() ? 17.7 : 19, pitch: 58, bearing: UP - 22 }; },
    plan: function () { return { center: ll(862, 770), zoom: phone() ? 17.9 : 19.65, pitch: 0, bearing: UP }; },
    walk: function () { return { center: ll(800, 800), zoom: phone() ? 19.2 : 20.5, pitch: 62, bearing: UP + 24 }; }
  };
  function go(v, instant) {
    view = v; flat = v === "plan";
    document.body.classList.toggle("explore", v === "plan" || v === "walk" || !!sel);
    $$("#views button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); });
    setSpin(v !== "plan" && !sel);
    $("#marks").hidden = v === "walk"; if (v === "walk" && bare) setBare(false);
    var o = VIEWS[v](); o.padding = pad(); o.duration = instant || RM ? 0 : 2400; o.essential = true;
    if (ready) { vis(); map.flyTo(o); }
  }
  $("#views").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go(b.dataset.v); });
  $("#go-walk").onclick = function () { go("walk"); };
  $("#back").onclick = function () { sel = null; selLimit = null; card(); go("site"); paint(); };

  /* ---------- painting ---------- */
  function vis() {
    var show = function (id, on) { if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); };
    var lines = layer === "routes" || layer === "limits";
    var up = !bare && !flat && !lines;
    show("zones-x", up && layer === "cost"); show("model", up && layer !== "cost"); show("walls", !flat);
    show("zones-f", !bare); show("zones-l", !bare); show("zones-s", !bare);
    $("#m-command").classList.toggle("bare", bare);
    show("routes-g", layer === "routes"); show("routes-l", layer === "routes");
    show("limits-f", layer === "limits"); show("limits-l", layer === "limits"); show("bound", layer === "limits");
    map.setPaintProperty("zones-f", "fill-opacity", lines ? .22 : flat ? .34 : .18);
    $("#m-command").classList.toggle("l-limits", layer === "limits");
  }
  function paint() {
    if (!ready) { brief(); head(); return; }
    map.getSource("zones").setData(zoneData());
    map.getSource("model").setData(modelData());
    map.getSource("limits").setData(limitData());
    map.getSource("routes").setData(routeData());
    P.zones.forEach(function (z) {
      var L = look(z), p = pins[z.id].el;
      p.style.setProperty("--c", L.col); p.classList.toggle("dim", L.col === DIM); p.classList.toggle("on", z.id === sel);
      p.querySelector("span").textContent = z.id === sel ? z.name : (L.tag || "");
      p.classList.toggle("pulse", layer === "questions" && openOf(z).length > 1);
    });
    vis(); brief(); head();
  }
  function head() {
    var m = A.calc();
    $("#h-total").textContent = A.short(m.work.total);
    var mv = A.moved();
    $("#h-note").innerHTML = (A.S.gst ? "Including" : "Excluding") + " GST. Estimate range at feasibility stage " + A.short(m.low.total) + " to " + A.short(m.high.total) + ", narrowing as authority requirements are cleared and quantities are measured for tender." +
      (mv.length ? " <b>Your settings applied. Starting figure " + A.short(A.base0().work.total) + ".</b> <button type='button' class='linkbtn inl' data-reset>Reset</button>" : "");
    $("#h-sys").textContent = P.zones.length; $("#h-lines").textContent = m.nLines;
    $("#h-auth").textContent = Object.keys(P.authorities).length; $("#h-open").textContent = A.openAsks();
  }

  /* ---------- the brief: what this layer is telling you ---------- */
  function chips(list, off, attr) { return "<div class='chips'>" + list.map(function (c) { return "<button type='button' data-" + attr + "='" + c.id + "' aria-pressed='" + (off(c.id) ? "false" : "true") + "'><i style='background:" + c.color + "'></i>" + esc(c.name) + (c.n != null ? " <em>" + c.n + "</em>" : "") + "</button>"; }).join("") + "</div>"; }
  function key(a) { return "<p class='key'>" + a.map(function (k) { return "<span><i style='background:" + k[0] + "'></i>" + k[1] + "</span>"; }).join("") + "</p>"; }
  function brief() {
    var h = "", m = A.calc();
    if (layer === "systems") {
      h = "<b>" + P.zones.length + " systems, modelled where your drawing shows them.</b> Select one to see what it needs from the building, who has to agree and what it costs." +
        chips(Object.keys(P.cats).map(function (k) { return { id: k, name: P.cats[k].name, color: P.cats[k].color, n: P.zones.filter(function (z) { return z.cat === k; }).length }; }), function (id) { return catOff[id]; }, "cat");
    } else if (layer === "questions") {
      var waiting = P.zones.filter(function (z) { return openOf(z).length; }).length, done = P.asks.length - A.openAsks();
      h = "<b>" + waiting + " of " + P.zones.length + " systems are waiting on an answer from you.</b> Each answer removes a guess from the budget. Select a system to see what it waits on." +
        "<button type='button' class='linkbtn' data-go='answers'>Answer the questions \u203a</button>" +
        "<div class='meter'><i style='width:" + (done / P.asks.length * 100) + "%'></i></div><small>" + done + " of " + P.asks.length + " answered</small>" +
        key([["#ff5a3c", "Two or more open"], ["#ffd166", "One open"], ["#34d058", "Clear"]]);
    } else if (layer === "approvals") {
      h = "<b>" + Object.keys(P.authorities).length + " authorities, placed on the floor they govern.</b> Select one to light up what it has to clear." +
        chips(Object.keys(P.authorities).map(function (k) { return { id: k, name: k + " · " + P.authorities[k], color: authSel === k ? "#ffd166" : "#cfe4ff", n: P.zones.filter(function (z) { return z.auth.indexOf(k) >= 0; }).length }; }), function (id) { return authSel && authSel !== id; }, "auth") +
        (authSel ? "" : key([["#6cc5ff", "One authority"], ["#ffd166", "Two"], ["#ff9f43", "Three"], ["#ff5a3c", "Four"]]));
    } else if (layer === "cost") {
      h = "<b>Where " + A.short(m.work.con) + " of construction lands on the floor.</b> Taller and redder means more money. Each package is shared equally across the systems it serves, so the split is indicative. Site set-up (" + A.short(m.secs[6].work) + ") belongs to no single system." +
        "<button type='button' class='linkbtn' data-go='cost'>Open the cost estimate ›</button>";
    } else if (layer === "routes") {
      h = "<b>What has to connect, and how far it has to run.</b> Routes are drawn by us to show the links between the yards and the machines. They are not yet a design." +
        chips(P.routes.map(function (r) { return { id: r.id, name: r.name, color: r.color }; }), function (id) { return routeOff[id]; }, "route");
    } else {
      var fl = P.limits.filter(function (l) { return l.flag; });
      h = "<b>" + fl.length + " places where your layout meets a limit already on the plan.</b> These are settled with the landlord first, because they can move equipment." +
        "<ul class='flags'>" + fl.map(function (l) { return "<li><button type='button' data-limit='" + l.id + "'><i>!</i><span><b>" + esc(l.name) + "</b>" + esc(l.flag) + "</span></button></li>"; }).join("") + "</ul>";
    }
    $("#brief").innerHTML = h;
  }
  $("#brief").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) { catOff[b.dataset.cat] = !catOff[b.dataset.cat]; paint(); }
    else if (b.dataset.auth) { authSel = authSel === b.dataset.auth ? null : b.dataset.auth; paint(); }
    else if (b.dataset.route) { routeOff[b.dataset.route] = !routeOff[b.dataset.route]; paint(); }
    else if (b.dataset.limit) pickLimit(b.dataset.limit);
  });
  function setLayer(l) {
    layer = l; selLimit = null;
    $$("#layers button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.l === l ? "true" : "false"); });
    paint(); card();
  }
  $("#layers").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setLayer(b.dataset.l); });
  $("#st-open-btn").onclick = function () { A.go("answers"); };

  /* ---------- the card ---------- */
  function select(id) {
    sel = sel === id ? null : id; selLimit = null; setSpin(false); if (bare) setBare(false);
    document.body.classList.toggle("explore", !!sel || view === "plan" || view === "walk");
    paint(); card();
    if (sel) { var z = ZBY[sel]; map.flyTo({ center: ll.apply(null, mid(z.parts[0])), zoom: Math.max(map.getZoom(), phone() ? 18.6 : 19.5), padding: pad(), duration: RM ? 0 : 1400, essential: true }); }
  }
  function pickLimit(id) {
    if (layer !== "limits") setLayer("limits");
    selLimit = id; sel = null; setSpin(false); paint(); card();
    var l = P.limits.filter(function (x) { return x.id === id; })[0];
    map.flyTo({ center: ll(l.box[0] + l.box[2] / 2, l.box[1] + l.box[3] / 2), zoom: Math.max(map.getZoom(), 19), padding: pad(), duration: RM ? 0 : 1400 });
  }
  function card() {
    var c = $("#card"), h = "";
    if (selLimit) {
      var l = P.limits.filter(function (x) { return x.id === selLimit; })[0];
      h = "<button type='button' class='x' data-x>Close</button><p class='ck'><i style='background:" + (l.flag ? "#ff5a3c" : "#9fb4c4") + "'></i>Limit on the plan</p><h3>" + esc(l.name) + "</h3><p>" + esc(l.flag || l.note || "Drawn on the plan. Your layout does not touch it.") + "</p>";
    } else if (sel) {
      var z = ZBY[sel], m = A.calc(), secs = m.secs.filter(function (s) { return s.s.zones.indexOf(z.id) >= 0; });
      h = "<button type='button' class='x' data-x>Close</button>" +
        "<p class='ck'><i style='background:" + P.cats[z.cat].color + "'></i>" + esc(P.cats[z.cat].name) + " · " + esc(z.unit) + "</p>" +
        "<h3><em>" + z.n + "</em>" + esc(z.name) + "</h3><p>" + esc(z.what) + "</p>" +
        "<h4>What it needs from the building</h4><ul class='needs'>" + z.needs.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
        "<h4>Who has to agree</h4><p class='auths'>" + z.auth.map(function (a) { return "<span><b>" + a + "</b>" + esc(P.authorities[a]) + "</span>"; }).join("") + "</p>" +
        (z.asks.length ? "<h4>Open with you</h4><ul class='asks'>" + z.asks.map(function (n) { return "<li><label><input type='checkbox' data-ask='" + n + "'" + (S.asks[n] ? " checked" : "") + "><span>" + esc(P.asks[n - 1]) + "</span></label></li>"; }).join("") + "</ul><button type='button' class='linkbtn' data-ans='" + z.asks.filter(function (n) { return !S.asks[n]; }).concat(z.asks)[0] + "'>Answer here \u203a</button>" : "") +
        (secs.length ? "<h4>Where it sits in the cost estimate</h4><ul class='costs'>" + secs.map(function (s) { return "<li><button type='button' data-sec='" + s.s.ref + "'><b>" + s.s.ref + "</b><span>" + esc(s.s.name) + "</span><em>" + A.short(s.work) + "</em></button></li>"; }).join("") + "</ul>" : "") +
        "<p class='led'>Led by: " + esc(z.lead) + "</p>";
    }
    c.innerHTML = h; c.hidden = !h; if (h) c.scrollTop = 0;
    document.body.classList.toggle("carded", !!h);
  }
  $("#card").addEventListener("click", function (e) {
    if (e.target.closest("[data-x]")) { sel = null; selLimit = null; document.body.classList.toggle("explore", view === "plan" || view === "walk"); paint(); card(); return; }
    var s = e.target.closest("[data-sec]"); if (s) { A.go("cost", { open: s.dataset.sec }); return; }
    var q = e.target.closest("[data-ans]"); if (q) A.go("answers", { q: q.dataset.ans });
  });
  $("#card").addEventListener("change", function (e) { var n = e.target.dataset.ask; if (n) A.tick(+n, e.target.checked); });

  A.on(function () { paint(); });
  A.mods.command = {
    on: true,
    show: function (arg) {
      this.on = true; setTimeout(function () { map.resize(); }, 0);
      if (arg && arg.home) { sel = null; selLimit = null; setLayer("systems"); card(); go("site"); paint(); }
      if (arg && arg.zone && ZBY[arg.zone] && ready && sel !== arg.zone) select(arg.zone);
      if (arg && arg.layer) { setLayer(arg.layer); if (arg.zones) { /* light up a package's systems */ } }
    }
  };
  window.addEventListener("resize", function () { if (ready) map.resize(); });
  head(); brief();
})();
