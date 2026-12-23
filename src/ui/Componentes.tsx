import { Copy, Ellipsis, Lock, Moon, Star, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { Avisos } from './base/Avisos';
import { mostrarAviso } from './base/avisoActual';
import { Boton, BotonIcono } from './base/Boton';
import { Cantidad } from './base/Cantidad';
import { type AlturaHoja, HojaFija } from './base/HojaFija';
import { HojaInferior } from './base/HojaInferior';
import { Interruptor } from './base/Interruptor';
import { Fila, Lista } from './base/Lista';
import { Medida } from './base/Medida';
import { Menu, MenuContextual, type OpcionMenu } from './base/Menu';
import { Segmentado } from './base/Segmentado';
import { cambiarTema, temaGuardado } from './tema';

const TEMAS = [
  { valor: 'oscuro', texto: 'Oscuro' },
  { valor: 'claro', texto: 'Claro' },
] as const;
const PESTANAS = [
  { valor: 'agregar', texto: 'Agregar' },
  { valor: 'editar', texto: 'Editar' },
  { valor: 'resumen', texto: 'Resumen' },
] as const;

/** Página interna: muestra los componentes de src/ui/base. Sus textos son de ejemplo, no de la app. */
export default function Componentes() {
  const [tema, setTema] = useState(temaGuardado);
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]['valor']>('editar');
  const [diametro, setDiametro] = useState(1.5);
  const [giro, setGiro] = useState(0);
  const [sillas, setSillas] = useState(8);
  const [cordon, setCordon] = useState(true);
  const [bloqueada, setBloqueada] = useState(false);
  const [abierta, setAbierta] = useState(false);
  const [altura, setAltura] = useState<AlturaHoja>('media');

  const opciones: OpcionMenu[] = [
    { texto: 'Duplicar', icono: Copy, alElegir: () => { mostrarAviso('Mesa duplicada'); } },
    { texto: 'Bloquear', icono: Lock, alElegir: () => { setBloqueada(true); } },
    { texto: 'Guardar en Mis piezas', icono: Star, alElegir: () => undefined, desactivada: true },
    {
      texto: 'Eliminar',
      icono: Trash2,
      peligro: true,
      alElegir: () => { mostrarAviso('Mesa 4 eliminada', () => { mostrarAviso('Mesa 4 recuperada'); }); },
    },
  ];

  const mesa = (
    <>
      <Medida etiqueta="Diámetro" valor={diametro} min={0.6} max={3} alCambiar={setDiametro} />
      <Medida etiqueta="Giro" valor={giro} min={-180} max={180} paso={15} unidad="°" alCambiar={setGiro} />
      <Cantidad etiqueta="Sillas" valor={sillas} min={0} max={12} alCambiar={setSillas} />
    </>
  );

  return (
    <main className="mx-auto grid max-w-5xl gap-6 p-4 pb-12">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="grow text-titulo font-bold">Componentes</h2>
        <Segmentado
          nombre="Tema"
          opciones={TEMAS}
          valor={tema}
          alCambiar={(nuevo) => {
            setTema(nuevo);
            cambiarTema(nuevo);
          }}
        />
        <Menu opciones={opciones}>
          <BotonIcono icono={Ellipsis} nombre="Más opciones" />
        </Menu>
      </header>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="grid gap-6">
          <Segmentado nombre="Panel" opciones={PESTANAS} valor={pestana} alCambiar={setPestana} />
          <Lista titulo="Mesa" pie="Los avisos de aforo son una guía.">
            <Fila etiqueta="Tipo" valor="Mesa redonda" abre alTocar={() => { setAbierta(true); }} />
            {mesa}
            <Interruptor etiqueta="Cordón en el mantel" activo={cordon} alCambiar={setCordon} />
            <Interruptor etiqueta="Bloqueada" activo={bloqueada} alCambiar={setBloqueada} />
            <Interruptor etiqueta="No disponible" activo={false} alCambiar={setBloqueada} desactivado />
          </Lista>
        </div>

        <div className="grid gap-6">
          <Lista titulo="Resumen">
            <Fila icono={Users} etiqueta="Personas" valor="128" />
            <Fila icono={Moon} etiqueta="Hora" valor="9:00 p. m." />
            <Fila etiqueta="Pasillos"><span className="text-bien">Bien</span></Fila>
            <Fila etiqueta="Separación"><span className="text-aviso">Justa</span></Fila>
            <Fila etiqueta="Salidas"><span className="text-error">Falta una</span></Fila>
          </Lista>

          <div className="flex flex-wrap gap-3">
            <Boton tipo="principal" onClick={() => { setAbierta(true); }}>Abrir hoja</Boton>
            <Boton icono={Copy} onClick={() => { mostrarAviso('Mesa duplicada'); }}>Duplicar</Boton>
            <Boton tipo="peligro" icono={Trash2} onClick={opciones[3]?.alElegir}>Eliminar</Boton>
            <Boton tipo="texto">Cancelar</Boton>
            <Boton disabled>Desactivado</Boton>
          </div>

          <MenuContextual opciones={opciones}>
            <div
              tabIndex={0}
              role="group"
              aria-label="Área con menú"
              className="grid min-h-24 place-items-center rounded-xl border border-dashed border-apagado p-4 text-center text-sm text-texto2 select-none"
            >
              Clic derecho o toque sostenido
            </div>
          </MenuContextual>

          <div className="relative h-96 overflow-hidden rounded-xl border border-linea bg-apagado">
            <div className="material absolute top-4 left-1/2 -translate-x-1/2 rounded-full px-5 py-2">Material</div>
            <HojaFija
              titulo="Panel de tablet"
              altura={altura}
              alCambiar={setAltura}
              cabecera={<Segmentado nombre="Pestañas" opciones={PESTANAS} valor={pestana} alCambiar={setPestana} />}
            >
              <Lista>
                <Fila etiqueta="Nombre" valor="Mesa 4" />
                <Fila etiqueta="Sector" valor="VIP A" abre alTocar={() => { setAbierta(true); }} />
                <Fila etiqueta="Código" valor="M4" />
              </Lista>
            </HojaFija>
          </div>
        </div>
      </div>

      <HojaInferior titulo="Mesa redonda" abierta={abierta} alCerrar={() => { setAbierta(false); }}>
        <Lista>{mesa}</Lista>
      </HojaInferior>
      <Avisos />
    </main>
  );
}
