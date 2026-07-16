/* ===================================================
   Bolly — Interactive 3D Shampoo Bottle
   Built with Three.js (procedural geometry, no external
   3D model files required).
   =================================================== */

(function () {
  "use strict";

  const wrap = document.getElementById("bottle-canvas-wrap");
  const canvas = document.getElementById("bottle-canvas");
  const dragHint = document.getElementById("dragHint");

  if (!wrap || !canvas || typeof THREE === "undefined") return;

  /* ---------------- Renderer / Scene / Camera ---------------- */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const CAMERA_TARGET_Y = 0.85;
  camera.position.set(0, CAMERA_TARGET_Y, 9.5);
  camera.lookAt(0, CAMERA_TARGET_Y, 0);

  /* ---------------- Lighting ---------------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9a9ff, 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(3, 5, 4);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xbba8ff, 0.6);
  fill.position.set(-4, 1, 2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 0.8);
  rim.position.set(-2, 3, -5);
  scene.add(rim);

  const under = new THREE.PointLight(0x8b7cf6, 0.5, 10);
  under.position.set(0, -2, 3);
  scene.add(under);

  /* ---------------- Label texture (canvas) ---------------- */
  function buildLabelTexture() {
    const w = 1600,
      h = 2048;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    // base gradient (bottle body colour)
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#9d8ff9");
    grad.addColorStop(0.45, "#7462ee");
    grad.addColorStop(1, "#4a3a9e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // soft vertical shading for cylindrical falloff (front bright / sides darker)
    const shade = ctx.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0.0, "rgba(20,15,50,0.55)");
    shade.addColorStop(0.22, "rgba(20,15,50,0.05)");
    shade.addColorStop(0.5, "rgba(255,255,255,0.10)");
    shade.addColorStop(0.78, "rgba(20,15,50,0.05)");
    shade.addColorStop(1.0, "rgba(20,15,50,0.55)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    // ---- front label content (centred around u = 0.5) ----
    const cx = w * 0.5;

    ctx.save();
    ctx.textAlign = "center";

    // small vertical eyebrow text, left of logo
    ctx.save();
    ctx.translate(cx - 330, h * 0.4);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "600 15px Manrope, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.textAlign = "left";
    ctx.letterSpacing = "2px";
    ctx.fillText("DERMATOLOGICALLY TESTED", 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(cx - 290, h * 0.4);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "700 20px Poppins, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.fillText("HAIRCARE", 0, 0);
    ctx.restore();

    // logo wordmark "bolly"
    ctx.font = "800 italic 190px Poppins, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText("bolly", cx + 40, h * 0.44);

    // divider line
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 230, h * 0.5);
    ctx.lineTo(cx + 230, h * 0.5);
    ctx.stroke();

    // product name
    ctx.font = "500 italic 92px Poppins, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Clarify", cx, h * 0.6);

    ctx.font = "400 44px Manrope, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillText("Shampoo", cx, h * 0.645);

    ctx.font = "400 22px Manrope, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText("Anti-Dandruff · Deep Cleanse", cx, h * 0.685);

    // volume, bottom right of front label
    ctx.textAlign = "right";
    ctx.font = "600 26px Manrope, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("300ml", cx + 300, h * 0.86);

    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------------- Bottle geometry (Lathe body) ---------------- */
  const bottle = new THREE.Group();

  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.92, 0.1),
    new THREE.Vector2(1.02, 0.35),
    new THREE.Vector2(1.06, 0.75),
    new THREE.Vector2(1.06, 1.55),
    new THREE.Vector2(1.02, 1.95),
    new THREE.Vector2(0.9, 2.15),
    new THREE.Vector2(0.58, 2.3),
    new THREE.Vector2(0.46, 2.36),
    new THREE.Vector2(0.44, 2.55),
    new THREE.Vector2(0.44, 2.62),
  ];

  const bodyGeo = new THREE.LatheGeometry(profile, 64);
  bodyGeo.computeVertexNormals();

  // remap V so texture wraps naturally over the whole height
  const labelTex = buildLabelTexture();
  labelTex.repeat.set(1, 1);
  labelTex.offset.set(0.75, 0); // rotate texture so front (u=0.5 design) faces camera (+Z)

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    roughness: 0.35,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
    reflectivity: 0.3,
  });

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = -1.25;
  bottle.add(bodyMesh);

  /* ---------------- Pump mechanism (white) ---------------- */
  const pumpMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3f2f7,
    roughness: 0.35,
    metalness: 0.05,
    clearcoat: 0.5,
  });

  const pump = new THREE.Group();

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.44, 0.22, 32),
    pumpMat,
  );
  collar.position.y = 1.45;
  pump.add(collar);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.5, 0.34, 32),
    pumpMat,
  );
  base.position.y = 1.73;
  pump.add(base);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.75, 20),
    pumpMat,
  );
  stem.position.y = 2.28;
  pump.add(stem);

  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 20), pumpMat);
  elbow.position.y = 2.63;
  pump.add(elbow);

  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 1.05, 20),
    pumpMat,
  );
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.02, 2.63, 0.42);
  nozzle.rotation.x = -0.15;
  pump.add(nozzle);

  const nozzleTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 20, 20),
    pumpMat,
  );
  nozzleTip.position.set(0.02, 2.7, 0.95);
  pump.add(nozzleTip);

  const button = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.16, 0.22, 24),
    pumpMat,
  );
  button.position.set(-0.02, 2.66, -0.34);
  button.rotation.x = 0.5;
  pump.add(button);

  bottle.add(pump);

  bottle.scale.set(1.05, 0.9, 1.05);
  bottle.position.y = 0.03;
  bottle.rotation.z = 0.12;
  scene.add(bottle);

  /* ---------------- Soft contact shadow ---------------- */
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext("2d");
  const rg = sctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  rg.addColorStop(0, "rgba(40,25,90,0.35)");
  rg.addColorStop(1, "rgba(40,25,90,0)");
  sctx.fillStyle = rg;
  sctx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -1.85;
  scene.add(shadowMesh);

  /* ---------------- Resize handling ---------------- */
  function resize() {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  /* ---------------- Pointer interaction (mouse + touch) ---------------- */
  let isDragging = false;
  let prevX = 0,
    prevY = 0;
  let velX = 0;
  let rotX = 0.35; // slight default tilt
  let idleTimer = null;
  let userInteracted = false;
  let autoRotate = true;

  const ROT_SPEED = 0.008;
  const TILT_LIMIT = 0.55;

  function onPointerDown(e) {
    isDragging = true;
    autoRotate = false;
    wrap.classList.add("dragging");
    prevX = e.clientX;
    prevY = e.clientY;
    velX = 0;
    if (!userInteracted) {
      userInteracted = true;
      dragHint && dragHint.classList.add("hidden");
    }
    wrap.setPointerCapture &&
      e.pointerId != null &&
      wrap.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    bottle.rotation.y += dx * ROT_SPEED;
    rotX = THREE.MathUtils.clamp(
      rotX + dy * ROT_SPEED * 0.6,
      -TILT_LIMIT,
      TILT_LIMIT,
    );
    bottle.rotation.x = rotX;

    velX = dx * ROT_SPEED;
  }

  function onPointerUp() {
    if (!isDragging) return;
    isDragging = false;
    wrap.classList.remove("dragging");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      autoRotate = true;
    }, 2200);
  }

  wrap.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // prevent page scroll while dragging bottle on touch devices
  wrap.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
    },
    { passive: false },
  );
  wrap.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
    },
    { passive: false },
  );

  /* ---------------- Animation loop ---------------- */
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (autoRotate && !isDragging) {
      bottle.rotation.y += dt * 0.28;
    } else if (!isDragging) {
      // momentum decay
      if (Math.abs(velX) > 0.0001) {
        bottle.rotation.y += velX;
        velX *= 0.92;
      }
    }

    // gentle bob
    bottle.position.y = 0.05 + Math.sin(clock.elapsedTime * 0.9) * 0.03;

    renderer.render(scene, camera);
  }
  animate();

  // Fade the drag hint automatically after a while even without interaction
  setTimeout(() => {
    if (dragHint && !userInteracted) dragHint.classList.add("hidden");
  }, 6000);
})();
