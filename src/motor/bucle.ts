/** Llama a `cuadro` en cada refresco de pantalla y avisa si el equipo va lento. */
export function crearBucle(cuadro: (dt: number) => void, vaLento: () => void) {
  let pedido = 0;
  let ultimo = 0;
  let suma = 0;
  let cuenta = 0;

  function paso(t: number) {
    const real = t - ultimo;
    ultimo = t;
    // Una pausa larga (pestaña oculta) no cuenta como lentitud
    if (real < 400) {
      suma += real;
      cuenta += 1;
      if (cuenta === 50) {
        if (suma / 50 > 30) vaLento();
        cuenta = suma = 0;
      }
    }
    cuadro(Math.min(0.05, real / 1000));
    pedido = requestAnimationFrame(paso);
  }

  return {
    iniciar() {
      if (pedido) return;
      ultimo = performance.now();
      pedido = requestAnimationFrame(paso);
    },
    detener() {
      cancelAnimationFrame(pedido);
      pedido = 0;
    },
  };
}
