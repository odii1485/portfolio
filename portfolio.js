'use strict';
document.documentElement.classList.add('js');
/** Hero specialty line — smooth phrase crossfade (no per-character stagger) */

const HERO_SKILL_ACCENTS = [
  '#bdd4c8',
  '#e9d391',
  '#a8c6b9',
  '#c9d9a8',
  '#dceee6',
  '#e9d391',
];

const EXIT_MS = 380;
const ENTER_MS = 520;

function applyAccent(el, phraseIndex) {
  const color = HERO_SKILL_ACCENTS[phraseIndex % HERO_SKILL_ACCENTS.length];
  el.style.setProperty('--hero-skill-color', color);
}

function setPhrase(el, phrase, phraseIndex) {
  el.textContent = phrase;
  el.className = 'hero-specialty-text';
  applyAccent(el, phraseIndex);
}

function initRotatingText() {
  const mount = document.getElementById('hero-rotating-text');
  if (!mount || mount.dataset.rbRotating) return;
  mount.dataset.rbRotating = '1';

  const phrases = (mount.dataset.phrases || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const texts =
    phrases.length > 0
      ? phrases
      : [
          'Salesforce Commerce Cloud',
          'B2B Commerce · Data Cloud',
          'Shopify Quality Engineering',
          'Test Automation · Robot Framework',
          'API & Database Validation',
          'Agentforce · AI Testing',
        ];

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;

  setPhrase(mount, texts[0], 0);

  if (reduced) return;

  const interval = +(mount.dataset.interval || 3400);

  const rotate = () => {
    if(document.hidden || mount.getBoundingClientRect().bottom<0)return;
    index = (index + 1) % texts.length;
    mount.classList.remove('is-entering');
    mount.classList.add('is-leaving');

    window.setTimeout(() => {
      setPhrase(mount, texts[index], index);
      mount.classList.remove('is-leaving');
      mount.classList.add('is-entering');
      window.setTimeout(() => mount.classList.remove('is-entering'), ENTER_MS);
    }, EXIT_MS);
  };

  mount._rbRotateTimer = window.setInterval(rotate, interval);
}

/** ProfileCard tilt — react-bits (vanilla port, pointer-driven CSS vars) */

const clamp = (v, min = 0, max = 100) => Math.min(Math.max(v, min), max);
const round = (v, p = 3) => parseFloat(v.toFixed(p));
const adjust = (v, fMin, fMax, tMin, tMax) => round(tMin + ((tMax - tMin) * (v - fMin)) / (fMax - fMin));

function setVarsFromXY(wrap, shell, x, y) {
  const width = shell.clientWidth || 1;
  const height = shell.clientHeight || 1;
  const percentX = clamp((100 / width) * x);
  const percentY = clamp((100 / height) * y);
  const centerX = percentX - 50;
  const centerY = percentY - 50;

  wrap.style.setProperty('--pointer-x', `${percentX}%`);
  wrap.style.setProperty('--pointer-y', `${percentY}%`);
  wrap.style.setProperty('--background-x', `${adjust(percentX, 0, 100, 35, 65)}%`);
  wrap.style.setProperty('--background-y', `${adjust(percentY, 0, 100, 35, 65)}%`);
  wrap.style.setProperty('--pointer-from-center', `${clamp(Math.hypot(percentY - 50, percentX - 50) / 50, 0, 1)}`);
  wrap.style.setProperty('--pointer-from-top', `${percentY / 100}`);
  wrap.style.setProperty('--pointer-from-left', `${percentX / 100}`);
  wrap.style.setProperty('--rotate-x', `${round(-(centerX / 5))}deg`);
  wrap.style.setProperty('--rotate-y', `${round(centerY / 4)}deg`);
}

function initProfileCard() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const wrapper = document.querySelector('[data-rb-profile-card]');
  if (!wrapper || wrapper.dataset.rbProfile) return;
  wrapper.dataset.rbProfile = '1';

  const shell = wrapper.querySelector('.pc-card-shell') || wrapper.querySelector('.pc-card');
  const card = wrapper.querySelector('.pc-card');
  if (!shell || !card) return;

  const innerGradient =
    wrapper.dataset.innerGradient ||
    'linear-gradient(145deg, rgba(201,184,150,0.12) 0%, rgba(107,159,196,0.15) 50%, rgba(157,142,196,0.1) 100%)';
  const glowColor = wrapper.dataset.behindGlow || 'rgba(168, 198, 185, 0.4)';

  wrapper.style.setProperty('--inner-gradient', innerGradient);
  wrapper.style.setProperty('--behind-glow-color', glowColor);
  wrapper.style.setProperty('--card-opacity', '0.65');

  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;
  let raf = 0;
  let running = false;

  const step = (ts) => {
    if (!running) return;
    const k = 0.14;
    currentX += (targetX - currentX) * k;
    currentY += (targetY - currentY) * k;
    setVarsFromXY(wrapper, shell, currentX, currentY);
    if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
      raf = requestAnimationFrame(step);
    } else {
      running = false;
      raf = 0;
    }
  };

  const start = () => {
    if (!running) {
      running = true;
      raf = requestAnimationFrame(step);
    }
  };

  const setTarget = (x, y) => {
    targetX = x;
    targetY = y;
    start();
  };

  const toCenter = () => {
    setTarget(shell.clientWidth / 2, shell.clientHeight / 2);
  };

  const onMove = (e) => {
    const rect = shell.getBoundingClientRect();
    setTarget(e.clientX - rect.left, e.clientY - rect.top);
  };

  const onEnter = (e) => {
    card.classList.add('active');
    wrapper.classList.add('active');
    wrapper.style.setProperty('--card-opacity', '1');
    onMove(e);
  };

  const onLeave = () => {
    toCenter();
    const settle = () => {
      if (Math.hypot(targetX - currentX, targetY - currentY) < 0.6) {
        card.classList.remove('active');
        wrapper.classList.remove('active');
        wrapper.style.setProperty('--card-opacity', '0.65');
      } else {
        requestAnimationFrame(settle);
      }
    };
    requestAnimationFrame(settle);
  };

  shell.addEventListener('pointerenter', onEnter);
  shell.addEventListener('pointermove', onMove);
  shell.addEventListener('pointerleave', onLeave);

  const ix = shell.clientWidth / 2;
  const iy = shell.clientHeight / 2;
  currentX = ix;
  currentY = iy;
  setVarsFromXY(wrapper, shell, ix, iy);
  toCenter();
}

/** Glass Surface + Fluid Glass — sparse glass (floating UI only) */

function initGlassSurface() {
  const navbar = document.getElementById('navbar');
  if (navbar && !navbar.dataset.rbGlass) {
    navbar.dataset.rbGlass = '1';
    navbar.classList.add('glass-surface', 'glass-surface-nav');
  }

  document.querySelectorAll('.fluid-glass').forEach((el) => {
    if (el.dataset.rbFluidGlass) return;
    el.dataset.rbFluidGlass = '1';
    el.classList.add('fluid-glass-ready');
  });

  document.querySelectorAll('.nav-cta').forEach((el) => {
    el.classList.add('fluid-glass', 'fluid-glass-ready');
  });
}

/** GooeyNav — desktop nav with single sliding pill (no blur/particle effects) */

const PILL_EASE = 'power2.inOut';
const PILL_DUR = 0.42;

function sectionIdFromHref(href) {
  if (!href) return '';
  return href.includes('#') ? href.split('#').pop() : href.replace(/^#/, '');
}

function scrollToSection(href) {
  if (!href) return;
  const id = sectionIdFromHref(href);
  if (id) {
    const el = document.getElementById(id);
    if (el) {
      location.hash = id; el.scrollIntoView({behavior:'instant'});
      return;
    }
  }
  if (href.includes('.html') || href.startsWith('/')) {
    window.location.href = href;
  }
}

let gooeyState = null;
let scrollLockUntil = 0;
let scrollLockIndex = -1;
let scrollLockTargetId = '';

function lockGooeyNavForScroll(index, ms = 2200) {
  scrollLockIndex = index;
  scrollLockUntil = Date.now() + ms;
  const li = gooeyState?.ul.children[index];
  scrollLockTargetId = sectionIdFromHref(li?.querySelector('a')?.getAttribute('href'));
  if (gooeyState) {
    movePillToIndex(index, false);
  }
}

function isGooeyNavScrollLocked() {
  if (Date.now() >= scrollLockUntil) {
    scrollLockTargetId = '';
    return false;
  }
  if (scrollLockTargetId) {
    const el = document.getElementById(scrollLockTargetId);
    if (el) {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const visible = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
      const ratio = visible / Math.min(rect.height, vh);
      if (ratio >= 0.4) {
        scrollLockUntil = 0;
        scrollLockTargetId = '';
        return false;
      }
    }
  }
  return true;
}

function getItemRect(wrapper, li) {
  const cr = wrapper.getBoundingClientRect();
  const pr = li.getBoundingClientRect();
  return {
    left: pr.left - cr.left,
    top: pr.top - cr.top,
    width: pr.width,
    height: pr.height,
  };
}

function movePillToIndex(index, immediate = false) {
  if (!gooeyState) return;
  const { ul, pill, wrapper } = gooeyState;
  const li = ul.children[index];
  if (!li) return;

  [...ul.children].forEach((el, i) => el.classList.toggle('active', i === index));
  gooeyState.activeIndex = index;

  const rect = getItemRect(wrapper, li);
  const gsap = window.gsap;

  if (gsap) {
    gsap.killTweensOf(pill);
    if (immediate) {
      gsap.set(pill, rect);
    } else {
      gsap.to(pill, {
        ...rect,
        duration: PILL_DUR,
        ease: PILL_EASE,
        overwrite: 'auto',
      });
    }
  } else {
    Object.assign(pill.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
  }
}

function syncGooeyNavActive(sectionId) {
  if (!gooeyState || !sectionId) return;
  if (isGooeyNavScrollLocked()) {
    const lockedLi = gooeyState.ul.children[scrollLockIndex];
    const lockedId = sectionIdFromHref(lockedLi?.querySelector('a')?.getAttribute('href'));
    if (sectionId !== lockedId) return;
  }

  const items = [...gooeyState.ul.querySelectorAll('li')];
  const index = items.findIndex(
    (li) => sectionIdFromHref(li.querySelector('a')?.getAttribute('href')) === sectionId,
  );
  if (index >= 0 && index !== gooeyState.activeIndex) {
    movePillToIndex(index, false);
  }
}

function initGooeyNav() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(min-width: 769px)').matches) return;

  const navLinks = document.getElementById('nav-links');
  if (!navLinks || navLinks.querySelector('.gooey-nav-container')) return;

  const sourceLinks = [...navLinks.querySelectorAll('a.card-nav-link')].filter(
    (a) => !a.classList.contains('card-nav-cta'),
  );
  if (!sourceLinks.length) return;

  const wrapper = document.createElement('div');
  wrapper.className = 'gooey-nav-container';
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Primary');

  const pill = document.createElement('span');
  pill.className = 'gooey-pill';
  pill.setAttribute('aria-hidden', 'true');

  const ul = document.createElement('ul');
  let activeIndex = sourceLinks.findIndex((a) => a.classList.contains('active'));
  if (activeIndex < 0) activeIndex = 0;

  sourceLinks.forEach((src, index) => {
    const li = document.createElement('li');
    if (index === activeIndex) li.classList.add('active');

    const a = document.createElement('a');
    a.href = src.getAttribute('href') || '#';
    a.textContent = src.textContent.trim();

    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href) return;
      const id = sectionIdFromHref(href);
      const onPage = id && document.getElementById(id);
      if (onPage) {
        e.preventDefault();
        lockGooeyNavForScroll(index);
        movePillToIndex(index, false);
        scrollToSection(href);
        document.querySelectorAll('.card-nav-link:not(.card-nav-cta)').forEach((link, i) => {
          link.classList.toggle('active', i === index);
        });
        return;
      }
      if (href.includes('.html')) {
        e.preventDefault();
        window.location.href = href;
      }
    });

    li.appendChild(a);
    ul.appendChild(li);
  });

  nav.appendChild(pill);
  nav.appendChild(ul);
  wrapper.appendChild(nav);
  navLinks.insertBefore(wrapper, navLinks.firstChild);
  document.body.classList.add('has-gooey-nav');

  gooeyState = { ul, pill, wrapper, activeIndex };
  movePillToIndex(activeIndex, true);

  let resizeRaf = 0;
  const onResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (window.innerWidth < 769 || !gooeyState) return;
      movePillToIndex(gooeyState.activeIndex, true);
    });
  };
  new ResizeObserver(onResize).observe(wrapper);
  window.addEventListener('resize', onResize, { passive: true });
}

/**
 * Platforms grid — cycle brand colour spotlight (one logo at a time, no hover required)
 */
function initPlatformSpotlight() {
  const grid = document.querySelector('.platforms-grid');
  if (!grid || grid.dataset.platformSpotlightReady) return;

  const items = [...grid.querySelectorAll('.platform-item[data-brand]')];
  if (!items.length) return;

  grid.dataset.platformSpotlightReady = '1';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INTERVAL_MS = 1800;

  let index = 0;
  let timer = null;
  let paused = false;

  const setSpotlight = (i) => {
    items.forEach((el, j) => {
      const on = j === i;
      el.classList.toggle('is-spotlight', on);
      if (on) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
    });
    index = i;
  };

  const tick = () => {
    if (paused) return;
    setSpotlight((index + 1) % items.length);
  };

  const startLoop = () => {
    if (reduced) return;
    stopLoop();
    timer = window.setInterval(tick, INTERVAL_MS);
  };

  const stopLoop = () => {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  setSpotlight(0);
  if (!reduced) startLoop();

  items.forEach((item, i) => {
    item.addEventListener('mouseenter', () => {
      paused = true;
      stopLoop();
      setSpotlight(i);
    });
    item.addEventListener('focusin', () => {
      paused = true;
      stopLoop();
      setSpotlight(i);
    });
  });

  grid.addEventListener('mouseleave', () => {
    paused = false;
    if (!reduced) startLoop();
  });

  grid.addEventListener('focusout', (e) => {
    if (!grid.contains(e.relatedTarget)) {
      paused = false;
      if (!reduced) startLoop();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (!paused && !reduced) startLoop();
  });
}

/**
 * BorderGlow — vanilla port of react-bits BorderGlow component
 * @see https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/BorderGlow
 */

const GRADIENT_POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
const GRADIENT_KEYS = [
  '--gradient-one',
  '--gradient-two',
  '--gradient-three',
  '--gradient-four',
  '--gradient-five',
  '--gradient-six',
  '--gradient-seven',
];
const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

const PROOF_DEFAULTS = {
  colors: ['#8ec4b8', '#c9b88a', '#9eb5c8'],
  glowColor: '168 35 72',
  cardBg: 'rgba(18, 20, 26, 0.9)',
  borderRadius: 14,
  glowRadius: 22,
  glowIntensity: 0.7,
  coneSpread: 20,
  edgeSensitivity: 26,
  fillOpacity: 0.32,
};

function parseHSL(hslStr) {
  const match = String(hslStr).match(/([\d.]+)\s+([\d.]+)%?\s+([\d.]+)%?/);
  if (!match) return { h: 168, s: 35, l: 72 };
  return { h: parseFloat(match[1]), s: parseFloat(match[2]), l: parseFloat(match[3]) };
}

function buildGlowVars(glowColor, intensity) {
  const { h, s, l } = parseHSL(glowColor);
  const base = `${h}deg ${s}% ${l}%`;
  const opacities = [100, 60, 50, 40, 30, 20, 10];
  const keys = ['--glow-color', '--glow-color-60', '--glow-color-50', '--glow-color-40', '--glow-color-30', '--glow-color-20', '--glow-color-10'];
  const vars = {};
  for (let i = 0; i < opacities.length; i++) {
    vars[keys[i]] = `hsl(${base} / ${Math.min(opacities[i] * intensity, 100)}%)`;
  }
  return vars;
}

function buildGradientVars(colors) {
  const vars = {};
  for (let i = 0; i < 7; i++) {
    const c = colors[Math.min(COLOR_MAP[i], colors.length - 1)];
    vars[GRADIENT_KEYS[i]] = `radial-gradient(at ${GRADIENT_POSITIONS[i]}, ${c} 0px, transparent 50%)`;
  }
  vars['--gradient-base'] = `linear-gradient(${colors[0]} 0 100%)`;
  return vars;
}

function easeOutCubic(x) {
  return 1 - (1 - x) ** 3;
}

function easeInCubic(x) {
  return x * x * x;
}

function animateValue({ start = 0, end = 100, duration = 1000, delay = 0, ease = easeOutCubic, onUpdate, onEnd }) {
  const t0 = performance.now() + delay;
  function tick() {
    const elapsed = performance.now() - t0;
    const t = Math.min(elapsed / duration, 1);
    onUpdate(start + (end - start) * ease(t));
    if (t < 1) requestAnimationFrame(tick);
    else if (onEnd) onEnd();
  }
  setTimeout(() => requestAnimationFrame(tick), delay);
}

function getCenter(el) {
  const { width, height } = el.getBoundingClientRect();
  return [width / 2, height / 2];
}

function getEdgeProximity(el, x, y) {
  const [cx, cy] = getCenter(el);
  const dx = x - cx;
  const dy = y - cy;
  let kx = Infinity;
  let ky = Infinity;
  if (dx !== 0) kx = cx / Math.abs(dx);
  if (dy !== 0) ky = cy / Math.abs(dy);
  return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
}

function getCursorAngle(el, x, y) {
  const [cx, cy] = getCenter(el);
  const dx = x - cx;
  const dy = y - cy;
  if (dx === 0 && dy === 0) return 0;
  let degrees = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
  if (degrees < 0) degrees += 360;
  return degrees;
}

function runBorderGlowSweep(card) {
  if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const angleStart = 110;
  const angleEnd = 465;
  card.classList.add('sweep-active');
  card.style.setProperty('--cursor-angle', `${angleStart}deg`);

  animateValue({ duration: 500, onUpdate: (v) => card.style.setProperty('--edge-proximity', String(v)) });
  animateValue({
    ease: easeInCubic,
    duration: 1500,
    end: 50,
    onUpdate: (v) => {
      card.style.setProperty('--cursor-angle', `${(angleEnd - angleStart) * (v / 100) + angleStart}deg`);
    },
  });
  animateValue({
    ease: easeOutCubic,
    delay: 1500,
    duration: 2250,
    start: 50,
    end: 100,
    onUpdate: (v) => {
      card.style.setProperty('--cursor-angle', `${(angleEnd - angleStart) * (v / 100) + angleStart}deg`);
    },
  });
  animateValue({
    ease: easeInCubic,
    delay: 2500,
    duration: 1500,
    start: 100,
    end: 0,
    onUpdate: (v) => card.style.setProperty('--edge-proximity', String(v)),
    onEnd: () => card.classList.remove('sweep-active'),
  });
}

function applyCardOptions(card, opts = {}) {
  const colors = (opts.colors || PROOF_DEFAULTS.colors).slice();
  const glowColor = opts.glowColor || PROOF_DEFAULTS.glowColor;
  const intensity = parseFloat(opts.glowIntensity ?? PROOF_DEFAULTS.glowIntensity);

  card.style.setProperty('--card-bg', opts.cardBg || PROOF_DEFAULTS.cardBg);
  card.style.setProperty('--edge-sensitivity', String(opts.edgeSensitivity ?? PROOF_DEFAULTS.edgeSensitivity));
  card.style.setProperty('--border-radius', `${opts.borderRadius ?? PROOF_DEFAULTS.borderRadius}px`);
  card.style.setProperty('--glow-padding', `${opts.glowRadius ?? PROOF_DEFAULTS.glowRadius}px`);
  card.style.setProperty('--cone-spread', String(opts.coneSpread ?? PROOF_DEFAULTS.coneSpread));
  card.style.setProperty('--fill-opacity', String(opts.fillOpacity ?? PROOF_DEFAULTS.fillOpacity));

  Object.entries(buildGlowVars(glowColor, intensity)).forEach(([k, v]) => card.style.setProperty(k, v));
  Object.entries(buildGradientVars(colors)).forEach(([k, v]) => card.style.setProperty(k, v));
}

function ensureBorderGlowStructure(card) {
  if (!card.querySelector(':scope > .edge-light')) {
    const edgeLight = document.createElement('span');
    edgeLight.className = 'edge-light';
    edgeLight.setAttribute('aria-hidden', 'true');
    card.insertBefore(edgeLight, card.firstChild);
  }

  let inner = card.querySelector(':scope > .border-glow-inner');
  if (!inner) {
    inner = document.createElement('div');
    inner.className = 'border-glow-inner';
    const edgeLight = card.querySelector(':scope > .edge-light');
    const movable = [...card.children].filter((c) => c !== edgeLight);
    movable.forEach((node) => inner.appendChild(node));
    card.appendChild(inner);
  }

  return inner;
}

function initReactBitsBorderGlowCard(card) {
  if (card.dataset.rbBorderGlowInit) return;
  card.dataset.rbBorderGlowInit = '1';
  card.classList.add('border-glow-card');

  ensureBorderGlowStructure(card);

  const opts = {
    colors: (card.dataset.glowColors || '').split(',').map((c) => c.trim()).filter(Boolean),
    glowColor: card.dataset.glowColor,
    cardBg: card.dataset.cardBg,
    borderRadius: card.dataset.borderRadius ? parseFloat(card.dataset.borderRadius) : undefined,
    glowRadius: card.dataset.glowRadius ? parseFloat(card.dataset.glowRadius) : undefined,
    glowIntensity: card.dataset.glowIntensity,
    coneSpread: card.dataset.coneSpread ? parseFloat(card.dataset.coneSpread) : undefined,
    edgeSensitivity: card.dataset.edgeSensitivity ? parseFloat(card.dataset.edgeSensitivity) : undefined,
    fillOpacity: card.dataset.fillOpacity,
  };
  if (!opts.colors.length) opts.colors = [...PROOF_DEFAULTS.colors];

  applyCardOptions(card, opts);

  const onMove = (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--edge-proximity', `${(getEdgeProximity(card, x, y) * 100).toFixed(3)}`);
    card.style.setProperty('--cursor-angle', `${getCursorAngle(card, x, y).toFixed(3)}deg`);
  };

  card.addEventListener('pointermove', onMove, { passive: true });
  card._rbBorderGlowCleanup = () => card.removeEventListener('pointermove', onMove);
}

/** Always-on idle rotation for project cards (react-bits border glow) */
function initWorkBorderGlowIdle(card) {
  if (card.dataset.rbWorkGlowIdle) return;
  card.dataset.rbWorkGlowIdle = '1';

  card.style.setProperty('--edge-proximity', '75');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.style.setProperty('--cursor-angle', '200deg');
    return;
  }

  let angle = Math.random() * 360;
  let raf = 0;
  let visible = true;

  const tick = () => {
    if (visible && !card.classList.contains('sweep-active')) {
      angle = (angle + 0.14) % 360;
      if (!card.matches(':hover')) {
        card.style.setProperty('--cursor-angle', `${angle.toFixed(2)}deg`);
      }
    }
    raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
    },
    { threshold: 0.05 },
  );
  io.observe(card);
  raf = requestAnimationFrame(tick);

  const prev = card._rbBorderGlowCleanup;
  card._rbBorderGlowCleanup = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    if (prev) prev();
  };
}

/** Legacy conic rotation for skills cards */
function initLegacyConicGlow(card) {
  if (card.dataset.rbBorderGlow) return;
  card.dataset.rbBorderGlow = '1';

  const colors = (card.dataset.glowColors || '#e9d391,#a8c6b9,#bdd4c8')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  const bg = card.dataset.cardBg || '#0a0a0a';

  card.style.setProperty('--border-glow-bg', bg);
  card.style.setProperty(
    '--border-glow-gradient',
    `conic-gradient(from var(--border-glow-angle, 0deg), ${colors.join(', ')}, ${colors[0] || '#e9d391'})`
  );

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let angle = 0;
  let raf = 0;
  let visible = true;
  const speed = parseFloat(card.dataset.glowSpeed || '0.35') || 0.35;

  const tick = () => {
    if (visible) {
      angle = (angle + speed) % 360;
      card.style.setProperty('--border-glow-angle', `${angle}deg`);
    }
    raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
  }, { threshold: 0.05 });
  io.observe(card);
  raf = requestAnimationFrame(tick);

  const prev = card._rbBorderGlowCleanup;
  card._rbBorderGlowCleanup = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    if (prev) prev();
  };
}

function initBorderGlow() {
  document.querySelectorAll('.proof-ribbon-shard').forEach((shard) => {
    shard.classList.add('border-glow-card');
    shard.setAttribute('data-rb-border-glow', '');
    if (!shard.dataset.glowColors) shard.dataset.glowColors = PROOF_DEFAULTS.colors.join(',');
    if (!shard.dataset.glowColor) shard.dataset.glowColor = PROOF_DEFAULTS.glowColor;
    if (!shard.dataset.cardBg) shard.dataset.cardBg = PROOF_DEFAULTS.cardBg;
    initReactBitsBorderGlowCard(shard);
  });

  document.querySelectorAll('.hero-profile-card.border-glow-card[data-rb-border-glow]').forEach((card) => {
    if (!card.dataset.glowColors) card.dataset.glowColors = '#e9d391,#a8c6b9,#bdd4c8';
    if (!card.dataset.glowColor) card.dataset.glowColor = '42 45 70';
    initReactBitsBorderGlowCard(card);
  });

  const WORK_GLOW = {
    colors: ['#e9d391', '#a8c6b9', '#bdd4c8', '#6b9fc4'],
    glowColor: '42 38 28',
    cardBg: 'rgba(8, 9, 12, 0.94)',
    borderRadius: 24,
    glowRadius: 30,
    glowIntensity: 0.88,
    coneSpread: 22,
    edgeSensitivity: 22,
    fillOpacity: 0.45,
  };

  // (Project cards now use the cinematic-spread design with its own visual treatment;
  // no border-glow wrap needed here.)

  document.querySelectorAll('.work-card:not(.work-card-cta), .skills-atlas-card').forEach((card) => {
    if (!card.hasAttribute('data-rb-border-glow')) {
      card.setAttribute('data-rb-border-glow', '');
      card.dataset.glowColors = card.dataset.glowColors || '#e9d391,#a8c6b9,#bdd4c8';
      card.dataset.cardBg = card.dataset.cardBg || '#0a0a0a';
    }
  });

  document.querySelectorAll('.rec-card.glass').forEach((card) => {
    if (!card.hasAttribute('data-rb-border-glow')) {
      card.setAttribute('data-rb-border-glow', '');
      card.dataset.glowColors = '#e9d391,#a8c6b9,#bdd4c8';
      card.dataset.cardBg = 'rgba(10, 10, 10, 0.72)';
    }
  });

  document.querySelectorAll('[data-rb-border-glow]:not(.border-glow-card)').forEach(initLegacyConicGlow);
}

const PRISM_VERTEX = /* glsl */ `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const PRISM_FRAGMENT = /* glsl */ `
precision highp float;

uniform vec2 iResolution;
uniform float iTime;

uniform float uHeight;
uniform float uBaseHalf;
uniform mat3 uRot;
uniform int uUseBaseWobble;
uniform float uGlow;
uniform vec2 uOffsetPx;
uniform float uNoise;
uniform float uSaturation;
uniform float uScale;
uniform float uHueShift;
uniform float uColorFreq;
uniform float uBloom;
uniform float uCenterShift;
uniform float uInvBaseHalf;
uniform float uInvHeight;
uniform float uMinAxis;
uniform float uPxScale;
uniform float uTimeScale;

vec4 tanh4(vec4 x){
  vec4 e2x = exp(2.0*x);
  return (e2x - 1.0) / (e2x + 1.0);
}

float rand(vec2 co){
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453123);
}

float sdOctaAnisoInv(vec3 p){
  vec3 q = vec3(abs(p.x) * uInvBaseHalf, abs(p.y) * uInvHeight, abs(p.z) * uInvBaseHalf);
  float m = q.x + q.y + q.z - 1.0;
  return m * uMinAxis * 0.5773502691896258;
}

float sdPyramidUpInv(vec3 p){
  float oct = sdOctaAnisoInv(p);
  float halfSpace = -p.y;
  return max(oct, halfSpace);
}

mat3 hueRotation(float a){
  float c = cos(a), s = sin(a);
  mat3 W = mat3(
    0.299, 0.587, 0.114,
    0.299, 0.587, 0.114,
    0.299, 0.587, 0.114
  );
  mat3 U = mat3(
    0.701, -0.587, -0.114,
    -0.299, 0.413, -0.114,
    -0.300, -0.588, 0.886
  );
  mat3 V = mat3(
    0.168, -0.331, 0.500,
    0.328, 0.035, -0.500,
    -0.497, 0.296, 0.201
  );
  return W + U * c + V * s;
}

void main(){
  vec2 f = (gl_FragCoord.xy - 0.5 * iResolution.xy - uOffsetPx) * uPxScale;

  float z = 5.0;
  float d = 0.0;

  vec3 p;
  vec4 o = vec4(0.0);

  float centerShift = uCenterShift;
  float cf = uColorFreq;

  mat2 wob = mat2(1.0);
  if (uUseBaseWobble == 1) {
    float t = iTime * uTimeScale;
    float c0 = cos(t + 0.0);
    float c1 = cos(t + 33.0);
    float c2 = cos(t + 11.0);
    wob = mat2(c0, c1, c2, c0);
  }

  const int STEPS = 100;
  for (int i = 0; i < STEPS; i++) {
    p = vec3(f, z);
    p.xz = p.xz * wob;
    p = uRot * p;
    vec3 q = p;
    q.y += centerShift;
    d = 0.1 + 0.2 * abs(sdPyramidUpInv(q));
    z -= d;
    o += (sin((p.y + z) * cf + vec4(0.0, 1.0, 2.0, 3.0)) + 1.0) / d;
  }

  o = tanh4(o * o * (uGlow * uBloom) / 1e5);

  vec3 col = o.rgb;
  float n = rand(gl_FragCoord.xy + vec2(iTime));
  col += (n - 0.5) * uNoise;
  col = clamp(col, 0.0, 1.0);

  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = clamp(mix(vec3(L), col, uSaturation), 0.0, 1.0);

  if(abs(uHueShift) > 0.0001){
    col = clamp(hueRotation(uHueShift) * col, 0.0, 1.0);
  }

  gl_FragColor = vec4(col, o.a);
}
`;

// Only animate when there is something on screen to change.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const one = s=>document.querySelector(s);
const all = s=>[...document.querySelectorAll(s)];
const navbar = one('#navbar');
const menu = one('#nav-links');
const toggle = one('#nav-toggle');
const closeBtn = one('#nav-close');
const mobile = matchMedia('(max-width: 768px)');
function menuState(open) {
  menu.classList.toggle('open', open);
  toggle.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Close menu':'Menu');
  closeBtn.setAttribute('aria-hidden',String(!open));
  for (const el of [document.body,document.documentElement]) el.classList.toggle('nav-menu-open',open);
}
document.body.classList.add('nav-menu-fallback');
toggle.onclick=()=>menuState(!menu.classList.contains('open'));
closeBtn.onclick=()=>{menuState(false);toggle.focus()};
menu.addEventListener('click', e=>{if(e.target.closest('a'))menuState(false)});
document.addEventListener('keydown', e=>{if(e.key==='Escape'&&menu.classList.contains('open'))closeBtn.click()});
function renderNav(){
  menuState(false);
  if(mobile.matches){
    one('.gooey-nav-container')?.remove();
    document.body.classList.remove('has-gooey-nav');
  } else initGooeyNav();
}
mobile.addEventListener('change',renderNav);
renderNav();
let scrollFrame;
const navSections=all('.card-nav-link[href^="#"]').map(a=>one(a.hash)).filter(Boolean);
function updateNav(){
  scrollFrame=null;
  navbar.classList.toggle('scrolled',scrollY>60);
  const current=navSections.filter(n=>n.getBoundingClientRect().top<innerHeight*.34).at(-1)||navSections[0];
  if(current)syncGooeyNavActive(current.id);
}
addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateNav)},{passive:true});
updateNav();
if('IntersectionObserver' in window&&!reduced.matches){
  const enter=new IntersectionObserver(rows=>{
    for(const row of rows)if(row.isIntersecting){
      row.target.classList.add('visible');enter.unobserve(row.target);
    }
  },{rootMargin:'120px 0px'});
  all('.reveal').forEach(el=>enter.observe(el));
} else all('.reveal').forEach(el=>el.classList.add('visible'));

// The original illustrated spreads support direct selection without hijacking the mouse wheel.
const stage=one('.cinema-stage');
if(stage){
  const spreads=all('.cinema-spread');
  const dots=all('.cinema-pager__dot');
  const controls=one('.case-controls');
  const wide=matchMedia('(min-width:901px) and (prefers-reduced-motion:no-preference)');
  let selected=0;
  function choose(index){
    selected=(index+spreads.length)%spreads.length;
    spreads.forEach((el,i)=>{
      el.hidden=wide.matches&&i!==selected;
      dots[i].classList.toggle('is-active',i===selected);
      dots[i].setAttribute('aria-pressed',String(i===selected));
    });
    controls.querySelector('span').textContent='0'+(selected+1)+' / 05';
  }
  function syncHash(){
    const i=spreads.findIndex(el=>'#'+el.id===location.hash);
    choose(i<0?selected:i);
    if(i>=0)spreads[i].scrollIntoView({block:'center'});
  }
  stage.classList.add('enabled');
  wide.addEventListener('change',()=>choose(selected));
  addEventListener('hashchange',syncHash);
  dots.forEach((dot,i)=>{
    dot.onclick=()=>choose(i);
    dot.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(i)}};
  });
  controls.firstElementChild.onclick=()=>choose(selected-1);
  controls.lastElementChild.onclick=()=>choose(selected+1);
  stage.addEventListener('keydown',e=>{
    if(!wide.matches||!['ArrowRight','ArrowLeft'].includes(e.key))return;
    choose(selected+(e.key==='ArrowRight'?1:-1));dots[selected].focus({preventScroll:true});
  });
  spreads.forEach(el=>{
    const card=el.querySelector('.cinema-card');
    const back=el.querySelector('.cinema-card__face--back');
    const open=el.querySelector('.cinema-spread__cta');
    const close=el.querySelector('.cinema-card__close');
    const label=open.getAttribute('aria-label');
    back.inert=true;
    function flip(show){
      card.classList.toggle('is-flipped',show);
      back.inert=!show;
      open.setAttribute('aria-expanded',String(show));
      open.setAttribute('aria-label',show?'Show image':label);
      open.querySelector('span').textContent=show?'Show image':'Read details';
      if(show)back.scrollTop=0;
      if(!wide.matches&&show)card.scrollIntoView({block:'center'});
      (show?close:open).focus({preventScroll:true});
    }
    open.onclick=()=>flip(!card.classList.contains('is-flipped'));
    close.onclick=()=>flip(false);
    el.onkeydown=e=>{if(e.key==='Escape')flip(false)};
  });
  syncHash();
}
const scroll=one('.cert-scroll');
if(scroll){
  const cards=all('.cert-card');
  const step=n=>{
    const delta=cards[1].offsetLeft-cards[0].offsetLeft;
    const max=scroll.scrollWidth-scroll.clientWidth;
    const left=n>0&&scroll.scrollLeft>=max-3?0:n<0&&scroll.scrollLeft<=3?max:scroll.scrollLeft+n*delta;
    scroll.scrollTo({left,behavior:reduced.matches?'auto':'smooth'});
  };
  one('.cert-nav-prev').onclick=()=>step(-1);
  one('.cert-nav-next').onclick=()=>step(1);
  cards.forEach((card,i)=>{
    function flip(on){
      card.classList.toggle('is-flipped',on);
      card.setAttribute('aria-pressed',String(on));
      card.querySelector('.cert-front').setAttribute('aria-hidden',String(on));
      card.querySelector('.cert-back').setAttribute('aria-hidden',String(!on));
    }
    flip(false);
    card.onclick=()=>flip(!card.classList.contains('is-flipped'));
    card.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}
      if(e.key==='Escape')flip(false);
      if(['ArrowRight','ArrowLeft'].includes(e.key)){
        const next=cards[(i+(e.key==='ArrowRight'?1:-1)+cards.length)%cards.length];
        next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'center'});
      }
    };
  });
}
const form = document.querySelector('#contact-form');
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const status = document.querySelector('#form-msg');
  const button = form.querySelector('[type=submit]');
  const data = Object.fromEntries(new FormData(form));
  if (button.disabled || data._honey) return;
  if (!data.name.trim() || !data.message.trim()) {
    status.textContent = 'Please enter your name and a message.';
    return;
  }
  button.disabled = true;
  status.textContent = 'Sending…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const endpoint = new URL(form.action);
    endpoint.pathname = '/ajax' + endpoint.pathname;
    const result = await fetch(endpoint, {
      method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json'},
      signal:controller.signal, body:JSON.stringify(data)
    });
    const reply = await result.json();
    if (!result.ok || ![true, 'true'].includes(reply.success)) throw new Error('Unconfirmed');
    form.reset();
    status.textContent = 'Thanks, your message has been sent.';
  } catch {
    status.textContent = 'I couldn’t confirm delivery. Please email rahulodedra1485@gmail.com directly.';
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
});
initGlassSurface();
initRotatingText();
initProfileCard();
initPlatformSpotlight();
initBorderGlow();
// Render the original prism at a bounded resolution. No render loop while idle.
function paintPrism(){
 const host=one('[data-rb-prism]');
 if(!host||reduced.matches||!matchMedia('(hover:hover) and (min-width:901px)').matches||navigator.connection?.saveData)return;
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
 if(!gl)return;
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,PRISM_VERTEX],[gl.FRAGMENT_SHADER,PRISM_FRAGMENT]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return;
   gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'position');
 gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const loc=k=>gl.getUniformLocation(program,k);
 const props={uHeight:3.5,uBaseHalf:2.75,uGlow:0.72,uNoise:0.15,uSaturation:1.5,uScale:2.85,uHueShift:0,uColorFreq:1,uBloom:0.78,uCenterShift:0.875,uInvBaseHalf:1/2.75,uInvHeight:1/3.5,uMinAxis:2.75,uTimeScale:0.45};
 for(const [k,v] of Object.entries(props))gl.uniform1f(loc(k),v);
 const rot=loc('uRot');
 host.append(canvas);
 let x=0,y=0,tx=0,ty=0,frame=0,last=0;
 function draw(now){
   frame=0;
   if(now-last<35){frame=requestAnimationFrame(draw);return}
   last=now;x+=(tx-x)*.18;y+=(ty-y)*.18;
   const c=Math.cos(x),s=Math.sin(x),d=Math.cos(y),b=Math.sin(y);
   gl.uniformMatrix3fv(rot,false,[c,0,-s,s*b,d,c*b,s*d,-b,c*d]);
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(Math.abs(tx-x)+Math.abs(ty-y)>.005)frame=requestAnimationFrame(draw);
 }
 function wake(){if(!frame)frame=requestAnimationFrame(draw)}
 new ResizeObserver(()=>{
   const scale=Math.min(.68,880/Math.max(1,host.clientWidth));
   canvas.width=Math.round(host.clientWidth*scale);
   canvas.height=Math.round(host.clientHeight*scale);
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.uniform2f(loc('iResolution'),canvas.width,canvas.height);
   gl.uniform1f(loc('uPxScale'),1/(Math.max(1,canvas.height)*.285));
   wake();
 }).observe(host);
 host.parentNode.addEventListener('pointermove',e=>{
   tx=(e.clientX/innerWidth-.5)*1.7;ty=(e.clientY/innerHeight-.5)*1.15;wake()
 },{passive:true});
 host.parentNode.addEventListener('pointerleave',()=>{tx=ty=0;wake()});
}
if('requestIdleCallback' in window)requestIdleCallback(paintPrism,{timeout:1500});
else setTimeout(paintPrism,450);

