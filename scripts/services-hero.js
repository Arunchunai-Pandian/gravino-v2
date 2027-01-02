import * as THREE from 'three';

/**
 * Gravino v2 — Services Page Hero Background Engine
 *
 * Full-screen interactive horizontal louvered/ribbed frosted-glass strips
 * over a soft animated Iris Purple / Royal Cobalt / Mineral Jade aura.
 * Runs cleanly behind the 3D Spatial Frosted-Glass Capability Workspace.
 */

export function mountServicesHero(heroEl, bgCanvas) {
  if (!heroEl || !bgCanvas) return null;

  const getSize = () => ({
    w: heroEl.clientWidth || window.innerWidth,
    h: heroEl.clientHeight || window.innerHeight,
  });

  let { w, h } = getSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let bgRenderer;
  try {
    bgRenderer = new THREE.WebGLRenderer({
      canvas: bgCanvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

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
        // Convert to CSS top-down coordinates (y=0 top, y=1 bottom) to match hero.css .page-backdrop 1:1
        vec2 cUv = vec2(refrUv.x, 1.0 - refrUv.y);

        // Exact Home Page Hero atmospheric gradient (.page-backdrop) gently breathing over the louvers
        vec3 col = vec3(0.894, 0.925, 0.961); // #e4ecf5 base

        // Subtle organic drift around the 4 exact Home Hero anchor positions
        vec2 pTopLeftLav  = vec2(0.10 + 0.028 * sin(t * 0.55), 0.08 + 0.022 * cos(t * 0.48));
        vec2 pBotLeftSky  = vec2(0.10 + 0.026 * cos(t * 0.50), 0.76 + 0.024 * sin(t * 0.58));
        vec2 pBotRightLav = vec2(0.92 + 0.025 * sin(t * 0.62 + 1.2), 0.86 + 0.022 * cos(t * 0.52));
        vec2 pTopRightJad = vec2(0.88 + 0.028 * cos(t * 0.46 + 0.8), 0.18 + 0.024 * sin(t * 0.54));

        // Radial falloffs matched to hero.css percentages (62%, 68%, 58%, 58%)
        float wTopLeftLav  = clamp(1.0 - length((cUv - pTopLeftLav)  / vec2(0.62, 0.62)) / 0.65, 0.0, 1.0);
        float wBotLeftSky  = clamp(1.0 - length((cUv - pBotLeftSky)  / vec2(0.68, 0.68)) / 0.68, 0.0, 1.0);
        float wBotRightLav = clamp(1.0 - length((cUv - pBotRightLav) / vec2(0.58, 0.58)) / 0.65, 0.0, 1.0);
        float wTopRightJad = clamp(1.0 - length((cUv - pTopRightJad) / vec2(0.58, 0.58)) / 0.64, 0.0, 1.0);

        // Smooth radial alpha curves matching CSS radial-gradient
        wTopLeftLav  = smoothstep(0.0, 1.0, wTopLeftLav)  * 0.85;
        wBotLeftSky  = smoothstep(0.0, 1.0, wBotLeftSky)  * 0.82;
        wBotRightLav = smoothstep(0.0, 1.0, wBotRightLav) * 0.82;
        wTopRightJad = smoothstep(0.0, 1.0, wTopRightJad) * 0.75;

        // Layer in exact CSS source order (bottom-most first -> top-most last)
        col = mix(col, vec3(0.569, 0.831, 0.800), wTopRightJad); // Mineral Jade Mist
        col = mix(col, vec3(0.729, 0.659, 0.922), wBotRightLav); // Bottom-Right Iris Lavender
        col = mix(col, vec3(0.463, 0.698, 0.894), wBotLeftSky);  // Bottom-Left Cobalt Sky
        col = mix(col, vec3(0.745, 0.682, 0.922), wTopLeftLav);  // Top-Left Iris Lavender

        // Subtle interactive luminous aura following cursor
        vec2 rp = vec2((refrUv.x - 0.5) * aspect, refrUv.y - 0.5);
        float gCursor = exp(-dot(rp - m, rp - m) * 4.4);
        col = mix(col, vec3(0.96, 0.97, 1.0), gCursor * 0.14);

        // Crisp horizontal fluted glass louver shading (highlights + shadow grooves)
        float bevelLight  = smoothstep(0.52, 0.96, cell);
        float bevelShadow = smoothstep(0.24, 0.0, cell);

        col = mix(col, col * vec3(0.865, 0.892, 0.952), bevelShadow * 0.68);
        col = mix(col, vec3(0.985, 0.992, 1.0), bevelLight * 0.25);
        col += (hash(gl_FragCoord.xy + fract(uTime) * 13.0) - 0.5) * 0.007;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));

  const targetMouse = { x: 0.58, y: 0.52 };
  const currentMouse = { x: 0.58, y: 0.52 };
  let mouseVel = 0;

  const onPointerMove = (e) => {
    const r = heroEl.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const ny = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    const dx = nx - targetMouse.x;
    const dy = ny - targetMouse.y;
    mouseVel = Math.min(1.0, mouseVel + Math.hypot(dx, dy) * 3.8);
    targetMouse.x = nx;
    targetMouse.y = ny;
  };
  heroEl.addEventListener('pointermove', onPointerMove, { passive: true });

  const onResize = () => {
    const sz = getSize();
    w = sz.w;
    h = sz.h;
    bgRenderer.setSize(w, h, false);
    bgUniforms.uResolution.value.set(w, h);
  };
  window.addEventListener('resize', onResize, { passive: true });

  let isVisible = true;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
      });
    },
    { threshold: 0.01 }
  );
  io.observe(heroEl);

  let rafId = 0;
  const start = performance.now();
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    if (!isVisible) return;

    const elapsed = (now - start) * 0.001;
    currentMouse.x += (targetMouse.x - currentMouse.x) * 0.075;
    currentMouse.y += (targetMouse.y - currentMouse.y) * 0.075;
    mouseVel *= 0.92;

    bgUniforms.uTime.value = elapsed;
    bgUniforms.uMouse.value.set(currentMouse.x, currentMouse.y);
    bgUniforms.uMouseVel.value = mouseVel;

    bgRenderer.render(bgScene, bgCamera);
  };
  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      heroEl.removeEventListener('pointermove', onPointerMove);
      bgRenderer.dispose();
    },
  };
}
