/* Live room: everyone on the project posts here. A flag changes every screen until it is acknowledged and closed.
   Posts are kept in this browser and shared between its windows. The shared room for all parties replaces `store`. */
(function () {
  "use strict";
  var A = window.App, P = A.P, R = P.room, $ = A.$, $$ = A.$$, esc = A.esc;
  var KEY = "seletar7cd.room.v1", MEKEY = "seletar7cd.me";
  var ZBY = {}; P.zones.forEach(function (z) { ZBY[z.id] = z; });
  var ROLE = {}; R.roles.forEach(function (r) { ROLE[r.id] = r.n; });
  var KIND = {
    update: { n: "Update", post: "Post update", say: "For the record. Nothing changes on screen." },
    question: { n: "Question", post: "Ask the room", say: "Stays open on the board until someone answers it." },
    attention: { n: "Attention", post: "Raise attention", say: "Turns every screen amber for everyone, until it is acknowledged and closed." },
    stop: { n: "Stop", post: "Raise stop", say: "Turns every screen red for everyone, until it is acknowledged and closed." }
  };

  /* ---------- where posts are kept ---------- */
  /* The shared room: one Firebase Realtime Database path, read as a live stream and written over its REST interface.
     It is used only when the database address is set in data/project.js and this browser has been given the room key
     (a link ending in #room=KEY, which is then taken out of the address bar). Times are stamped by the server. */
  var RKEY = "seletar7cd.roomkey", roomKey = "";
  (function () {
    var m = /^#room[=\/]([A-Za-z0-9_-]{16,64})$/.exec(location.hash || "");
    try {
      if (m) { localStorage.setItem(RKEY, m[1]); history.replaceState(null, "", location.pathname + location.search + "#room"); }
      roomKey = localStorage.getItem(RKEY) || "";
    } catch (e) { roomKey = m ? m[1] : ""; }
  })();
  function sharedStore(base, key) {
    var url = base.replace(/\/+$/, "") + "/rooms/" + encodeURIComponent(key) + "/posts", cache = {}, subs = [], st = "connecting", es = null, SV = { ".sv": "timestamp" }, off = 0;
    function ping() { subs.forEach(function (f) { f(); }); }
    /* a device clock can be minutes out. Every write carries a fresh server time, so the newest one seen in a live event tells this device how far out it is. */
    function newest(x) { var m = 0; if (x && typeof x === "object") Object.keys(x).forEach(function (k) { var v = x[k]; m = Math.max(m, k === "t" && typeof v === "number" ? v : newest(v)); }); return m; }
    function sync(x) { var t = newest(x); if (t) off = t - Date.now(); }
    function setPath(parts, v) {
      var o = cache, i;
      for (i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null || typeof o[parts[i]] !== "object") o[parts[i]] = {}; o = o[parts[i]]; }
      if (v === null) delete o[parts[i]]; else o[parts[i]] = v;
    }
    function apply(d, merge) {
      var parts = String(d.path || "/").split("/").filter(Boolean);
      if (merge) Object.keys(d.data || {}).forEach(function (k) { setPath(parts.concat(k.split("/").filter(Boolean)), d.data[k]); });
      else if (!parts.length) cache = d.data && typeof d.data === "object" ? d.data : {};
      else setPath(parts, d.data);
    }
    function listen() {
      try { es = new EventSource(url + ".json"); } catch (e) { st = "refused"; ping(); return; }
      es.addEventListener("put", function (e) { try { var d = JSON.parse(e.data); apply(d, false); if (d.path && d.path !== "/") sync(d.data); } catch (x) {} st = "live"; ping(); });
      es.addEventListener("patch", function (e) { try { var d = JSON.parse(e.data); apply(d, true); sync(d.data); } catch (x) {} st = "live"; ping(); });
      es.addEventListener("cancel", function () { st = "refused"; es.close(); ping(); });
      es.addEventListener("auth_revoked", function () { st = "refused"; es.close(); ping(); });
      es.onerror = function () { st = es.readyState === 2 ? "refused" : "offline"; ping(); };   /* the browser reconnects by itself unless the address was refused */
    }
    function send(method, id, body) {
      return fetch(url + "/" + encodeURIComponent(id) + ".json", { method: method, body: JSON.stringify(body) })   /* no content-type header, so the browser sends it without a pre-check */
        .then(function (r) {
          if (r.ok) return r.json().then(sync, function () {});
          if (method === "PATCH" && (r.status === 401 || r.status === 403)) return;   /* someone else acknowledged or closed it first: theirs stands, and the stream brings it */
          throw new Error(r.status);
        })
        .catch(function () { st = "unsent"; ping(); });
    }
    function clean(x, note) {
      if (!x || typeof x !== "object" || !ROLE[x.role]) return null;
      var o = { t: typeof x.t === "number" ? x.t : Date.now(), role: x.role, name: typeof x.name === "string" ? x.name.slice(0, 40) : "" };
      if (note) o.note = typeof x.note === "string" ? x.note.slice(0, 200) : "";
      return o;
    }
    listen();
    return {
      shared: true,
      status: function () { return st; },
      now: function () { return Date.now() + off; },
      all: function () {
        var a = [];
        Object.keys(cache).forEach(function (id) {
          var p = cache[id]; if (!p || typeof p !== "object" || !KIND[p.kind] || !ROLE[p.role] || typeof p.text !== "string") return;
          a.push({ id: id, t: typeof p.t === "number" ? p.t : Date.now(), role: p.role, name: typeof p.name === "string" ? p.name.slice(0, 40) : "", kind: p.kind,
            zone: typeof p.zone === "string" && ZBY[p.zone] ? p.zone : null, text: p.text.slice(0, 400), ack: clean(p.ack), closed: clean(p.closed, true) });
        });
        return a;
      },
      add: function (p) {
        var body = { t: SV, role: p.role, kind: p.kind, text: p.text }; if (p.name) body.name = p.name; if (p.zone) body.zone = p.zone;
        var mine = { t: Date.now(), role: p.role, kind: p.kind, text: p.text, name: p.name, zone: p.zone }; cache[p.id] = mine;
        send("PUT", p.id, body);
      },
      patch: function (id, f) {
        var body = {}; if (!cache[id]) return;
        Object.keys(f).forEach(function (k) {
          var v = f[k], b = { t: SV, role: v.role }; if (v.name) b.name = v.name; if (v.note) b.note = v.note;
          body[k] = b; cache[id][k] = v;
        });
        send("PATCH", id, body);
      },
      clear: function () {},
      onRemote: function (f) { subs.push(f); }
    };
  }
  var store = R.db && roomKey && window.EventSource && window.fetch ? sharedStore(R.db, roomKey) : (function () {
    var bc = null, subs = [];
    try { bc = new BroadcastChannel("seletar7cd.room"); } catch (e) {}
    function read() { try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} if (bc) bc.postMessage(1); }
    function ping() { subs.forEach(function (f) { f(); }); }
    if (bc) bc.onmessage = ping;
    window.addEventListener("storage", function (e) { if (e.key === KEY) ping(); });
    return {
      all: read,
      add: function (p) { var a = read(); a.push(p); write(a); },
      patch: function (id, f) { var a = read(); a.forEach(function (p) { if (p.id === id) Object.keys(f).forEach(function (k) { p[k] = f[k]; }); }); write(a); },
      clear: function () { write([]); },
      onRemote: function (f) { subs.push(f); }
    };
  })();

  var me = { role: "client", name: "", sound: false, ex: true };
  try { var m0 = JSON.parse(localStorage.getItem(MEKEY) || "null"); if (m0) Object.keys(me).forEach(function (k) { if (m0[k] != null) me[k] = m0[k]; }); } catch (e) {}
  if (!ROLE[me.role]) me.role = "client";
  function saveMe() { try { localStorage.setItem(MEKEY, JSON.stringify(me)); } catch (e) {} }

  /* worked examples, so the room is not empty before the project starts. They never raise the alarm. */
  var T0 = Date.now(), MIN = 60000;
  var EX = R.examples.map(function (e, i) {
    var t = T0 - e.ago * MIN;
    return { id: "ex" + i, ex: true, t: t, role: e.role, kind: e.kind, zone: e.zone, text: e.text,
      ack: e.ack ? { t: t + e.ack.after * MIN, role: e.ack.role } : null,
      closed: e.closed ? { t: t + e.closed.after * MIN, role: e.closed.role, note: e.closed.note } : null };
  });

  var kind = "update", zone = "", filt = "all", zf = null, closing = null, known = null, built = false, clearArm = false;

  /* ---------- helpers ---------- */
  function real() { return store.all(); }
  function exHide() { return !!store.shared && real().length > 0; }   /* once a shared room has a real post, the worked examples step aside */
  function posts() { return (me.ex && !exHide() ? EX : []).concat(real()).sort(function (a, b) { return b.t - a.t; }); }
  function isFlag(p) { return p.kind === "stop" || p.kind === "attention"; }
  function live() { return real().filter(function (p) { return isFlag(p) && !p.closed; }); }
  function state() {
    var l = live(), stop = l.filter(function (p) { return p.kind === "stop"; });
    var pool = stop.length ? stop : l, fresh = pool.filter(function (p) { return !p.ack; });
    var lead = (fresh.length ? fresh : pool).slice().sort(function (a, b) { return a.t - b.t; })[0] || null;
    return { level: stop.length ? "stop" : l.length ? "warn" : "clear", live: l, unack: l.filter(function (p) { return !p.ack; }), lead: lead };
  }
  function dur(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + " s";
    var m = Math.floor(s / 60); if (m < 60) return m + " min " + (s % 60) + " s";
    var h = Math.floor(m / 60); if (h < 48) return h + " h " + (m % 60) + " min";
    return Math.floor(h / 24) + " days";
  }
  function durShort(ms) { var s = Math.round(ms / 1000); return s < 3600 ? dur(ms) : s < 172800 ? Math.floor(s / 3600) + " h " + Math.floor(s % 3600 / 60) + " min" : Math.round(s / 86400) + " days"; }
  function clockAt(t) {
    var d = new Date(t), o = { timeZone: "Asia/Singapore" };
    var day = d.toLocaleDateString("en-GB", { timeZone: o.timeZone, day: "numeric", month: "short" }), today = new Date().toLocaleDateString("en-GB", { timeZone: o.timeZone, day: "numeric", month: "short" });
    return (day === today ? "" : day + ", ") + d.toLocaleTimeString("en-GB", { timeZone: o.timeZone, hour: "2-digit", minute: "2-digit" });
  }
  function who(x) { return esc(ROLE[x.role] || x.role) + (x.name ? " (" + esc(x.name) + ")" : ""); }
  function zname(id) { return id && ZBY[id] ? ZBY[id].name : "Whole project"; }
  function clock() { return store.now ? store.now() : Date.now(); }
  function since(t) { return "<span data-since='" + t + "'>" + dur(clock() - t) + "</span>"; }
  function median(a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; }

  /* ---------- the alarm: every screen, not just this one ---------- */
  var actx = null;
  function beep() {
    if (!me.sound || !actx) return;
    try {
      [0, .28, .56].forEach(function (at, i) {
        var o = actx.createOscillator(), g = actx.createGain(); o.type = "square"; o.frequency.value = i % 2 ? 660 : 880;
        g.gain.setValueAtTime(0.0001, actx.currentTime + at); g.gain.exponentialRampToValueAtTime(0.12, actx.currentTime + at + .02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + at + .24);
        o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + at); o.stop(actx.currentTime + at + .26);
      });
    } catch (e) {}
  }
  var title0 = document.title, theme = document.querySelector("meta[name=theme-color]"), flashT;
  function alarm() {
    var s = state(), b = document.body, bar = $("#alarm");
    b.classList.toggle("al-stop", s.level === "stop"); b.classList.toggle("al-warn", s.level === "warn"); b.classList.toggle("al-fresh", s.unack.length > 0);
    document.title = (s.level === "stop" ? "STOP · " : s.level === "warn" ? "ATTENTION · " : "") + title0;
    if (theme) theme.setAttribute("content", s.level === "stop" ? "#b3170f" : s.level === "warn" ? "#b87400" : "#05090a");
    var dot = $("#rail-dot"); dot.className = "rdot " + s.level + (s.unack.length ? " fresh" : ""); dot.textContent = s.live.length || "";
    $("#rail-room").title = s.level === "clear" ? "Live room: all clear" : "Live room: " + s.live.length + " open";
    if (s.lead) {
      var p = s.lead, more = s.live.length - 1;
      bar.innerHTML = "<b>" + (p.kind === "stop" ? "STOP" : "ATTENTION") + "</b><span class='al-t'>" + who(p) + " · " + esc(zname(p.zone)) + " · " + esc(p.text) + "</span>" +
        "<span class='al-m'>" + (p.ack ? "acknowledged by " + esc(ROLE[p.ack.role]) + ", in force " : "not acknowledged, ") + since(p.t) + (more > 0 ? " · +" + more + " more" : "") + "</span>" +
        (p.ack ? "" : "<button type='button' data-ack='" + p.id + "'>Acknowledge</button>") + "<button type='button' data-go='room'>Open live room</button>";
    } else bar.innerHTML = "";
    /* a flag that was not here a moment ago: flash once, and sound if switched on */
    var ids = {}; s.live.forEach(function (p) { ids[p.id] = 1; });
    if (known) {
      var fresh = s.live.filter(function (p) { return !known[p.id]; });
      if (fresh.length) { b.classList.remove("al-flash"); void b.offsetWidth; b.classList.add("al-flash"); clearTimeout(flashT); flashT = setTimeout(function () { b.classList.remove("al-flash"); }, 1300); beep(); }
    }
    known = ids;
    return s;
  }

  /* ---------- the screen ---------- */
  function top(s) {
    var acks = real().filter(function (p) { return isFlag(p) && p.ack; }).map(function (p) { return p.ack.t - p.t; }), med = median(acks);
    var openQ = real().filter(function (p) { return p.kind === "question" && !p.closed; }).length;
    var p = s.lead;
    $("#rm-top").innerHTML =
      "<li class='order rm-st " + s.level + "'><em>Room status</em><b>" + (s.level === "stop" ? "Stop in force" : s.level === "warn" ? "Attention raised" : "All clear") + "</b>" +
      (p ? who(p) + " · " + esc(zname(p.zone)) + " · raised " + since(p.t) + " ago." : "No open flag from any party. Every screen shows its normal colours.") + "</li>" +
      "<li class='order " + (s.unack.length ? "hot" : "plain") + "'><em>Awaiting acknowledgement</em><b>" + s.unack.length + (s.unack.length === 1 ? " flag" : " flags") + "</b>" +
      (s.live.length + openQ) + " open in all: " + s.live.length + (s.live.length === 1 ? " flag" : " flags") + " and " + openQ + (openQ === 1 ? " question" : " questions") + ". " +
      (med == null ? "No flag has been acknowledged yet, so there is no response time to report." : "Median time to acknowledge so far: <span class='w'>" + durShort(med) + "</span>, over " + acks.length + (acks.length === 1 ? " flag." : " flags.")) + "</li>" +
      (store.shared ? (function () {
        var c = store.status(), ok = c === "live";
        return "<li class='order " + (ok ? "fx" : "hot") + "'><em>Shared room</em><b>" + (ok ? "Connected. Everyone with the room link sees this." : c === "connecting" ? "Connecting to the shared room." : c === "unsent" ? "Your last post was not sent." : c === "refused" ? "This room link is not accepted." : "Connection lost. Trying again.") + "</b>" +
          (ok ? "A flag raised on any device reaches every open screen within a second or two. Times are stamped by the server, not by each device." : c === "refused" ? "Ask CVC Engineers for the current room link." : "Posts will appear here when the connection is back. Check your network.") + "</li>";
      })() :
      "<li class='order time'><em>Try it now</em><b>Open this page in a second window, then raise a Stop in one.</b>" +
      "The other window turns red within a second, on whichever screen it is showing. This is a preview: posts stay in this browser. The shared room opens with the room link from CVC Engineers.</li>");
    var fine = $("#rm-fine"); if (fine) fine.textContent = store.shared ? "Shared room. Posts are stored in a database run by CVC Engineers and are seen by everyone who holds the room link. Prepared by CVC Engineers Pte Ltd." : "Preview. Posts are kept in this browser and are not sent anywhere. Prepared by CVC Engineers Pte Ltd.";
  }

  function composeBuild() {
    $("#rm-compose").innerHTML = "<h3>Post to the room</h3>" +
      "<div class='rm-row'><label>You are</label><div class='glass seg rm-seg' id='rm-role' role='group' aria-label='You are'>" + R.roles.map(function (r) { return "<button type='button' data-role='" + r.id + "'>" + esc(r.n) + "</button>"; }).join("") + "</div></div>" +
      "<div class='rm-row'><label for='rm-name'>Name</label><input id='rm-name' type='text' maxlength='40' placeholder='Optional' autocomplete='off'></div>" +
      "<div class='rm-row'><label>Type</label><div class='glass seg rm-seg rm-kind' id='rm-kind' role='group' aria-label='Type of post'>" + Object.keys(KIND).map(function (k) { return "<button type='button' data-kind='" + k + "'>" + KIND[k].n + "</button>"; }).join("") + "</div></div>" +
      "<p class='rm-say' id='rm-say'></p>" +
      "<div class='rm-row'><label for='rm-zone'>About</label><select id='rm-zone'><option value=''>Whole project</option>" + P.zones.map(function (z) { return "<option value='" + z.id + "'>" + z.n + ". " + esc(z.name) + " (" + esc(z.unit) + ")</option>"; }).join("") + "</select></div>" +
      "<textarea id='rm-text' rows='3' maxlength='400' placeholder='What has happened, or what do you need?' aria-label='Your message'></textarea>" +
      "<div class='rm-send'><button type='button' class='btn' id='rm-post'></button><label class='rm-snd'><input type='checkbox' id='rm-sound'> Sound on a new flag</label></div>";
    $("#rm-name").value = me.name; $("#rm-sound").checked = !!me.sound;
    $("#rm-name").addEventListener("input", function () { me.name = this.value.trim().slice(0, 40); saveMe(); });
    $("#rm-zone").addEventListener("change", function () { zone = this.value; });
    $("#rm-sound").addEventListener("change", function () {
      me.sound = this.checked; saveMe();
      if (me.sound && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
      if (me.sound && actx && actx.state === "suspended") actx.resume();
    });
    $("#rm-text").addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(); });
    $("#rm-post").onclick = send;
    built = true;
  }
  function composePaint() {
    $$("#rm-role button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.role === me.role ? "true" : "false"); });
    $$("#rm-kind button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.kind === kind ? "true" : "false"); });
    $("#rm-say").textContent = KIND[kind].say; $("#rm-post").textContent = KIND[kind].post; $("#rm-post").className = "btn k-" + kind;
    if ($("#rm-zone").value !== zone) $("#rm-zone").value = zone;
  }
  function send() {
    var el = $("#rm-text"), text = el.value.trim().replace(/\s+/g, " ").slice(0, 400);
    if (text.length < 3) { el.focus(); el.classList.add("need"); setTimeout(function () { el.classList.remove("need"); }, 900); return; }
    store.add({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t: Date.now(), role: me.role, name: me.name, kind: kind, zone: zone || null, text: text, ack: null, closed: null });
    el.value = ""; kind = "update"; paint();
  }

  function postHtml(p) {
    var flag = isFlag(p), st = p.closed ? "closed" : p.ack ? "acked" : "open", h = "";
    if (flag) {
      if (p.closed) h = (p.ack ? "Acknowledged by " + esc(ROLE[p.ack.role]) + " after " + durShort(p.ack.t - p.t) + ". " : "") + "Closed by " + who(p.closed) + " after " + durShort(p.closed.t - p.t) + (p.closed.note ? ": " + esc(p.closed.note) : ".");
      else if (p.ack) h = "Acknowledged by " + who(p.ack) + " after " + durShort(p.ack.t - p.t) + ". In force for " + since(p.t) + ".";
      else h = "Raised " + since(p.t) + " ago. <b>Not yet acknowledged.</b>";
    } else if (p.kind === "question") {
      h = p.closed ? "Answered by " + who(p.closed) + " after " + durShort(p.closed.t - p.t) + (p.closed.note ? ": " + esc(p.closed.note) : ".") : "Open for " + since(p.t) + ".";
    }
    var act = "";
    if (!p.ex && !p.closed && p.kind !== "update") {
      if (closing === p.id) act = "<form class='po-close' data-close='" + p.id + "'><input type='text' maxlength='200' placeholder='" + (flag ? "What was done to close it" : "Your answer") + "' aria-label='Closing note'><button type='submit' class='btn'>" + (flag ? "Close flag" : "Send answer") + "</button><button type='button' class='linkbtn' data-cancel>Cancel</button></form>";
      else act = "<div class='po-act'>" + (flag && !p.ack ? "<button type='button' class='btn ghost' data-ack='" + p.id + "'>Acknowledge as " + esc(ROLE[me.role]) + "</button>" : "") +
        "<button type='button' class='btn ghost' data-closing='" + p.id + "'>" + (flag ? "Close with a note" : "Answer") + "</button></div>";
    }
    return "<li class='po k-" + p.kind + " s-" + st + (p.ex ? " ex" : "") + "'><div class='po-h'><em>" + KIND[p.kind].n + "</em><b>" + who(p) + "</b>" +
      "<button type='button' class='zc' data-zf='" + (p.zone || "") + "'>" + esc(zname(p.zone)) + "</button>" +
      (p.ex ? "<i>Example</i>" : "<time>" + clockAt(p.t) + "</time>") + "</div><p>" + esc(p.text) + "</p>" +
      (h ? "<div class='po-s'>" + h + "</div>" : "") + act +
      (p.zone && !p.ex ? "<button type='button' class='linkbtn po-map' data-map='" + p.zone + "'>Show on the map ›</button>" : "") + "</li>";
  }
  function feed() {
    var all = posts(), n = { all: all.length, flags: 0, questions: 0, updates: 0 };
    all.forEach(function (p) { if (isFlag(p)) n.flags++; else if (p.kind === "question") n.questions++; else n.updates++; });
    var list = all.filter(function (p) { return (filt === "all" || (filt === "flags" ? isFlag(p) : filt === "questions" ? p.kind === "question" : p.kind === "update")) && (zf == null || (p.zone || "") === zf); });
    var hasReal = !store.shared && real().length > 0;
    $("#rm-feed").innerHTML = "<div class='rm-fh'><h3>The room</h3><div class='glass seg rm-seg' role='group' aria-label='Show'>" +
      [["all", "All"], ["flags", "Flags"], ["questions", "Questions"], ["updates", "Updates"]].map(function (f) { return "<button type='button' data-filt='" + f[0] + "' aria-pressed='" + (filt === f[0]) + "'>" + f[1] + " " + n[f[0]] + "</button>"; }).join("") + "</div></div>" +
      (zf != null ? "<p class='rm-zf'>Showing only: <b>" + esc(zname(zf)) + "</b> <button type='button' class='linkbtn inl' data-zf-clear>Show everything</button></p>" : "") +
      (list.length ? "<ul class='rm-list'>" + list.map(postHtml).join("") + "</ul>" : "<p class='rm-empty'>Nothing here yet. Post the first one above.</p>") +
      (exHide() ? "" : "<div class='rm-foot'><label><input type='checkbox' id='rm-ex'" + (me.ex ? " checked" : "") + "> Show the worked examples</label>" +
      (hasReal ? "<button type='button' class='linkbtn inl' id='rm-clear'>" + (clearArm ? "Tap again to clear every test post" : "Clear test posts") + "</button>" : "") + "</div>" +
      "<p class='fine'>Examples show how a post runs from raised to closed. They are illustrations, not a record, and they never raise the alarm.</p>");
  }

  function board(s) {
    var zs = {}; /* worst open item per system: stop, warn, q */
    real().forEach(function (p) { if (p.closed || p.kind === "update") return; var k = p.zone || "*", v = p.kind === "stop" ? 3 : p.kind === "attention" ? 2 : 1; if (!zs[k] || zs[k] < v) zs[k] = v; });
    var G = P.geo, cls = function (id) { var v = zs[id]; return v === 3 ? " z-stop" : v === 2 ? " z-warn" : v === 1 ? " z-q" : ""; };
    var shapes = P.zones.map(function (z) {
      return "<g class='rz" + cls(z.id) + (zf === z.id ? " on" : "") + "' data-zf='" + z.id + "' tabindex='0' role='button' aria-label='" + esc(z.name) + "'><title>" + esc(z.name) + "</title>" + z.parts.map(function (p) {
        return p.c ? "<circle cx='" + p.c[0] + "' cy='" + p.c[1] + "' r='" + p.r + "'/>" : "<rect x='" + p[0] + "' y='" + p[1] + "' width='" + p[2] + "' height='" + p[3] + "' rx='6'/>";
      }).join("") + "</g>";
    }).join("");
    var flagged = P.zones.filter(function (z) { return zs[z.id]; });
    var seen = {}; real().forEach(function (p) { [p, p.ack, p.closed].forEach(function (x) { if (x && x.role && (!seen[x.role] || seen[x.role] < x.t)) seen[x.role] = x.t; }); });
    $("#rm-board").innerHTML = "<h3>Where it is</h3><p class='sub'>Your layout, with every system that has something open. Tap a system to see only its posts.</p>" +
      "<div class='rm-plan" + (zs["*"] ? " all" + (zs["*"] === 3 ? " z-stop" : zs["*"] === 2 ? " z-warn" : " z-q") : "") + "'><svg viewBox='0 0 " + G.w + " " + G.h + "' role='group' aria-label='Plan of 7C and 7D'><image href='img/layout-dark.jpg' width='" + G.w + "' height='" + G.h + "'/>" + shapes + "</svg></div>" +
      "<div class='mk-legend rm-leg'><span><i class='lg z3'></i>Stop</span><span><i class='lg z2'></i>Attention</span><span><i class='lg z1'></i>Question open</span></div>" +
      (flagged.length || zs["*"] ? "<ul class='rm-flagged'>" + (zs["*"] ? "<li class='v" + zs["*"] + "'><button type='button' data-zf=''>Whole project</button></li>" : "") + flagged.map(function (z) { return "<li class='v" + zs[z.id] + "'><button type='button' data-zf='" + z.id + "'>" + z.n + ". " + esc(z.name) + "</button></li>"; }).join("") + "</ul>" : "<p class='rm-clearline'>Nothing open on any of the " + P.zones.length + " systems.</p>") +
      "<h4>Who has spoken</h4><ul class='rm-who'>" + R.roles.map(function (r) { return "<li class='" + (seen[r.id] ? "in" : "") + "'><i></i><b>" + esc(r.n) + "</b><span>" + (seen[r.id] ? "last at " + clockAt(seen[r.id]) : "not yet") + "</span></li>"; }).join("") + "</ul>";
  }

  function paint() {
    var s = alarm();
    if (!built) composeBuild();
    composePaint(); top(s); feed(); board(s);
  }
  function tick() { var now = clock(); $$("[data-since]").forEach(function (el) { el.textContent = dur(now - el.dataset.since); }); }

  /* ---------- actions ---------- */
  function ack(id) { store.patch(id, { ack: { t: Date.now(), role: me.role, name: me.name } }); paint(); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-ack]"); if (a) { ack(a.dataset.ack); return; }
  });
  var box = document.getElementById("m-room");
  box.addEventListener("click", function (e) {
    var t = e.target, b;
    if ((b = t.closest("[data-role]"))) { me.role = b.dataset.role; saveMe(); paint(); return; }
    if ((b = t.closest("[data-kind]"))) { kind = b.dataset.kind; composePaint(); return; }
    if ((b = t.closest("[data-filt]"))) { filt = b.dataset.filt; feed(); return; }
    if (t.closest("[data-zf-clear]")) { zf = null; paint(); return; }
    if ((b = t.closest("[data-zf]"))) { zf = zf === b.dataset.zf ? null : b.dataset.zf; if (zf != null) { zone = zf; } paint(); return; }
    if ((b = t.closest("[data-closing]"))) { closing = b.dataset.closing; feed(); var i = $(".po-close input"); if (i) i.focus(); return; }
    if (t.closest("[data-cancel]")) { closing = null; feed(); return; }
    if ((b = t.closest("[data-map]"))) { A.go("command", { zone: b.dataset.map }); return; }
    if (t.id === "rm-clear") { if (clearArm) { store.clear(); clearArm = false; zf = null; paint(); } else { clearArm = true; feed(); setTimeout(function () { if (clearArm) { clearArm = false; if (A.mods.room.on) feed(); } }, 4000); } return; }
  });
  box.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("rz")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  box.addEventListener("change", function (e) { if (e.target.id === "rm-ex") { me.ex = e.target.checked; saveMe(); paint(); } });
  box.addEventListener("submit", function (e) {
    var f = e.target.closest("[data-close]"); if (!f) return; e.preventDefault();
    var note = f.querySelector("input").value.trim().replace(/\s+/g, " ").slice(0, 200);
    store.patch(f.dataset.close, { closed: { t: Date.now(), role: me.role, name: me.name, note: note } }); closing = null; paint();
  });

  store.onRemote(paint);
  /* for the other screens: is the room shared, what is in it, and a way to post to it */
  A.room = {
    shared: !!store.shared, all: real, on: function (f) { store.onRemote(f); },
    post: function (p) { store.add({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t: Date.now(), role: p.role, name: p.name || "", kind: p.kind, zone: p.zone || null, text: p.text, ack: null, closed: null }); paint(); }
  };
  setInterval(tick, 1000);
  A.mods.room = { on: false, show: function () { paint(); } };
  paint();
})();
