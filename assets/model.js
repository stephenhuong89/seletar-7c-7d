/* Model kit: the equipment named on the layout, built from simple solids and placed where the drawing shows it.
   Positions are in pixels of the layout drawing (about 25.7 px to the metre). Heights are in metres.
   Shapes and heights are indicative: they show what kind of equipment stands where, not a vendor's dimensions.
   Each solid: { z: system id, g: [x, y, w, h] or { c: [x, y], r }, b: bottom, t: top, c: tone }.
   tone: a number shades the system's colour (minus = darker, plus = lighter); a letter picks a neutral
   (n steel, k dark, s stone, c concrete, w water). */
(function () {
  "use strict";
  var out = [], Z = null, PX = 25.7;
  function box(x, y, w, h, b, t, c) { out.push({ z: Z, g: [x, y, w, h], b: b, t: t, c: c || 0 }); }
  function cyl(x, y, r, b, t, c) { out.push({ z: Z, g: { c: [x, y], r: r }, b: b, t: t, c: c || 0 }); }
  function ring(x, y, w, h, th, b, t, c) { box(x, y, w, th, b, t, c); box(x, y + h - th, w, th, b, t, c); box(x, y + th, th, h - 2 * th, b, t, c); box(x + w - th, y + th, th, h - 2 * th, b, t, c); }
  /* a room: four walls cut off at waist height so you can look in. door = [side n/s/e/w, offset along that wall, width] */
  var CUT = 1.15;
  function room(x, y, w, h, th, ht, c, door) {
    var d = door || [], s = d[0], o = d[1], dw = d[2]; ht = CUT;
    function wallH(yy, on) { if (on) { box(x, yy, o, th, 0, ht, c); box(x + o + dw, yy, w - o - dw, th, 0, ht, c); } else box(x, yy, w, th, 0, ht, c); }
    function wallV(xx, on) { if (on) { box(xx, y + th, th, o - th, 0, ht, c); box(xx, y + o + dw, th, h - o - dw - th, 0, ht, c); } else box(xx, y + th, th, h - 2 * th, 0, ht, c); }
    wallH(y, s === "n"); wallH(y + h - th, s === "s"); wallV(x, s === "w"); wallV(x + w - th, s === "e");
  }
  function dome(x, y, r, z, c) { var m = r / PX; cyl(x, y, r * .92, z, z + m * .24, c); cyl(x, y, r * .72, z + m * .24, z + m * .42, c); cyl(x, y, r * .42, z + m * .42, z + m * .52, c); }
  function tank(x, y, r, h, c, z0) { z0 = z0 || 0; var m = r / PX; cyl(x, y, r * .78, z0, z0 + .32, "k"); cyl(x, y, r, z0 + .32, h - m * .5, c); dome(x, y, r, h - m * .5, c); }
  /* a cylinder lying on its side, built from slabs. axis "x" or "y"; x, y = where it starts; R in pixels; zc = height of its centre line */
  function hcyl(axis, x, y, len, R, zc, c, n) {
    n = n || 9; var m = R / PX, k, z0, z1, hw;
    for (k = 0; k < n; k++) {
      z0 = zc - m + 2 * m * k / n; z1 = zc - m + 2 * m * (k + 1) / n; hw = R * Math.sqrt(Math.max(0, 1 - Math.pow(((z0 + z1) / 2 - zc) / m, 2)));
      if (axis === "y") box(x - hw, y, 2 * hw, len, z0, z1, c); else box(x, y - hw, len, 2 * hw, z0, z1, c);
    }
  }
  function fence(x, y, w, h, ht) {
    var i, n = Math.max(1, Math.round(w / 55)), m = Math.max(1, Math.round(h / 55));
    for (i = 0; i <= n; i++) { box(x + (w - 2) * i / n, y, 2, 2, 0, ht, "n"); box(x + (w - 2) * i / n, y + h - 2, 2, 2, 0, ht, "n"); }
    for (i = 1; i < m; i++) { box(x, y + (h - 2) * i / m, 2, 2, 0, ht, "n"); box(x + w - 2, y + (h - 2) * i / m, 2, 2, 0, ht, "n"); }
    ring(x, y, w, h, 1.5, ht - .1, ht, "n"); ring(x, y, w, h, 1.5, ht * .5 - .05, ht * .5 + .05, "n");
  }
  function otank(x, y, w, h, ht, liq) { ring(x, y, w, h, 2.5, 0, ht, 0); box(x + 2.5, y + 2.5, w - 5, h - 5, 0, ht - .16, liq || "w"); }
  function legs(x, y, w, h, ht) { [[x, y], [x + w - 3, y], [x, y + h - 3], [x + w - 3, y + h - 3]].forEach(function (p) { box(p[0], p[1], 3, 3, 0, ht, "k"); }); }
  function collector(x, y, r, h) { cyl(x, y, r, 0, h, "n"); cyl(x, y, r * .66, h, h + .32, "k"); }
  var i, j;

  /* 1. liquid argon tank, vaporiser, plinth and 2 m fence */
  Z = "argon";
  box(55, 228, 110, 72, 0, .25, "c");
  tank(97, 262, 25, 5.5, 0, .25);
  for (i = 0; i < 6; i++) box(129 + i * 5.4, 238, 2.6, 34, .25, 2.7, "n");
  box(127, 252, 34, 3, 1.2, 1.4, "n");
  fence(55, 228, 110, 72, 2.25);

  /* 2. gas cylinder store: pallets of cylinders behind the 2 m fire wall */
  Z = "cyl";
  box(136, 300, 4.5, 580, 0, 2, "c");
  [0, .28, -.22, .42].forEach(function (tone, g) {
    [0, 1].forEach(function (k) {
      var y = 345 + (g * 2 + k) * 68;
      box(83, y - 16, 34, 32, 0, .14, "k");
      for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) cyl(90 + i * 10, y - 10 + j * 10, 4.3, .14, 1.62, tone);
      box(130.5, y - 8, 5, 16, .9, 1.6, "n");
    });
  });
  fence(68, 300, 66, 580, 2);

  /* 3. rear yard: cooling unit, furnace argon tank, cooling tower, pump set, air receiver, two compressors */
  Z = "rear";
  box(82, 1312, 156, 71, 0, .2, "c"); box(86, 1316, 148, 63, .2, 2.3, 0);
  for (i = 0; i < 3; i++) { cyl(112 + i * 48, 1347, 19, 2.3, 2.72, "k"); cyl(112 + i * 48, 1347, 6, 2.72, 2.86, "n"); }
  tank(317, 1343, 22, 2.7, .2);
  cyl(372, 1348, 28, 0, 2.5, 0); cyl(372, 1348, 29.5, .8, 1.5, -.4); cyl(372, 1348, 18, 2.5, 3.4, "k"); cyl(372, 1348, 5, 3.4, 3.52, "n");
  box(412, 1322, 98, 42, 0, .18, "c");
  for (i = 0; i < 2; i++) { box(418 + i * 46, 1329, 24, 12, .18, .82, -.25); cyl(450 + i * 46, 1335, 8, .18, .95, 0); cyl(450 + i * 46, 1335, 3, .95, 1.5, "n"); }
  box(446, 1350, 56, 5, 1.3, 1.5, "n");
  tank(552, 1345, 32, 3.3, .15);
  [595, 637].forEach(function (x) { box(x, 1330, 34, 26, 0, 1.5, 0); cyl(x + 17, 1343, 9, 1.5, 1.62, "k"); });

  /* 4. waterjet containment: bund, water, duty and standby pumps, settling tank */
  Z = "wjc";
  ring(845, 1300, 165, 90, 4, 0, .62, "c"); box(849, 1304, 157, 82, 0, .3, "w");
  box(932, 1312, 62, 44, .3, 1.35, 0);
  [872, 896].forEach(function (x) { cyl(x, 1345, 7, .3, 1.05, "n"); cyl(x, 1345, 5, 1.05, 1.5, -.25); });
  box(866, 1362, 38, 4, .85, 1, "n");

  /* 5. vacuum furnace: chamber on saddles, door, rear blower, pumps, control cabinets, loading cart */
  Z = "furnace";
  box(693, 1070, 68, 9, 0, .62, "k"); box(693, 1146, 68, 9, 0, .62, "k");
  hcyl("y", 727, 1058, 110, 42, 2, 0, 17);
  hcyl("y", 727, 1168, 7, 46, 2, -.3, 17);
  hcyl("y", 727, 1175, 5, 28, 2, .3, 7);
  box(700, 1032, 54, 26, .5, 3.1, -.2); cyl(727, 1045, 13, 3.1, 3.62, "n");
  cyl(676, 1100, 12, 0, 2.3, "n"); cyl(676, 1100, 15, 2.3, 2.5, "k");
  box(658, 1128, 32, 22, 0, .8, -.3);
  box(742, 1188, 58, 72, 0, 2.2, -.15); box(740.5, 1196, 2, 56, 1.25, 1.75, "k");
  box(700, 1192, 34, 62, .35, .9, "n"); legs(700, 1192, 34, 62, .35);

  /* 6. thermal spray: booth with turntable and robot, exhaust riser, dust collector, chiller */
  Z = "spray";
  room(440, 1085, 140, 150, 3, 3, -.12, ["s", 86, 34]);
  cyl(513, 1160, 22, 0, .85, "n"); cyl(513, 1160, 10, .85, 1.55, .35);
  cyl(470, 1118, 9, 0, .55, "k"); box(466, 1114, 8, 8, .55, 1.75, .3); box(474, 1115, 30, 6, 1.52, 1.75, .3); box(500, 1121, 6, 8, 1.2, 1.52, "k");
  box(571, 1100, 6, 60, .4, 2.6, "n");
  box(584, 1108, 16, 16, 0, 7.6, "n");
  box(446, 1055, 56, 26, 1.1, 3.3, 0); legs(446, 1055, 56, 26, 1.1); cyl(474, 1068, 9, .4, 1.1, -.25);
  box(448, 1242, 30, 10, 0, 1.7, "n");
  box(584, 1193, 23, 64, 0, 1.9, .15); cyl(595.5, 1210, 8, 1.9, 2.02, "k"); cyl(595.5, 1240, 8, 1.9, 2.02, "k");

  /* 7. cleaning, two blasting cabinets and shot blast, each with its dust collector */
  Z = "blast";
  box(476, 706, 48, 44, 0, 1, 0); box(476, 706, 48, 9, 1, 1.9, -.2); box(530, 710, 26, 36, 0, 1.2, "n");
  [438, 496].forEach(function (x) { legs(x, 822, 46, 34, .8); box(x, 822, 46, 34, .8, 1.85, 0); box(x + 8, 830, 30, 18, .3, .8, -.3); box(x + 6, 825, 34, 12, 1.85, 2.25, .25); });
  collector(556, 866, 11, 2.4);
  box(438, 930, 62, 54, 0, 2.3, 0); box(502, 936, 16, 22, 0, 3.6, -.2); collector(546, 958, 12, 2.6);

  /* 8. benching rooms with a weld bay, one in each unit */
  Z = "weld";
  [[420, 1], [1148, -1]].forEach(function (r) {
    var x = r[0], f = r[1], X = function (o, w) { return f > 0 ? x + o : x + 145 - o - w; };
    room(x, 380, 145, 140, 3, 2.8, -.1, ["s", f > 0 ? 96 : 23, 26]);
    box(X(8, 16), 392, 16, 46, 0, .9, "n"); box(X(8, 16), 446, 16, 46, 0, .9, "n");
    box(X(52, 42), 396, 42, 22, 0, .85, "k"); box(X(104, 18), 392, 18, 14, 0, 1, .3);
    cyl(X(98, 6) + 3, 432, 3, 0, 2.3, "n"); box(X(64, 36), 430, 36, 4, 2.15, 2.3, "n");
    box(X(40, 2), 470, 2, 46, 0, 1.9, -.4);
  });
  collector(286, 505, 12, 2.6);

  /* 9. four vertical lathes and two milling machines with granite tables */
  Z = "vtl";
  function lathe(p) {
    var x = p[0], y = p[1], w = p[2], h = p[3], cx = x + w / 2, cy = y + h * .58, r = Math.min(w, h) * .26;
    box(x + w * .14, y + h * .2, w * .72, h * .7, 0, .7, -.25);
    cyl(cx, cy, r, .7, 1, "n"); cyl(cx, cy, r * .52, 1, 1.4, .35);
    box(x + w * .22, y + h * .05, w * .56, h * .17, 0, 3.1, 0);
    box(x + w * .15, y + h * .22, w * .7, h * .07, 2.2, 2.62, .2);
    box(cx - 5, y + h * .29, 10, h * .12, 1.5, 2.62, "n");
    box(x + w * .9, y + h * .62, w * .08, h * .12, 0, 1.6, "n");
    box(x + 2, y + h * .5, w * .1, h * .3, 0, .9, "k");
  }
  function mill(p) {
    var x = p[0], y = p[1], w = p[2], h = p[3], cx = x + w / 2;
    box(x + w * .2, y + h * .25, w * .6, h * .55, 0, .75, -.25);
    box(x + w * .26, y + h * .32, w * .48, h * .4, .75, .98, "s");
    box(x + w * .11, y + h * .42, w * .08, h * .16, 0, 2.7, 0); box(x + w * .81, y + h * .42, w * .08, h * .16, 0, 2.7, 0);
    box(x + w * .11, y + h * .44, w * .78, h * .12, 2.7, 3.15, 0);
    box(cx - 7, y + h * .56, 14, h * .1, 1.45, 2.7, "n");
    cyl(x + w * .92, y + h * .2, w * .06, 0, 2, "n");
    box(x + w * .03, y + h * .76, w * .1, h * .1, 0, 1.6, "n"); box(x + w * .04, y + h * .1, w * .13, h * .14, 0, .8, "k");
  }
  [[420, 575, 140, 115], [690, 715, 140, 120], [878, 595, 122, 105], [878, 715, 122, 120]].forEach(lathe);
  [[690, 840, 140, 120], [865, 840, 135, 120]].forEach(mill);

  /* 10. waterjet: catcher tank, gantry, pump, abrasive hopper, console */
  Z = "wj";
  box(900, 1085, 92, 112, 0, .9, -.2); box(904, 1089, 84, 104, .9, .96, "w");
  box(894, 1082, 5, 118, 0, 1.2, "n"); box(993, 1082, 5, 118, 0, 1.2, "n");
  box(894, 1130, 104, 9, 1.2, 1.52, 0); box(940, 1139, 8, 6, 1, 1.52, "k");
  box(1001, 1090, 22, 50, 0, 1.5, .2);
  cyl(1011, 1172, 8, .7, 1.9, "n"); cyl(1011, 1172, 3, 0, .7, "k");
  box(905, 1212, 24, 10, 0, 1.5, "n");

  /* 11. FPI line: two dark inspection booths, developer spray, penetrant booth, tanks, wash booth, water tanks, fume hood, oven */
  Z = "fpi";
  room(1006, 158, 56, 56, 2.5, 2.2, -.4, ["w", 16, 22]); box(1034, 170, 22, 32, 0, .9, "k");
  room(1006, 218, 56, 60, 2.5, 2.2, -.4, ["w", 18, 22]); box(1034, 232, 22, 32, 0, .9, "k");
  room(1006, 286, 56, 60, 2.5, 2.2, 0, ["w", 18, 24]); box(1036, 300, 20, 32, 0, .9, "n");
  room(1006, 359, 56, 51, 2.5, 2.2, 0, ["w", 14, 24]); otank(1030, 368, 26, 34, .95, .3);
  otank(1008, 419, 52, 28, 1, .3); otank(1008, 451, 52, 28, 1, "w");
  room(1006, 496, 56, 60, 2.5, 2.2, 0, ["w", 18, 24]); box(1012, 502, 44, 48, 0, .2, "n");
  box(1030, 103, 18, 42, 0, 1.8, .2);
  box(966, 102, 50, 46, .62, .86, "n"); legs(966, 102, 50, 46, .62);
  otank(860, 299, 62, 43, 1, "w"); otank(860, 346, 62, 22, 1, "w"); otank(860, 372, 62, 43, 1, "w");
  box(860, 419, 62, 43, 0, .9, "n"); box(860, 419, 8, 43, .9, 2.3, -.2); box(868, 419, 54, 43, 1.9, 2.3, -.2);
  box(860, 466, 62, 32, 0, 1.9, .2); cyl(891, 482, 4, 1.9, 3.2, "n");

  /* 12. CMM room: sealed room, measuring machine on a granite table, operator's desk */
  Z = "cmm";
  room(1147, 99, 110, 230, 3, 3, -.1, ["s", 14, 26]);
  box(1168, 140, 60, 84, 0, .6, "k"); box(1166, 138, 64, 88, .6, .86, "s");
  box(1169, 176, 6, 9, .86, 2.05, 0); box(1221, 176, 6, 9, .86, 2.05, 0); box(1169, 176, 58, 9, 2.05, 2.36, 0);
  box(1194, 185, 7, 7, 1.3, 2.7, "n");
  box(1176, 262, 44, 18, 0, .75, "n"); box(1190, 266, 16, 3, .75, 1.2, "k");

  /* 13. switchrooms: switchboards, transformers and cable rooms, one set in each unit */
  Z = "pwr";
  function tx(x, y, w, h) {
    box(x, y, w, h, .15, 1.9, 0);
    for (i = 0; i < 6; i++) { box(x + 4 + i * (w - 10) / 5, y - 6, 2.4, 6, .4, 1.7, -.35); box(x + 4 + i * (w - 10) / 5, y + h, 2.4, 6, .4, 1.7, -.35); }
    for (i = 0; i < 3; i++) cyl(x + w * (.25 + i * .25), y + h / 2, 2.6, 1.9, 2.4, "s");
  }
  function board(x, y, n, step, w, d, vert) { for (i = 0; i < n; i++) box(vert ? x : x + i * step, vert ? y + i * step : y, vert ? d : w, vert ? w : d, 0, 2.2, i % 2 ? .12 : -.12); }
  room(330, 1050, 88, 222, 3, 3.4, -.1, ["n", 30, 26]); board(336, 1084, 9, 19, 17, 16, true); board(397, 1120, 5, 19, 17, 15, true);
  room(84, 1163, 148, 109, 3, 3.4, -.1); room(232, 1163, 98, 109, 3, 3.4, -.1);
  [1178, 1212, 1246].forEach(function (y) { box(92, y, 132, 8, .45, .6, "n"); });
  tx(256, 1196, 50, 40);
  room(1285, 828, 93, 242, 3, 3.4, -.1, ["s", 30, 26]); board(1291, 842, 10, 19, 17, 16, true); board(1357, 880, 6, 19, 17, 15, true);
  room(1378, 828, 109, 97, 3, 3.4, -.1); tx(1408, 858, 50, 38);
  room(1378, 925, 109, 145, 3, 3.4, -.1);
  [940, 985, 1030].forEach(function (y) { box(1386, y, 93, 8, .45, .6, "n"); });

  /* 14. vertical lift store: the tower and its access bay */
  Z = "vlm";
  box(1108, 1150, 82, 70, 0, 6, 0); box(1106, 1148, 86, 74, 6, 6.14, -.3);
  box(1116, 1220, 66, 26, 0, 2.3, .25); box(1124, 1245, 50, 2.5, .75, 1.5, "k");

  /* 15. inspection areas: surface tables, bench, cabinet */
  Z = "insp";
  room(437, 100, 111, 230, 3, 3, -.1, ["s", 60, 30]);
  [128, 186].forEach(function (y) { box(457, y, 34, 24, 0, .8, "k"); box(455, y - 2, 38, 28, .8, .92, "s"); });
  box(522, 120, 18, 96, 0, .9, "n"); box(450, 292, 42, 20, 0, 1.9, "n");

  /* 16. chemical stores: the yard store on a bund, and cabinets beside the FPI line */
  Z = "chem";
  ring(72, 952, 56, 101, 2.5, 0, .16, "c");
  box(77, 958, 46, 89, 0, 2.3, 0); box(74.5, 955.5, 51, 94, 2.3, 2.45, -.3); box(123, 976, 1.6, 52, .1, 2.1, "k");
  box(857, 192, 14, 28, 0, 1.8, .3); box(857, 223, 14, 28, 0, 1.8, .3);

  window.App.kit = out;
})();
