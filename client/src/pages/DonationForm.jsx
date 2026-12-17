import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, todayISO, useFetch } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, ItemsEditor, PageHeader, Spinner } from '../components.jsx';

export default function DonationForm() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const donors = useFetch('/donors');
  const products = useFetch('/products');
  const [form, setForm] = useState({ donor_id: '', received_at: todayISO(), notes: '' });
  const [items, setItems] = useState([{ product_id: '', quantity: '' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!can('donations.manage')) return <Navigate to="/doacoes" replace />;
  if (donors.loading || products.loading) return <Spinner />;
  if (donors.error || products.error) return <ErrorAlert>{donors.error || products.error}</ErrorAlert>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/donations', { method: 'POST', body: { ...form, items } });
      navigate('/doacoes');
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Registrar doação" />
      <div className="card shadow-sm"><div className="card-body">
        <ErrorAlert>{error}</ErrorAlert>
        {!products.data.length && <div className="alert alert-warning">Cadastre produtos no sistema completo antes de registrar doações.</div>}
        <form onSubmit={submit}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label">Doador</label>
              <select className="form-select" value={form.donor_id} onChange={(e) => setForm({ ...form, donor_id: e.target.value })}>
                <option value="">Anônimo / não informado</option>
                {donors.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select></div>
            <div className="col-md-6"><label className="form-label">Data de recebimento *</label>
              <input type="date" className="form-control" required value={form.received_at} onChange={(e) => setForm({ ...form, received_at: e.target.value })} /></div>
            <div className="col-12"><label className="form-label">Observações</label>
              <textarea className="form-control" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <h2 className="h5">Itens recebidos</h2>
          <ItemsEditor products={products.data} items={items} onChange={setItems} />
          <div className="mt-4 d-flex gap-2">
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Salvando...' : 'Registrar e atualizar estoque'}</button>
            <Link className="btn btn-outline-secondary" to="/doacoes">Cancelar</Link>
          </div>
        </form>
      </div></div>
    </>
  );
}
