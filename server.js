const express = require('express');
const session = require('express-session');
const path = require('path');

const authRouter = require('./routes/auth');
const recursosRouter = require('./routes/recursos');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Sesiones para autenticacion
app.use(session({
  secret: 'edurecursos-huancayo-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 horas
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware: pasar usuario a todas las vistas
app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario || null;
  next();
});

app.use('/auth', authRouter);
app.use('/recursos', recursosRouter);

app.get('/', (req, res) => res.redirect('/recursos'));

app.listen(PORT, () => {
  console.log('✅ EduRecursos corriendo en http://localhost:3000');
  console.log('   Usuario admin: admin@edurecursos.pe / password');
  console.log('   Usuario test:  maria@test.pe / password');
});
