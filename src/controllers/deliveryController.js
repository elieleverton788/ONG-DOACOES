const { Delivery, DeliveryItem, Family, Product, User } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { parseItems, UserError } = require('../utils/items');
const stock = require('../services/stockService');

const STATUSES = ['separada', 'entregue', 'cancelada'];
const notFound = (res) => res.status(404).render('error', { status: 404, message: 'Entrega não encontrada.' });

async function renderForm(res, { values = {}, rows = [], errors = [], status = 200 }) {
  res.status(status).render('deliveries/form', {
    title: 'Nova entrega', values, rows, errors,
    families: await Family.findAll({ where: { active: true }, order: [['responsible_name', 'ASC']] }),
    products: await Product.findAll({ order: [['name', 'ASC']] }),
  });
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const per = 15;
  const status = STATUSES.includes(req.query.status) ? req.query.status : '';
  const { rows, count } = await Delivery.findAndCountAll({
    where: status ? { status } : {},
    include: [{ model: Family, as: 'family' }, { model: DeliveryItem, as: 'items' }],
    order: [['id', 'DESC']], limit: per, offset: (page - 1) * per, distinct: true,
  });
  res.render('deliveries/list', { title: 'Entregas', rows, status, page, pages: Math.max(Math.ceil(count / per), 1) });
});

exports.newForm = asyncHandler(async (req, res) =>
  renderForm(res, { values: { scheduled_at: new Date().toISOString().slice(0, 10) } }));

// Criar a entrega = separar os itens: o estoque é baixado imediatamente
exports.create = asyncHandler(async (req, res) => {
  const { family_id, scheduled_at, notes } = req.body;
  const values = { family_id, scheduled_at, notes };
  const { items, rows, errors } = parseItems(req.body);
  if (!family_id) errors.push('Selecione a família.');
  if (!scheduled_at) errors.push('Informe a data prevista.');
  if (errors.length) return renderForm(res, { values, rows, errors, status: 422 });

  try {
    const delivery = await stock.createDelivery({ userId: req.user.id, family_id, scheduled_at, notes, items });
    req.flash('success', 'Entrega registrada e itens separados do estoque.');
    res.redirect(`/entregas/${delivery.id}`);
  } catch (err) {
    if (!(err instanceof UserError)) throw err;
    renderForm(res, { values, rows, errors: [err.message], status: 422 });
  }
});

exports.show = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findByPk(req.params.id, {
    include: [
      { model: Family, as: 'family' }, { model: User, as: 'responsible' },
      { model: DeliveryItem, as: 'items', include: [{ model: Product, as: 'product' }] },
    ],
  });
  if (!delivery) return notFound(res);
  res.render('deliveries/show', { title: `Entrega #${delivery.id}`, delivery });
});

exports.changeStatus = asyncHandler(async (req, res) => {
  const next = req.body.status;
  try {
    await stock.changeDeliveryStatus(req.params.id, next);
    req.flash('success', next === 'entregue' ? 'Entrega marcada como entregue.' : 'Entrega cancelada e itens devolvidos ao estoque.');
  } catch (err) {
    if (!(err instanceof UserError)) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(`/entregas/${req.params.id}`);
});

// Só é possível excluir entregas canceladas (o estoque já foi devolvido)
exports.destroy = asyncHandler(async (req, res) => {
  try {
    await stock.deleteDelivery(req.params.id);
    req.flash('success', 'Entrega excluída.');
    return res.redirect('/entregas');
  } catch (err) {
    if (!(err instanceof UserError)) throw err;
    req.flash('danger', err.message);
    return res.redirect(`/entregas/${req.params.id}`);
  }
});
