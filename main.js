/* Fusion Spices — motion system inspired by beetogreen.com
   Lenis smooth scroll · preloader wipe · word reveal · clip-path images
   fade-up / stagger · parallax · counters · steps · page transitions */
{
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pre = document.getElementById('pre');

/* ---------- split headings into words ---------- */
function split(el){
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.append(document.createTextNode(' ')); return; }
          const o = document.createElement('span'); o.className = 'w';
          const i = document.createElement('span'); i.className = 'wi'; i.textContent = tok;
          o.append(i); frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'I') walk(n);
    });
  };
  walk(el);
  const base = parseFloat(el.dataset.delay || 0);
  el.querySelectorAll('.wi').forEach((w, k) => w.style.transitionDelay = (base + k * 0.055) + 's');
}
document.querySelectorAll('[data-split]').forEach(split);
document.querySelectorAll('[data-stagger]').forEach(g => {
  [...g.children].forEach((c, k) => c.style.transitionDelay = (k * 0.12) + 's');
});
document.querySelectorAll('.steps .step').forEach((s, k) => s.style.setProperty('--i', k));
document.querySelectorAll('[data-d]').forEach(e => e.style.transitionDelay = e.dataset.d + 's');

/* ---------- smooth scroll (Lenis) ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

/* ---------- reveal on scroll ---------- */
const counters = el => {
  const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
  const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1600;
  const tick = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + (end * e).toFixed(dec) + suf;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const t = en.target;
    t.classList.add('in');
    (t.__kids || []).forEach(k => k.classList.add('in'));
    if (t.dataset.count) counters(t);
    io.unobserve(t);
  });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
const startReveals = () => {
  document.querySelectorAll('[data-split],.rv,.arch,[data-stagger],.st,.steps,[data-count],.line-rv,.frame')
    .forEach(el => io.observe(el));
  // clipped elements never intersect: watch their parent instead
  document.querySelectorAll('.img-rv,.hm-arch').forEach(el => {
    const p = el.parentElement; p.__kids = (p.__kids || []).concat(el); io.observe(p);
  });
};

/* ---------- preloader ---------- */
let seen = false;
try { seen = sessionStorage.getItem('fs-seen') === '1'; sessionStorage.setItem('fs-seen', '1'); } catch (e) {}
if (seen) html.classList.add('quick');
const finish = () => {
  html.classList.add('done');
  setTimeout(startReveals, seen ? 250 : 450);
};
if (reduce || !pre) { html.classList.add('done'); startReveals(); }
else {
  requestAnimationFrame(() => html.classList.add('ready'));
  const go = () => setTimeout(finish, seen ? 120 : 1100);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  setTimeout(() => { if (!html.classList.contains('done')) finish(); }, 3500);
}

/* ---------- page transition ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || reduce || !pre) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || a.target === '_blank' || /^https?:/.test(href) || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  pre.style.transition = 'none';
  pre.classList.add('from-bottom');
  html.classList.remove('done');
  void pre.offsetWidth;
  pre.style.transition = '';
  html.classList.add('leaving');
  setTimeout(() => { location.href = href; }, 720);
});
addEventListener('pageshow', ev => { if (ev.persisted) { html.classList.remove('leaving'); pre && pre.classList.remove('from-bottom'); html.classList.add('done'); } });

/* ---------- header / parallax ---------- */
const header = document.querySelector('.header');
const pxEls = [...document.querySelectorAll('[data-speed]')];
let ticking = false;
const onScroll = () => {
  const y = window.scrollY;
  header && header.classList.toggle('scrolled', y > 60);
  if (!reduce) {
    const vh = innerHeight;
    pxEls.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const c = (r.top + r.height / 2 - vh / 2);
      el.style.transform = 'translate3d(0,' + (c * parseFloat(el.dataset.speed)).toFixed(1) + 'px,0)';
    });
  }
  ticking = false;
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ---------- mobile nav ---------- */
const burger = document.querySelector('.burger'), nav = document.querySelector('.nav');
burger && burger.addEventListener('click', () => {
  const o = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', o);
  burger.innerHTML = o ? '<i class="ph-light ph-x"></i>' : '<i class="ph-light ph-list"></i>';
});

/* ---------- anchor links with Lenis ---------- */
document.querySelectorAll('a[href^="#"]:not([href="#"])').forEach(a => a.addEventListener('click', e => {
  const t = document.querySelector(a.getAttribute('href'));
  if (!t) return; e.preventDefault();
  lenis ? lenis.scrollTo(t, { offset: -100 }) : t.scrollIntoView({ behavior: 'smooth' });
}));
if (location.hash) { const t = document.querySelector(location.hash); t && setTimeout(() => lenis ? lenis.scrollTo(t, { offset: -100 }) : t.scrollIntoView(), 1300); }

/* ---------- forms (preview only: no backend) ---------- */
document.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  f.classList.add('sent');
  const ok = f.querySelector('.ok'); ok && ok.scrollIntoView({ block: 'nearest' });
}));
}
