import * as THREE from 'three';

/**
 * Gravino v2 — Interactive Atmospheric Mesh + Unified Full-Page 3D Particle Field
 *
 * Renders two cleanly layered passes inside `#bg-canvas` (z-index: 1, behind typography):
 *  Pass 1: Smooth interactive Cobalt / Iris-Lavender / Mineral-Jade atmospheric mesh.
 *  Pass 2: Unified 16,500 white & pastel-light 3D particle system adapted directly from
 *          Gravino's original `app4.js`:
 *           - Stage 1: Wide tilted concentric gravitational orbits spreading across the page
 *           - Scroll Transition: Quadratic Bezier expansion filling the full 3D viewport
 *           - Stage 2: Wide diagonal orbital dust belt sweeping across Stage 2
 *           - Interactive 3D mouse radial push + tangential gravity swirl
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export class AtmosphericBackground {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.aspect = this.width / Math.max(1, this.height);

    this.targetMouse = { x: 0.5, y: 0.5 };
    this.currentMouse = { x: 0.5, y: 0.5 };
    this.mouseNdc = { x: 99, y: 99 };
    this.mouseVel = 0;
    this.targetScroll = 0;
    this.currentScroll = 0;
    this.targetSec2 = 0;
    this.currentSec2 = 0;

    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initGradientPass();
    this._initParticlePass();
    this._bindEvents();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.autoClear = false;
  }

  _initGradientPass() {
    this.bgScene = new THREE.Scene();
    this.bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(this.width, this.height) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uMouseVel: { value: 0 },
      uScroll: { value: 0 },
    };

    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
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
          vec2 flowPos = p * 1.15 + cursorWarp + vec2(t * 0.45, -t * 0.32 - uScroll * 0.28);

          float n1 = fbm(flowPos);
          float n2 = fbm(flowPos * 1.35 + vec2(n1 * 0.65, -n1 * 0.55) + vec2(-t * 0.3, t * 0.25));
          vec2 warpedUv = uv + vec2(n1, n2) * 0.09 + cursorWarp * 0.34;

          // Slightly richer atmospheric mist (~7% deeper) so luminous white & light particles gleam clearly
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

          col = mix(col, col * vec3(0.96, 0.966, 0.985), smoothstep(0.15, 0.75, uScroll));

          float cursorGlow = exp(-distMouse * distMouse * 3.8);
          col = mix(col, vec3(0.975, 0.982, 0.998), cursorGlow * 0.22);

          col += dither(gl_FragCoord.xy + fract(uTime) * 17.0) * (1.25 / 255.0);
          col = clamp(col, 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.quad = new THREE.Mesh(geo, mat);
    this.bgScene.add(this.quad);
  }

  /**
   * Unified Full-Page 3D White & Light Particle Field (ported from Gravino's original app4.js)
   */
  _initParticlePass() {
    this.pScene = new THREE.Scene();
    this.pFov = 38;
    this.pCamZ = 14;
    this.pCamera = new THREE.PerspectiveCamera(this.pFov, this.aspect, 0.1, 120);
    this.pCamera.position.set(0, 0, this.pCamZ);

    // Stage 1 tilted orbital frame (anchored gently toward left-center hero planet, spreading across full screen)
    this.trackGroup = new THREE.Group();
    this.trackGroup.position.set(-2.3, 1.15, 0);
    this.trackGroup.rotation.set(Math.PI / 7.5, 0.08, -Math.PI / 11);
    this.trackGroup.updateMatrixWorld(true);

    // Stage 2 wide diagonal orbital dust belt centered behind the zoomed planet & rings
    this.ringsGroup = new THREE.Group();
    this.ringsGroup.position.set(0, 0.05, -0.5);
    this.ringsGroup.rotation.set(1.14, 0.18, -0.26);
    this.ringsGroup.updateMatrixWorld(true);

    const particleCount = 16500;
    const ringRadii = [2.4, 4.1, 6.0, 8.2];

    const h1Positions = new Float32Array(particleCount * 3);
    const hExpPositions = new Float32Array(particleCount * 3);
    const h2Positions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pSizes = new Float32Array(particleCount);
    const pOffsets = new Float32Array(particleCount * 3);
    const pAlphas = new Float32Array(particleCount);

    // Deterministic PRNG for clean consistent distribution
    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Pure luminous White + Whisper-Light pastel colors (Ice-Sky, Frosted Lavender, Pale Mint-Jade)
    const lightPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#f4f8ff'),
      new THREE.Color('#dff0ff'),
      new THREE.Color('#efe7ff'),
      new THREE.Color('#dcf7f1'),
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      // 1. Stage 1: Wide concentric orbital field + cubic radial spread across entire viewport
      const targetRing = ringRadii[Math.floor(rand() * ringRadii.length)];
      const randR = rand() - 0.5;
      const radiusOffset = Math.sign(randR) * Math.pow(Math.abs(randR), 2.5) * 14.5;
      const radius1 = Math.max(1.2, targetRing + radiusOffset);
      const theta1 = rand() * Math.PI * 2;
      const randY = rand() - 0.5;
      const verticalSpread = Math.sign(randY) * Math.pow(Math.abs(randY), 2.4) * 7.5;

      h1Positions[i3] = Math.cos(theta1) * radius1;
      h1Positions[i3 + 1] = verticalSpread;
      h1Positions[i3 + 2] = Math.sin(theta1) * radius1;

      // 2. Scroll Expansion: Wide 3D cloud filling the entire screen during travel
      hExpPositions[i3] = (rand() - 0.5) * 32.0;
      hExpPositions[i3 + 1] = (rand() - 0.5) * 20.0;
      hExpPositions[i3 + 2] = (rand() - 0.5) * 16.0 + 3.0;

      // 3. Stage 2: Wide diagonal orbital dust belt sweeping across the entire viewport
      const radius2 = 2.9 + Math.pow(rand(), 1.15) * 12.5;
      const theta2 = rand() * Math.PI * 2;
      const ySpread2 = (0.25 + (radius2 - 2.6) * 0.14) * (rand() - 0.5) * 2.2;

      h2Positions[i3] = Math.cos(theta2) * radius2;
      h2Positions[i3 + 1] = Math.sin(theta2) * radius2;
      h2Positions[i3 + 2] = ySpread2;

      const col = lightPalette[Math.floor(rand() * lightPalette.length)];
      pColors[i3] = col.r;
      pColors[i3 + 1] = col.g;
      pColors[i3 + 2] = col.b;

      pSizes[i] = rand() > 0.82 ? rand() * 2.4 + 2.4 : rand() * 1.6 + 1.05;
      pOffsets[i3] = rand() * 0.28 + 0.12;       // orbital speed factor
      pOffsets[i3 + 1] = rand() * 100.0;         // phase offset
      pOffsets[i3 + 2] = rand() > 0.5 ? 1.0 : -1.0; // direction
      pAlphas[i] = rand() * 0.45 + 0.55;
    }

    const pGeometry = new THREE.BufferGeometry();
    pGeometry.setAttribute('position', new THREE.BufferAttribute(h1Positions, 3));
    pGeometry.setAttribute('aHero1Pos', new THREE.BufferAttribute(h1Positions, 3));
    pGeometry.setAttribute('aExpPos', new THREE.BufferAttribute(hExpPositions, 3));
    pGeometry.setAttribute('aHero2Pos', new THREE.BufferAttribute(h2Positions, 3));
    pGeometry.setAttribute('aColor', new THREE.BufferAttribute(pColors, 3));
    pGeometry.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));
    pGeometry.setAttribute('aOffset', new THREE.BufferAttribute(pOffsets, 3));
    pGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(pAlphas, 1));

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.pUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uSec2: { value: 0 },
      uDpr: { value: dpr },
      uTrackMatrix: { value: this.trackGroup.matrixWorld.clone() },
      uRingsMatrix: { value: this.ringsGroup.matrixWorld.clone() },
      uMouse3D: { value: new THREE.Vector3(999, 999, 0) },
    };

    const pMaterial = new THREE.ShaderMaterial({
      uniforms: this.pUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uMorph;
        uniform float uSec2;
        uniform float uDpr;
        uniform mat4 uTrackMatrix;
        uniform mat4 uRingsMatrix;
        uniform vec3 uMouse3D;

        attribute vec3 aHero1Pos;
        attribute vec3 aExpPos;
        attribute vec3 aHero2Pos;
        attribute vec3 aColor;
        attribute float aSize;
        attribute vec3 aOffset;
        attribute float aAlpha;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;

          // 1. Stage 1 wide orbital field
          vec3 pos1 = aHero1Pos;
          float angle1 = uTime * aOffset.x * 0.16 * aOffset.z;
          mat2 rot1 = mat2(cos(angle1), -sin(angle1), sin(angle1), cos(angle1));
          pos1.xz = rot1 * pos1.xz;
          pos1.y += sin(uTime * 0.45 + aOffset.y + pos1.x) * 0.06;
          pos1.z += cos(uTime * 0.35 + aOffset.y + pos1.y) * 0.06;
          vec4 wPos1 = uTrackMatrix * vec4(pos1, 1.0);

          // 2. Scroll expansion cloud filling the full viewport
          vec3 posExp = aExpPos;
          posExp.x += sin(uTime * 0.28 + aOffset.y) * 0.9;
          posExp.y += cos(uTime * 0.22 + aOffset.x * 8.0) * 0.9;

          // 3. Stage 2 wide diagonal dust belt
          vec3 pos2 = aHero2Pos;
          float angle2 = uTime * 0.045 * (0.7 + 0.5 * aOffset.x);
          mat2 rot2 = mat2(cos(angle2), -sin(angle2), sin(angle2), cos(angle2));
          pos2.xy = rot2 * pos2.xy;
          vec4 wPos2 = uRingsMatrix * vec4(pos2, 1.0);

          // Smooth Quadratic Bezier trajectory (exact original app4.js travel magic!)
          float t = smoothstep(0.0, 1.0, uMorph);
          float oneMinusT = 1.0 - t;
          vec3 worldPos = oneMinusT * oneMinusT * wPos1.xyz
                        + 2.0 * oneMinusT * t * posExp
                        + t * t * wPos2.xyz;

          // Interactive 3D mouse gravity swirl (gently parts & swirls particles near cursor)
          float mouseRadius = mix(2.4, 3.2, t);
          float pushStrength = mix(0.85, 1.15, t);
          float dist = distance(worldPos.xy, uMouse3D.xy);
          float force = smoothstep(mouseRadius, 0.0, dist);
          if (force > 0.0) {
            vec3 pushDir = normalize(vec3(worldPos.xy - uMouse3D.xy, 0.15));
            vec3 ringUp = vec3(0.0, 0.0, 1.0);
            vec3 swirl = cross(pushDir, ringUp);
            worldPos += mix(pushDir, swirl, 0.42) * force * pushStrength;
          }

          vec4 mvPosition = viewMatrix * vec4(worldPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          // Screen-space UV (0..1 left->right, 0..1 bottom->top) for exact organic region masking
          vec2 screenUv = (gl_Position.xy / max(0.0001, gl_Position.w)) * 0.5 + 0.5;

          // Per-particle organic jitter so particles scatter & feather naturally (zero sharp cut edge!)
          float organicJitter = (fract(aOffset.y * 0.3713) - 0.5) * 0.24;

          // Stage 1 marked region: lower-left diagonal triangle
          // Diagonal runs from (x=0.0, y=0.86) down-right to (x=0.80, y=0.0)
          float distAboveDiag1 = screenUv.y + 1.075 * screenUv.x - 0.86;
          float maskStage1 = 1.0 - smoothstep(-0.20, 0.18, distAboveDiag1 + organicJitter);

          // Stage 2 marked region: sweeping diagonal band from bottom-left to top-right
          // Upper-left edge ~(0,0.09)->(0.78,1.0), lower-right edge ~(0.37,0)->(1.0,0.88)
          float dBand2 = screenUv.y - 1.21 * screenUv.x + 0.18;
          float maskStage2 = 1.0 - smoothstep(0.13, 0.42, abs(dBand2 + organicJitter * 0.85));

          // Smoothly morph particle region from Stage 1 triangle -> Stage 2 diagonal stream
          // -> Section 2 soft lower-left glow behind the docked planet (keeping frosted card spotless!)
          float maskSec2 = 1.0 - smoothstep(0.16, 0.56, length((screenUv - vec2(0.17, 0.28)) * vec2(1.15, 1.0) + organicJitter * 0.35));
          float regionMask = mix(mix(maskStage1, maskStage2, t), maskSec2 * 0.85, uSec2);

          float depthAtten = 14.0 / max(2.5, -mvPosition.z);
          // Slightly finer, more refined particle size
          float baseSize = clamp(aSize * 2.08 * uDpr * depthAtten, 1.65 * uDpr, 7.2 * uDpr);

          // Crisp luminous twinkle modulated cleanly by the soft feathered region mask
          float twinkle = 0.78 + 0.22 * sin(uTime * 1.3 + aOffset.y * 2.0);
          vAlpha = aAlpha * twinkle * mix(0.92, 1.0, t) * regionMask;
          gl_PointSize = vAlpha > 0.01 ? baseSize : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - 0.5);
          if (dist > 0.5) discard;

          // Bright pure-white/light crystal core framed by a whisper-soft cool-periwinkle micro-rim
          // so white particles stay genuinely luminous and clearly legible on a light canvas!
          float outerMask = smoothstep(0.5, 0.14, dist);
          float innerCore = smoothstep(0.32, 0.05, dist);
          vec3 softEdgeTint = mix(vec3(0.62, 0.72, 0.92), vColor, 0.45);
          vec3 finalCol = mix(softEdgeTint, mix(vColor, vec3(1.0), 0.72), innerCore);

          gl_FragColor = vec4(finalCol, outerMask * vAlpha);
        }
      `,
    });

    this.particleSystem = new THREE.Points(pGeometry, pMaterial);
    this.pScene.add(this.particleSystem);
  }

  setMouseNormalized(nx, ny) {
    this.mouseNdc.x = clamp(nx, -1, 1);
    this.mouseNdc.y = clamp(ny, -1, 1);

    const ux = clamp(nx * 0.5 + 0.5, 0, 1);
    const uy = clamp(ny * 0.5 + 0.5, 0, 1);
    const dx = ux - this.targetMouse.x;
    const dy = uy - this.targetMouse.y;
    const speed = Math.sqrt(dx * dx + dy * dy);
    this.mouseVel = clamp(this.mouseVel + speed * 4.5, 0, 1.2);
    this.targetMouse.x = ux;
    this.targetMouse.y = uy;
  }

  setScrollProgress(p) {
    this.targetScroll = clamp(p, 0, 1);
  }

  setSection2Progress(s2) {
    this.targetSec2 = clamp(s2, 0, 1);
  }

  _bindEvents() {
    this._onResize = () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.aspect = this.width / Math.max(1, this.height);
      this.renderer.setSize(this.width, this.height, false);
      this.uniforms.uResolution.value.set(this.width, this.height);
      this.pCamera.aspect = this.aspect;
      this.pCamera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this._onResize, { passive: true });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.currentMouse.x = lerp(this.currentMouse.x, this.targetMouse.x, 1 - Math.exp(-3.2 * dt));
    this.currentMouse.y = lerp(this.currentMouse.y, this.targetMouse.y, 1 - Math.exp(-3.2 * dt));
    this.mouseVel = lerp(this.mouseVel, 0, 1 - Math.exp(-4.0 * dt));
    this.currentScroll = lerp(this.currentScroll, this.targetScroll, 1 - Math.exp(-7.5 * dt));
    this.currentSec2 = lerp(this.currentSec2, this.targetSec2, 1 - Math.exp(-7.0 * dt));

    // Update atmospheric gradient uniforms
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uMouse.value.set(this.currentMouse.x, this.currentMouse.y);
    this.uniforms.uMouseVel.value = this.mouseVel;
    this.uniforms.uScroll.value = this.currentScroll + this.currentSec2 * 0.5;

    // Update 3D particle uniforms (sync morph tightly with Hero -> Stage 2 -> Section 2)
    const morph = smoothstep(0.02, 0.72, this.currentScroll);
    this.pUniforms.uTime.value = elapsed;
    this.pUniforms.uMorph.value = morph;
    this.pUniforms.uSec2.value = this.currentSec2;

    // Subtle cursor tilt on orbital particle plane
    this.ringsGroup.rotation.x = 1.14 - (this.currentMouse.y - 0.5) * 0.22;
    this.ringsGroup.rotation.y = 0.18 + (this.currentMouse.x - 0.5) * 0.26;
    this.ringsGroup.updateMatrixWorld(true);
    this.pUniforms.uRingsMatrix.value.copy(this.ringsGroup.matrixWorld);

    // Project cursor to z = 0 world plane for 3D gravity swirl
    if (Math.abs(this.mouseNdc.x) <= 1.0 && Math.abs(this.mouseNdc.y) <= 1.0) {
      const vH = 2 * Math.tan(THREE.MathUtils.degToRad(this.pFov) / 2) * this.pCamZ;
      const vW = vH * this.aspect;
      const mx = (this.currentMouse.x - 0.5) * vW;
      const my = (this.currentMouse.y - 0.5) * vH;
      this.pUniforms.uMouse3D.value.set(mx, my, 0);
    }

    // Two-pass render: 1) Atmospheric Gradient, 2) Full-Page White & Light 3D Particles
    this.renderer.clear();
    this.renderer.render(this.bgScene, this.bgCamera);
    this.renderer.clearDepth();
    this.renderer.render(this.pScene, this.pCamera);
  }
}
