class UserError extends Error {}

// Normaliza linhas { product_id, quantity }, agrupando produtos repetidos
function normalizeItems(rows) {
  const errors = [];
  const merged = new Map();
  for (const r of rows) {
    if (!r.product_id && !r.quantity) continue;
    const pid = Number(r.product_id);
    const qty = Number(r.quantity);
    if (!Number.isInteger(pid) || pid <= 0) { errors.push('Selecione o produto em todas as linhas.'); continue; }
    if (!Number.isInteger(qty) || qty <= 0) { errors.push('A quantidade deve ser um número inteiro maior que zero.'); continue; }
    merged.set(pid, (merged.get(pid) || 0) + qty);
  }
  const items = [...merged].map(([product_id, quantity]) => ({ product_id, quantity }));
  if (!items.length && !errors.length) errors.push('Adicione ao menos um item.');
  return { items, errors: [...new Set(errors)] };
}

// Lê as linhas "product_id" + "quantity" de um formulário HTML
function parseItems(body) {
  const ids = [].concat(body.product_id || []);
  const qts = [].concat(body.quantity || []);
  const rows = ids.map((id, i) => ({ product_id: id, quantity: qts[i] }));
  return { rows, ...normalizeItems(rows) };
}

module.exports = { parseItems, normalizeItems, UserError };
