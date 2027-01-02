/**
 * Gravino v2 — Shared Inner-Page Interactions
 *  1) Header frosted scroll state & mobile navigation drawer
 *  2) Pinterest Masonry category filtering + Enlarged Lightbox (Prev/Next + Keyboard)
 *  3) Global Contact Form validation, USD/INR budget toggle, and /send.php submit
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Frosted header bar on scroll
  const onScroll = () => {
    document.body.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Mobile Navigation Drawer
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

  // 3. Pinterest Masonry Filter & Full-Screen Lightbox (Works / Portfolio Page)
  const masonry = document.getElementById('pinterestMasonry');
  const lightbox = document.getElementById('workLightbox');
  if (masonry && lightbox) {
    const allCards = Array.from(masonry.querySelectorAll('.pin-card'));
    const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
    const countEl = document.getElementById('worksCount');

    const lbImg = document.getElementById('lightboxImg');
    const lbTitle = document.getElementById('lightboxTitle');
    const lbCat = document.getElementById('lightboxCat');
    const lbCaption = document.getElementById('lightboxCaption');
    const lbCounter = document.getElementById('lightboxCounter');
    const lbPrev = document.getElementById('lightboxPrev');
    const lbNext = document.getElementById('lightboxNext');
    const lbClose = document.getElementById('lightboxClose');

    let visibleCards = [...allCards];
    let activeIdx = 0;

    // Exact CSS-Grid Masonry row-span layout (allows 2-column featured cards + tight zero-gap packing)
    const layoutMasonry = () => {
      if (window.innerWidth <= 640) {
        allCards.forEach((card) => {
          card.style.gridRowEnd = '';
        });
        return;
      }
      const rowHeight = 10;
      const gap = window.innerWidth <= 960 ? 16 : 22;
      allCards.forEach((card) => {
        if (card.classList.contains('is-hidden')) {
          card.style.gridRowEnd = '';
          return;
        }
        const media = card.querySelector('.pin-media');
        const meta = card.querySelector('.pin-meta');
        const h = (media ? media.getBoundingClientRect().height : 0) + (meta ? meta.getBoundingClientRect().height : 0);
        if (h > 0) {
          const span = Math.ceil((h + gap) / rowHeight);
          card.style.gridRowEnd = `span ${span}`;
        }
      });
    };

    allCards.forEach((card) => {
      const img = card.querySelector('img');
      if (img && !img.complete) {
        img.addEventListener('load', layoutMasonry, { once: true });
      }
    });
    window.addEventListener('resize', () => requestAnimationFrame(layoutMasonry), { passive: true });
    window.addEventListener('load', layoutMasonry, { once: true });
    requestAnimationFrame(layoutMasonry);

    const updateCount = () => {
      if (countEl) {
        const n = visibleCards.length;
        countEl.textContent = `${String(n).padStart(2, '0')} ${n === 1 ? 'PIECE' : 'PIECES'}`;
      }
    };

    // Category filtering
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        visibleCards = [];
        allCards.forEach((card) => {
          const cat = card.getAttribute('data-category') || '';
          const match = filter === 'all' || cat === filter;
          card.classList.toggle('is-hidden', !match);
          if (match) visibleCards.push(card);
        });
        updateCount();
        requestAnimationFrame(layoutMasonry);
      });
    });

    const renderLightboxItem = (index) => {
      if (!visibleCards.length) return;
      activeIdx = ((index % visibleCards.length) + visibleCards.length) % visibleCards.length;
      const card = visibleCards[activeIdx];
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
        lbCounter.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(visibleCards.length).padStart(2, '0')}`;
      }
    };

    const openLightbox = (card) => {
      const idx = visibleCards.indexOf(card);
      if (idx === -1) return;
      renderLightboxItem(idx);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    };

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    allCards.forEach((card) => {
      card.addEventListener('click', () => openLightbox(card));
    });

    if (lbPrev) lbPrev.addEventListener('click', (e) => { e.stopPropagation(); renderLightboxItem(activeIdx - 1); });
    if (lbNext) lbNext.addEventListener('click', (e) => { e.stopPropagation(); renderLightboxItem(activeIdx + 1); });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);

    // Click outside image to close
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.classList.contains('lightbox-stage')) {
        closeLightbox();
      }
    });

    // Keyboard navigation inside enlarged lightbox
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') renderLightboxItem(activeIdx + 1);
      else if (e.key === 'ArrowLeft') renderLightboxItem(activeIdx - 1);
    });

    updateCount();
  }

  // 4. Global Contact Intake Form (Optional Phone + USD/INR Budget Toggle + Human Validation)
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const budgetSelect = document.getElementById('budgetField');
    const currencyBtns = Array.from(document.querySelectorAll('.currency-toggle button'));
    const statusBox = document.getElementById('formStatus');

    const budgetOptions = {
      USD: [
        'Select an indicative range',
        'Under $5,000',
        '$5,000 – $15,000',
        '$15,000 – $35,000',
        '$35,000+',
        'Monthly Retainer',
      ],
      INR: [
        'Select an indicative range',
        '₹1L – ₹3L',
        '₹3L – ₹8L',
        '₹8L – ₹20L',
        '₹20L+',
        'Monthly Retainer',
      ],
    };

    const setCurrency = (curr) => {
      currencyBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-currency') === curr));
      if (!budgetSelect) return;
      const list = budgetOptions[curr] || budgetOptions.USD;
      budgetSelect.innerHTML = list
        .map((label, i) => `<option value="${i === 0 ? '' : label}">${label}</option>`)
        .join('');
    };

    currencyBtns.forEach((btn) => {
      btn.addEventListener('click', () => setCurrency(btn.getAttribute('data-currency') || 'USD'));
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let firstInvalid = null;

      const checks = [
        { id: 'nameField', errId: 'nameErr', msg: 'Please tell us your name.' },
        { id: 'emailField', errId: 'emailErr', msg: 'We need a work email to reply to.', isEmail: true },
        { id: 'serviceField', errId: 'serviceErr', msg: 'Choose the closest capability fit.' },
        { id: 'timelineField', errId: 'timelineErr', msg: 'Choose a rough timeline.' },
        { id: 'detailsField', errId: 'detailsErr', msg: 'A line or two about what you are working on is enough.' },
      ];

      checks.forEach(({ id, errId, msg, isEmail }) => {
        const input = document.getElementById(id);
        const err = document.getElementById(errId);
        if (!input || !err) return;
        const val = input.value.trim();
        const valid = isEmail ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) : val.length > 0;
        err.textContent = valid ? '' : msg;
        if (!valid && !firstInvalid) firstInvalid = input;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      // Attempt posting to /send.php (cPanel hosting). On static hosts like Vercel where PHP
      // is unavailable, honestly open a pre-filled email draft and show a clear fallback message.
      const payload = Object.fromEntries(new FormData(contactForm).entries());
      let sentViaServer = false;
      try {
        const res = await fetch('/send.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        sentViaServer = res.ok;
      } catch (_) {
        sentViaServer = false;
      }

      if (statusBox) {
        if (sentViaServer) {
          statusBox.textContent =
            'Thank you — your brief has been received. A senior member of our team replies within one working day.';
          contactForm.reset();
        } else {
          const subject = encodeURIComponent(
            `Project Brief: ${payload.service || 'Gravino Inquiry'} — ${payload.company || payload.name || ''}`
          );
          const bodyLines = [
            `Name: ${payload.name || ''}`,
            `Company: ${payload.company || ''}`,
            `Work Email: ${payload.email || ''}`,
            `Phone / WhatsApp: ${payload.phone || ''}`,
            `Capability: ${payload.service || ''}`,
            `Timeline: ${payload.timeline || ''}`,
            `Indicative Budget: ${payload.budget || ''}`,
            '',
            'About the project:',
            payload.details || '',
          ];
          const mailtoUrl = `mailto:create@gravino.in?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
          statusBox.innerHTML =
            'Our email server is not connected on this preview link yet. ' +
            `Please <a href="${mailtoUrl}" style="text-decoration:underline;font-weight:600;">click here to send your pre-filled brief via email</a> ` +
            'to <strong>create@gravino.in</strong> — a partner replies within one working day.';
          window.location.href = mailtoUrl;
        }
        statusBox.classList.add('is-visible');
      }
    });
  }
});
