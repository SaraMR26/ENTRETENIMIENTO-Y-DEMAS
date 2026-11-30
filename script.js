// ============ UTILIDADES ============
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*\)/, '').trim();
const nf = n => Number(n).toLocaleString('en-US');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
let _seq = 0;
const nuevoId = () => Date.now() * 100 + (_seq++ % 100);

// ============ ESQUEMAS (cada pestaña = una lista de campos) ============
const PLAT = ['NETFLIX', 'DISNEY', 'AMAZON PRIME', 'HBO MAX', 'CBS', 'APPLE TV', 'PARAMOUNT', 'STAR+', 'VIX', 'WATTPAD'];
const EST_PANT = ['VISTA', 'VIENDO', 'PENDIENTE', 'ABANDONADA'];
const RATING = { k: 'rating', l: 'CALIFICACIÓN', t: 'number', min: 0, max: 5, tabla: 1 };
const NOTAS = { k: 'notas', l: 'NOTAS', ta: 1, oculto: 1 };
const PORTADA = { k: 'portada', l: 'PORTADA (URL o ruta)', oculto: 1 };
const SEC = {
  series: { titulo: 'Series', icono: '📺', item: 'serie', estados: EST_PANT, sub: ['plataforma', 'tipo'], campos: [
    { k: 'titulo', l: 'NOMBRE', req: 1 }, { k: 'estado', l: 'ESTADO', ops: EST_PANT }, { k: 'temporadas', l: 'TEMPORADAS', t: 'number' }, { k: 'capitulos', l: 'CAPÍTULOS', t: 'number' },
    { k: 'anio', l: 'AÑO', t: 'number' }, { k: 'duracion', l: 'DURACIÓN (min)', t: 'number' }, { k: 'plataforma', l: 'PLATAFORMA', sug: PLAT },
    { k: 'tipo', l: 'TIPO', sug: ['SERIE', 'ANIME', 'DORAMA', 'MINISERIE', 'DOCUMENTAL'] }, RATING, PORTADA, NOTAS] },
  peliculas: { titulo: 'Películas', icono: '🎬', item: 'película', estados: EST_PANT, sub: ['plataforma', 'genero'], campos: [
    { k: 'titulo', l: 'NOMBRE', req: 1 }, { k: 'estado', l: 'ESTADO', ops: EST_PANT }, { k: 'anio', l: 'AÑO', t: 'number' }, { k: 'duracion', l: 'DURACIÓN (min)', t: 'number' },
    { k: 'plataforma', l: 'PLATAFORMA', sug: PLAT }, { k: 'genero', l: 'GÉNERO', sug: ['COMEDIA ROMÁNTICA', 'COMEDIA DRAMÁTICA', 'COMEDIA', 'DRAMA', 'ACCIÓN', 'TERROR', 'CIENCIA FICCIÓN', 'ANIMACIÓN', 'ROMANCE'] }, RATING, PORTADA, NOTAS] },
  wattpad: { titulo: 'Wattpad', icono: '📖', item: 'historia', estados: ['COMPLETA/LEÍDA', 'COMPLETA/NO LEÍDA', 'NO COMPLETA/LEÍDA', 'NO COMPLETA/NO LEÍDA', 'LEYENDO'], sub: ['usuario', 'persona'], campos: [
    { k: 'titulo', l: 'NOMBRE', req: 1 }, { k: 'link', l: 'LINK', link: 1, oculto: 1 }, { k: 'usuario', l: 'USUARIO' },
    { k: 'estado', l: 'ESTADO', ops: ['COMPLETA/LEÍDA', 'COMPLETA/NO LEÍDA', 'NO COMPLETA/LEÍDA', 'NO COMPLETA/NO LEÍDA', 'LEYENDO'] },
    { k: 'persona', l: 'PERSONA' }, { k: 'anio', l: 'AÑO', t: 'number' }, { k: 'plataforma', l: 'PLATAFORMA', sug: ['WATTPAD', 'AO3', 'WEBNOVEL'] }, { k: 'capitulos', l: 'CAPÍTULOS', t: 'number' }, RATING, PORTADA, NOTAS] }
};
const KEYS = Object.keys(SEC);
const COLOR_EST = { 'VISTA': '#a3e4d7', 'VIENDO': '#bee3f8', 'PENDIENTE': '#f9e79f', 'ABANDONADA': '#f5b7b1', 'COMPLETA/LEÍDA': '#bee3f8', 'COMPLETA/NO LEÍDA': '#e9d8fd', 'NO COMPLETA/LEÍDA': '#f9e79f', 'NO COMPLETA/NO LEÍDA': '#a3e4d7', 'LEYENDO': '#bee3f8' };
const PAL = ['#4fa8eb', '#f5a623', '#e91e63', '#50e3c2', '#9013fe', '#7ed321', '#ff7675', '#4a90e2', '#f8c51c', '#bd10e0'];

const datos = {}; KEYS.forEach(k => datos[k] = load('diario_' + k, []));
const guardar = () => KEYS.forEach(k => localStorage.setItem('diario_' + k, JSON.stringify(datos[k])));
let seccion = 'series', vista = 'tarjetas', anio = 'todos', F = { q: '', e: '', p: '' };

const estrellas = r => { const n = Math.round(+r || 0); return `<span class="estrellas">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`; };
const badge = e => e ? `<span class="badge-estado" style="background:${COLOR_EST[e] || '#e2e8f0'}">${esc(e)}</span>` : '';
const pastel = t => `hsl(${[...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)},70%,86%)`;
const portada = (l, n) => `<div class="contenedor-portada">${n ? `<span class="badge-numero">${n}</span>` : ''}${l.portada
  ? `<img src="${esc(l.portada)}" alt="${esc(l.titulo)}" onerror="this.outerHTML='<div class=sin-portada style=background:${pastel(l.titulo)}>${esc(l.titulo)}</div>'">`
  : `<div class="sin-portada" style="background:${pastel(l.titulo)}">${esc(l.titulo)}</div>`}</div>`;

// ============ NAVEGACIÓN ============
function mostrarPagina(p) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === p));
  if (SEC[p]) { seccion = p; F = { q: '', e: '', p: '' }; }
  renderVista(p); window.scrollTo(0, 0);
  const nav = $('nav-movil'), act = nav && nav.querySelector('.tab-btn.active');
  if (act) nav.scrollLeft = act.offsetLeft - nav.clientWidth / 2 + act.offsetWidth / 2;
}
function renderVista(p) {
  p = p || (document.querySelector('.tab-btn.active') || {}).dataset?.tab || 'inicio';
  if (SEC[p]) return mostrarSeccion(); if (p === 'estadisticas') return mostrarEstadisticas(); if (p === 'favoritos') return mostrarFavoritos(); if (p === 'recap') return mostrarRecap();
  $('contenido').innerHTML = `<div class="portada-inicio"><h1>MI DIARIO</h1><p>${KEYS.map(k => `${SEC[k].icono} ${nf(datos[k].length)} ${SEC[k].titulo.toLowerCase()}`).join(' · ')}</p></div>`;
}

// ============ SECCIÓN (tarjetas / tabla / CSV) ============
function mostrarSeccion() {
  const S = SEC[seccion], plats = [...new Set(datos[seccion].map(x => x.plataforma).filter(Boolean))].sort();
  $('contenido').innerHTML = `
    <div class="cabecera-vista"><h2>${S.icono} ${S.titulo.toUpperCase()}</h2><div class="acciones">
      <button class="boton-volver btn-azul" onclick="formItem(null)">+ Nueva ${S.item}</button>
      ${[['tarjetas', '🖼️ Tarjetas'], ['tabla', '📋 Registro'], ['estanteria', '📚 Estantería']].map(([v, t]) => `<button class="btn-anio ${vista === v ? 'activo' : ''}" onclick="vista='${v}';mostrarSeccion()">${t}</button>`).join('')}</div></div>
    ${selectorAnios()}<div class="barra-filtros">
      <input type="search" placeholder="🔍 Buscar" value="${esc(F.q)}" oninput="F.q=this.value;gridSeccion()">
      <select onchange="F.e=this.value;gridSeccion()"><option value="">Estado</option>${S.estados.map(e => `<option ${F.e === e ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select>
      <select onchange="F.p=this.value;gridSeccion()"><option value="">Plataforma</option>${plats.map(e => `<option ${F.p === e ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select>
      <button class="boton-volver" style="margin:0" onclick="F={q:'',e:'',p:''};mostrarSeccion()">Limpiar</button></div>
    <p id="cont" class="contador"></p><div id="grid"></div>${cajaCSV()}`;
  gridSeccion();
}
function filtrados() {
  const q = norm(F.q);
  return datos[seccion].map((x, i) => ({ x, n: i + 1 })).filter(({ x }) =>
    (!q || norm(Object.values(x).join(' ')).includes(q)) && (!F.e || x.estado === F.e) && (!F.p || x.plataforma === F.p) && (anio === 'todos' || String(x.anio) === String(anio)));
}
function gridSeccion() {
  const S = SEC[seccion], L = filtrados(); $('cont').textContent = `${L.length} de ${datos[seccion].length}`;
  if (!L.length) { $('grid').innerHTML = `<p class="vacio">Nada por aquí todavía. Agrega ${S.item === 'historia' ? 'una historia' : 'una ' + S.item} o importa un CSV abajo.</p>`; return; }
  if (vista === 'estanteria') { $('grid').innerHTML = repisas(L.map(o => o.x)); return; }
  if (vista === 'tabla') {
    const cols = S.campos.filter(c => !c.oculto);
    $('grid').innerHTML = `<div class="tabla-wrapper"><table class="tabla-registro"><thead><tr>${cols.map(c => `<th>${c.l}</th>`).join('')}<th></th></tr></thead><tbody>${L.map(({ x }) =>
      `<tr>${cols.map((c, i) => `<td ${i === 0 ? `onclick="verItem(${x.id})"` : ''}>${c.k === 'estado' ? badge(x.estado) : c.k === 'rating' ? (+x.rating ? estrellas(x.rating) : '') : esc(x[c.k])}</td>`).join('')}
      <td style="white-space:nowrap"><button class="btn-tabla-accion" onclick="formItem(${x.id})">✏️</button><button class="btn-tabla-accion" onclick="borrarItem(${x.id})">🗑️</button></td></tr>`).join('')}</tbody></table></div>`;
  } else {
    $('grid').innerHTML = `<div class="lista-libros">${L.map(({ x, n }) => `<div class="tarjeta" onclick="verItem(${x.id})">${portada(x, n)}${estrellas(x.rating)}
      <div class="titulo-card" style="border-color:${colorPlat(x.plataforma)}"><span>${esc(x.titulo)}</span></div><div class="sub-card">${esc(S.sub.map(k => x[k]).filter(Boolean).join(' · '))}</div>${badge(x.estado)}</div>`).join('')}</div>`;
  }
}
function verItem(id) {
  const S = SEC[seccion], x = datos[seccion].find(i => i.id === id); if (!x) return;
  const filas = S.campos.filter(c => !['titulo', 'portada', 'notas', 'rating'].includes(c.k)).map(c => `<div class="metadatos-row">${c.l}: <span>${c.link && x[c.k] ? `<a href="${esc(x[c.k])}" target="_blank" rel="noopener">abrir enlace</a>` : esc(x[c.k]) || '---'}</span></div>`).join('');
  $('contenido').innerHTML = `<div class="cabecera-vista"><button class="boton-volver" onclick="mostrarSeccion()">← Volver</button>
    <div class="acciones"><button class="boton-volver btn-amarillo" onclick="formItem(${id})">✏️ Editar</button><button class="boton-volver btn-rojo" onclick="borrarItem(${id})">🗑️ Borrar</button></div></div>
    <div class="resena-contenido"><div class="columna-izquierda-resena">${portada(x, datos[seccion].indexOf(x) + 1)}${estrellas(x.rating)}<div class="titulo-card" style="margin-top:6px"><span>${esc(x.titulo)}</span></div></div>
    <div class="columna-derecha-resena"><h3>${esc(x.titulo)}</h3>${filas}${x.notas ? `<div class="texto-notas"><b>Mis notas:</b>\n${esc(x.notas)}</div>` : ''}</div></div>`;
}
function borrarItem(id) {
  const x = datos[seccion].find(i => i.id === id);
  if (x && confirm(`¿Borrar "${x.titulo}"?`)) { datos[seccion] = datos[seccion].filter(i => i.id !== id); guardar(); mostrarSeccion(); }
}
function formItem(id) {
  const S = SEC[seccion], ex = datos[seccion].find(i => i.id === id), x = ex || { estado: S.estados[0] };
  const campo = c => {
    const v = x[c.k] ?? '', a = `id="f-${c.k}" ${c.req ? 'required' : ''}`;
    const h = c.ops ? `<select ${a}>${c.ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
      : c.ta ? `<textarea ${a} rows="4">${esc(v)}</textarea>`
      : `<input ${a} type="${c.t || 'text'}" value="${esc(v)}" ${c.sug ? `list="dl-${c.k}"` : ''} ${c.max !== undefined ? `min="${c.min}" max="${c.max}"` : ''}>${c.sug ? `<datalist id="dl-${c.k}">${c.sug.map(s => `<option value="${esc(s)}">`).join('')}</datalist>` : ''}`;
    return `<label>${c.l}</label>${h}`;
  };
  $('contenido').innerHTML = `<button class="boton-volver" onclick="mostrarSeccion()">← Volver</button><h2>${ex ? '✏️ Editar' : '📝 Nueva'} ${S.item}</h2>
    <form id="form" class="formulario">${S.campos.map(campo).join('')}<button type="submit">Guardar</button></form>`;
  $('form').onsubmit = e => {
    e.preventDefault(); const d = {};
    S.campos.forEach(c => d[c.k] = $('f-' + c.k).value.trim());
    if (ex) Object.assign(ex, d); else datos[seccion].push({ id: nuevoId(), ...d });
    guardar(); mostrarSeccion();
  };
}

// ============ CSV (en todas las secciones) ============
function cajaCSV() {
  const S = SEC[seccion];
  return `<details class="caja-csv" id="caja-csv"><summary>📄 CSV de ${S.titulo}</summary>
    <p class="contador" style="margin-top:8px">Columnas: ${S.campos.map(c => c.l.replace(/ \(.*\)/, '')).join(', ')}.</p>
    <textarea id="csv-texto" placeholder="NOMBRE,ESTADO,..."></textarea>
    <div class="acciones"><button class="boton-volver btn-azul" onclick="exportarCSV(true)">⬇️ Descargar CSV</button>
      <button class="boton-volver" onclick="exportarCSV(false)">Ver / Copiar</button>
      <input type="file" id="csv-archivo" accept=".csv,.txt" hidden onchange="cargarArchivoCSV(event)"><button class="boton-volver btn-verde" onclick="$('csv-archivo').click()">📂 Cargar archivo</button></div>
    <div class="acciones" style="margin-top:8px"><button class="boton-volver btn-verde" onclick="importarCSV(false)">Importar (añadir)</button>
      <button class="boton-volver btn-rojo" onclick="importarCSV(true)">Importar (reemplazar todo)</button></div><p class="contador" id="csv-msg" style="margin-top:8px"></p></details>`;
}
function aCSV() {
  const q = v => { v = String(v ?? ''); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const C = SEC[seccion].campos;
  return [C.map(c => q(c.l.replace(/ \(.*\)/, ''))).join(','), ...datos[seccion].map(x => C.map(c => q(x[c.k])).join(','))].join('\n');
}
function exportarCSV(descargar) {
  const t = aCSV(); $('csv-texto').value = t;
  if (descargar) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + t], { type: 'text/csv;charset=utf-8' }));
    a.download = `${seccion}.csv`; a.click(); URL.revokeObjectURL(a.href); $('csv-msg').textContent = 'Archivo descargado.';
  } else { $('csv-texto').select(); try { navigator.clipboard.writeText(t); $('csv-msg').textContent = 'Copiado al portapapeles.'; } catch (e) { $('csv-msg').textContent = 'Texto listo para copiar.'; } }
}
function cargarArchivoCSV(ev) {
  const f = ev.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = e => { $('csv-texto').value = String(e.target.result).replace(/^\uFEFF/, ''); $('csv-msg').textContent = `Archivo cargado: ${f.name}. Elige cómo importarlo.`; };
  r.readAsText(f, 'UTF-8'); ev.target.value = '';
}
function parseCSV(texto) {
  const prim = texto.split(/\r?\n/)[0] || '', cnt = c => prim.split(c).length - 1;
  const delim = cnt(';') > cnt(',') && cnt(';') >= cnt('\t') ? ';' : cnt('\t') > cnt(',') ? '\t' : ',';
  const filas = []; let fila = [], celda = '', dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) { if (c === '"') { if (texto[i + 1] === '"') { celda += '"'; i++; } else dentro = false; } else celda += c; }
    else if (c === '"') dentro = true;
    else if (c === delim) { fila.push(celda.trim()); celda = ''; }
    else if (c === '\r') { }
    else if (c === '\n') { fila.push(celda.trim()); filas.push(fila); fila = []; celda = ''; }
    else celda += c;
  }
  if (celda !== '' || fila.length) { fila.push(celda.trim()); filas.push(fila); }
  return filas.filter(f => f.some(x => x !== ''));
}
function importarCSV(reemplazar) {
  const t = $('csv-texto').value.trim(), msg = m => $('csv-msg').textContent = m;
  if (!t) return msg('Pega o carga un CSV primero.');
  const filas = parseCSV(t); if (filas.length < 2) return msg('El CSV necesita encabezados y al menos una fila.');
  const C = SEC[seccion].campos, ALIAS = { titulo: ['nombre', 'titulo'], temporadas: ['temporada', 'temporadas'], capitulos: ['capitulo', 'capitulos'], rating: ['calificacion', 'rating', 'puntuacion'], notas: ['notas', 'notes'], portada: ['portada'] };
  const mapa = filas[0].map(h => { const n = norm(h); return C.find(c => norm(c.l) === n || c.k === n || (ALIAS[c.k] || []).includes(n)); });
  if (!mapa.some(Boolean)) return msg('No se reconoció ningún encabezado. Revisa los nombres de columna.');
  if (reemplazar && !confirm('Esto reemplazará todos los registros de esta pestaña. ¿Continuar?')) return;
  if (reemplazar) datos[seccion] = [];
  const claves = new Set(datos[seccion].map(x => norm(x.titulo) + '|' + norm(x.plataforma)));
  let n = 0, om = 0;
  filas.slice(1).forEach(fila => {
    const o = {}; mapa.forEach((c, i) => { if (c) o[c.k] = (fila[i] || '').trim(); });
    if (!o.titulo) return;
    if (o.estado) o.estado = o.estado.toUpperCase();
    const k = norm(o.titulo) + '|' + norm(o.plataforma); if (claves.has(k)) { om++; return; } claves.add(k);
    datos[seccion].push({ id: nuevoId(), ...o }); n++;
  });
  guardar(); mostrarSeccion(); $('caja-csv').open = true;
  $('csv-msg').textContent = `${n} fila(s) importada(s)${om ? `, ${om} omitida(s) por duplicadas` : ''}.`;
}

// ============ ESTADÍSTICAS ============
function cuenta(arr, fn) { const m = {}; arr.forEach(x => { const k = fn(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }
function barras(titulo, filas) {
  const max = Math.max(1, ...filas.map(f => f[1]));
  return `<div class="grafica-contenedor"><h4>${titulo}</h4>${filas.length ? `<div class="grafica-barras">${filas.map(([l, v], i) => `<div class="grafica-fila"><div class="grafica-label">${esc(l)}</div><div class="grafica-bar-bg"><div class="grafica-bar-fill" style="width:${v / max * 100}%;background:${COLOR_EST[l] || PAL[i % PAL.length]}"></div></div><div class="grafica-val">${nf(v)}</div></div>`).join('')}</div>` : '<p class="vacio" style="margin:10px">Sin datos</p>'}</div>`;
}
function mostrarEstadisticas() {
  const card = (t, v) => `<div class="card-destacado"><span>${t}</span><strong>${v}</strong></div>`;
  const prom = a => { const r = a.filter(x => +x.rating > 0); return r.length ? (r.reduce((s, x) => s + +x.rating, 0) / r.length).toFixed(2) + ' ★' : '—'; };
  const S = datos.series, P = datos.peliculas, W = datos.wattpad;
  const hS = Math.round(S.reduce((t, x) => t + (+x.capitulos || 0) * (+x.duracion || 0), 0) / 60), hP = Math.round(P.reduce((t, x) => t + (+x.duracion || 0), 0) / 60);
  const todos = [...S, ...P];
  $('contenido').innerHTML = `<h2 style="text-align:center;margin-bottom:14px">📈 ESTADÍSTICAS</h2>
    <div class="panel-destacados-grid">${card('Series', nf(S.length))}${card('Películas', nf(P.length))}${card('Historias Wattpad', nf(W.length))}${card('Horas de series', nf(hS))}
      ${card('Horas de películas', nf(hP))}${card('Capítulos vistos', nf(S.reduce((t, x) => t + (+x.capitulos || 0), 0)))}${card('★ Series / Pelis', prom(S) + ' / ' + prom(P))}${card('★ Wattpad', prom(W))}</div>
    ${barras('Series por estado', cuenta(S, x => x.estado))}${barras('Películas por estado', cuenta(P, x => x.estado))}${barras('Wattpad por estado', cuenta(W, x => x.estado))}
    ${barras('Plataformas (series y películas)', cuenta(todos, x => x.plataforma).slice(0, 8))}${barras('Géneros de películas', cuenta(P, x => x.genero).slice(0, 8))}
    ${barras('Personas (Wattpad)', cuenta(W, x => x.persona))}${barras('Usuarios más leídos (Wattpad)', cuenta(W, x => x.usuario).slice(0, 8))}`;
}

// ============ AÑOS, ESTANTERÍA, FAVORITOS Y RECAP ============
const LOMOS = ['#e57373', '#f06292', '#ba68c8', '#9575cd', '#7986cb', '#64b5f6', '#4fc3f7', '#4dd0e1', '#4db6ac', '#81c784', '#aed581', '#dce775', '#fff176', '#ffd54f', '#ffb74d', '#ff8a65', '#a1887f', '#90a4ae'];
const hash = s => [...String(s)].reduce((h, c) => ((h << 5) + h + c.charCodeAt(0)) >>> 0, 5381);
const colorPlat = p => p ? PAL[hash(p) % PAL.length] : '#3182ce';
const hecho = x => ['VISTA', 'COMPLETA/LEÍDA', 'NO COMPLETA/LEÍDA'].includes(x.estado);
const delAnio = a => anio === 'todos' ? a : a.filter(x => String(x.anio) === String(anio));
function aniosDisp() { const s = new Set(); KEYS.forEach(k => datos[k].forEach(x => { if (+x.anio) s.add(+x.anio); })); return [...s].sort((a, b) => b - a); }
function selectorAnios() {
  const b = (v, t) => `<button class="btn-anio ${String(anio) === String(v) ? 'activo' : ''}" onclick="cambiarAnio('${v}')">${t}</button>`;
  return `<div class="selector-anio">${b('todos', 'General')}${aniosDisp().map(a => b(a, a)).join('')}</div>`;
}
function cambiarAnio(v) { anio = v; renderVista(); }
function repisas(L) {
  const por = Math.max(5, Math.floor(((($('contenido').clientWidth) || 700) - 90) / 42)); let h = '';
  for (let i = 0; i < L.length; i += por) h += `<div class="repisa-madera">${L.slice(i, i + por).map(x => { const c = LOMOS[hash(x.titulo + x.id) % LOMOS.length];
    return `<div class="libro-tomo" onclick="verItem(${x.id})" title="${esc(x.titulo)}" style="background:${c};height:${135 + hash(x.titulo) % 35}px;width:35px"><span>${esc(x.titulo)}</span></div>`; }).join('')}</div>`;
  return `<div class="estanteria-contenedor">${h}</div>`;
}
function mostrarFavoritos() {
  $('contenido').innerHTML = `<h2 style="text-align:center">🏆 FAVORITOS (${anio === 'todos' ? 'General' : anio})</h2>${selectorAnios()}` + KEYS.map(k => {
    const T = delAnio(datos[k]).filter(x => +x.rating > 0).sort((a, b) => b.rating - a.rating).slice(0, 8);
    return `<h3 class="titulo-anio">${SEC[k].icono} ${SEC[k].titulo}</h3><div class="grilla-favoritos">${T.map(x => `<div class="tarjeta-mes-fav"><div class="nombre-mes-cursiva">${esc(x.titulo)}</div>
      <div class="portada-slot" onclick="seccion='${k}';verItem(${x.id})">${x.portada ? `<img src="${esc(x.portada)}" alt="" onerror="this.remove()">` : `<span style="color:#2c3e50;background:${pastel(x.titulo)};width:100%;height:100%;display:flex;align-items:center;justify-content:center">${esc(x.titulo)}</span>`}</div>${estrellas(x.rating)}</div>`).join('') || '<p class="vacio">Califica algo con estrellas para verlo aquí.</p>'}</div>`;
  }).join('');
}
function mostrarRecap() {
  const circ = (t, v) => `<div class="recap-circulo-stat"><span>${t}</span><div class="recap-circulo-badge">${nf(v)}</div></div>`;
  $('contenido').innerHTML = `<h2>📊 Recap (${anio === 'todos' ? 'General' : anio})</h2>${selectorAnios()}` + KEYS.map(k => {
    const T = delAnio(datos[k]).filter(hecho), top = [...T].sort((a, b) => (+b.rating || 0) - (+a.rating || 0)).slice(0, 3);
    const extra = k === 'series' ? ['Capítulos', T.reduce((t, x) => t + (+x.capitulos || 0), 0)] : k === 'peliculas' ? ['Horas', Math.round(T.reduce((t, x) => t + (+x.duracion || 0), 0) / 60)] : ['Capítulos', T.reduce((t, x) => t + (+x.capitulos || 0), 0)];
    return `<h3 class="titulo-anio">${SEC[k].icono} ${SEC[k].titulo}: mejores</h3><div class="recap-top3-contenedor">${top.map(x => `<div class="recap-top3-card" style="cursor:pointer" onclick="seccion='${k}';verItem(${x.id})">${x.portada ? `<img src="${esc(x.portada)}" alt="" onerror="this.remove()">` : `<div class="sin-portada" style="width:100px;height:145px;margin-bottom:6px;background:${pastel(x.titulo)}">${esc(x.titulo)}</div>`}<strong>${esc(x.titulo)}</strong>${estrellas(x.rating)}</div>`).join('') || '<p class="vacio">Sin registros terminados.</p>'}</div>
      <div class="recap-stats-centradas">${circ('Terminadas', T.length)}${circ(extra[0], extra[1])}</div>`;
  }).join('');
}

// ============ INICIO ============
(function navMovil() {
  const nav = document.createElement('nav'); nav.id = 'nav-movil';
  document.querySelectorAll('.tabs-side .tab-btn').forEach(b => nav.appendChild(b.cloneNode(true)));
  document.body.appendChild(nav);
})();
window.onload = () => mostrarPagina('inicio');