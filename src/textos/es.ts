/** Todos los textos visibles de la app. `nombreApp` es provisional y solo se define aquí. */
export const textos = {
  nombreApp: 'Diseñador de eventos',
  escena: {
    descripcion: 'Vista del evento',
    cargando: 'Armando el escenario…',
    error: 'No se pudo abrir el 3D. Recargá la página o probá en otro navegador.',
  },
  vistas: {
    titulo: 'Vista',
    plano: 'Plano',
    tres: '3D',
    caminar: 'Caminar',
    sentarse: 'Sentarse',
    otraSilla: 'Otra silla',
    deDia: 'Ver de día',
    deNoche: 'Ver de noche',
  },
  caminar: {
    titulo: 'Caminar',
    adelante: 'Adelante',
    atras: 'Atrás',
    izquierda: 'Izquierda',
    derecha: 'Derecha',
  },
  base: {
    avisos: 'Avisos',
    cerrar: 'Cerrar',
    deshacer: 'Deshacer',
    quitar: (que: string) => `Quitar: ${que}`,
    agregar: (que: string) => `Agregar: ${que}`,
    minimo: (medida: string) => `Lo mínimo es ${medida}`,
    maximo: (medida: string) => `Lo máximo es ${medida}`,
    noEsNumero: 'Escribí un número, por ejemplo 1,5',
    noEsEntero: 'Escribí un número entero, por ejemplo 8',
    alturaHoja: (titulo: string) => `Altura de ${titulo}`,
    alturas: { asomada: 'Asomada', media: 'Media', completa: 'Completa' },
  },
  ejemplo: {
    nombre: 'Evento de ejemplo',
    escenario: 'Escenario',
    mesa: (n: number) => `Mesa ${String(n)}`,
  },
} as const;
