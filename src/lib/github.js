// Funções puras de acesso/normalização da API do GitHub.
// Usadas tanto pelo site (navegador) quanto pelo script scripts/update-fallback.mjs (Node).
import { detectLibraries, dedupeLibraries } from './libraries.js';

const API = 'https://api.github.com';

export class GithubError extends Error {
  constructor(message, { status, rateLimited = false } = {}) {
    super(message);
    this.status = status;
    this.rateLimited = rateLimited;
  }
}

export async function githubFetch(path, { token, signal } = {}) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { headers, signal });
  if (!res.ok) {
    const rateLimited =
      (res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0';
    throw new GithubError(
      rateLimited ? 'Limite de requisições da API do GitHub atingido' : `GitHub respondeu ${res.status}`,
      { status: res.status, rateLimited },
    );
  }
  return res.json();
}

export function normalizeProfile(u) {
  return {
    login: u.login,
    name: u.name || u.login,
    bio: u.bio || '',
    avatarUrl: u.avatar_url,
    htmlUrl: u.html_url,
    publicRepos: u.public_repos,
    followers: u.followers,
  };
}

/** "Sistema_Controle_de_Ponto---Flask" -> "Sistema Controle de Ponto — Flask" */
export function prettifyName(name) {
  return name
    .replace(/(-{2,}|_{2,})/g, ' — ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converte o objeto bruto do GitHub para o formato usado no site.
 * @param {object} r - repositório da API
 * @param {object} [extra] - dados enriquecidos do snapshot (bibliotecas, resumo do README)
 */
export function normalizeRepo(r, extra = {}) {
  const topics = r.topics || [];
  const libraries = dedupeLibraries([
    ...detectLibraries([r.name, r.description, ...topics]),
    ...(extra.libraries || []),
  ]);
  return {
    id: r.id,
    name: r.name,
    title: prettifyName(r.name),
    description: r.description || '',
    excerpt: extra.excerpt || '',
    url: r.html_url,
    homepage: r.homepage || '',
    language: r.language || extra.language || 'Outros',
    topics,
    libraries,
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    fork: !!r.fork,
    archived: !!r.archived,
    createdAt: r.created_at,
    updatedAt: r.pushed_at || r.updated_at,
  };
}

export async function fetchAllRepos(user, opts) {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await githubFetch(
      `/users/${user}/repos?per_page=100&sort=pushed&type=owner&page=${page}`,
      opts,
    );
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

export function filterRepos(repos, { excludeRepos = [], showForks = false } = {}) {
  const excluded = new Set(excludeRepos.map((n) => n.toLowerCase()));
  return repos.filter((r) => !excluded.has(r.name.toLowerCase()) && (showForks || !r.fork));
}

export function sortByUpdated(repos) {
  return [...repos].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}
