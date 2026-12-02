import { useMemo, useState } from 'react';
import { config } from './config.js';
import { useGithubData } from './hooks/useGithubData.js';
import { useTheme } from './hooks/useTheme.js';
import { analytics } from './lib/format.js';
import { Profile } from './components/Profile.jsx';
import { Filters } from './components/Filters.jsx';
import { RepoCard } from './components/RepoCard.jsx';
import { StatusBar } from './components/StatusBar.jsx';
import { GithubIcon, MoonIcon, SunIcon } from './components/Icons.jsx';

const INITIAL_FILTERS = { query: '', language: null, library: null, sort: 'updated' };

/** Conta ocorrências e ordena por frequência → [[nome, qtd], ...] */
function countBy(repos, pick) {
  const map = new Map();
  repos.forEach((r) => [].concat(pick(r)).forEach((k) => map.set(k, (map.get(k) || 0) + 1)));
  return [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const matchesQuery = (r, q) =>
  !q ||
  [r.name, r.title, r.description, r.excerpt, r.language, ...r.libraries, ...r.topics]
    .join(' ')
    .toLowerCase()
    .includes(q);

export default function App() {
  const { theme, toggle } = useTheme();
  const { profile, repos, source, loading, error, fetchedAt, refresh } = useGithubData();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const q = filters.query.trim().toLowerCase();
  const byLang = (r) => !filters.language || r.language === filters.language;
  const byLib = (r) => !filters.library || r.libraries.includes(filters.library);

  // Contagens "facetadas": cada grupo reflete os filtros dos outros grupos
  const languages = useMemo(
    () => countBy(repos.filter((r) => byLib(r) && matchesQuery(r, q)), (r) => r.language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repos, filters.library, q],
  );
  const libraries = useMemo(
    () => countBy(repos.filter((r) => byLang(r) && matchesQuery(r, q)), (r) => r.libraries),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repos, filters.language, q],
  );

  const visible = useMemo(() => {
    const list = repos.filter((r) => byLang(r) && byLib(r) && matchesQuery(r, q));
    if (filters.sort === 'stars') return [...list].sort((a, b) => b.stars - a.stars);
    if (filters.sort === 'name') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repos, filters, q]);

  const onTagClick = (key, value) => {
    setFilters((f) => ({ ...f, [key]: f[key] === value ? null : value }));
    analytics('filtro_tag', { event_category: 'filtro', event_label: `${key}:${value}` });
    document.getElementById('projetos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasFilters = filters.query || filters.language || filters.library;

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>

      <nav className="topbar glass">
        <a className="brand" href="#">
          {config.name.split(' ')[0]}
          <span>.dev</span>
        </a>
        <StatusBar source={source} loading={loading} error={error} fetchedAt={fetchedAt} onRefresh={refresh} />
        <button className="icon-btn" onClick={toggle} aria-label={`Ativar modo ${theme === 'dark' ? 'claro' : 'escuro'}`}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </nav>

      <main className="container">
        <Profile profile={profile} repoCount={repos.length} />

        <div id="projetos" className="section-head">
          <h2>Projetos</h2>
          <p>
            {visible.length} de {repos.length} publicações
            {hasFilters && (
              <button className="link-btn" onClick={() => setFilters(INITIAL_FILTERS)}>
                Limpar filtros
              </button>
            )}
          </p>
        </div>

        <Filters languages={languages} libraries={libraries} filters={filters} setFilters={setFilters} />

        {visible.length ? (
          <div className="grid">
            {visible.map((repo, i) => (
              <RepoCard
                key={repo.id}
                repo={repo}
                featured={i === 0 && !hasFilters && filters.sort === 'updated'}
                onTagClick={onTagClick}
                style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="empty glass">
            <p>Nenhum projeto encontrado com esses filtros.</p>
            <button className="btn" onClick={() => setFilters(INITIAL_FILTERS)}>
              Limpar filtros
            </button>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>
          © {new Date().getFullYear()} {config.fullName} ·{' '}
          <a href={`https://github.com/${config.githubUser}`} target="_blank" rel="noreferrer">
            <GithubIcon width={14} height={14} /> {config.githubUser}
          </a>
        </p>
      </footer>
    </>
  );
}
