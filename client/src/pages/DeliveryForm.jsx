import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, todayISO, useFetch } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, ItemsEditor, PageHeader, Spinner } from '../components.jsx';

export default function DeliveryForm() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const families = useFetch('/families');
  const products = useFetch('/products');
  const [form, setForm] = useState({ family_id: '', scheduled_at: todayISO(), notes: '' });
  const [items, setItems] = useState([{ product_id: '', quantity: '' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!can('deliveries.manage')) return <Navigate to="/entregas" replace />;
  if (families.loading || products.loading) return <Spinner />;
  if (families.error || products.error) return <ErrorAlert>{families.error || products.error}</ErrorAlert>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/deliveries', { method: 'POST', body: { ...form, items } });
      navigate('/entregas');
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Nova entrega" />
      <div className="card shadow-sm"><div className="card-body">
        <ErrorAlert>{error}</ErrorAlert>
        <form onSubmit={submit}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label">Família *</label>
              <select className="form-select" required value={form.family_id} onChange={(e) => setForm({ ...form, family_id: e.target.value })}>
                <option value="">Selecione...</option>
                {families.data.filter((f) => f.active).map((f) => <option key={f.id} value={f.id}>{f.responsible_name}{f.neighborhood ? ` — ${f.neighborhood}` : ''}</option>)}
              </select></div>
            <div className="col-md-6"><label className="form-label">Data prevista *</label>
              <input type="date" className="form-control" required value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></div>
            <div className="col-12"><label className="form-label">Observações</label>
              <textarea className="form-control" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <h2 className="h5">Itens a separar</h2>
          <p className="text-muted small">Ao salvar, os itens são separados e baixados do estoque. Se a entrega for cancelada, eles voltam.</p>
          <ItemsEditor products={products.data.filter((p) => p.stock > 0)} items={items} onChange={setItems} showStock />
          <div className="mt-4 d-flex gap-2">
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Salvando...' : 'Separar itens e registrar'}</button>
            <Link className="btn btn-outline-secondary" to="/entregas">Cancelar</Link>
          </div>
        </form>
      </div></div>
    </>
  );
}
