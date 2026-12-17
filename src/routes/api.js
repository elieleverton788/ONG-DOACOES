// API JSON usada pela interface React (mesma sessão, permissões e regras de estoque das telas EJS)
const express = require('express');
const { Op } = require('sequelize');
const models = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeItems, UserError } = require('../utils/items');
const stock = require('../services/stockService');
const auth = require('../controllers/authController');
const { getStats } = require('../controllers/dashboardController');

const { User, Role, Product, Category, Family, Donor, Donation, DonationItem, Delivery, DeliveryItem } = models;
const router = express.Router();

const needAuth = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Não autenticado.' }));
const need = (code) => (req, res, next) => (req.can && req.can(code) ? next() : res.status(403).json({ error: 'Você não tem permissão para esta ação.' }));

// Sessão atual + token CSRF (usado em todos os POST via cabeçalho X-CSRF-Token)
router.get('/me', (req, res) => {
  res.json({
    user: req.user ? { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role.name } : null,
    permissions: req.permissions || [],
    csrfToken: res.locals.csrfToken,
  });
});

router.post('/login', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const k = auth.limiter.keyOf(req, email);
  if (auth.limiter.blocked(k)) return res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });

  const user = await User.findOne({ where: { email } });
  if (!user || !user.active || !(await user.checkPassword(password))) {
    auth.limiter.fail(k);
    return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
  }
  auth.limiter.clear(k);
  await new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
  req.session.userId = user.id;
  await new Promise((resolve) => req.session.save(resolve));
  res.json({ ok: true });
}));

router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

router.use(needAuth);

router.get('/dashboard', asyncHandler(async (req, res) => res.json(await getStats())));

const like = (sequelize) => (sequelize.getDialect() === 'postgres' ? Op.iLike : Op.like);

router.get('/products', need('products.view'), asyncHandler(async (req, res) => {
  res.json(await Product.findAll({ include: [{ model: Category, as: 'category' }], order: [['name', 'ASC']], limit: 1000 }));
}));
router.get('/families', need('families.view'), asyncHandler(async (req, res) => {
  res.json(await Family.findAll({ order: [['responsible_name', 'ASC']], limit: 1000 }));
}));
router.get('/donors', need('donors.view'), asyncHandler(async (req, res) => {
  res.json(await Donor.findAll({ order: [['name', 'ASC']], limit: 1000 }));
}));

// Doações
router.get('/donations', need('donations.view'), asyncHandler(async (req, res) => {
  res.json(await Donation.findAll({
    include: [{ model: Donor, as: 'donor' }, { model: User, as: 'registeredBy', attributes: ['id', 'name'] },
      { model: DonationItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
    order: [['received_at', 'DESC'], ['id', 'DESC']], limit: 200,
  }));
}));

router.post('/donations', need('donations.manage'), asyncHandler(async (req, res) => {
  const { donor_id, received_at, notes } = req.body;
  const { items, errors } = normalizeItems(Array.isArray(req.body.items) ? req.body.items : []);
  if (!received_at) errors.push('Informe a data de recebimento.');
  if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const d = await stock.createDonation({ userId: req.user.id, donor_id, received_at, notes, items });
  res.status(201).json({ id: d.id });
}));

router.delete('/donations/:id(\\d+)', need('donations.manage'), asyncHandler(async (req, res) => {
  await stock.deleteDonation(req.params.id);
  res.json({ ok: true });
}));

// Entregas
router.get('/deliveries', need('deliveries.view'), asyncHandler(async (req, res) => {
  const where = ['separada', 'entregue', 'cancelada'].includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await Delivery.findAll({
    where,
    include: [{ model: Family, as: 'family' },
      { model: DeliveryItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
    order: [['id', 'DESC']], limit: 200,
  }));
}));

router.post('/deliveries', need('deliveries.manage'), asyncHandler(async (req, res) => {
  const { family_id, scheduled_at, notes } = req.body;
  const { items, errors } = normalizeItems(Array.isArray(req.body.items) ? req.body.items : []);
  if (!family_id) errors.push('Selecione a família.');
  if (!scheduled_at) errors.push('Informe a data prevista.');
  if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const d = await stock.createDelivery({ userId: req.user.id, family_id, scheduled_at, notes, items });
  res.status(201).json({ id: d.id });
}));

router.post('/deliveries/:id(\\d+)/status', need('deliveries.manage'), asyncHandler(async (req, res) => {
  await stock.changeDeliveryStatus(req.params.id, req.body.status);
  res.json({ ok: true });
}));

router.use((req, res) => res.status(404).json({ error: 'Recurso não encontrado.' }));

// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  if (err instanceof UserError) return res.status(422).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Erro inesperado.' });
});

module.exports = router;
