/* Delivery: the two ways to buy this fit-out, run on the project's own figures.
   a = consultant-led (design, open tender, build). b = Design and Build. */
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

  function orders(m) {
    var sg = sign(), oa = open(sg[0], m.work.total), ob = open(sg[1], m.work.total), ev = D.evidence[0];
    $("#dv-orders").innerHTML =
      "<li class='order fx'><em>Our recommendation</em><b>" + N.a + ", with the builder signed on drawings.</b>" +
      "Your layout is at revision 0 and " + A.openAsks() + " of " + P.asks.length + " answers are open. A builder signed at " + stage(sg[1]).toLowerCase() + " has to price a range " + short(ob.gap) + " wide. Signed at " + stage(sg[0]).toLowerCase() + ", it is " + short(oa.gap) + "." +
      "<button type='button' class='linkbtn' data-jump='dv-sign'>See what is open when you sign ›</button></li>" +
      "<li class='order time'><em>Where " + N.b + " wins</em><b>It is faster: " + ev.n + "% on site, across 212 measured projects.</b>" +
      "If your start date outranks everything else, say so in the priorities below and the score will follow you, not us." +
      "<button type='button' class='linkbtn' data-jump='dv-pick'>Rate your priorities ›</button></li>" +
      "<li class='order plain'><em>Decide before design starts</em><b>The route fixes who appoints the checker.</b>" +
      "The law requires a qualified person to design and to supervise the works. Either you appoint that person, or the builder does." +
      "<button type='button' class='linkbtn' data-jump='dv-who'>See who answers to whom ›</button></li>";
  }

  function who(m) {
    var w = m.work, stem = function (t) { return "<div class='stem'>" + (t ? "<em>" + t + "</em>" : "") + "</div>"; };
    var facts = [
      ["Contracts you sign", "Two: with us, and with the builder", "One"],
      ["Who appoints the qualified persons", "You", "The builder"],
      ["Who the designers answer to", "You", "The builder"],
      ["What you see of the price", m.nLines + " lines, each one competed", "One lump sum, broken down as far as the tender asks"],
      ["Design fees", money(w.fee) + " quoted so far, shown as its own line", "Inside the lump sum"],
      ["One party answerable for design and construction together", "No. Designer and builder are separate", "Yes"],
      ["Earliest start on site", "After design and tender", "While design is still going on"]
    ];
    $("#dv-who").innerHTML = "<h3>Who answers to whom</h3><p class='sub'>The same people do the work under both routes. What changes is who appoints them, and so who they report to.</p>" +
      "<div class='dv-two'>" +
      "<article class='rt'><header><b>" + N.a + "</b><span>" + esc(D.lines.a) + "</span></header><div class='tree'>" +
      "<div class='nd you'><b>You</b></div><div class='stem'></div><div class='fork'>" +
      "<div>" + stem("contract 1") + "<div class='nd lead1'><b>CVC Engineers</b><small>Engineers, architect, quantity surveyor, project management</small><u>" + money(w.fee) + " quoted so far, and management at " + S.pm + "% (" + short(w.pm) + ")</u><s>appointed by you</s></div></div>" +
      "<div>" + stem("contract 2") + "<div class='nd'><b>Builder, chosen by open tender</b><small>All trades on site</small><u>" + short(w.con) + " across " + m.nLines + " priced lines</u><s>inspected by your engineers</s></div></div>" +
      "</div></div></article>" +
      "<article class='rt rtb'><header><b>" + N.b + "</b><span>" + esc(D.lines.b) + "</span></header><div class='tree'>" +
      "<div class='nd you'><b>You</b></div>" + stem("one contract") + "<div class='nd lead1'><b>Design and Build contractor</b><u>One lump sum: construction and design together</u></div><div class='stem'></div><div class='fork'>" +
      "<div><div class='stem'></div><div class='nd'><b>His designers and qualified persons</b><small>Engineers and architect</small><s>appointed by the builder</s></div></div>" +
      "<div><div class='stem'></div><div class='nd'><b>Trades on site</b><small>All trades</small><s>inspected by the builder's engineers</s></div></div>" +
      "</div></div></article></div>" +
      "<div class='dv-facts'><div class='hd'><span></span><b><i class='dot'></i>" + N.a + "</b><b><i class='dot b'></i>" + N.b + "</b></div>" +
      facts.map(function (f) { return "<div><span>" + f[0] + "</span><b>" + f[1] + "</b><b>" + f[2] + "</b></div>"; }).join("") + "</div>" +
      "<p class='fine'>Your machine vendors stay on your own contracts under both routes. Under " + N.b + ", engineers such as us would be appointed by the builder, not by you.</p>";
  }

  function signPanel(m) {
    var sg = sign(), work = m.work.total, o = [open(sg[0], work), open(sg[1], work)];
    var seg = function (r) { return "<div class='glass seg sgseg' data-r='" + r + "' role='group' aria-label='Stage at which the builder is signed'>" + ST.map(function (st, i) { return "<button type='button' data-i='" + i + "' aria-pressed='" + (sg[r] === i) + "'>" + st[0] + " " + st[1] + "</button>"; }).join("") + "</div>"; };
    var say = [
      "You carry this while we design, and you pay fees for that time, not a builder's price for risk." + (sg[0] <= 1 ? " Signed this early, builders cannot price alike: the drawings they need do not exist yet." : ""),
      "The contractor prices this into his lump sum on day one, or it comes back as changes after award." + (sg[1] >= 3 ? " Signed this late, most of the head start that makes this route faster is gone." : "")
    ];
    var out = function (r) {
      var x = o[r];
      return "<div class='sg'><div class='sg-h'><i class='dot" + (r ? " b" : "") + "'></i>" + (r ? N.b : N.a) + " signs the builder at</div>" + seg(r) +
        "<div class='sg-out'><b>" + short(x.gap) + "</b><span>still open at signing</span>" +
        "<p>Typical range at this stage: " + sgn(x.st[4]) + " to " + sgn(x.st[6]) + ", so " + short(x.lo) + " to " + short(x.hi) + " on today's figure. " + x.st[2] + " of the design is done.</p><p>" + say[r] + "</p></div></div>";
    };
    var d = o[1].gap - o[0].gap;
    $("#dv-sign").innerHTML = "<h3>What is still open when you sign the builder</h3>" +
      "<p class='sub'>An estimate narrows as the design is drawn. Each route signs the builder's price at a different point on that path. Move either one.</p>" +
      "<div class='rg-grid'><div>" + out(0) + out(1) +
      "<p class='sg-diff'>" + (Math.abs(d) < 1 ? "At these two points both routes sign with the same range open." :
        d > 0 ? "At these two points, " + N.b + " signs with <b>" + short(d) + " more</b> still open than " + N.a + "." : "At these two points, " + N.a + " signs with <b>" + short(-d) + " more</b> still open than " + N.b + ".") + "</p></div>" +
      "<div class='rg-norm'><h4>Where each route signs</h4>" +
      "<div class='mk-legend'><span><i class='lg f1'></i>Typical range at its widest</span><span><i class='lg f2'></i>at its narrowest</span><span><i class='lg ma'></i>" + N.a + "</span><span><i class='lg mb'></i>" + N.b + "</span></div>" +
      "<div class='mk-chart rg-fun' id='dv-fun'></div>" +
      "<p class='fine'>The same chart as in the cost estimate. Source: AACE International, Recommended Practice 56R-08 (building and general construction), revision of 7 August 2020, Table 1. Typical ranges at 80% confidence, applied to today's working figure of " + short(work) + ". Where a route signs is your choice and the tender's; the two starting points shown are the usual ones.</p></div></div>";
    drawFun(m);
  }
  function drawFun(m) {
    var sg = sign(), mk = function (r, cls) { var st = ST[sg[r]], x = open(sg[r], m.work.total); return { i: sg[r], lo: st[4], hi: st[6], cls: cls, top: sgn(st[6]) + " · " + short(x.hi), bot: sgn(st[4]) + " · " + short(x.lo) }; };
    A.funnel($("#dv-fun"), m.work.total, [mk(0, "ma"), mk(1, "mb")]);
  }

  /* built once: redrawing a slider while it is being dragged would drop the drag */
  function pickBuild() {
    $("#dv-pick").innerHTML = "<h3>Your priorities decide it</h3>" +
      "<p class='sub'>Seven questions from a published method for choosing a route. Rate each from 1 (does not matter) to 20 (matters most). The two small bars show how a panel of experts scored each route on that question: we did not set them.</p>" +
      "<div class='pk-grid'><ul class='pk'>" + D.pick.map(function (c, i) {
        return "<li><div class='pk-q'><b>" + esc(c.k) + "</b><span>" + esc(c.q) + "</span><small>Starts at " + c.start + ". " + esc(c.why) + "</small></div>" +
          "<input type='range' min='1' max='20' step='1' data-p='" + i + "' aria-label='" + esc(c.k) + ", rating from 1 to 20'><output></output>" +
          "<div class='pk-u' title='Expert score for each route on this question, out of 110'><i style='width:" + c.a / 110 * 100 + "%'></i><i style='width:" + c.b / 110 * 100 + "%'></i><em>" + c.a + " against " + c.b + "</em></div></li>";
      }).join("") + "</ul>" +
      "<aside class='pk-res'><div class='pk-bar'><span><i class='dot'></i>" + N.a + "</span><b id='pk-a'></b><i id='pk-ai'></i></div>" +
      "<div class='pk-bar b'><span><i class='dot b'></i>" + N.b + "</span><b id='pk-b'></b><i id='pk-bi'></i></div>" +
      "<p id='pk-say'></p><p id='pk-flip'></p><button type='button' class='linkbtn' id='pk-reset'>Back to the starting ratings</button></aside></div>" +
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
    $("#pk-say").innerHTML = gap < 0.5 ? "On these ratings the two routes <b>tie</b>." :
      "On these ratings <b>" + (lead ? N.a : N.b) + "</b> " + (gap < 4 ? "is ahead, but only just: " : "leads: ") + s.a.toFixed(1) + " against " + s.b.toFixed(1) + " out of 110.";
    $("#pk-flip").innerHTML = f ? "It changes hands if you rate <b>" + esc(D.pick[f.i].k.toLowerCase()) + "</b> at " + f.r + (f.up ? " or higher" : " or lower") + ", leaving the rest as they are." : "No single rating changes the result on its own.";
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
    var cell = function (x, side, lead) { return "<div class='rk-c" + (lead === side ? " lead " + side : "") + "'><b>" + esc(x[0]) + "</b>" + esc(x[1]) + (lead === side ? "<br><em>better placed here</em>" : "") + "</div>"; };
    $("#dv-risk").innerHTML = "<h3>What can go wrong on this plant, and who carries it</h3>" +
      "<p class='sub'>" + D.risks.length + " events, each tied to lines in your cost estimate where it has a price. <b>" + tally.a + "</b> are better placed under " + N.a + ", <b>" + tally.b + "</b> under " + N.b + (tally.even ? ", and <b>" + tally.even + "</b> is a matter of preference" : "") + ". The bar is the gap between low and high on the lines the event touches.</p>" +
      "<div class='rk'><div class='hd'><span>If this happens</span><b><i class='dot'></i>" + N.a + "</b><b><i class='dot b'></i>" + N.b + "</b></div>" +
      rows.map(function (x) {
        var r = x.r;
        return "<div><div class='rk-e'><b>" + esc(r.t) + "</b>" + (r.ex ? "<small>" + esc(r.ex) + "</small>" : "") +
          (x.v != null ? "<div class='rk-s'><i style='width:" + (max ? Math.max(3, Math.round(x.v / max * 120)) : 3) + "px'></i><span>" + (x.v ? short(x.v) + " at stake" : "nothing at stake now: decided") + "</span></div>" : "") + "</div>" +
          cell(r.a, "a", r.lead) + cell(r.b, "b", r.lead) + "</div>";
      }).join("") + "</div>" +
      "<p class='fine'>Who carries a risk depends on the contract finally signed. This is how the two routes normally fall under standard forms, and it moves with the decision switches in the cost estimate.</p>";
  }

  function evidence() {
    $("#dv-ev").innerHTML = "<h3>What has been measured</h3><p class='sub'>The largest recent comparison of the two routes. It favours " + N.b + " on speed, and finds little between them on cost.</p>" +
      "<div class='ev'>" + D.evidence.map(function (e) { return "<div><b>" + e.n + "<small>" + e.u + "</small></b><p>" + esc(e.t) + "</p></div>"; }).join("") + "</div>" +
      "<p class='fine'>" + esc(D.evidenceSrc) + "</p>" +
      "<h4>What an average leaves out for this job</h4><p class='sub'>The speed comes from starting on site while design continues. That works when the brief is settled. Yours is not yet: the answers and decisions still open are exactly what a contractor would have to guess at, or price as risk.</p>";
  }
  function law() {
    $("#dv-law").innerHTML = "<h3>What the law fixes either way</h3>" +
      "<ul class='chk'>" + D.law.map(function (l) { return "<li><em>" + l.s + "</em><b>" + esc(l.v) + "</b><span>" + esc(l.t) + "</span></li>"; }).join("") + "</ul>" +
      "<p class='fine'>" + esc(D.lawSrc) + "</p>" +
      "<h4>How we keep the time down under " + N.a + "</h4><ul class='dv-list'>" + D.speed.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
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
