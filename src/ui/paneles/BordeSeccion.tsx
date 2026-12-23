import { Plus, Trash2 } from 'lucide-react';
import { ajustarEntrada, ENTRADA, largoDe, llevaBorde } from '../../dominio/borde';
import { ladosDeForma } from '../../dominio/forma';
import type { Borde, Entrada, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { bordeNuevo } from '../../estado/secciones';
import { textos } from '../../textos/es';
import { Boton } from '../base/Boton';
import { Interruptor } from '../base/Interruptor';
import { Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';

const t = textos.seccion;
const TIPOS = (['ninguno', 'cinta', 'cordon', 'valla', 'baranda'] as const).map((valor) => ({ valor, texto: t.bordes[valor] }));

function nombreDeLado({ contorno }: Sector, lado: number): string {
  const nombres = contorno.t === 'rect' ? t.ladosRect : contorno.t === 'arco' ? t.ladosArco : [];
  return nombres[lado] ?? t.lado(lado + 1);
}

/** Cinta, cordón, valla o baranda alrededor: en qué lados va y por dónde se entra. */
export function BordeSeccion({ evento, sector }: { evento: Evento; sector: Sector }) {
  const { cambiarSector, cerrarGrupo } = evento.almacen.getState();
  const { id, borde, contorno } = sector;
  const lados = ladosDeForma(contorno);

  const poner = (nuevo: Borde | undefined, grupo?: string) => {
    cambiarSector(id, { borde: nuevo }, grupo ? { grupo: `${id}:${grupo}` } : undefined);
  };
  const ponerEntrada = (i: number, cambios: Partial<Entrada>, grupo?: string) => {
    if (!borde) return;
    poner({ ...borde, entradas: borde.entradas.map((e, j) => (j === i ? ajustarEntrada(contorno, { ...e, ...cambios }) : e)) }, grupo);
  };
  const alternarLado = (lado: number, activo: boolean) => {
    if (!borde) return;
    const con = lados.flatMap((_, i) => ((i === lado ? activo : llevaBorde(borde, i)) ? [i] : []));
    poner({ ...borde, lados: con.length === lados.length ? 'todos' : con });
  };
  const agregarEntrada = () => {
    if (!borde) return;
    const lado = Math.max(0, lados.findIndex((_, i) => llevaBorde(borde, i) && !borde.entradas.some((e) => e.lado === i)));
    const en = largoDe(lados[lado] ?? []) / 2 - ENTRADA.base / 2;
    poner({ ...borde, entradas: [...borde.entradas, ajustarEntrada(contorno, { lado, en, ancho: ENTRADA.base })] });
  };

  return (
    <>
      <Lista titulo={t.borde} {...(contorno.t === 'libre' && borde && { pie: t.ladosPie })}>
        <Opciones
          etiqueta={t.bordeTipo}
          opciones={TIPOS}
          valor={borde?.tipo ?? 'ninguno'}
          alCambiar={(tipo) => {
            const elegido = TIPOS.find((o) => o.valor === tipo)?.valor;
            if (!elegido || elegido === 'ninguno') poner(undefined);
            else poner(borde ? { ...borde, tipo: elegido } : bordeNuevo(elegido, sector));
          }}
        />
        {borde && lados.length > 1 && lados.map((_, i) => (
          <Interruptor
            key={i}
            etiqueta={nombreDeLado(sector, i)}
            activo={llevaBorde(borde, i)}
            alCambiar={(activo) => { alternarLado(i, activo); }}
          />
        ))}
      </Lista>
      {borde?.entradas.map((entrada, i) => {
        const largo = largoDe(lados[entrada.lado] ?? []);
        const nombre = t.entrada(i + 1);
        return (
          <Lista key={i} titulo={nombre}>
            {lados.length > 1 && (
              <Opciones
                etiqueta={t.ladoDeEntrada}
                opciones={lados.map((_, l) => ({ valor: String(l), texto: nombreDeLado(sector, l) }))}
                valor={String(entrada.lado)}
                alCambiar={(l) => { ponerEntrada(i, { lado: Number(l) }); }}
              />
            )}
            <Medida
              etiqueta={t.entradaEn}
              valor={entrada.en}
              min={0}
              max={Math.max(0.01, largo - entrada.ancho)}
              paso={0.1}
              alCambiar={(en) => { ponerEntrada(i, { en }, `entrada${String(i)}`); }}
              alTerminar={cerrarGrupo}
            />
            <Medida
              etiqueta={t.entradaAncho}
              valor={entrada.ancho}
              min={ENTRADA.min}
              max={Math.max(ENTRADA.min + 0.01, Math.min(ENTRADA.max, largo))}
              paso={ENTRADA.paso}
              alCambiar={(ancho) => { ponerEntrada(i, { ancho }, `entrada${String(i)}`); }}
              alTerminar={cerrarGrupo}
            />
            <div className="grid p-2">
              <Boton
                tipo="peligro"
                icono={Trash2}
                onClick={() => { poner({ ...borde, entradas: borde.entradas.filter((_, j) => j !== i) }); }}
              >
                {textos.base.quitar(nombre)}
              </Boton>
            </div>
          </Lista>
        );
      })}
      {borde && <Boton icono={Plus} onClick={agregarEntrada}>{t.agregarEntrada}</Boton>}
    </>
  );
}
