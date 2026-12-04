/* Stakeholders: every party with a say, counted against the systems on the drawing.
   An agreement = one party saying yes to one system. It is ready to close once every question on that system is answered.
   Nothing here is typed in as a total: every count is worked out from data/project.js, so it moves when an answer is ticked. */
(function () {
  "use strict";
  var A = window.App, P = A.P, S = A.S, $ = A.$, esc = A.esc, short = A.short, K = P.stake, Z = P.zones, G = P.geo;
  var ZBY = {}, PBY = {}, GBY = {};
  Z.forEach(function (z) { ZBY[z.id] = z; }); K.groups.forEach(function (g) { GBY[g.id] = g; });
  var SRC = { D: "Your drawing", J: "JTC as-built drawings", M: "Measured on the map", E: "Cost estimate" };

  function zonesOf(p) {
    var re = p.lead ? new RegExp(p.lead, "i") : null;
    return Z.filter(function (z) {
      if (p.all) return true;
      if (p.zones) return p.zones.indexOf(z.id) >= 0;
      if (p.cat) return p.cat.indexOf(z.cat) >= 0;
      if (p.auth) return z.auth.indexOf(p.auth) >= 0;
      if (p.authAny) return z.auth.some(function (a) { return p.authAny.indexOf(a) >= 0; });
      return re ? re.test(z.lead) : false;
    }).map(function (z) { return z.id; });
  }
  var PT = K.parties.map(function (p) { var o = { p: p, id: p.id, z: zonesOf(p), has: {} }; o.z.forEach(function (id) { o.has[id] = 1; }); PBY[p.id] = o; return o; });
  var sel = { t: "p", id: PT[0].id };

  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function qList(a) { return a.length === 1 ? "question " + a[0] : "questions " + a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function ruleOf(p) { return p.rule || (p.g === "auth" ? "Every system whose approval involves " + p.n + "." : "Leads the design of these systems."); }
  function needOf(p) { return p.need || (p.g === "auth" ? P.authorities[p.id] + "." : ""); }

  /* ---------- the arithmetic ---------- */
  function model() {
    var m = A.calc(), zc = A.zoneCost(m), M = { m: m, pts: 0, ready: 0, pairs: 0, zReady: 0, zones: {}, parties: {}, asks: [] };
    Z.forEach(function (z) {
      var k = PT.filter(function (o) { return o.has[z.id]; }).length, open = z.asks.filter(function (n) { return !S.asks[n]; });
      M.zones[z.id] = { k: k, pairs: k * (k - 1) / 2, open: open, ready: !open.length, cost: zc[z.id] || 0 };
      M.pts += k; M.pairs += k * (k - 1) / 2; if (!open.length) { M.ready += k; M.zReady++; }
    });
    PT.forEach(function (o) {
      var r = 0, c = 0; o.z.forEach(function (id) { if (M.zones[id].ready) r++; c += M.zones[id].cost; });
      M.parties[o.id] = { n: o.z.length, ready: r, cost: c };
    });
    P.asks.forEach(function (t, i) {
      var n = i + 1, zs = Z.filter(function (z) { return z.asks.indexOf(n) >= 0; }), pts = 0;
      zs.forEach(function (z) { pts += M.zones[z.id].k; });
      M.asks.push({ n: n, t: t, zs: zs, pts: pts, done: !!S.asks[n], owner: PBY[K.owner[n]] });
    });
    M.max = Math.max.apply(null, M.asks.map(function (a) { return a.pts; }));
    M.queue = M.asks.slice().sort(function (a, b) { return (a.done - b.done) || (b.pts - a.pts) || (a.n - b.n); });
    M.next = M.queue[0] && !M.queue[0].done ? M.queue[0] : null;
    M.openN = M.asks.filter(function (a) { return !a.done; }).length;
    M.crowd = Z.slice().sort(function (a, b) { return M.zones[b.id].k - M.zones[a.id].k; })[0];
    return M;
  }

  /* ---------- three tiles ---------- */
  function orders(M) {
    var nx = M.next;
    $("#sk-orders").innerHTML =
      "<li class='order plain'><em>On this fit-out</em><b>" + PT.length + " parties, " + M.pts + " agreements to reach</b>One agreement is one party saying yes to one of your " + Z.length + " systems. Counted from your drawing and the approvals each system needs.</li>" +
      "<li class='order " + (M.ready === M.pts ? "fx" : "time") + "'><em>Ready to close</em><b>" + M.ready + " of " + M.pts + " agreements</b>" +
        (M.ready === M.pts ? (M.openN ? "Every system has its answers. " + plural(M.openN, "answer") + " for the whole project " + (M.openN === 1 ? "is" : "are") + " still open." : "Every answer is in. Each one can now be taken to the party concerned.") : M.ready ? plural(M.zReady, "system") + " of " + Z.length + " " + (M.zReady === 1 ? "has" : "have") + " every answer in. The rest wait on " + plural(M.openN, "answer") + " from you." : "Every system still waits on at least one of your " + M.openN + " answers. None of the " + M.pts + " can be closed before then.") + "</li>" +
      (nx ? "<li class='order hot'><em>Next move</em><b>Question " + nx.n + (nx.pts ? " unlocks " + plural(nx.pts, "agreement") : " holds the whole project") + "</b>" + esc(nx.t) + ". We expect " + esc(nx.owner.p.n) + " to hold it.<button type='button' class='linkbtn' data-jump='sk-queue'>See all " + plural(M.openN, "open answer") + " ›</button></li>"
          : "<li class='order fx'><em>Next move</em><b>Freeze the layout</b>All " + P.asks.length + " answers are in, so the design can start from a fixed layout.</li>");
  }

  /* ---------- who has a say, and on how much: one bar per party ---------- */
  function grid(M) {
    var zOn = sel.t === "z" ? sel.id : null, pOn = sel.t === "p" ? sel.id : null, N = Z.length;
    var body = K.groups.map(function (g) {
      var rows = PT.filter(function (o) { return o.p.g === g.id; }).sort(function (x, y) { return y.z.length - x.z.length; });
      return "<li class='sk-gh'>" + esc(g.n) + "<small>" + esc(g.s) + "</small></li>" + rows.map(function (o) {
        var pm = M.parties[o.id], hit = zOn && o.has[zOn];
        return "<li><button type='button' class='sk-row" + (pOn === o.id ? " on" : "") + (hit ? " hit" : "") + "' data-party='" + o.id + "' aria-pressed='" + (pOn === o.id) + "'>" +
          "<span class='nm'>" + esc(o.p.n) + "</span>" +
          "<span class='br' aria-hidden='true'><i class='w' style='width:" + (pm.n / N * 100).toFixed(2) + "%'></i><i class='r' style='width:" + (pm.ready / N * 100).toFixed(2) + "%'></i></span>" +
          "<span class='ct'><b>" + pm.n + "</b> of " + N + "</span><span class='cs'>" + short(pm.cost) + "</span></button></li>";
      }).join("");
    }).join("");
    $("#sk-grid").innerHTML = "<div class='sk-head'><div><h3>Who has a say, and on how much</h3><p class='sub'>" +
      (zOn ? "The marked parties have a say on " + esc(ZBY[zOn].name) + ". Tap a party to see all of its systems." : "Each bar is how many of your " + N + " systems that party has a say on. Tap one, and its systems light up on your floor plan.") + "</p></div>" +
      "<div class='mk-legend'><span><i class='sk-lg o'></i>Waits on an answer from you</span><span><i class='sk-lg r'></i>Ready to close</span></div></div>" +
      "<ul class='sk-list'><li class='sk-cols' aria-hidden='true'><span></span><span></span><span>Systems</span><span>Cost in them</span></li>" + body + "</ul>" +
      "<p class='fine'>Cost in them is the construction estimate for the systems that party has a say on. Parties share systems, so the column does not add up to the total.</p>";
  }

  /* ---------- the plan, lit for the selected party or system ---------- */
  function plan(M) {
    var o = sel.t === "p" ? PBY[sel.id] : null;
    return "<div class='sk-plan'><svg viewBox='0 0 " + G.w + " " + G.h + "' role='group' aria-label='Plan of 7C and 7D'><image href='img/layout-dark.jpg' width='" + G.w + "' height='" + G.h + "'/>" +
      Z.map(function (z) {
        var c = o ? (o.has[z.id] ? (M.zones[z.id].ready ? " in r" : " in o") : "") : (sel.id === z.id ? " on" : "");
        return "<g class='sz" + c + "' data-zone='" + z.id + "' tabindex='0' role='button' aria-label='" + esc(z.name) + "'><title>" + esc(z.n + ". " + z.name) + "</title>" + z.parts.map(function (p) {
          return p.c ? "<circle cx='" + p.c[0] + "' cy='" + p.c[1] + "' r='" + p.r + "'/>" : "<rect x='" + p[0] + "' y='" + p[1] + "' width='" + p[2] + "' height='" + p[3] + "' rx='6'/>";
        }).join("") + "</g>";
      }).join("") + "</svg></div>";
  }
  function askList(nums, M) {
    if (!nums.length) return "<p class='sk-none'>Nothing. Every answer this needs is in.</p>";
    return "<ul class='sk-asks'>" + nums.map(function (n) {
      var a = M.asks[n - 1];
      return "<li" + (a.done ? " class='done'" : "") + "><label><input type='checkbox' data-ask='" + n + "'" + (a.done ? " checked" : "") + "><span><b>" + n + ".</b> " + esc(a.t) + "</span></label><em>" + (a.pts ? plural(a.pts, "agreement") : "Whole project") + "</em></li>";
    }).join("") + "</ul>";
  }
  function fitOf(o, M) {
    var f = o.p.fit, m = M.m;
    if (f === "finance") f = [
      [short(m.work.total), "order of cost estimate, " + (S.gst ? "including" : "excluding") + " GST", "E"],
      [short(m.low.total) + " to " + short(m.high.total), "accuracy range at this stage", "E"],
      [P.cost.switches.length + " decisions", "and " + plural(M.openN, "open answer") + " narrow that range", "E"]];
    if (!f || !f.length) return "";
    return "<h4>Their numbers, as we read them</h4><ul class='sk-fit'>" + f.map(function (x) {
      var q = /^Q(\d+)$/.exec(x[2]), given = q && S.asks[+q[1]];
      return "<li" + (q && !given ? " class='q'" : "") + "><b>" + esc(given ? "Answered" : x[0]) + "</b><span>" + esc(x[1]) + "</span><em>" + (q ? "Question " + q[1] : SRC[x[2]]) + "</em></li>";
    }).join("") + "</ul>";
  }
  function stats(a) { return "<div class='sk-stats'>" + a.map(function (x) { return "<div><b>" + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("") + "</div>"; }

  function detail(M) {
    var h;
    if (sel.t === "p") {
      var o = PBY[sel.id], p = o.p, pm = M.parties[o.id], mine = M.asks.filter(function (a) { return a.owner === o; }).map(function (a) { return a.n; }), wait = {};
      o.z.forEach(function (id) { ZBY[id].asks.forEach(function (n) { wait[n] = 1; }); });
      var waits = Object.keys(wait).map(Number).sort(function (a, b) { return a - b; });
      h = "<p class='sk-k'>" + esc(GBY[p.g].n) + "</p><h3>" + esc(p.n) + (p.g === "auth" ? " <small>" + esc(P.authorities[p.id]) + "</small>" : "") + "</h3>" +
        "<p class='sub'>" + esc(ruleOf(p)) + (p.g !== "auth" && needOf(p) ? " They need: " + esc(needOf(p).charAt(0).toLowerCase() + needOf(p).slice(1)) : "") + "</p>" +
        plan(M) +
        stats([[pm.n, "of " + Z.length + " systems, lit on the plan"], [short(pm.cost), "of the construction estimate sits in them"], [pm.ready + " of " + pm.n, "agreements ready to close"]]) +
        fitOf(o, M) +
        (p.g === "emp" && mine.length ? "<h4>Answers we expect them to hold</h4>" + askList(mine, M) : "<h4>" + (p.g === "emp" ? "Their systems wait on" : "They wait on these answers from you") + "</h4>" + askList(waits, M)) +
        "<h4>Keeping in step</h4><p class='sk-keep'>" + esc(p.keep) + "</p>" +
        (p.g === "auth" ? "<button type='button' class='linkbtn' data-appr='" + p.id + "'>See what goes to " + esc(p.n) + " ›</button>" : "");
    } else {
      var z = ZBY[sel.id], zm = M.zones[z.id];
      h = "<p class='sk-k'>System " + z.n + " of " + Z.length + " · " + esc(P.cats[z.cat].name) + " · " + esc(z.unit) + "</p><h3>" + esc(z.name) + "</h3><p class='sub'>" + esc(z.what) + "</p>" +
        plan(M) +
        stats([[zm.k, "parties have a say"], [zm.pairs, "possible two-party lines"], [short(zm.cost), "in the construction estimate"]]) +
        "<h4>Who has a say</h4>" + K.groups.map(function (g) {
          var a = PT.filter(function (o) { return o.p.g === g.id && o.has[z.id]; });
          return a.length ? "<div class='sk-chips'><span>" + esc(g.n) + "</span>" + a.map(function (o) { return "<button type='button' data-party='" + o.id + "'>" + esc(o.p.n) + "</button>"; }).join("") + "</div>" : "";
        }).join("") +
        "<h4>It waits on</h4>" + askList(z.asks, M) +
        "<button type='button' class='linkbtn' data-map='" + z.id + "'>Show on the map ›</button>";
    }
    $("#sk-detail").innerHTML = h;
  }

  /* ---------- the answers, ranked by what each holds ---------- */
  function queue(M) {
    $("#sk-queue").innerHTML = "<h3>Your answers, by how many agreements each one unlocks</h3><p class='sub'>Tick an answer when it is given. Every count on this screen moves at once.</p>" +
      "<ul class='sk-q'>" + M.queue.map(function (a) {
        return "<li" + (a.done ? " class='done'" : "") + "><label><input type='checkbox' data-ask='" + a.n + "'" + (a.done ? " checked" : "") + "><span><b>" + a.n + ".</b> " + esc(a.t) + "</span></label>" +
          "<button type='button' class='sk-own' data-party='" + a.owner.id + "'>" + esc(a.owner.p.n) + "</button>" +
          "<div class='sk-bar'><i style='width:" + (a.pts / M.max * 100).toFixed(1) + "%'></i></div><b class='sk-v'>" + (a.pts || "") + "</b><em>" + (a.pts ? plural(a.zs.length, "system") : "Whole project") + "</em></li>";
      }).join("") + "</ul>" +
      "<p class='fine'>The bar is the number of agreements that wait on that answer. A system can wait on more than one answer, so the bars add up to more than " + M.pts + ". The function named beside each answer is our reading of who holds it.</p>";
  }

  /* ---------- how much coordination that is ---------- */
  function lines(M) {
    var c = M.crowd, cm = M.zones[c.id];
    $("#sk-lines").innerHTML = "<h3>Lines of communication</h3>" +
      "<div class='sk-eq'><div><b>" + M.pairs + "</b><span>possible two-party lines, if the parties on each system settle with each other directly</span></div>" +
      "<div><b>" + M.pts + "</b><span>lines, if each party speaks to one lead</span></div></div>" +
      "<p class='sub'>A system with n parties has n × (n − 1) ÷ 2 possible pairs. The busiest is <button type='button' class='linkbtn inl' data-zone='" + c.id + "'>" + c.n + ". " + esc(c.name) + "</button>: " + cm.k + " parties, " + cm.pairs + " pairs.</p>" +
      "<p class='fine'>Not every pair has to speak, so this shows the size of the coordination, not a count of meetings. Whoever leads carries it: the lead consultant under Traditional, the contractor under Design and Build.</p>" +
      "<button type='button' class='linkbtn' data-go='delivery'>Compare the two routes ›</button>";
  }

  function paint() { var M = model(); orders(M); grid(M); detail(M); queue(M); lines(M); }

  var box = document.getElementById("m-stake");
  function pick(t, id) {
    sel = { t: t, id: id }; paint();
    var d = $("#sk-detail"), sc = box.querySelector(".cp-scroll"), r = d.getBoundingClientRect(), s = sc.getBoundingClientRect();
    if (r.top > s.bottom - 160 || r.top < s.top - 40) sc.scrollTop += r.top - s.top - 12;   /* on a narrow screen the detail sits below the grid: bring it up */
  }
  box.addEventListener("click", function (e) {
    var t = e.target, j = t.closest("[data-jump]");
    if (j) { var el = document.getElementById(j.dataset.jump); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    var mp = t.closest("[data-map]"); if (mp) { A.go("command", { zone: mp.dataset.map }); return; }
    var ap = t.closest("[data-appr]"); if (ap) { A.go("approvals", { auth: ap.dataset.appr }); return; }
    var p = t.closest("[data-party]"); if (p) { pick("p", p.dataset.party); return; }
    var z = t.closest("[data-zone]"); if (z) { pick("z", z.dataset.zone); return; }
    var c = t.closest("td.pt"); if (c) pick("p", c.parentNode.dataset.p);
  });
  box.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var z = e.target.closest("g[data-zone]"); if (z) { e.preventDefault(); pick("z", z.dataset.zone); }
  });
  box.addEventListener("change", function (e) { var n = e.target.dataset.ask; if (n) A.tick(+n, e.target.checked); });

  A.stakeModel = model;
  A.on(function () { if (A.mods.stake.on) paint(); });
  A.mods.stake = { on: false, show: function (arg) { if (arg && arg.zone && ZBY[arg.zone]) sel = { t: "z", id: arg.zone }; paint(); } };
})();
