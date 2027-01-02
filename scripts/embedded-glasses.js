import * as THREE from 'three';

/**
 * Gravino v2 — "What Embedded Means" 4-Layer Floating Three.js Optical Glass Stack
 *
 * Renders 4 beveled, rounded-square frosted-crystal glass plates stacked in
 * a crisp isometric 3/4 view, highlighting from bottom to top:
 *   - Plate 0 (Bottom) -> Point 1 (We learn your business once)
 *   - Plate 1 (2nd up) -> Point 2 (We work to your calendar)
 *   - Plate 2 (3rd up) -> Point 3 (One contact for every format)
 *   - Plate 3 (Top)    -> Point 4 (Sized to the work)
 *
 * Inactive plates render as cool, translucent frosted pearl-crystal glass.
 * The active plate smoothly illuminates into Gravino's luminous Iris Purple ->
 * Royal Cobalt optical glass highlight with rich beveled edge refraction and
 * gently lifts in space. Supports cursor tilt and direct click-to-select!
 */

function createRoundedSquarePlateGeometry(size = 2.04, radius = 0.36, depth = 0.12) {
  const s = size * 0.5;
  const r = Math.min(radius, s * 0.45);
  const shape = new THREE.Shape();

  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.052,
    bevelOffset: 0,
    bevelSegments: 7,
    curveSegments: 22,
  });

  // Center and orient flat on XZ plane (top face normal = +Y)
  geo.center();
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const PLATE_VERT = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;

  void main() {
    vLocalPos = position;
    vLocalNormal = normalize(normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLATE_FRAG = /* glsl */ `
  precision highp float;

  uniform float uHighlight;
  uniform float uTime;
  uniform float uLayerIndex;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    vec3 LN = normalize(vLocalNormal);

    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    // Separate flat top/bottom glass faces from thick beveled side walls
    float topMask = smoothstep(0.68, 0.96, LN.y);
    float edgeMask = 1.0 - smoothstep(0.32, 0.90, abs(LN.y));
    float bevelCrease = smoothstep(0.18, 0.65, LN.y) * smoothstep(0.98, 0.62, LN.y);

    // Smooth radial & diagonal coordinates across the rounded square face (-1..1)
    vec2 fp = vLocalPos.xz / 1.06;
    float edgeProximity = smoothstep(0.38, 1.02, max(abs(fp.x), abs(fp.y)));
    float diag = clamp((fp.x - fp.y) * 0.5 + 0.5, 0.0, 1.0);

    // Soft studio key + rim lighting
    vec3 Lkey = normalize(vec3(-0.48, 0.82, 0.54));
    vec3 Lfill = normalize(vec3(0.65, 0.35, 0.58));
    vec3 Hkey = normalize(Lkey + V);
    vec3 Hfill = normalize(Lfill + V);

    float diffKey = clamp(dot(N, Lkey) * 0.5 + 0.5, 0.0, 1.0);
    float specBroad = pow(clamp(dot(N, Hkey), 0.0, 1.0), 18.0);
    float specSharp = pow(clamp(dot(N, Hkey), 0.0, 1.0), 86.0);
    float specRim = pow(clamp(dot(N, Hfill), 0.0, 1.0), 28.0);

    // --- INACTIVE STATE: Cool Frosted Pearl-Crystal Glass (Sleek & Clean on White BG) ---
    vec3 idleBody   = mix(vec3(0.935, 0.952, 0.985), vec3(0.845, 0.885, 0.955), edgeProximity * 0.85);
    vec3 idleEdge   = mix(vec3(0.625, 0.705, 0.865), vec3(0.765, 0.815, 0.935), diffKey);
    vec3 idleColor  = mix(idleBody, idleEdge, clamp(edgeMask * 0.92 + fresnel * 0.45, 0.0, 1.0));

    // --- ACTIVE STATE: Luminous Gravino Highlight Glass (Iris Purple -> Royal Cobalt + Jade glint) ---
    vec3 hiIris     = vec3(0.545, 0.322, 1.000); // #8B52FF Iris Purple
    vec3 hiCobalt   = vec3(0.145, 0.300, 0.910); // #254CE8 Royal Cobalt
    vec3 hiAzure    = vec3(0.340, 0.620, 0.995); // Luminous Sky Cobalt
    vec3 hiJade     = vec3(0.095, 0.740, 0.640); // Subtle Mineral Jade refraction glint

    float shimmer = 0.5 + 0.5 * sin(uTime * 1.15 + diag * 2.8 + uLayerIndex);
    vec3 hiRimGrad = mix(hiCobalt, hiIris, clamp(diag * 0.78 + shimmer * 0.22, 0.0, 1.0));
    hiRimGrad = mix(hiRimGrad, hiJade, smoothstep(0.65, 1.0, fp.x) * 0.34);

    // Luminous translucent frosted interior tint (bright airy core like the reference glass)
    vec3 hiBody = mix(
      vec3(0.920, 0.935, 1.000),
      mix(hiAzure, vec3(0.735, 0.635, 1.000), diag),
      0.34 + edgeProximity * 0.42
    );
    vec3 hiColor = mix(hiBody, hiRimGrad, clamp(edgeMask * 0.96 + fresnel * 0.52, 0.0, 1.0));

    // Blend smoothly between frosted crystal & active Gravino luminous highlight
    float h = smoothstep(0.0, 1.0, uHighlight);
    vec3 col = mix(idleColor, hiColor, h);

    // Broad white studio softbox sheen across top glass face (classic Apple-style acrylic glow)
    float softbox = smoothstep(0.95, -0.35, fp.x * 0.62 + fp.y * 0.68) * topMask;
    col = mix(col, vec3(1.0), softbox * mix(0.56, 0.42, h));

    // Crisp luminous white specular highlights along bevel crease & glass edges
    col += vec3(1.0) * (specBroad * 0.22 + specSharp * 0.58 + bevelCrease * (0.28 + 0.14 * h));
    col += mix(vec3(0.84, 0.90, 1.0), vec3(0.82, 0.72, 1.0), h) * specRim * (0.18 + 0.18 * h);

    // Physical translucent glass alpha: translucent center, denser rich beveled walls
    float alphaIdle = mix(0.54, 0.84, clamp(edgeMask * 0.85 + fresnel * 0.55 + edgeProximity * 0.28, 0.0, 1.0));
    float alphaHi   = mix(0.66, 0.96, clamp(edgeMask * 0.92 + fresnel * 0.58 + edgeProximity * 0.34, 0.0, 1.0));
    float alpha = mix(alphaIdle, alphaHi, h);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
  }
`;

export function mountEmbeddedGlasses(canvas, containerEl, { onSelect } = {}) {
  if (!canvas || !containerEl) {
    return { setActive: () => {}, destroy: () => {} };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return { setActive: () => {}, destroy: () => {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0.2, 11.4);

  // Root isometric tilt group (matches reference 3/4 diamond stack orientation)
  const stackRoot = new THREE.Group();
  stackRoot.rotation.set(0.56, 0, 0);
  scene.add(stackRoot);

  const plateGeo = createRoundedSquarePlateGeometry(2.14, 0.38, 0.13);
  // Bottom-to-top mapping: Point 1 = bottom foundation plate -> Point 4 = top plate
  const baseYs = [-1.60, -0.54, 0.52, 1.58];
  const plates = [];

  for (let i = 0; i < 4; i++) {
    const uniforms = {
      uHighlight: { value: i === 0 ? 1.0 : 0.0 },
      uTime: { value: 0 },
      uLayerIndex: { value: i },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: PLATE_VERT,
      fragmentShader: PLATE_FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.FrontSide,
    });

    const mesh = new THREE.Mesh(plateGeo, mat);
    mesh.position.set(0, baseYs[i], 0);
    mesh.rotation.y = Math.PI / 4; // Classic isometric diamond orientation
    mesh.renderOrder = i + 1; // Painter's layering bottom (1) -> top (4)
    mesh.userData.index = i;
    stackRoot.add(mesh);

    plates.push({
      mesh,
      uniforms,
      baseY: baseYs[i],
      highlight: i === 0 ? 1.0 : 0.0,
      scale: i === 0 ? 1.045 : 1.0,
    });
  }

  // Soft ambient ground shadow disc beneath the bottom glass layer
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: {
      uActiveIdx: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        float a = smoothstep(1.0, 0.08, d) * 0.14;
        gl_FragColor = vec4(0.16, 0.24, 0.55, a);
      }
    `,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, -2.28, 0);
  stackRoot.add(shadowDisc);

  // Resize handler
  const resize = () => {
    const r = containerEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Subtle interactive pointer tilt + raycast click-to-select a glass layer
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  const sectionEl = canvas.closest('section') || containerEl;
  const onPointerMove = (e) => {
    const sr = sectionEl.getBoundingClientRect();
    if (sr.width > 0 && sr.height > 0) {
      const nx = (e.clientX - sr.left) / sr.width - 0.5;
      const ny = (e.clientY - sr.top) / sr.height - 0.5;
      targetTiltY = nx * 0.18;
      targetTiltX = ny * 0.10;
    }

    const cr = canvas.getBoundingClientRect();
    if (e.clientX >= cr.left && e.clientX <= cr.right && e.clientY >= cr.top && e.clientY <= cr.bottom) {
      pointerNdc.x = ((e.clientX - cr.left) / cr.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - cr.top) / cr.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(plates.map((p) => p.mesh), false);
      canvas.style.cursor = hits.length ? 'pointer' : 'default';
    }
  };

  const onPointerLeave = () => {
    targetTiltX = 0;
    targetTiltY = 0;
    canvas.style.cursor = 'default';
  };

  const onClick = (e) => {
    if (typeof onSelect !== 'function') return;
    const cr = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - cr.left) / cr.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - cr.top) / cr.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(plates.map((p) => p.mesh), false);
    if (hits.length) {
      const hitIdx = hits[0].object.userData.index;
      if (typeof hitIdx === 'number') onSelect(hitIdx);
    }
  };

  sectionEl.addEventListener('pointermove', onPointerMove, { passive: true });
  sectionEl.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('click', onClick);

  let activeIdx = 0;
  let isVisible = true;
  let rafId = 0;
  const startTime = performance.now();

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
      });
    },
    { threshold: 0.02 }
  );
  io.observe(sectionEl);

  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (!isVisible) return;

    const t = (now - startTime) * 0.001;
    currentTiltX += (targetTiltX - currentTiltX) * 0.065;
    currentTiltY += (targetTiltY - currentTiltY) * 0.065;

    stackRoot.rotation.x = 0.56 + currentTiltX;
    stackRoot.rotation.y = currentTiltY + Math.sin(t * 0.45) * 0.04;

    for (let i = 0; i < plates.length; i++) {
      const p = plates[i];
      const targetHi = i === activeIdx ? 1.0 : 0.0;
      p.highlight += (targetHi - p.highlight) * 0.085;
      p.uniforms.uHighlight.value = p.highlight;
      p.uniforms.uTime.value = t;

      // Subtle organic levitation + slight vertical separation and scale accent on active layer
      const floatY = Math.sin(t * 1.15 + i * 1.1) * 0.048;
      const liftY = p.highlight * 0.09;
      // Gently part adjacent layers slightly for physical breathing room (bottom -> top stack)
      const spreadOffset = i > activeIdx ? 0.06 : i < activeIdx ? -0.06 : 0;

      p.mesh.position.y = p.baseY + floatY + liftY + spreadOffset * p.highlight;
      const targetScale = 1.0 + p.highlight * 0.055;
      p.scale += (targetScale - p.scale) * 0.09;
      p.mesh.scale.setScalar(p.scale);
    }

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);

  return {
    setActive(nextIdx) {
      activeIdx = Math.max(0, Math.min(3, nextIdx));
    },
    destroy() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      sectionEl.removeEventListener('pointermove', onPointerMove);
      sectionEl.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      plateGeo.dispose();
      renderer.dispose();
    },
  };
}
