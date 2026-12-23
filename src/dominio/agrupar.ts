/** Junta por clave, en el orden en que aparecen. Como `Map.groupBy`, que falta en tabletas de hace pocos años. */
export function agruparPor<T, K>(cosas: Iterable<T>, clave: (cosa: T) => K): Map<K, T[]> {
  const grupos = new Map<K, T[]>();
  for (const cosa of cosas) {
    const k = clave(cosa);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(cosa);
    else grupos.set(k, [cosa]);
  }
  return grupos;
}
