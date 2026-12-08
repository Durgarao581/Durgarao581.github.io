(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mobile = matchMedia('(max-width: 767px)');
  const screens = $$('.screen');
  const tabs = $$('.tab');
  const mnav = $('.mnav');
  const mnavTitle = $('.mnav-title');
  const ids = screens.map(s => s.id);
  let current = ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';

  /* ---------- Small touches ---------- */
  const today = $('.today');
  if (today) today.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  $$('.year').forEach(y => (y.textContent = new Date().getFullYear()));

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : sysDark.matches);
  const syncThemeColor = () => {
    $$('meta[name="theme-color"]').forEach(m => m.setAttribute('content', isDark() ? '#000000' : '#F3F5FB'));
  };
  $$('.theme-toggle').forEach(btn =>
    btn.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncThemeColor();
    })
  );
  if (root.dataset.theme) syncThemeColor();

  /* ---------- Mobile: tab navigation ---------- */
  function showTab(id, { scroll = true } = {}) {
    if (!ids.includes(id)) id = 'home';
    const same = id === current;
    current = id;
    screens.forEach(s => s.classList.toggle('active', s.id === id));
    tabs.forEach(t => {
      const on = t.dataset.tab === id;
      t.classList.toggle('active', on);
      on ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current');
    });
    const scr = document.getElementById(id);
    mnavTitle.textContent = scr.dataset.title;
    if (scroll) window.scrollTo({ top: 0, behavior: same ? 'smooth' : 'instant' });
    history.replaceState(null, '', id === 'home' ? location.pathname : '#' + id);
    onScroll();
  }

  /* Links with data-tab: tab switch on mobile, smooth scroll on desktop */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-tab]');
    if (!a) return;
    e.preventDefault();
    const id = a.dataset.tab;
    if (mobile.matches) {
      showTab(id);
    } else {
      const el = document.getElementById(id);
      const top = id === 'home' ? 0 : el.getBoundingClientRect().top + scrollY - 20;
      window.scrollTo({ top, behavior: 'smooth' });
      history.replaceState(null, '', id === 'home' ? location.pathname : '#' + id);
    }
  });

  /* Large title → compact nav bar on scroll */
  function onScroll() {
    if (!mobile.matches) return;
    const title = document.querySelector('.screen.active .large-title');
    const threshold = title ? title.offsetTop + title.offsetHeight - 44 - 8 : 40;
    mnav.classList.toggle('scrolled', scrollY > Math.max(threshold, 10));
  }
  addEventListener('scroll', onScroll, { passive: true });

  function applyMode() {
    if (mobile.matches) {
      showTab(current, { scroll: false });
    } else {
      closeSheet();
      screens.forEach(s => s.classList.remove('active'));
    }
  }
  mobile.addEventListener('change', applyMode);

  /* ---------- Desktop: active nav link ---------- */
  const navLinks = $$('.toplinks a');
  const spy = new IntersectionObserver(entries => {
    if (mobile.matches) return;
    entries.forEach(en => {
      if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.dataset.tab === en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  screens.forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const rev = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); rev.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => {
    el.style.transitionDelay = (el.closest('.stats, .skills') ? (i % 4) * 70 : 0) + 'ms';
    rev.observe(el);
  });

  /* ---------- Hero: phones cloned from projects ---------- */
  const stack = $('.stack');
  if (stack) {
    const phones = $$('.project .phone');
    [phones[1], phones[0]].forEach(p => p && stack.appendChild(p.cloneNode(true)));
  }

  /* ---------- Bottom sheet (mobile project details) ---------- */
  const sheet = $('.sheet');
  const backdrop = $('.sheet-backdrop');
  const body = $('.sheet-body');
  let lastFocus = null;

  function openSheet(project) {
    body.innerHTML = '';
    const clone = project.cloneNode(true);
    clone.classList.remove('reveal', 'in');
    clone.classList.add('in-sheet');
    clone.removeAttribute('tabindex');
    clone.removeAttribute('role');
    body.appendChild(clone);
    body.scrollTop = 0;
    lastFocus = document.activeElement;
    sheet.classList.add('open');
    backdrop.classList.add('open');
    root.style.overflow = 'hidden';
    $('.sheet-done').focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet.classList.contains('open')) return;
    sheet.classList.remove('open');
    sheet.style.transform = '';
    backdrop.classList.remove('open');
    backdrop.style.opacity = '';
    root.style.overflow = '';
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  $$('.projects .project').forEach(p => {
    p.setAttribute('tabindex', '0');
    p.addEventListener('click', () => mobile.matches && openSheet(p));
    p.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && mobile.matches) { e.preventDefault(); openSheet(p); }
    });
  });
  $('.sheet-done').addEventListener('click', closeSheet);
  backdrop.addEventListener('click', closeSheet);
  addEventListener('keydown', e => e.key === 'Escape' && closeSheet());

  /* Drag down to dismiss */
  let startY = 0, dy = 0, dragging = false;
  sheet.addEventListener('touchstart', e => {
    const onHead = e.target.closest('.sheet-head');
    if (!onHead && body.scrollTop > 0) return;
    dragging = true; dy = 0; startY = e.touches[0].clientY;
    sheet.classList.add('dragging');
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (!dragging) return;
    dy = Math.max(0, e.touches[0].clientY - startY);
    if (dy > 0) {
      sheet.style.transform = `translateY(${dy}px)`;
      backdrop.style.opacity = String(Math.max(0, 1 - dy / 500));
    }
  }, { passive: true });
  sheet.addEventListener('touchend', () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('dragging');
    if (dy > 120) closeSheet();
    else { sheet.style.transform = ''; backdrop.style.opacity = ''; }
  });

  /* ---------- Copy email + HUD ---------- */
  const toast = $('.toast');
  let toastTimer;
  $$('.copy-email').forEach(btn =>
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
      } catch (e) {
        const t = document.createElement('textarea');
        t.value = email; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (_) {}
        t.remove();
      }
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1400);
    })
  );

  applyMode();
})();
