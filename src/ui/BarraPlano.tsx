import { Magnet, SquareDashedMousePointer } from 'lucide-react';
import { useStore } from 'zustand';
import { escribirNumero } from '../dominio/numeros';
import { type Iman, IMANES, type SesionViva } from '../estado/sesion';
import { textos } from '../textos/es';
import { BotonIcono } from './base/Boton';
import { Menu } from './base/Menu';

const t = textos.plano;
const textoIman = (iman: Iman) => (iman === 0 ? t.sinIman : t.cadaMetros(escribirNumero(iman)));

/** Herramientas del plano, arriba a la derecha. */
export function BarraPlano({ sesion }: { sesion: SesionViva }) {
  const iman = useStore(sesion, (s) => s.iman);
  const varios = useStore(sesion, (s) => s.varios);
  const { ponerIman, ponerVarios } = sesion.getState();
  return (
    <div className="material absolute top-4 right-4 flex rounded-2xl p-1">
      <BotonIcono
        icono={SquareDashedMousePointer}
        nombre={t.varios}
        aria-pressed={varios}
        onClick={() => { ponerVarios(!varios); }}
      />
      <Menu
        opciones={IMANES.map((valor) => ({
          texto: textoIman(valor),
          elegida: valor === iman,
          alElegir: () => { ponerIman(valor); },
        }))}
      >
        <BotonIcono icono={Magnet} nombre={`${t.iman}: ${textoIman(iman)}`} className={iman === 0 ? 'text-texto2' : ''} />
      </Menu>
    </div>
  );
}
