import { courses, mountActivity, mountMaterials } from './materials.js?v=ct4';

export function startPortal(role, store) {
  const permitted = role === 'area' ? Object.keys(courses) : [role];
  const pages = permitted.map(key => ({ hash: 'curso/' + key, title: courses[key], course: key }));
  if (role === 'area') pages.push({ hash: 'crear-actividad', title: 'Crear actividad' });
  let disposeView;

  const main = document.querySelector('main');
  const sidebar = document.querySelector('#sidebar');
  const overlay = document.querySelector('#overlay');
  const menu = document.querySelector('#menu-button');

  function closeMenu() {
    sidebar.classList.remove('open');
    overlay.hidden = true;
    menu.textContent = 'Menú';
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Abrir menú');
  }
  menu.onclick = () => {
    const open = !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', open);
    overlay.hidden = !open;
    menu.textContent = open ? 'Cerrar' : 'Menú';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  overlay.onclick = closeMenu;
  function handleEscape(event) {
    if (event.key === 'Escape') closeMenu();
  }
  document.addEventListener('keydown', handleEscape);

  function route() {
    const current = pages.find(page => page.hash === location.hash.slice(1)) ?? pages[0];
    disposeView?.();
    document.querySelector('#navigation').replaceChildren(...pages.map(page => {
      const link = document.createElement('a');
      link.href = '#' + page.hash;
      link.textContent = page.title;
      if (page === current) {
        link.className = 'active';
        link.setAttribute('aria-current', 'page');
      }
      return link;
    }));
    document.querySelector('#breadcrumb').textContent = current.title;
    document.title = current.title + ' · Área de CT';
    disposeView = current.course
      ? mountMaterials(main, current.course, role, store)
      : mountActivity(main, store);
    closeMenu();
    window.scrollTo(0, 0);
  }

  const skip = document.querySelector('.skip');
  function handleSkip(event) {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  }
  function handleRoute() {
    route();
    main.focus({ preventScroll: true });
  }
  skip.addEventListener('click', handleSkip);
  window.addEventListener('hashchange', handleRoute);
  route();
  return () => {
    disposeView?.();
    window.removeEventListener('hashchange', handleRoute);
    document.removeEventListener('keydown', handleEscape);
    skip.removeEventListener('click', handleSkip);
    menu.onclick = null;
    overlay.onclick = null;
    closeMenu();
    main.replaceChildren();
    document.querySelector('#navigation').replaceChildren();
  };
}
