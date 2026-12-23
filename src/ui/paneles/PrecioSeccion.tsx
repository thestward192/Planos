import { escribirDinero, escribirNumero } from '../../dominio/numeros';
import type { Documento, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { resumenDe } from '../../estado/resumen';
import { cobrosDe } from '../../estado/secciones';
import { textos } from '../../textos/es';
import { Dinero } from '../base/Dinero';
import { Fila, Lista } from '../base/Lista';
import { Opciones } from '../base/Opciones';

const t = textos.resumen;

/** Cuánta gente entra en la sección y cuánto se cobra. */
export function PrecioSeccion({ evento, documento, sector }: { evento: Evento; documento: Documento; sector: Sector }) {
  const { cambiarSector } = evento.almacen.getState();
  const cobros = cobrosDe(sector.contenido);
  const fila = resumenDe(documento).secciones.find((s) => s.sector.id === sector.id);
  const [primero] = cobros;
  if (!primero || !fila) return null;
  const { moneda = 'CRC' } = documento;
  const por = sector.precio?.por ?? primero;
  const monto = sector.precio?.monto ?? 0;
  return (
    <Lista titulo={t.precio}>
      <Fila etiqueta={t.caben} valor={escribirNumero(fila.sillas + fila.dePie, 0)} />
      {fila.area !== undefined && <Fila etiqueta={t.areaLibre} valor={`${escribirNumero(fila.area, 1)} m²`} />}
      {cobros.length > 1 && (
        <Opciones
          etiqueta={t.cobrar}
          opciones={cobros.map((valor) => ({ valor, texto: t.por[valor] }))}
          valor={por}
          alCambiar={(valor) => {
            const elegido = cobros.find((c) => c === valor);
            if (elegido) cambiarSector(sector.id, { precio: { por: elegido, monto } });
          }}
        />
      )}
      <Dinero
        etiqueta={t.monto[por]}
        valor={monto}
        moneda={moneda}
        alCambiar={(nuevo) => { cambiarSector(sector.id, { precio: { por, monto: nuevo } }); }}
      />
      {monto > 0 && <Fila etiqueta={t.ingresoTotal} valor={escribirDinero(fila.ingreso, moneda)} />}
    </Lista>
  );
}
