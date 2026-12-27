const formato = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 6 });

export const formatearNumero = (n: number): string => formato.format(n);

/** Lee un número como se escribe acá: "1.500" es mil quinientos y "1,5" es uno y medio. */
export function leerNumero(texto: string): number | null {
  const t = texto.trim();
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) {
    return Number(t.replaceAll('.', '').replace(',', '.'));
  }
  return /^-?\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : null;
}
