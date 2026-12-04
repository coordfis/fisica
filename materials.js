export const courses = Object.freeze({ fisica: 'Física', quimica: 'Química', biologia: 'Biología' });
const types = {
  libros: 'Libros', diapositivas: 'Diapositivas', tareas: 'Tareas',
  practicas: 'Prácticas', evaluaciones: 'Evaluaciones', otros: 'Otros'
};
const grades = Object.freeze({
  '1': '1ro', '2': '2do', '3': '3ro', '4': '4to', '5': '5to',
  '5-pre': '5to-pre', '5-uni': '5to-uni', '5-sm': '5to-sm'
});
const gradeOrder = Object.keys(grades);
const listFormat = new Intl.ListFormat('es');

function checkboxes(legend, name, entries) {
  const inputs = Object.entries(entries).map(([id, label]) =>
    '<label><input type="checkbox" name="' + name + '" value="' + id + '"'
      + '> ' + label + '</label>').join('');
  return '<fieldset class="course-options"><legend>' + legend + '</legend><div>' + inputs + '</div></fieldset>';
}

function options(entries) {
  return Object.entries(entries).map(([id, label]) => '<option value="' + id + '">' + label + '</option>').join('');
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function card(material) {
  const link = document.createElement('a');
  link.className = 'resource-tile';
  link.href = material.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const tag = document.createElement('span');
  tag.className = 'tile-label';
  tag.textContent = listFormat.format(material.grados.map(id => grades[id])) + ' · ' + types[material.tipo];
  const title = document.createElement('h3');
  title.textContent = material.titulo;
  const action = document.createElement('span');
  action.className = 'tile-caption';
  action.textContent = 'Abrir material ↗';
  link.append(tag, title, action);
  return link;
}

export function mountMaterials(main, course, role, store) {
  const admin = role === 'area';
  const name = courses[course];
  main.innerHTML = '<header class="detail-head"><p class="detail-label">'
    + (admin ? 'COORDINACIÓN DE ÁREA' : 'COORDINACIÓN DE PLANA')
    + '</p>' + (admin ? '<h1>Bienvenido, Carlos Ceverino</h1>' : '<h1>Materiales de ' + name + '</h1>') + '</header>'
    + '<section><div class="section-heading"><h2>Enlaces de ' + name + '</h2></div>'
    + '<div class="filters"><label>Grado<select id="filter-grade"><option value="">Todos los grados</option>'
    + options(grades) + '</select></label><label>Tipo de material<select id="filter-type"><option value="">Todos los tipos</option>'
    + options(types) + '</select></label></div><p id="list-status" class="empty" role="status"></p>'
    + '<div class="resource-grid"></div></section>';

  const list = main.querySelector('.resource-grid');
  const status = main.querySelector('#list-status');
  const grade = main.querySelector('#filter-grade');
  const type = main.querySelector('#filter-type');
  let materials = null;
  let active = true;
  function render() {
    if (materials === null) return;
    const visible = materials.filter(item => (!grade.value || item.grados.includes(grade.value))
      && (!type.value || item.tipo === type.value));
    list.replaceChildren(...visible.map(card));
    status.textContent = visible.length ? visible.length + (visible.length === 1 ? ' enlace' : ' enlaces')
      : materials.length ? 'Ningún enlace coincide con los filtros.'
        : 'Aún no hay enlaces publicados para ' + name + '.';
  }
  grade.onchange = type.onchange = render;
  status.textContent = 'Cargando enlaces…';
  const unsubscribe = store.watch(course, records => {
    if (!active) return;
    materials = records.map(item => {
      // El catálogo anterior guardaba un solo grado por material.
      const assigned = Array.isArray(item.grados) ? item.grados : [item.grado];
      return { ...item, grados: gradeOrder.filter(id => assigned.includes(id)) };
    }).filter(item => item.grados.length && Object.hasOwn(types, item.tipo)
      && typeof item.titulo === 'string' && safeUrl(item.url))
      .sort((a, b) => gradeOrder.indexOf(a.grados[0]) - gradeOrder.indexOf(b.grados[0])
        || a.titulo.localeCompare(b.titulo, 'es'));
    render();
  }, error => {
    if (!active) return;
    materials = null;
    list.replaceChildren();
    status.textContent = error.code === 'permission-denied'
      ? 'El catálogo de CT está pendiente de habilitación en Firebase.'
      : 'No se pudieron cargar los enlaces. Revisa tu conexión y vuelve a ingresar.';
  });

  return () => { active = false; unsubscribe(); };
}

export function mountActivity(main, store) {
  let active = true;
  main.innerHTML = '<header class="detail-head"><p class="detail-label">Bienvenido, Carlos Ceverino</p><h1>Crear actividad</h1></header>'
    + '<form class="material-form">'
      + checkboxes('Cursos destinatarios', 'curso', courses)
      + checkboxes('Grados destinatarios', 'grado', grades)
      + '<div class="form-fields">'
      + '<label>Tipo de material<select name="tipo">' + options(types) + '</select></label>'
      + '<label class="wide">Título del material<input name="titulo" maxlength="160" required></label>'
      + '<label class="wide">Enlace<input name="url" type="url" maxlength="2048" placeholder="https://" required></label></div>'
      + '<button type="submit">Publicar enlace</button><p role="status" class="feedback"></p></form>';
  const form = main.querySelector('form');
  const fields = form.elements;
  const feedback = form.querySelector('.feedback');
  const button = form.querySelector('button');
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const selection = new FormData(form);
    const selected = selection.getAll('curso');
    if (!selected.length) {
      feedback.textContent = 'Marca al menos un curso para publicar el enlace.';
      form.querySelector('[name="curso"]').focus();
      return;
    }
    const selectedGrades = selection.getAll('grado');
    if (!selectedGrades.length) {
      feedback.textContent = 'Marca al menos un grado para publicar el enlace.';
      form.querySelector('[name="grado"]').focus();
      return;
    }
    const material = { grados: selectedGrades, tipo: fields.tipo.value,
      titulo: fields.titulo.value.trim(), url: fields.url.value.trim() };
    if (!material.titulo || !safeUrl(material.url)) {
      feedback.textContent = 'Escribe un título y un enlace que comience con https:// o http://.';
      return;
    }
    const controls = [...fields];
    controls.forEach(control => { control.disabled = true; });
    feedback.textContent = 'Publicando enlace…';
    try {
      await store.save(selected, material);
      if (!active) return;
      fields.titulo.value = '';
      fields.url.value = '';
      feedback.textContent = 'Enlace publicado en ' + listFormat.format(selected.map(key => courses[key]))
        + ' · ' + listFormat.format(selectedGrades.map(id => grades[id])) + '.';
    } catch (error) {
      if (active) feedback.textContent = error.code === 'permission-denied'
        ? 'Firebase aún no ha habilitado la publicación para esta cuenta.'
        : 'No se pudo publicar el enlace. Inténtalo nuevamente.';
    } finally {
      if (active) controls.forEach(control => { control.disabled = false; });
    }
  };
  return () => { active = false; };
}
