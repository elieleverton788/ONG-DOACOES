const { Op } = require('sequelize');
const sequelize = require('../config/database');
const models = require('../models');
const asyncHandler = require('../utils/asyncHandler');

const PER_PAGE = 15;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

module.exports = function crudController(cfg) {
  const Model = models[cfg.model];
  const refs = cfg.fields.filter((f) => f.type === 'ref');
  const multis = cfg.fields.filter((f) => f.type === 'multiref');
  const listInclude = refs.map((f) => ({ model: models[f.model], as: f.as }));
  const fullInclude = [
    ...listInclude,
    ...multis.map((f) => ({ model: models[f.model], as: f.as, through: { attributes: [] } })),
  ];

  async function loadOptions() {
    const options = {};
    for (const f of [...refs, ...multis]) {
      options[f.name] = await models[f.model].findAll({ order: [[f.orderBy || f.display, 'ASC']] });
    }
    return options;
  }

  function parse(body, isNew) {
    const data = {};
    const errors = [];
    for (const f of cfg.fields) {
      const raw = body[f.name];
      if (f.type === 'multiref') { data[f.name] = [].concat(raw || []).map(Number).filter(Boolean); continue; }
      if (f.type === 'checkbox') { data[f.name] = raw === 'on'; continue; }
      let v = typeof raw === 'string' ? raw.trim() : raw;
      if (f.type === 'password') {
        if (v) {
          if (f.minLength && v.length < f.minLength) errors.push(`${f.label} deve ter ao menos ${f.minLength} caracteres.`);
          data[f.name] = v;
        } else if (f.required && isNew) errors.push(`${f.label} é obrigatório(a).`);
        continue;
      }
      if (v === '' || v === undefined) v = null;
      if (v !== null && (f.type === 'number' || f.type === 'ref')) {
        v = Number(v);
        if (!Number.isInteger(v)) { errors.push(`${f.label} inválido(a).`); v = null; }
        else if (f.min !== undefined && v < f.min) { errors.push(`${f.label} deve ser ao menos ${f.min}.`); }
      }
      if (v !== null && f.type === 'select' && !f.options.some((o) => o.value === v)) {
        errors.push(`${f.label} inválido(a).`); v = null;
      }
      if (f.required && v === null && !errors.some((e) => e.startsWith(f.label))) errors.push(`${f.label} é obrigatório(a).`);
      data[f.name] = v;
    }
    return { data, errors };
  }

  function friendly(err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return err.errors.map((e) => {
        const f = cfg.fields.find((x) => x.name === e.path);
        return `Já existe um registro com este valor em "${f ? f.label : e.path}".`;
      });
    }
    if (err.name === 'SequelizeValidationError') return err.errors.map((e) => e.message);
    return null;
  }

  // Dados do formulário -> objeto simples para reexibir o formulário
  function toItem(data) {
    const item = { ...data };
    for (const f of multis) item[f.as] = (data[f.name] || []).map((id) => ({ id }));
    return item;
  }

  const attrsOf = (data) =>
    Object.fromEntries(Object.entries(data).filter(([k]) => Model.rawAttributes[k] && k !== 'id'));

  async function applyMulti(inst, data, t) {
    for (const f of multis) await inst[`set${cap(f.as)}`](data[f.name], { transaction: t });
  }

  const notFound = (res) => res.status(404).render('error', { status: 404, message: 'Registro não encontrado.' });

  async function renderForm(res, { item, errors = [], isNew, status = 200 }) {
    res.status(status).render('crud/form', {
      cfg, item, errors, isNew, options: await loadOptions(),
      title: `${isNew ? 'Novo' : 'Editar'} · ${cfg.singular}`,
    });
  }

  function defaults() {
    const item = {};
    for (const f of cfg.fields) if (f.default !== undefined) item[f.name] = f.default;
    return item;
  }

  return {
    list: asyncHandler(async (req, res) => {
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const q = (req.query.q || '').trim();
      const where = {};
      if (q && cfg.search) {
        const like = sequelize.getDialect() === 'postgres' ? Op.iLike : Op.like;
        where[Op.or] = cfg.search.map((c) => ({ [c]: { [like]: `%${q}%` } }));
      }
      const { rows, count } = await Model.findAndCountAll({
        where, include: listInclude, limit: PER_PAGE, offset: (page - 1) * PER_PAGE,
        order: [['id', 'DESC']], distinct: true,
      });
      res.render('crud/list', { cfg, rows, q, page, pages: Math.max(Math.ceil(count / PER_PAGE), 1), count, title: cfg.plural });
    }),

    newForm: asyncHandler(async (req, res) => renderForm(res, { item: defaults(), isNew: true })),

    create: asyncHandler(async (req, res) => {
      const { data, errors } = parse(req.body, true);
      if (!errors.length) {
        try {
          await sequelize.transaction(async (t) => {
            if (cfg.transform) await cfg.transform(data, null, req);
            const inst = await Model.create(attrsOf(data), { transaction: t });
            await applyMulti(inst, data, t);
          });
          req.flash('success', `${cfg.singular} cadastrado(a) com sucesso.`);
          return res.redirect(`/${cfg.path}`);
        } catch (err) {
          const msgs = friendly(err);
          if (!msgs) throw err;
          errors.push(...msgs);
        }
      }
      return renderForm(res, { item: toItem(data), errors, isNew: true, status: 422 });
    }),

    show: asyncHandler(async (req, res) => {
      const item = await Model.findByPk(req.params.id, { include: fullInclude });
      if (!item) return notFound(res);
      res.render('crud/show', { cfg, item, title: cfg.singular });
    }),

    editForm: asyncHandler(async (req, res) => {
      const inst = await Model.findByPk(req.params.id, { include: fullInclude });
      if (!inst) return notFound(res);
      return renderForm(res, { item: inst.get({ plain: true }), isNew: false });
    }),

    update: asyncHandler(async (req, res) => {
      const inst = await Model.findByPk(req.params.id);
      if (!inst) return notFound(res);
      const { data, errors } = parse(req.body, false);
      if (!errors.length) {
        try {
          await sequelize.transaction(async (t) => {
            if (cfg.transform) await cfg.transform(data, inst, req);
            await inst.update(attrsOf(data), { transaction: t });
            await applyMulti(inst, data, t);
          });
          req.flash('success', `${cfg.singular} atualizado(a) com sucesso.`);
          return res.redirect(`/${cfg.path}/${inst.id}`);
        } catch (err) {
          const msgs = friendly(err);
          if (!msgs) throw err;
          errors.push(...msgs);
        }
      }
      return renderForm(res, { item: { ...toItem(data), id: inst.id }, errors, isNew: false, status: 422 });
    }),

    destroy: asyncHandler(async (req, res) => {
      const inst = await Model.findByPk(req.params.id);
      if (!inst) return notFound(res);
      if (cfg.canDelete) {
        const msg = cfg.canDelete(inst, req);
        if (msg) { req.flash('danger', msg); return res.redirect(`/${cfg.path}`); }
      }
      try {
        await inst.destroy();
        req.flash('success', 'Registro excluído.');
      } catch (err) {
        if (err.name !== 'SequelizeForeignKeyConstraintError') throw err;
        req.flash('danger', 'Não é possível excluir: existem registros vinculados a este item.');
      }
      res.redirect(`/${cfg.path}`);
    }),
  };
};
