import { AtmosphericBackground } from './background.js';
import { GlassPlanetEngine } from './planet.js?v=20270102b';
import { SectionLockScroller } from './scroller.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

document.addEventListener('DOMContentLoaded', () => {
  const bgCanvas = document.getElementById('bg-canvas');
  const canvas = document.getElementById('planet-canvas');
  const orbSlot = document.getElementById('orbSlot');
  const glassBlurEl = document.getElementById('planetGlassBlur');
  const runway = document.getElementById('heroRunway');
  const servicesRunway = document.getElementById('services');
  const marqueeSection = document.getElementById('gallery');
  const presSection = document.getElementById('presentation');
  const galleryRunway = document.getElementById('portfolio');
  const contactSection = document.getElementById('contact');
  const heroLockup = document.getElementById('heroLockup');
  const glyphY = document.getElementById('glyphY');
  const glyphUR = document.getElementById('glyphUR');
  const rowMid = document.getElementById('rowMid');
  const wordPartner = document.getElementById('wordPartner');
  const heroSubhead = document.getElementById('heroSubhead');
  const heroFooterBar = document.getElementById('heroFooterBar');
  const orbitStageCopy = document.getElementById('orbitStageCopy');
  const scrollRailFill = document.getElementById('scrollRailFill');

  const navLinks = document.querySelectorAll('.nav-stacked a[data-nav]');
  const numSelectors = Array.from(document.querySelectorAll('.num-selector'));
  const contentPanels = Array.from(document.querySelectorAll('.cap-content-panel'));
  const presTabs = Array.from(document.querySelectorAll('.pres-tab'));
  const presMedia = Array.from(document.querySelectorAll('.pres-media'));
  const presPanels = Array.from(document.querySelectorAll('.pres-deliver-panel'));
  const presLevel3Video = document.getElementById('presLevel3Video');
  const galleryRows = Array.from(document.querySelectorAll('.gallery-row'));
  const galleryCounter = document.getElementById('galleryCounter');

  // 1. Initialize Three.js Interactive Atmospheric Background + 3D Glass Planet
  let bg = null;
  let planet = null;
  try {
    if (bgCanvas) {
      bg = new AtmosphericBackground(bgCanvas);
    }
    planet = new GlassPlanetEngine(canvas, orbSlot, glassBlurEl);
  } catch (err) {
    console.warn('WebGL unavailable, falling back to static visuals:', err);
    document.documentElement.classList.add('no-webgl');
  }

  // Wait until Switzer & IBM Plex Sans are loaded, lock exact untransformed slot coordinates,
  // then reveal hero typography and the already-positioned 3D planet smoothly with zero jump.
  let revealed = false;
  const revealHero = () => {
    if (revealed) return;
    revealed = true;
    if (planet) planet.measureSlot();
    requestAnimationFrame(() => {
      document.body.classList.add('is-ready');
    });
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(revealHero);
  } else {
    revealHero();
  }
  setTimeout(revealHero, 650);

  // 2. Cursor reactivity for atmospheric flow, particles & optical softbox highlights
  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      if (bg) bg.setMouseNormalized(nx, ny);
      if (planet) planet.setMouseNormalized(nx, ny);
    },
    { passive: true }
  );

  // 3. Section 2 Capabilities Switcher (Exact move-out + staggered move-in animation)
  let activeCapIndex = 0;
  let exitTimeout = null;
  let lastScrollCapIndex = -1;

  function setActiveCapability(index) {
    const clamped = clamp(index, 0, contentPanels.length - 1);
    if (clamped === activeCapIndex) return;

    const outgoingPanel = contentPanels[activeCapIndex];
    const incomingPanel = contentPanels[clamped];
    if (!incomingPanel) return;

    if (exitTimeout) clearTimeout(exitTimeout);
    activeCapIndex = clamped;

    numSelectors.forEach((btn, i) => {
      const isAct = i === clamped;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    if (outgoingPanel) {
      outgoingPanel.classList.remove('is-active');
      outgoingPanel.classList.add('is-exiting');
      exitTimeout = setTimeout(() => {
        outgoingPanel.classList.remove('is-exiting');
      }, 420);
    }

    contentPanels.forEach((panel, i) => {
      if (i !== clamped && panel !== outgoingPanel) {
        panel.classList.remove('is-active', 'is-exiting');
      }
    });

    requestAnimationFrame(() => {
      incomingPanel.classList.remove('is-exiting');
      incomingPanel.classList.add('is-active');
    });
  }

  // 4. Section 3 Presentation Levels Switcher (Level 01 Express / Level 02 Craft / Level 03 Impact)
  let activePresLevel = 0;

  function setPresentationLevel(idx) {
    const clamped = clamp(idx, 0, presTabs.length - 1);
    activePresLevel = clamped;

    presTabs.forEach((btn, i) => {
      const sel = i === clamped;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-selected', String(sel));
    });
    presMedia.forEach((el, i) => el.classList.toggle('is-active', i === clamped));
    presPanels.forEach((el, i) => el.classList.toggle('is-active', i === clamped));

    if (presLevel3Video) {
      if (clamped === 2) {
        presLevel3Video.currentTime = 0;
        const playPromise = presLevel3Video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        presLevel3Video.pause();
      }
    }
  }

  presTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => setPresentationLevel(idx));
  });

  // 4B. Section 4 Case Studies Switcher (Musign-style 4-row accordion on Grey BG)
  let activeGalleryIndex = 0;
  let lastScrollGalleryIndex = -1;

  function setActiveGallery(index) {
    const clamped = clamp(index, 0, galleryRows.length - 1);
    if (clamped === activeGalleryIndex) return;
    activeGalleryIndex = clamped;

    galleryRows.forEach((row, i) => {
      const isAct = i === clamped;
      row.classList.toggle('is-active', isAct);
      const trigger = row.querySelector('.gallery-row-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', String(isAct));
    });

    if (galleryCounter) {
      galleryCounter.textContent = `CASE STUDY 0${clamped + 1} / 0${galleryRows.length}`;
    }
  }

  // 5. Master Choreography Updater (Driven cleanly on every frame of SectionLockScroller)
  function updateChoreography(scrollY = window.scrollY) {
    const vh = window.innerHeight;
    const totalScrollable = Math.max(1, document.documentElement.scrollHeight - vh);
    const totalP = clamp(scrollY / totalScrollable, 0, 1);

    if (scrollRailFill) {
      scrollRailFill.style.transform = `scaleY(${Math.max(0.05, totalP)})`;
    }

    // --- Hero Runway (Stage 1 -> Stage 2) ---
    let heroP = 0;
    if (runway) {
      const heroMax = Math.max(1, runway.offsetHeight - vh);
      heroP = clamp(scrollY / heroMax, 0, 1);
    }

    // --- Section 2 Runway (Planet Dock + 01-04 Highlight) ---
    let sec2Enter = 0;
    let sec2Progress = 0;
    if (servicesRunway) {
      const rect = servicesRunway.getBoundingClientRect();
      sec2Enter = clamp((vh - rect.top) / vh, 0, 1);

      const sec2Scrollable = Math.max(1, servicesRunway.offsetHeight - vh);
      sec2Progress = clamp(-rect.top / sec2Scrollable, 0, 1);

      if (window.innerWidth > 1024 && sec2Enter > 0.6 && rect.bottom >= vh * 0.25) {
        const scrollIdx = Math.min(3, Math.floor(sec2Progress * 3.999));
        if (scrollIdx !== lastScrollCapIndex) {
          lastScrollCapIndex = scrollIdx;
          setActiveCapability(scrollIdx);
        }
      } else {
        lastScrollCapIndex = -1;
      }
    }

    // --- Section 2.5 Gallery Marquee Entry -> Smoothly Fade 3D Planet Out ---
    let marqueeFade = 0;
    if (marqueeSection) {
      const mRect = marqueeSection.getBoundingClientRect();
      marqueeFade = clamp((vh * 0.92 - mRect.top) / (vh * 0.55), 0, 1);
    }

    if (bg) {
      bg.setScrollProgress(heroP);
      bg.setSection2Progress(sec2Enter);
    }
    if (planet) {
      planet.setScrollProgress(heroP);
      planet.setSection2State(sec2Enter, activeCapIndex);
      planet.setExitFade(marqueeFade);
    }

    // --- Hero Stage 1 Exit (0.01 -> 0.36) ---
    const exitT = smoothstep(0.01, 0.36, heroP);
    const footerExitT = smoothstep(0.0, 0.16, heroP);

    if (heroLockup) {
      heroLockup.style.opacity = String(1 - exitT);
      heroLockup.style.filter = exitT > 0.01 ? `blur(${(exitT * 8).toFixed(2)}px)` : 'none';
      heroLockup.style.transform = `scale(${(1 + exitT * 0.035).toFixed(4)})`;
    }

    if (glyphY) glyphY.style.transform = `translate3d(${(-exitT * 42).toFixed(1)}px, ${(-exitT * 14).toFixed(1)}px, 0)`;
    if (glyphUR) glyphUR.style.transform = `translate3d(${(exitT * 46).toFixed(1)}px, ${(-exitT * 14).toFixed(1)}px, 0)`;
    if (rowMid) rowMid.style.transform = `translate3d(0, ${(exitT * 18).toFixed(1)}px, 0)`;
    if (wordPartner) wordPartner.style.transform = `translate3d(${(-exitT * 24).toFixed(1)}px, ${(exitT * 30).toFixed(1)}px, 0)`;
    if (heroSubhead) heroSubhead.style.transform = `translate3d(${(exitT * 24).toFixed(1)}px, ${(exitT * 30).toFixed(1)}px, 0)`;

    if (heroFooterBar) {
      heroFooterBar.style.opacity = String(1 - footerExitT);
      heroFooterBar.style.transform = `translateY(${(footerExitT * 16).toFixed(1)}px)`;
    }

    // --- Stage 2 Copy In (0.44 -> 0.70) and Clean Hand-off into Section 2 ---
    const beat2In = smoothstep(0.44, 0.70, heroP);
    const beat2Out = smoothstep(0.12, 0.56, sec2Enter);
    const beat2Opacity = beat2In * (1 - beat2Out);

    if (orbitStageCopy) {
      orbitStageCopy.style.opacity = String(beat2Opacity);
      const yShift = (1 - beat2In) * 24 - beat2Out * 26;
      orbitStageCopy.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
      orbitStageCopy.setAttribute('aria-hidden', beat2Opacity > 0.2 ? 'false' : 'true');
    }

    // --- Section 3 Black-BG Presentation Design -> Auto Dark Header Invert ---
    let inPresentation = false;
    if (presSection) {
      const pRect = presSection.getBoundingClientRect();
      inPresentation = pRect.top <= 84 && pRect.bottom > 84;
      if (!inPresentation && presLevel3Video && !presLevel3Video.paused) {
        presLevel3Video.pause();
      }
    }

    // --- Section 4 Grey-BG Case Studies (Dark Ink Header) ---
    let inGallery = false;
    let inContact = false;
    if (galleryRunway) {
      const gRect = galleryRunway.getBoundingClientRect();
      const gScrollable = Math.max(1, galleryRunway.offsetHeight - vh);
      const gProgress = clamp(-gRect.top / gScrollable, 0, 1);

      inGallery = gRect.top <= 56 && gRect.bottom > 110;

      if (window.innerWidth > 1024 && gRect.top <= vh * 0.25 && gRect.bottom >= vh * 0.25) {
        const gIdx = Math.min(galleryRows.length - 1, Math.floor(gProgress * (galleryRows.length - 0.001)));
        if (gIdx !== lastScrollGalleryIndex) {
          lastScrollGalleryIndex = gIdx;
          setActiveGallery(gIdx);
        }
      } else {
        lastScrollGalleryIndex = -1;
      }
    }

    if (contactSection) {
      const cRect = contactSection.getBoundingClientRect();
      inContact = cRect.top <= vh * 0.45;
    }

    document.body.classList.toggle('header-dark', inPresentation);

    let activeNav = '';
    if (inContact) activeNav = 'contact';
    else if (inGallery) activeNav = 'portfolio';
    else if (inPresentation || sec2Enter > 0.55) activeNav = 'services';

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', activeNav !== '' && link.getAttribute('data-nav') === activeNav);
    });
  }

  // 6. Initialize Precision Section-Lock Scroll Engine (12 Exact Locked Stops!)
  function computeExactStops() {
    const vh = window.innerHeight;
    const stops = [];

    // Stop 0: Hero Stage 1 (Y[O]UR COMMUNICATIONS PARTNER)
    stops.push({ id: 'top', y: 0, duration: 1350 });

    // Hero Stage 1 -> Stage 2 in 2 smooth scroll beats:
    //   Beat 1 (mid-transition): Hero text parts, planet detaches & zooms, particles expand
    //   Beat 2 (Stage 2 lock):   Four capabilities + zoomed planet, thin rings & marble moon
    if (runway) {
      const heroMax = Math.max(1, runway.offsetHeight - vh);
      stops.push({ id: 'stage-1-to-2', y: Math.round(heroMax * 0.42), duration: 1250 });
      stops.push({ id: 'stage-2', y: Math.round(heroMax * 0.86), duration: 1320 });
    }

    // Hero Stage 2 -> Section 2 in 2 smooth scroll beats, followed by Capabilities 01..04:
    //   Beat 1 (mid-transition): Stage 2 clears, rings/moon fade out, planet glides down-left
    //   Beat 2 (Section 2 lock): 01 Business Communication locked cleanly
    if (servicesRunway) {
      const sTop = servicesRunway.offsetTop;
      const sScroll = Math.max(1, servicesRunway.offsetHeight - vh);
      stops.push({ id: 'stage-2-to-services', y: Math.round(sTop - vh * 0.46), duration: 1250 });
      for (let i = 0; i < 4; i++) {
        const stopY = i === 0 ? sTop + 12 : Math.round(sTop + sScroll * ((i + 0.35) / 4));
        stops.push({ id: `services-${i}`, y: stopY, duration: i === 0 ? 1320 : 1120 });
      }
    }

    // Stop 6: Section 2.5 Gallery Marquee (100vh full-screen lock!)
    if (marqueeSection) {
      stops.push({ id: 'gallery', y: marqueeSection.offsetTop, duration: 1520 });
    }

    // Stop 7: Section 3 Presentation Design (Black BG, 100vh full-screen lock!)
    if (presSection) {
      stops.push({ id: 'presentation', y: presSection.offsetTop, duration: 1480 });
    }

    // Stops 8..11: Section 4 Case Studies (Grey BG, 01..04)
    if (galleryRunway) {
      const gTop = galleryRunway.offsetTop;
      const gScroll = Math.max(1, galleryRunway.offsetHeight - vh);
      for (let i = 0; i < galleryRows.length; i++) {
        const stopY = i === 0 ? gTop + 12 : Math.round(gTop + gScroll * ((i + 0.35) / galleryRows.length));
        stops.push({ id: `case-${i}`, y: stopY, duration: i === 0 ? 1550 : 1100 });
      }
    }

    // Stop 11: Section 4 Start a Project + Footer (Exact Bottom Lock)
    const maxDocY = Math.max(0, document.documentElement.scrollHeight - vh);
    stops.push({ id: 'contact', y: maxDocY, duration: 1520 });

    return stops;
  }

  const scroller = new SectionLockScroller({
    getStops: computeExactStops,
    onUpdate: (y) => updateChoreography(y),
  });

  // Hovering 01 / 02 / 03 / 04 switches immediately; clicking locks directly onto that stop
  numSelectors.forEach((btn, idx) => {
    btn.addEventListener('mouseenter', () => {
      setActiveCapability(idx);
      if (planet) planet.setSection2State(1, idx);
    });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      setActiveCapability(idx);
      if (window.innerWidth > 1024) {
        scroller.goToId(`services-${idx}`, 1100);
      }
    });
  });

  // Clicking Case Study rows 01-04 locks directly onto that case study stop
  galleryRows.forEach((row, idx) => {
    const trigger = row.querySelector('.gallery-row-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      setActiveGallery(idx);
      if (window.innerWidth > 1024) {
        scroller.goToId(`case-${idx}`, 1100);
      }
    });
  });

  // Anchor Links (Home, Services, Portfolio, Contact, Start a Project) -> Silky Direct Lock
  const anchorToStopId = {
    '#top': 'top',
    '#services': 'services-0',
    '#gallery': 'gallery',
    '#portfolio': 'case-0',
    '#contact': 'contact',
  };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const stopId = anchorToStopId[href];
      if (stopId && window.innerWidth > 1024) {
        e.preventDefault();
        scroller.goToId(stopId, 1620);
      } else {
        const el = document.querySelector(href);
        if (el) {
          e.preventDefault();
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  updateChoreography(window.scrollY);

  // 6B. Home Gallery Marquee Full-Screen Lightbox (Click to Enlarge + Prev / Next + Keyboard)
  const homeLightbox = document.getElementById('homeGalleryLightbox');
  if (marqueeSection && homeLightbox) {
    const uniqueCards = Array.from(marqueeSection.querySelectorAll('.marquee-group:first-child .m-card'));
    const allMarqueeCards = Array.from(marqueeSection.querySelectorAll('.m-card'));
    const lbImg = document.getElementById('homeLbImg');
    const lbTitle = document.getElementById('homeLbTitle');
    const lbCat = document.getElementById('homeLbCat');
    const lbCaption = document.getElementById('homeLbCaption');
    const lbCounter = document.getElementById('homeLbCounter');
    const lbPrev = document.getElementById('homeLbPrev');
    const lbNext = document.getElementById('homeLbNext');
    const lbClose = document.getElementById('homeLbClose');

    let lbActiveIdx = 0;

    const renderHomeLbItem = (index) => {
      if (!uniqueCards.length) return;
      lbActiveIdx = ((index % uniqueCards.length) + uniqueCards.length) % uniqueCards.length;
      const card = uniqueCards[lbActiveIdx];
      const img = card.querySelector('img');
      if (lbImg && img) {
        lbImg.style.opacity = '0.25';
        lbImg.src = img.getAttribute('src') || '';
        lbImg.alt = img.getAttribute('alt') || '';
        requestAnimationFrame(() => {
          lbImg.style.opacity = '1';
        });
      }
      if (lbTitle) lbTitle.textContent = card.getAttribute('data-title') || '';
      if (lbCat) lbCat.textContent = card.getAttribute('data-category-label') || '';
      if (lbCaption) lbCaption.textContent = card.getAttribute('data-caption') || '';
      if (lbCounter) {
        lbCounter.textContent = `${String(lbActiveIdx + 1).padStart(2, '0')} / ${String(uniqueCards.length).padStart(2, '0')}`;
      }
    };

    const openHomeLb = (idx) => {
      renderHomeLbItem(idx);
      homeLightbox.classList.add('is-open');
      homeLightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lightbox-open');
      document.body.style.overflow = 'hidden';
      scroller.pause();
      if (lbClose) lbClose.focus();
    };

    const closeHomeLb = () => {
      homeLightbox.classList.remove('is-open');
      homeLightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
      document.body.style.overflow = '';
      scroller.resume();
    };

    allMarqueeCards.forEach((card) => {
      const idx = parseInt(card.getAttribute('data-lb-idx') || '0', 10);
      card.addEventListener('click', () => openHomeLb(idx));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHomeLb(idx);
        }
      });
    });

    if (lbPrev) lbPrev.addEventListener('click', (e) => { e.stopPropagation(); renderHomeLbItem(lbActiveIdx - 1); });
    if (lbNext) lbNext.addEventListener('click', (e) => { e.stopPropagation(); renderHomeLbItem(lbActiveIdx + 1); });
    if (lbClose) lbClose.addEventListener('click', closeHomeLb);

    homeLightbox.addEventListener('click', (e) => {
      if (e.target === homeLightbox || e.target.classList.contains('lightbox-stage')) {
        closeHomeLb();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!homeLightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeHomeLb();
      else if (e.key === 'ArrowRight') renderHomeLbItem(lbActiveIdx + 1);
      else if (e.key === 'ArrowLeft') renderHomeLbItem(lbActiveIdx - 1);
    });
  }

  // 7. Mobile Navigation Drawer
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
