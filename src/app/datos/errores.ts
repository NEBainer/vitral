/** Traduce un error de Supabase a algo que la persona pueda resolver. */
export function mensajeDeError(error: { code?: string; status?: number }): string {
  if (error.code === 'invalid_credentials') return 'El mail o la contraseña no coinciden.';
  if (error.code === 'email_not_confirmed') return 'Falta confirmar tu mail.';
  // supabase-js usa el estado 0 cuando no hubo respuesta del servidor.
  if (error.status === 0) return 'No hay conexión. Revisá internet y probá de nuevo.';
  if (error.status === 429) return 'Demasiados intentos. Esperá un minuto y probá de nuevo.';
  return 'Algo falló de nuestro lado. Probá de nuevo en un rato.';
}
