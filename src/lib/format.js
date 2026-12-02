const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

export const formatDate = (iso) => dateFmt.format(new Date(iso)).replace('.', '');

export function timeAgo(input) {
  const diff = (new Date(input).getTime() - Date.now()) / 1000;
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return 'agora mesmo';
}

// Cores oficiais do GitHub Linguist para as linguagens mais comuns
const LANG_COLORS = {
  Python: '#3572A5',
  Java: '#b07219',
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  HTML: '#e34c26',
  CSS: '#663399',
  'Jupyter Notebook': '#DA5B0B',
  Kotlin: '#A97BFF',
  'C#': '#178600',
  Go: '#00ADD8',
  Shell: '#89e051',
  PLpgSQL: '#336790',
};
export const langColor = (lang) => LANG_COLORS[lang] || '#8b8fa3';

export function analytics(event, params = {}) {
  if (typeof window.gtag === 'function') window.gtag('event', event, params);
}
