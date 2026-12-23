import { Tabs } from 'radix-ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import type { DefPieza } from '../catalogo/contrato';
import { CATALOGO } from '../catalogo/indice';
import type { Documento } from '../dominio/tipos';
import { agregarDelCatalogo, agregarEn, agregarSeccion, type TipoSeccion } from '../estado/secciones';
import { abrirEvento } from '../estado/evento';
import type { Motor } from '../motor/motor';
import { esEditable, type Vista } from '../motor/poses';
import { textos } from '../textos/es';
import { opcionesDeSeleccion } from './acciones';
import { descargar } from './archivos';
import { avisarCambio } from './avisarCambio';
import { BarraPlano } from './BarraPlano';
import { BarraSuperior } from './BarraSuperior';
import { Boton } from './base/Boton';
import { type AlturaHoja, ESTILO, HojaFija, tapaLaHoja } from './base/HojaFija';
import { MenuEnPunto } from './base/Menu';
import { Pestanas } from './base/Pestanas';
import { Escena } from './Escena';
import { MedidaEnPlano, type MedidaTocada } from './MedidaEnPlano';
import { Agregar } from './paneles/Agregar';
import { EditarLugar } from './paneles/EditarLugar';
import { EditarPieza } from './paneles/EditarPieza';
import { EditarSeccion } from './paneles/EditarSeccion';
import { EditarVarias } from './paneles/EditarVarias';
import type { Destino } from './paneles/FilaPieza';
import { Resumen } from './paneles/Resumen';
import { PreguntaEliminar } from './PreguntaEliminar';
import { PreguntaGuardado } from './PreguntaGuardado';
import { SelectorVista } from './SelectorVista';
import { useAtajos } from './useAtajos';
import { useGuardado } from './useGuardado';
import { PANTALLA_ANCHA, useMedio } from './useMedio';

const PESTANAS = (['agregar', 'editar', 'resumen'] as const).map((valor) => ({ valor, texto: textos.pestanas[valor] }));
/** Lo que tapa abajo el selector de vista, en píxeles. */
const BARRA_DE_VISTA = 72;
const PRIMER_ESCENARIO = [...CATALOGO.values()].find((def) => def.familia === 'escenarios');

/** Pantalla principal: configuración a la izquierda (o abajo en tablet) y el plano en todo lo demás. */
export default function Editor({ documento: inicial, revision }: { documento: Documento; revision: number }) {
  const [evento] = useState(() => abrirEvento(inicial));
  const { almacen, sesion } = evento;
  const [motor, setMotor] = useState<Motor | null>(null);
  const guardado = useGuardado(evento, revision, motor);
  const [vista, setVista] = useState<Vista>('tres');
  const [pestana, setPestana] = useState<string>('editar');
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [medida, setMedida] = useState<MedidaTocada | null>(null);
  const [panelVisible, setPanelVisible] = useState(true);
  const [altura, setAltura] = useState<AlturaHoja>('media');
  const ancha = useMedio(PANTALLA_ANCHA);
  const area = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const seleccion = useStore(sesion, (s) => s.seleccion);
  const documento = useStore(almacen, (s) => s.documento);
  const vacio = documento.orden.length === 0;
  const elegidos = seleccion.flatMap((id) => documento.objetos[id] ?? []);
  const unico = elegidos.length === 1 ? elegidos[0] : undefined;
  const editable = esEditable(vista);

  useAtajos(evento, editable);
  // Tocar algo en el plano muestra sus datos
  useEffect(() => sesion.subscribe((nueva, vieja) => {
    if (nueva.seleccion !== vieja.seleccion && nueva.seleccion.length > 0) setPestana('editar');
  }), [sesion]);
  /** Cambia cuando el panel muestra otra cosa. */
  const queSeVe = `${pestana}:${unico?.id ?? String(elegidos.length > 1)}`;
  const desdePanel = useRef(false);
  useEffect(() => {
    // Otro contenido: se ve desde arriba y, si se eligió en el panel, el foco del teclado sigue ahí
    panel.current?.parentElement?.scrollTo(0, 0);
    if (desdePanel.current) panel.current?.focus({ preventScroll: true });
    desdePanel.current = false;
  }, [queSeVe]);
  useEffect(() => {
    if (!motor) return;
    const ajustar = () => {
      const abajo = ancha ? 0 : tapaLaHoja(altura, area.current?.clientHeight ?? 0);
      motor.fijarMargenes({ izquierda: 0, derecha: 0, abajo: abajo + BARRA_DE_VISTA });
    };
    ajustar();
    window.addEventListener('resize', ajustar);
    return () => { window.removeEventListener('resize', ajustar); };
  }, [motor, ancha, altura]);

  const exportar = () => { descargar(documento.nombre, JSON.stringify(documento)); };
  const irA = (nueva: Vista) => {
    setVista(nueva);
    motor?.irA(nueva);
  };
  const elegir = (ids: string[]) => {
    desdePanel.current = true;
    sesion.getState().elegir(ids);
  };
  /** Desde Resumen: muestra en el plano y en el panel lo que se tocó. */
  const irAEditar = (ids: string[]) => {
    elegir(ids);
    setPestana('editar');
    if (!editable) irA('plano');
  };
  /** Selecciona la recién agregada sin salir de Agregar, para seguir poniendo más. */
  const recienAgregada = (id: string, texto: string) => {
    sesion.getState().elegir([id]);
    setPestana('agregar');
    avisarCambio(almacen, texto);
  };
  const agregar = (def: DefPieza) => {
    const { id, cabe } = agregarDelCatalogo(almacen, def, sesion.getState().dentro);
    recienAgregada(id, cabe ? textos.agregar.agregada(def.nombre) : textos.agregar.sinEspacio(def.nombre));
  };
  /** Una sección se configura apenas se crea: el panel pasa a Editar. */
  const agregarNueva = (tipo: TipoSeccion) => {
    const nombre = textos.seccion.nuevas[tipo];
    const { id, cabe } = agregarSeccion(almacen, tipo, nombre);
    elegir([id]);
    avisarCambio(almacen, cabe ? textos.agregar.agregada(nombre) : textos.agregar.sinEspacio(nombre));
  };
  const destino = useMemo((): Destino => ({
    mover: (def, e) => motor?.traer(def.tipo, e) ?? false,
    cancelar: () => { motor?.soltarTraida(); },
    soltar(def) {
      const punto = motor?.soltarTraida();
      if (!punto) return;
      const id = agregarEn(almacen, def, punto);
      sesion.getState().elegir([id]);
      setPestana('agregar');
    },
  }), [motor, almacen, sesion]);

  const pestanas = <Pestanas nombre={textos.editor.panel} opciones={PESTANAS} valor={pestana} />;
  const contenido = (
    <div ref={panel} tabIndex={-1} className="outline-none">
      <Tabs.Content value="agregar" className="grid gap-6"><Agregar alAgregar={agregar} alAgregarSeccion={agregarNueva} destino={destino} /></Tabs.Content>
      <Tabs.Content value="editar" className="grid gap-6">
        {unico?.clase === 'pieza' ? (
          <EditarPieza key={unico.id} evento={evento} documento={documento} pieza={unico} alElegir={elegir} />
        ) : unico ? (
          <EditarSeccion key={unico.id} evento={evento} documento={documento} sector={unico} alElegir={elegir} />
        ) : elegidos.length > 1 ? (
          <EditarVarias evento={evento} objetos={elegidos} alElegir={elegir} />
        ) : (
          <EditarLugar
            evento={evento}
            alElegir={elegir}
            alAjustar={() => { if (vista !== 'plano') irA('plano'); }}
            alCambiarTerreno={() => { if (vista === 'plano') motor?.irA('plano'); }}
          />
        )}
      </Tabs.Content>
      <Tabs.Content value="resumen" className="grid gap-6">
        <Resumen evento={evento} documento={documento} alIr={irAEditar} />
      </Tabs.Content>
    </div>
  );

  return (
    <Tabs.Root value={pestana} onValueChange={setPestana} className="flex h-dvh flex-col overflow-hidden">
      <BarraSuperior
        almacen={almacen}
        guardado={guardado}
        alExportar={exportar}
        panel={ancha ? { visible: panelVisible, alCambiar: setPanelVisible } : undefined}
      />
      <div className="flex min-h-0 grow">
        {ancha && panelVisible && (
          <aside aria-label={textos.editor.panel} className="flex w-[340px] shrink-0 flex-col border-r border-linea">
            <div className="p-4">{pestanas}</div>
            <div className="min-h-0 grow overflow-y-auto overscroll-contain px-4 pt-1 pb-6">{contenido}</div>
          </aside>
        )}
        <main ref={area} className="relative min-w-0 grow overflow-hidden">
          <Escena evento={evento} alAbrir={setMotor} alMenu={setMenu} alMedida={setMedida} />
          {medida && <MedidaEnPlano almacen={almacen} {...medida} alCerrar={() => { setMedida(null); }} />}
          {motor && editable && <BarraPlano sesion={sesion} />}
          {menu && <MenuEnPunto punto={menu} opciones={opcionesDeSeleccion(evento)} alCerrar={() => { setMenu(null); }} />}
          {motor && vacio && PRIMER_ESCENARIO && (
            <div className="material absolute top-1/4 left-1/2 grid w-72 -translate-x-1/2 gap-3 rounded-2xl p-4 text-center">
              <p>{textos.editor.vacio}</p>
              <Boton tipo="principal" onClick={() => { agregar(PRIMER_ESCENARIO); }}>
                {textos.editor.agregarEscenario}
              </Boton>
            </div>
          )}
          {motor && (
            <div
              className="pointer-events-none absolute inset-x-0"
              style={{ bottom: ancha ? 16 : `calc(${ESTILO[altura]} + 16px)` }}
            >
              <SelectorVista almacen={almacen} motor={motor} vista={vista} alCambiar={irA} />
            </div>
          )}
          {!ancha && (
            <HojaFija titulo={textos.editor.panel} altura={altura} alCambiar={setAltura} cabecera={pestanas}>
              {contenido}
            </HojaFija>
          )}
        </main>
      </div>
      <PreguntaEliminar evento={evento} />
      <PreguntaGuardado guardado={guardado} alExportar={exportar} />
    </Tabs.Root>
  );
}
