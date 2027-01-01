import * as THREE from 'three';

/**
 * Gravino v2 — Services Page Hero Engine
 *
 *  1) `#servicesHeroBgCanvas` (z-index: 1):
 *     Full-screen interactive horizontal louvered/ribbed frosted-glass strips
 *     over a soft animated Iris Purple / Royal Cobalt / Mineral Jade aura.
 *  2) `#servicesPlanetCanvas` (z-index: 14, pointer-events: none):
 *     Our exact Homepage Hero frosted-pearl 3D glass planet positioned cleanly
 *     on the right side of the Hero, orbited by 4 ring-free sculpted pastel
 *     moons (Pastel Lavender, Sky Blue, Mint Jade, and Rose Blush) with
 *     behind-glass frosted blur (THREE.GreaterDepth) when passing behind the planet.
 */

export function mountServicesHero(heroEl, bgCanvas, planetCanvas) {
  if (!heroEl || !bgCanvas || !planetCanvas) return null;

  const getSize = () => ({
    w: heroEl.clientWidth || window.innerWidth,
    h: heroEl.clientHeight || window.innerHeight,
  });

  let { w, h } = getSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // =========================================================================
  // 1. Background Renderer: Interactive Horizontal Louvered Glass Strips
  // =========================================================================
  const bgRenderer = new THREE.WebGLRenderer({
    canvas: bgCanvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  bgRenderer.setPixelRatio(Math.min(dpr, 1.5));
  bgRenderer.setSize(w, h, false);
  bgRenderer.outputColorSpace = THREE.SRGBColorSpace;

  const bgScene = new THREE.Scene();
  const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bgUniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(w, h) },
    uMouse: { value: new THREE.Vector2(0.55, 0.52) },
    uMouseVel: { value: 0 },
  };

  const bgMat = new THREE.ShaderMaterial({
    uniforms: bgUniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;

      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec2 uMouse;
      uniform float uMouseVel;

      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uResolution.x / max(1.0, uResolution.y);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
        vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

        float t = uTime * 0.42;

        float stripCount = clamp(uResolution.y / 24.0, 26.0, 44.0);
        float mDist = length(p - m);
        float mWave = exp(-mDist * mDist * 4.2) * (0.18 + uMouseVel * 0.32);

        float stripCoord = uv.y * stripCount + sin(uv.x * 4.0 + t) * 0.08 + (uv.y - uMouse.y) * mWave * 2.2;
        float cell = fract(stripCoord);
        float tilt = (cell - 0.5) * 3.14159265;
        float slatSlope = sin(tilt);

        vec2 refrUv = vec2(uv.x, clamp(uv.y + slatSlope * (0.016 + mWave * 0.022), 0.0, 1.0));
        vec2 rp = vec2((refrUv.x - 0.5) * aspect, refrUv.y - 0.5);

        vec3 base = vec3(0.972, 0.976, 0.992);

        vec2 cIris   = vec2(0.14 + 0.14 * sin(t * 0.65), 0.02 + 0.10 * cos(t * 0.52));
        vec2 cCobalt = vec2(0.30 + 0.12 * cos(t * 0.58), -0.06 + 0.09 * sin(t * 0.72));
        vec2 cJade   = vec2(-0.28 + 0.16 * sin(t * 0.48 + 1.5), -0.14 + 0.08 * cos(t * 0.62));
        vec2 cCursor = mix(cCobalt, m, 0.48);

        float gIris   = exp(-dot(rp - cIris, rp - cIris) * 3.4);
        float gCobalt = exp(-dot(rp - cCobalt, rp - cCobalt) * 3.2);
        float gJade   = exp(-dot(rp - cJade, rp - cJade) * 3.6);
        float gCursor = exp(-dot(rp - cCursor, rp - cCursor) * 4.6);

        vec3 col = base;
        col = mix(col, vec3(0.76, 0.66, 0.99), clamp(gIris * 0.62, 0.0, 1.0));
        col = mix(col, vec3(0.56, 0.73, 0.99), clamp(gCobalt * 0.58, 0.0, 1.0));
        col = mix(col, vec3(0.64, 0.90, 0.85), clamp(gJade * 0.42, 0.0, 1.0));
        col = mix(col, vec3(0.72, 0.68, 0.99), clamp(gCursor * 0.32, 0.0, 1.0));

        float bevelLight = smoothstep(0.55, 0.96, cell);
        float bevelShadow = smoothstep(0.24, 0.0, cell);

        col = mix(col, col * vec3(0.90, 0.92, 0.97), bevelShadow * 0.58);
        col += vec3(0.055, 0.058, 0.068) * bevelLight;
        col += (hash(gl_FragCoord.xy + fract(uTime) * 13.0) - 0.5) * 0.008;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));

  // =========================================================================
  // 2. Foreground Renderer: Exact Homepage Hero Glass Planet (Right) +
  //    4 Ring-Free Sculpted Pastel Moons
  // =========================================================================
  const pRenderer = new THREE.WebGLRenderer({
    canvas: planetCanvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  pRenderer.setPixelRatio(dpr);
  pRenderer.setSize(w, h, false);
  pRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  pRenderer.toneMappingExposure = 0.98;
  pRenderer.outputColorSpace = THREE.SRGBColorSpace;
  pRenderer.setClearColor(0x000000, 0);

  const pScene = new THREE.Scene();
  const pCamera = new THREE.PerspectiveCamera(34, w / Math.max(1, h), 0.1, 100);
  pCamera.position.set(0, 0, 10);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(-4.8, 6.2, 7.2);
  pScene.add(keyLight);

  const coolRim = new THREE.DirectionalLight(0x7fb4ff, 1.4);
  coolRim.position.set(5.8, -2.5, 4.2);
  pScene.add(coolRim);

  const ambient = new THREE.AmbientLight(0xf3f5fc, 0.75);
  pScene.add(ambient);

  // Studio environment for satin clearcoat glaze
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xeef2fa);
  const panelGeo = new THREE.PlaneGeometry(1, 1);
  const addPanel = (color, intensity, pos, rot, scale) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  };
  addPanel(0xffffff, 2.8, [-4.2, 6.8, 5.2], [0.75, -0.48, 0], [7.5, 3.6, 1]);
  addPanel(0x527bff, 1.8, [8.6, -2.0, 2.0], [0, -Math.PI / 2.2, 0], [7.0, 8.5, 1]);
  addPanel(0xa960ff, 1.7, [-8.8, 1.5, 2.0], [0, Math.PI / 2.2, 0], [7.0, 8.5, 1]);
  addPanel(0x161e38, 1.0, [7.8, -5.2, -2.5], [-0.35, -1.1, 0], [4.5, 10.0, 1]);
  addPanel(0x1b2342, 1.0, [-7.8, -4.5, -3.0], [0.35, 1.1, 0], [4.5, 10.0, 1]);

  const pmrem = new THREE.PMREMGenerator(pRenderer);
  pmrem.compileEquirectangularShader();
  const studioEnvMap = pmrem.fromScene(envScene, 0.028).texture;
  pmrem.dispose();

  const planetRoot = new THREE.Group();
  pScene.add(planetRoot);

  const sphereGroup = new THREE.Group();
  planetRoot.add(sphereGroup);

  const noiseChunk = /* glsl */ `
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
  `;

  // Layer 1: Exact Homepage Hero Planet Inner Silk Core (r = 0.86)
  const innerUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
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
      uniform vec2 uMouse;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vObjPos;

      ${noiseChunk}

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float grazing = 1.0 - NdotV;

        vec3 obj = normalize(vObjPos);
        float softFlow = fbm(obj * 1.45 + vec3(uTime * 0.08, -uTime * 0.05, 0.25));

        vec3 q = normalize(mix(obj, vec3(N.x, N.y, N.z), 0.34));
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
        float lilacRim = smoothstep(0.32, 0.92, grazing) * smoothstep(-0.45, 0.65, x - y * 0.35);

        vec3 colPearlWhite  = vec3(0.978, 0.976, 0.994);
        vec3 colWarmPearl   = vec3(0.962, 0.954, 0.980);
        vec3 colOrchidPurp  = vec3(0.765, 0.365, 0.995);
        vec3 colSoftViolet  = vec3(0.750, 0.610, 0.985);
        vec3 colAzureBlue   = vec3(0.235, 0.555, 1.000);
        vec3 colRoyalCobalt = vec3(0.155, 0.265, 0.955);
        vec3 colRoseCoral   = vec3(0.850, 0.405, 0.540);
        vec3 colLilacGlow   = vec3(0.795, 0.665, 0.990);

        vec3 col = mix(colPearlWhite, colWarmPearl, smoothstep(-0.4, 0.65, -y));
        float ribbonHalo = exp(-pow(dRib * 1.85, 2.0));
        col = mix(col, colSoftViolet, clamp(ribbonHalo * 0.48, 0.0, 1.0));
        col = mix(col, colOrchidPurp, clamp(purpleLobe * 0.86, 0.0, 1.0));
        col = mix(col, colAzureBlue, clamp(azureBelly * 0.82, 0.0, 1.0));
        col = mix(col, colRoyalCobalt, clamp(cobaltSlash * 0.94, 0.0, 1.0));
        col = mix(col, colRoseCoral, clamp(roseCrest * 0.78, 0.0, 1.0));
        col = mix(col, colLilacGlow, lilacRim * 0.50);

        vec3 Lkey = normalize(vec3(-0.48 + uMouse.x * 0.20, 0.60 + uMouse.y * 0.16, 0.64));
        float wrap = clamp(dot(N, Lkey) * 0.48 + 0.52, 0.0, 1.0);
        vec3 shadowTint = vec3(0.76, 0.78, 0.91);
        col *= mix(shadowTint, vec3(1.03, 1.03, 1.04), smoothstep(0.08, 0.92, wrap));

        float softEdge = smoothstep(0.03, 0.44, NdotV);
        float alpha = clamp(0.90 * softEdge, 0.0, 0.94);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.86, 112, 112), innerMat);
  innerCore.renderOrder = 1;
  sphereGroup.add(innerCore);

  // Layer 2: Exact Homepage Hero Outer Frosted-Crystal Shell (r = 1.0)
  const glassUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
  };
  const outerGlassMat = new THREE.ShaderMaterial({
    uniforms: glassUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uMouse;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float grazing = 1.0 - NdotV;

        vec3 Lkey = normalize(vec3(-0.56 + uMouse.x * 0.24, 0.64 + uMouse.y * 0.20, 0.56));
        vec3 Lfill = normalize(vec3(0.45, -0.65, 0.60));
        float keyDiff = clamp(dot(N, Lkey), 0.0, 1.0);
        float keyWrap = clamp(dot(N, Lkey) * 0.5 + 0.5, 0.0, 1.0);

        float fresnel = pow(grazing, 2.25);
        float meniscus = smoothstep(0.38, 0.84, grazing) * (1.0 - smoothstep(0.88, 0.995, grazing));
        float outerRim = pow(grazing, 5.2);

        float shadowCrescent = smoothstep(0.62, 0.08, keyWrap);
        vec3 colLitPearl      = vec3(0.955, 0.962, 0.990);
        vec3 colShadowIndigo  = vec3(0.44, 0.50, 0.74);
        vec3 colGlassMeniscus = vec3(0.76, 0.82, 0.98);
        vec3 colRimBounce     = vec3(0.66, 0.86, 1.00);
        vec3 colVioletRefract = vec3(0.74, 0.56, 0.97);

        vec3 col = mix(colLitPearl, colShadowIndigo, shadowCrescent * 0.54);
        float rimSweep = sin(atan(N.y, N.x) + uTime * 0.18) * 0.5 + 0.5;
        vec3 wallTint = mix(colGlassMeniscus, colVioletRefract, rimSweep * 0.48);
        col = mix(col, wallTint, meniscus * 0.52);

        float darkWall = meniscus * smoothstep(0.45, 0.05, keyWrap);
        col = mix(col, vec3(0.22, 0.28, 0.52), darkWall * 0.42);

        float rimBounce = pow(grazing, 3.0) * clamp(dot(N, Lfill) * 0.65 + 0.35, 0.0, 1.0);
        col += colRimBounce * rimBounce * 0.34;

        vec3 R = reflect(-V, N);
        vec3 winDir = normalize(vec3(-0.48 + uMouse.x * 0.22, 0.56 + uMouse.y * 0.18, 0.67));
        vec3 dWin = R - winDir;
        float softWindow = exp(-dot(vec2(dWin.x * 1.45 + dWin.y * 0.55, dWin.y * 2.1 - dWin.x * 0.45),
                                    vec2(dWin.x * 1.45 + dWin.y * 0.55, dWin.y * 2.1 - dWin.x * 0.45)) * 7.5);
        float topArc = smoothstep(0.62, 0.92, grazing) * smoothstep(0.10, 0.85, keyDiff);
        col += vec3(0.99, 0.995, 1.0) * (softWindow * 0.28 + topArc * 0.30);
        col = mix(col, vec3(0.93, 0.95, 0.99), outerRim * 0.38);

        float edgeFeather = smoothstep(0.0, 0.09, NdotV);
        float shellAlpha = mix(0.26, 0.82, fresnel) + shadowCrescent * 0.12 + softWindow * 0.14;
        shellAlpha = clamp(shellAlpha * edgeFeather, 0.0, 0.90);

        gl_FragColor = vec4(col, shellAlpha);
      }
    `,
  });
  const outerGlass = new THREE.Mesh(new THREE.SphereGeometry(1.0, 112, 112), outerGlassMat);
  outerGlass.renderOrder = 2;
  sphereGroup.add(outerGlass);

  // Layer 3: Satin Clearcoat & Iridescence Glaze (r = 1.006)
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.08,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    iridescence: 0.58,
    iridescenceIOR: 1.36,
    iridescenceThicknessRange: [200, 480],
    envMap: studioEnvMap,
    envMapIntensity: 1.0,
    depthWrite: false,
  });
  const glazeShell = new THREE.Mesh(new THREE.SphereGeometry(1.006, 72, 72), glazeMat);
  glazeShell.renderOrder = 3;
  sphereGroup.add(glazeShell);

  // Layer 4: Transparent Depth Occluder (r = 0.996, renderOrder = 4)
  // Ensures all 4 orbiting pastel moons cleanly occlude & blur behind the frosted glass planet!
  const occluderMat = new THREE.MeshBasicMaterial({
    transparent: true,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  });
  const depthOccluder = new THREE.Mesh(new THREE.SphereGeometry(0.996, 64, 64), occluderMat);
  depthOccluder.renderOrder = 4;
  sphereGroup.add(depthOccluder);

  // =========================================================================
  // 3. Four Ring-Free Sculpted Pastel Moons (Distinct Pastel Shades + Behind-Glass Blur!)
  // =========================================================================
  const makePastelMoonMaterials = (pastelHex, veinHex, shadowHex) => {
    const frontMat = new THREE.ShaderMaterial({
      uniforms: {
        uPastel: { value: new THREE.Color(pastelHex) },
        uVein: { value: new THREE.Color(veinHex) },
        uShadow: { value: new THREE.Color(shadowHex) },
      },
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
        uniform vec3 uPastel;
        uniform vec3 uVein;
        uniform vec3 uShadow;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        ${noiseChunk}

        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewDir);
          vec3 p = normalize(vLocalPos) * 2.5;

          float turb = fbm(p);
          float band = abs(sin((p.x * 1.4 + p.y * 1.7 + turb * 3.8) * 3.14159));
          float vein = pow(1.0 - band, 4.8);

          vec3 colPearl = vec3(0.992, 0.994, 1.000);
          vec3 albedo = mix(colPearl, uPastel, 0.28 + smoothstep(0.25, 0.80, turb) * 0.24);
          albedo = mix(albedo, uVein, vein * 0.24);

          vec3 Lkey = normalize(vec3(-0.55, 0.65, 0.65));
          vec3 Lrim = normalize(vec3(0.68, -0.35, 0.48));
          float wrap = clamp(dot(N, Lkey) * 0.48 + 0.52, 0.0, 1.0);

          vec3 lit = albedo * mix(uShadow, vec3(1.03, 1.03, 1.04), smoothstep(0.08, 0.92, wrap));
          vec3 H = normalize(Lkey + V);
          float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.42;
          float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8) * clamp(dot(N, Lrim) * 0.5 + 0.5, 0.0, 1.0);

          lit += vec3(1.0) * spec + vec3(0.94, 0.96, 1.0) * rim * 0.34;
          gl_FragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
        }
      `,
    });

    // Behind-the-Glass Frosted Blurred Moon Pass (THREE.GreaterDepth)
    const blurMat = new THREE.ShaderMaterial({
      uniforms: {
        uPastel: { value: new THREE.Color(pastelHex) },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      depthFunc: THREE.GreaterDepth,
      vertexShader: /* glsl */ `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uPastel;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
          float blurDisk = pow(ndotv, 1.9);
          vec3 col = mix(uPastel, vec3(0.97, 0.98, 1.0), smoothstep(0.2, 0.88, ndotv) * 0.55);
          gl_FragColor = vec4(col, blurDisk * 0.58);
        }
      `,
    });

    return { frontMat, blurMat };
  };

  // 4 refined, smaller sculpted pearl-white moons orbiting freely (NO rings!)
  const moonSpecs = [
    {
      radius: 0.096,
      orbitR: 1.38,
      tilt: [0.36, 0.22, -0.28],
      speed: 0.42,
      phase: 0.45,
      pastel: 0xf4f6fb,
      vein: 0xd9e1f0,
      shadow: 0xa4aec4,
    },
    {
      radius: 0.086,
      orbitR: 1.54,
      tilt: [-0.48, -0.26, 0.34],
      speed: -0.34,
      phase: 2.05,
      pastel: 0xf2f5fc,
      vein: 0xd6dff0,
      shadow: 0xa0abc2,
    },
    {
      radius: 0.092,
      orbitR: 1.46,
      tilt: [0.68, -0.32, 0.18],
      speed: 0.29,
      phase: 3.85,
      pastel: 0xf5f7fb,
      vein: 0xdbe2ee,
      shadow: 0xa6b0c4,
    },
    {
      radius: 0.082,
      orbitR: 1.62,
      tilt: [-0.24, 0.44, -0.46],
      speed: -0.25,
      phase: 5.2,
      pastel: 0xf4f6fa,
      vein: 0xd8e0ee,
      shadow: 0xa2acc2,
    },
  ];

  const moons = [];
  moonSpecs.forEach((s) => {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(s.tilt[0], s.tilt[1], s.tilt[2]);
    planetRoot.add(orbitGroup);

    const pivot = new THREE.Group();
    orbitGroup.add(pivot);

    const { frontMat, blurMat } = makePastelMoonMaterials(s.pastel, s.vein, s.shadow);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(s.radius, 48, 48), frontMat);
    mesh.position.set(s.orbitR, 0, 0);
    mesh.renderOrder = 6;

    const blurMesh = new THREE.Mesh(new THREE.SphereGeometry(s.radius * 1.32, 36, 36), blurMat);
    blurMesh.position.set(s.orbitR, 0, 0);
    blurMesh.renderOrder = 6;

    pivot.add(mesh, blurMesh);
    moons.push({ pivot, mesh, speed: s.speed, phase: s.phase });
  });

  // Interactive Pointer State
  const pointer = { tx: 0.55, ty: 0.52, cx: 0.55, cy: 0.52, vel: 0 };
  heroEl.addEventListener(
    'pointermove',
    (e) => {
      const r = heroEl.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = 1.0 - (e.clientY - r.top) / r.height;
      pointer.vel = Math.min(1.0, pointer.vel + Math.hypot(nx - pointer.tx, ny - pointer.ty) * 4.5);
      pointer.tx = nx;
      pointer.ty = ny;
    },
    { passive: true }
  );

  let isVisible = true;
  let rafId = 0;
  const startTime = performance.now();

  const renderFrame = (now) => {
    rafId = 0;
    const elapsed = (now - startTime) * 0.001;

    pointer.cx += (pointer.tx - pointer.cx) * 0.055;
    pointer.cy += (pointer.ty - pointer.cy) * 0.055;
    pointer.vel *= 0.92;

    bgUniforms.uTime.value = elapsed;
    bgUniforms.uMouse.value.set(pointer.cx, pointer.cy);
    bgUniforms.uMouseVel.value = pointer.vel;

    const ndcX = pointer.cx * 2 - 1;
    const ndcY = pointer.cy * 2 - 1;
    innerUniforms.uTime.value = elapsed;
    innerUniforms.uMouse.value.set(ndcX, ndcY);
    glassUniforms.uTime.value = elapsed;
    glassUniforms.uMouse.value.set(ndcX, ndcY);

    // Position our glass planet cleanly on the RIGHT side of the Hero!
    const vFovRad = (pCamera.fov * Math.PI) / 180;
    const visH = 2 * Math.tan(vFovRad * 0.5) * pCamera.position.z;
    const visW = visH * pCamera.aspect;

    const planetScale = Math.max(0.95, Math.min(1.48, visH * 0.235));
    planetRoot.scale.setScalar(planetScale);

    // Anchor cleanly on the right-center (~73% from left), with gentle levitation & subtle pointer parallax
    const anchorX = visW * 0.235 + ndcX * 0.14;
    const anchorY = -0.06 + Math.sin(elapsed * 0.72) * 0.07 + ndcY * 0.1;
    planetRoot.position.set(anchorX, anchorY, 0);

    innerCore.rotation.y = elapsed * 0.24;
    innerCore.rotation.z = Math.sin(elapsed * 0.2) * 0.12;

    // Orbit the 4 pastel moons smoothly around the planet (zero rings!)
    for (let i = 0; i < moons.length; i++) {
      const m = moons[i];
      m.pivot.rotation.y = m.phase + elapsed * m.speed;
      m.mesh.rotation.y = elapsed * 0.45;
    }

    bgRenderer.render(bgScene, bgCamera);
    pRenderer.render(pScene, pCamera);

    if (isVisible) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const kick = () => {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  };

  const handleResize = () => {
    const next = getSize();
    if (next.w < 1 || next.h < 1) return;
    w = next.w;
    h = next.h;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    bgRenderer.setPixelRatio(Math.min(nextDpr, 1.5));
    bgRenderer.setSize(w, h, false);
    bgUniforms.uResolution.value.set(w, h);

    pRenderer.setPixelRatio(nextDpr);
    pRenderer.setSize(w, h, false);
    pCamera.aspect = w / Math.max(1, h);
    pCamera.updateProjectionMatrix();
    kick();
  };

  const ro = new ResizeObserver(handleResize);
  ro.observe(heroEl);
  window.addEventListener('resize', handleResize, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) kick();
    },
    { threshold: 0.02 }
  );
  io.observe(heroEl);

  kick();

  return {
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      bgRenderer.dispose();
      pRenderer.dispose();
    },
  };
}
