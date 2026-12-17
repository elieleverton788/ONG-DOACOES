import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate, STATUS, useFetch } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, PageHeader, Spinner, StatusBadge } from '../components.jsx';

export default function Deliveries() {
  const { can } = useAuth();
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(`/deliveries${status ? `?status=${status}` : ''}`);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const change = async (id, next) => {
    const msg = next === 'entregue' ? 'Confirmar que a entrega foi realizada?' : 'Cancelar a entrega? Os itens voltarão ao estoque.';
    if (!window.confirm(msg)) return;
    setBusyId(id); setActionError('');
    try { await api(`/deliveries/${id}/status`, { method: 'POST', body: { status: next } }); await reload(); }
    catch (e) { setActionError(e.message); }
    setBusyId(null);
  };

  return (
    <>
      <PageHeader title="Entregas">
        {can('deliveries.manage') && <Link className="btn btn-primary" to="/entregas/nova">+ Nova entrega</Link>}
      </PageHeader>
      <ul className="nav nav-pills mb-3">
        {[['', 'Todas'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <li className="nav-item" key={k}><button className={`nav-link ${status === k ? 'active' : ''}`} onClick={() => setStatus(k)}>{label}</button></li>
        ))}
      </ul>
      <ErrorAlert>{error || actionError}</ErrorAlert>
      {loading && !data ? <Spinner /> : data && (
        <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover mb-0">
          <thead className="table-light"><tr><th>#</th><th>Família</th><th>Data prevista</th><th>Itens</th><th>Status</th><th className="text-end">Ações</th></tr></thead>
          <tbody>
            {!data.length && <tr><td colSpan="6" className="text-center text-muted py-4">Nenhuma entrega encontrada.</td></tr>}
            {data.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td><td>{d.family.responsible_name}</td><td>{fmtDate(d.scheduled_at)}</td>
                <td>{d.items.map((i) => `${i.quantity} ${i.product.unit} de ${i.product.name}`).join('; ')}</td>
                <td><StatusBadge status={d.status} /></td>
                <td className="text-end text-nowrap">
                  {can('deliveries.manage') && d.status === 'separada' && (
                    <>
                      <button className="btn btn-sm btn-success me-1" disabled={busyId === d.id} onClick={() => change(d.id, 'entregue')}>Entregue</button>
                      <button className="btn btn-sm btn-outline-danger" disabled={busyId === d.id} onClick={() => change(d.id, 'cancelada')}>Cancelar</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody></table></div></div>
      )}
    </>
  );
}
