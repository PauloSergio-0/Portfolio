import { useCallback, useEffect, useState } from 'react';

const MIN_CARDS = 8;
/** Abaixo dessa largura o card em destaque deixa de ocupar 2 colunas (ver styles.css). */
const FEATURED_FULL_QUERY = '(min-width: 861px)';

/**
 * Mede quantas colunas a grade tem e devolve quantos cards cabem por página,
 * sempre completando linhas inteiras (mínimo de 8 cards).
 * O card em destaque ocupa 2 colunas no desktop, por isso conta como 2 espaços
 * e a 1ª página fica com um card a menos.
 *
 * 1 coluna → 8 · 2 colunas → 8 · 3 colunas → 8 (com destaque) ou 9 (sem).
 */
export function usePageSize(hasFeatured) {
  const [grid, setGrid] = useState(null);
  const [columns, setColumns] = useState(3);
  const [featuredWide, setFeaturedWide] = useState(() => window.matchMedia(FEATURED_FULL_QUERY).matches);

  useEffect(() => {
    if (!grid) return undefined;
    const measure = () => {
      const tracks = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
      setColumns(Math.max(1, tracks));
      setFeaturedWide(window.matchMedia(FEATURED_FULL_QUERY).matches);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, [grid]);

  const sizeFor = (extraSlots) => Math.ceil((MIN_CARDS + extraSlots) / columns) * columns - extraSlots;
  const pageSize = sizeFor(0);
  // Só a 1ª página tem o card em destaque
  const firstPageSize = sizeFor(hasFeatured && featuredWide && columns >= 2 ? 1 : 0);

  // Callback ref: a grade só existe quando há resultados
  const gridRef = useCallback((el) => setGrid(el), []);

  return { gridRef, firstPageSize, pageSize };
}
