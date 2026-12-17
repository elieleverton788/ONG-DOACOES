const { Op, fn, col, where } = require('sequelize');
const {
  Donation, DonationItem, Delivery, Family, Product, Donor, sequelize,
} = require('../models');
const asyncHandler = require('../utils/asyncHandler');

async function getStats() {
  const since = new Date(); since.setDate(since.getDate() - 30);
  const sinceStr = since.toISOString().slice(0, 10);

  const [
    totalDonations, donations30, unitsReceived, productsCount, stockUnits,
    lowStock, familiesServed, activeFamilies, statusRows, recentDonations, recentDeliveries,
  ] = await Promise.all([
    Donation.count(),
    Donation.count({ where: { received_at: { [Op.gte]: sinceStr } } }),
    DonationItem.sum('quantity'),
    Product.count(),
    Product.sum('stock'),
    Product.findAll({ where: where(col('stock'), Op.lte, col('min_stock')), order: [['stock', 'ASC']], limit: 8 }),
    Delivery.count({ where: { status: 'entregue' }, distinct: true, col: 'family_id' }),
    Family.count({ where: { active: true } }),
    Delivery.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'total']], group: ['status'], raw: true }),
    Donation.findAll({ include: [{ model: Donor, as: 'donor' }], order: [['id', 'DESC']], limit: 5 }),
    Delivery.findAll({ include: [{ model: Family, as: 'family' }], order: [['id', 'DESC']], limit: 5 }),
  ]);

  const byStatus = { separada: 0, entregue: 0, cancelada: 0 };
  statusRows.forEach((r) => { byStatus[r.status] = Number(r.total); });

  return {
    stats: {
      totalDonations, donations30, unitsReceived: unitsReceived || 0, productsCount,
      stockUnits: stockUnits || 0, familiesServed, activeFamilies, byStatus,
    },
    lowStock, recentDonations, recentDeliveries,
  };
}

exports.getStats = getStats;
exports.index = asyncHandler(async (req, res) => {
  res.render('dashboard', { title: 'Dashboard', ...(await getStats()) });
});
