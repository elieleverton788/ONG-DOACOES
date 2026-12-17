// Regras de negócio de estoque, compartilhadas pelas telas (EJS) e pela API (React)
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const { Donation, DonationItem, Donor, Product, Delivery, DeliveryItem, Family } = require('../models');
const { UserError } = require('../utils/items');

exports.createDonation = ({ userId, donor_id, received_at, notes, items }) =>
  sequelize.transaction(async (t) => {
    const found = await Product.count({ where: { id: { [Op.in]: items.map((i) => i.product_id) } }, transaction: t });
    if (found !== items.length) throw new UserError('Um dos produtos selecionados não existe mais.');
    if (donor_id && !(await Donor.findByPk(donor_id, { transaction: t }))) throw new UserError('Doador não encontrado.');

    const d = await Donation.create(
      { donor_id: donor_id || null, received_at, notes: (notes || '').trim() || null, user_id: userId },
      { transaction: t });
    for (const it of items) {
      await DonationItem.create({ donation_id: d.id, product_id: it.product_id, quantity: it.quantity }, { transaction: t });
      await Product.increment('stock', { by: it.quantity, where: { id: it.product_id }, transaction: t });
    }
    return d;
  });

// Estorna o estoque (se houver saldo suficiente) e remove a doação
exports.deleteDonation = (id) =>
  sequelize.transaction(async (t) => {
    const d = await Donation.findByPk(id, { include: [{ model: DonationItem, as: 'items' }], transaction: t });
    if (!d) throw new UserError('Doação não encontrada.');
    for (const it of d.items) {
      const p = await Product.findByPk(it.product_id, { transaction: t, lock: t.LOCK.UPDATE });
      if (p.stock < it.quantity) {
        throw new UserError(`Não é possível excluir: o estoque de "${p.name}" (${p.stock}) é menor que a quantidade doada (${it.quantity}).`);
      }
      await p.decrement('stock', { by: it.quantity, transaction: t });
    }
    await DonationItem.destroy({ where: { donation_id: d.id }, transaction: t });
    await d.destroy({ transaction: t });
  });

// Criar a entrega = separar os itens: o estoque é baixado imediatamente
exports.createDelivery = ({ userId, family_id, scheduled_at, notes, items }) =>
  sequelize.transaction(async (t) => {
    const family = await Family.findByPk(family_id, { transaction: t });
    if (!family || !family.active) throw new UserError('Família não encontrada ou inativa.');

    const products = new Map();
    for (const it of items) {
      const p = await Product.findByPk(it.product_id, { transaction: t, lock: t.LOCK.UPDATE });
      if (!p) throw new UserError('Um dos produtos selecionados não existe mais.');
      if (p.stock < it.quantity) {
        throw new UserError(`Estoque insuficiente de "${p.name}": disponível ${p.stock} ${p.unit}, solicitado ${it.quantity}.`);
      }
      products.set(p.id, p);
    }
    const d = await Delivery.create(
      { family_id: family.id, user_id: userId, scheduled_at, notes: (notes || '').trim() || null, status: 'separada' },
      { transaction: t });
    for (const it of items) {
      await DeliveryItem.create({ delivery_id: d.id, product_id: it.product_id, quantity: it.quantity }, { transaction: t });
      await products.get(it.product_id).decrement('stock', { by: it.quantity, transaction: t });
    }
    return d;
  });

// separada -> entregue | separada -> cancelada (devolve os itens ao estoque)
exports.changeDeliveryStatus = (id, next) =>
  sequelize.transaction(async (t) => {
    if (!['entregue', 'cancelada'].includes(next)) throw new UserError('Status inválido.');
    const d = await Delivery.findByPk(id, { include: [{ model: DeliveryItem, as: 'items' }], transaction: t, lock: t.LOCK.UPDATE });
    if (!d) throw new UserError('Entrega não encontrada.');
    if (d.status !== 'separada') throw new UserError('Apenas entregas "separadas" podem mudar de status.');
    if (next === 'cancelada') {
      for (const it of d.items) {
        await Product.increment('stock', { by: it.quantity, where: { id: it.product_id }, transaction: t });
      }
    }
    await d.update({ status: next, delivered_at: next === 'entregue' ? new Date() : null }, { transaction: t });
    return d;
  });

exports.deleteDelivery = (id) =>
  sequelize.transaction(async (t) => {
    const d = await Delivery.findByPk(id, { transaction: t });
    if (!d) throw new UserError('Entrega não encontrada.');
    if (d.status !== 'cancelada') throw new UserError('Cancele a entrega antes de excluí-la, para que os itens retornem ao estoque.');
    await DeliveryItem.destroy({ where: { delivery_id: d.id }, transaction: t });
    await d.destroy({ transaction: t });
  });
