#!/usr/bin/env node
/**
 * Gera src/data/fallback.json — a lista "pré-feita" usada quando a API do GitHub falha.
 * Também enriquece cada repositório com:
 *   - bibliotecas detectadas em requirements.txt, package.json, pom.xml, build.gradle e imports do código
 *   - um resumo (excerpt) do README, para o card parecer um post de blog
 *
 * Uso:  npm run update-repos           (sem token: ~55 requisições, limite de 60/h)
 *       GITHUB_TOKEN=xxx npm run update-repos
 * Roda diariamente via .github/workflows/update-repos.yml
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../src/config.js';
import {
  githubFetch,
  fetchAllRepos,
  normalizeProfile,
  normalizeRepo,
  filterRepos,
  sortByUpdated,
} from '../src/lib/github.js';
import { detectLibraries } from '../src/lib/libraries.js';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/fallback.json');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const opts = { token };

const DEP_FILES = /(^|\/)(requirements[^/]*\.txt|pyproject\.toml|Pipfile|package\.json|pom\.xml|build\.gradle(\.kts)?)$/i;
const SRC_FILES = /\.(py|ipynb|java|jsx?|tsx?)$/i;
const IGNORED_DIRS = /(^|\/)(node_modules|venv|\.venv|env|dist|build|target|\.idea|\.vscode|__pycache__)\//;
const MAX_SRC_FILES = 25;

async function raw(fullName, branch, path) {
  const url = `https://raw.githubusercontent.com/${fullName}/${branch}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const res = await fetch(url);
  return res.ok ? res.text() : null;
}

/** Extrai nomes de dependências de arquivos de manifesto. */
function parseDeps(path, content) {
  const name = path.split('/').pop().toLowerCase();
  if (name === 'package.json') {
    try {
      const pkg = JSON.parse(content);
      return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    } catch {
      return [];
    }
  }
  if (name === 'pom.xml') {
    return [...content.matchAll(/<(?:artifactId|groupId)>([^<]+)<\//g)].map((m) => m[1]);
  }
  if (name.startsWith('build.gradle')) {
    return [...content.matchAll(/['"]([\w.-]+):([\w.-]+)(?::[\w.$-]+)?['"]/g)].flatMap((m) => [m[1], m[2]]);
  }
  // requirements*.txt, Pipfile, pyproject.toml — pega o nome do pacote no início de cada linha
  return content
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*/, '').trim())
    .map((l) => (l.match(/^["']?([A-Za-z][\w.-]*)/) || [])[1])
    .filter(Boolean);
}

/** Extrai módulos importados no código-fonte. */
function parseImports(path, content) {
  if (path.endsWith('.ipynb')) {
    try {
      content = JSON.parse(content)
        .cells.filter((c) => c.cell_type === 'code')
        .map((c) => [].concat(c.source).join(''))
        .join('\n');
    } catch {
      return [];
    }
  }
  const out = [];
  for (const m of content.matchAll(/^\s*(?:from\s+([\w.]+)\s+import|import\s+([\w.]+))/gm)) out.push(m[1] || m[2]);
  for (const m of content.matchAll(/(?:from\s+|require\()\s*['"]([^'"]+)['"]/g)) out.push(m[1]);
  return out;
}

/** Primeiro parágrafo "de verdade" do README, sem markdown. */
function extractExcerpt(md) {
  if (!md) return '';
  const text = md
    .replace(/```[\s\S]*?```/g, '\n\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  const paragraph = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find(
      (p) =>
        p.length > 50 &&
        !/^(#|\||-{3,}|>|\*\s|-\s|\d+\.\s)/.test(p) && // títulos, tabelas, listas
        /[a-zà-ú]{3,}\s+[a-zà-ú]{2,}/i.test(p),
    );
  if (!paragraph) return '';
  const clean = paragraph.replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim();
  return clean.length > 280 ? `${clean.slice(0, 277).replace(/\s+\S*$/, '')}…` : clean;
}

async function enrich(repo) {
  const branch = repo.default_branch || 'main';
  let paths = [];
  try {
    const tree = await githubFetch(`/repos/${repo.full_name}/git/trees/${branch}?recursive=1`, opts);
    paths = tree.tree.filter((t) => t.type === 'blob').map((t) => t.path);
  } catch (err) {
    // Sem árvore (limite de API / repo vazio): tenta apenas os manifestos na raiz
    paths = ['requirements.txt', 'pyproject.toml', 'package.json', 'pom.xml', 'build.gradle'];
    if (err.rateLimited) console.warn(`  ! limite de API em ${repo.name}, usando só arquivos da raiz`);
  }
  paths = paths.filter((p) => !IGNORED_DIRS.test(p));

  const depPaths = paths.filter((p) => DEP_FILES.test(p));
  const srcPaths = paths
    .filter((p) => SRC_FILES.test(p))
    .sort((a, b) => a.split('/').length - b.split('/').length)
    .slice(0, MAX_SRC_FILES);
  const readme = paths.find((p) => /^readme\.md$/i.test(p)) || 'README.md';

  const [depContents, srcContents, readmeContent] = await Promise.all([
    Promise.all(depPaths.map((p) => raw(repo.full_name, branch, p))),
    Promise.all(srcPaths.map((p) => raw(repo.full_name, branch, p))),
    raw(repo.full_name, branch, readme),
  ]);

  const deps = [
    ...depPaths.flatMap((p, i) => (depContents[i] ? parseDeps(p, depContents[i]) : [])),
    ...srcPaths.flatMap((p, i) => (srcContents[i] ? parseImports(p, srcContents[i]) : [])),
  ];
  if (paths.some((p) => /(^|\/)(dockerfile|docker-compose\.ya?ml|compose\.ya?ml)$/i.test(p))) deps.push('docker');

  return {
    libraries: detectLibraries([], deps),
    excerpt: extractExcerpt(readmeContent),
  };
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const idx = i++;
        results[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return results;
}

async function main() {
  console.log(`Buscando dados de ${config.githubUser}${token ? ' (com token)' : ' (sem token)'}...`);
  const [user, rawRepos] = await Promise.all([
    githubFetch(`/users/${config.githubUser}`, opts),
    fetchAllRepos(config.githubUser, opts),
  ]);

  const visible = filterRepos(rawRepos, config);
  const repos = await mapLimit(visible, 6, async (r) => {
    const extra = await enrich(r);
    const repo = normalizeRepo(r, extra);
    console.log(`  ✓ ${r.name.padEnd(50)} ${repo.libraries.join(', ')}`);
    return repo;
  });

  const data = {
    generatedAt: new Date().toISOString(),
    profile: normalizeProfile(user),
    repos: sortByUpdated(repos),
  };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`\n${repos.length} repositórios salvos em ${OUT}`);
}

main().catch((err) => {
  console.error('Falha ao atualizar fallback:', err.message);
  process.exit(1);
});
