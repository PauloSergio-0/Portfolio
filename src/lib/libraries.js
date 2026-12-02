// Regras de detecção de bibliotecas/frameworks.
// Cada chave é comparada (como palavra inteira) com: nome do repo, descrição, topics,
// dependências (requirements.txt, package.json, pom.xml...) e imports do código-fonte.
// `depsOnly: true` = só conta quando aparece em dependências/imports (evita falso positivo em texto livre).
export const LIBRARY_RULES = [
  // Python
  { name: 'FastAPI', keys: ['fastapi'] },
  { name: 'Flask', keys: ['flask'] },
  { name: 'Django', keys: ['django'] },
  { name: 'Pandas', keys: ['pandas'] },
  { name: 'NumPy', keys: ['numpy'] },
  { name: 'Matplotlib', keys: ['matplotlib'] },
  { name: 'Seaborn', keys: ['seaborn'] },
  { name: 'Plotly', keys: ['plotly'] },
  { name: 'Scikit-learn', keys: ['sklearn', 'scikit learn'] },
  { name: 'SQLAlchemy', keys: ['sqlalchemy'] },
  { name: 'Pydantic', keys: ['pydantic'] },
  { name: 'Streamlit', keys: ['streamlit'] },
  { name: 'Selenium', keys: ['selenium'] },
  { name: 'PyAutoGUI', keys: ['pyautogui'] },
  { name: 'OpenPyXL', keys: ['openpyxl'] },
  { name: 'Tkinter', keys: ['tkinter', 'customtkinter'] },
  { name: 'Requests', keys: ['requests'], depsOnly: true },
  { name: 'Pytest', keys: ['pytest'], depsOnly: true },

  // Java
  { name: 'Spring Boot', keys: ['spring boot', 'springboot', 'springframework boot'] },
  { name: 'JPA / Hibernate', keys: ['hibernate', 'data jpa', 'jakarta persistence', 'javax persistence'] },
  { name: 'Lombok', keys: ['lombok'] },
  { name: 'Gson', keys: ['gson'] },
  { name: 'Jackson', keys: ['jackson'], depsOnly: true },
  { name: 'JUnit', keys: ['junit'], depsOnly: true },
  { name: 'JDBC', keys: ['java sql'], depsOnly: true },
  { name: 'Swing', keys: ['javax swing'], depsOnly: true },
  { name: 'JavaFX', keys: ['javafx'] },

  // JavaScript
  { name: 'React Native', keys: ['react native'] },
  { name: 'React', keys: ['react'] },
  { name: 'Expo', keys: ['expo'], depsOnly: true },
  { name: 'Next.js', keys: ['nextjs', 'next js'] },
  { name: 'Vue', keys: ['vue', 'vuejs'] },
  { name: 'Express', keys: ['express'], depsOnly: true },

  // Bancos / infra
  { name: 'SQLite', keys: ['sqlite', 'sqlite3', 'sqllite'] },
  { name: 'PostgreSQL', keys: ['postgresql', 'postgres', 'psycopg', 'psycopg2'] },
  { name: 'MySQL', keys: ['mysql', 'pymysql'] },
  { name: 'MongoDB', keys: ['mongodb', 'pymongo', 'mongoose'] },
  { name: 'Redis', keys: ['redis'] },
  { name: 'Docker', keys: ['docker', 'dokcer', 'dockerfile'] },
  { name: 'JWT', keys: ['jwt', 'pyjwt', 'jjwt'] },
];

const clean = (s) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

// Gera a versão "como está" e a versão com camelCase separado ("fastApi" e "fast api"),
// para casar tanto "fastapi" quanto "spring boot" em "SpringBoot".
const normalize = (s) => {
  const str = String(s || '');
  const camel = str.replace(/([a-z])([A-Z])/g, '$1 $2');
  return camel === str ? clean(str) : `${clean(str)}|${clean(camel)}`;
};

const RULES = LIBRARY_RULES.map((r) => ({ ...r, norm: r.keys.map((k) => clean(k)) }));

/**
 * Detecta bibliotecas em uma lista de textos.
 * @param {string[]} texts - textos livres (nome, descrição, topics)
 * @param {string[]} deps - nomes de dependências / imports
 */
export function detectLibraries(texts = [], deps = []) {
  const textNorm = texts.map(normalize);
  const depNorm = deps.map(normalize);
  const found = [];
  for (const rule of RULES) {
    const pool = rule.depsOnly ? depNorm : [...textNorm, ...depNorm];
    if (pool.some((t) => rule.norm.some((k) => t.includes(k)))) found.push(rule.name);
  }
  return dedupeLibraries(found);
}

/** Remove duplicatas e tags redundantes ("React Native" já implica React). */
export function dedupeLibraries(list) {
  const set = new Set(list);
  if (set.has('React Native')) set.delete('React');
  return [...set];
}
