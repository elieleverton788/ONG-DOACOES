// Confirmação antes de enviar formulários com data-confirm
document.addEventListener('submit', (e) => {
  const msg = e.target.dataset && e.target.dataset.confirm;
  if (msg && !window.confirm(msg)) e.preventDefault();
});

// Linhas dinâmicas de itens (doações e entregas)
document.addEventListener('click', (e) => {
  const container = document.getElementById('items');
  if (!container) return;

  if (e.target.closest('[data-add-item]')) {
    const last = container.querySelector('.item-row:last-child');
    const clone = last.cloneNode(true);
    clone.querySelectorAll('select, input').forEach((el) => { el.value = ''; });
    container.appendChild(clone);
  }

  const rm = e.target.closest('[data-remove-item]');
  if (rm) {
    const rows = container.querySelectorAll('.item-row');
    const row = rm.closest('.item-row');
    if (rows.length > 1) row.remove();
    else row.querySelectorAll('select, input').forEach((el) => { el.value = ''; });
  }
});
