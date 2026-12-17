const path = require('path');
const express = require('express');
const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const helmet = require('helmet');
const sequelize = require('./config/database');
const { defaults, flash, csrf, loadUser } = require('./middlewares/auth');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) throw new Error('Defina SESSION_SECRET em produção.');
if (isProd) app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({
  contentSecurityPolicy: { useDefaults: true, directives: { 'upgrade-insecure-requests': null } },
}));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/bootstrap', express.static(path.join(__dirname, '../node_modules/bootstrap/dist')));
app.use(require('./routes/spa'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const sessionStore = new SequelizeStore({ db: sequelize, tableName: 'sessions' });
app.locals.sessionStore = sessionStore;

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-nao-use-em-producao',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 8 },
}));

app.use(defaults);
app.use(flash);
app.use(csrf);
app.use(loadUser);

app.use('/api', require('./routes/api'));
app.use('/', require('./routes'));

app.use((req, res) => res.status(404).render('error', { status: 404, message: 'Página não encontrada.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { status: 500, message: 'Ocorreu um erro inesperado. Tente novamente.' });
});

module.exports = app;
