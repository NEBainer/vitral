import { DOCUMENT, Location } from '@angular/common';
import { inject } from '@angular/core';
import { NavigationError, Router } from '@angular/router';
import { Avisos } from './ui/aviso/aviso';

const CLAVE = 'vitral.recarga';
const ENTRE_RECARGAS_MS = 30_000;

/** Cada navegador lo dice distinto: Chrome y Firefox, Safari, y Safari si recibe HTML. */
const NO_BAJO_LA_PANTALLA = /dynamically imported module|importing a module script|MIME type/i;

export function queHacer(
  error: unknown,
  enLinea: boolean,
  desdeLaUltimaMs: number,
): 'nada' | 'avisar' | 'recargar' {
  if (!NO_BAJO_LA_PANTALLA.test(error instanceof Error ? error.message : String(error))) {
    return 'nada';
  }
  // Si recargar no alcanzó, insistir dejaría la app en un bucle.
  return enLinea && desdeLaUltimaMs > ENTRE_RECARGAS_MS ? 'recargar' : 'avisar';
}

/**
 * Cada pantalla se baja al abrirla, y publicar una versión borra los archivos de la anterior.
 * La app instalada puede quedar abierta días y no tiene botón de recargar: se recarga sola,
 * directo en la pantalla que se pidió.
 */
export function alFallarNavegacion({ error, url }: NavigationError): void {
  const ventana = inject(DOCUMENT).defaultView!;
  const destino = inject(Location).prepareExternalUrl(url);
  const avisos = inject(Avisos);
  const hayPantalla = inject(Router).navigated;
  const accion = queHacer(error, ventana.navigator.onLine, Date.now() - ultimaRecarga());
  if (accion === 'recargar' && anotarRecarga()) {
    ventana.location.assign(destino);
  } else if (accion === 'avisar' && hayPantalla) {
    avisos.mostrar('No se pudo abrir la pantalla. Revisá internet y probá de nuevo.');
  } else if (accion === 'avisar') {
    // Todavía no hay nada dibujado: sin este botón quedaría en blanco.
    const hacer = () => ventana.location.assign(destino);
    avisos.mostrar('No se pudo abrir la pantalla.', { texto: 'Reintentar', hacer }, true);
  }
}

function ultimaRecarga(): number {
  try {
    return Number(sessionStorage.getItem(CLAVE));
  } catch {
    return 0;
  }
}

/** Si no se puede anotar, no se recarga: no habría cómo cortar el bucle. */
function anotarRecarga(): boolean {
  try {
    sessionStorage.setItem(CLAVE, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}
