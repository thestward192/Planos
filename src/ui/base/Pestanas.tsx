import { Tabs } from 'radix-ui';
import { Pastilla, RIEL, SEGMENTO } from './Pastilla';

interface Props {
  nombre: string;
  opciones: readonly { valor: string; texto: string }[];
  valor: string;
}

/** Barra de pestañas con el aspecto de Segmentado. Va dentro de un `Tabs.Root` de Radix. */
export function Pestanas({ nombre, opciones, valor }: Props) {
  return (
    <Tabs.List aria-label={nombre} className={RIEL}>
      <Pastilla activa={opciones.findIndex((o) => o.valor === valor)} total={opciones.length} />
      {opciones.map((o) => (
        <Tabs.Trigger key={o.valor} value={o.valor} className={`${SEGMENTO} data-[state=active]:font-semibold`}>
          {o.texto}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
