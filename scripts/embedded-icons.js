import * as THREE from 'three';

/**
 * Gravino v2 — "What Embedded Means" Full-Bleed Atmospheric Background +
 * 4 Simple Sculptural Icons Using Exact Homepage Hero Planet Shaders
 *
 * Uses:
 *  - Exact Homepage Hero interactive atmospheric background shader (Cobalt /
 *    Iris-Lavender / Mineral-Jade silk mist + cursor warp)
 *  - Exact Homepage Hero planet shaders & materials (Orchid-Purple -> Azure /
 *    Royal-Cobalt -> Rose-Coral inner silk core + curved frosted-pearl glass
 *    outer shell + satin iridescence glaze + white-and-blue Carrara marble moons)
 *
 * 4 Compact, Simple Icons (scroll & click morphing):
 *   0 (01 We learn your business once): Two simple interlocking frosted-glass gears
 *   1 (02 We work to your calendar):    Minimal frosted-glass clock with refined hands
 *   2 (03 One contact for every format): Exact Homepage Hero planet + TWO marble moons
 *   3 (04 Sized to the work):           Simple 3D frosted-glass pie chart
 */

// ---------------------------------------------------------------------------
// 1. Exact Homepage Hero Atmospheric Background Shader (from background.js)
// ---------------------------------------------------------------------------
function createHeroBackgroundPass(width, height) {
  const bgScene = new THREE.Scene();
  const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(width, height) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseVel: { value: 0 },
    uScroll: { value: 0.12 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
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
      uniform float uScroll;

      varying vec2 vUv;

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
      }

      float gradNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
              dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
          mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
              dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * gradNoise(p);
          p = rot * p * 1.85 + vec2(0.21, -0.17);
          a *= 0.5;
        }
        return v;
      }

      float dither(vec2 co) {
        return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uResolution.x / max(1.0, uResolution.y);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

        vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);
        vec2 toMouse = p - m;
        float distMouse = length(toMouse);

        float mouseInfluence = exp(-distMouse * distMouse * 2.6);
        vec2 cursorWarp = -toMouse * mouseInfluence * (0.095 + uMouseVel * 0.16);

        float t = uTime * 0.11;
        vec2 flowPos = p * 1.15 + cursorWarp + vec2(t * 0.45, -t * 0.32 - uScroll * 0.24);

        float n1 = fbm(flowPos);
        float n2 = fbm(flowPos * 1.35 + vec2(n1 * 0.65, -n1 * 0.55) + vec2(-t * 0.3, t * 0.25));
        vec2 warpedUv = uv + vec2(n1, n2) * 0.09 + cursorWarp * 0.34;

        vec3 colPearlMist  = vec3(0.902, 0.918, 0.958);
        vec3 colCobaltMist = vec3(0.545, 0.735, 0.908);
        vec3 colDeepSky    = vec3(0.465, 0.668, 0.872);
        vec3 colJadeMist   = vec3(0.640, 0.842, 0.825);
        vec3 colIrisLav    = vec3(0.752, 0.692, 0.922);
        vec3 colSlateMist  = vec3(0.808, 0.852, 0.922);

        vec3 col = colSlateMist;

        float leftBlue = smoothstep(0.78, -0.06, warpedUv.x + warpedUv.y * 0.24 - 0.05);
        float bottomBlue = smoothstep(0.72, -0.08, warpedUv.y + warpedUv.x * 0.36 - 0.10);
        float skyMask = clamp(leftBlue * 0.68 + bottomBlue * 0.54, 0.0, 1.0);
        col = mix(col, colCobaltMist, skyMask * 0.76);
        col = mix(col, colDeepSky, smoothstep(0.55, 1.0, skyMask) * 0.32);

        float rightJade = smoothstep(0.28, 1.04, warpedUv.x + warpedUv.y * 0.38 - 0.12);
        col = mix(col, colJadeMist, rightJade * 0.66);

        float topLeftLav = smoothstep(0.76, 0.0, length(warpedUv - vec2(0.08, 0.95)));
        float botRightLav = smoothstep(0.82, 0.0, length(warpedUv - vec2(0.94, 0.12)));
        col = mix(col, colIrisLav, clamp(topLeftLav * 0.80 + botRightLav * 0.84, 0.0, 1.0));

        float diagCenter = abs((warpedUv.x - 0.52) * 1.15 - (warpedUv.y - 0.50) * 0.26);
        float pearlVeil = smoothstep(0.56, 0.04, diagCenter + n2 * 0.08);
        col = mix(col, colPearlMist, pearlVeil * 0.70);

        float cursorGlow = exp(-distMouse * distMouse * 3.8);
        col = mix(col, vec3(0.975, 0.982, 0.998), cursorGlow * 0.22);

        // Lighten the atmospheric wash by 50% toward soft alabaster white
        col = mix(col, vec3(0.988, 0.992, 0.998), 0.50);

        col += dither(gl_FragCoord.xy + fract(uTime) * 17.0) * (1.25 / 255.0);
        col = clamp(col, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  bgScene.add(quad);
  return { bgScene, bgCamera, uniforms };
}

// ---------------------------------------------------------------------------
// 2. Exact Studio Environment from Homepage Hero Planet (planet.js)
// ---------------------------------------------------------------------------
function createPlanetStudioEnv(renderer) {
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

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const tex = pmrem.fromScene(envScene, 0.028).texture;
  pmrem.dispose();
  return tex;
}

// ---------------------------------------------------------------------------
// 3. Exact Homepage Hero Planet Shader & Material Library (from planet.js)
// ---------------------------------------------------------------------------
function createPlanetShaderLibrary(studioEnvMap) {
  const shared = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0.35 },
    uOpacity: { value: 1.0 },
  };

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

  // (A) Exact Planet Inner Silk Core Shader (Orchid-Purple -> Azure/Cobalt -> Rose-Coral on Pearl)
  const makeSilkCoreMat = ({ softSphereEdge = true, colorBoost = 1.0, phaseOffset = 0.0 } = {}) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        uMouse: shared.uMouse,
        uScroll: shared.uScroll,
        uOpacity: shared.uOpacity,
        uSoftEdge: { value: softSphereEdge ? 1.0 : 0.0 },
        uColorBoost: { value: colorBoost },
        uPhase: { value: phaseOffset },
      },
      transparent: true,
      depthWrite: true,
      vertexShader: /* glsl */ `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vObjPos;
        void main() {
          vObjPos = normalize(position + vec3(0.0001));
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uOpacity;
        uniform float uSoftEdge;
        uniform float uColorBoost;
        uniform float uPhase;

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
          float softFlow = fbm(obj * 1.45 + vec3(uTime * 0.08 + uPhase, -uTime * 0.05, uScroll * 0.45));

          vec3 q = normalize(mix(obj, vec3(N.x, N.y, N.z), 0.34));
          float x = q.x;
          float y = q.y + (softFlow - 0.5) * 0.14;
          float z = q.z;

          float curveY = -0.06 + 0.34 * x + 0.24 * sin(x * 2.2 - 0.35 + uPhase) + 0.18 * (z * x);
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
          col = mix(col, colSoftViolet, clamp(ribbonHalo * 0.48 * uColorBoost, 0.0, 1.0));
          col = mix(col, colOrchidPurp, clamp(purpleLobe * 0.86 * uColorBoost, 0.0, 1.0));
          col = mix(col, colAzureBlue, clamp(azureBelly * 0.82 * uColorBoost, 0.0, 1.0));
          col = mix(col, colRoyalCobalt, clamp(cobaltSlash * 0.94 * uColorBoost, 0.0, 1.0));
          col = mix(col, colRoseCoral, clamp(roseCrest * 0.78 * uColorBoost, 0.0, 1.0));
          col = mix(col, colLilacGlow, lilacRim * 0.50);

          vec3 Lkey = normalize(vec3(-0.48 + uMouse.x * 0.20, 0.60 + uMouse.y * 0.16, 0.64));
          float wrap = clamp(dot(N, Lkey) * 0.48 + 0.52, 0.0, 1.0);
          vec3 shadowTint = vec3(0.76, 0.78, 0.91);
          col *= mix(shadowTint, vec3(1.03, 1.03, 1.04), smoothstep(0.08, 0.92, wrap));

          // Soft specular glass sheen for non-sphere solid silk cores too
          vec3 H = normalize(Lkey + V);
          float spec = pow(max(dot(N, H), 0.0), 36.0) * (1.0 - uSoftEdge) * 0.26;
          col += vec3(1.0) * spec;

          float softEdge = mix(1.0, smoothstep(0.03, 0.44, NdotV), uSoftEdge);
          float alpha = clamp(0.90 * softEdge, 0.0, 0.95) * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

  // (B) Exact Planet Outer Frosted-Crystal Glass Shell Shader (from planet.js)
  const makeFrostedShellMat = ({ isSphere = true, baseAlpha = 0.26, rimAlpha = 0.82 } = {}) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        uMouse: shared.uMouse,
        uScroll: shared.uScroll,
        uOpacity: shared.uOpacity,
        uIsSphere: { value: isSphere ? 1.0 : 0.0 },
        uBaseAlpha: { value: baseAlpha },
        uRimAlpha: { value: rimAlpha },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vObjPos;
        void main() {
          vObjPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform float uOpacity;
        uniform float uIsSphere;
        uniform float uBaseAlpha;
        uniform float uRimAlpha;

        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vObjPos;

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

          float rimSweep = sin(atan(N.y, N.x) + uTime * 0.18 + uScroll * 1.1) * 0.5 + 0.5;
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

          float edgeFeather = mix(1.0, smoothstep(0.0, 0.09, NdotV), uIsSphere);
          float shellAlpha = mix(uBaseAlpha, uRimAlpha, fresnel) + shadowCrescent * 0.12 + softWindow * 0.14;
          shellAlpha = clamp(shellAlpha * edgeFeather, 0.0, 0.90) * uOpacity;

          gl_FragColor = vec4(col, shellAlpha);
        }
      `,
    });

  // (C) Exact Layer 3 Satin Clearcoat + Iridescence Glaze (from planet.js)
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.09,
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

  // (D) Exact White-and-Blue Carrara Marble Moon Shader (from planet.js)
  const marbleMoonMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: shared.uOpacity,
      uTime: shared.uTime,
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
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      ${noiseChunk}

      float fbm5(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 5; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(0.19, -0.15, 0.13);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        vec3 p = normalize(vLocalPos) * 2.7;

        float turb = fbm5(p);
        float detail = fbm5(p * 2.4 + vec3(turb * 1.4, -turb * 1.1, 0.6));
        float grain = noise3(p * 9.5);

        float band1 = abs(sin((p.x * 1.4 + p.y * 1.85 + turb * 4.4) * 3.14159));
        float veinMain = pow(1.0 - band1, 5.2);

        float band2 = abs(sin((p.z * 1.9 - p.y * 1.3 + detail * 3.4) * 3.14159));
        float veinFine = pow(1.0 - band2, 8.2);

        vec3 colMarbleWhite = vec3(0.955, 0.968, 0.992);
        vec3 colBlueCloud   = vec3(0.735, 0.825, 0.960);
        vec3 colBlueVein    = vec3(0.255, 0.435, 0.855);
        vec3 colDeepSlate   = vec3(0.175, 0.275, 0.565);

        vec3 albedo = mix(colMarbleWhite, colBlueCloud, smoothstep(0.32, 0.78, turb) * 0.48);
        albedo = mix(albedo, colBlueVein, clamp(veinFine * 0.56 + veinMain * 0.62, 0.0, 1.0));
        albedo = mix(albedo, colDeepSlate, pow(veinMain, 2.1) * 0.50);
        albedo += (grain - 0.5) * 0.035;

        vec3 Lkey = normalize(vec3(-0.55, 0.65, 0.65));
        vec3 Lrim = normalize(vec3(0.70, -0.35, 0.45));
        float wrap = clamp(dot(N, Lkey) * 0.55 + 0.45, 0.0, 1.0);

        vec3 shadowTint = vec3(0.54, 0.62, 0.79);
        vec3 lit = albedo * mix(shadowTint, vec3(1.04, 1.04, 1.06), smoothstep(0.08, 0.92, wrap));

        vec3 H = normalize(Lkey + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.34;
        float rimLight = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0) * clamp(dot(N, Lrim) * 0.5 + 0.5, 0.0, 1.0);
        lit += vec3(1.0) * spec + vec3(0.72, 0.84, 1.0) * rimLight * 0.28;

        gl_FragColor = vec4(lit, uOpacity);
      }
    `,
  });

  // (E) Exact Behind-the-Glass Frosted Blurred Moon Pass (THREE.GreaterDepth)
  const marbleMoonBlurMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: shared.uOpacity },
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
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
        float blurDisk = pow(ndotv, 1.9);
        vec3 col = mix(vec3(0.58, 0.68, 0.92), vec3(0.96, 0.97, 1.0), smoothstep(0.15, 0.85, ndotv));
        gl_FragColor = vec4(col, blurDisk * uOpacity * 0.62);
      }
    `,
  });

  // (F) Clean deep-cobalt & mineral-jade watch hand materials (for refined clock hands)
  const handCobaltMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x1e358f),
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 0.9,
    envMap: studioEnvMap,
    envMapIntensity: 1.1,
    transparent: true,
    opacity: 0.94,
  });

  const handAccentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x6d42e8),
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 0.9,
    envMap: studioEnvMap,
    envMapIntensity: 1.1,
    transparent: true,
    opacity: 0.94,
  });

  return {
    shared,
    sphereSilkCore: makeSilkCoreMat({ softSphereEdge: true, colorBoost: 1.0, phaseOffset: 0.0 }),
    shapeSilkCore: makeSilkCoreMat({ softSphereEdge: false, colorBoost: 0.96, phaseOffset: 0.4 }),
    shapeSilkSoft: makeSilkCoreMat({ softSphereEdge: false, colorBoost: 0.56, phaseOffset: 1.6 }),
    sphereFrostedShell: makeFrostedShellMat({ isSphere: true, baseAlpha: 0.26, rimAlpha: 0.82 }),
    shapeFrostedShell: makeFrostedShellMat({ isSphere: false, baseAlpha: 0.34, rimAlpha: 0.86 }),
    glazeMat,
    marbleMoonMat,
    marbleMoonBlurMat,
    handCobaltMat,
    handAccentMat,
  };
}

// Helper: pairs an inner silk-core mesh inside a slightly larger frosted-glass outer shell + glaze
function createPlanetGlassVolume(innerGeo, outerGeo, coreMat, shellMat, glazeMat) {
  const wrap = new THREE.Group();
  const coreMesh = new THREE.Mesh(innerGeo, coreMat);
  coreMesh.renderOrder = 1;
  const shellMesh = new THREE.Mesh(outerGeo, shellMat);
  shellMesh.renderOrder = 2;
  const glazeMesh = new THREE.Mesh(outerGeo, glazeMat);
  glazeMesh.scale.setScalar(1.008);
  glazeMesh.renderOrder = 3;
  wrap.add(coreMesh, shellMesh, glazeMesh);
  return wrap;
}

// ---------------------------------------------------------------------------
// 4. Icon 0: Simple Slim 2 Interlocking Gears (Homepage Planet Glass Material)
// ---------------------------------------------------------------------------
function createSimpleGearShape(outerR, innerR, holeR, teeth) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.46;
    const a4 = a0 + step * 0.56;
    const a5 = a0 + step * 0.88;

    if (i === 0) {
      shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    } else {
      shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    }
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    shape.lineTo(Math.cos(a5) * innerR, Math.sin(a5) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function buildTwoGearsIcon(lib) {
  const group = new THREE.Group();

  const makeGear = (outerR, innerR, holeR, teeth, coreMat) => {
    const outerShape = createSimpleGearShape(outerR, innerR, holeR, teeth);
    const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.028,
      bevelSegments: 5,
      curveSegments: 24,
    });
    outerGeo.center();

    // Slim inset smooth silk ring core inside the thin frosted glass gear
    const coreRing = new THREE.Shape();
    coreRing.absarc(0, 0, innerR * 0.86, 0, Math.PI * 2, false);
    const coreHole = new THREE.Path();
    coreHole.absarc(0, 0, holeR * 1.18, 0, Math.PI * 2, true);
    coreRing.holes.push(coreHole);

    const innerGeo = new THREE.ExtrudeGeometry(coreRing, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.016,
      bevelSegments: 4,
      curveSegments: 48,
    });
    innerGeo.center();

    return createPlanetGlassVolume(innerGeo, outerGeo, coreMat, lib.shapeFrostedShell, lib.glazeMat);
  };

  // Gear 1: Clean minimal 8-tooth gear (bottom-left)
  const gearA = makeGear(0.92, 0.72, 0.34, 8, lib.shapeSilkCore);
  gearA.position.set(-0.46, -0.18, 0.0);
  group.add(gearA);

  // Gear 2: Clean minimal 6-tooth meshing gear (upper-right)
  const gearB = makeGear(0.68, 0.52, 0.24, 6, lib.shapeSilkSoft);
  gearB.position.set(0.64, 0.52, 0.04);
  group.add(gearB);

  group.userData.animate = (elapsed) => {
    gearA.rotation.z = elapsed * 0.42;
    gearB.rotation.z = 0.32 - elapsed * 0.56; // Exact 8:6 gear ratio
  };

  return group;
}

// ---------------------------------------------------------------------------
// 5. Icon 1: Ultra-Simple Sculptural Glass Hourglass ("We work to your calendar")
//    Single continuous closed double-bulb silhouette matching reference —
//    strictly uses ONLY our Homepage Hero planet inner silk core + outer
//    frosted glass shell + glaze (zero extra shaders, caps, or parts!).
// ---------------------------------------------------------------------------
function createHourglassLathe(halfH, maxBulbR, waistR, segments = 96) {
  const pts = [];
  const crownSteps = 14;
  const bodySteps = 64;

  // Helper: smooth symmetrical organic pear-bulb hourglass radius at |y| in [0, halfH]
  const evalBulbR = (ny) => {
    // Tight organic waist at ny=0, swelling smoothly into full round bulbs peaking around ny=0.72
    const waistCurve = Math.pow(ny, 1.35);
    const swell = Math.sin(Math.pow(ny, 0.82) * Math.PI * 0.92);
    return waistR + (maxBulbR - waistR) * (0.18 * waistCurve + 0.82 * swell);
  };

  // Bottom closed rounded base (from axis r=0.001 out to lower bulb curve)
  const baseStartNy = 0.94;
  const baseEdgeR = evalBulbR(baseStartNy);
  for (let i = 0; i <= crownSteps; i++) {
    const t = i / crownSteps;
    const angle = t * (Math.PI * 0.5);
    const r = Math.max(0.001, Math.sin(angle) * baseEdgeR);
    const y = -halfH + (1 - Math.cos(angle)) * (halfH * (1 - baseStartNy));
    pts.push(new THREE.Vector2(r, y));
  }

  // Continuous double-bulb silhouette from bottom (-baseStartNy) through pinched waist (0) to top (+baseStartNy)
  for (let i = 1; i < bodySteps; i++) {
    const u = i / bodySteps;
    const nySigned = (u * 2 - 1) * baseStartNy;
    const ny = Math.abs(nySigned);
    const r = evalBulbR(ny);
    const y = nySigned * halfH;
    pts.push(new THREE.Vector2(r, y));
  }

  // Top closed rounded crown (curving smoothly back to axis r=0.001)
  for (let i = 0; i <= crownSteps; i++) {
    const t = i / crownSteps;
    const angle = (1 - t) * (Math.PI * 0.5);
    const r = Math.max(0.001, Math.sin(angle) * baseEdgeR);
    const y = halfH - (1 - Math.cos(angle)) * (halfH * (1 - baseStartNy));
    pts.push(new THREE.Vector2(r, y));
  }

  return new THREE.LatheGeometry(pts, segments);
}

function buildHourglassIcon(lib) {
  const group = new THREE.Group();

  // Single pure closed double-bulb outer glass silhouette (matches reference!)
  const outerGeo = createHourglassLathe(1.22, 0.72, 0.085, 96);
  // Nested inner silk core (same pure silhouette scaled softly inside, using ONLY our Hero planet inner material!)
  const innerGeo = createHourglassLathe(1.08, 0.60, 0.048, 84);

  const innerCore = new THREE.Mesh(innerGeo, lib.sphereSilkCore);
  innerCore.renderOrder = 1;
  group.add(innerCore);

  const outerGlass = new THREE.Mesh(outerGeo, lib.sphereFrostedShell);
  outerGlass.renderOrder = 2;
  group.add(outerGlass);

  const glazeShell = new THREE.Mesh(outerGeo, lib.glazeMat);
  glazeShell.scale.setScalar(1.006);
  glazeShell.renderOrder = 3;
  group.add(glazeShell);

  group.userData.animate = (elapsed) => {
    innerCore.rotation.y = elapsed * 0.28;
    group.rotation.z = Math.sin(elapsed * 0.5) * 0.04;
  };

  return group;
}

// ---------------------------------------------------------------------------
// 6. Icon 2: Exact Homepage Hero Planet + TWO Orbiting Marble Moons!
// ---------------------------------------------------------------------------
function buildHeroPlanetTwoMoonsIcon(lib) {
  const group = new THREE.Group();

  // Sphere sub-group (slowly spins inner core so Orchid/Cobalt/Rose silk glides cleanly)
  const sphereGroup = new THREE.Group();
  group.add(sphereGroup);

  // Layer 1: Exact r=0.86 inner silk sphere
  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.86, 96, 96), lib.sphereSilkCore);
  innerCore.renderOrder = 1;
  sphereGroup.add(innerCore);

  // Layer 2: Exact r=1.00 curved frosted-crystal outer glass shell
  const outerGlass = new THREE.Mesh(new THREE.SphereGeometry(1.0, 96, 96), lib.sphereFrostedShell);
  outerGlass.renderOrder = 2;
  sphereGroup.add(outerGlass);

  // Layer 3: Exact r=1.006 satin clearcoat & iridescence glaze
  const glazeShell = new THREE.Mesh(new THREE.SphereGeometry(1.006, 72, 72), lib.glazeMat);
  glazeShell.renderOrder = 3;
  sphereGroup.add(glazeShell);

  // Layer 4: Exact r=0.996 transparent depth occluder (ensures rings & moons pass cleanly behind planet!)
  const occluderMat = new THREE.MeshBasicMaterial({
    transparent: true,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  });
  const depthOccluder = new THREE.Mesh(new THREE.SphereGeometry(0.996, 64, 64), occluderMat);
  depthOccluder.renderOrder = 4;
  sphereGroup.add(depthOccluder);

  // Ring 1 (Primary Royal Cobalt -> Iris Purple hairline) + Moon 1
  const orbit1 = new THREE.Group();
  orbit1.rotation.set(1.18, 0.24, -0.28);
  group.add(orbit1);

  const ring1Uniforms = {
    uOpacity: lib.shared.uOpacity,
    uTime: lib.shared.uTime,
    uMoonAngle: { value: 0 },
  };
  const ring1Mat = new THREE.ShaderMaterial({
    uniforms: ring1Uniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vNormalView;
      void main() {
        vPos = position;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      uniform float uMoonAngle;
      varying vec3 vPos;
      varying vec3 vNormalView;
      void main() {
        float angle = atan(vPos.y, vPos.x);
        float delta = abs(atan(sin(angle - uMoonAngle), cos(angle - uMoonAngle)));
        float moonGap = smoothstep(0.10, 0.16, delta);
        float t = sin(angle + uTime * 0.22) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.145, 0.300, 0.910), vec3(0.545, 0.320, 1.000), t);
        float sheen = pow(clamp(dot(normalize(vNormalView), normalize(vec3(-0.3, 0.6, 0.75))), 0.0, 1.0), 6.0);
        col = mix(col, vec3(0.74, 0.82, 1.0), sheen * 0.40);
        float a = uOpacity * 0.85 * moonGap;
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const ring1Mesh = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.0045, 20, 200), ring1Mat);
  ring1Mesh.renderOrder = 5;
  orbit1.add(ring1Mesh);

  // Moon 1 (front solid Carrara marble + back GreaterDepth frosted blur pass)
  const moon1Pivot = new THREE.Group();
  orbit1.add(moon1Pivot);
  const moon1Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.108, 48, 48), lib.marbleMoonMat);
  moon1Mesh.position.set(1.30, 0, 0);
  moon1Mesh.renderOrder = 6;
  const moon1Blur = new THREE.Mesh(new THREE.SphereGeometry(0.144, 36, 36), lib.marbleMoonBlurMat);
  moon1Blur.position.set(1.30, 0, 0);
  moon1Blur.renderOrder = 6;
  moon1Pivot.add(moon1Mesh, moon1Blur);

  // Ring 2 (Outer Mineral Jade hairline on gently offset tilt) + Moon 2
  const orbit2 = new THREE.Group();
  orbit2.rotation.set(1.32, -0.34, 0.22);
  group.add(orbit2);

  const ring2Uniforms = {
    uOpacity: lib.shared.uOpacity,
    uTime: lib.shared.uTime,
    uMoonAngle: { value: Math.PI },
  };
  const ring2Mat = new THREE.ShaderMaterial({
    uniforms: ring2Uniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      uniform float uMoonAngle;
      varying vec3 vPos;
      void main() {
        float angle = atan(vPos.y, vPos.x);
        float delta = abs(atan(sin(angle - uMoonAngle), cos(angle - uMoonAngle)));
        float moonGap = smoothstep(0.085, 0.14, delta);
        float t = cos(angle - uTime * 0.16) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.059, 0.580, 0.478), vec3(0.320, 0.745, 0.695), t);
        float a = uOpacity * 0.78 * moonGap;
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const ring2Mesh = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.0032, 16, 200), ring2Mat);
  ring2Mesh.renderOrder = 5;
  orbit2.add(ring2Mesh);

  // Moon 2 (second sculpted white-and-blue marble moon orbiting on outer ring!)
  const moon2Pivot = new THREE.Group();
  orbit2.add(moon2Pivot);
  const moon2Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.088, 48, 48), lib.marbleMoonMat);
  moon2Mesh.position.set(1.48, 0, 0);
  moon2Mesh.renderOrder = 6;
  const moon2Blur = new THREE.Mesh(new THREE.SphereGeometry(0.118, 36, 36), lib.marbleMoonBlurMat);
  moon2Blur.position.set(1.48, 0, 0);
  moon2Blur.renderOrder = 6;
  moon2Pivot.add(moon2Mesh, moon2Blur);

  group.userData.animate = (elapsed) => {
    innerCore.rotation.y = elapsed * 0.24;
    innerCore.rotation.z = Math.sin(elapsed * 0.2) * 0.12;

    const a1 = 0.65 + elapsed * 0.42;
    moon1Pivot.rotation.z = a1;
    ring1Uniforms.uMoonAngle.value = a1;
    moon1Mesh.rotation.y = elapsed * 0.5;

    const a2 = 3.6 - elapsed * 0.31;
    moon2Pivot.rotation.z = a2;
    ring2Uniforms.uMoonAngle.value = a2;
    moon2Mesh.rotation.y = -elapsed * 0.45;
  };

  return group;
}

// ---------------------------------------------------------------------------
// 7. Icon 3: Simple 3D Pie Chart (Homepage Planet Frosted Glass + Silk Core)
// ---------------------------------------------------------------------------
function createPieSliceShape(radius, a0, a1) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, radius, a0, a1, false);
  shape.lineTo(0, 0);
  shape.closePath();
  return shape;
}

function buildSimplePieChartIcon(lib) {
  const group = new THREE.Group();

  const makeSlice = (radius, a0, a1, depth, coreMat) => {
    const outerGeo = new THREE.ExtrudeGeometry(createPieSliceShape(radius, a0, a1), {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.055,
      bevelSegments: 7,
      curveSegments: 56,
    });
    outerGeo.translate(0, 0, -depth * 0.5);

    const innerGeo = new THREE.ExtrudeGeometry(
      createPieSliceShape(radius * 0.88, a0 + 0.04, a1 - 0.04),
      {
        depth: depth * 0.64,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.035,
        bevelSegments: 5,
        curveSegments: 48,
      }
    );
    innerGeo.translate(0, 0, -depth * 0.32);

    return createPlanetGlassVolume(innerGeo, outerGeo, coreMat, lib.shapeFrostedShell, lib.glazeMat);
  };

  // Main 75% frosted-pearl pie body (soft silk core inside frosted glass)
  const majorStart = Math.PI * 0.34;
  const majorEnd = Math.PI * 1.84;
  const majorSlice = makeSlice(1.12, majorStart, majorEnd, 0.32, lib.shapeSilkSoft);
  group.add(majorSlice);

  // Separated 25% active slice (vivid Hero planet Orchid/Cobalt silk core inside frosted glass)
  const minorStart = -Math.PI * 0.14;
  const minorEnd = Math.PI * 0.32;
  const minorMid = (minorStart + minorEnd) * 0.5;
  const minorSlice = makeSlice(1.14, minorStart, minorEnd, 0.36, lib.shapeSilkCore);
  group.add(minorSlice);

  const dirX = Math.cos(minorMid);
  const dirY = Math.sin(minorMid);

  group.userData.animate = (elapsed) => {
    const offset = 0.19 + 0.065 * Math.sin(elapsed * 1.35);
    minorSlice.position.set(dirX * offset, dirY * offset, 0.06);
  };

  return group;
}

// ---------------------------------------------------------------------------
// 8. Mount Full-Bleed Atmospheric Background + Compact Planet-Glass Icons
// ---------------------------------------------------------------------------
export function mountEmbeddedIcons(bgCanvas, stageSlot) {
  if (!bgCanvas) return null;

  const getSize = () => ({
    w: bgCanvas.clientWidth || window.innerWidth,
    h: bgCanvas.clientHeight || window.innerHeight,
  });

  let { w, h } = getSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const renderer = new THREE.WebGLRenderer({
    canvas: bgCanvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  // Pass 1: Exact Homepage Hero Atmospheric Background
  const heroBg = createHeroBackgroundPass(w, h);

  // Pass 2: 3D Planet-Glass Icons Scene
  const iconScene = new THREE.Scene();
  const iconCamera = new THREE.PerspectiveCamera(32, w / Math.max(1, h), 0.1, 80);
  // Pulled back comfortably so all 4 icons sit compact & refined with generous breathing room!
  iconCamera.position.set(0, 0, 10.6);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(-4.8, 6.2, 7.2);
  iconScene.add(keyLight);

  const coolRim = new THREE.DirectionalLight(0x7fb4ff, 1.4);
  coolRim.position.set(5.8, -2.5, 4.2);
  iconScene.add(coolRim);

  const ambient = new THREE.AmbientLight(0xf3f5fc, 0.78);
  iconScene.add(ambient);

  const studioEnv = createPlanetStudioEnv(renderer);
  const lib = createPlanetShaderLibrary(studioEnv);

  const stageRoot = new THREE.Group();
  iconScene.add(stageRoot);

  const icons = [
    buildTwoGearsIcon(lib),
    buildHourglassIcon(lib),
    buildHeroPlanetTwoMoonsIcon(lib),
    buildSimplePieChartIcon(lib),
  ];

  icons.forEach((icon, idx) => {
    icon.visible = idx === 0;
    icon.scale.setScalar(idx === 0 ? 1 : 0.001);
    stageRoot.add(icon);
  });

  // Align stageRoot dynamically to exact center of .embedded-stage-col
  const syncStagePosition = () => {
    if (!stageSlot) return;
    const canvasRect = bgCanvas.getBoundingClientRect();
    const slotRect = stageSlot.getBoundingClientRect();
    if (canvasRect.width < 1 || canvasRect.height < 1) return;

    const cx = (slotRect.left + slotRect.width * 0.5 - canvasRect.left) / canvasRect.width;
    const cy = (slotRect.top + slotRect.height * 0.5 - canvasRect.top) / canvasRect.height;

    const ndcX = cx * 2 - 1;
    const ndcY = -(cy * 2 - 1);

    const vFovRad = (iconCamera.fov * Math.PI) / 180;
    const visH = 2 * Math.tan(vFovRad * 0.5) * iconCamera.position.z;
    const visW = visH * iconCamera.aspect;

    stageRoot.position.x = ndcX * (visW * 0.5);
    stageRoot.position.y = ndcY * (visH * 0.5);

    // Compact, restrained sculptural scale across desktop & mobile
    const slotRatio = Math.min(slotRect.width, slotRect.height) / Math.max(1, canvasRect.height);
    const fitScale = Math.max(0.66, Math.min(0.94, slotRatio * 1.48));
    stageRoot.userData.baseScale = fitScale;
  };

  stageRoot.userData.baseScale = 0.88;
  syncStagePosition();

  // Morph transition state (old-version sculptural implode -> expand transition)
  let activeIndex = 0;
  let fromIndex = 0;
  let toIndex = 0;
  let isMorphing = false;
  let morphStart = 0;
  const MORPH_DURATION = 740;

  // Interactive cursor tracking
  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5, vel: 0 };
  const onPointerMoveGlobal = (e) => {
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    const dx = nx - mouse.tx;
    const dy = ny - mouse.ty;
    mouse.vel = Math.min(1.0, mouse.vel + Math.hypot(dx, dy) * 5.0);
    mouse.tx = nx;
    mouse.ty = ny;
  };
  window.addEventListener('pointermove', onPointerMoveGlobal, { passive: true });

  // Drag-to-orbit quaternion physics on stageSlot
  const dragQuat = new THREE.Quaternion();
  const deltaQuat = new THREE.Quaternion();
  const axisX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);
  const baseEuler = new THREE.Euler(-0.14, 0.24, -0.03);
  const eulerQuat = new THREE.Quaternion();

  const drag = { active: false, id: -1, x: 0, y: 0, vx: 0, vy: 0 };
  const applyDragSpin = (dx, dy) => {
    deltaQuat.setFromAxisAngle(axisY, dx * 0.0085);
    dragQuat.premultiply(deltaQuat);
    deltaQuat.setFromAxisAngle(axisX, dy * 0.0085);
    dragQuat.premultiply(deltaQuat);
  };

  if (stageSlot) {
    stageSlot.style.cursor = 'grab';
    stageSlot.style.touchAction = 'pan-y';

    stageSlot.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag.active = true;
      drag.id = e.pointerId;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.vx = 0;
      drag.vy = 0;
      try {
        stageSlot.setPointerCapture(e.pointerId);
      } catch (_) {}
      stageSlot.style.cursor = 'grabbing';
    });

    stageSlot.addEventListener('pointermove', (e) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.vx = dx;
      drag.vy = dy;
      applyDragSpin(dx, dy);
    });

    const endDrag = (e) => {
      if (e.pointerId !== drag.id) return;
      drag.active = false;
      stageSlot.style.cursor = 'grab';
    };
    stageSlot.addEventListener('pointerup', endDrag);
    stageSlot.addEventListener('pointercancel', endDrag);
  }

  let isVisible = true;
  let rafId = 0;
  const startTime = performance.now();

  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutBackSoft = (t) => {
    const c1 = 1.05;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  const renderFrame = (now) => {
    rafId = 0;
    const elapsed = (now - startTime) * 0.001;

    mouse.cx += (mouse.tx - mouse.cx) * 0.06;
    mouse.cy += (mouse.ty - mouse.cy) * 0.06;
    mouse.vel *= 0.92;

    heroBg.uniforms.uTime.value = elapsed;
    heroBg.uniforms.uMouse.value.set(mouse.cx, mouse.cy);
    heroBg.uniforms.uMouseVel.value = mouse.vel;

    const ndcPointerX = mouse.cx * 2 - 1;
    const ndcPointerY = (1 - mouse.cy) * 2 - 1;

    lib.shared.uTime.value = elapsed;
    lib.shared.uMouse.value.set(ndcPointerX, -ndcPointerY);

    for (let i = 0; i < icons.length; i++) {
      if (icons[i].visible && icons[i].userData.animate) {
        icons[i].userData.animate(elapsed);
      }
    }

    // Old-version sculptural implode -> expand morph transition
    if (isMorphing) {
      const rawT = Math.min(1, (now - morphStart) / MORPH_DURATION);
      const outIcon = icons[fromIndex];
      const inIcon = icons[toIndex];

      if (rawT < 0.46) {
        const p = easeInOutCubic(rawT / 0.46);
        outIcon.visible = true;
        outIcon.scale.setScalar(Math.max(0.001, 1 - p * 0.88));
        outIcon.rotation.y = p * 1.15;
        outIcon.rotation.z = p * 0.34;
        lib.shared.uOpacity.value = 1 - p * 0.82;
        lib.handCobaltMat.opacity = 0.94 * (1 - p * 0.85);
        lib.handAccentMat.opacity = 0.94 * (1 - p * 0.85);

        inIcon.visible = false;
        inIcon.scale.setScalar(0.001);
      } else {
        outIcon.visible = false;
        outIcon.scale.setScalar(0.001);
        outIcon.rotation.set(0, 0, 0);

        const p = Math.min(1, (rawT - 0.46) / 0.54);
        const s = easeOutBackSoft(p);
        inIcon.visible = true;
        inIcon.scale.setScalar(Math.max(0.001, 0.14 + s * 0.86));
        inIcon.rotation.y = -(1 - easeInOutCubic(p)) * 1.05;
        inIcon.rotation.z = -(1 - easeInOutCubic(p)) * 0.28;
        const op = Math.min(1, 0.18 + p * 0.92);
        lib.shared.uOpacity.value = op;
        lib.handCobaltMat.opacity = 0.94 * op;
        lib.handAccentMat.opacity = 0.94 * op;
      }

      if (rawT >= 1) {
        isMorphing = false;
        activeIndex = toIndex;
        lib.shared.uOpacity.value = 1.0;
        lib.handCobaltMat.opacity = 0.94;
        lib.handAccentMat.opacity = 0.94;
        icons.forEach((ic, idx) => {
          ic.visible = idx === activeIndex;
          ic.scale.setScalar(idx === activeIndex ? 1 : 0.001);
          ic.rotation.set(0, 0, 0);
        });
      }
    }

    const baseScale = stageRoot.userData.baseScale || 0.88;
    const breath = 1.0 + Math.sin(elapsed * 0.85) * 0.01;
    stageRoot.scale.setScalar(baseScale * breath);

    // Subtle poised tilt (smaller angle on clock & planet so faces read crisply!)
    const targetTiltY = activeIndex === 1 ? 0.18 : 0.24;
    const targetTiltX = activeIndex === 1 ? -0.1 : -0.14;
    baseEuler.y += (targetTiltY + Math.sin(elapsed * 0.34) * 0.12 + ndcPointerX * 0.26 - baseEuler.y) * 0.04;
    baseEuler.x += (targetTiltX + Math.cos(elapsed * 0.28) * 0.05 + ndcPointerY * 0.18 - baseEuler.x) * 0.04;
    baseEuler.z = -0.02 + Math.sin(elapsed * 0.24) * 0.02;

    if (!drag.active && (Math.abs(drag.vx) > 0.01 || Math.abs(drag.vy) > 0.01)) {
      applyDragSpin(drag.vx, drag.vy);
      drag.vx *= 0.93;
      drag.vy *= 0.93;
    }

    stageRoot.quaternion.multiplyQuaternions(dragQuat, eulerQuat.setFromEuler(baseEuler));

    renderer.clear();
    renderer.render(heroBg.bgScene, heroBg.bgCamera);
    renderer.clearDepth();
    renderer.render(iconScene, iconCamera);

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
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h, false);
    heroBg.uniforms.uResolution.value.set(w, h);
    iconCamera.aspect = w / Math.max(1, h);
    iconCamera.updateProjectionMatrix();
    syncStagePosition();
    kick();
  };

  const ro = new ResizeObserver(handleResize);
  ro.observe(bgCanvas);
  if (stageSlot) ro.observe(stageSlot);
  window.addEventListener('resize', handleResize, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) {
        syncStagePosition();
        kick();
      }
    },
    { threshold: 0.02 }
  );
  io.observe(bgCanvas);

  kick();

  return {
    choose(index) {
      const target = Math.max(0, Math.min(icons.length - 1, index));
      if (target === toIndex && (isMorphing || target === activeIndex)) return;
      fromIndex = isMorphing ? toIndex : activeIndex;
      toIndex = target;
      morphStart = performance.now();
      isMorphing = true;
      kick();
    },
    getActive() {
      return isMorphing ? toIndex : activeIndex;
    },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMoveGlobal);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    },
  };
}
