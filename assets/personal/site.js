(() => {
  const nav = document.querySelector('#site-nav');
  const drop = nav.querySelector('details');
  const menu = document.querySelector('.nav-toggle');
  const narrow = matchMedia('(max-width: 640px)');
  menu.hidden = false;
  const close = () => {
    drop.open = false;
    menu.setAttribute('aria-expanded', 'false');
  };
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    if (open) close();
    else menu.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a'))) close();
    else if (!drop.contains(e.target)) drop.open = false;
  });
  document.addEventListener('focusin', e => {
    if (!drop.contains(e.target)) drop.open = false;
    if (!nav.contains(e.target) && !menu.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (drop.open) {
      drop.open = false;
      drop.querySelector('summary').focus();
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      close();
      menu.focus();
    }
  });
  narrow.addEventListener('change', close);
  const path = location.pathname.replace(/index\.html$/, '');
  const section = path.startsWith('/concerts/') ? '/study/music/' :
    path.startsWith('/theater/') ? '/theater/' :
    path.startsWith('/study/art/') ? '/study/art/' : path === '/wine/' ? '/study/' : path;
  const current = [...nav.querySelectorAll('a')].find(a => a.pathname === section);
  if (current) {
    current.setAttribute('aria-current', path === section ? 'page' : 'location');
    if (drop.contains(current)) drop.querySelector('summary').setAttribute('aria-current', 'location');
  }

  const layout = document.querySelector('.switch');
  if (layout) {
    layout.hidden = false;
    const change = mode => {
      document.querySelector('.volumes').classList.toggle('list', mode === 'list');
      layout.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(mode === b.dataset.view)));
    };
    layout.addEventListener('click', e => {
      const mode = e.target.closest('button')?.dataset.view;
      if (!mode) return;
      change(mode);
      try { localStorage.setItem('shengli-journal-layout', mode); } catch {}
    });
    try { change(localStorage.getItem('shengli-journal-layout') === 'list' ? 'list' : 'grid'); } catch {}
  }
  const notice = document.querySelector('#soon');
  if (notice && notice.showModal) {
    document.querySelectorAll('.placeholder').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      notice.querySelector('h2').textContent = a.closest('li').querySelector('h2').textContent;
      notice.showModal();
    }));
  }
})();
