import { langColor } from '../lib/format.js';
import { SearchIcon } from './Icons.jsx';

function ChipGroup({ label, items, value, onChange, showDot }) {
  if (!items.length) return null;
  return (
    <div className="chip-group" role="group" aria-label={label}>
      <span className="chip-label">{label}</span>
      <div className="chips">
        <button className={`chip ${value === null ? 'active' : ''}`} onClick={() => onChange(null)}>
          Todas
        </button>
        {items.map(([name, count]) => (
          <button
            key={name}
            className={`chip ${value === name ? 'active' : ''}`}
            onClick={() => onChange(value === name ? null : name)}
            aria-pressed={value === name}
          >
            {showDot && <span className="dot" style={{ background: langColor(name) }} />}
            {name}
            <span className="chip-count">{count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Filters({ languages, libraries, filters, setFilters }) {
  const set = (key) => (val) => setFilters((f) => ({ ...f, [key]: val }));

  return (
    <section className="filters glass">
      <div className="filters-top">
        <label className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder="Buscar projetos…"
            value={filters.query}
            onChange={(e) => set('query')(e.target.value)}
          />
        </label>
        <select className="sort" value={filters.sort} onChange={(e) => set('sort')(e.target.value)} aria-label="Ordenar">
          <option value="updated">Mais recentes</option>
          <option value="stars">Mais estrelas</option>
          <option value="name">Nome (A–Z)</option>
        </select>
      </div>
      <ChipGroup label="Linguagem" items={languages} value={filters.language} onChange={set('language')} showDot />
      <ChipGroup label="Bibliotecas" items={libraries} value={filters.library} onChange={set('library')} />
    </section>
  );
}
