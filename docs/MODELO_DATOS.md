# Modelo de datos

```ts
type Punto = { x: number; z: number };              // metros

interface Documento {
  version: 2;
  id: string;
  nombre: string;
  tipoLugar: 'lote' | 'discoteca' | 'salon' | 'teatro' | 'cine' | 'estadio' | 'blanco';
  terreno: { contorno: Punto[]; piso: string; fondo?: ImagenFondo };
  ambiente: { hora: number; entorno: string };       // hora: 0 a 24
  objetos: Record<string, Objeto>;
  orden: string[];                                   // todos los ids, también los hijos
  consecutivos: Record<string, number>;              // último número usado por serie: { 'VIP-A/M': 5 }
  camaras: { id: string; nombre: string; pos: number[]; mira: number[]; fov: number }[];
  moneda?: 'CRC' | 'USD';                            // de los precios; si falta, colones
  reglas: Reglas;                                    // ver CALCULOS.md
}

interface ImagenFondo { archivoId: string; metrosPorPixel: number; x: number; z: number; giro: number; opacidad: number }

interface Base {
  id: string;            // interno, aleatorio, nunca cambia
  codigo: string;        // visible y único: ESC-1, VIP-A, VIP-A/M5
  nombre: string;
  padre: string | null;  // un sector contiene mesas
  x: number; z: number;  // respecto al padre
  giro: number;          // grados
  bloqueado: boolean;
  oculto: boolean;
}

interface Pieza extends Base {
  clase: 'pieza';
  tipo: string;                       // clave del catálogo: 'mesa.redonda'
  medidas: Record<string, number>;
  estilo: Record<string, string>;     // tela, luces, acabado
  opciones: Record<string, boolean>;
  asientos?: { tipo: string; cantidad: number; disposicion: string };
  fijada?: boolean;                   // movida a mano: el llenado no la toca
}

interface Sector extends Base {
  clase: 'sector';
  contorno: Forma;
  color: string;
  contenido: ContenidoMesas | ContenidoButacas | ContenidoPie | null;
  precio?: { por: 'mesa' | 'puesto' | 'persona'; monto: number };
  borde?: Borde;         // se agrega en 2.1
  elevacion?: number;    // altura del piso en metros: balcón o tarima VIP. Se agrega en 2.1
}

interface Borde {
  tipo: 'cinta' | 'cordon' | 'valla' | 'baranda';
  lados: 'todos' | number[];                              // índice del lado
  entradas: { lado: number; en: number; ancho: number }[]; // en: metros desde el inicio del lado
}

type Forma =
  | { t: 'rect'; ancho: number; fondo: number }
  | { t: 'circulo'; radio: number }
  | { t: 'arco'; radioInt: number; radioExt: number; desde: number; hasta: number }
  | { t: 'libre'; puntos: Punto[] };

type Objeto = Pieza | Sector;
```

Los esquemas de `src/dominio/esquemas.ts` son la fuente; los tipos salen de ahí.

## Mesas y butacas se guardan distinto
- **Mesas** (decenas o cientos): cada una es una `Pieza` hija del sector. El llenado automático las crea y después se editan una por una. Volver a llenar reemplaza solo las que no están `fijada`. `contenido` guarda además `automatico`, `orientar` y `plantilla` (medidas, estilo, opciones y sillas de cada mesa); los tres son opcionales.
- **Butacas** (miles): **no** se guardan una por una. Se guarda la regla y las excepciones, y se generan siempre igual.

```ts
interface ContenidoMesas {
  t: 'mesas'; mesa: string;               // clave del catálogo
  patron: 'cuadricula' | 'intercalado' | 'curva';
  separacion: number; margen: number;
  cantidad: 'maxima' | number;
}
interface ContenidoPie { t: 'pie' }       // la densidad sale de reglas
interface ContenidoButacas {
  t: 'butacas'; asiento: string;
  filas: number; porFila: number | number[];
  anchoAsiento: number; fondoFila: number; elevacionFila: number;
  curva: number;                          // 0 = recta
  pasillos: { despuesDe: number; ancho: number }[];
  numeracion: {
    filas: 'letras' | 'numeros'; desde: 'izquierda' | 'derecha' | 'centro';
    primeraFila?: number; primerPuesto?: number;  // para seguir la cuenta de otro bloque. Se agregan en 4.1
  };
  excepciones: Record<string, { quitado?: true; tipo?: string }>;   // clave: "F12/B08"
}
```

## Códigos
- Mesa y silla: `VIP-A/M5/S3`. Butaca: `ESTE/F12/B08`.
- Un código no se repite. Si se borra la mesa 5, la siguiente nueva no toma su número; "Renumerar" es una acción aparte.
- Las referencias internas usan `id`, nunca `codigo`.

La parte 2 usará estos códigos para vender, por eso importan desde ahora.

## Reglas
- Todo lo que entra (archivo, nube, versión vieja) pasa por Zod. Si falla, se avisa sin borrar lo guardado.
- `migrar()` convierte versiones anteriores. La versión 1 es el JSON del prototipo (botón Datos).
- Las butacas que tapa una pieza o que quedan fuera de la forma se calculan; no van en `excepciones`, para que vuelvan al mover la pieza.
- No se guarda lo calculable: aforo, avisos, distancias ni posición de sillas.
- Borrar un sector pregunta si también se borran sus mesas o quedan sueltas.
- Copiar crea `id` y `codigo` nuevos para el objeto y todos sus hijos.
