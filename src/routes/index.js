const express = require('express');
const { resources } = require('../config/resources');
const crudRouter = require('./crudRouter');
const auth = require('../controllers/authController');
const dashboard = require('../controllers/dashboardController');
const donations = require('../controllers/donationController');
const deliveries = require('../controllers/deliveryController');
const { requireAuth, requirePermission } = require('../middlewares/auth');

const router = express.Router();

// Autenticação
router.get('/login', auth.loginForm);
router.post('/login', auth.login);
router.post('/logout', auth.logout);

// Tudo abaixo exige login
router.use(requireAuth);
router.get('/', dashboard.index);

// Doações (entrada de estoque)
const dView = requirePermission('donations.view');
const dManage = requirePermission('donations.manage');
router.get('/doacoes', dView, donations.list);
router.get('/doacoes/novo', dManage, donations.newForm);
router.post('/doacoes', dManage, donations.create);
router.get('/doacoes/:id(\\d+)', dView, donations.show);
router.post('/doacoes/:id(\\d+)/excluir', dManage, donations.destroy);

// Entregas (separação e saída de estoque)
const eView = requirePermission('deliveries.view');
const eManage = requirePermission('deliveries.manage');
router.get('/entregas', eView, deliveries.list);
router.get('/entregas/novo', eManage, deliveries.newForm);
router.post('/entregas', eManage, deliveries.create);
router.get('/entregas/:id(\\d+)', eView, deliveries.show);
router.post('/entregas/:id(\\d+)/status', eManage, deliveries.changeStatus);
router.post('/entregas/:id(\\d+)/excluir', eManage, deliveries.destroy);

// CRUDs genéricos
for (const cfg of resources) router.use(`/${cfg.path}`, crudRouter(cfg));

module.exports = router;
