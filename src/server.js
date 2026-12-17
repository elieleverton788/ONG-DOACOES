require('dotenv').config();
const app = require('./app');
const { sequelize, Role } = require('./models');
const runSeed = require('./seed');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexão com o banco de dados estabelecida.');

    await sequelize.sync({ alter: process.env.DB_SYNC === 'alter' });
    await app.locals.sessionStore.sync();
    console.log('✅ Tabelas sincronizadas.');

    if ((await Role.count()) === 0) {
      console.log('Banco vazio: criando papéis, permissões e administrador iniciais...');
      await runSeed();
    }

    app.listen(PORT, () => console.log(`🚀 Servidor em http://localhost:${PORT}`));
  } catch (error) {
    console.error('❌ Falha ao iniciar:', error);
    process.exit(1);
  }
})();
