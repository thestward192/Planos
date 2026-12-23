/** Explica por qué el número no quedó como se escribió. */
export function MensajeCampo({ texto }: { texto: string }) {
  return (
    <p role="status" className={texto ? 'pb-3 text-minimo text-aviso' : 'sr-only'}>
      {texto}
    </p>
  );
}
