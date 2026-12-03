/* Approvals: every submission this fit-out needs, in the order it falls.
   For each one: who it goes to, what kind it is, who makes it, how likely it is to come back, and what that does to the weeks.
   Weeks and risk levels are our working judgement (data/project.js, approvals). What each authority publishes is quoted with its source. */
(function () {
  "use strict";
  var A = window.App, P = A.P, S = A.S, $ = A.$, esc = A.esc, K = P.approvals, Z = P.zones;
  var box = document.getElementById("m-approvals"); if (!box || !K) return;
  var ZBY = {}, IBY = {}, RANK = { easy: 0, care: 1, caution: 2 }, LV = K.levels;
  Z.forEach(function (z) { ZBY[z.id] = z; }); K.items.forEach(function (i) { IBY[i.id] = i; });
  var sel = K.items[0].id, filt = null;

  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function qList(a) { return a.length === 1 ? "question " + a[0] : "questions " + a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function pill(r) { return "<span class='lv " + r + "'>" + LV[r].n + "</span>"; }
  function max(a) { return a.length ? Math.max.apply(null, a) : 0; }

  /* ---------- the arithmetic ---------- */
  function model() {
    var M = { rows: [], lv: { easy: 0, care: 0, caution: 0 }, ready: 0, cond: 0, hold: {}, stages: [], auth: {} };
    K.items.forEach(function (it) {
      var open = it.asks.filter(function (n) { return !S.asks[n]; }), o = { it: it, open: open, ready: !open.length };
      M.rows.push(o); M.lv[it.risk]++; if (o.ready) M.ready++; if (it.cond) M.cond++;
      open.forEach(function (n) { (M.hold[n] = M.hold[n] || []).push(o); });
      var a = M.auth[it.a] = M.auth[it.a] || { n: 0, worst: "easy" }; a.n++; if (RANK[it.risk] > RANK[a.worst]) a.worst = it.risk;
    });
    K.stages.forEach(function (st, k) {
      var a = M.rows.filter(function (o) { return o.it.st === k + 1; }), firm = a.filter(function (o) { return !o.it.cond; });
      M.stages.push({ st: st, rows: a,
        clean: max(firm.map(function (o) { return o.it.wk; })),
        held: max(firm.map(function (o) { return o.it.wk + (o.it.risk === "caution" ? o.it.wd : 0); })) });
    });
    M.pre = { clean: M.stages[0].clean + M.stages[1].clean, held: M.stages[0].held + M.stages[1].held };
    M.maxW = max(K.items.map(function (i) { return i.wk + i.wd; }));
    /* the answer that holds the most submissions, question 8 first because the landlord's consent leads everything */
    var best = null; Object.keys(M.hold).forEach(function (n) {
      var a = M.hold[n], c = a.filter(function (o) { return o.it.risk === "caution"; }).length;
      if (!best || (+n === 8) || (best.n !== 8 && (a.length > best.a.length || (a.length === best.a.length && c > best.c)))) best = { n: +n, a: a, c: c };
    });
    M.next = best;
    return M;
  }

  function orders(M) {
    var nx = M.next, bodies = Object.keys(M.auth).length;
    $("#ap-orders").innerHTML =
      "<li class='order plain'><em>On this fit-out</em><b>" + K.items.length + " submissions to " + bodies + " bodies</b>" +
        M.lv.easy + " routine, " + M.lv.care + " need care, " + M.lv.caution + " need caution. " + M.cond + (M.cond === 1 ? " applies" : " apply") + " only if your answers call for " + (M.cond === 1 ? "it" : "them") + ".</li>" +
      "<li class='order time'><em>Before the tender can open</em><b>" + M.pre.clean + " weeks if nothing comes back, " + M.pre.held + " if the caution items do</b>" +
        "The landlord first, then the plans to the authorities side by side. Weeks are our working allowance and include one written direction on each caution item in the second figure.</li>" +
      (nx ? "<li class='order hot'><em>Next move</em><b>Question " + nx.n + " holds " + plural(nx.a.length, "submission") + (nx.n === 8 ? ", starting with the landlord's consent" : "") + "</b>" +
          esc(P.asks[nx.n - 1]) + ". " + (nx.c ? plural(nx.c, "caution item") + " cannot be prepared without it." : "They cannot be prepared without it.") +
          "<button type='button' class='linkbtn' data-item='" + nx.a[0].it.id + "'>Show the first one ›</button></li>"
        : "<li class='order fx'><em>Next move</em><b>Every submission can be prepared</b>All the answers they wait on are in. " + M.ready + " of " + K.items.length + " are ready to draw up.</li>");
  }

  function bodies(M) {
    $("#ap-auth").innerHTML = Object.keys(P.authorities).map(function (id) {
      var a = M.auth[id]; if (!a) return "";
      return "<button type='button' data-auth='" + id + "' aria-pressed='" + (filt === id) + "'><b>" + id + "</b><span>" + esc(P.authorities[id]) + "</span><p>" + esc(K.about[id]) + "</p><em>" + plural(a.n, "submission") + " " + pill(a.worst) + "</em></button>";
    }).join("");
  }

  function list(M) {
    var body = M.stages.map(function (sg, k) {
      return "<li class='sk-gh'>" + (k + 1) + ". " + esc(sg.st.n) + "<small>" + esc(sg.st.s) + "</small></li>" + sg.rows.map(function (o) {
        var it = o.it, w = it.wk / M.maxW * 100, x = it.wd / M.maxW * 100;
        return "<li><button type='button' class='sk-row ap-row" + (sel === it.id ? " on" : "") + (filt && it.a === filt ? " hit" : "") + "' data-item='" + it.id + "' aria-pressed='" + (sel === it.id) + "'>" +
          "<span class='au'>" + it.a + "</span>" +
          "<span class='nm'>" + esc(it.n) + "<small>" + esc(it.type) + (it.cond ? ", only if needed" : "") + (o.ready ? "" : " · waits on " + qList(o.open)) + "</small></span>" +
          "<span class='br' aria-hidden='true'><i class='w " + it.risk + "' style='width:" + w.toFixed(2) + "%'></i><i class='x " + it.risk + "' style='left:" + w.toFixed(2) + "%;width:" + x.toFixed(2) + "%'></i></span>" +
          "<span class='ct'><b>" + it.wk + "</b> wk</span>" + pill(it.risk) + "</button></li>";
      }).join("");
    }).join("");
    $("#ap-list").innerHTML = "<div class='sk-head'><div><h3>Every submission, in the order it falls</h3><p class='sub'>" +
      (filt ? "Marked: what goes to " + filt + ". Tap the body again to clear." : "The bar is our working allowance in weeks. The pale end is what one written direction adds. Tap a line for the detail.") + "</p></div>" +
      "<div class='mk-legend'>" + ["easy", "care", "caution"].map(function (r) { return "<span><i class='sk-lg " + r + "'></i>" + LV[r].n + "</span>"; }).join("") + "</div></div>" +
      "<ul class='sk-list'>" + body + "</ul>" +
      "<p class='fine'>A written direction is the authority's letter listing what must change before it will approve. The reply goes back in and its clock starts again.</p>";
  }

  function detail(M) {
    var o = M.rows.filter(function (r) { return r.it.id === sel; })[0], it = o.it, st = K.stages[it.st - 1];
    $("#ap-detail").innerHTML =
      "<p class='sk-k'>Step " + it.st + " of " + K.stages.length + ": " + esc(st.n) + "</p>" +
      "<h3>" + it.a + " <small>" + esc(P.authorities[it.a]) + "</small></h3><p class='ap-name'>" + esc(it.n) + " <span>" + esc(it.type) + "</span></p>" +
      (it.cond ? "<p class='ap-cond'>" + esc(it.cond) + "</p>" : "") +
      "<p class='sub'>" + esc(it.what) + "</p>" +
      "<div class='sk-stats'><div><b>" + it.wk + " wk</b><span>our working allowance, with preparation</span></div>" +
        "<div><b>" + (it.wd ? "+" + it.wd + " wk" : "None") + "</b><span>" + (it.wd ? "if it comes back with a written direction" : "added if it comes back") + "</span></div>" +
        "<div><b class='ap-lv " + it.risk + "'>" + LV[it.risk].n + "</b><span>" + esc(LV[it.risk].s) + "</span></div></div>" +
      "<h4>Why " + LV[it.risk].n.toLowerCase() + "</h4><p class='sk-keep'>" + esc(it.why) + "</p>" +
      "<h4>How we keep it from coming back</h4><p class='sk-keep'>" + esc(it.lower) + "</p>" +
      "<h4>Who submits</h4><p class='sk-keep'>" + esc(it.who) + "</p>" +
      "<h4>What " + it.a + " publishes</h4><ul class='sk-fit'>" + it.pub.map(function (x) {
        return "<li" + (/^Not /.test(x[0]) ? " class='q'" : "") + "><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span>" + (x[2] ? "<em>" + esc(x[2]) + "</em>" : "") + "</li>";
      }).join("") + "</ul>" +
      "<h4>" + (it.asks.length ? "It waits on these answers from you" : "It waits on nothing from you") + "</h4>" +
      (it.asks.length ? "<ul class='sk-asks'>" + it.asks.map(function (n) {
        var done = !!S.asks[n], h = M.hold[n] ? M.hold[n].length : 0;
        return "<li" + (done ? " class='done'" : "") + "><label><input type='checkbox' data-ask='" + n + "'" + (done ? " checked" : "") + "><span><b>" + n + ".</b> " + esc(P.asks[n - 1]) + "</span></label><em>" + (done ? "In" : "Holds " + plural(h, "submission")) + "</em></li>";
      }).join("") + "</ul>" : "<p class='sk-none'>" + (it.st === 3 ? "It follows the contract award." : it.st === 4 ? "It follows the works on site." : "It can be prepared now.") + "</p>") +
      "<h4>Systems it covers</h4><div class='sk-chips'>" + (it.zones.length ? it.zones.map(function (id) { return "<button type='button' data-map='" + id + "'>" + esc(ZBY[id].name) + "</button>"; }).join("") : "<span>The whole plant.</span>") + "</div>";
  }

  function paint() { var M = model(); orders(M); bodies(M); list(M); detail(M); }

  function pick(id) {
    sel = id; paint();
    var d = $("#ap-detail"), sc = box.querySelector(".cp-scroll"), r = d.getBoundingClientRect(), s = sc.getBoundingClientRect();
    if (r.top > s.bottom - 160 || r.top < s.top - 40) sc.scrollTop += r.top - s.top - 12;
  }
  box.addEventListener("click", function (e) {
    var t = e.target, x = t.closest("[data-map]"); if (x) { A.go("command", { zone: x.dataset.map }); return; }
    x = t.closest("[data-item]"); if (x) { pick(x.dataset.item); return; }
    x = t.closest("[data-auth]"); if (x) { filt = filt === x.dataset.auth ? null : x.dataset.auth; paint(); }
  });
  box.addEventListener("change", function (e) { var n = e.target.dataset.ask; if (n) A.tick(+n, e.target.checked); });

  A.on(function () { if (A.mods.approvals.on) paint(); });
  A.mods.approvals = { on: false, show: function (arg) {
    if (arg && arg.auth && P.authorities[arg.auth]) { filt = arg.auth; var f = K.items.filter(function (i) { return i.a === arg.auth; })[0]; if (f) sel = f.id; }
    if (arg && arg.item && IBY[arg.item]) sel = arg.item;
    paint();
  } };
})();
