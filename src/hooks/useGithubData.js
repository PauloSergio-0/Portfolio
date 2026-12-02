import { useCallback, useEffect, useRef, useState } from 'react';
import { config } from '../config.js';
import fallback from '../data/fallback.json';
import {
  fetchAllRepos,
  filterRepos,
  githubFetch,
  normalizeProfile,
  normalizeRepo,
  sortByUpdated,
} from '../lib/github.js';

const CACHE_KEY = 'portfolio:github:v1';

// Dados enriquecidos (bibliotecas/README) do snapshot, indexados pelo nome do repo
const snapshot = new Map(fallback.repos.map((r) => [r.name, r]));

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    return cached?.repos?.length ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* armazenamento cheio ou bloqueado: segue sem cache */
  }
}

async function loadFromApi(signal) {
  const [user, raw] = await Promise.all([
    githubFetch(`/users/${config.githubUser}`, { signal }),
    fetchAllRepos(config.githubUser, { signal }),
  ]);
  const repos = filterRepos(raw, config).map((r) => normalizeRepo(r, snapshot.get(r.name)));
  return { profile: normalizeProfile(user), repos: sortByUpdated(repos), fetchedAt: Date.now() };
}

/**
 * Carrega perfil + repositórios do GitHub.
 * Ordem de prioridade: API ao vivo → cache do navegador → lista pré-gerada (fallback.json).
 * Atualiza sozinho a cada `config.refreshIntervalMs` e quando a aba volta ao foco com dados velhos.
 */
export function useGithubData() {
  const [state, setState] = useState(() => {
    const cached = readCache();
    if (cached) return { ...cached, source: 'cache', loading: false, error: null };
    return {
      profile: fallback.profile,
      repos: fallback.repos,
      fetchedAt: new Date(fallback.generatedAt).getTime(),
      source: 'fallback',
      loading: true,
      error: null,
    };
  });
  const lastFetch = useRef(state.source === 'cache' ? state.fetchedAt : 0);
  const inFlight = useRef(null);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await loadFromApi(controller.signal);
      writeCache(data);
      lastFetch.current = data.fetchedAt;
      setState({ ...data, source: 'api', loading: false, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      lastFetch.current = Date.now(); // evita martelar a API em caso de erro
      setState((s) => ({ ...s, loading: false, error: err.message || 'Falha ao conectar ao GitHub' }));
    } finally {
      if (inFlight.current === controller) inFlight.current = null;
    }
  }, []);

  useEffect(() => {
    const isStale = () => Date.now() - lastFetch.current > config.cacheTtlMs;
    if (isStale()) refresh();

    const interval = setInterval(refresh, config.refreshIntervalMs);
    const onVisible = () => document.visibilityState === 'visible' && isStale() && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      inFlight.current?.abort();
      inFlight.current = null;
    };
  }, [refresh]);

  return { ...state, refresh };
}
