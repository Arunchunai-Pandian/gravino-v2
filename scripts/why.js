import { SectionLockScroller } from './scroller.js';
import { mountEmbeddedFlutedCards } from './embedded-fluted.js?v=20270101l';
import { mountWhereWeFitStage } from './where-fit-bg.js';

/**
 * Gravino v2 — Why Gravino Interactive Engine
 *  1) Generates the 60-tile beveled frosted-glass cushion grid in the Hero
 *  2) Live mouse hover cursor aurora + multi-tile radial lift/tilt ripple
 *  3) Mounts the Three.js 3D optical-glass icon morph stage in "What Embedded Means"
 *     and synchronizes scroll-driven & click-driven transitions across 01–04
 *  4) Executive card spotlight hover tracking across full-page sections
 *  5) Smooth full-page (100vh) section-lock scrolling on desktop (> 1024px)
 */

document.addEventListener('DOMContentLoaded', () => {
  const hero = document.getElementById('whyHero');
  const tileGrid = document.getElementById('whyTileGrid');
  const cursorGlow = document.getElementById('whyCursorGlow');
  const aurora = document.getElementById('whyAurora');
  const scrollRailFill = document.getElementById('scrollRailFill');

  const embeddedTrack = document.getElementById('embedded');
  const embeddedCards = Array.from(document.querySelectorAll('.embedded-card'));
  const embeddedCounter = document.getElementById('embeddedCounter');

  const whereWeFit = document.getElementById('where-we-fit');
  const whereFitCanvas = document.getElementById('whereFitCanvas');
  const whereFitCards = document.querySelectorAll('.fit-glass-card');
  const howWeWork = document.getElementById('how-we-work');
  const whyContact = document.getElementById('whyContact');

  // -------------------------------------------------------------------------
  // 1. Build Interactive Frosted Cushion Tile Grid (12 x 5 = 60 beveled tiles)
  // -------------------------------------------------------------------------
  const tiles = [];
  if (tileGrid) {
    const count = 60;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const tile = document.createElement('div');
      tile.className = 'why-tile';
      tile.setAttribute('aria-hidden', 'true');
      frag.appendChild(tile);
      tiles.push(tile);
    }
    tileGrid.appendChild(frag);
  }

  let tileRects = [];
  const measureTiles = () => {
    tileRects = tiles.map((el) => {
      const r = el.getBoundingClientRect();
      return { el, cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    });
  };
  measureTiles();
  window.addEventListener('resize', measureTiles, { passive: true });
  window.addEventListener('scroll', measureTiles, { passive: true });

  // -------------------------------------------------------------------------
  // 2. Hero Mouse Hover Interaction: Live Brand Aurora + Cushion Tile Ripple
  // -------------------------------------------------------------------------
  if (hero) {
    let rafPending = false;
    let lastX = 0;
    let lastY = 0;

    const updateHeroHover = () => {
      rafPending = false;
      const heroRect = hero.getBoundingClientRect();
      const stageEl = hero.querySelector('.why-tile-stage');
      if (!stageEl) return;
      const stageRect = stageEl.getBoundingClientRect();

      if (cursorGlow) {
        const gx = lastX - stageRect.left - 220;
        const gy = lastY - stageRect.top - 220;
        cursorGlow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
      }

      if (aurora) {
        const nx = ((lastX - heroRect.left) / Math.max(1, heroRect.width) - 0.5) * 28;
        const ny = ((lastY - heroRect.top) / Math.max(1, heroRect.height) - 0.5) * 18;
        aurora.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
      }

      for (let i = 0; i < tileRects.length; i++) {
        const item = tileRects[i];
        const dx = lastX - item.cx;
        const dy = lastY - item.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 115) {
          const factor = 1 - dist / 115;
          const lift = -7 * factor;
          const scale = 1 + 0.045 * factor;
          const rx = (dy / 115) * 6;
          const ry = -(dx / 115) * 6;
          item.el.classList.add('is-hot');
          item.el.classList.remove('is-near');
          item.el.style.transform = `perspective(500px) translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
        } else if (dist < 245) {
          const factor = 1 - (dist - 115) / 130;
          const lift = -3 * factor;
          const scale = 1 + 0.018 * factor;
          item.el.classList.add('is-near');
          item.el.classList.remove('is-hot');
          item.el.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        } else if (item.el.style.transform) {
          item.el.classList.remove('is-hot', 'is-near');
          item.el.style.transform = '';
        }
      }
    };

    hero.addEventListener(
      'pointermove',
      (e) => {
        hero.classList.add('has-cursor');
        lastX = e.clientX;
        lastY = e.clientY;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateHeroHover);
        }
      },
      { passive: true }
    );

    hero.addEventListener('pointerleave', () => {
      hero.classList.remove('has-cursor');
      if (aurora) aurora.style.transform = '';
      tiles.forEach((el) => {
        el.classList.remove('is-hot', 'is-near');
        el.style.transform = '';
      });
    });
  }

  // -------------------------------------------------------------------------
  // 3. "What Embedded Means" — 4 Rounded Fluted-Glass Cards (Hover + Scroll + Click)
  // -------------------------------------------------------------------------
  const embeddedFluted = embeddedTrack && embeddedCards.length
    ? mountEmbeddedFlutedCards(embeddedTrack, embeddedCards)
    : null;
  let activeEmbeddedIdx = 0;
  let lastScrollEmbeddedIdx = -1;
  let ignoreHoverUntil = 0;

  const setEmbeddedIndex = (index) => {
    const clamped = Math.max(0, Math.min(embeddedCards.length - 1, index));
    if (clamped === activeEmbeddedIdx && embeddedCards[clamped]?.classList.contains('is-active')) {
      return;
    }
    activeEmbeddedIdx = clamped;

    embeddedCards.forEach((card, i) => {
      const isAct = i === clamped;
      card.classList.toggle('is-active', isAct);
      card.setAttribute('aria-pressed', String(isAct));
    });

    if (embeddedCounter) {
      embeddedCounter.textContent = `${String(clamped + 1).padStart(2, '0')} / 04`;
    }
    if (embeddedFluted) {
      embeddedFluted.setActive(clamped);
    }
  };

  // -------------------------------------------------------------------------
  // 3B. "02 · Where We Fit" — Three.js Dark Stage & 3 Fluted Glass-Morph Shades
  // -------------------------------------------------------------------------
  if (whereWeFit && whereFitCanvas) {
    mountWhereWeFitStage(whereWeFit, whereFitCanvas, whereFitCards);
  }

  // Reveal timeline spine fill when "03 · How We Work" enters viewport
  if (howWeWork) {
    const howIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            howWeWork.classList.add('is-in');
          }
        });
      },
      { threshold: 0.25 }
    );
    howIo.observe(howWeWork);
  }

  // -------------------------------------------------------------------------
  // 4. Executive Card Spotlight Hover Tracking
  // -------------------------------------------------------------------------
  document.querySelectorAll('.why-exec-card').forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  });

  // -------------------------------------------------------------------------
  // 5. Full-Page Section-Lock Scroll Engine (Includes 4 Scroll Stops for #embedded!)
  // -------------------------------------------------------------------------
  const computeStops = () => {
    const stops = [];
    const vh = window.innerHeight;

    // Stop 0: Full-page Hero
    stops.push({ id: 'whyHero', y: 0, duration: 1380 });

    // Stops 1..4: Sticky "What Embedded Means" (01 -> 02 -> 03 -> 04)
    if (embeddedTrack) {
      const trackTop = embeddedTrack.offsetTop;
      const trackSpan = Math.max(vh, embeddedTrack.offsetHeight - vh);
      for (let i = 0; i < 4; i++) {
        const frac = i / 3;
        stops.push({
          id: `embedded-${i}`,
          y: Math.round(trackTop + frac * trackSpan),
          duration: i === 0 ? 1320 : 960,
        });
      }
    }

    if (whereWeFit) {
      stops.push({ id: 'where-we-fit', y: whereWeFit.offsetTop, duration: 1360 });
    }
    if (howWeWork) {
      stops.push({ id: 'how-we-work', y: howWeWork.offsetTop, duration: 1360 });
    }
    if (whyContact) {
      stops.push({
        id: 'whyContact',
        y: Math.max(0, document.documentElement.scrollHeight - vh),
        duration: 1360,
      });
    }

    return stops;
  };

  const syncEmbeddedFromScroll = (scrollY, stops, activeStopIndex) => {
    if (!embeddedTrack || window.innerWidth <= 1024) return;

    // Only update active card when the scroll stop actually changes, so hover is never overridden while idle
    const currentStop = stops && stops[activeStopIndex];
    if (currentStop && currentStop.id.startsWith('embedded-')) {
      const idx = parseInt(currentStop.id.split('-')[1], 10);
      if (!Number.isNaN(idx) && idx !== lastScrollEmbeddedIdx) {
        lastScrollEmbeddedIdx = idx;
        setEmbeddedIndex(idx);
      }
      return;
    }

    // Fallback for scrollbar drag: map scrollY inside #embedded to 0..3
    const trackTop = embeddedTrack.offsetTop;
    const trackSpan = Math.max(1, embeddedTrack.offsetHeight - window.innerHeight);
    if (scrollY >= trackTop - window.innerHeight * 0.35 && scrollY <= trackTop + trackSpan + window.innerHeight * 0.35) {
      const progress = Math.max(0, Math.min(1, (scrollY - trackTop) / trackSpan));
      const idx = Math.min(3, Math.round(progress * 3));
      if (idx !== lastScrollEmbeddedIdx) {
        lastScrollEmbeddedIdx = idx;
        setEmbeddedIndex(idx);
      }
    }
  };

  let scroller = null;

  const updateProgress = (scrollY, activeStopIndex = 0) => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.max(0.06, Math.min(1, scrollY / maxScroll));
    if (scrollRailFill) {
      scrollRailFill.style.transform = `scaleY(${p})`;
    }
    document.body.classList.toggle('is-scrolled', scrollY > 36);

    // Auto-invert top header to crisp white whenever the black #where-we-fit section sits under it
    if (whereWeFit) {
      const r = whereWeFit.getBoundingClientRect();
      const isDark = r.top <= 96 && r.bottom >= 96;
      document.body.classList.toggle('header-dark', isDark);
    }

    if (scroller) {
      syncEmbeddedFromScroll(scrollY, scroller.stops, activeStopIndex);
    }
  };

  scroller = new SectionLockScroller({
    getStops: computeStops,
    onUpdate: (y, activeIdx) => updateProgress(y, activeIdx),
  });

  // Hovering, focusing, or clicking any rounded card immediately highlights it & reveals its fluted art + body
  embeddedCards.forEach((card, idx) => {
    card.addEventListener('pointerenter', () => {
      if (performance.now() < ignoreHoverUntil) return;
      setEmbeddedIndex(idx);
    });
    card.addEventListener('focus', () => {
      setEmbeddedIndex(idx);
    });
    card.addEventListener('click', () => {
      setEmbeddedIndex(idx);
      if (window.innerWidth > 1024) {
        lastScrollEmbeddedIdx = idx;
        ignoreHoverUntil = performance.now() + 980;
        scroller.goToId(`embedded-${idx}`, 920);
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setEmbeddedIndex(idx);
      }
    });
  });

  // Scroll-cue button jumps smoothly into What Embedded Means (01)
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-jump');
      if (!targetId) return;
      if (window.innerWidth > 1024) {
        ignoreHoverUntil = performance.now() + 1450;
        if (targetId === 'embedded-0') {
          lastScrollEmbeddedIdx = 0;
          setEmbeddedIndex(0);
        }
        scroller.goToId(targetId, 1340);
      } else {
        const cleanId = targetId.startsWith('embedded-') ? 'embedded' : targetId;
        const el = document.getElementById(cleanId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  updateProgress(window.scrollY, scroller.currentIndex);

  // -------------------------------------------------------------------------
  // 6. Mobile Navigation Drawer
  // -------------------------------------------------------------------------
  const menuBtn = document.getElementById('mobileMenuToggle');
  const drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    const toggleDrawer = (force) => {
      const open = typeof force === 'boolean' ? force : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      menuBtn.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('drawer-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) scroller.pause();
      else scroller.resume();
    };

    menuBtn.addEventListener('click', () => toggleDrawer());
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        toggleDrawer(false);
      }
    });
  }
});
