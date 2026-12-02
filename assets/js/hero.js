/* Art Skill Performance — hero scene.
   Real-time WebGL: the seal held in a field of gold dust, two slow rings,
   cinematic light (gold key, lacquer-red rim), fog for depth.
   Couture discipline: slow, quiet, 60fps. Falls back to the poster image
   for reduced-motion, weak devices, or any WebGL failure. */
(function () {
  var host = document.getElementById('hero');
  var canvas = document.getElementById('hero-canvas');
  var poster = document.getElementById('hero-poster');
  if (!host || !canvas) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return; // poster stands

  function fail() { /* poster stands; canvas stays hidden */ }

  function boot() {
    import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')
      .then(function (THREE) { try { start(THREE); } catch (e) { fail(); } })
      .catch(fail);
  }

  function start(THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fail(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(host.clientWidth, host.clientHeight, false);

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070605, 0.055);

    var camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(0, 0.15, 7.2);

    /* lights — gold key, red rim, low ambient */
    scene.add(new THREE.AmbientLight(0x2a2118, 1.4));
    var key = new THREE.PointLight(0xd4af6a, 60, 40); key.position.set(3.5, 2.5, 4.5); scene.add(key);
    var rim = new THREE.PointLight(0xc6182a, 26, 40); rim.position.set(-4.5, -1.5, 2.5); scene.add(rim);
    var top = new THREE.PointLight(0xfff2d8, 14, 40); top.position.set(0, 5, 3); scene.add(top);

    var group = new THREE.Group(); scene.add(group);

    /* the seal — texture plane, breathing */
    var sealMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.55, metalness: 0.25, alphaTest: 0.02 });
    var seal = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), sealMat);
    seal.position.z = 0.4; group.add(seal);
    new THREE.TextureLoader().load('assets/img/gei-monogram-seal-web.png', function (tex) {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      sealMat.map = tex; sealMat.needsUpdate = true;
    });

    /* two gold rings, slow counter-rotation */
    var ringMat = new THREE.MeshStandardMaterial({ color: 0xd4af6a, roughness: 0.28, metalness: 0.9, transparent: true, opacity: 0.85 });
    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.016, 12, 180), ringMat);
    ring1.rotation.x = Math.PI / 2.25; group.add(ring1);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.010, 12, 180), ringMat.clone());
    ring2.material.opacity = 0.5; ring2.rotation.x = Math.PI / 1.8; ring2.rotation.y = 0.4; group.add(ring2);

    /* gold dust — points drifting upward, wrapping */
    var COUNT = 650;
    var pos = new Float32Array(COUNT * 3);
    for (var i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 13;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 0.5;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xd4af6a, size: 0.035, transparent: true, opacity: 0.65,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    scene.add(dust);

    var running = true, visible = true;
    document.addEventListener('visibilitychange', function () { running = !document.hidden; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.02 }).observe(host);
    }
    window.addEventListener('resize', function () {
      var w = host.clientWidth, h = host.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    });

    var clock = new THREE.Clock();
    var shown = false;
    (function tick() {
      requestAnimationFrame(tick);
      if (!running || !visible) return;
      var t = clock.getElapsedTime();
      group.rotation.y = Math.sin(t * 0.07) * 0.16;
      group.rotation.x = Math.sin(t * 0.05) * 0.05;
      var b = 1 + Math.sin(t * 0.45) * 0.018;         /* breathing */
      seal.scale.set(b, b, 1);
      ring1.rotation.z = t * 0.045;
      ring2.rotation.z = -t * 0.03;
      var p = dust.geometry.attributes.position.array;
      for (var j = 0; j < COUNT; j++) {
        p[j * 3 + 1] += 0.0016 + (j % 5) * 0.00022;
        if (p[j * 3 + 1] > 4.2) p[j * 3 + 1] = -4.2;
      }
      dust.geometry.attributes.position.needsUpdate = true;
      camera.position.z = 7.2 + Math.sin(t * 0.11) * 0.22;  /* slow dolly */
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (!shown) { shown = true; canvas.classList.add('on'); if (poster) poster.classList.add('dim'); }
    })();
  }

  /* lazy: start only when the page has painted and the hero is near view */
  function whenReady() {
    if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 1800 });
    else setTimeout(boot, 350);
  }
  if (document.readyState === 'complete') whenReady();
  else window.addEventListener('load', whenReady);
})();
