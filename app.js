import { courses, mountMaterials } from './materials.js?v=ct3';

export function startPortal(role, store) {
  const permitted = role === 'area' ? Object.keys(courses) : [role];
  let leaveMaterials;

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
    const [routeId, courseId] = location.hash.slice(1).split('/');
    const course = routeId === 'curso' && permitted.includes(courseId) ? courseId : permitted[0];
    leaveMaterials?.();
    document.querySelector('#navigation').replaceChildren(...permitted.map(key => {
      const link = document.createElement('a');
      link.href = '#curso/' + key;
      link.textContent = courses[key];
      if (key === course) {
        link.className = 'active';
        link.setAttribute('aria-current', 'page');
      }
      return link;
    }));
    document.querySelector('#breadcrumb').textContent = courses[course];
    document.title = courses[course] + ' · Área de CT';
    leaveMaterials = mountMaterials(main, course, role, store);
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
    leaveMaterials?.();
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
