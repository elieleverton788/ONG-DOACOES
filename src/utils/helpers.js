const TZ = 'America/Recife';

const fmtDate = (v) => {
  if (!v) return '—';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-');
    return `${d}/${m}/${y}`;
  }
  return new Date(v).toLocaleDateString('pt-BR', { timeZone: TZ });
};

const fmtDateTime = (v) =>
  v ? new Date(v).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }) : '—';

const deliveryStatus = {
  separada: { label: 'Separada', cls: 'warning text-dark' },
  entregue: { label: 'Entregue', cls: 'success' },
  cancelada: { label: 'Cancelada', cls: 'secondary' },
};

// Valor de um campo de CRUD formatado para exibição
function display(f, row) {
  const v = row[f.name];
  switch (f.type) {
    case 'checkbox': return v ? 'Sim' : 'Não';
    case 'date': return fmtDate(v);
    case 'select': {
      const o = (f.options || []).find((x) => x.value === v);
      return o ? o.label : (v ?? '—');
    }
    case 'ref': return row[f.as] ? row[f.as][f.display] : '—';
    case 'multiref': return (row[f.as] || []).map((x) => x[f.display]).join(', ') || '—';
    default: return v === null || v === undefined || v === '' ? '—' : v;
  }
}

module.exports = { fmtDate, fmtDateTime, deliveryStatus, display };
