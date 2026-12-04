import { courses, mountMaterials } from './materials.js';

export function startPortal(data, role, store) {
  const permitted = role === 'area' ? Object.keys(courses) : [role];
  let leaveMaterials;

  const { tipos } = data;
  const siteDiraje = {
    titulo: 'Site',
    tipo: 'otros',
    url: 'https://asesortecnologico.github.io/5to_SanMarcos_2027/'
  };
  const programas = data.programas.map(program => {
    if (program.id !== 'quinto-san-marcos') return program;
    const recursos = program.recursos ?? [];
    // Si el sitio ya figura en el catálogo, conservar un solo acceso.
    const otrosRecursos = recursos.filter(resource => resource.url !== siteDiraje.url);
    return { ...program, recursos: [...otrosRecursos, siteDiraje] };
  });
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  const valid = resource => {
    try {
      return Boolean(resource.titulo)
        && ['https:', 'http:'].includes(new URL(resource.url).protocol)
        && tipos.some(type => type.id === resource.tipo);
    } catch {
      return false;
    }
  };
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

  function detail(program, gradeId) {
    const grade = program.grados?.find(item => item.id === gradeId) || program.grados?.[0];
    const resources = (grade ? grade.recursos : program.recursos).filter(valid);
    const tabs = program.grados ? '<nav class="grade-tabs" aria-label="Grados de secundaria">'
      + program.grados.map(item => '<a href="#' + program.id + '/' + item.id + '" '
        + (item.id === grade.id ? 'aria-current="page"' : '') + '>'
        + esc(item.nombre.split(' de')[0]) + ' grado</a>').join('') + '</nav>' : '';
    const tiles = tipos.flatMap(type => resources.filter(resource => resource.tipo === type.id)
      .map(resource => '<a class="resource-tile" href="' + esc(resource.url)
        + '" target="_blank" rel="noopener noreferrer"><span class="tile-label">MATERIAL DE TRABAJO</span><h3>' + esc(resource.titulo) + '</h3><span class="tile-caption">Abrir en una nueva pestaña</span></a>')).join('');

    main.innerHTML = '<a class="back" href="#curso/fisica">Materiales de Física</a>'
      + '<section aria-labelledby="detail-title"><div class="detail-head"><p class="detail-label">' + esc(program.etiqueta) + '</p><h1 id="detail-title">'
      + esc(program.nombre) + '</h1><p>' + esc(program.descripcion) + '</p></div>' + tabs
      + '<div class="resources-heading"><h2>' + (grade ? esc(grade.nombre) : 'Materiales del programa')
      + '</h2><span class="small-count">' + resources.length + ' enlace' + (resources.length !== 1 ? 's' : '')
      + ' disponible' + (resources.length !== 1 ? 's' : '') + '</span></div>'
      + (resources.length ? '<div class="resource-grid">' + tiles + '</div>'
        : '<p class="empty">Aún no hay materiales disponibles.</p>') + '</section>';
  }

  function route() {
    const [routeId, gradeId] = location.hash.slice(1).split('/');
    const id = routeId === 'vacaciones-utiles' ? 'vacaciones-diverticreativas' : routeId;
    leaveMaterials?.();
    leaveMaterials = undefined;
    const program = permitted.includes('fisica') && programas.find(item => item.id === id);
    const course = routeId === 'curso' && permitted.includes(gradeId) ? gradeId : permitted[0];
    const navLink = (hash, label, active) => '<a href="#' + encodeURIComponent(hash).replace('%2F', '/')
      + '"' + (active ? ' class="active" aria-current="page"' : '') + '>' + esc(label) + '</a>';
    document.querySelector('#navigation').innerHTML = permitted.map(key =>
      navLink('curso/' + key, courses[key], !program && course === key)).join('')
      + (permitted.includes('fisica') && programas.length
        ? '<div class="workspace-label legacy-label">PROGRAMAS DE FÍSICA</div>'
          + programas.map(item => navLink(item.id, item.nombre, item === program)).join('') : '');
    const title = program ? program.nombre : courses[course];
    document.querySelector('#breadcrumb').textContent = title;
    document.title = title + ' · Área de CT';
    if (program) detail(program, gradeId);
    else leaveMaterials = mountMaterials(main, course, role, store);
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
