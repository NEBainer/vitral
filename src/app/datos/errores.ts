import { MAX_OBJETIVOS_POR_CATEGORIA } from '../dominio/vitral';

/** Traduce un error de Supabase a algo que la persona pueda resolver. */
export function mensajeDeError(error: {
  code?: string;
  status?: number;
  message?: string;
}): string {
  // Lo lanza el trigger `limitar_objetivos` de la base.
  if (error.message === 'LIMITE_CATEGORIA') {
    return `Esa categoría ya tiene ${MAX_OBJETIVOS_POR_CATEGORIA} objetivos, que es el máximo. Elegí otra o borrá uno.`;
  }
  // RLS rechaza anotar en un objetivo que ya no existe (se borró en otro dispositivo).
  if (error.code === '42501' && error.status === 403) return 'Este objetivo ya no existe.';
  if (error.code === 'invalid_credentials') return 'El mail o la contraseña no coinciden.';
  if (error.code === 'email_not_confirmed') return 'Falta confirmar tu mail.';
  // supabase-js usa el estado 0 cuando no hubo respuesta del servidor.
  if (error.status === 0) return 'No hay conexión. Revisá internet y probá de nuevo.';
  if (error.status === 401) return 'Tu sesión venció. Volvé a ingresar.';
  if (error.status === 429) return 'Demasiados intentos. Esperá un minuto y probá de nuevo.';
  return 'Algo falló de nuestro lado. Probá de nuevo en un rato.';
}
