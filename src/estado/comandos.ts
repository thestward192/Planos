import { ocupadosDe } from '../catalogo/ocupados';
import { type Alineacion, alinear, distribuir, unirCajas } from '../dominio/alinear';
import { aSuPadre, type Caja, cajaDe, lugarEnTerreno } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import { primerLugarLibre } from '../dominio/lugarLibre';
import { redondear } from '../dominio/numeros';
import type { Objeto, Punto } from '../dominio/tipos';
import type { AlmacenVivo, Opciones } from './almacen';
import type { SesionViva } from './sesion';

/** Lo que se hace con lo seleccionado, igual desde el teclado, el menú o el panel. Lo bloqueado no se toca. */
export function crearComandos(almacen: AlmacenVivo, sesion: SesionViva) {
  const doc = () => almacen.getState().documento;
  const elegidas = (): Objeto[] => sesion.getState().seleccion.flatMap((id) => doc().objetos[id] ?? []);
  const libres = () => elegidas().filter((o) => !o.bloqueado);

  /** Corre cada objeto en el terreno, en metros. */
  function correr(objetos: Objeto[], corrimientos: Punto[], opciones?: Opciones) {
    almacen.getState().mover(
      objetos.map(({ id }, i) => {
        const lugar = lugarEnTerreno(doc().objetos, id);
        const { x = 0, z = 0 } = corrimientos[i] ?? {};
        const punto = { x: redondear(lugar.x + x, 3), z: redondear(lugar.z + z, 3) };
        return { id, ...aSuPadre(doc().objetos, id, punto) };
      }),
      opciones,
    );
  }

  /** Las libres que ocupan espacio, con su caja. */
  function conCaja(objetos: Objeto[]): { objetos: Objeto[]; cajas: Caja[] } {
    const cajas = new Map(ocupadosDe(doc()).map((o) => [o.id, cajaDe(bordeDeHuella(o.huella, o.lugar))]));
    const con = objetos.filter((o) => cajas.has(o.id));
    return { objetos: con, cajas: con.flatMap((o) => cajas.get(o.id) ?? []) };
  }

  return {
    elegidas,
    todas() {
      sesion.getState().elegir(doc().orden.filter((id) => !doc().objetos[id]?.oculto));
    },
    mover(x: number, z: number, opciones?: Opciones) {
      const objetos = libres();
      correr(objetos, objetos.map(() => ({ x, z })), opciones);
    },
    /** Cada una gira sobre su propio centro. */
    girar(grados: number) {
      almacen.getState().mover(libres().map((o) => ({ id: o.id, giro: o.giro + grados })));
    },
    /** Copia lo seleccionado al espacio libre más cercano y selecciona las copias. */
    duplicar() {
      const { objetos, cajas } = conCaja(elegidas());
      if (objetos.length === 0) return;
      let paso: Punto | undefined;
      // Dentro de un sector las posiciones son relativas: se usa el corrimiento normal
      if (objetos.every((o) => o.padre === null)) {
        const caja = unirCajas(cajas);
        const centro = { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };
        const huella = { forma: { t: 'rect' as const, ancho: caja.maxX - caja.minX, fondo: caja.maxZ - caja.minZ } };
        const libre = primerLugarLibre(doc().terreno.contorno, ocupadosDe(doc()), huella, centro);
        if (libre) paso = { x: redondear(libre.x - centro.x, 3), z: redondear(libre.z - centro.z, 3) };
      }
      sesion.getState().elegir(almacen.getState().duplicar(objetos.map((o) => o.id), paso));
    },
    /** Devuelve lo que se borró, para el aviso. */
    eliminar(): Objeto[] {
      const objetos = libres();
      if (objetos.length > 0) almacen.getState().quitar(objetos.map((o) => o.id), 'borrar');
      return objetos;
    },
    bloquear(bloqueado: boolean) {
      const { cambiarPieza, cambiarSector, cerrarGrupo } = almacen.getState();
      for (const o of elegidas()) {
        (o.clase === 'pieza' ? cambiarPieza : cambiarSector)(o.id, { bloqueado }, { grupo: 'bloquear' });
      }
      cerrarGrupo();
    },
    alinear(modo: Alineacion) {
      const { objetos, cajas } = conCaja(libres());
      if (objetos.length > 1) correr(objetos, alinear(cajas, modo));
    },
    distribuir(eje: 'x' | 'z') {
      const { objetos, cajas } = conCaja(libres());
      correr(objetos, distribuir(cajas, eje));
    },
  };
}

export type Comandos = ReturnType<typeof crearComandos>;
