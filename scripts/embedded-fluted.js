import * as THREE from 'three';

/**
 * Gravino v2 — "What Embedded Means" Vertical Fluted-Glass Refraction Renderer
 *
 * Uses ONE shared offscreen Three.js WebGLRenderer with a custom GLSL
 * vertical reeded/fluted glass optical shader inspired by architectural
 * light-through-fluted-glass graphics (deep obsidian upper pocket -> saturated
 * Cobalt / Iris / Mineral Jade mid-band -> luminous glacial bloom below).
 *
 * Blits into each card's <canvas class="embedded-flute-canvas"> at 60fps:
 *  - Pre-renders all 4 palettes on mount so every card curtain is ready at frame 0
 *  - Animates smoothly whenever active/hovered with live mouse light-refraction
 *  - Automatically pauses when the section scrolls out of the viewport
 */

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uPalette;
  uniform vec2 uMouse;
  uniform vec2 uResolution;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Evaluate underlying luminous architectural light-field for a given palette
  vec3 sampleLightField(vec2 p, float t, vec2 m, float pal) {
    // Organic slow drift + subtle cursor parallax steering the luminous bloom
    vec2 driftA = vec2(sin(t * 0.42 + pal * 1.4) * 0.09, cos(t * 0.35 + pal) * 0.06);
    vec2 driftB = vec2(cos(t * 0.31 - pal * 1.1) * 0.08, sin(t * 0.39 + pal * 0.7) * 0.07);
    vec2 cursorShift = (m - 0.5) * vec2(0.24, 0.16);

    // Palette definitions: Deep Obsidian Top -> Saturated Mid -> Electric Light -> Glacial Bloom
    vec3 cObsidian;
    vec3 cDeep;
    vec3 cMid;
    vec3 cGlow;
    vec3 cIce;

    if (pal < 0.5) {
      // 01: Signature Cobalt (DESIGNIGHT inspired)
      cObsidian = vec3(0.008, 0.016, 0.055);
      cDeep     = vec3(0.045, 0.165, 0.585);
      cMid      = vec3(0.165, 0.445, 0.885);
      cGlow     = vec3(0.455, 0.745, 0.985);
      cIce      = vec3(0.875, 0.945, 1.000);
    } else if (pal < 1.5) {
      // 02: Deep Iris Purple & Periwinkle Light
      cObsidian = vec3(0.022, 0.010, 0.068);
      cDeep     = vec3(0.235, 0.105, 0.645);
      cMid      = vec3(0.465, 0.305, 0.935);
      cGlow     = vec3(0.665, 0.575, 0.995);
      cIce      = vec3(0.925, 0.905, 1.000);
    } else if (pal < 2.5) {
      // 03: Mineral Jade & Deep Cobalt Abyss
      cObsidian = vec3(0.008, 0.032, 0.058);
      cDeep     = vec3(0.035, 0.255, 0.465);
      cMid      = vec3(0.065, 0.565, 0.585);
      cGlow     = vec3(0.325, 0.825, 0.775);
      cIce      = vec3(0.855, 0.975, 0.955);
    } else {
      // 04: Gravino Tri-Prism (Cobalt + Iris + Jade)
      cObsidian = vec3(0.014, 0.016, 0.058);
      cDeep     = vec3(0.125, 0.195, 0.675);
      cMid      = vec3(0.335, 0.395, 0.915);
      cGlow     = vec3(0.345, 0.765, 0.855);
      cIce      = vec3(0.895, 0.945, 1.000);
    }

    // Vertical atmospheric ramp (rich dark top -> bright lower field)
    float yGrad = smoothstep(0.98, 0.04, p.y);
    vec3 col = mix(cDeep, cMid, smoothstep(0.15, 0.68, yGrad));

    // Upper-right / top deep obsidian void (exact architectural shadow pocket for white text)
    vec2 voidCenter = vec2(0.64, 0.96) + driftB * 0.45 - cursorShift * 0.22;
    float voidDist = length((p - voidCenter) * vec2(1.05, 1.38));
    float obsidianMask = smoothstep(0.76, 0.12, voidDist);
    // Gentle top-band anchor so upper typography always sits in crisp deep contrast
    float topAnchor = smoothstep(0.56, 0.98, p.y) * 0.58;
    col = mix(col, cObsidian, clamp(obsidianMask * 0.92 + topAnchor, 0.0, 0.96));

    // Mid-left royal diagonal sweep
    vec2 midCenter = vec2(0.24, 0.48) + driftA + cursorShift * 0.45;
    float midOrb = exp(-dot(p - midCenter, p - midCenter) * 4.2);
    col = mix(col, cGlow, midOrb * 0.58);

    // Lower luminous sky/ice bloom (kept soft and balanced beneath the text zone)
    vec2 bloomCenter = vec2(0.36, 0.14) + driftA * 0.85 + cursorShift * 0.65;
    float bloom = exp(-dot((p - bloomCenter) * vec2(0.95, 1.45), (p - bloomCenter) * vec2(0.95, 1.45)) * 3.6);
    col = mix(col, cGlow, clamp(bloom * 0.44, 0.0, 1.0));

    // Gentle restrained glacial bottom sheen (reduced bright white area)
    vec2 iceCenter = vec2(0.62, 0.00) - driftB * 0.7 + cursorShift * 0.5;
    float iceBloom = exp(-dot((p - iceCenter) * vec2(0.85, 1.85), (p - iceCenter) * vec2(0.85, 1.85)) * 4.8);
    float bottomRim = smoothstep(0.18, -0.02, p.y) * 0.24;
    col = mix(col, cIce, clamp(iceBloom * 0.32 + bottomRim, 0.0, 0.48));

    // Subtle secondary accent ribbon for Card 04 (Tri-Prism Iris-to-Jade whisper)
    if (pal > 2.5) {
      vec2 irisPos = vec2(0.14, 0.72) + driftB * 0.6;
      float irisOrb = exp(-dot(p - irisPos, p - irisPos) * 5.2);
      col = mix(col, vec3(0.545, 0.322, 0.995), irisOrb * 0.45);
    }

    // Soft organic silk-mist variation
    float n = noise(p * 3.2 + vec2(t * 0.12, -t * 0.09));
    col += (n - 0.5) * 0.03;

    return clamp(col, 0.0, 1.0);
  }

  void main() {
    vec2 uv = vUv;

    // Fine vertical reeded/fluted glass ribs (~52 optical glass flutes across card width)
    float fluteCount = 52.0;
    float xScaled = uv.x * fluteCount;
    float f = fract(xScaled); // 0..1 inside each vertical glass rib

    // Cylindrical glass lens refraction: bends light rays laterally across each rib
    float lensCurve = sin((f - 0.5) * 3.14159265);
    float refractOffset = lensCurve * 0.026;
    float vertCaustic = (1.0 - abs(f - 0.5) * 2.0) * 0.008;

    // Subtle chromatic dispersion across the glass rib (R/G/B slightly separated)
    vec2 uvR = clamp(vec2(uv.x + refractOffset * 1.12, uv.y + vertCaustic), 0.001, 0.999);
    vec2 uvG = clamp(vec2(uv.x + refractOffset,        uv.y + vertCaustic * 0.6), 0.001, 0.999);
    vec2 uvB = clamp(vec2(uv.x + refractOffset * 0.88, uv.y), 0.001, 0.999);

    vec3 col;
    col.r = sampleLightField(uvR, uTime, uMouse, uPalette).r;
    col.g = sampleLightField(uvG, uTime, uMouse, uPalette).g;
    col.b = sampleLightField(uvB, uTime, uMouse, uPalette).b;

    // Architectural vertical flute groove shading + specular glass edge catchlight
    // Keep the fluted pattern subtle near the top so white typography stays ultra-legible
    float fluteStrength = smoothstep(0.98, 0.36, uv.y);
    float grooveEdge = smoothstep(0.0, 0.17, f) * smoothstep(1.0, 0.83, f);
    float grooveShadow = mix(1.0, mix(0.74, 1.04, grooveEdge), 0.25 + 0.75 * fluteStrength);

    // Subtle vertical glass highlight ribbon along each flute crest
    float crest = exp(-pow((f - 0.34) * 5.2, 2.0));
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 specularTint = mix(vec3(0.45, 0.65, 1.0), vec3(1.0), smoothstep(0.2, 0.8, luma));

    col = col * grooveShadow + specularTint * crest * (0.015 + (0.04 + luma * 0.085) * fluteStrength);

    // Micro film-grain dither to eliminate any 8-bit gradient banding
    float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 19.0) - 0.5) * (2.2 / 255.0);
    col = clamp(col + grain, 0.0, 1.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function mountEmbeddedFlutedCards(sectionEl, cardEls) {
  if (!sectionEl || !cardEls || !cardEls.length) {
    return { setActive: () => {}, destroy: () => {} };
  }

  const W = 420;
  const H = 560;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
  } catch {
    return { setActive: () => {}, destroy: () => {} };
  }

  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uPalette: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uResolution: { value: new THREE.Vector2(W, H) },
  };

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    })
  );
  scene.add(quad);

  const cards = cardEls.map((el, idx) => {
    const canvas = el.querySelector('.embedded-flute-canvas');
    let ctx = null;
    if (canvas) {
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext('2d', { alpha: false });
    }
    const state = {
      el,
      idx,
      ctx,
      targetMouse: { x: 0.5, y: 0.5 },
      mouse: { x: 0.5, y: 0.5 },
      animUntil: 0,
    };

    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          state.targetMouse.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          state.targetMouse.y = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
        }
      },
      { passive: true }
    );

    el.addEventListener('pointerleave', () => {
      state.targetMouse.x = 0.5;
      state.targetMouse.y = 0.5;
    });

    return state;
  });

  const renderCard = (card, timeSec) => {
    if (!card.ctx) return;
    card.mouse.x += (card.targetMouse.x - card.mouse.x) * 0.085;
    card.mouse.y += (card.targetMouse.y - card.mouse.y) * 0.085;

    uniforms.uTime.value = timeSec;
    uniforms.uPalette.value = card.idx;
    uniforms.uMouse.value.set(card.mouse.x, card.mouse.y);

    renderer.render(scene, camera);
    card.ctx.drawImage(renderer.domElement, 0, 0, W, H);
  };

  // Pre-render all 4 curtains immediately so hover/scroll reveal is instant with zero blank frame
  cards.forEach((card) => renderCard(card, 0.35 + card.idx * 0.9));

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

    const elapsed = (now - startTime) * 0.001;
    // Animate the active card (plus any recently deactivated card still sliding out)
    for (let i = 0; i < cards.length; i++) {
      if (i === activeIdx || now < cards[i].animUntil) {
        renderCard(cards[i], elapsed + i * 1.15);
      }
    }
  };
  rafId = requestAnimationFrame(tick);

  return {
    setActive(nextIdx) {
      if (nextIdx === activeIdx) return;
      const now = performance.now();
      if (cards[activeIdx]) {
        cards[activeIdx].animUntil = now + 760;
      }
      activeIdx = Math.max(0, Math.min(cards.length - 1, nextIdx));
      if (cards[activeIdx]) {
        cards[activeIdx].animUntil = now + 760;
        renderCard(cards[activeIdx], (now - startTime) * 0.001 + activeIdx * 1.15);
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      io.disconnect();
      renderer.dispose();
    },
  };
}
