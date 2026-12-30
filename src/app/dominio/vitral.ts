import { CATEGORIAS, Categoria } from './tipos';

/** Máximo de objetivos por categoría: con más, los vidrios quedan muy finos. */
export const MAX_OBJETIVOS_POR_CATEGORIA = 8;

/** Vidrios por anillo (de adentro hacia afuera) según cuántos objetivos comparten el pétalo. */
function vidriosPorAnillo(objetivosEnCategoria: number): readonly number[] {
  if (objetivosEnCategoria <= 1) return [2, 3, 4, 3];
  if (objetivosEnCategoria === 2) return [1, 2, 3, 2];
  if (objetivosEnCategoria === 3) return [1, 1, 2, 2];
  return [1, 1, 1, 2];
}

/** Con muchos objetivos, una línea gruesa taparía la punta de los vidrios junto al centro. */
function grosorEntreObjetivos(objetivosEnCategoria: number): number {
  return objetivosEnCategoria > 4 ? 3 : 4;
}

const RADIOS = [25, 52, 84, 116, 136] as const;
const CENTRO = 160;
export const VIEWBOX = '0 0 320 320';

const PALIDOS = ['var(--vidrio-apagado-1)', 'var(--vidrio-apagado-2)', 'var(--vidrio-apagado-3)'];

export interface ObjetivoEnVitral {
  id: string;
  categoria: Categoria;
  /** De 0 a 1. */
  progreso: number;
}

export interface Vidrio {
  /** Estable entre renders: usalo en el `track` del @for. */
  clave: string;
  objetivoId: string | null;
  d: string;
  relleno: string;
  encendido: boolean;
}

export interface Plomo {
  clave: string;
  d: string;
  grosor: number;
}

export interface Vitral {
  vidrios: Vidrio[];
  plomos: Plomo[];
  encendidos: number;
  total: number;
  completo: boolean;
}

export function vidriosPorObjetivo(objetivosEnCategoria: number): number {
  return vidriosPorAnillo(objetivosEnCategoria).reduce((a, b) => a + b, 0);
}

/** El primer avance ya enciende un vidrio; el último se enciende solo al cumplir. */
export function vidriosEncendidos(progreso: number, cantidad: number): number {
  if (progreso >= 1) return cantidad;
  if (progreso <= 0) return 0;
  return Math.min(cantidad - 1, Math.max(1, Math.ceil(cantidad * progreso - 1e-6)));
}

function punto(radio: number, grados: number): string {
  const t = ((grados - 90) * Math.PI) / 180;
  return `${(CENTRO + radio * Math.cos(t)).toFixed(2)} ${(CENTRO + radio * Math.sin(t)).toFixed(2)}`;
}

export function construirVitral(objetivos: readonly ObjetivoEnVitral[]): Vitral {
  const vidrios: Vidrio[] = [];
  const plomos: Plomo[] = [];
  const anchoPetalo = 360 / CATEGORIAS.length;
  let encendidos = 0;
  let total = 0;

  CATEGORIAS.forEach((categoria, s) => {
    const propios = objetivos.filter((o) => o.categoria === categoria);
    if (propios.length > MAX_OBJETIVOS_POR_CATEGORIA) {
      throw new Error(`"${categoria}" admite hasta ${MAX_OBJETIVOS_POR_CATEGORIA} objetivos`);
    }
    // Una categoría vacía igual dibuja su pétalo, apagado y sin sumar al total.
    const tramos: (ObjetivoEnVitral | null)[] = propios.length > 0 ? propios : [null];
    const anillos = vidriosPorAnillo(propios.length);
    const ancho = anchoPetalo / tramos.length;
    const cantidad = vidriosPorObjetivo(propios.length);

    tramos.forEach((objetivo, g) => {
      const desde = s * anchoPetalo + g * ancho;
      const prendidos = objetivo ? vidriosEncendidos(objetivo.progreso, cantidad) : 0;
      if (objetivo) {
        total += cantidad;
        encendidos += prendidos;
      }
      let k = 0;
      anillos.forEach((n, anillo) => {
        const [r0, r1] = [RADIOS[anillo], RADIOS[anillo + 1]];
        const paso = ancho / n;
        for (let i = 0; i < n; i++, k++) {
          const a0 = desde + i * paso;
          const a1 = a0 + paso;
          // El anillo de afuera usa un arco más cerrado: da el borde festoneado.
          const arco =
            anillo === 3 ? (r1 * Math.sin((paso * Math.PI) / 360) * 1.12).toFixed(2) : `${r1}`;
          const tono = (i + anillo + g) % 3;
          const encendido = k < prendidos;
          vidrios.push({
            clave: `${objetivo?.id ?? categoria}-${k}`,
            objetivoId: objetivo?.id ?? null,
            encendido,
            relleno: encendido ? `var(--vidrio-${categoria}-${tono + 1})` : PALIDOS[tono],
            d:
              `M${punto(r0, a0)} L${punto(r1, a0)} A${arco} ${arco} 0 0 1 ${punto(r1, a1)} ` +
              `L${punto(r0, a1)} A${r0} ${r0} 0 0 0 ${punto(r0, a0)} Z`,
          });
        }
      });
      plomos.push({
        clave: `${categoria}-${g}`,
        d: `M${punto(RADIOS[0], desde)} L${punto(RADIOS[4], desde)}`,
        grosor: g === 0 ? 7 : grosorEntreObjetivos(propios.length),
      });
    });
  });

  return { vidrios, plomos, encendidos, total, completo: total > 0 && encendidos === total };
}
