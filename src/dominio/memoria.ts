/**
 * Guarda el resultado mientras el dato sea el mismo. Sirve para lo que se calcula del documento,
 * que nunca se modifica: cada cambio crea otro.
 */
export function recordar<D extends object, R>(calcular: (dato: D) => R): (dato: D) => R {
  const guardados = new WeakMap<D, { valor: R }>();
  return (dato) => {
    const previo = guardados.get(dato);
    if (previo) return previo.valor;
    const valor = calcular(dato);
    guardados.set(dato, { valor });
    return valor;
  };
}
