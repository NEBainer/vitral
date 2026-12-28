import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';
import { Borrador, borradorNuevo } from '../dominio/borrador';
import { Objetivo } from '../dominio/objetivo';
import { DatosObjetivos } from './objetivos';
import { SUPABASE } from './supabase';

type Respuesta = { status: number; cuerpo?: unknown } | 'sin red';

/** Usa el cliente real de Supabase con la red simulada: así se prueba el pedido que sale. */
function preparar(responder: (metodo: string, tabla: string) => Respuesta) {
  const pedidos: { metodo: string; tabla: string; consulta: string; cuerpo: any }[] = [];
  const red: typeof fetch = async (entrada, opciones) => {
    const url = new URL(String(entrada));
    const metodo = opciones?.method ?? 'GET';
    const tabla = url.pathname.split('/').pop()!;
    const cuerpo = opciones?.body ? JSON.parse(String(opciones.body)) : null;
    pedidos.push({ metodo, tabla, consulta: decodeURIComponent(url.search), cuerpo });
    const r = responder(metodo, tabla);
    if (r === 'sin red') throw new TypeError('Failed to fetch');
    return new Response(r.cuerpo === undefined ? null : JSON.stringify(r.cuerpo), {
      status: r.status,
    });
  };
  const cliente = createClient('http://prueba.test', 'clave', {
    global: { fetch: red },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  TestBed.configureTestingModule({ providers: [{ provide: SUPABASE, useValue: cliente }] });
  return { datos: TestBed.inject(DatosObjetivos), pedidos };
}

const borrador = (cambios: Partial<Borrador>): Borrador => ({
  ...borradorNuevo('o1', 2027, '2027-01-01'),
  categoria: 'personal',
  titulo: ' Leer 12 libros ',
  meta: '12',
  unidad: 'libros',
  ...cambios,
});

const conPasos = borrador({
  tipo: 'pasos',
  pasos: [
    { id: 'p1', titulo: 'Anotarme' },
    { id: 'p2', titulo: '  ' },
    { id: 'p3', titulo: 'Rendir' },
  ],
});

describe('datos de objetivos', () => {
  it('crea sin mandar user_id y con las columnas de otros tipos en null', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 201 }));
    expect(await datos.crear(borrador({ veces: '3' }))).toBeNull();
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].cuerpo).toMatchObject({
      id: 'o1',
      titulo: 'Leer 12 libros',
      tipo: 'cantidad',
      meta: 12,
      veces: null,
      periodo: null,
      valor_inicial: null,
    });
    expect(pedidos[0].cuerpo).not.toHaveProperty('user_id');
  });

  it('en pasos guarda los que tienen texto, en orden', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 201 }));
    expect(await datos.crear(conPasos)).toBeNull();
    expect(pedidos[1].tabla).toBe('pasos');
    expect(pedidos[1].cuerpo).toEqual([
      { id: 'p1', objetivo_id: 'o1', titulo: 'Anotarme', orden: 0 },
      { id: 'p3', objetivo_id: 'o1', titulo: 'Rendir', orden: 1 },
    ]);
  });

  it('si fallan los pasos no deja un objetivo a medias', async () => {
    const { datos, pedidos } = preparar((_m, tabla) =>
      tabla === 'pasos' ? { status: 500, cuerpo: { message: 'x' } } : { status: 201 },
    );
    expect(await datos.crear(conPasos)).toContain('Algo falló');
    expect(pedidos.at(-1)).toMatchObject({
      metodo: 'DELETE',
      tabla: 'objetivos',
      consulta: '?id=eq.o1',
    });
  });

  it('al editar borra solo los pasos que se quitaron', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 200, cuerpo: [{ id: 'o1' }] }));
    expect(await datos.editar(conPasos)).toBeNull();
    expect(pedidos.at(-1)).toMatchObject({
      metodo: 'DELETE',
      tabla: 'pasos',
      consulta: '?objetivo_id=eq.o1&id=not.in.(p1,p3)',
    });
  });

  it('avisa si el objetivo que se edita ya no existe', async () => {
    const { datos } = preparar(() => ({ status: 200, cuerpo: [] }));
    expect(await datos.editar(borrador({}))).toContain('ya no existe');
  });

  it('explica el límite de la base, la falta de red y la sesión vencida', async () => {
    let respuesta: Respuesta = {
      status: 400,
      cuerpo: { code: 'P0001', message: 'LIMITE_CATEGORIA' },
    };
    const { datos } = preparar(() => respuesta);
    expect(await datos.crear(borrador({}))).toContain('ya tiene 4 objetivos');
    respuesta = 'sin red';
    expect(await datos.borrar('o1')).toContain('No hay conexión');
    respuesta = { status: 401, cuerpo: { code: 'PGRST301', message: 'JWT expired' } };
    expect(await datos.borrar('o1')).toContain('sesión venció');
  });

  it('lee un año y ordena los pasos', async () => {
    const { datos, pedidos } = preparar(() => ({
      status: 200,
      cuerpo: [
        {
          id: 'o1',
          anio: 2027,
          categoria: 'profesional',
          titulo: 'Rendir una certificación',
          por_que: null,
          tipo: 'pasos',
          unidad: null,
          empieza_en: '2027-01-01',
          termina_en: '2027-12-31',
          avances: [],
          pasos: [
            { id: 'p2', titulo: 'Rendir', orden: 1, hecho_en: null },
            { id: 'p1', titulo: 'Anotarme', orden: 0, hecho_en: '2027-01-05' },
          ],
        },
      ],
    }));
    const [o] = await datos.traerAnio(2027);
    expect(pedidos[0].consulta).toContain('anio=eq.2027');
    expect(o.medicion).toEqual({ tipo: 'pasos' });
    expect(o.pasos.map((p) => [p.id, p.hechoEn])).toEqual([
      ['p1', '2027-01-05'],
      ['p2', null],
    ]);
  });

  it('guarda un avance con el mismo id si se reintenta, y deshacer lo borra', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 201 }));
    const antes = { id: 'o1', avances: [], pasos: [] } as unknown as Objetivo;
    const avance = { id: 'a1', fecha: '2027-03-10', valor: 1, nota: null };
    const despues = { ...antes, avances: [avance] };
    expect(await datos.guardarAvance(antes, despues)).toBeNull();
    await datos.guardarAvance(antes, despues);
    expect(pedidos.map((p) => p.cuerpo)).toEqual([
      [{ ...avance, objetivo_id: 'o1' }],
      [{ ...avance, objetivo_id: 'o1' }],
    ]);
    await datos.guardarAvance(despues, antes);
    expect(pedidos.at(-1)).toMatchObject({
      metodo: 'DELETE',
      tabla: 'avances',
      consulta: '?id=in.(a1)',
    });
  });

  it('al tildar pasos manda solo los que cambiaron', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 201 }));
    const paso = (id: string, hechoEn: string | null) => ({ id, titulo: id, hechoEn, nota: null });
    const antes = {
      id: 'o1',
      avances: [],
      pasos: [paso('p1', '2027-01-01'), paso('p2', null)],
    } as unknown as Objetivo;
    const despues = { ...antes, pasos: [antes.pasos[0], paso('p2', '2027-03-10')] };
    await datos.guardarAvance(antes, despues);
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].cuerpo).toEqual([
      {
        id: 'p2',
        objetivo_id: 'o1',
        titulo: 'p2',
        orden: 1,
        hecho_en: '2027-03-10',
        nota: null,
      },
    ]);
  });

  it('al corregir un avance manda solo ese', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 201 }));
    const avance = (id: string, valor: number) => ({ id, fecha: '2027-03-10', valor, nota: null });
    const antes = {
      id: 'o1',
      avances: [avance('a1', 1), avance('a2', 1)],
      pasos: [],
    } as unknown as Objetivo;
    await datos.guardarAvance(antes, { ...antes, avances: [avance('a1', 3), antes.avances[1]] });
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].cuerpo).toEqual([{ ...avance('a1', 3), objetivo_id: 'o1' }]);
  });

  it('cierra con su fecha, y sin elegir guarda solo lo escrito', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 200, cuerpo: [{ id: 'o1' }] }));
    expect(await datos.guardarCierre('o1', 'a_medias', ' Con fecha fija. ')).toBeNull();
    expect(pedidos[0].consulta).toContain('id=eq.o1');
    expect(pedidos[0].cuerpo).toEqual({
      cierre: 'a_medias',
      aprendizaje: 'Con fecha fija.',
      cerrado_en: expect.any(String),
    });
    await datos.guardarCierre('o1', null, '');
    expect(pedidos[1].cuerpo).toEqual({ cierre: null, aprendizaje: null, cerrado_en: null });
  });

  it('avisa si el objetivo a cerrar ya no existe', async () => {
    const { datos } = preparar(() => ({ status: 200, cuerpo: [] }));
    expect(await datos.guardarCierre('o1', 'cumplido', '')).toBe('Este objetivo ya no existe.');
  });

  it('reabre todo en un pedido y conserva lo escrito', async () => {
    const { datos, pedidos } = preparar(() => ({ status: 204 }));
    expect(await datos.reabrir(['o1', 'o2'])).toBeNull();
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].consulta).toContain('id=in.(o1,o2)');
    expect(pedidos[0].cuerpo).toEqual({ cierre: null, cerrado_en: null });
  });
});
