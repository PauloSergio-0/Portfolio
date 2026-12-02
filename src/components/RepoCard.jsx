import { analytics, formatDate, langColor, timeAgo } from '../lib/format.js';
import { ArrowIcon, ForkIcon, GlobeIcon, StarIcon } from './Icons.jsx';

function summary(repo) {
  if (repo.description) return repo.description;
  if (repo.excerpt) return repo.excerpt;
  const lang = repo.language !== 'Outros' ? ` em ${repo.language}` : '';
  const libs = repo.libraries.length ? `, utilizando ${repo.libraries.slice(0, 3).join(', ')}` : '';
  return `Projeto de estudo e prática${lang}${libs}. Abra o repositório para ver o código completo.`;
}

export function RepoCard({ repo, featured, onTagClick, style }) {
  const color = langColor(repo.language);
  const track = () => analytics('abrir_repositorio', { event_category: 'projeto', event_label: repo.name });

  return (
    <article className={`card glass ${featured ? 'featured' : ''}`} style={{ '--lang': color, ...style }}>
      <header className="card-meta">
        <time dateTime={repo.updatedAt} title={formatDate(repo.updatedAt)}>
          {featured ? 'Atualizado recentemente · ' : ''}
          {timeAgo(repo.updatedAt)}
        </time>
        <span className="card-stats">
          {repo.stars > 0 && (
            <span title="Estrelas">
              <StarIcon /> {repo.stars}
            </span>
          )}
          {repo.forks > 0 && (
            <span title="Forks">
              <ForkIcon /> {repo.forks}
            </span>
          )}
        </span>
      </header>

      <h2 className="card-title">
        <a href={repo.url} target="_blank" rel="noreferrer" onClick={track}>
          {repo.title}
          <ArrowIcon className="card-arrow" />
        </a>
      </h2>

      <p className="card-text">{summary(repo)}</p>

      <footer className="card-tags">
        <button className="tag tag-lang" onClick={() => onTagClick('language', repo.language)}>
          <span className="dot" style={{ background: color }} />
          {repo.language}
        </button>
        {repo.libraries.map((lib) => (
          <button key={lib} className="tag" onClick={() => onTagClick('library', lib)}>
            {lib}
          </button>
        ))}
        {repo.homepage && (
          <a className="tag tag-link" href={repo.homepage} target="_blank" rel="noreferrer">
            <GlobeIcon /> Demo
          </a>
        )}
      </footer>
    </article>
  );
}
