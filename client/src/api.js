import { useCallback, useEffect, useState } from 'react';

let csrf = '';
export const setCsrf = (t) => { csrf = t; };

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Erro na requisição.');
    err.status = res.status;
    throw err;
  }
  return data;
}

// Busca dados de um endpoint (GET) e permite recarregar
export function useFetch(path) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      setState({ data: await api(path), loading: false, error: '' });
    } catch (e) {
      setState({ data: null, loading: false, error: e.message });
    }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export const fmtDate = (v) => {
  if (!v) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, m, d] = v.split('-'); return `${d}/${m}/${y}`; }
  return new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' });
};

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const STATUS = {
  separada: { label: 'Separada', cls: 'warning text-dark' },
  entregue: { label: 'Entregue', cls: 'success' },
  cancelada: { label: 'Cancelada', cls: 'secondary' },
};
