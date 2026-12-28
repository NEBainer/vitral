/** Ofrece un texto como archivo, sin pasar por ningún servidor. */
export function descargar(nombre: string, texto: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  // Liberarla ya mismo puede cortar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
