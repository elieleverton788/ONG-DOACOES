import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, Spinner } from '../components.jsx';

export default function Login() {
  const { user, loading, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login(form.email, form.password); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="container"><div className="row justify-content-center"><div className="col-md-5 col-lg-4">
      <div className="card shadow-sm mt-5"><div className="card-body p-4">
        <h1 className="h4 mb-1">ONG Doações</h1>
        <p className="text-muted">Entre para continuar</p>
        <ErrorAlert>{error}</ErrorAlert>
        <form onSubmit={submit}>
          <div className="mb-3"><label className="form-label">E-mail</label>
            <input type="email" className="form-control" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="mb-3"><label className="form-label">Senha</label>
            <input type="password" className="form-control" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </div></div>
    </div></div></div>
  );
}
