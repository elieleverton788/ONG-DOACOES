const { User } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

// Limitador simples de tentativas de login (em memória): 8 falhas / 15 min por IP + e-mail
const attempts = new Map();
const WINDOW = 15 * 60 * 1000;
const MAX = 8;
const keyOf = (req, email) => `${req.ip}|${email}`;
const blocked = (k) => {
  const a = attempts.get(k);
  if (!a || Date.now() - a.first > WINDOW) { attempts.delete(k); return false; }
  return a.count >= MAX;
};
const fail = (k) => {
  const a = attempts.get(k);
  if (!a || Date.now() - a.first > WINDOW) attempts.set(k, { count: 1, first: Date.now() });
  else a.count += 1;
};

exports.limiter = { keyOf, blocked, fail, clear: (k) => attempts.delete(k) };

exports.loginForm = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('auth/login', { title: 'Entrar', email: '' });
};

exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const k = keyOf(req, email);
  const deny = (msg, status = 401) =>
    res.status(status).render('auth/login', { title: 'Entrar', email, errors: [msg] });

  if (blocked(k)) return deny('Muitas tentativas. Aguarde alguns minutos e tente novamente.', 429);

  const user = await User.findOne({ where: { email } });
  if (!user || !user.active || !(await user.checkPassword(password))) {
    fail(k);
    return deny('E-mail ou senha inválidos.');
  }
  attempts.delete(k);
  req.session.regenerate((err) => {
    if (err) throw err;
    req.session.userId = user.id;
    req.session.save(() => res.redirect('/'));
  });
});

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
};
