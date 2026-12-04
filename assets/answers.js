/* Your answers: the open questions, what waits on each one, and a place to answer them.
   An answer is kept on this device, ticks the question on every screen, and, where this browser holds the room link,
   is posted to the shared room so everyone on the project sees it at once. The Employer then sends the whole set
   from their own mailbox, which puts it on record as theirs. Hints and uses are in data/project.js under `answers`. */
(function () {
  "use strict";
  var A = window.App, P = A.P, S = A.S, $ = A.$, esc = A.esc, K = P.answers, Z = P.zones;
  var box = document.getElementById("m-answers"); if (!box || !K) return;
  var N = P.asks.length, ZBY = {}, sel = 1, draft = {}, said = "", built = false, PRE = "Answer to question ", ROOM_MAX = 400;
  Z.forEach(function (z) { ZBY[z.id] = z; });
  if (!S.ans || typeof S.ans !== "object") S.ans = {};
  if (!S.who || typeof S.who !== "object") S.who = { name: "", email: "" };

  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function when(t) { return new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Singapore", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  function roomText(n, t) { var p = PRE + n + ": ", room = ROOM_MAX - p.length; return p + (t.length > room ? t.slice(0, room - 1) + "…" : t); }
  function shared() { return !!(A.room && A.room.shared); }

  /* ---------- the arithmetic: what waits on each answer ---------- */
  function model() {
    var m = A.calc(), conGap = m.high.con - m.low.con, k = conGap ? (m.high.total - m.low.total) / conGap : 0, gap = {}, nl = {};
    m.secs.forEach(function (sec) { sec.lines.forEach(function (l) {
      var a = l.o.ask; if (l.off || !a || !a.length) return;
      a.forEach(function (n) { gap[n] = (gap[n] || 0) + (l.high - l.low) / a.length * k; nl[n] = (nl[n] || 0) + 1; });
    }); });
    var SM = A.stakeModel ? A.stakeModel() : null, AP = P.approvals;
    var M = { rows: [], range: m.high.total - m.low.total, done: 0, typed: 0, openGap: 0, allGap: 0 };
    P.asks.forEach(function (t, i) {
      var n = i + 1, r = { n: n, t: t, gap: gap[n] || 0, lines: nl[n] || 0, zs: Z.filter(function (z) { return z.asks.indexOf(n) >= 0; }),
        pts: SM ? SM.asks[i].pts : 0, subs: AP ? AP.items.filter(function (it) { return it.asks.indexOf(n) >= 0; }) : [], done: !!S.asks[n], a: S.asks[n] ? S.ans[n] || null : null };
      M.rows.push(r); M.allGap += r.gap; if (r.done) M.done++; else M.openGap += r.gap; if (r.a) M.typed++;
    });
    M.max = Math.max.apply(null, M.rows.map(function (r) { return r.gap; })) || 1;
    M.next = M.rows.filter(function (r) { return !r.done; }).sort(function (a, b) { return (b.gap - a.gap) || (b.pts - a.pts) || (a.n - b.n); })[0] || null;
    return M;
  }
  function waits(r) {
    var a = [];
    if (r.gap) a.push(A.short(r.gap) + " of the estimate range");
    if (r.pts) a.push(plural(r.pts, "agreement"));
    if (r.subs.length) a.push(plural(r.subs.length, "submission"));
    return a.length ? a.join(a.length > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1") : "";
  }

  /* ---------- three tiles ---------- */
  function orders(M) {
    var nx = M.next, sh = shared();
    $("#an-orders").innerHTML =
      "<li class='order plain'><em>Answered</em><b>" + M.done + " of " + N + "</b>" +
        (M.done === N ? "Every answer is in. Nothing on the platform waits on you." : A.short(M.openGap) + " of the " + A.short(M.range) + " estimate range sits on lines that still wait on an answer.") + "</li>" +
      (nx ? "<li class='order hot'><em>Answer this next</em><b>Question " + nx.n + "</b>" + esc(nx.t) + "." + (waits(nx) ? " " + waits(nx).replace(/^./, function (c) { return c.toUpperCase(); }) + " wait on it." : "") +
          "<button type='button' class='linkbtn' data-q='" + nx.n + "'>Answer it ›</button></li>"
        : "<li class='order fx'><em>Answer this next</em><b>Nothing left to answer</b>Change an answer at any time: the newest one stands.</li>") +
      "<li class='order " + (sh ? "fx" : "time") + "'><em>Reaching CVC Engineers</em><b>" + (sh ? "Each saved answer shows in the shared room at once" : "Answers stay on this device until you send them") + "</b>" +
        (sh ? "Send the full set from your own mailbox as well, so it is on record as your company's." : "Save what you have, then send the set from your own mailbox with the button at the foot of this page.") +
        (S.sent ? " Last prepared for sending " + when(S.sent) + "." : "") + "</li>";
  }

  /* ---------- the list ---------- */
  function list(M) {
    $("#an-list").innerHTML = "<div class='sk-head'><div><h3>The " + N + " questions</h3><p class='sub'>The bar is the share of the estimate range that waits on each answer. Tap a question to answer it.</p></div>" +
      "<div class='mk-legend'><span><i class='sk-lg o'></i>Open</span><span><i class='sk-lg r'></i>Answered</span></div></div>" +
      "<ul class='sk-list'>" + M.rows.map(function (r) {
        var st = r.a ? "Answered" + (r.a.by ? " by " + esc(r.a.by) : "") + ", " + when(r.a.at) : r.done ? "Marked as sent to us" : "Open";
        return "<li><button type='button' class='sk-row an-row" + (sel === r.n ? " on" : "") + (r.done ? " done" : "") + "' data-q='" + r.n + "' aria-pressed='" + (sel === r.n) + "'>" +
          "<span class='no'>" + r.n + "</span><span class='nm'>" + esc(r.t) + "<small>" + st + "</small></span>" +
          "<span class='br' aria-hidden='true'><i class='" + (r.done ? "r" : "w") + "' style='width:" + (r.gap / M.max * 100).toFixed(2) + "%'></i></span>" +
          "<span class='cs'>" + (r.gap ? A.short(r.gap) : "–") + "</span></button></li>";
      }).join("") + "</ul>" +
      "<p class='fine'>A cost line that waits on two answers is shared between them. A line can also wait on a decision or a measured quantity: the Cost estimate screen shows which.</p>";
  }

  /* ---------- one question ---------- */
  function detail(M) {
    var r = M.rows[sel - 1], a = r.a, val = draft[sel] != null ? draft[sel] : S.ans[sel] ? S.ans[sel].t : "";
    $("#an-detail").innerHTML =
      "<p class='sk-k'>Question " + r.n + " of " + N + (r.done ? " · " + (a ? "answered" : "marked as sent") : "") + "</p><h3>" + esc(r.t) + "</h3>" +
      "<div class='sk-stats'><div><b>" + (r.gap ? A.short(r.gap) : "–") + "</b><span>" + (r.gap ? "of the estimate range, on " + plural(r.lines, "cost line") : "no cost line waits on it") + "</span></div>" +
        "<div><b>" + (r.pts || "–") + "</b><span>" + (r.pts ? "agreements, on " + plural(r.zs.length, "system") : "no single system waits on it") + "</span></div>" +
        "<div><b>" + (r.subs.length || "–") + "</b><span>" + (r.subs.length ? (r.subs.length === 1 ? "submission" : "submissions") + " to the authorities" : "no submission waits on it") + "</span></div></div>" +
      "<h4>What it settles</h4><p class='sk-keep'>" + esc(K.use[r.n] || "") + "</p>" +
      "<h4>A good answer</h4><p class='sk-keep'>" + esc(K.hint[r.n] || "") + "</p>" +
      "<label class='an-lab' for='an-text'>Your answer</label>" +
      "<textarea id='an-text' rows='5' maxlength='1500' placeholder='Type what you know today. Part of an answer is useful.'>" + esc(val) + "</textarea>" +
      "<div class='an-act'><button type='button' class='btn' id='an-save'>" + (a ? "Save the change" : "Save answer") + "</button>" +
        (a || r.done ? "<button type='button' class='linkbtn' id='an-clear'>" + (a ? "Remove this answer" : "Mark as open again") + "</button>" : "") +
        (r.n < N ? "<button type='button' class='linkbtn' data-q='" + (r.n + 1) + "'>Next question ›</button>" : "") + "</div>" +
      "<p class='an-said' id='an-said' aria-live='polite'>" + said + "</p>" +
      (r.zs.length ? "<h4>Systems that wait on it</h4><div class='sk-chips'>" + r.zs.map(function (z) { return "<button type='button' data-map='" + z.id + "'>" + esc(z.name) + "</button>"; }).join("") + "</div>" : "") +
      (r.subs.length ? "<h4>Submissions that wait on it</h4><div class='sk-chips'>" + r.subs.map(function (it) { return "<button type='button' data-item='" + it.id + "'>" + it.a + ": " + esc(it.n) + "</button>"; }).join("") + "</div>" : "");
    said = "";
  }

  /* ---------- sending the set ---------- */
  function sendBuild() {
    $("#an-send").innerHTML = "<h3>Send your answers to CVC Engineers</h3>" +
      "<p class='sub'>Send them from your own company mailbox. That puts the answers on record as your company's, with your name and the date. Drawings and data sheets go as attachments to the same email.</p>" +
      "<div class='an-who'><div><label for='an-name'>Your name</label><input id='an-name' type='text' maxlength='40' autocomplete='name'></div>" +
        "<div><label for='an-email'>Company email</label><input id='an-email' type='email' maxlength='80' autocomplete='email' placeholder='name@yourcompany.com'></div></div>" +
      "<p class='an-warn' id='an-warn' hidden>This looks like a personal address. A company address puts the answers on record as your company's.</p>" +
      "<div class='an-act'><button type='button' class='btn' id='an-mail'>Email my answers</button><button type='button' class='btn ghost' id='an-file'>Download as a file</button><button type='button' class='linkbtn' id='an-copy'>Copy the text</button></div>" +
      "<p class='an-said' id='an-sent' aria-live='polite'></p>";
    $("#an-name").value = S.who.name || ""; $("#an-email").value = S.who.email || "";
    $("#an-name").addEventListener("input", function () { S.who.name = this.value.trim().slice(0, 40); A.save(); });
    $("#an-email").addEventListener("input", function () { S.who.email = this.value.trim().slice(0, 80); warn(); A.save(); });
    $("#an-mail").onclick = mail; $("#an-file").onclick = function () { if (ready()) { file(); tell("The file is in your downloads. Attach it to an email to us."); } };
    $("#an-copy").onclick = function () { if (!ready()) return; copy(text()); tell("Copied. Paste it into an email to us."); };
    built = true; warn();
  }
  function warn() { $("#an-warn").hidden = !/@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|qq|163|126|proton|protonmail)\./i.test(S.who.email || ""); }
  function tell(t) { $("#an-sent").textContent = t; }
  function need(el) { el.focus(); el.classList.add("need"); setTimeout(function () { el.classList.remove("need"); }, 1100); }
  function have(n) { return S.asks[n] && S.ans[n] ? S.ans[n] : null; }
  function ready() {
    if (!P.asks.some(function (q, i) { return have(i + 1); })) { tell("Save at least one answer first."); return false; }
    if (!(S.who.name || "").trim()) { need($("#an-name")); tell("Add your name, so the answers carry it."); return false; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.who.email || "")) { need($("#an-email")); tell("Add your company email, so the answers carry it."); return false; }
    return true;
  }
  function text() {
    var open = [], L = [P.meta.name + ": answers to the open questions", "From: " + S.who.name + " <" + S.who.email + ">", "Written: " + when(Date.now()) + " (Singapore time)", ""];
    P.asks.forEach(function (q, i) {
      var n = i + 1, a = have(n);
      if (!a) { open.push(n); return; }
      L.push(n + ". " + q); L.push("Answer (" + when(a.at) + (a.by ? ", " + a.by : "") + "): " + a.t); L.push("");
    });
    L.push(open.length ? "Not yet answered: " + open.join(", ") + "." : "All " + N + " questions are answered.");
    L.push(""); L.push("Written on the project platform: " + location.origin + location.pathname);
    return L.join("\r\n");
  }
  function stamp() { S.sent = Date.now(); A.save(); orders(model()); }
  function file() {
    var d = new Date(), name = "Seletar-7C-7D-answers-" + d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + ".txt";
    var a = document.createElement("a"), url = URL.createObjectURL(new Blob(["﻿" + text()], { type: "text/plain;charset=utf-8" }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); stamp();
  }
  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); return; }
    var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove();
  }
  function mail() {
    if (!ready()) return;
    var subj = P.meta.name + ": answers to the open questions", body = text(), head = "mailto:" + encodeURIComponent(K.to || "") + "?subject=" + encodeURIComponent(subj) + "&body=";
    if ((head + encodeURIComponent(body)).length > 1900) {   /* too long for some mail programs to open: send the file instead */
      file(); body = "My answers to the open questions are in the attached file.\r\n\r\n" + S.who.name;
      tell("Your answers are long, so they were saved as a file. Attach it to the email that has just opened" + (K.to ? "." : ", and address it to your contact at CVC Engineers."));
    } else tell("Your mail program has opened with the answers in it." + (K.to ? " Press send there." : " Address it to your contact at CVC Engineers, or paste it into a reply to our last email."));
    stamp(); location.href = head + encodeURIComponent(body);
  }

  /* ---------- saving one answer ---------- */
  function save() {
    var el = $("#an-text"), t = el.value.replace(/\r\n/g, "\n").trim().slice(0, 1500), r, M;
    if (t.length < 2) { need(el); return; }
    S.ans[sel] = { t: t, by: (S.who.name || "").trim(), at: Date.now() }; delete draft[sel];
    if (shared()) A.room.post({ role: "client", name: S.ans[sel].by, kind: "update", text: roomText(sel, t) });
    M = model(); r = M.rows[sel - 1];
    said = "Saved" + (shared() ? " and shown in the shared room" : " on this device") + "." + (waits(r) ? " " + waits(r).replace(/^./, function (c) { return c.toUpperCase(); }) + " no longer " + (/ and |,/.test(waits(r)) || r.pts > 1 || r.subs.length > 1 ? "wait" : "waits") + " on you for this." : "") +
      (shared() && t.length > ROOM_MAX - (PRE + sel + ": ").length ? " The room shows the first part; the email carries all of it." : "");
    A.tick(sel, true);
  }
  function clear() { delete S.ans[sel]; delete draft[sel]; said = "Open again."; A.tick(sel, false); }
  function pick(n, scroll) {
    sel = Math.max(1, Math.min(N, +n || 1)); paint();
    if (scroll === false) return;
    var d = $("#an-detail"), sc = box.querySelector(".cp-scroll"), r = d.getBoundingClientRect(), s = sc.getBoundingClientRect();
    if (r.top > s.bottom - 200 || r.top < s.top - 40) sc.scrollTop += r.top - s.top - 12;
  }

  /* ---------- answers that arrive through the shared room ---------- */
  var RX = /^Answer to question (\d{1,2}): ([\s\S]+)$/;
  function sync() {
    if (!shared()) return;
    var last = {}, changed = false;
    A.room.all().forEach(function (p) {
      var m = RX.exec(p.text || ""); if (!m || p.role !== "client") return;
      var n = +m[1]; if (n < 1 || n > N) return;
      if (!last[n] || last[n].t < p.t) last[n] = { t: p.t, text: m[2], by: p.name || "" };
    });
    Object.keys(last).forEach(function (n) {
      var r = last[n], a = S.ans[n];
      if (a && (roomText(n, a.t) === PRE + n + ": " + r.text || a.at >= r.t)) return;   /* it is our own, or ours is newer */
      S.ans[n] = { t: r.text, by: r.by, at: r.t, room: 1 }; S.asks[n] = 1; changed = true;
    });
    if (changed) A.emit("asks");
  }

  function paint(keep) {
    var M = model(); if (!built) sendBuild();
    orders(M); list(M); if (!keep) detail(M);
  }
  box.addEventListener("click", function (e) {
    var t = e.target, x;
    if (t.id === "an-save") { save(); return; }
    if (t.id === "an-clear") { clear(); return; }
    if ((x = t.closest("[data-q]"))) { pick(x.dataset.q); if (x.classList.contains("linkbtn")) { var ta = $("#an-text"); if (ta && window.innerWidth >= 900) ta.focus(); } return; }
    if ((x = t.closest("[data-map]"))) { A.go("command", { zone: x.dataset.map }); return; }
    if ((x = t.closest("[data-item]"))) { A.go("approvals", { item: x.dataset.item }); }
  });
  box.addEventListener("input", function (e) { if (e.target.id === "an-text") draft[sel] = e.target.value; });
  box.addEventListener("keydown", function (e) { if (e.target.id === "an-text" && e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); });

  A.on(function (what) {
    if (!A.mods.answers.on || what === "market") return;
    var typing = document.activeElement && document.activeElement.id === "an-text" && what !== "asks";
    paint(typing);
  });
  if (A.room && A.room.on) A.room.on(sync);
  A.mods.answers = { on: false, show: function (arg) { if (arg && arg.q) sel = Math.max(1, Math.min(N, +arg.q)); else if (!S.ans[sel] && S.asks[sel]) { var M = model(); if (M.next) sel = M.next.n; } paint(); } };
  sync();
})();
