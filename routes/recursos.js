const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Middleware: requiere login
function requireAuth(req, res, next) {
  if (!req.session.usuario) return res.redirect('/auth/login');
  next();
}

// GET - Listado publico
router.get('/', (req, res) => {
  const { buscar, categoria, nivel, orden } = req.query;
  const resultado = db.getRecursos({ buscar, categoria, nivel, orden });
  const categorias = db.getCategorias();
  const stats = db.getEstadisticas();

  res.render('recursos/index', {
    recursos: resultado.recursos,
    categorias,
    stats,
    buscar: buscar || '',
    categoriaFiltro: categoria || '',
    nivelFiltro: nivel || '',
    orden: orden || '',
    tiempoConsulta: resultado.tiempo,
    total: resultado.total
  });
});

// GET - Ver detalle
router.get('/ver/:id', (req, res) => {
  const recurso = db.getRecursoById(req.params.id);
  if (!recurso) return res.status(404).send('Recurso no encontrado');
  res.render('recursos/detalle', { recurso });
});

// GET - Descargar (incrementa contador)
router.get('/descargar/:id', (req, res) => {
  const recurso = db.getRecursoById(req.params.id);
  if (!recurso) return res.status(404).send('No encontrado');
  db.incrementarDescarga(req.params.id);
  res.redirect(recurso.url);
});

// GET - Mis recursos (requiere login)
router.get('/mis-recursos', requireAuth, (req, res) => {
  const recursos = db.getMisRecursos(req.session.usuario.id);
  res.render('recursos/mis-recursos', { recursos });
});

// GET - Nuevo recurso
router.get('/nuevo', requireAuth, (req, res) => {
  res.render('recursos/form', { recurso: null, accion: 'crear', error: null });
});

// POST - Crear
router.post('/', requireAuth, (req, res) => {
  const { titulo, descripcion, categoria, nivel, tipo, url } = req.body;
  if (!titulo || !url) {
    return res.render('recursos/form', { recurso: null, accion: 'crear', error: 'El titulo y URL son obligatorios' });
  }
  db.crearRecurso({ titulo, descripcion, categoria, nivel, tipo, url }, req.session.usuario);
  res.redirect('/recursos/mis-recursos');
});

// GET - Editar
router.get('/editar/:id', requireAuth, (req, res) => {
  const recurso = db.getRecursoById(req.params.id);
  if (!recurso) return res.status(404).send('No encontrado');
  if (recurso.autor_id !== req.session.usuario.id && req.session.usuario.rol !== 'admin') {
    return res.status(403).send('No tienes permiso para editar este recurso');
  }
  res.render('recursos/form', { recurso, accion: 'editar', error: null });
});

// POST - Actualizar
router.post('/actualizar/:id', requireAuth, (req, res) => {
  const { titulo, descripcion, categoria, nivel, tipo, url } = req.body;
  db.actualizarRecurso(req.params.id, { titulo, descripcion, categoria, nivel, tipo, url },
    req.session.usuario.id, req.session.usuario.rol);
  res.redirect('/recursos/mis-recursos');
});

// POST - Eliminar
router.post('/eliminar/:id', requireAuth, (req, res) => {
  db.eliminarRecurso(req.params.id, req.session.usuario.id, req.session.usuario.rol);
  res.redirect('/recursos/mis-recursos');
});

module.exports = router;
