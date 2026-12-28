import { inject, Injectable } from '@angular/core';
import { Borrador, medicionDe } from '../dominio/borrador';
import { Dificultad, Objetivo } from '../dominio/objetivo';
import { Categoria, Cierre, Medicion } from '../dominio/tipos';
import { mensajeDeError } from './errores';
import { SUPABASE } from './supabase';

const COLUMNAS =
  '*, avances(id, fecha, valor, nota), pasos(id, titulo, orden, hecho_en, nota)' as const;

/** Una fila de `objetivos` como la devuelve Supabase. */
interface Fila {
  id: string;
  anio: number;
  categoria: Categoria;
  titulo: string;
  por_que: string | null;
  tipo: Medicion['tipo'];
  meta: number | null;
  unidad: string | null;
  veces: number | null;
  periodo: 'semana' | 'mes' | null;
  valor_inicial: number | null;
  empieza_en: string;
  termina_en: string;
  dificultad: Dificultad | null;
  cierre: Cierre | null;
  aprendizaje: string | null;
  avances: { id: string; fecha: string; valor: number; nota: string | null }[];
  pasos: {
    id: string;
    titulo: string;
    orden: number;
    hecho_en: string | null;
    nota: string | null;
  }[];
}

/** Lee y guarda objetivos. Al leer lanza un Error con el mensaje; al guardar lo devuelve. */
@Injectable({ providedIn: 'root' })
export class DatosObjetivos {
  private readonly supabase = inject(SUPABASE);

  async traerAnio(anio: number): Promise<Objetivo[]> {
    const { data, error, status } = await this.supabase
      .from('objetivos')
      .select(COLUMNAS)
      .eq('anio', anio)
      .order('orden')
      .order('creado_en');
    if (error) throw new Error(mensajeDeError({ ...error, status }));
    return (data as Fila[]).map(aObjetivo);
  }

  /** Todos los años, para la galería. */
  async traerTodos(): Promise<Objetivo[]> {
    const { data, error, status } = await this.supabase
      .from('objetivos')
      .select(COLUMNAS)
      .order('orden')
      .order('creado_en');
    if (error) throw new Error(mensajeDeError({ ...error, status }));
    return (data as Fila[]).map(aObjetivo);
  }

  /** `null` si no existe o es de otra persona: para RLS es lo mismo. */
  async traer(id: string): Promise<Objetivo | null> {
    const { data, error, status } = await this.supabase
      .from('objetivos')
      .select(COLUMNAS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(mensajeDeError({ ...error, status }));
    return data ? aObjetivo(data as Fila) : null;
  }

  /**
   * Usa upsert con el id que ya trae el borrador: si se corta la red después de guardar y la
   * persona reintenta, se actualiza el mismo objetivo en vez de crear otro.
   */
  async crear(b: Borrador): Promise<string | null> {
    const { error, status } = await this.supabase.from('objetivos').upsert(aFila(b));
    if (error) return mensajeDeError({ ...error, status });
    const falla = await this.guardarPasos(b);
    // Un objetivo de pasos sin sus pasos no sirve: se saca lo que quedó a medias.
    if (falla) await this.supabase.from('objetivos').delete().eq('id', b.id);
    return falla;
  }

  async editar(b: Borrador): Promise<string | null> {
    const { data, error, status } = await this.supabase
      .from('objetivos')
      .update(aFila(b))
      .eq('id', b.id)
      .select('id');
    if (error) return mensajeDeError({ ...error, status });
    if (data.length === 0) return 'Este objetivo ya no existe.';
    return (await this.guardarPasos(b)) ?? (await this.borrarPasosQuitados(b));
  }

  /** Los avances y los pasos se borran solos, por el `on delete cascade` de la base. */
  async borrar(id: string): Promise<string | null> {
    const { error, status } = await this.supabase.from('objetivos').delete().eq('id', id);
    return error ? mensajeDeError({ ...error, status }) : null;
  }

  /**
   * Guarda lo que cambió entre dos versiones del objetivo. Deshacer es lo mismo al revés, y
   * repetirlo no duplica nada.
   */
  async guardarAvance(antes: Objetivo, despues: Objetivo): Promise<string | null> {
    const cambiados = despues.avances.filter((a) => {
      const previo = antes.avances.find((x) => x.id === a.id);
      return a.fecha !== previo?.fecha || a.valor !== previo.valor || a.nota !== previo.nota;
    });
    const quitados = antes.avances.filter((a) => !despues.avances.some((x) => x.id === a.id));
    const objetivo_id = despues.id;
    const consultas = [];
    if (cambiados.length > 0) {
      const filas = cambiados.map(({ id, fecha, valor, nota }) => ({
        id,
        objetivo_id,
        fecha,
        valor,
        nota,
      }));
      consultas.push(this.supabase.from('avances').upsert(filas));
    }
    if (quitados.length > 0) {
      const ids = quitados.map((a) => a.id);
      consultas.push(this.supabase.from('avances').delete().in('id', ids));
    }
    const pasos = despues.pasos
      .map((p, orden) => ({ p, orden, previo: antes.pasos.find((x) => x.id === p.id) }))
      .filter(({ p, previo }) => p.hechoEn !== previo?.hechoEn || p.nota !== previo?.nota)
      .map(({ p, orden }) => ({
        id: p.id,
        objetivo_id,
        titulo: p.titulo,
        orden,
        hecho_en: p.hechoEn,
        nota: p.nota,
      }));
    if (pasos.length > 0) consultas.push(this.supabase.from('pasos').upsert(pasos));
    for (const consulta of consultas) {
      const { error, status } = await consulta;
      if (error) return mensajeDeError({ ...error, status });
    }
    return null;
  }

  /** Con `cierre` en null guarda solo lo escrito: sirve para dejar el recorrido por la mitad. */
  async guardarCierre(
    id: string,
    cierre: Cierre | null,
    aprendizaje: string,
  ): Promise<string | null> {
    const { data, error, status } = await this.supabase
      .from('objetivos')
      .update({
        cierre,
        aprendizaje: aprendizaje.trim() || null,
        // Es un instante, no un día: acá sí va en UTC.
        cerrado_en: cierre && new Date().toISOString(),
      })
      .eq('id', id)
      .select('id');
    if (error) return mensajeDeError({ ...error, status });
    return data.length === 0 ? 'Este objetivo ya no existe.' : null;
  }

  /** Un solo pedido para todos: no puede quedar un año reabierto a medias. */
  async reabrir(ids: readonly string[]): Promise<string | null> {
    const { error, status } = await this.supabase
      .from('objetivos')
      .update({ cierre: null, cerrado_en: null })
      .in('id', ids);
    return error ? mensajeDeError({ ...error, status }) : null;
  }

  private async guardarPasos(b: Borrador): Promise<string | null> {
    const pasos = pasosDe(b);
    if (pasos.length === 0) return null;
    // No se manda `hecho_en`: así editar el texto no destilda un paso.
    const { error, status } = await this.supabase
      .from('pasos')
      .upsert(pasos.map(({ id, titulo }, orden) => ({ id, objetivo_id: b.id, titulo, orden })));
    return error ? mensajeDeError({ ...error, status }) : null;
  }

  private async borrarPasosQuitados(b: Borrador): Promise<string | null> {
    const quedan = pasosDe(b).map((p) => p.id);
    let consulta = this.supabase.from('pasos').delete().eq('objetivo_id', b.id);
    if (quedan.length > 0) consulta = consulta.not('id', 'in', `(${quedan.join(',')})`);
    const { error, status } = await consulta;
    return error ? mensajeDeError({ ...error, status }) : null;
  }
}

const pasosDe = (b: Borrador) =>
  b.tipo === 'pasos'
    ? b.pasos.map((p) => ({ id: p.id, titulo: p.titulo.trim() })).filter((p) => p.titulo)
    : [];

/** Manda siempre todas las columnas: al cambiar de tipo, las que no van quedan en null. */
function aFila(b: Borrador) {
  const m = medicionDe(b);
  const conUnidad = m.tipo === 'cantidad' || m.tipo === 'cambio';
  return {
    id: b.id,
    anio: b.anio,
    categoria: b.categoria,
    titulo: b.titulo.trim(),
    por_que: b.porQue.trim() || null,
    tipo: m.tipo,
    meta: m.tipo === 'pasos' ? null : m.meta,
    unidad: (conUnidad && b.unidad.trim()) || null,
    veces: m.tipo === 'frecuencia' ? m.veces : null,
    periodo: m.tipo === 'frecuencia' ? m.periodo : null,
    valor_inicial: m.tipo === 'cambio' ? m.inicial : null,
    empieza_en: b.empiezaEn,
    termina_en: b.terminaEn,
    dificultad: b.dificultad,
  };
}

function aMedicion(f: Fila): Medicion {
  // La restricción `medicion_completa` de la base asegura que estos valores estén.
  switch (f.tipo) {
    case 'cantidad':
      return { tipo: 'cantidad', meta: f.meta! };
    case 'frecuencia':
      return { tipo: 'frecuencia', meta: f.meta!, veces: f.veces!, periodo: f.periodo! };
    case 'cambio':
      return { tipo: 'cambio', inicial: f.valor_inicial!, meta: f.meta! };
    case 'pasos':
      return { tipo: 'pasos' };
  }
}

function aObjetivo(f: Fila): Objetivo {
  return {
    id: f.id,
    anio: f.anio,
    categoria: f.categoria,
    titulo: f.titulo,
    porQue: f.por_que ?? '',
    medicion: aMedicion(f),
    unidad: f.unidad ?? '',
    empiezaEn: f.empieza_en,
    terminaEn: f.termina_en,
    dificultad: f.dificultad,
    cierre: f.cierre,
    aprendizaje: f.aprendizaje,
    avances: f.avances,
    pasos: [...f.pasos]
      .sort((a, b) => a.orden - b.orden)
      .map((p) => ({ id: p.id, titulo: p.titulo, hechoEn: p.hecho_en, nota: p.nota })),
  };
}
