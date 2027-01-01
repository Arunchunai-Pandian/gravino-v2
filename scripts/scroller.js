/**
 * Gravino v2 — Precision Section-Lock Scroll Engine
 *
 * Designed for executive presentation-grade pacing on desktop (> 1024px):
 *  - Every single wheel notch, trackpad swipe, or keyboard step glides smoothly
 *    and LOCKS squarely onto the next discrete visual stop (no stranded mid-blurs).
 *  - Built-in macOS trackpad inertia-tail filter: prevents a single swipe's decaying
 *    momentum stream from accidentally skipping multiple sections.
 *  - Preserves native touch scrolling on tablet/mobile (<= 1024px) and gracefully
 *    handles scrollbar drags (snapping softly to the nearest stop after release).
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Velvety executive easing: blended sine + quartic for a feather-soft launch,
// calm unhurried cruise, and long, butter-smooth settle into each locked section
function easeEditorial(t) {
  const sine = -(Math.cos(Math.PI * t) - 1) / 2;
  const quart = t < 0.5
    ? 8 * t * t * t * t
    : 1 - Math.pow(-2 * t + 2, 4) / 2;
  return sine * 0.45 + quart * 0.55;
}

export class SectionLockScroller {
  /**
   * @param {Object} opts
   * @param {() => Array<{ id: string, y: number, duration?: number }>} opts.getStops
   * @param {(scrollY: number, activeIndex: number) => void} opts.onUpdate
   * @param {number} [opts.desktopMinWidth=1025]
   */
  constructor({ getStops, onUpdate, desktopMinWidth = 1025 }) {
    this.getStops = getStops;
    this.onUpdate = onUpdate;
    this.desktopMinWidth = desktopMinWidth;

    this.stops = [];
    this.currentIndex = 0;
    this.currentY = window.scrollY || 0;
    this.isAnimating = false;
    this.isPaused = false;

    // Animation state
    this.animStartY = 0;
    this.animTargetY = 0;
    this.animStartTime = 0;
    this.animDuration = 1480;
    this.rafId = null;

    // Trackpad inertia-tail guard state
    this.wheelAccum = 0;
    this.lastWheelTime = 0;
    this.prevAbsDelta = 0;
    this.cooldownUntil = 0;
    this.ignoringTail = false;
    this.scrollbarSettleTimer = null;

    this.recomputeStops();
    this._syncIndexFromScroll();
    this._bindEvents();
  }

  isDesktop() {
    return window.innerWidth >= this.desktopMinWidth;
  }

  recomputeStops() {
    this.stops = this.getStops();
  }

  pause() {
    this.isPaused = true;
    this._cancelAnim();
  }

  resume() {
    this.isPaused = false;
  }

  _syncIndexFromScroll() {
    if (!this.stops.length) return;
    const y = window.scrollY;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.stops.length; i++) {
      const d = Math.abs(this.stops[i].y - y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.currentIndex = bestIdx;
    this.currentY = y;
  }

  /**
   * Smoothly glide and lock onto a specific stop index.
   */
  goToIndex(index, durationOverride = null) {
    if (!this.stops.length) return;
    const clamped = clamp(index, 0, this.stops.length - 1);
    const stop = this.stops[clamped];
    if (!stop) return;

    const startY = window.scrollY;
    const targetY = Math.round(stop.y);
    const distance = Math.abs(targetY - startY);

    this.currentIndex = clamped;

    if (distance < 2) {
      window.scrollTo(0, targetY);
      this.currentY = targetY;
      this.onUpdate(targetY, clamped);
      return;
    }

    this._cancelAnim();
    this.isAnimating = true;
    this.animStartY = startY;
    this.animTargetY = targetY;
    this.animStartTime = performance.now();

    // Unhurried, silky luxury pacing (~1.45s-1.55s between sections, ~1.7s for far nav jumps)
    const defaultDur = stop.duration || (distance > window.innerHeight * 2 ? 1700 : 1480);
    this.animDuration = durationOverride || defaultDur;

    const tick = (now) => {
      const elapsed = now - this.animStartTime;
      const t = clamp(elapsed / this.animDuration, 0, 1);
      const eased = easeEditorial(t);
      const nextY = this.animStartY + (this.animTargetY - this.animStartY) * eased;

      window.scrollTo(0, nextY);
      this.currentY = nextY;
      this.onUpdate(nextY, this.currentIndex);

      if (t < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.isAnimating = false;
        this.rafId = null;
        window.scrollTo(0, this.animTargetY);
        this.currentY = this.animTargetY;
        this.onUpdate(this.animTargetY, this.currentIndex);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  /**
   * Jump directly to a named stop id (e.g., 'hero-1', 'services-0', 'gallery', 'case-0', 'contact')
   */
  goToId(id, durationOverride = null) {
    this.recomputeStops();
    const idx = this.stops.findIndex((s) => s.id === id);
    if (idx !== -1) {
      this.goToIndex(idx, durationOverride);
    }
  }

  _cancelAnim() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.isAnimating = false;
  }

  _step(direction) {
    this.recomputeStops();
    const next = clamp(this.currentIndex + direction, 0, this.stops.length - 1);
    if (next === this.currentIndex && Math.abs(window.scrollY - this.stops[next].y) < 4) {
      return;
    }
    this.goToIndex(next);
  }

  _bindEvents() {
    // 1. Desktop Wheel / Trackpad Handler with macOS Momentum-Tail Filtering
    window.addEventListener(
      'wheel',
      (e) => {
        if (this.isPaused || !this.isDesktop()) return;
        // Allow pinch-to-zoom (ctrlKey) untouched
        if (e.ctrlKey) return;

        e.preventDefault();

        const now = performance.now();
        const dy = e.deltaY;
        const absDy = Math.abs(dy);
        const dt = now - this.lastWheelTime;

        // If user paused briefly (> 220ms), treat as a brand new intentional gesture
        if (dt > 220) {
          this.wheelAccum = 0;
          this.ignoringTail = false;
          this.prevAbsDelta = 0;
        }

        // While animating or inside short post-step cooldown, absorb inertia tail
        if (this.isAnimating || now < this.cooldownUntil) {
          this.lastWheelTime = now;
          this.prevAbsDelta = absDy;
          return;
        }

        // If still absorbing a decaying trackpad inertia tail after cooldown:
        // only break out if a fresh rising velocity spike appears!
        if (this.ignoringTail) {
          const isFreshGesture = absDy > Math.max(26, this.prevAbsDelta * 1.45);
          this.lastWheelTime = now;
          this.prevAbsDelta = absDy;
          if (!isFreshGesture) return;
          this.ignoringTail = false;
          this.wheelAccum = 0;
        }

        this.lastWheelTime = now;
        this.prevAbsDelta = absDy;
        this.wheelAccum += dy;

        // Crisp intentional threshold so tiny palm/trackpad brushes don't fire
        if (Math.abs(this.wheelAccum) >= 22) {
          const dir = this.wheelAccum > 0 ? 1 : -1;
          this.wheelAccum = 0;
          this.ignoringTail = true;
          this._step(dir);
          this.cooldownUntil = now + Math.max(950, this.animDuration - 120);
        }
      },
      { passive: false }
    );

    // 2. Keyboard Navigation (ArrowDown/Up, PageDown/Up, Space, Home, End)
    window.addEventListener('keydown', (e) => {
      if (this.isPaused || !this.isDesktop()) return;
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        if (!this.isAnimating) this._step(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        if (!this.isAnimating) this._step(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        this.goToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        this.recomputeStops();
        this.goToIndex(this.stops.length - 1);
      }
    });

    // 3. Native Scroll Sync (mobile touch + desktop scrollbar drags)
    window.addEventListener(
      'scroll',
      () => {
        if (this.isAnimating) return;
        this.currentY = window.scrollY;
        this.recomputeStops();
        this._syncIndexFromScroll();
        this.onUpdate(this.currentY, this.currentIndex);

        // If user dragged the desktop scrollbar directly, gently lock to nearest stop once idle
        if (this.isDesktop() && !this.isPaused) {
          if (this.scrollbarSettleTimer) clearTimeout(this.scrollbarSettleTimer);
          this.scrollbarSettleTimer = setTimeout(() => {
            if (this.isAnimating || this.isPaused) return;
            this.recomputeStops();
            this._syncIndexFromScroll();
            const nearest = this.stops[this.currentIndex];
            if (nearest && Math.abs(window.scrollY - nearest.y) > 8) {
              this.goToIndex(this.currentIndex, 920);
            }
          }, 220);
        }
      },
      { passive: true }
    );

    // 4. Resize Recalculation (re-aligns cleanly onto the current stop)
    window.addEventListener(
      'resize',
      () => {
        this.recomputeStops();
        if (this.isDesktop() && this.stops[this.currentIndex] && !this.isAnimating) {
          const y = Math.round(this.stops[this.currentIndex].y);
          window.scrollTo(0, y);
          this.currentY = y;
        }
        this.onUpdate(window.scrollY, this.currentIndex);
      },
      { passive: true }
    );
  }
}
