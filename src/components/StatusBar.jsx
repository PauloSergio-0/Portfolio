import { timeAgo } from '../lib/format.js';
import { RefreshIcon } from './Icons.jsx';

const LABELS = {
  api: 'Sincronizado com o GitHub',
  cache: 'Dados salvos no navegador',
  fallback: 'Lista offline',
};

export function StatusBar({ source, loading, error, fetchedAt, onRefresh }) {
  const status = loading ? 'loading' : error ? 'error' : source;
  return (
    <div className={`status status-${status}`} role="status" aria-live="polite">
      <span className="status-dot" />
      <span>
        {loading ? 'Sincronizando com o GitHub…' : LABELS[source]}
        {!loading && fetchedAt ? ` · ${timeAgo(fetchedAt)}` : ''}
        {!loading && error ? ` · ${error}` : ''}
      </span>
      <button className="status-btn" onClick={onRefresh} disabled={loading} aria-label="Atualizar agora" title="Atualizar agora">
        <RefreshIcon className={loading ? 'spin' : ''} />
      </button>
    </div>
  );
}
