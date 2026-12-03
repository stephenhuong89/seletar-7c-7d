/* Cost plan: a pre-tender estimate set out line by line, with the decisions that move it. */
(function () {
  "use strict";
  var A = window.App, P = A.P, C = P.cost, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, money = A.money, short = A.short;
  var open = {}, allLines = false, openLine = null;
  var KIND = { D: ["k-d", "Read off a drawing"], R: ["k-r", "Checked against a published rate"], A: ["k-a", "Allowance until you answer"], C: ["k-c", "Only if needed"] };
  function pct(v, d) { return (v * 100).toFixed(d == null ? 1 : d) + "%"; }
  function num(v) { return Math.round(v).toLocaleString("en-SG"); }
  function bar(low, work, high, max, off) {
    if (off) return "<span class='rb off'></span>";
    var l = low / max * 100, w = Math.max((high - low) / max * 100, .8), m = work / max * 100;
    return "<span class='rb'><i style='left:" + l + "%;width:" + w + "%'></i><b style='left:" + m + "%'></b></span>";
  }
  function effect(id) {
    var had = S.sw[id]; S.sw[id] = 1; var on = A.calc(); delete S.sw[id]; var off = A.calc(); if (had) S.sw[id] = 1;
    return { work: off.work.con - on.work.con, high: off.high.con - on.high.con };
  }

  function summary(m) {
    var w = m.work, base = A.baseline(), saved = base.work.total - w.total, parts = [["Construction, paid to the builder", w.con, "c1"], ["Design and approvals", w.fee, "c2"], ["Project management, " + S.pm + "%", w.pm, "c3"]];
    if (w.cont) parts.splice(1, 0, ["Your contingency, " + S.cont + "%", w.cont, "c4"]);
    if (w.gst) parts.push(["GST, " + C.gst + "%", w.gst, "c5"]);
    $("#cp-sum").innerHTML =
      "<div class='sum-total'><em>All in" + (S.gst ? ", with GST" : ", before GST") + "</em><b>" + money(w.total) + "</b>" +
      "<span>" + money(w.con / C.area) + " per m² of construction over " + num(C.area) + " m². Range " + short(m.low.total) + " to " + short(m.high.total) + ".</span></div>" +
      "<div class='sum-right'><div class='sum-bar'>" + parts.map(function (p) { return "<i class='" + p[2] + "' style='flex:" + p[1] + "'></i>"; }).join("") + "</div>" +
      "<div class='sum-parts'>" + parts.map(function (p) { return "<div><i class='" + p[2] + "'></i><span>" + p[0] + "</span><b>" + money(p[1]) + "</b><em>" + pct(p[1] / w.total) + "</em></div>"; }).join("") +
      (saved > 1 ? "<div class='saved'><i></i><span>Taken off by the decisions you have switched on</span><b>" + money(saved) + "</b><em></em></div>" : "") + "</div></div>";
  }

  function controls() {
    $("#cp-ctl").innerHTML =
      "<label class='ctl wide'><span>Where tenders land in each line's range <b id='v-land'></b></span><input type='range' id='c-land' min='0' max='100' step='5' value='" + S.land + "'><small><i>Every line at its lowest</i><i>Every line at its highest</i></small></label>" +
      "<div class='ctl'><span>Project management</span><div class='seg sm' id='c-pm'>" + C.pmRates.map(function (r) { return "<button type='button' data-r='" + r + "' aria-pressed='" + (S.pm === r) + "'>" + r + "%</button>"; }).join("") + "</div></div>" +
      "<label class='ctl'><span>Your own contingency <b id='v-cont'></b></span><input type='range' id='c-cont' min='0' max='10' step='1' value='" + S.cont + "'></label>" +
      "<div class='ctl'><span>GST at " + C.gst + "%</span><div class='seg sm' id='c-gst'><button type='button' data-g='0' aria-pressed='" + !S.gst + "'>Without</button><button type='button' data-g='1' aria-pressed='" + !!S.gst + "'>With</button></div></div>";
    $("#c-land").oninput = function () { A.set("land", +this.value); };
    $("#c-cont").oninput = function () { A.set("cont", +this.value); };
    $("#c-pm").onclick = function (e) { var b = e.target.closest("button"); if (b) A.set("pm", +b.dataset.r); };
    $("#c-gst").onclick = function (e) { var b = e.target.closest("button"); if (b) A.set("gst", b.dataset.g === "1"); };
  }
  function ctlLabels() {
    $("#v-land").textContent = S.land === 0 ? "lowest" : S.land === 100 ? "highest" : S.land + "% of the way up";
    $("#v-cont").textContent = S.cont ? S.cont + "% of construction" : "none added";
    $$("#c-pm button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.r === S.pm); });
    $$("#c-gst button").forEach(function (b) { b.setAttribute("aria-pressed", (b.dataset.g === "1") === !!S.gst); });
  }

  function table(m) {
    var maxS = 0; m.secs.forEach(function (s) { maxS = Math.max(maxS, s.high); });
    var h = "<div class='tr th' role='row'><span>Ref</span><span>Item</span><span class='r'>Quantity</span><span class='r'>Rate</span><span class='r'>Low</span><span class='r'>Working</span><span class='r'>High</span><span>Low to high</span></div>";
    m.secs.forEach(function (s) {
      var isOpen = allLines || open[s.s.ref], asks = {}, nOpen = 0;
      s.lines.forEach(function (l) { (l.o.ask || []).forEach(function (n) { asks[n] = 1; }); });
      Object.keys(asks).forEach(function (n) { if (!S.asks[n]) nOpen++; });
      h += "<div class='tr sec" + (isOpen ? " open" : "") + "' role='row' data-sec='" + s.s.ref + "' tabindex='0' id='sec-" + s.s.ref + "'>" +
        "<span class='ref'>" + s.s.ref + "</span><span class='nm'><b>" + esc(s.s.name) + "</b><small>" + s.lines.length + " lines · " + money(s.work / C.area) + " per m²" + (nOpen ? " · <u>" + nOpen + " answer" + (nOpen > 1 ? "s" : "") + " would firm this up</u>" : " · nothing open with you") + "</small></span>" +
        "<span class='r q'></span><span class='r q'></span><span class='r'>" + num(s.low) + "</span><span class='r w'>" + num(s.work) + "</span><span class='r'>" + num(s.high) + "</span><span>" + bar(s.low, s.work, s.high, maxS) + "</span></div>";
      if (!isOpen) return;
      var maxL = 0; s.lines.forEach(function (l) { maxL = Math.max(maxL, l.high0); });
      s.lines.forEach(function (l) {
        var rate = l.unit !== "sum" && l.qty > 1 && !l.off ? money(l.work / l.qty) + " / " + (l.unit === "m²" ? "m²" : l.unit.replace(/s$/, "")) : "";
        h += "<div class='tr ln" + (l.off ? " off" : "") + (openLine === l.ref ? " on" : "") + "' role='row' data-line='" + l.ref + "' tabindex='0'>" +
          "<span class='ref'><i class='" + KIND[l.kind][0] + "' title='" + KIND[l.kind][1] + "'></i>" + l.ref + "</span><span class='nm'>" + esc(l.name) + (l.off ? " <em class='tagx'>switched off</em>" : l.changed ? " <em class='tagx'>installation only</em>" : "") + "</span>" +
          "<span class='r q'>" + (l.unit === "sum" ? "sum" : num(l.qty) + " " + l.unit) + "</span><span class='r q'>" + rate + "</span>" +
          "<span class='r'>" + num(l.low) + "</span><span class='r w'>" + num(l.work) + "</span><span class='r'>" + num(l.high) + "</span><span>" + bar(l.low, l.work, l.high, maxL, l.off) + "</span></div>";
        if (openLine === l.ref) {
          var sw = l.o.sw ? A.SW[l.o.sw] : null, spread = l.high - l.low;
          h += "<div class='tr det'><div><p><b>" + KIND[l.kind][1] + ".</b> " + esc(l.o.note || (l.kind === "R" ? "Priced from typical rates for work of this kind." : l.kind === "A" ? "An allowance. It becomes a measured price once the information below arrives." : "")) + "</p>" +
            (spread ? "<p>The gap between low and high on this line is <b>" + money(spread) + "</b>.</p>" : "") +
            ((l.o.ask || []).length ? "<p class='dk'>What firms it up</p><ul class='asks'>" + l.o.ask.map(function (n) { return "<li><label><input type='checkbox' data-ask='" + n + "'" + (S.asks[n] ? " checked" : "") + "><span>" + esc(P.asks[n - 1]) + "</span></label></li>"; }).join("") + "</ul>" : "<p class='dk'>Nothing needed from you for this line.</p>") +
            (sw ? "<p class='dk'>Decision that changes it</p><label class='swrow'><input type='checkbox' role='switch' data-sw='" + sw.id + "'" + (S.sw[sw.id] ? " checked" : "") + "><span>" + esc(sw.name) + "</span></label>" : "") + "</div></div>";
        }
      });
      h += "<div class='tr note'><div><p>" + esc(s.s.bench) + "</p><ol class='ctl3'><li><em>Before tender</em>" + esc(s.s.ctl[0]) + "</li><li><em>At tender</em>" + esc(s.s.ctl[1]) + "</li><li><em>On site</em>" + esc(s.s.ctl[2]) + "</li></ol>" +
        (s.s.zones.length ? "<button type='button' class='linkbtn' data-map='" + s.s.ref + "'>See these systems on the plant ›</button>" : "") + "</div></div>";
    });
    $("#cp-table").innerHTML = h;

    var row = function (a, b, c, d, cls) { return "<div class='tr ft " + (cls || "") + "'><span></span><span class='nm'>" + a + "</span><span></span><span></span><span class='r'>" + b + "</span><span class='r w'>" + c + "</span><span class='r'>" + d + "</span><span></span></div>"; };
    var f = row("<b>Construction works, A to L</b>", num(m.low.con), num(m.work.con), num(m.high.con), "strong");
    if (S.cont) f += row("Your contingency, " + S.cont + "% of construction", num(m.low.cont), num(m.work.cont), num(m.high.cont));
    C.fees.forEach(function (x) { f += row(esc(x.name) + (x.amount ? " <em class='tagq'>quoted</em>" : " <em class='tagx'>" + esc(x.note) + "</em>"), x.amount ? num(x.amount) : "", x.amount ? num(x.amount) : "", x.amount ? num(x.amount) : ""); });
    f += row("Project management, " + S.pm + "% of construction", num(m.low.pm), num(m.work.pm), num(m.high.pm));
    if (S.gst) { f += row("<b>Total before GST</b>", num(m.low.sub), num(m.work.sub), num(m.high.sub), "strong"); f += row("GST, " + C.gst + "%", num(m.low.gst), num(m.work.gst), num(m.high.gst)); }
    f += row("<b>All in</b>", money(m.low.total), money(m.work.total), money(m.high.total), "total");
    $("#cp-foot").innerHTML = f;
  }

  function switches(m) {
    var totW = 0, totH = 0, on = 0, rows = "";
    C.switches.forEach(function (s) {
      var e = effect(s.id); totW += e.work; totH += e.high; if (S.sw[s.id]) on++;
      rows += "<li class='" + (S.sw[s.id] ? "on" : "") + "'><label><input type='checkbox' role='switch' data-sw='" + s.id + "'" + (S.sw[s.id] ? " checked" : "") + "><span><b>" + esc(s.name) + "</b>" +
        "<em>" + (e.work > 0 ? "Takes " + money(e.work) + " off the working figure and " + money(e.high) + " off the high case." : "No change at this setting.") + "</em>" +
        "<small>Decided by: " + esc(s.who) + ". When: " + esc(s.when) + ". The trade-off: " + esc(s.trade) + "</small></span></label></li>";
    });
    $("#cp-sw").innerHTML = "<h3>Decisions that move the number</h3><p class='sub'>" + C.switches.length + " decisions sit inside this estimate. If every one goes your way, the working figure drops by <b>" + money(totW) + "</b> and the high case by <b>" + money(totH) + "</b>. Switch on the ones you expect.</p>" +
      "<ul class='sw'>" + rows + "</ul><p class='fine'>" + on + " of " + C.switches.length + " switched on. The amounts come from the conditional lines in the plan and move with the range slider.</p>";
  }

  function fees(m) {
    var w = m.work, spread = (m.high.con - m.low.con) / 100, gap = m.high.con - m.work.con, one = w.con / 100, n = C.sections.length;
    $("#cp-fee").innerHTML = "<h3>What the fees are paid to control</h3>" +
      "<div class='share'><i class='c1' style='flex:" + w.con + "'></i><i class='c2' style='flex:" + w.fee + "'></i><i class='c3' style='flex:" + w.pm + "'></i></div>" +
      "<p class='sub'>The builder takes <b>" + pct(w.con / w.sub) + "</b> of the money. Design and approvals take <b>" + pct(w.fee / w.sub) + "</b>, and management <b>" + pct(w.pm / w.sub) + "</b>. The small parts exist to control the large one.</p>" +
      "<ul class='sums'>" +
      "<li><b>" + money(one) + "</b><span>is 1% of the builder's price.</span></li>" +
      "<li><b>" + pct(w.fee / w.con) + "</b><span>better on the builder's price pays for every design fee quoted so far (" + money(w.fee) + ").</span></li>" +
      "<li><b>" + (w.pm / spread).toFixed(1) + " points</b><span>lower on the range slider pays for management at " + S.pm + "% (" + money(w.pm) + "). Each point is worth " + money(spread) + ".</span></li>" +
      "<li><b>" + money(gap) + "</b><span>separates the working figure from the high case. Closing that gap is the job: drawings that leave nothing to guess, a tender every builder prices the same way, and checks on site.</span></li>" +
      "</ul>" +
      "<p class='sub'><b>" + n * 3 + " named controls</b> are written into this plan: " + n + " before tender, " + n + " at tender and " + n + " on site. Open any package to read its three.</p>" +
      "<h4>What has been measured elsewhere</h4><div class='ev'>" + C.evidence.map(function (e) { return "<div><b>" + e.n + "<small>" + e.u + "</small></b><p>" + esc(e.t) + "</p><cite>" + esc(e.s) + "</cite></div>"; }).join("") + "</div>" +
      "<p class='fine'>We found no published study that measures a project-management fee against final cost directly. These are the nearest measured results, each quoted only as far as its source goes.</p>";
  }
  function checks() {
    $("#cp-chk").innerHTML = "<h3>Checked against the market</h3><ul class='chk'>" + C.checks.map(function (c) { return "<li><em>" + esc(c.k) + "</em><b>" + esc(c.v) + "</b><span>" + esc(c.t) + "</span></li>"; }).join("") + "</ul>" +
      "<p class='fine'>Sources: GeBIZ award notices; Rider Levett Bucknall, Singapore construction cost digest, 2026.</p>" +
      "<button type='button' class='linkbtn' data-go='market'>See how prices are moving, and what waiting costs ›</button>";
  }

  function render() { var m = A.calc(); summary(m); ctlLabels(); table(m); switches(m); fees(m); }

  $("#cp-table").addEventListener("click", function (e) {
    if (e.target.closest("input")) return;
    var mp = e.target.closest("[data-map]"); if (mp) { A.go("command", { layer: "cost" }); return; }
    if (e.target.closest(".det, .note")) return;
    var ln = e.target.closest("[data-line]"); if (ln) { openLine = openLine === ln.dataset.line ? null : ln.dataset.line; table(A.calc()); return; }
    var sc = e.target.closest("[data-sec]"); if (sc) { open[sc.dataset.sec] = !open[sc.dataset.sec]; table(A.calc()); }
  });
  $("#cp-table").addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".tr")) { e.preventDefault(); e.target.click(); } });
  document.getElementById("m-cost").addEventListener("change", function (e) {
    var t = e.target; if (t.dataset.sw) A.flip(t.dataset.sw, t.checked); else if (t.dataset.ask) A.tick(+t.dataset.ask, t.checked);
  });
  $("#cp-view").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; allLines = b.dataset.x === "1";
    $$("#cp-view button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); table(A.calc());
  });

  A.on(render);
  A.mods.cost = { show: function (arg) {
    if (arg && arg.open) { open[arg.open] = true; render(); var r = document.getElementById("sec-" + arg.open); if (r) r.scrollIntoView({ block: "start" }); }
  } };
  controls(); checks(); render();
})();
