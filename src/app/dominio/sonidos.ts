import { Categoria } from './tipos';

export type Sonido =
  'avance' | `vidrio-${Categoria}` | 'objetivo-cumplido' | 'cierre-de-ano' | 'deshacer';

export const rutaSonido = (s: Sonido): string => `sonidos/${s}.mp3`;

/** Un solo sonido por acción: gana el logro más grande. */
export function sonidoDeAvance(datos: {
  categoria: Categoria;
  vidriosAntes: number;
  vidriosDespues: number;
  cumplido: boolean;
}): Sonido {
  if (datos.cumplido) return 'objetivo-cumplido';
  if (datos.vidriosDespues > datos.vidriosAntes) return `vidrio-${datos.categoria}`;
  return 'avance';
}
