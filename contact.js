const configs = {
  yellow: {
    x: 199.29, y: 29.25, w: 126.78, h: 126.78, rx: 63.39,
    dir: 'left',
    rightEdge: 326.07,
    startOpen: true          // rests open, closes to a circle on hover
    // no href: this is the current page
  },
  red: {
    x: 116.89, y: 216.93, w: 65.74, h: 65.74, rx: 32.87,
    dir: 'left',
    rightEdge: 182.63,
    href: 'work.html'
  },
  purple: {
    x: 468.35, y: 225.82, w: 114.70, h: 114.70, rx: 57.35,
    dir: 'right',
    leftEdge: 468.35,
    href: 'about.html'
  }
};
 
const NS = 'http://www.w3.org/2000/svg';
const BLEED = 5000;
const DURATION = 1300;
 
function ease(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
function lerp(a, b, t) { return a + (b - a) * t; }
 
function applyRect(el, cfg, p) {
  const extraW = lerp(0, BLEED, p);
  if (cfg.dir === 'left') {
    const newW = cfg.w + extraW;
    el.setAttribute('x', cfg.rightEdge - newW);
    el.setAttribute('width', newW);
  } else {
    el.setAttribute('x', cfg.leftEdge);
    el.setAttribute('width', cfg.w + extraW);
  }
  el.setAttribute('y', cfg.y);
  el.setAttribute('height', cfg.h);
  el.setAttribute('rx', cfg.rx);
  el.setAttribute('ry', cfg.rx);
}
 
const state = {};
const elements = {};
 
function animate(id, toVal) {
  const el = elements[id];
  const cfg = configs[id];
  const s = state[id];
  if (s.raf) cancelAnimationFrame(s.raf);
  const start = performance.now();
  const from = s.progress;
 
  function step(now) {
    const t = Math.min(1, (now - start) / DURATION);   // was Math.min(10, ...)
    s.progress = lerp(from, toVal, ease(t));
    applyRect(el, cfg, s.progress);
    if (t < 1) s.raf = requestAnimationFrame(step);
  }
  s.raf = requestAnimationFrame(step);
}
 
Object.entries(configs).forEach(([id, cfg]) => {
  const el = document.getElementById(id);
  elements[id] = el;
 
  // resting state: 1 = fully open, 0 = circle
  const rest = cfg.startOpen ? 1 : 0;
  state[id] = { progress: rest, raf: null };
  applyRect(el, cfg, rest);
 
  // Hover target. For a pill that rests open, hovering it shrinks it out
  // from under the cursor, which would fire mouseleave and make it flicker.
  // So it gets an invisible rect covering its full open footprint instead,
  // and that rect stays put while the pill animates.
  let target = el;
  if (cfg.startOpen) {
    el.style.pointerEvents = 'none';
    const hit = document.createElementNS(NS, 'rect');
    // pills that grow left cover [rightEdge - w - BLEED, rightEdge];
    // pills that grow right cover [leftEdge, leftEdge + w + BLEED]
    const hitX = cfg.dir === 'left' ? cfg.rightEdge - cfg.w - BLEED : cfg.leftEdge;
    hit.setAttribute('x', hitX);
    hit.setAttribute('y', cfg.y);
    hit.setAttribute('width', cfg.w + BLEED);
    hit.setAttribute('height', cfg.h);
    hit.setAttribute('fill', 'none');
    hit.style.pointerEvents = 'all';
    el.after(hit);
    target = hit;
  }
 
  target.addEventListener('mouseenter', () => animate(id, 1 - rest));
  target.addEventListener('mouseleave', () => animate(id, rest));
 
  if (cfg.href) {
    target.addEventListener('click', () => {
      animate(id, 1);
      document.getElementById('fade').classList.add('on');
      setTimeout(() => { window.location.href = cfg.href; }, 1000);
    });
  }
});


const form = document.querySelector('#cf-form');
const toggle = document.querySelector('.toggle');
const panel = document.querySelector('.contact-panel');
const fieldsWrapper = document.querySelector('.fields');

function setExpanded(open, sent = false) {
  panel.classList.toggle('expanded', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.firstElementChild.textContent = sent ? 'Message sent :)' : 'Send a message';
  fieldsWrapper.inert = !open;
  if (!open) {
    toggle.focus({ preventScroll: true });
  } else {
    // Once the pill grows, reveal fields that opened below the fold.
    const pill = panel.querySelector(".message-pill");
    Promise.allSettled(fieldsWrapper.getAnimations().map(a => a.finished)).then(() => {
      if (!fieldsWrapper.inert && pill.getBoundingClientRect().bottom > innerHeight) {
        pill.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    });
  }
}

toggle.addEventListener('click', () => setExpanded(fieldsWrapper.inert));
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !fieldsWrapper.inert) setExpanded(false);
});
const errorText = document.querySelector('#cf-error');
const submitButton = form.querySelector('button');

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  errorText.textContent = '';
  const fields = Array.from(form.querySelectorAll('[required]'));
  const blank = fields.find(field => !field.value.trim());
  if (blank) {
    blank.focus();
    errorText.textContent = 'Please fill in all fields.';
    return;
  }

  const data = new FormData(form);
  const label = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = 'Sending…';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.get('name').trim(),
        email: data.get('email').trim(),
        message: data.get('message').trim()
      })
    });
    if (!response.ok) throw new Error('Submission failed');
    form.reset();
    setExpanded(false, true);
    toggle.scrollIntoView({ block: 'nearest' });
  } catch {
    errorText.textContent = 'Your message couldn’t be sent. Please retry or email aidanfrench101@gmail.com.';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = label;
  }
});
