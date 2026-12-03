/* 3D picture of the two units. Simplified from the draft layout, not to scale. */
(function () {
  "use strict";
  var App = window.App, canvas = document.getElementById("scene"), host = document.getElementById("view3d"), pinsEl = document.getElementById("pins");
  if (!window.THREE || !canvas) return;
  var T = THREE, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
  catch (e) { document.querySelector("#viewseg [data-v=dwg]").click(); document.getElementById("viewseg").hidden = true; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(32, 1, 1, 600);
  var OX = -17, OZ = -25;                       /* shift so the plant sits on the origin */
  var root = new T.Group(); root.position.set(OX, 0, OZ); scene.add(root);

  scene.add(new T.HemisphereLight(0xffffff, 0xd8d8e0, 0.95));
  var sun = new T.DirectionalLight(0xffffff, 0.75); sun.position.set(-40, 70, -30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.far = 200; sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
  scene.add(sun);

  var mat = function (c, o) { return new T.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.02, transparent: o != null, opacity: o == null ? 1 : o }); };
  var box = function (w, h, d, m) { var g = new T.Mesh(new T.BoxGeometry(w, h, d), m); g.castShadow = true; g.receiveShadow = true; return g; };
  var put = function (m, x, y, z, parent) { m.position.set(x, y, z); (parent || root).add(m); return m; };

  /* ground */
  var ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: 0.13 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.31; ground.receiveShadow = true; scene.add(ground);
  put(box(60, 0.3, 62, mat(0xe3e4e8)), 17, -0.15, 24.5);                      /* site plate */
  put(box(11, 0.06, 46, mat(0xd7d8dd)), -5.8, 0.03, 23);                      /* side yard */
  put(box(54, 0.06, 6.5, mat(0xd7d8dd)), 16, 0.03, 49.6);                     /* rear yard */
  put(box(21, 0.2, 46, mat(0xffffff)), 10.5, 0.1, 23);                        /* 7D floor */
  put(box(21, 0.2, 46, mat(0xfafafc)), 31.5, 0.1, 23);                        /* 7C floor */

  /* building shells */
  var glass = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.2, depthWrite: false, side: T.DoubleSide });
  var edge = new T.LineBasicMaterial({ color: 0x8e8e93, transparent: true, opacity: 0.7 });
  [10.5, 31.5].forEach(function (cx) {
    var g = new T.BoxGeometry(21, 11.85, 46);
    put(new T.Mesh(g, glass), cx, 6.1, 23);
    put(new T.LineSegments(new T.EdgesGeometry(g), edge), cx, 6.1, 23);
  });
  put(box(0.25, 6, 46, mat(0xc7c7cc, 0.55)), 21, 3.2, 23);                     /* party wall */
  /* upper floor strip at the front, to read as a two-storey building */
  [10.5, 31.5].forEach(function (cx) { put(box(21, 0.25, 12, mat(0xffffff, 0.5)), cx, 6, 6); });

  /* unit name plates on the ground in front */
  function plate(text, x) {
    var c = document.createElement("canvas"); c.width = 512; c.height = 160; var g = c.getContext("2d");
    g.fillStyle = "#1d1d1f"; g.font = "700 120px -apple-system, Inter, Segoe UI, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 84);
    var m = new T.Mesh(new T.PlaneGeometry(9, 2.8), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.8 }));
    m.rotation.x = -Math.PI / 2; put(m, x, 0.08, -3.2);
  }
  plate("7D", 10.5); plate("7C", 31.5);

  /* zones */
  var groups = {}, pickables = [];
  App.zones.forEach(function (z) {
    var col = new T.Color(App.cats[z.cat].color), g = new T.Group(), m = function () { return mat(col); };
    if (z.shape === "cyl") {
      var c = new T.Mesh(new T.CylinderGeometry(z.w / 2, z.w / 2, z.h, 32), m()); c.castShadow = true; put(c, z.x, z.h / 2 + 0.45, z.z, g);
      put(box(z.w + 1.6, 0.45, z.d + 1.6, mat(0xbfc0c6)), z.x, 0.22, z.z, g);
    } else if (z.shape === "plant") {
      var x0 = z.x - z.w / 2;
      var tank = new T.Mesh(new T.CylinderGeometry(1, 1, 5.5, 24), m()); tank.rotation.z = Math.PI / 2; tank.castShadow = true; put(tank, x0 + 3.2, 1.4, z.z, g);
      var tower = new T.Mesh(new T.CylinderGeometry(1.3, 1.5, 3.2, 24), m()); tower.castShadow = true; put(tower, x0 + 11, 1.6, z.z, g);
      put(box(2.6, 1.3, 1.6, m()), x0 + 14.5, 0.65, z.z, g);
      var t2 = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 2.2, 24), m()); t2.castShadow = true; put(t2, x0 + 17.6, 1.1, z.z, g);
      put(box(1.4, 1.5, 1.4, m()), x0 + 20, 0.75, z.z, g); put(box(1.4, 1.5, 1.4, m()), x0 + 21.8, 0.75, z.z, g);
    } else if (z.shape === "pair") {
      put(box(z.w, z.h, z.d, m()), z.x, z.h / 2 + 0.2, z.z, g); put(box(z.w, z.h, z.d, m()), 42 - z.x, z.h / 2 + 0.2, z.z - 8, g);
    } else {
      put(box(z.w, z.h, z.d, m()), z.x, z.h / 2 + 0.2, z.z, g);
    }
    g.userData = { id: z.id, top: new T.Vector3(z.x, z.h + (z.shape === "cyl" ? 1.6 : 1.2), z.z), size: Math.max(z.w, z.d) };
    g.traverse(function (o) { if (o.isMesh) { o.userData.id = z.id; o.userData.base = o.material.color.clone(); pickables.push(o); } });
    root.add(g); groups[z.id] = g;

    var b = document.createElement("button"); b.type = "button"; b.className = "pin"; b.textContent = z.n; b.dataset.id = z.id;
    b.style.background = App.cats[z.cat].color; b.setAttribute("aria-label", z.name);
    b.onclick = function () { App.select(z.id, "3d"); };
    pinsEl.appendChild(b); g.userData.pin = b;
  });
  App.syncPins();

  /* camera + controls */
  var controls = new T.OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 30; controls.maxDistance = 170; controls.maxPolarAngle = Math.PI * 0.46; controls.minPolarAngle = 0.25;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.55;
  var home = { pos: new T.Vector3(-62, 58, -72), tgt: new T.Vector3(2, 2, 2) };
  camera.position.copy(home.pos); controls.target.copy(home.tgt);
  var goal = null, touched = false;
  var stop = function () { touched = true; controls.autoRotate = false; goal = null; document.getElementById("hint").style.opacity = 0; };
  canvas.addEventListener("pointerdown", stop); canvas.addEventListener("wheel", stop, { passive: true });

  function paint() {
    var sel = App.selected();
    Object.keys(groups).forEach(function (id) {
      var g = groups[id], z = App.zones.filter(function (q) { return q.id === id; })[0], hid = App.isHidden(z), on = id === sel;
      g.visible = !hid;
      g.traverse(function (o) {
        if (!o.isMesh || !o.userData.base) return;
        o.material.color.copy(o.userData.base); if (!on) o.material.color.lerp(new T.Color(0xffffff), 0.3);
        o.material.emissive = on ? o.userData.base.clone().multiplyScalar(0.25) : new T.Color(0);
      });
      g.userData.pin.classList.toggle("dim", !on && false);
    });
  }
  function flyTo(id) {
    var g = groups[id]; if (!g) return;
    var t = g.userData.top.clone().add(root.position); t.y = 2;
    var dir = camera.position.clone().sub(controls.target).normalize(); dir.y = Math.max(dir.y, 0.55); dir.normalize();
    goal = { tgt: t, pos: t.clone().add(dir.multiplyScalar(78 + g.userData.size * 1.2)) };
    controls.autoRotate = false;
  }
  App.onSelect(function (id, from) { paint(); if (from !== "init") flyTo(id); });
  App.onFilter = paint; paint();

  /* picking */
  var ray = new T.Raycaster(), mouse = new T.Vector2(), down = null;
  canvas.addEventListener("pointerdown", function (e) { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", function (e) {
    if (!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) return;
    var r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, camera);
    var hit = ray.intersectObjects(pickables.filter(function (o) { return o.parent.visible; }))[0];
    if (hit) App.select(hit.object.userData.id, "3d");
  });

  function resize() {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < 700 ? 44 : 32; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize); resize();

  var v = new T.Vector3(), visible = true;
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(host);
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || host.hidden) return;
    if (goal) {
      camera.position.lerp(goal.pos, 0.07); controls.target.lerp(goal.tgt, 0.07);
      if (camera.position.distanceTo(goal.pos) < 0.3) goal = null;
    }
    controls.update(); renderer.render(scene, camera);
    var w = host.clientWidth, h = host.clientHeight;
    Object.keys(groups).forEach(function (id) {
      var g = groups[id], p = g.userData.pin; if (p.hidden) return;
      v.copy(g.userData.top).add(root.position).project(camera);
      p.style.translate = ((v.x + 1) / 2 * w).toFixed(1) + "px " + ((1 - v.y) / 2 * h).toFixed(1) + "px";
      p.style.display = v.z > 1 ? "none" : "";
    });
  }
  frame();
})();
