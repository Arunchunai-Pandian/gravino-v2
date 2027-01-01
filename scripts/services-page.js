import { SectionLockScroller } from './scroller.js';
import { mountServicesHero } from './services-hero.js';

/**
 * Gravino v2 — Services Page Controller
 *  - Mounts interactive horizontal louvered Hero + STATIC thick 3D glass tube
 *    (with projected frosted blur mask over Hero text & flowing internal gradient)
 *  - Locks desktop scrolling cleanly across:
 *      Stop 0: Full-screen Services Hero
 *      Stops 1-4: ONE single STATIC 100vh capabilities frame where ONLY the
 *                 left-side text and seam-overlapping headings glide smoothly up
 *      Stop 5: Closing CTA + Footer
 */

document.addEventListener('DOMContentLoaded', () => {
  const hero = document.getElementById('servicesHero');
  const bgCanvas = document.getElementById('servicesHeroBgCanvas');
  const planetCanvas = document.getElementById('servicesPlanetCanvas');
  const scrollRailFill = document.getElementById('scrollRailFill');

  const capTrack = document.getElementById('capabilities');
  const capPanels = Array.from(document.querySelectorAll('.srv-cap-panel'));
  const seamItems = Array.from(document.querySelectorAll('.srv-seam-item'));
  const stepBtns = Array.from(document.querySelectorAll('.srv-step-btn'));
  const stepLabel = document.getElementById('srvStepLabel');
  const closingSection = document.getElementById('servicesContact');

  if (hero && bgCanvas && planetCanvas) {
    mountServicesHero(hero, bgCanvas, planetCanvas);
  }

  // Switch active capability inside the static 100vh stage (ONLY text moves!)
  let activeCap = 0;

  const setCapability = (index) => {
    const clamped = Math.max(0, Math.min(capPanels.length - 1, index));
    if (clamped === activeCap && capPanels[clamped]?.classList.contains('is-active')) {
      return;
    }
    activeCap = clamped;

    capPanels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === clamped);
      panel.classList.toggle('is-above', i < clamped);
      panel.classList.toggle('is-below', i > clamped);
    });

    seamItems.forEach((item, i) => {
      item.classList.toggle('is-active', i === clamped);
      item.classList.toggle('is-above', i < clamped);
      item.classList.toggle('is-below', i > clamped);
    });

    stepBtns.forEach((btn, i) => {
      const isAct = i === clamped;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    if (stepLabel) {
      stepLabel.textContent = `Capability ${String(clamped + 1).padStart(2, '0')} of 04`;
    }
  };

  // Compute discrete section-lock stops (Hero -> 4 stops inside static #capabilities -> Closing)
  const computeStops = () => {
    const stops = [];
    const vh = window.innerHeight;

    stops.push({ id: 'servicesHero', y: 0, duration: 1380 });

    if (capTrack) {
      const trackTop = capTrack.offsetTop;
      const trackSpan = Math.max(vh, capTrack.offsetHeight - vh);
      for (let i = 0; i < 4; i++) {
        const frac = i / 3;
        stops.push({
          id: `cap-${i}`,
          y: Math.round(trackTop + frac * trackSpan),
          duration: i === 0 ? 1360 : 940,
        });
      }
    }

    if (closingSection) {
      stops.push({
        id: 'servicesContact',
        y: Math.max(0, document.documentElement.scrollHeight - vh),
        duration: 1380,
      });
    }

    return stops;
  };

  const syncCapFromScroll = (scrollY, stops, activeStopIndex) => {
    if (!capTrack || window.innerWidth <= 1024) return;

    const currentStop = stops && stops[activeStopIndex];
    if (currentStop && currentStop.id.startsWith('cap-')) {
      const idx = parseInt(currentStop.id.split('-')[1], 10);
      if (!Number.isNaN(idx)) {
        setCapability(idx);
        return;
      }
    }

    // Fallback for scrollbar drag
    const trackTop = capTrack.offsetTop;
    const trackSpan = Math.max(1, capTrack.offsetHeight - window.innerHeight);
    if (
      scrollY >= trackTop - window.innerHeight * 0.35 &&
      scrollY <= trackTop + trackSpan + window.innerHeight * 0.35
    ) {
      const progress = Math.max(0, Math.min(1, (scrollY - trackTop) / trackSpan));
      setCapability(Math.min(3, Math.round(progress * 3)));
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
    if (scroller) {
      syncCapFromScroll(scrollY, scroller.stops, activeStopIndex);
    }
  };

  scroller = new SectionLockScroller({
    getStops: computeStops,
    onUpdate: (y, activeIdx) => updateProgress(y, activeIdx),
  });

  // Top 01-04 stepper buttons inside the static capability stage
  stepBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      setCapability(idx);
      if (window.innerWidth > 1024) {
        scroller.goToId(`cap-${idx}`, 920);
      }
    });
  });

  // Hero anchor pills + Scroll cue
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-jump');
      if (!targetId) return;
      if (targetId.startsWith('cap-')) {
        const idx = parseInt(targetId.split('-')[1], 10);
        if (!Number.isNaN(idx)) setCapability(idx);
      }
      if (window.innerWidth > 1024) {
        scroller.goToId(targetId, 1340);
      } else {
        const el = document.getElementById('capabilities');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Support hash deep links like /services/#brand-identity
  const hashMap = {
    '#business-communication': 0,
    '#brand-identity': 1,
    '#marketing-growth': 2,
    '#experience-engagement': 3,
  };
  if (window.location.hash && hashMap[window.location.hash] !== undefined) {
    const idx = hashMap[window.location.hash];
    setCapability(idx);
    if (window.innerWidth > 1024) {
      setTimeout(() => scroller.goToId(`cap-${idx}`, 1200), 100);
    }
  }

  updateProgress(window.scrollY, scroller.currentIndex);

  // Mobile Navigation Drawer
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
