const ANCHO = 480;
const ALTO = 300;

/** Recorta el centro del lienzo. Hay que llamarla justo después de dibujar: el navegador borra el lienzo después. */
export function reducir(lienzo: HTMLCanvasElement): string {
  const copia = document.createElement('canvas');
  copia.width = ANCHO;
  copia.height = ALTO;
  const escala = Math.max(ANCHO / lienzo.width, ALTO / lienzo.height);
  const [w, h] = [ANCHO / escala, ALTO / escala];
  copia.getContext('2d')?.drawImage(lienzo, (lienzo.width - w) / 2, (lienzo.height - h) / 2, w, h, 0, 0, ANCHO, ALTO);
  return copia.toDataURL('image/jpeg', 0.75);
}
