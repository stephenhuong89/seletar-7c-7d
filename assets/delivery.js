/* Procurement route: Traditional against Design and Build, tested on the project's own cost estimate.
   a = Traditional (design, open tender, build). b = Design and Build. */
(function () {
  "use strict";
  var A = window.App, P = A.P, C = P.cost, D = P.delivery, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, money = A.money, short = A.short, ST = A.STAGES, sgn = A.sgn;
  var N = D.names, built = false;

  function pri() { return S.pri && S.pri.length === D.pick.length ? S.pri : D.pick.map(function (c) { return c.start; }); }
  function sign() { return S.sign && S.sign.length === 2 ? S.sign : D.sign; }
  /* weighted score of each route: each rating is its share of all ratings, times the route's published score for that question */
  function score(w) { var t = 0, a = 0, b = 0; D.pick.forEach(function (c, i) { t += w[i]; a += w[i] * c.a; b += w[i] * c.b; }); return { a: a / t, b: b / t }; }
  /* the smallest change to one rating that hands the lead to the other route */
  function flip(w) {
    var now = score(w), lead = now.a >= now.b, best = null;
    D.pick.forEach(function (c, i) {
      for (var r = 1; r <= 20; r++) {
        if (r === w[i]) continue;
        var v = w.slice(); v[i] = r; var s = score(v);
        if ((s.a >= s.b) !== lead) { var d = Math.abs(r - w[i]); if (!best || d < best.d) best = { i: i, r: r, d: d, up: r > w[i] }; }
      }
    });
    return best;
  }
  /* the typical range still open at a stage, at its widest, on today's working figure */
  function open(i, work) { var st = ST[i]; return { st: st, lo: work * (1 + st[4] / 100), hi: work * (1 + st[6] / 100), gap: work * (st[6] - st[4]) / 100 }; }
  function stage(i) { return ST[i][0] + " " + ST[i][1]; }
  function at(i) { return "at " + stage(i).toLowerCase() + " stage"; }

  function orders(m) {
    var sg = sign(), oa = open(sg[0], m.work.total), ob = open(sg[1], m.work.total), ev = D.evidence[0];
    $("#dv-orders").innerHTML =
      "<li class='order fx'><em>Our recommendation</em><b>" + N.a + " procurement, with the contract awarded on tender documents.</b>" +
      "The layout is at revision 0, with " + A.openAsks() + " of " + P.asks.length + " Employer's answers outstanding. A contract awarded " + at(sg[1]) + " carries an accuracy range " + short(ob.gap) + " wide. Awarded " + at(sg[0]) + ", " + short(oa.gap) + "." +
      "<button type='button' class='linkbtn' data-jump='dv-sign'>See estimate accuracy at award ›</button></li>" +
      "<li class='order time'><em>Where " + N.b + " wins</em><b>Construction speed: " + ev.n + "% faster, across 212 measured projects.</b>" +
      "If the completion date outranks every other criterion, weight it so in the selection below. The score follows the Employer's priorities, not ours." +
      "<button type='button' class='linkbtn' data-jump='dv-pick'>Weight the selection criteria ›</button></li>" +
      "<li class='order plain'><em>Decide before design starts</em><b>The route fixes who appoints the qualified persons.</b>" +
      "The Building Control Act requires qualified persons to prepare the plans and supervise the works. Either the Employer appoints them, or the contractor does." +
      "<button type='button' class='linkbtn' data-jump='dv-who'>See the contractual structure ›</button></li>";
  }

  function who(m) {
    var w = m.work, stem = function (t) { return "<div class='stem'>" + (t ? "<em>" + t + "</em>" : "") + "</div>"; };
    var facts = [
      ["Contracts with the Employer", "Two: consultancy agreement and building contract", "One: Design and Build contract"],
      ["Qualified persons appointed by", "Employer", "Contractor"],
      ["Design team reports to", "Employer", "Contractor"],
      ["Price transparency", m.nLines + " items, each priced in competition", "Lump sum, with a contract sum analysis as detailed as the Employer's Requirements ask"],
      ["Consultancy fees", money(w.fee) + " quoted to date, stated separately", "Within the lump sum"],
      ["Single-point responsibility for design and construction", "No. Separate contracts for design and for construction", "Yes"],
      ["Earliest commencement on site", "After design and tender", "In parallel with design"]
    ];
    $("#dv-who").innerHTML = "<h3>Contractual structure</h3><p class='sub'>The same disciplines do the work under both routes. What changes is who appoints them, and therefore who they report to.</p>" +
      "<div class='dv-two'>" +
      "<article class='rt'><header><b>" + N.a + "</b><span>" + esc(D.lines.a) + "</span></header><div class='tree'>" +
      "<div class='nd you'><b>Employer (you)</b></div><div class='stem'></div><div class='fork'>" +
      "<div>" + stem("consultancy agreement") + "<div class='nd lead1'><b>CVC Engineers</b><small>C&amp;S and M&amp;E engineers, architect, quantity surveyor, project management</small><u>" + money(w.fee) + " fees quoted to date, and project management at " + S.pm + "% (" + short(w.pm) + ")</u><s>appointed by the Employer</s></div></div>" +
      "<div>" + stem("building contract") + "<div class='nd'><b>Main contractor, by open tender</b><small>All trades</small><u>" + short(w.con) + " across " + m.nLines + " priced items</u><s>supervised by the Employer's qualified persons</s></div></div>" +
      "</div></div></article>" +
      "<article class='rt rtb'><header><b>" + N.b + "</b><span>" + esc(D.lines.b) + "</span></header><div class='tree'>" +
      "<div class='nd you'><b>Employer (you)</b></div>" + stem("one contract") + "<div class='nd lead1'><b>Design and Build contractor</b><u>One lump sum: design and construction</u></div><div class='stem'></div><div class='fork'>" +
      "<div><div class='stem'></div><div class='nd'><b>Contractor's designers and qualified persons</b><small>Engineers and architect</small><s>appointed by the contractor</s></div></div>" +
      "<div><div class='stem'></div><div class='nd'><b>Subcontractors</b><small>All trades</small><s>supervised by the contractor's qualified persons</s></div></div>" +
      "</div></div></article></div>" +
      "<div class='dv-facts'><div class='hd'><span></span><b><i class='dot'></i>" + N.a + "</b><b><i class='dot b'></i>" + N.b + "</b></div>" +
      facts.map(function (f) { return "<div><span>" + f[0] + "</span><b>" + f[1] + "</b><b>" + f[2] + "</b></div>"; }).join("") + "</div>" +
      "<p class='fine'>Employer-supplied equipment stays on the Employer's own purchase contracts under both routes. Under " + N.b + ", consultants such as us would be engaged by the contractor, not by the Employer.</p>";
  }

  function signPanel(m) {
    var sg = sign(), work = m.work.total, o = [open(sg[0], work), open(sg[1], work)];
    var seg = function (r) { return "<div class='glass seg sgseg' data-r='" + r + "' role='group' aria-label='Stage at which the contract is awarded'>" + ST.map(function (st, i) { return "<button type='button' data-i='" + i + "' aria-pressed='" + (sg[r] === i) + "'>" + st[0] + " " + st[1] + "</button>"; }).join("") + "</div>"; };
    var say = [
      "The Employer holds this range during design, and pays consultancy fees for that period rather than a contractor's risk allowance." + (sg[0] <= 1 ? " Awarded this early, tenderers cannot price like for like: the tender documents do not exist yet." : ""),
      "The contractor prices this into the lump sum as a risk allowance, or it returns as variations after award." + (sg[1] >= 3 ? " Awarded this late, most of the overlap of design and construction that makes this route faster is lost." : "")
    ];
    var out = function (r) {
      var x = o[r];
      return "<div class='sg'><div class='sg-h'><i class='dot" + (r ? " b" : "") + "'></i>" + (r ? N.b : N.a) + ": contract awarded at</div>" + seg(r) +
        "<div class='sg-out'><b>" + short(x.gap) + "</b><span>accuracy range at award</span>" +
        "<p>Expected accuracy at this stage: " + sgn(x.st[4]) + " to " + sgn(x.st[6]) + ", so " + short(x.lo) + " to " + short(x.hi) + " on the current estimate. Design " + x.st[2] + " complete.</p><p>" + say[r] + "</p></div></div>";
    };
    var d = o[1].gap - o[0].gap;
    $("#dv-sign").innerHTML = "<h3>Estimate accuracy at contract award</h3>" +
      "<p class='sub'>The accuracy range of an estimate narrows as design is completed. Each route awards the building contract at a different stage. Move either one.</p>" +
      "<div class='rg-grid'><div>" + out(0) + out(1) +
      "<p class='sg-diff'>" + (Math.abs(d) < 1 ? "At these two award stages both routes carry the same accuracy range." :
        d > 0 ? "At these two award stages, " + N.b + " is awarded with an accuracy range <b>" + short(d) + " wider</b> than " + N.a + "." : "At these two award stages, " + N.a + " is awarded with an accuracy range <b>" + short(-d) + " wider</b> than " + N.b + ".") + "</p></div>" +
      "<div class='rg-norm'><h4>Award stage, by route</h4>" +
      "<div class='mk-legend'><span><i class='lg f1'></i>Accuracy range at its widest</span><span><i class='lg f2'></i>at its narrowest</span><span><i class='lg ma'></i>" + N.a + "</span><span><i class='lg mb'></i>" + N.b + "</span></div>" +
      "<div class='mk-chart rg-fun' id='dv-fun'></div>" +
      "<p class='fine'>The same chart as in the cost estimate. Source: AACE International, Recommended Practice 56R-08 (building and general construction), revision of 7 August 2020, Table 1. Expected accuracy ranges at 80% confidence, applied to the current estimate of " + short(work) + ". Stage names follow quantity surveying practice and are matched to the source's classes by design completion. The award stage is the Employer's choice; the two shown at first are the usual ones.</p></div></div>";
    drawFun(m);
  }
  function drawFun(m) {
    var sg = sign(), mk = function (r, cls) { var st = ST[sg[r]], x = open(sg[r], m.work.total); return { i: sg[r], lo: st[4], hi: st[6], cls: cls, top: sgn(st[6]) + " · " + short(x.hi), bot: sgn(st[4]) + " · " + short(x.lo) }; };
    A.funnel($("#dv-fun"), m.work.total, [mk(0, "ma"), mk(1, "mb")]);
  }

  /* built once: redrawing a slider while it is being dragged would drop the drag */
  function pickBuild() {
    $("#dv-pick").innerHTML = "<h3>Procurement route selection</h3>" +
      "<p class='sub'>Seven selection criteria from a published procurement selection method. Weight each from 1 (not important) to 20 (critical). The two small bars are the published utility factors of each route on that criterion: we did not set them.</p>" +
      "<div class='pk-grid'><ul class='pk'>" + D.pick.map(function (c, i) {
        return "<li><div class='pk-q'><b>" + esc(c.k) + "</b><span>" + esc(c.q) + "</span><small>Initial weight " + c.start + ". " + esc(c.why) + "</small></div>" +
          "<input type='range' min='1' max='20' step='1' data-p='" + i + "' aria-label='" + esc(c.k) + ", weight from 1 to 20'><output></output>" +
          "<div class='pk-u' title='Published utility factor of each route on this criterion, out of 110'><i style='width:" + c.a / 110 * 100 + "%'></i><i style='width:" + c.b / 110 * 100 + "%'></i><em>" + c.a + " against " + c.b + "</em></div></li>";
      }).join("") + "</ul>" +
      "<aside class='pk-res'><div class='pk-bar'><span><i class='dot'></i>" + N.a + "</span><b id='pk-a'></b><i id='pk-ai'></i></div>" +
      "<div class='pk-bar b'><span><i class='dot b'></i>" + N.b + "</span><b id='pk-b'></b><i id='pk-bi'></i></div>" +
      "<p id='pk-say'></p><p id='pk-flip'></p><button type='button' class='linkbtn' id='pk-reset'>Reset to initial weights</button></aside></div>" +
      "<p class='fine'>" + esc(D.pickSrc) + "</p>";
    $("#dv-pick").addEventListener("input", function (e) {
      var i = e.target.dataset.p; if (i == null) return;
      var w = pri().slice(); w[+i] = +e.target.value; A.set("pri", w);
    });
    $("#pk-reset").onclick = function () { A.set("pri", null); };
    built = true;
  }
  function pickOut() {
    var w = pri(), s = score(w), f = flip(w), lead = s.a >= s.b, gap = Math.abs(s.a - s.b);
    $$("#dv-pick input[data-p]").forEach(function (el, i) { if (+el.value !== w[i]) el.value = w[i]; el.nextElementSibling.textContent = w[i]; });
    $("#pk-a").textContent = s.a.toFixed(0); $("#pk-b").textContent = s.b.toFixed(0);
    $("#pk-ai").style.width = s.a / 110 * 100 + "%"; $("#pk-bi").style.width = s.b / 110 * 100 + "%";
    $("#pk-say").innerHTML = gap < 0.5 ? "On these weights the two routes <b>score equal</b>." :
      "On these weights <b>" + (lead ? N.a : N.b) + "</b> " + (gap < 4 ? "scores marginally higher: " : "scores higher: ") + s.a.toFixed(1) + " against " + s.b.toFixed(1) + " out of 110.";
    $("#pk-flip").innerHTML = f ? "Sensitivity: the ranking reverses if <b>" + esc(D.pick[f.i].k.toLowerCase()) + "</b> is weighted at " + f.r + (f.up ? " or higher" : " or lower") + ", other weights unchanged." : "Sensitivity: no single weight reverses the ranking on its own.";
  }

  function risk(m) {
    var L = {}, tally = { a: 0, b: 0, even: 0 }, max = 0;
    m.secs.forEach(function (s) { s.lines.forEach(function (l) { L[l.ref] = l; }); });
    var rows = D.risks.map(function (r) {
      var v = null;
      if (r.kind) { v = 0; Object.keys(L).forEach(function (k) { if (L[k].kind === r.kind && !L[k].off) v += L[k].high - L[k].low; }); }
      else if (r.lines) { v = 0; r.lines.forEach(function (k) { if (L[k] && !L[k].off) v += L[k].high - L[k].low; }); }
      if (v) max = Math.max(max, v);
      tally[r.lead]++; return { r: r, v: v };
    });
    var cell = function (x, side, lead) { return "<div class='rk-c" + (lead === side ? " lead " + side : "") + "'><b>" + esc(x[0]) + "</b>" + esc(x[1]) + (lead === side ? "<br><em>better allocated here</em>" : "") + "</div>"; };
    $("#dv-risk").innerHTML = "<h3>Risk allocation by route</h3>" +
      "<p class='sub'>" + D.risks.length + " risk events, each linked to the items in the cost estimate that it affects. <b>" + tally.a + "</b> are better allocated under " + N.a + ", <b>" + tally.b + "</b> under " + N.b + (tally.even ? ", and <b>" + tally.even + "</b> is neutral" : "") + ". Exposure is the low-to-high range on the linked items.</p>" +
      "<div class='rk'><div class='hd'><span>Risk event</span><b><i class='dot'></i>" + N.a + "</b><b><i class='dot b'></i>" + N.b + "</b></div>" +
      rows.map(function (x) {
        var r = x.r;
        return "<div><div class='rk-e'><b>" + esc(r.t) + "</b>" + (r.ex ? "<small>" + esc(r.ex) + "</small>" : "") +
          (x.v != null ? "<div class='rk-s'><i style='width:" + (max ? Math.max(3, Math.round(x.v / max * 120)) : 3) + "px'></i><span>" + (x.v ? short(x.v) + " exposure" : "no exposure: decided") + "</span></div>" : "") + "</div>" +
          cell(r.a, "a", r.lead) + cell(r.b, "b", r.lead) + "</div>";
      }).join("") + "</div>" +
      "<p class='fine'>Risk allocation depends on the conditions of contract finally signed. This is the usual allocation under standard forms of contract, as we read it. Exposure moves with the decision switches in the cost estimate.</p>";
  }

  function evidence() {
    $("#dv-ev").innerHTML = "<h3>Published performance data</h3><p class='sub'>The largest recent comparison of the two routes. It favours " + N.b + " on construction speed, and finds no material difference in unit cost.</p>" +
      "<div class='ev'>" + D.evidence.map(function (e) { return "<div><b>" + e.n + "<small>" + e.u + "</small></b><p>" + esc(e.t) + "</p></div>"; }).join("") + "</div>" +
      "<p class='fine'>" + esc(D.evidenceSrc) + "</p>" +
      "<h4>What an average does not show for this project</h4><p class='sub'>The speed advantage comes from overlapping design and construction. That depends on settled Employer's Requirements. Here they are not yet settled: the outstanding answers and decisions are what a contractor would have to assume, or price as risk.</p>";
  }
  function law() {
    $("#dv-law").innerHTML = "<h3>Statutory duties under either route</h3>" +
      "<ul class='chk'>" + D.law.map(function (l) { return "<li><em>" + l.s + "</em><b>" + esc(l.v) + "</b><span>" + esc(l.t) + "</span></li>"; }).join("") + "</ul>" +
      "<p class='fine'>" + esc(D.lawSrc) + "</p>" +
      "<h4>Programme recovery under " + N.a + "</h4><ul class='dv-list'>" + D.speed.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
  }

  function paint(what) {
    var m = A.calc();
    if (!built) { pickBuild(); evidence(); law(); }
    orders(m); pickOut();
    if (what === "pri") return;
    who(m); signPanel(m); risk(m);
  }

  var box = document.getElementById("m-delivery");
  box.addEventListener("click", function (e) {
    var j = e.target.closest("[data-jump]"); if (j) { var el = document.getElementById(j.dataset.jump); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    var b = e.target.closest(".sgseg button"); if (b) { var sg = sign().slice(); sg[+b.parentNode.dataset.r] = +b.dataset.i; A.set("sign", sg); }
  });
  A.funBind($("#dv-sign"));
  var rsz; window.addEventListener("resize", function () { clearTimeout(rsz); rsz = setTimeout(function () { if (A.mods.delivery.on) drawFun(A.calc()); }, 150); });

  A.on(paint);
  A.mods.delivery = { show: function () { drawFun(A.calc()); } };
  paint();
})();
