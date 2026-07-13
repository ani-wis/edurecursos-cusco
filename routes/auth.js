const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Middleware: redirigir si ya está logueado
function yaLogueado(req, res, next) {
  if (req.session.usuario) return res.redirect('/recursos');
  next();
}

// GET login
router.get('/login', yaLogueado, (req, res) => {
  res.render('auth/login', { error: null });
});

// POST login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const usuario = db.findUsuarioByEmail(email);

  if (!usuario || !db.verificarPassword(password, usuario.password)) {
    return res.render('auth/login', { error: 'Correo o contraseña incorrectos' });
  }

  req.session.usuario = {
    id: usuario.id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    email: usuario.email,
    rol: usuario.rol,
    institucion: usuario.institucion
  };

  res.redirect('/recursos');
});

// GET registro
router.get('/registro', yaLogueado, (req, res) => {
  res.render('auth/registro', { error: null });
});

// POST registro
router.post('/registro', (req, res) => {
  const { nombre, apellido, email, password, password2, institucion } = req.body;

  if (password !== password2) {
    return res.render('auth/registro', { error: 'Las contraseñas no coinciden' });
  }
  if (password.length < 6) {
    return res.render('auth/registro', { error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  const existe = db.findUsuarioByEmail(email);
  if (existe) {
    return res.render('auth/registro', { error: 'Ya existe una cuenta con ese correo' });
  }

  const nuevo = db.crearUsuario({ nombre, apellido, email, password, institucion });
  req.session.usuario = {
    id: nuevo.id, nombre: nuevo.nombre, apellido: nuevo.apellido,
    email: nuevo.email, rol: nuevo.rol, institucion: nuevo.institucion
  };

  res.redirect('/recursos');
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/auth/login');
});

module.exports = router;
