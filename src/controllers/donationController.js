const { Donation, DonationItem, Donor, Product, User } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { parseItems, UserError } = require('../utils/items');
const stock = require('../services/stockService');

const notFound = (res) => res.status(404).render('error', { status: 404, message: 'Doação não encontrada.' });

async function renderForm(res, { values = {}, rows = [], errors = [], status = 200 }) {
  res.status(status).render('donations/form', {
    title: 'Nova doação', values, rows, errors,
    donors: await Donor.findAll({ order: [['name', 'ASC']] }),
    products: await Product.findAll({ order: [['name', 'ASC']] }),
  });
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const per = 15;
  const { rows, count } = await Donation.findAndCountAll({
    include: [{ model: Donor, as: 'donor' }, { model: User, as: 'registeredBy' }, { model: DonationItem, as: 'items' }],
    order: [['received_at', 'DESC'], ['id', 'DESC']], limit: per, offset: (page - 1) * per, distinct: true,
  });
  res.render('donations/list', { title: 'Doações', rows, page, pages: Math.max(Math.ceil(count / per), 1) });
});

exports.newForm = asyncHandler(async (req, res) =>
  renderForm(res, { values: { received_at: new Date().toISOString().slice(0, 10) } }));

exports.create = asyncHandler(async (req, res) => {
  const { donor_id, received_at, notes } = req.body;
  const values = { donor_id, received_at, notes };
  const { items, rows, errors } = parseItems(req.body);
  if (!received_at) errors.push('Informe a data de recebimento.');
  if (errors.length) return renderForm(res, { values, rows, errors, status: 422 });

  try {
    const donation = await stock.createDonation({ userId: req.user.id, donor_id, received_at, notes, items });
    req.flash('success', 'Doação registrada e estoque atualizado.');
    res.redirect(`/doacoes/${donation.id}`);
  } catch (err) {
    if (!(err instanceof UserError)) throw err;
    renderForm(res, { values, rows, errors: [err.message], status: 422 });
  }
});

exports.show = asyncHandler(async (req, res) => {
  const donation = await Donation.findByPk(req.params.id, {
    include: [
      { model: Donor, as: 'donor' }, { model: User, as: 'registeredBy' },
      { model: DonationItem, as: 'items', include: [{ model: Product, as: 'product' }] },
    ],
  });
  if (!donation) return notFound(res);
  res.render('donations/show', { title: `Doação #${donation.id}`, donation });
});

// Excluir uma doação estorna as quantidades do estoque (se ainda houver saldo suficiente)
exports.destroy = asyncHandler(async (req, res) => {
  try {
    await stock.deleteDonation(req.params.id);
    req.flash('success', 'Doação excluída e estoque estornado.');
  } catch (err) {
    if (!(err instanceof UserError)) throw err;
    req.flash('danger', err.message);
  }
  res.redirect('/doacoes');
});
