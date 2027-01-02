import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js';

/**
 * Gravino v2 — Animated 3D Footer Brand Mark (Planet + Orbiting Moon)
 *
 * Replaces the static "ino" circle and top-right dot in the Gravino footer logo
 * with our exact Homepage Hero frosted-pearl 3D glass planet (orchid-purple,
 * royal-cobalt & rose-coral silk core inside a thick curved crystal glass shell)
 * and our sculpted white-and-blue Carrara marble moon orbiting smoothly in 3D
 * around the planet (passing cleanly behind the back hemisphere and across the front).
 *
 * Auto-mounts on every `.footer-planet-canvas` across all pages and pauses via
 * IntersectionObserver whenever the footer is off-screen.
 */

function mountFooterPlanet(canvas) {
  if (!canvas || canvas.dataset.planetMounted === '1') return null;
  canvas.dataset.planetMounted = '1';

  const getSize = () => {
    const r = canvas.getBoundingClientRect();
    const s = Math.max(88, Math.round(r.width || canvas.clientWidth || 116));
    return { w: s, h: s };
  };

  let { w, h } = getSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  // Positioned so planet (r = 1.0) fills ~56% of the canvas diameter, leaving room for the orbiting moon (r = 1.44)
  camera.position.set(0, 0, 6.25);

  const planetRoot = new THREE.Group();
  scene.add(planetRoot);

  const sphereGroup = new THREE.Group();
  planetRoot.add(sphereGroup);

  // -------------------------------------------------------------------------
  // Layer 1: Clean Full-Size Luminous Pearl / Orchid / Cobalt / Rose Core Orb (r = 1.00)
  // No outer glass shell (prevents any outline/ring look on pure black!)
  // -------------------------------------------------------------------------
  const innerGeo = new THREE.SphereGeometry(1.0, 96, 96);
  const innerUniforms = {
    uTime: { value: 0 },
  };

  const innerMat = new THREE.ShaderMaterial({
    uniforms: innerUniforms,
    transparent: true,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vObjPos;

      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vObjPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.11, 0.23, 0.37));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.02 + vec3(0.17, -0.13, 0.09);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float grazing = 1.0 - NdotV;

        vec3 obj = normalize(vObjPos);
        float softFlow = fbm(obj * 1.45 + vec3(uTime * 0.14, -uTime * 0.08, 0.0));

        vec3 q = normalize(mix(obj, vec3(N.x, N.y, N.z), 0.32));
        float x = q.x;
        float y = q.y + (softFlow - 0.5) * 0.14;
        float z = q.z;

        float curveY = -0.06 + 0.34 * x + 0.24 * sin(x * 2.2 - 0.35) + 0.18 * (z * x);
        float dRib = y - curveY;

        float purpleLobe = exp(-dot(vec2(x + 0.42, y - 0.06) * vec2(1.12, 1.40),
                                    vec2(x + 0.42, y - 0.06) * vec2(1.12, 1.40)) * 2.4)
                         + exp(-dot(vec2(-x + 0.38, y + 0.04) * vec2(1.15, 1.45),
                                    vec2(-x + 0.38, y + 0.04) * vec2(1.15, 1.45)) * 2.6) * 0.55;

        float azureBelly = exp(-pow((dRib + 0.07) * 2.85, 2.0));
        float cobaltSlash = exp(-pow((dRib - 0.01) * 3.9, 2.0)) * (0.48 + 0.52 * smoothstep(-0.65, 0.72, x + z * 0.35));
        float roseCrest = exp(-dot(vec2(x - 0.52, y - 0.20) * vec2(1.75, 2.1),
                                   vec2(x - 0.52, y - 0.20) * vec2(1.75, 2.1)) * 2.6)
                        + exp(-dot(vec2(z - 0.52, y - 0.18) * vec2(1.8, 2.1),
                                   vec2(z - 0.52, y - 0.18) * vec2(1.8, 2.1)) * 2.8) * 0.65;
        float lilacRim = smoothstep(0.30, 0.90, grazing) * smoothstep(-0.45, 0.65, x - y * 0.35);

        // Luminous Gravino Hero center palette balanced for crisp contrast behind dark "ino" on black footer
        vec3 colPearlWhite  = vec3(0.988, 0.988, 0.998);
        vec3 colWarmPearl   = vec3(0.955, 0.948, 0.985);
        vec3 colOrchidPurp  = vec3(0.790, 0.440, 0.995);
        vec3 colSoftViolet  = vec3(0.800, 0.680, 0.990);
        vec3 colAzureBlue   = vec3(0.380, 0.660, 1.000);
        vec3 colRoyalCobalt = vec3(0.300, 0.440, 0.980);
        vec3 colRoseCoral   = vec3(0.910, 0.520, 0.660);
        vec3 colLilacGlow   = vec3(0.830, 0.710, 0.995);

        vec3 col = mix(colPearlWhite, colWarmPearl, smoothstep(-0.4, 0.65, -y));
        float ribbonHalo = exp(-pow(dRib * 1.85, 2.0));
        col = mix(col, colSoftViolet, clamp(ribbonHalo * 0.44, 0.0, 1.0));
        col = mix(col, colOrchidPurp, clamp(purpleLobe * 0.80, 0.0, 1.0));
        col = mix(col, colAzureBlue, clamp(azureBelly * 0.74, 0.0, 1.0));
        col = mix(col, colRoyalCobalt, clamp(cobaltSlash * 0.78, 0.0, 1.0));
        col = mix(col, colRoseCoral, clamp(roseCrest * 0.76, 0.0, 1.0));
        col = mix(col, colLilacGlow, lilacRim * 0.44);

        // Gentle luminous lift in center front so dark "ino" stays super sharp against the core
        col = mix(col, vec3(0.96, 0.96, 0.995), smoothstep(0.55, 1.0, NdotV) * 0.22);

        vec3 Lkey = normalize(vec3(-0.48, 0.60, 0.66));
        float wrap = clamp(dot(N, Lkey) * 0.46 + 0.54, 0.0, 1.0);
        col *= mix(vec3(0.76, 0.79, 0.92), vec3(1.04, 1.04, 1.05), smoothstep(0.08, 0.92, wrap));

        // Clean razor-sharp anti-aliased sphere silhouette (no fuzzy halo or outer outline!)
        float alpha = smoothstep(0.0, 0.09, NdotV);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const innerCore = new THREE.Mesh(innerGeo, innerMat);
  innerCore.renderOrder = 1;
  sphereGroup.add(innerCore);

  // -------------------------------------------------------------------------
  // Layer 2: Invisible Sphere Depth Occluder (renderOrder = 2)
  // Allows the orbiting moon to pass cleanly BEHIND the planet and IN FRONT of it!
  // -------------------------------------------------------------------------
  const occluderGeo = new THREE.SphereGeometry(0.992, 48, 48);
  const occluderMat = new THREE.MeshBasicMaterial({
    transparent: true,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  });
  const depthOccluder = new THREE.Mesh(occluderGeo, occluderMat);
  depthOccluder.renderOrder = 2;
  sphereGroup.add(depthOccluder);

  // -------------------------------------------------------------------------
  // Layer 3: Sculpted White-and-Blue Carrara Marble Moon Orbiting the Planet
  // Slightly reduced moon size (0.168) orbiting smoothly in tilted 3D space
  // -------------------------------------------------------------------------
  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.set(1.02, 0.18, -0.48);
  planetRoot.add(orbitGroup);

  const satGeo = new THREE.SphereGeometry(0.168, 48, 48);
  const satMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.11, 0.23, 0.37));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(0.19, -0.15, 0.13);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        vec3 p = normalize(vLocalPos) * 2.8;

        float turb = fbm(p);
        float detail = fbm(p * 2.3 + vec3(turb * 1.4, -turb * 1.1, 0.6));
        float vein = smoothstep(0.46, 0.78, sin(p.x * 2.6 + p.y * 1.8 + turb * 5.2) * 0.5 + 0.5);

        vec3 colMarbleWhite = vec3(0.975, 0.980, 0.996);
        vec3 colBlueVein    = vec3(0.560, 0.700, 0.970);
        vec3 colIrisTint    = vec3(0.750, 0.670, 0.980);

        vec3 col = mix(colMarbleWhite, colBlueVein, vein * 0.42);
        col = mix(col, colIrisTint, detail * 0.22);

        vec3 Lkey = normalize(vec3(-0.55, 0.65, 0.65));
        float diff = clamp(dot(N, Lkey) * 0.52 + 0.48, 0.0, 1.0);
        float spec = pow(max(dot(reflect(-Lkey, N), V), 0.0), 22.0);
        float rim  = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8);

        col *= mix(vec3(0.58, 0.64, 0.84), vec3(1.08, 1.08, 1.10), diff);
        col += vec3(0.92, 0.96, 1.0) * (spec * 0.45 + rim * 0.34);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  const moonMesh = new THREE.Mesh(satGeo, satMat);
  moonMesh.renderOrder = 5;
  orbitGroup.add(moonMesh);

  // Resize observer to stay crisp at any CSS size
  const onResize = () => {
    const sz = getSize();
    if (sz.w !== w || sz.h !== h) {
      w = sz.w;
      h = sz.h;
      renderer.setSize(w, h, false);
    }
  };
  window.addEventListener('resize', onResize, { passive: true });

  // Pause rendering when footer is outside viewport
  let isVisible = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
        });
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(canvas);
  }

  const ORBIT_R = 1.34;
  // Start moon near iconic upper-right position of Gravino logo!
  const START_ANGLE = 0.72;
  const startTime = performance.now();

  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!isVisible) return;

    const elapsed = (now - startTime) * 0.001;
    innerUniforms.uTime.value = elapsed;

    // Gentle continuous 3D spin of inner silk core
    innerCore.rotation.y = elapsed * 0.28;
    innerCore.rotation.x = Math.sin(elapsed * 0.22) * 0.16;

    // Smooth continuous orbit of the moon around the planet
    const angle = START_ANGLE + elapsed * 0.92;
    moonMesh.position.set(
      Math.cos(angle) * ORBIT_R,
      Math.sin(angle) * ORBIT_R,
      0
    );
    moonMesh.rotation.y = elapsed * 0.7;

    renderer.render(scene, camera);
  };

  requestAnimationFrame(tick);
  return { renderer };
}

function initAllFooterPlanets() {
  document.querySelectorAll('.footer-planet-canvas').forEach((canvas) => {
    mountFooterPlanet(canvas);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAllFooterPlanets);
} else {
  initAllFooterPlanets();
}
