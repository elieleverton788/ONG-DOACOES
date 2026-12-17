require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, Role, Permission, User, Category } = require('./models');
const { PERMISSION_RESOURCES } = require('./config/resources');

// Papéis iniciais. Administrador recebe todas as permissões.
const VOLUNTEER_MANAGE = ['donors', 'categories', 'products', 'donations', 'families', 'deliveries'];
const VOLUNTEER_VIEW = VOLUNTEER_MANAGE;

async function runSeed() {
  const perms = {};
  for (const [key, label] of Object.entries(PERMISSION_RESOURCES)) {
    for (const [action, verb] of [['view', 'Visualizar'], ['manage', 'Gerenciar']]) {
      const code = `${key}.${action}`;
      const [p] = await Permission.findOrCreate({ where: { code }, defaults: { description: `${verb} ${label.toLowerCase()}` } });
      perms[code] = p;
    }
  }

  const [admin] = await Role.findOrCreate({ where: { name: 'Administrador' }, defaults: { description: 'Acesso total ao sistema' } });
  await admin.setPermissions(Object.values(perms));

  const [vol] = await Role.findOrCreate({ where: { name: 'Voluntário' }, defaults: { description: 'Opera doações, estoque, famílias e entregas' } });
  await vol.setPermissions([
    ...VOLUNTEER_VIEW.map((k) => perms[`${k}.view`]),
    ...VOLUNTEER_MANAGE.map((k) => perms[`${k}.manage`]),
  ]);

  const email = (process.env.ADMIN_EMAIL || 'admin@ong.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const [, created] = await User.findOrCreate({
    where: { email },
    defaults: {
      name: process.env.ADMIN_NAME || 'Administrador',
      password_hash: await bcrypt.hash(password, 10),
      role_id: admin.id,
    },
  });
  if (created) {
    console.log(`👤 Usuário administrador criado: ${email}`);
    if (!process.env.ADMIN_PASSWORD) console.warn('⚠️  Senha padrão "admin123" em uso. Defina ADMIN_PASSWORD no .env e/ou altere a senha.');
  }

  for (const name of ['Alimentos', 'Roupas', 'Higiene e limpeza', 'Brinquedos', 'Móveis e utensílios']) {
    await Category.findOrCreate({ where: { name } });
  }
}

module.exports = runSeed;

if (require.main === module) {
  (async () => {
    try {
      await sequelize.authenticate();
      await sequelize.sync();
      await runSeed();
      console.log('✅ Seed concluído.');
      process.exit(0);
    } catch (e) {
      console.error('❌ Falha no seed:', e);
      process.exit(1);
    }
  })();
}
