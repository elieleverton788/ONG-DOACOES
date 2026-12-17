// Serve a interface React compilada (client/dist) em /app
const path = require('path');
const fs = require('fs');
const express = require('express');

const dist = path.join(__dirname, '../../client/dist');
const router = express.Router();

router.use('/app', express.static(dist, { index: false }));
router.get(/^\/app(\/.*)?$/, (req, res) => {
  const index = path.join(dist, 'index.html');
  if (!fs.existsSync(index)) {
    return res.status(503).send('Interface React ainda não compilada. Rode "npm run build:client" ou use "npm run client:dev".');
  }
  res.sendFile(index);
});

module.exports = router;
