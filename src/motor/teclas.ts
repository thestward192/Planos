const FLECHAS = '[role=slider], [role=radio], [role=tab], [role=menuitem], [role=menuitemradio]';

/** La tecla es para donde está el foco: un campo, un menú, una ventana o un control que usa flechas. */
export function esDeUnControl(e: KeyboardEvent): boolean {
  if (!(e.target instanceof HTMLElement)) return false;
  return (
    e.target.isContentEditable ||
    e.target.matches('input, textarea, select') ||
    e.target.closest('[role=menu], [role=dialog]') !== null ||
    (e.key.startsWith('Arrow') && e.target.matches(FLECHAS)) ||
    (e.key === ' ' && e.target.matches('button, [role]'))
  );
}
