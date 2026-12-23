import { MathUtils } from 'three';
import { crearKit } from '../catalogo/kit/kit';
import { cuantoDeNoche } from '../dominio/ambiente';
import type { Documento } from '../dominio/tipos';
import type { AlmacenVivo } from '../estado/almacen';
import type { MedidaEditable } from '../estado/medidas';
import type { SesionViva } from '../estado/sesion';
import { crearAjustador } from './ajuste';
import { crearApuntado } from './apuntado';
import { crearBucle } from './bucle';
import { crearCamaras } from './camaras';
import { crearCapa } from './capa';
import { crearControles } from './controles';
import { crearEdicion } from './edicion';
import { crearPuntero } from './puntero';
import { crearSeguidor } from './seguidor';
import { crearCielo } from './entorno/cielo';
import { crearEntorno } from './entorno/entorno';
import { crearLuces } from './luces';
import { calcularMarcas } from './marcas';
import { crearObjetos } from './objetos';
import { type Encuadre, esEditable, type Margenes, type Vista } from './poses';
import { reducir } from './miniatura';
import { crearRender } from './render';

interface Entrada {
  almacen: AlmacenVivo;
  sesion: SesionViva;
  /** Clic derecho o toque sostenido sobre una pieza, que ya queda seleccionada. Píxeles de la ventana. */
  alMenu: (donde: { x: number; y: number }) => void;
  /** Tocaron una medida del plano, para escribirla. Píxeles de la ventana. */
  alMedida: (medida: MedidaEditable, donde: { x: number; y: number }) => void;
}

/**
 * Escena 3D y plano de un documento, dibujados dentro de `contenedor`.
 * Escucha el almacén y actualiza solo lo que cambió. Sin React.
 */
export function crearMotor(contenedor: HTMLElement, { almacen, sesion, alMenu, alMedida }: Entrada) {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'lienzo';
  const render = crearRender(lienzo);
  contenedor.append(lienzo);
  const { escena, camara } = render;

  const kit = crearKit();
  const cielo = crearCielo();
  const luces = crearLuces(escena);
  const objetos = crearObjetos(kit);
  const capa = crearCapa(contenedor);
  let doc = almacen.getState().documento;
  let entorno = crearEntorno(doc.terreno.contorno, kit);
  escena.add(cielo.malla, entorno.grupo, objetos.raiz);

  let ancho = 1;
  let alto = 1;
  let margenes: Margenes = { izquierda: 0, derecha: 0, abajo: 0 };
  let marcasViejas = true;
  let silla = 0;
  let segundos = 6;
  let noche = cuantoDeNoche(doc.ambiente.hora);

  const escenario = () => objetos.lista().find((m) => m.grupo.iluminacion);
  function encuadre(): Encuadre {
    const conSillas = objetos.lista().filter((m) => (m.def.asientos?.(m.pieza).length ?? 0) > 0);
    const montado = conSillas.find((m) => sesion.getState().seleccion.includes(m.pieza.id)) ?? conSillas[0];
    return {
      ancho, alto, margenes, caja: entorno.caja, escenario: escenario(),
      puesto: montado && { montado, indice: silla },
    };
  }
  const camaras = crearCamaras(camara, lienzo, encuadre, quieto);
  const controles = crearControles(lienzo, camara, camaras, () => ({
    caja: entorno.caja,
    montados: objetos.lista(),
  }));

  const puntero = crearPuntero(lienzo, camara);
  const terreno = () => entorno.caja;
  const alMover = () => {
    marcasViejas = true;
    render.pedirSombras();
  };
  const seguidor = crearSeguidor({
    objetos, sesion, puntero, terreno, alMover,
    activa: () => esEditable(camaras.vista()) && !camaras.enTransicion(),
  });
  const ajustador = crearAjustador({ objetos, almacen, sesion, alMover });
  const apuntado = crearApuntado({ puntero, capa, camaras, objetos, sesion });
  const edicion = crearEdicion({
    lienzo, puntero, seguidor, ajustador, apuntado, camaras, objetos, almacen, sesion, terreno, alMover, alMenu, alMedida,
  });

  function actualizarMarcas() {
    marcasViejas = false;
    const { cotas, figuras, controles: puntos } = calcularMarcas({
      contorno: doc.terreno.contorno,
      montados: objetos.lista(),
      muestra: objetos.muestra(),
      secciones: objetos.secciones(),
      sesion: sesion.getState(),
      vivo: ajustador.vivo(),
      ayudas: seguidor.ayudas(),
      recuadro: edicion.recuadro(),
    });
    capa.ponerCotas(cotas);
    capa.ponerFiguras(figuras);
    capa.ponerControles(puntos);
  }

  function sincronizar(nuevo: Documento) {
    edicion.cancelar();
    if (nuevo.terreno.contorno !== doc.terreno.contorno) {
      escena.remove(entorno.grupo);
      entorno.liberar();
      entorno = crearEntorno(nuevo.terreno.contorno, kit);
      escena.add(entorno.grupo);
    }
    doc = nuevo;
    objetos.sincronizar(nuevo);
    luces.ajustarTerreno(entorno.caja);
    luces.seguirEscenario(escenario());
    marcasViejas = true;
    render.pedirSombras();
  }

  function cuadro(dt: number) {
    if (marcasViejas) actualizarMarcas();
    if (!quieto) segundos += dt;
    if (camaras.enTransicion()) render.pedirSombras();
    controles.actualizar(dt);
    camaras.actualizar(dt);
    const plano = camaras.plano();
    noche += (cuantoDeNoche(doc.ambiente.hora) - noche) * (quieto ? 1 : Math.min(1, dt * 4));

    const encendido = noche * 0.92 + 0.08;
    const montados = objetos.lista();
    for (const { grupo } of montados) {
      grupo.animar?.(segundos, encendido);
      grupo.verHaces?.(noche > 0.03 && plano < 0.3);
    }
    // En el plano las piezas se aplanan; al pasar a 3D crecen desde el piso
    objetos.raiz.scale.y = MathUtils.lerp(1, 0.05, plano);

    objetos.actualizar(plano, camara.position);

    cielo.ponerNoche(noche);
    cielo.malla.position.copy(camara.position).setY(0);
    entorno.actualizar(noche, plano);
    render.neblina.density = 0.007 * (1 - plano);
    luces.colorDeNeblina(render.neblina.color, noche);
    luces.ponerVelas(montados, camara.position);
    luces.actualizar({ noche, plano, segundos, quieto });
    render.brillo.strength = MathUtils.lerp(0.05, 0.42, noche) * (1 - 0.8 * plano);
    render.renderer.toneMappingExposure = MathUtils.lerp(0.8, 1.12, noche);
    capa.actualizar(camara, ancho, alto, plano, esEditable(camaras.vista()));
    render.dibujar(dt);
  }

  function medir() {
    ancho = Math.max(1, contenedor.clientWidth);
    alto = Math.max(1, contenedor.clientHeight);
    render.medir(ancho, alto);
    // Al caminar o estar sentado se conserva el lugar; el plano y el 3D se vuelven a encuadrar
    if (esEditable(camaras.vista())) camaras.irA(camaras.vista(), true);
  }

  sincronizar(doc);
  medir();
  const tamanos = new ResizeObserver(() => {
    if (contenedor.clientWidth !== ancho || contenedor.clientHeight !== alto) medir();
  });
  tamanos.observe(contenedor);
  const dejarDeEscuchar = almacen.subscribe((nuevo, viejo) => {
    if (nuevo.documento !== viejo.documento) sincronizar(nuevo.documento);
  });
  const dejarDeElegir = sesion.subscribe((nueva, vieja) => {
    marcasViejas = true;
    if (nueva.seleccion !== vieja.seleccion) silla = 0;
  });
  const bucle = crearBucle(cuadro, render.bajarResolucion);

  return {
    iniciar: bucle.iniciar,
    detener: bucle.detener,
    /** Dibuja un solo cuadro. Para capturas y pruebas, con el bucle detenido. */
    cuadro,
    vista: camaras.vista,
    irA(vista: Vista, deUnaVez = false) {
      controles.soltarTodo();
      edicion.cancelar();
      camaras.irA(vista, deUnaVez);
    },
    /** Pasa al siguiente puesto de la mesa. */
    otraSilla() {
      silla += 1;
      camaras.irA('sentarse');
    },
    /** Arrastrar desde el catálogo hasta el plano. */
    traer: seguidor.traer,
    soltarTraida: seguidor.soltarTraida,
    fijarMargenes(nuevos: Margenes) {
      margenes = nuevos;
      // Al caminar o estar sentado, abrir un panel no saca a la persona de su lugar
      if (esEditable(camaras.vista())) camaras.irA(camaras.vista(), true);
    },
    caminarHacia: controles.caminarHacia,
    /**
     * Imagen pequeña para la lista de proyectos. Al salir, `completa` pasa al 3D con todo en cuadro;
     * si no, toma lo que se está viendo para no mover la cámara.
     */
    miniatura(completa: boolean): string {
      if (completa) {
        margenes = { izquierda: 0, derecha: 0, abajo: 0 };
        camaras.irA('tres', true);
      }
      // Con tiempo cero la cámara no llega a su lugar
      cuadro(completa ? 0.05 : 0);
      return reducir(lienzo);
    },
    /** Datos para pruebas y rendimiento. */
    informe: () => ({
      construidas: objetos.construidas(),
      camara: camara.position.toArray(),
      memoria: { ...render.renderer.info.memory },
    }),
    contarLlamadas() {
      const { info } = render.renderer;
      info.autoReset = false;
      info.reset();
      cuadro(0);
      const { calls } = info.render;
      info.autoReset = true;
      return calls;
    },
    liberar() {
      bucle.detener();
      dejarDeEscuchar();
      dejarDeElegir();
      edicion.liberar();
      tamanos.disconnect();
      controles.liberar();
      camaras.liberar();
      capa.liberar();
      objetos.liberar();
      entorno.liberar();
      cielo.liberar();
      luces.liberar();
      kit.liberar();
      render.liberar();
      lienzo.remove();
    },
  };
}

export type Motor = ReturnType<typeof crearMotor>;
