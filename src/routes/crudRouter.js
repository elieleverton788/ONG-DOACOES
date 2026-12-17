const express = require('express');
const crudController = require('../controllers/crudController');
const { requirePermission } = require('../middlewares/auth');

module.exports = (cfg) => {
  const c = crudController(cfg);
  const view = requirePermission(`${cfg.permission}.view`);
  const manage = requirePermission(`${cfg.permission}.manage`);
  const r = express.Router();
  r.get('/', view, c.list);
  r.get('/novo', manage, c.newForm);
  r.post('/', manage, c.create);
  r.get('/:id(\\d+)', view, c.show);
  r.get('/:id(\\d+)/editar', manage, c.editForm);
  r.post('/:id(\\d+)', manage, c.update);
  r.post('/:id(\\d+)/excluir', manage, c.destroy);
  return r;
};
