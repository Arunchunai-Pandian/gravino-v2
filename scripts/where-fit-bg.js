import * as THREE from 'three';

/**
 * Gravino v2 — "02 · Where We Fit" Solid Black Three.js Stage +
 * 3 Silky Borderless Mesh-Gradient Cards (Modeled Directly on Reference)
 *
 * Uses ONE single WebGLRenderer (`#whereFitCanvas`):
 *  - True solid black (#000000) backdrop with whisper-subtle cursor-reactive
 *    hairline orbital arcs & delicate micro-glints.
 *  - 3 scissored borderless rounded cards (exact anti-aliased SDF rounded corners
 *    against solid #000000 black — zero outline boxes, zero outer glow!) rendered
 *    with smooth, silky diagonal organic mesh gradients matching the attached
 *    reference in Gravino's palette:
 *      Card 0 (Your leadership):     Periwinkle-Iris -> Lavender Mist -> Royal Cobalt
 *      Card 1 (Your marketing team): Soft Pearl-Lilac -> Electric Cobalt-Azure
 *      Card 2 (Your agency):         Mist Aqua-Jade -> Sky Cobalt -> Deep Sapphire
 */

// ---------------------------------------------------------------------------
// 1. Solid Jet-Black Interactive Background Shader (Whisper-Subtle Hairline Arcs)
// ---------------------------------------------------------------------------
function createDarkBackdropPass(w, h) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(w, h) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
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

      varying vec2 vUv;

      float star4(vec2 p, float size) {
        float d = max(abs(p.x), abs(p.y));
        float cross1 = exp(-abs(p.x) / (size * 0.07)) * exp(-abs(p.y) / size);
        float cross2 = exp(-abs(p.y) / (size * 0.07)) * exp(-abs(p.x) / size);
        return clamp((cross1 + cross2) * 0.42, 0.0, 1.0) * smoothstep(size * 2.0, 0.0, d);
      }

      void main() {
        vec2 uv = vUv;
        float aspect = uResolution.x / max(1.0, uResolution.y);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
        vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

        // True solid jet-black background (#000000)
        vec3 col = vec3(0.0, 0.0, 0.0);

        // Delicate quiet star glints
        float s1 = star4(p - vec2(-0.56 + m.x * 0.025, 0.34 + m.y * 0.02), 0.026) * (0.55 + 0.45 * sin(uTime * 1.1));
        float s2 = star4(p - vec2(0.42 + m.x * 0.03, 0.17 + m.y * 0.02), 0.024) * (0.55 + 0.45 * sin(uTime * 0.9 + 2.1));
        col += vec3(1.0, 1.0, 1.0) * (s1 * 0.24 + s2 * 0.22);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return { scene, camera, uniforms };
}

// ---------------------------------------------------------------------------
// 2. Silky Organic Diagonal Mesh-Gradient Card Shader (Matches Attached Ref!)
//    Pure liquid-silk atmospheric color blends + fine matte grain + exact
//    anti-aliased rounded corners (no stripes, no outlines, no harsh glows).
// ---------------------------------------------------------------------------
function createSilkyCardPass() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uHover: { value: 0 },
    uLocalMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uShade: { value: 0 }, // 0 = Iris/Cobalt, 1 = Lilac/Cobalt, 2 = Aqua-Jade/Sapphire
    uSize: { value: new THREE.Vector2(420, 420) },
    uRadius: { value: 16.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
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
      uniform float uHover;
      uniform vec2 uLocalMouse;
      uniform float uShade;
      uniform vec2 uSize;
      uniform float uRadius;

      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      // Exact anti-aliased rounded rectangle signed distance field
      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + vec2(r);
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
      }

      void main() {
        vec2 uv = vUv;
        vec2 px = uv * uSize;
        float dist = sdRoundedBox(px - uSize * 0.5, uSize * 0.5, uRadius);
        float mask = 1.0 - smoothstep(-0.75, 0.75, dist);
        if (mask < 0.002) discard;

        // Gentle organic liquid-silk motion + soft cursor flow
        float t = uTime * 0.28;
        vec2 toM = uv - uLocalMouse;
        float mDist = length(toM);
        vec2 warp = toM * exp(-mDist * mDist * 3.4) * (0.04 + uHover * 0.09);

        vec2 p = uv + warp;
        p.x += sin(uv.y * 2.4 + t + uShade * 1.9) * 0.045;
        p.y += cos(uv.x * 2.2 - t * 0.85 + uShade * 2.3) * 0.045;

        vec3 col;

        if (uShade < 0.5) {
          // Card 01 (Leadership): Periwinkle-Blue -> Soft Lavender Mist -> Vivid Indigo-Violet
          // Mirrors Card 1 of reference!
          vec3 cTopSky    = vec3(0.57, 0.64, 0.96);
          vec3 cRightMist = vec3(0.79, 0.77, 0.95);
          vec3 cMidBlue   = vec3(0.42, 0.54, 0.95);
          vec3 cDeepIris  = vec3(0.32, 0.30, 0.88);
          vec3 cBotViolet = vec3(0.48, 0.42, 0.92);

          col = mix(cMidBlue, cRightMist, smoothstep(0.20, 1.05, p.x * 0.85 + p.y * 0.35));
          col = mix(col, cTopSky, smoothstep(0.45, 1.05, p.y) * 0.55);
          // Rich diagonal indigo-violet bloom sweeping lower-left to bottom-center
          float bloom1 = exp(-dot((p - vec2(0.26, 0.14)) * vec2(1.15, 1.35), (p - vec2(0.26, 0.14)) * vec2(1.15, 1.35)) * 2.6);
          float bloom2 = exp(-dot((p - vec2(0.58, 0.06)) * vec2(1.25, 1.5), (p - vec2(0.58, 0.06)) * vec2(1.25, 1.5)) * 2.4);
          col = mix(col, cDeepIris, clamp(bloom1 * 0.92, 0.0, 1.0));
          col = mix(col, cBotViolet, clamp(bloom2 * 0.65, 0.0, 1.0));
        } else if (uShade < 1.5) {
          // Card 02 (Marketing): Soft Frosted Pearl-Lilac -> Vivid Royal Cobalt (upper-right diagonal!)
          // Mirrors Card 2 of reference!
          vec3 cPearlLilac = vec3(0.80, 0.78, 0.95);
          vec3 cSoftViolet = vec3(0.73, 0.67, 0.94);
          vec3 cSkyBlue    = vec3(0.45, 0.62, 0.97);
          vec3 cRoyalBlue  = vec3(0.18, 0.38, 0.93);

          // Diagonal sweep from soft lavender-pearl (left/bottom) into vivid royal cobalt (upper-right)
          float diag = smoothstep(0.18, 0.96, p.x * 0.82 + p.y * 0.58 - 0.16);
          col = mix(cPearlLilac, cSkyBlue, diag * 0.85);
          float cobaltCorner = exp(-dot((p - vec2(0.88, 0.84)) * vec2(1.1, 1.05), (p - vec2(0.88, 0.84)) * vec2(1.1, 1.05)) * 2.5);
          float botLilac = exp(-dot((p - vec2(0.22, 0.14)) * vec2(1.1, 1.2), (p - vec2(0.22, 0.14)) * vec2(1.1, 1.2)) * 2.2);
          col = mix(col, cRoyalBlue, clamp(cobaltCorner * 0.95, 0.0, 1.0));
          col = mix(col, cSoftViolet, clamp(botLilac * 0.78, 0.0, 1.0));
          // Subtle rich cobalt anchor at bottom-right so white text pops crisply
          float legAnchor = smoothstep(0.55, 0.0, p.y);
          col = mix(col, vec3(0.32, 0.36, 0.76), legAnchor * 0.42);
        } else {
          // Card 03 (Agency): Mist Aqua-Jade -> Luminous Sky Cobalt -> Deep Midnight Sapphire
          // Mirrors Card 3 of reference harmonized with Gravino's Mineral Jade!
          vec3 cIceAqua   = vec3(0.66, 0.85, 0.94);
          vec3 cSoftJade  = vec3(0.42, 0.78, 0.86);
          vec3 cSkyCobalt = vec3(0.28, 0.54, 0.94);
          vec3 cDeepNavy  = vec3(0.04, 0.10, 0.62);

          col = mix(cIceAqua, cSoftJade, smoothstep(0.95, 0.18, p.y + p.x * 0.25));
          float midWave = smoothstep(0.12, 0.92, p.x * 0.65 + (1.0 - p.y) * 0.55);
          col = mix(col, cSkyCobalt, midWave * 0.78);
          float deepCorner = exp(-dot((p - vec2(0.86, 0.08)) * vec2(1.15, 1.25), (p - vec2(0.86, 0.08)) * vec2(1.15, 1.25)) * 2.5);
          col = mix(col, cDeepNavy, clamp(deepCorner * 0.96, 0.0, 1.0));
        }

        // Gentle luminous silk lift near pointer on hover (smooth & understated)
        float hoverSheen = exp(-mDist * mDist * 4.2) * uHover * 0.11;
        col += vec3(0.92, 0.96, 1.0) * hoverSheen;

        // Subtle lower depth gradient so white headline + body text stay razor-legible
        float bottomDepth = smoothstep(0.56, 0.0, uv.y);
        col = mix(col, col * vec3(0.68, 0.70, 0.84), bottomDepth * 0.44);

        // Ultra-fine satin paper/matte glass micro-dither (eliminates any gradient banding!)
        float grain = (hash(gl_FragCoord.xy + fract(uTime) * 11.0) - 0.5) * 0.022;
        col = clamp(col + grain, 0.0, 1.0);

        gl_FragColor = vec4(col, mask);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return { scene, camera, uniforms };
}

// ---------------------------------------------------------------------------
// 3. Mount Controller for #where-we-fit (Single WebGL Canvas + 3 Rounded Cards)
// ---------------------------------------------------------------------------
export function mountWhereWeFitStage(sectionEl, canvasEl, cardEls) {
  if (!sectionEl || !canvasEl) return null;

  const cards = Array.from(cardEls || []);
  const getSize = () => ({
    w: canvasEl.clientWidth || sectionEl.clientWidth || window.innerWidth,
    h: canvasEl.clientHeight || sectionEl.clientHeight || window.innerHeight,
  });

  let { w, h } = getSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const backdrop = createDarkBackdropPass(w, h);
  const silkyCard = createSilkyCardPass();

  const cardState = cards.map(() => ({
    targetHover: 0,
    hover: 0,
    mx: 0.5,
    my: 0.5,
  }));

  cards.forEach((card, idx) => {
    card.addEventListener(
      'pointerenter',
      () => {
        cardState[idx].targetHover = 1;
      },
      { passive: true }
    );
    card.addEventListener(
      'pointerleave',
      () => {
        cardState[idx].targetHover = 0;
      },
      { passive: true }
    );
    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          cardState[idx].mx = (e.clientX - r.left) / r.width;
          cardState[idx].my = 1.0 - (e.clientY - r.top) / r.height;
        }
      },
      { passive: true }
    );
  });

  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5 };
  sectionEl.addEventListener(
    'pointermove',
    (e) => {
      const r = sectionEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        mouse.tx = (e.clientX - r.left) / r.width;
        mouse.ty = 1.0 - (e.clientY - r.top) / r.height;
      }
    },
    { passive: true }
  );

  let isVisible = false;
  let rafId = 0;
  const startTime = performance.now();

  const renderFrame = (now) => {
    rafId = 0;
    const elapsed = (now - startTime) * 0.001;

    mouse.cx += (mouse.tx - mouse.cx) * 0.06;
    mouse.cy += (mouse.ty - mouse.cy) * 0.06;

    // 1. Render solid black interactive background
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    backdrop.uniforms.uTime.value = elapsed;
    backdrop.uniforms.uMouse.value.set(mouse.cx, mouse.cy);
    renderer.clear();
    renderer.render(backdrop.scene, backdrop.camera);

    // 2. Render each of the 3 silky borderless rounded mesh-gradient cards
    const canvasRect = canvasEl.getBoundingClientRect();
    if (canvasRect.width > 0 && canvasRect.height > 0) {
      renderer.setScissorTest(true);

      for (let i = 0; i < cards.length; i++) {
        const st = cardState[i];
        st.hover += (st.targetHover - st.hover) * 0.08;

        const r = cards[i].getBoundingClientRect();
        const left = Math.round(r.left - canvasRect.left);
        const width = Math.round(r.width);
        const height = Math.round(r.height);
        const bottom = Math.round(canvasRect.bottom - r.bottom);

        if (width < 4 || height < 4) continue;

        renderer.setViewport(left, bottom, width, height);
        renderer.setScissor(left, bottom, width, height);

        silkyCard.uniforms.uTime.value = elapsed;
        silkyCard.uniforms.uHover.value = st.hover;
        silkyCard.uniforms.uLocalMouse.value.set(st.mx, st.my);
        silkyCard.uniforms.uShade.value = i;
        silkyCard.uniforms.uSize.value.set(width, height);
        silkyCard.uniforms.uRadius.value = 16.0;

        renderer.render(silkyCard.scene, silkyCard.camera);
      }

      renderer.setScissorTest(false);
    }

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
    backdrop.uniforms.uResolution.value.set(w, h);
    kick();
  };

  const ro = new ResizeObserver(handleResize);
  ro.observe(canvasEl);
  window.addEventListener('resize', handleResize, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) kick();
    },
    { threshold: 0.02 }
  );
  io.observe(sectionEl);

  kick();

  return {
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    },
  };
}
