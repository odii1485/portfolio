'use strict';

// Navigation stays accessible if scripting is unavailable.
const menu = document.querySelector('#nav');
const toggle = document.querySelector('#toggle');
const mobile = matchMedia('(max-width: 900px)');
function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.hidden = false;
toggle.closest('header').classList.add('with-menu');
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.mast')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
mobile.addEventListener?.('change', () => setMenu(false));

const links = [...menu.querySelectorAll('a[href^="#"]')];
const sections = links.map(a => document.querySelector(a.hash));
if (sections.length && 'IntersectionObserver' in window && document.querySelector('#hero')) {
  const current = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const link = links[sections.indexOf(entry.target)];
      if (entry.isIntersecting) {
        links.forEach(a => a.removeAttribute('aria-current'));
        link.setAttribute('aria-current','location');
      } else link.removeAttribute('aria-current');
    }
  }, {rootMargin: '-90px 0px -20% 0px'});
  sections.forEach(section => current.observe(section));
}

const filters = document.querySelector('.filters');
const cases = document.querySelectorAll('.case');
if (filters) {
  filters.hidden = false;
  filters.addEventListener('click', e => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    for (const button of filters.children) button.setAttribute('aria-pressed', String(button === btn));
    for (const item of cases) item.hidden = !['all',item.dataset.group].includes(btn.dataset.filter);
  });
}

// Each case is a native disclosure first. Reuse its text in a modal on supported browsers.
const reader = document.querySelector('#reader');
if (reader?.showModal) {
  const content = reader.querySelector('.reading');
  let trigger;
  for (const item of cases) {
    item.classList.add('enhanced');
    const button = item.querySelector('summary');
    const title = item.querySelector('h3');
    button.setAttribute('aria-label', 'Read case study — ' + title.textContent);
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click', event => {
      event.preventDefault();
      trigger = button;
      const header = title.cloneNode(true);
      header.id = 'story-title';
      content.replaceChildren(item.querySelector('.kicker').cloneNode(true), header, item.querySelector('.story').cloneNode(true));
      reader.showModal();
      reader.scrollTop = 0;
    });
  }
  reader.querySelector('.close').addEventListener('click', () => reader.close());
  reader.addEventListener('click', e => {
    if (e.target !== reader) return;
    const rect = reader.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) reader.close();
  });
  reader.addEventListener('close', () => trigger?.focus({preventScroll:true}));
}

const form = document.querySelector('#contact-form');
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const status = document.querySelector('#status');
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
