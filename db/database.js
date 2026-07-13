const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '../data/db.json');

// Cache en memoria
let cache = null;
let cacheTime = 0;
const CACHE_TTL = 3000;

function leerDB() {
  const ahora = Date.now();
  if (cache && (ahora - cacheTime) < CACHE_TTL) return cache;
  cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  cacheTime = ahora;
  return cache;
}

function escribirDB(data) {
  cache = null;
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// ===== USUARIOS =====
function findUsuarioByEmail(email) {
  return leerDB().usuarios.find(u => u.email === email.toLowerCase());
}

function findUsuarioById(id) {
  return leerDB().usuarios.find(u => u.id === parseInt(id));
}

function crearUsuario(datos) {
  const db = leerDB();
  const hash = bcrypt.hashSync(datos.password, 10);
  const nuevo = {
    id: db.nextUsuarioId++,
    nombre: datos.nombre,
    apellido: datos.apellido,
    email: datos.email.toLowerCase(),
    password: hash,
    rol: 'estudiante',
    institucion: datos.institucion || '',
    fecha_registro: new Date().toISOString().split('T')[0]
  };
  db.usuarios.push(nuevo);
  escribirDB(db);
  return nuevo;
}

function verificarPassword(plain, hash) {
  return bcrypt.compareSync(plain, hash);
}

// ===== RECURSOS =====
function getRecursos(filtros) {
  const inicio = Date.now();
  let recursos = leerDB().recursos.filter(r => r.aprobado);

  if (filtros.buscar) {
    const t = filtros.buscar.toLowerCase();
    recursos = recursos.filter(r =>
      r.titulo.toLowerCase().includes(t) ||
      r.descripcion.toLowerCase().includes(t)
    );
  }
  if (filtros.categoria) recursos = recursos.filter(r => r.categoria === filtros.categoria);
  if (filtros.nivel) recursos = recursos.filter(r => r.nivel === filtros.nivel);

  if (filtros.orden === 'descargas') recursos.sort((a, b) => b.descargas - a.descargas);
  else if (filtros.orden === 'titulo') recursos.sort((a, b) => a.titulo.localeCompare(b.titulo));
  else recursos.sort((a, b) => new Date(b.fecha_publicacion) - new Date(a.fecha_publicacion));

  return { recursos: recursos.slice(0, 50), tiempo: Date.now() - inicio, total: recursos.length };
}

function getRecursoById(id) {
  return leerDB().recursos.find(r => r.id === parseInt(id));
}

function getMisRecursos(usuarioId) {
  return leerDB().recursos.filter(r => r.autor_id === parseInt(usuarioId));
}

function crearRecurso(datos, usuario) {
  const db = leerDB();
  const nuevo = {
    id: db.nextRecursoId++,
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    categoria: datos.categoria,
    nivel: datos.nivel,
    tipo: datos.tipo,
    url: datos.url,
    autor_id: usuario.id,
    autor_nombre: `${usuario.nombre} ${usuario.apellido}`,
    institucion: usuario.institucion || '',
    descargas: 0,
    fecha_publicacion: new Date().toISOString().split('T')[0],
    aprobado: usuario.rol === 'admin'
  };
  db.recursos.push(nuevo);
  escribirDB(db);
  return nuevo;
}

function actualizarRecurso(id, datos, usuarioId, rol) {
  const db = leerDB();
  const idx = db.recursos.findIndex(r => r.id === parseInt(id));
  if (idx === -1) return null;
  const recurso = db.recursos[idx];
  if (recurso.autor_id !== parseInt(usuarioId) && rol !== 'admin') return null;
  db.recursos[idx] = { ...recurso, titulo: datos.titulo, descripcion: datos.descripcion,
    categoria: datos.categoria, nivel: datos.nivel, tipo: datos.tipo, url: datos.url };
  escribirDB(db);
  return db.recursos[idx];
}

function eliminarRecurso(id, usuarioId, rol) {
  const db = leerDB();
  const recurso = db.recursos.find(r => r.id === parseInt(id));
  if (!recurso) return false;
  if (recurso.autor_id !== parseInt(usuarioId) && rol !== 'admin') return false;
  db.recursos = db.recursos.filter(r => r.id !== parseInt(id));
  escribirDB(db);
  return true;
}

function incrementarDescarga(id) {
  const db = leerDB();
  const idx = db.recursos.findIndex(r => r.id === parseInt(id));
  if (idx !== -1) { db.recursos[idx].descargas++; escribirDB(db); }
}

function getCategorias() {
  return [...new Set(leerDB().recursos.map(r => r.categoria))].sort();
}

function getEstadisticas() {
  const db = leerDB();
  return {
    totalRecursos: db.recursos.filter(r => r.aprobado).length,
    totalUsuarios: db.usuarios.length,
    totalDescargas: db.recursos.reduce((sum, r) => sum + r.descargas, 0),
    categorias: getCategorias().length
  };
}

module.exports = {
  findUsuarioByEmail, findUsuarioById, crearUsuario, verificarPassword,
  getRecursos, getRecursoById, getMisRecursos, crearRecurso,
  actualizarRecurso, eliminarRecurso, incrementarDescarga,
  getCategorias, getEstadisticas
};
