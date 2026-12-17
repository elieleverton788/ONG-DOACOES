const crypto = require('crypto');
const { User, Role, Permission } = require('../models');
const helpers = require('../utils/helpers');

// Valores padrão disponíveis em todas as views
exports.defaults = (req, res, next) => {
  res.locals.user = null;
  res.locals.can = () => false;
  res.locals.flash = null;
  res.locals.errors = [];
  res.locals.csrfToken = '';
  res.locals.h = helpers;
  res.locals.currentPath = req.path;
  next();
};

exports.flash = (req, res, next) => {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  req.flash = (type, msg) => { req.session.flash = { type, msg }; };
  next();
};

// Proteção CSRF: token na sessão, conferido em todo POST
exports.csrf = (req, res, next) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.locals.csrfToken = req.session.csrf;
  const sent = req.body?._csrf || req.get('x-csrf-token');
  if (req.method !== 'GET' && req.method !== 'HEAD' && sent !== req.session.csrf) {
    if (req.originalUrl.startsWith('/api')) return res.status(403).json({ error: 'Token CSRF inválido. Recarregue a página.' });
    return res.status(403).render('error', { status: 403, message: 'Sessão expirada ou formulário inválido. Volte e tente novamente.' });
  }
  next();
};

exports.loadUser = async (req, res, next) => {
  try {
    if (!req.session.userId) return next();
    const user = await User.findByPk(req.session.userId, {
      include: [{ model: Role, as: 'role', include: [{ model: Permission, as: 'permissions' }] }],
    });
    if (!user || !user.active) {
      delete req.session.userId;
      return next();
    }
    const codes = new Set(user.role.permissions.map((p) => p.code));
    req.user = user;
    req.permissions = [...codes];
    req.can = (code) => codes.has(code);
    res.locals.user = user;
    res.locals.can = req.can;
    next();
  } catch (err) { next(err); }
};

exports.requireAuth = (req, res, next) => (req.user ? next() : res.redirect('/login'));

exports.requirePermission = (code) => (req, res, next) => {
  if (req.can && req.can(code)) return next();
  return res.status(403).render('error', { status: 403, message: 'Você não tem permissão para acessar esta página.' });
};
