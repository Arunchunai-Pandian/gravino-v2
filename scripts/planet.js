import * as THREE from 'three';

/**
 * Gravino v2 — Sculpted Multi-Layer 3D Optical Glass Planet Engine
 *
 * Engineered for genuine Cinema4D/Redshift 3D spherical volume & physical depth:
 *  - Layer 1 (r = 0.78): Gently undulating 3D sculptural liquid-silk core (Royal Cobalt,
 *    Iris Purple, Rose-Coral & Mineral Jade folds) with real 3D vertex displacement &
 *    directional self-shading suspended physically inside the glass wall.
 *  - Layer 2 (r = 1.00): Thick curved frosted-crystal outer sphere with authentic 3-point
 *    studio lighting (upper-left softbox key, curved lower-right core shadow, cool rim bounce,
 *    thick curved refraction meniscus) — zero flat 2D circle feel, zero harsh glare.
 *  - Layer 3 (r = 1.006): Whisper-soft satin clearcoat & iridescence Fresnel glaze.
 *  - Stage 2: Royal Cobalt -> Iris Purple primary ring, Mineral Jade companion ring,
 *    and solid sculpted white-and-blue Carrara marble moon.
 *  - Zero load glitch: measures untransformed final layout geometry once Switzer loads.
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

export class GlassPlanetEngine {
  constructor(canvas, slotEl, blurEl = null) {
    this.canvas = canvas;
    this.slotEl = slotEl;
    this.blurEl = blurEl;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.aspect = this.width / Math.max(1, this.height);

    this.targetScroll = 0;
    this.currentScroll = 0;
    this.targetSec2Enter = 0;
    this.currentSec2Enter = 0;
    this.targetCapStep = 0;
    this.currentCapStep = 0;
    this.targetExitFade = 0;
    this.currentExitFade = 0;
    this.targetMouse = { x: 0, y: 0 };
    this.currentMouse = { x: 0, y: 0 };

    this.slotAnchor = { nx: 0.27, ny: 0.36, heightPx: 112 };
    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initSceneAndCamera();
    this._initStudioEnvironment();
    this._initGlassPlanet();
    this._initOrbitalSystem();
    this._initParticles();
    this._initContactShadow();

    this.measureSlot();
    this._bindEvents();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
  }

  _initSceneAndCamera() {
    this.scene = new THREE.Scene();
    this.fov = 34;
    this.camZ = 10;
    this.camera = new THREE.PerspectiveCamera(this.fov, this.aspect, 0.1, 100);
    this.camera.position.set(0, 0, this.camZ);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(-4.8, 6.2, 7.2);
    this.scene.add(keyLight);

    const coolRim = new THREE.DirectionalLight(0x7fb4ff, 1.4);
    coolRim.position.set(5.8, -2.5, 4.2);
    this.scene.add(coolRim);

    const ambient = new THREE.AmbientLight(0xf3f5fc, 0.75);
    this.scene.add(ambient);

    this.planetRoot = new THREE.Group();
    this.scene.add(this.planetRoot);
  }

  _initStudioEnvironment() {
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

    // Soft architectural gallery softbox key
    addPanel(0xffffff, 2.8, [-4.2, 6.8, 5.2], [0.75, -0.48, 0], [7.5, 3.6, 1]);
    // Cool cobalt & iris side bounce strips
    addPanel(0x527bff, 1.8, [8.6, -2.0, 2.0], [0, -Math.PI / 2.2, 0], [7.0, 8.5, 1]);
    addPanel(0xa960ff, 1.7, [-8.8, 1.5, 2.0], [0, Math.PI / 2.2, 0], [7.0, 8.5, 1]);
    // Dark negative-fill strips to sculpt curved 3D glass edge contrast
    addPanel(0x161e38, 1.0, [7.8, -5.2, -2.5], [-0.35, -1.1, 0], [4.5, 10.0, 1]);
    addPanel(0x1b2342, 1.0, [-7.8, -4.5, -3.0], [0.35, 1.1, 0], [4.5, 10.0, 1]);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.studioEnvMap = pmrem.fromScene(envScene, 0.028).texture;
    pmrem.dispose();
  }

  /**
   * True Multi-Layer 3D Glass Planet:
   *  1) Sculpted 3D inner liquid-silk core (r = 0.78) with subtle organic 3D surface ripples
   *     and directional self-shading so you see genuine 3D parallax & rotation inside the glass.
   *  2) Thick curved frosted-crystal outer sphere (r = 1.00) with strong 3-point spherical form
   *     shading (key, curved core shadow, cool bounced rim light, optical wall meniscus).
   *  3) Subtle physical satin clearcoat glaze (r = 1.006).
   */
  _initGlassPlanet() {
    this.sphereGroup = new THREE.Group();
    this.planetRoot.add(this.sphereGroup);

    // -----------------------------------------------------------------------
    // Layer 1: Exact Geometric Inner Sphere Matching Attached Reference
    // Smooth pearl-white sphere with sweeping Orchid-Purple -> Azure/Royal-Cobalt
    // -> Rose-Coral diagonal silk wave, rotating cleanly inside the outer glass shell.
    // -----------------------------------------------------------------------
    const innerGeo = new THREE.SphereGeometry(0.86, 128, 128);
    this.innerUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
    };

    const innerMat = new THREE.ShaderMaterial({
      uniforms: this.innerUniforms,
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
        uniform float uScroll;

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

          // Pure 3D Cartesian coordinates on the exact sphere (100% seamless 360° spin!)
          vec3 obj = normalize(vObjPos);
          float softFlow = fbm(obj * 1.45 + vec3(uTime * 0.08, -uTime * 0.05, uScroll * 0.45));

          // Seamless 360° continuous diagonal S-wave wrapping BOTH hemispheres so the
          // Orchid-Purple -> Azure/Royal-Cobalt -> Rose-Coral silk ribbon is always richly
          // visible at every rotation angle in Stage 1 and Stage 2!
          vec3 q = normalize(mix(obj, vec3(N.x, N.y, N.z), 0.34));
          float x = q.x;
          float y = q.y + (softFlow - 0.5) * 0.14;
          float z = q.z;

          // Continuous equatorial-tilted S-ribbon wrapping all the way around the sphere
          float curveY = -0.06 + 0.34 * x + 0.24 * sin(x * 2.2 - 0.35) + 0.18 * (z * x);
          float dRib = y - curveY;

          // Smooth front & back paired lobes so rotation continuously reveals fresh purple/cobalt/rose crests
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

          // Exact reference palette
          vec3 colPearlWhite  = vec3(0.978, 0.976, 0.994);
          vec3 colWarmPearl   = vec3(0.962, 0.954, 0.980);
          vec3 colOrchidPurp  = vec3(0.765, 0.365, 0.995);
          vec3 colSoftViolet  = vec3(0.750, 0.610, 0.985);
          vec3 colAzureBlue   = vec3(0.235, 0.555, 1.000);
          vec3 colRoyalCobalt = vec3(0.155, 0.265, 0.955);
          vec3 colRoseCoral   = vec3(0.850, 0.405, 0.540);
          vec3 colLilacGlow   = vec3(0.795, 0.665, 0.990);

          // Luminous clean pearl-white spherical base (matching reference's bright upper/lower halves!)
          vec3 col = mix(colPearlWhite, colWarmPearl, smoothstep(-0.4, 0.65, -y));

          // Soft violet halo under the ribbon
          float ribbonHalo = exp(-pow(dRib * 1.85, 2.0));
          col = mix(col, colSoftViolet, clamp(ribbonHalo * 0.48, 0.0, 1.0));

          // Orchid-purple flowing blooms
          col = mix(col, colOrchidPurp, clamp(purpleLobe * 0.86, 0.0, 1.0));

          // Electric azure belly & deep royal cobalt diagonal slash
          col = mix(col, colAzureBlue, clamp(azureBelly * 0.82, 0.0, 1.0));
          col = mix(col, colRoyalCobalt, clamp(cobaltSlash * 0.94, 0.0, 1.0));

          // Warm rose-coral crest tucked at upper-right of the cobalt slash
          col = mix(col, colRoseCoral, clamp(roseCrest * 0.78, 0.0, 1.0));

          // Soft lilac-lavender blush along lower-right rim
          col = mix(col, colLilacGlow, lilacRim * 0.50);

          // Refined 3D spherical volume shading (keeps the pure pearl feel while preserving 3D depth)
          vec3 Lkey = normalize(vec3(-0.48 + uMouse.x * 0.20, 0.60 + uMouse.y * 0.16, 0.64));
          float wrap = clamp(dot(N, Lkey) * 0.48 + 0.52, 0.0, 1.0);
          vec3 shadowTint = vec3(0.76, 0.78, 0.91);
          col *= mix(shadowTint, vec3(1.03, 1.03, 1.04), smoothstep(0.08, 0.92, wrap));

          // Soft feathered spherical edge sitting cleanly inside the outer thick crystal wall
          float softEdge = smoothstep(0.03, 0.44, NdotV);
          float alpha = clamp(0.90 * softEdge, 0.0, 0.94);

          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.innerCore = new THREE.Mesh(innerGeo, innerMat);
    this.innerCore.renderOrder = 1;
    this.sphereGroup.add(this.innerCore);

    // -----------------------------------------------------------------------
    // Layer 2: Thick Curved Frosted-Crystal Outer Glass Shell (r = 1.00)
    // True 3-Point Studio Sphere Shading + Curved Glass Wall Meniscus
    // -----------------------------------------------------------------------
    const outerGlassGeo = new THREE.SphereGeometry(1.0, 128, 128);
    this.glassUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
    };

    const outerGlassMat = new THREE.ShaderMaterial({
      uniforms: this.glassUniforms,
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

        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vObjPos;

        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewDir);
          float NdotV = clamp(dot(N, V), 0.0, 1.0);
          float grazing = 1.0 - NdotV;

          // 3-Point Studio Sphere Lighting Vectors
          vec3 Lkey = normalize(vec3(-0.56 + uMouse.x * 0.24, 0.64 + uMouse.y * 0.20, 0.56));
          vec3 Lrim = normalize(vec3(0.68, -0.52, -0.25)); // Cool back-rim kick on shadow edge!
          vec3 Lfill = normalize(vec3(0.45, -0.65, 0.60));

          float keyDiff = clamp(dot(N, Lkey), 0.0, 1.0);
          float keyWrap = clamp(dot(N, Lkey) * 0.5 + 0.5, 0.0, 1.0);

          // Curved thick-glass meniscus ring (outer 20% shell surrounding the r=0.79 inner core!)
          float fresnel = pow(grazing, 2.25);
          float meniscus = smoothstep(0.38, 0.84, grazing) * (1.0 - smoothstep(0.88, 0.995, grazing));
          float outerRim = pow(grazing, 5.2);

          // Distinct curved lower-right spherical core shadow (THE key 3D volume cue!)
          float shadowCrescent = smoothstep(0.62, 0.08, keyWrap);
          vec3 colLitPearl      = vec3(0.955, 0.962, 0.990);
          vec3 colShadowIndigo  = vec3(0.44, 0.50, 0.74);
          vec3 colGlassMeniscus = vec3(0.76, 0.82, 0.98);
          vec3 colRimBounce     = vec3(0.66, 0.86, 1.00);
          vec3 colVioletRefract = vec3(0.74, 0.56, 0.97);

          // Base curved frosted glass body shading (lit upper-left -> cool shaded lower-right)
          vec3 col = mix(colLitPearl, colShadowIndigo, shadowCrescent * 0.54);

          // Subtle internal refraction color shift along the thick glass wall
          float rimSweep = sin(atan(N.y, N.x) + uTime * 0.18 + uScroll * 1.1) * 0.5 + 0.5;
          vec3 wallTint = mix(colGlassMeniscus, colVioletRefract, rimSweep * 0.48);
          col = mix(col, wallTint, meniscus * 0.52);

          // Crisp dark-sapphire optical glass edge refraction on lower-right shadow side
          // (gives heavy sculpted crystal thickness without looking like a harsh outline!)
          float darkWall = meniscus * smoothstep(0.45, 0.05, keyWrap);
          col = mix(col, vec3(0.22, 0.28, 0.52), darkWall * 0.42);

          // Cool bounced rim light along the lower-right outer curvature (classic 3D studio rim!)
          float rimBounce = pow(grazing, 3.0) * clamp(dot(N, Lfill) * 0.65 + 0.35, 0.0, 1.0);
          col += colRimBounce * rimBounce * 0.34;

          // Curved soft architectural studio window reflection (soft, refined, zero blown-out blob)
          vec3 R = reflect(-V, N);
          vec3 winDir = normalize(vec3(-0.48 + uMouse.x * 0.22, 0.56 + uMouse.y * 0.18, 0.67));
          vec3 dWin = R - winDir;
          float softWindow = exp(-dot(vec2(dWin.x * 1.45 + dWin.y * 0.55, dWin.y * 2.1 - dWin.x * 0.45),
                                      vec2(dWin.x * 1.45 + dWin.y * 0.55, dWin.y * 2.1 - dWin.x * 0.45)) * 7.5);

          // Delicate upper-left curved glass edge highlight
          float topArc = smoothstep(0.62, 0.92, grazing) * smoothstep(0.10, 0.85, keyDiff);
          col += vec3(0.99, 0.995, 1.0) * (softWindow * 0.26 + topArc * 0.28);

          // Subtle luminous crystal silhouette rim
          col = mix(col, vec3(0.93, 0.95, 0.99), outerRim * 0.36);

          // Optical shell opacity: clearer in the center (revealing the 3D rotating inner core
          // AND subtly revealing COMMUNICATIONS underneath!), thicker around the curved glass wall
          float edgeFeather = smoothstep(0.0, 0.09, NdotV);
          float shellAlpha = mix(0.26, 0.82, fresnel) + shadowCrescent * 0.12 + softWindow * 0.14;
          shellAlpha = clamp(shellAlpha * edgeFeather, 0.0, 0.90);

          gl_FragColor = vec4(col, shellAlpha);
        }
      `,
    });

    this.outerGlass = new THREE.Mesh(outerGlassGeo, outerGlassMat);
    this.outerGlass.renderOrder = 2;
    this.sphereGroup.add(this.outerGlass);

    // -----------------------------------------------------------------------
    // Layer 3: Subtle Satin Clearcoat + Iridescence Glaze (r = 1.006)
    // -----------------------------------------------------------------------
    const glazeGeo = new THREE.SphereGeometry(1.006, 96, 96);
    const glazeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.07,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      iridescence: 0.55,
      iridescenceIOR: 1.36,
      iridescenceThicknessRange: [200, 480],
      envMap: this.studioEnvMap,
      envMapIntensity: 0.95,
      depthWrite: false,
    });
    this.glazeShell = new THREE.Mesh(glazeGeo, glazeMat);
    this.glazeShell.renderOrder = 3;
    this.sphereGroup.add(this.glazeShell);

    // -----------------------------------------------------------------------
    // Layer 4: Invisible Full-Sphere Depth Occluder (renderOrder = 4)
    // Writes exact r=0.996 sphere depth AFTER all 3 translucent planet layers
    // have drawn, so orbital rings & particles (renderOrder = 5) cleanly pass
    // BEHIND the back of the planet and razor-sharp IN FRONT OF the front!
    // -----------------------------------------------------------------------
    const occluderGeo = new THREE.SphereGeometry(0.996, 64, 64);
    const occluderMat = new THREE.MeshBasicMaterial({
      transparent: true,
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
    });
    this.depthOccluder = new THREE.Mesh(occluderGeo, occluderMat);
    this.depthOccluder.renderOrder = 4;
    this.sphereGroup.add(this.depthOccluder);
  }

  /**
   * Stage 2 Orbital System:
   *  - Primary Orbital Ring: Razor-thin Royal Cobalt -> Iris Purple hairline with a live
   *    clean angular halo gap around the orbiting moon (so the line NEVER enters the moon!)
   *  - Outer Companion Hairline Ring: Refined Mineral Jade Green
   *  - Solid Satellite Moon: Smaller sculpted white-and-blue Carrara marble sphere
   */
  _initOrbitalSystem() {
    this.orbitGroup = new THREE.Group();
    this.orbitGroup.rotation.set(1.18, 0.24, -0.28);
    this.planetRoot.add(this.orbitGroup);

    // Primary Orbital Ring: Razor-thin architectural Royal Cobalt -> Iris Purple hairline
    const ringGeo = new THREE.TorusGeometry(1.30, 0.0036, 20, 220);
    this.ringUniforms = {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uMoonAngle: { value: 0 },
    };
    this.ringMat = new THREE.ShaderMaterial({
      uniforms: this.ringUniforms,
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

          // Shortest angular distance to the orbiting marble moon -> creates a crisp clean gap
          // around the moon so the ring stops gracefully before the moon and never enters it!
          float delta = abs(atan(sin(angle - uMoonAngle), cos(angle - uMoonAngle)));
          float moonGap = smoothstep(0.088, 0.145, delta);

          float t = sin(angle + uTime * 0.22) * 0.5 + 0.5;

          vec3 colCobalt = vec3(0.145, 0.300, 0.910);
          vec3 colIris   = vec3(0.545, 0.320, 1.000);
          vec3 colLight  = vec3(0.740, 0.820, 1.000);

          vec3 col = mix(colCobalt, colIris, t);
          float sheen = pow(clamp(dot(normalize(vNormalView), normalize(vec3(-0.3, 0.6, 0.75))), 0.0, 1.0), 6.0);
          col = mix(col, colLight, sheen * 0.40);

          float finalAlpha = uOpacity * moonGap;
          if (finalAlpha < 0.005) discard;
          gl_FragColor = vec4(col, finalAlpha);
        }
      `,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, this.ringMat);
    this.ringMesh.renderOrder = 5;
    this.orbitGroup.add(this.ringMesh);

    const outerRingGeo = new THREE.TorusGeometry(1.47, 0.0022, 16, 220);
    this.outerRingUniforms = {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    };
    this.outerRingMat = new THREE.ShaderMaterial({
      uniforms: this.outerRingUniforms,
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
        varying vec3 vPos;
        void main() {
          float angle = atan(vPos.y, vPos.x) - uTime * 0.16;
          float t = cos(angle) * 0.5 + 0.5;
          vec3 colJade  = vec3(0.059, 0.580, 0.478);
          vec3 colMist  = vec3(0.320, 0.745, 0.695);
          vec3 col = mix(colJade, colMist, t);
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });
    this.outerRingMesh = new THREE.Mesh(outerRingGeo, this.outerRingMat);
    this.outerRingMesh.renderOrder = 5;
    this.orbitGroup.add(this.outerRingMesh);

    // Stage 2 Solid Satellite Moon: Refined smaller size (0.098), sculpted white/blue marble
    this.satellitePivot = new THREE.Group();
    this.orbitGroup.add(this.satellitePivot);

    const satGeo = new THREE.SphereGeometry(0.098, 64, 64);
    this.satUniforms = {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    };
    this.satMat = new THREE.ShaderMaterial({
      uniforms: this.satUniforms,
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

          float turb = fbm(p);
          float detail = fbm(p * 2.4 + vec3(turb * 1.4, -turb * 1.1, 0.6));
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
    this.satelliteMesh = new THREE.Mesh(satGeo, this.satMat);
    this.satelliteMesh.position.set(1.30, 0, 0);
    this.satelliteMesh.renderOrder = 6;
    this.satellitePivot.add(this.satelliteMesh);

    // Behind-the-Glass Frosted Blurred Moon Pass (THREE.GreaterDepth):
    // Renders ONLY on pixels where the marble moon passes behind the r=0.996 planet depth occluder,
    // turning the occluded portion into a soft, luminous blurred orb visible through the frosted glass!
    const satBlurGeo = new THREE.SphereGeometry(0.132, 48, 48);
    this.satBlurUniforms = {
      uOpacity: { value: 0 },
    };
    this.satBlurMat = new THREE.ShaderMaterial({
      uniforms: this.satBlurUniforms,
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
          // Soft Gaussian-like frosted glass blur profile (feathers smoothly to 0 at edge)
          float blurDisk = pow(ndotv, 1.9);
          // Soft diffused pale-cobalt & marble-white tint refracted through frosted crystal
          vec3 col = mix(vec3(0.58, 0.68, 0.92), vec3(0.96, 0.97, 1.0), smoothstep(0.15, 0.85, ndotv));
          gl_FragColor = vec4(col, blurDisk * uOpacity * 0.62);
        }
      `,
    });
    this.satelliteBlurMesh = new THREE.Mesh(satBlurGeo, this.satBlurMat);
    this.satelliteBlurMesh.position.set(1.30, 0, 0);
    this.satelliteBlurMesh.renderOrder = 6;
    this.satellitePivot.add(this.satelliteBlurMesh);
  }

  /**
   * Gravity-Aligned Micro-Mineral Particles (inspired by glass-sphere-swirl.jpeg):
   *  - Hero Dust (Stage 1): Very few (~52) delicate pinpoint particles softly orbiting right
   *    around the glass planet for refined visual continuity without cluttering typography.
   *  - Orbital Ring Dust (Stage 2): ~720 fine crystalline mineral-dust pinpoints hugging the
   *    Cobalt-Purple & Mineral Jade orbital rings with subtle front/back depth-of-field bokeh
   *    and clean clearance around the orbiting marble moon.
   */
  _initParticles() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Deterministic seeded PRNG for consistent gallery-grade composition
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const gauss = () => (rand() + rand() + rand() - 1.5) * 0.667;

    const palette = [
      new THREE.Color(0xffffff), // Pure Sunlit White
      new THREE.Color(0xffffff),
      new THREE.Color(0xeef6ff), // Ice Pearl
      new THREE.Color(0xdcf0ff), // Soft Sky
      new THREE.Color(0xefe6ff), // Pale Lavender
      new THREE.Color(0xd8f5ef), // Whisper Mint-Jade
    ];

    // Stage 1 halo particles are now handled seamlessly by the full-page 16,500-particle field
    // in AtmosphericBackground; keep a clean minimal foreground ring dust shimmer in Stage 2!
    const heroCount = 1;
    const hPositions = new Float32Array(heroCount * 3);
    const hColors = new Float32Array(heroCount * 3);
    const hSizes = new Float32Array(heroCount);
    const hPhases = new Float32Array(heroCount);
    hPositions[2] = -999;

    const heroGeo = new THREE.BufferGeometry();
    heroGeo.setAttribute('position', new THREE.BufferAttribute(hPositions, 3));
    heroGeo.setAttribute('aColor', new THREE.BufferAttribute(hColors, 3));
    heroGeo.setAttribute('aSize', new THREE.BufferAttribute(hSizes, 1));
    heroGeo.setAttribute('aPhase', new THREE.BufferAttribute(hPhases, 1));

    this.heroParticleUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDpr: { value: dpr },
    };

    const heroMat = new THREE.ShaderMaterial({
      uniforms: this.heroParticleUniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        void main() {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        void main() { discard; }
      `,
    });

    this.heroParticles = new THREE.Points(heroGeo, heroMat);
    this.heroParticles.visible = false;
    this.planetRoot.add(this.heroParticles);

    // Stage 2 Foreground Ring Shimmer (~420 luminous white & pastel-light pinpoints hugging the rings)
    const orbitCount = 420;
    const oAngles = new Float32Array(orbitCount);
    const oRadii = new Float32Array(orbitCount);
    const oOffsetsZ = new Float32Array(orbitCount);
    const oSpeeds = new Float32Array(orbitCount);
    const oSizes = new Float32Array(orbitCount);
    const oPhases = new Float32Array(orbitCount);
    const oColors = new Float32Array(orbitCount * 3);
    const oPositions = new Float32Array(orbitCount * 3);

    for (let i = 0; i < orbitCount; i++) {
      const isOuterBand = rand() > 0.65;
      const baseR = isOuterBand ? 1.47 : 1.30;
      const spreadR = isOuterBand ? gauss() * 0.075 : gauss() * 0.09;
      const r = baseR + spreadR;
      const angle = rand() * Math.PI * 2;
      const zOff = gauss() * 0.045;

      oAngles[i] = angle;
      oRadii[i] = r;
      oOffsetsZ[i] = zOff;
      oSpeeds[i] = (isOuterBand ? 0.12 : 0.18) + rand() * 0.09;
      oSizes[i] = rand() > 0.78 ? 2.7 + rand() * 1.5 : 1.5 + rand() * 1.25;
      oPhases[i] = rand() * Math.PI * 2;

      oPositions[i * 3] = Math.cos(angle) * r;
      oPositions[i * 3 + 1] = Math.sin(angle) * r;
      oPositions[i * 3 + 2] = zOff;

      const c = palette[Math.floor(rand() * palette.length)];
      oColors[i * 3] = c.r;
      oColors[i * 3 + 1] = c.g;
      oColors[i * 3 + 2] = c.b;
    }

    const orbitDustGeo = new THREE.BufferGeometry();
    orbitDustGeo.setAttribute('position', new THREE.BufferAttribute(oPositions, 3));
    orbitDustGeo.setAttribute('aAngle', new THREE.BufferAttribute(oAngles, 1));
    orbitDustGeo.setAttribute('aRadius', new THREE.BufferAttribute(oRadii, 1));
    orbitDustGeo.setAttribute('aOffsetZ', new THREE.BufferAttribute(oOffsetsZ, 1));
    orbitDustGeo.setAttribute('aSpeed', new THREE.BufferAttribute(oSpeeds, 1));
    orbitDustGeo.setAttribute('aSize', new THREE.BufferAttribute(oSizes, 1));
    orbitDustGeo.setAttribute('aPhase', new THREE.BufferAttribute(oPhases, 1));
    orbitDustGeo.setAttribute('aColor', new THREE.BufferAttribute(oColors, 3));

    this.orbitDustUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDpr: { value: dpr },
      uMoonAngle: { value: 0 },
    };

    const orbitDustMat = new THREE.ShaderMaterial({
      uniforms: this.orbitDustUniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aAngle;
        attribute float aRadius;
        attribute float aOffsetZ;
        attribute float aSpeed;
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;

        uniform float uTime;
        uniform float uDpr;
        uniform float uMoonAngle;

        varying vec3 vColor;
        varying float vAlphaMod;
        varying float vSoftness;

        void main() {
          vColor = aColor;
          float ang = aAngle + uTime * aSpeed;
          vec3 p = vec3(
            cos(ang) * aRadius,
            sin(ang) * aRadius,
            aOffsetZ + sin(uTime * 0.9 + aPhase) * 0.015
          );

          // Keep a subtle clear halo around the marble moon so particles flow around it cleanly
          vec3 moonPos = vec3(cos(uMoonAngle) * 1.30, sin(uMoonAngle) * 1.30, 0.0);
          float moonClear = smoothstep(0.11, 0.19, length(p - moonPos));

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPos;

          // Subtle depth-of-field bokeh: front arc crisp & fine, back arc gently softer
          float depthFactor = clamp((-mvPos.z - 7.8) / 3.4, 0.0, 1.0);
          vSoftness = mix(0.14, 0.36, depthFactor);
          float twinkle = 0.62 + 0.38 * sin(uTime * 1.8 + aPhase * 4.0);
          vAlphaMod = mix(1.0, 0.45, depthFactor) * twinkle * moonClear;

          float bokehGrow = mix(1.0, 1.35, depthFactor);
          gl_PointSize = aSize * bokehGrow * uDpr * (10.5 / max(1.0, -mvPos.z));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vAlphaMod;
        varying float vSoftness;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float outerMask = smoothstep(0.5, vSoftness, d);
          float innerCore = smoothstep(0.32, 0.05, d);
          vec3 softEdge = mix(vec3(0.56, 0.66, 0.92), vColor, 0.5);
          vec3 col = mix(softEdge, mix(vColor, vec3(1.0), 0.75), innerCore);
          float alpha = outerMask * uOpacity * vAlphaMod;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.orbitDust = new THREE.Points(orbitDustGeo, orbitDustMat);
    this.orbitDust.renderOrder = 5;
    this.orbitGroup.add(this.orbitDust);
  }

  /**
   * Directional soft 3D ground shadow + subtle cobalt/violet caustic offset opposite key light
   */
  _initContactShadow() {
    const planeGeo = new THREE.PlaneGeometry(3.4, 3.4);
    this.causticUniforms = {
      uIntensity: { value: 0.45 },
    };
    const planeMat = new THREE.ShaderMaterial({
      uniforms: this.causticUniforms,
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
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          vec2 d = (vUv - 0.5) * 2.0;
          // Elliptical directional studio shadow offset toward bottom-right
          float r = length(vec2(d.x * 1.05, d.y * 1.25));
          float soft = smoothstep(0.92, 0.08, r);
          vec3 col = mix(vec3(0.24, 0.30, 0.56), vec3(0.46, 0.36, 0.72), vUv.x);
          float alpha = soft * soft * 0.22 * uIntensity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.causticMesh = new THREE.Mesh(planeGeo, planeMat);
    this.causticMesh.position.set(0.18, -0.34, -1.35);
    this.planetRoot.add(this.causticMesh);
  }

  /**
   * Clean synchronous slot measurement unaffected by CSS load/scroll transforms.
   * Prevents any jump or glitch during the initial hero reveal animation!
   */
  measureSlot() {
    if (!this.slotEl) return;
    const lockup = document.getElementById('heroLockup');
    const prevTransform = lockup ? lockup.style.transform : '';

    document.body.classList.add('is-measuring');
    if (lockup) lockup.style.transform = 'none';

    const rect = this.slotEl.getBoundingClientRect();

    if (lockup) lockup.style.transform = prevTransform;
    document.body.classList.remove('is-measuring');

    if (rect.width > 0 && rect.height > 0) {
      this.slotAnchor = {
        nx: (rect.left + rect.width * 0.5) / this.width,
        ny: (rect.top + rect.height * 0.5) / this.height,
        heightPx: rect.height,
      };
    }
  }

  setScrollProgress(p) {
    this.targetScroll = clamp(p, 0, 1);
  }

  /**
   * Drives the smooth transition of the 3D planet from Stage 2 center into
   * Section 2's lower-left dock, plus subtle rotational shifts per capability 01-04.
   */
  setSection2State(enterProgress, capStepIndex) {
    this.targetSec2Enter = clamp(enterProgress, 0, 1);
    this.targetCapStep = clamp(capStepIndex, 0, 3);
  }

  /**
   * Smoothly fades the fixed 3D planet canvas & blur disc out when scrolling
   * past Section 2 into the Gallery Marquee and Case Studies sections.
   */
  setExitFade(fadeOut) {
    this.targetExitFade = clamp(fadeOut, 0, 1);
  }

  setMouseNormalized(x, y) {
    this.targetMouse.x = clamp(x, -1, 1);
    this.targetMouse.y = clamp(y, -1, 1);
  }

  _getWorldSizeAtZ0() {
    const vFovRad = THREE.MathUtils.degToRad(this.fov);
    const worldH = 2 * Math.tan(vFovRad / 2) * this.camZ;
    const worldW = worldH * this.aspect;
    return { worldW, worldH };
  }

  _bindEvents() {
    this._onResize = () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.aspect = this.width / Math.max(1, this.height);
      this.camera.aspect = this.aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height, false);
      this.measureSlot();
    };
    window.addEventListener('resize', this._onResize, { passive: true });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Velvety silky follow synchronized with the slow ~1.5s section-lock glides
    this.currentScroll = lerp(this.currentScroll, this.targetScroll, 1 - Math.exp(-8.0 * dt));
    this.currentSec2Enter = lerp(this.currentSec2Enter, this.targetSec2Enter, 1 - Math.exp(-7.2 * dt));
    this.currentCapStep = lerp(this.currentCapStep, this.targetCapStep, 1 - Math.exp(-5.5 * dt));
    this.currentExitFade = lerp(this.currentExitFade, this.targetExitFade, 1 - Math.exp(-7.5 * dt));
    this.currentMouse.x = lerp(this.currentMouse.x, this.targetMouse.x, 1 - Math.exp(-5.5 * dt));
    this.currentMouse.y = lerp(this.currentMouse.y, this.targetMouse.y, 1 - Math.exp(-5.5 * dt));

    // Fade planet canvas + frosted blur cleanly out once scrolling into Gallery Marquee
    const vis = 1.0 - smoothstep(0.0, 1.0, this.currentExitFade);
    if (document.body.classList.contains('is-ready')) {
      this.canvas.style.opacity = vis < 0.995 ? vis.toFixed(3) : '';
    }

    const s = this.currentScroll;
    const sec2 = smoothstep(0.0, 1.0, this.currentSec2Enter);
    const capT = this.currentCapStep;
    const { worldW, worldH } = this._getWorldSizeAtZ0();

    // 1. Exact locked resting coordinates inside "Y [  O  ] UR"
    const slotWorldX = (this.slotAnchor.nx - 0.5) * worldW;
    const slotWorldY = (0.5 - this.slotAnchor.ny) * worldH;
    const baseSlotRadius = (this.slotAnchor.heightPx / this.height) * worldH * 0.495;
    const heroPlanetRadius = baseSlotRadius * 2.32;

    // 2. Oryzo-style scroll travel: Hero -> Stage 2 Center -> Section 2 Monumental 3x Cropped Dome
    const travelT = smoothstep(0.02, 0.54, s);
    const orbitT = smoothstep(0.30, 0.70, s);

    const maxZoomRadius = Math.min(worldW * (this.width < 1024 ? 0.22 : 0.145), worldH * 0.275);
    const zoomedRadius = Math.max(heroPlanetRadius * 1.12, maxZoomRadius);

    // Section 2: Poised ~1.5x pure glass planet placed cleanly beneath the left title
    // and slightly near the frosted card (zero rings / moon, full clearance for 01-04 & text)
    const isCompact = this.width <= 1024;
    const dockRadius = isCompact
      ? Math.min(worldW * 0.20, worldH * 0.16)
      : Math.min(worldW * 0.145, worldH * 0.232);

    let currentRadius = lerp(heroPlanetRadius, zoomedRadius, travelT);
    currentRadius = lerp(currentRadius, dockRadius, sec2);

    const floatAmp = lerp(0.008, 0.044, travelT) * lerp(1.0, 0.45, sec2);
    const floatY = Math.sin(elapsed * 1.15) * floatAmp;

    const heroOffsetY = -baseSlotRadius * 0.16;
    const stage2X = isCompact ? 0 : worldW * 0.075;
    const stage2Y = isCompact ? 0.08 : 0.145;
    // Seated right below the left heading/lead and poised cleanly near the bottom-left of the card
    const dockX = isCompact ? 0 : -worldW * 0.295;
    const dockY = isCompact ? -worldH * 0.36 : -worldH * 0.185;

    let targetX = lerp(slotWorldX, stage2X, travelT);
    let targetY = lerp(slotWorldY + heroOffsetY, stage2Y, travelT);
    let targetZ = lerp(0, 0.85, travelT);

    targetX = lerp(targetX, dockX, sec2);
    targetY = lerp(targetY, dockY + Math.sin(capT * 1.1) * 0.06, sec2) + floatY;
    targetZ = lerp(targetZ, isCompact ? -0.8 : 0.25, sec2);

    this.planetRoot.position.set(targetX, targetY, targetZ);
    this.planetRoot.scale.setScalar(currentRadius);

    // Sync real-time frosted glass backdrop-blur disc directly behind the 3D sphere!
    if (this.blurEl) {
      const distToCam = this.camZ - targetZ;
      const visibleHAtZ = 2 * Math.tan(THREE.MathUtils.degToRad(this.fov) / 2) * distToCam;
      const visibleWAtZ = visibleHAtZ * this.aspect;
      const screenX = (targetX / visibleWAtZ + 0.5) * this.width;
      const screenY = (0.5 - targetY / visibleHAtZ) * this.height;
      const diameterPx = (currentRadius * 2 / visibleHAtZ) * this.height * 0.985;

      this.blurEl.style.width = `${diameterPx.toFixed(1)}px`;
      this.blurEl.style.height = `${diameterPx.toFixed(1)}px`;
      this.blurEl.style.transform = `translate3d(${(screenX - diameterPx * 0.5).toFixed(1)}px, ${(screenY - diameterPx * 0.5).toFixed(1)}px, 0)`;
      const blurVis = isCompact && sec2 > 0.2 ? Math.max(0, 1 - sec2) * vis : vis;
      if (document.body.classList.contains('is-ready')) {
        this.blurEl.style.opacity = blurVis < 0.995 ? blurVis.toFixed(3) : '';
      }
    }

    // 3. Clearly visible smooth 3D rotation + Oryzo-style scroll spin + per-capability turn in Section 2
    const scrollSpinY = s * Math.PI * 1.75 + sec2 * 0.65 + capT * 1.18;
    const scrollTiltX = Math.sin(travelT * Math.PI) * 0.42 + sec2 * (0.12 - capT * 0.07);

    this.sphereGroup.rotation.y = elapsed * 0.24 + scrollSpinY + this.currentMouse.x * 0.34;
    this.sphereGroup.rotation.x = 0.18 + scrollTiltX - this.currentMouse.y * 0.24;
    this.sphereGroup.rotation.z = -0.14 + Math.sin(elapsed * 0.25) * 0.08 + capT * 0.06;

    this.innerCore.rotation.y = elapsed * 0.28 + capT * 0.65;
    this.innerCore.rotation.x = Math.sin(elapsed * 0.32) * 0.22;

    // 4. Orbital Rings & Marble Moon: visible in Stage 2 ONLY — smoothly removed as Section 2 enters!
    const ringFadeOut = 1.0 - smoothstep(0.05, 0.52, sec2);
    const activeOrbit = orbitT * ringFadeOut;

    this.orbitGroup.visible = activeOrbit > 0.005;
    this.orbitGroup.scale.setScalar(lerp(0.68, 1.0, orbitT) * lerp(0.86, 1.0, ringFadeOut));
    this.orbitGroup.rotation.x = lerp(1.42, 1.14, orbitT) - this.currentMouse.y * 0.12;
    this.orbitGroup.rotation.y = lerp(0.45, 0.18, orbitT) + this.currentMouse.x * 0.16;
    this.orbitGroup.rotation.z = lerp(-0.55, -0.26, orbitT) + s * 0.25;

    const moonAngle = elapsed * 0.44 + s * 2.1;

    this.ringUniforms.uOpacity.value = activeOrbit * 0.88;
    this.ringUniforms.uTime.value = elapsed;
    this.ringUniforms.uMoonAngle.value = moonAngle;

    this.outerRingUniforms.uOpacity.value = activeOrbit * 0.60;
    this.outerRingUniforms.uTime.value = elapsed;

    this.satUniforms.uOpacity.value = activeOrbit;
    this.satUniforms.uTime.value = elapsed;
    this.satBlurUniforms.uOpacity.value = activeOrbit;
    this.satellitePivot.rotation.z = moonAngle;
    this.satelliteMesh.rotation.y = elapsed * 0.35;
    this.satelliteMesh.rotation.x = 0.25;

    this.heroParticleUniforms.uTime.value = elapsed;
    this.heroParticleUniforms.uOpacity.value = 0;

    this.orbitDustUniforms.uTime.value = elapsed;
    this.orbitDustUniforms.uOpacity.value = activeOrbit * 0.96;
    this.orbitDustUniforms.uMoonAngle.value = moonAngle;

    // 5. Update shader uniforms & directional 3D contact shadow
    this.innerUniforms.uTime.value = elapsed;
    this.innerUniforms.uMouse.value.set(this.currentMouse.x, this.currentMouse.y);
    this.innerUniforms.uScroll.value = s;

    this.glassUniforms.uTime.value = elapsed;
    this.glassUniforms.uMouse.value.set(this.currentMouse.x, this.currentMouse.y);
    this.glassUniforms.uScroll.value = s;

    this.causticUniforms.uIntensity.value = lerp(0.45, 0.85, travelT);

    this.renderer.render(this.scene, this.camera);
  }
}
