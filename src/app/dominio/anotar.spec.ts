import {
  Anotacion,
  anotacionNueva,
  aplicar,
  compararVitral,
  describirGuardado,
  detalleCumplido,
  erroresAnotacion,
  progresoDe,
  resumenAvance,
} from './anotar';
import { Objetivo } from './objetivo';

const HOY = '2027-03-10';
const objetivo = (cambios: Partial<Objetivo>): Objetivo => ({
  id: 'o1',
  anio: 2027,
  categoria: 'personal',
  titulo: 'Ejemplo',
  porQue: '',
  medicion: { tipo: 'cantidad', meta: 12 },
  unidad: 'libros',
  empiezaEn: '2027-01-01',
  terminaEn: '2027-12-31',
  dificultad: null,
  cierre: null,
  aprendizaje: null,
  avances: [],
  pasos: [],
  ...cambios,
});
const avance = (fecha: string, valor: number) => ({ id: fecha, fecha, valor, nota: null });
const frecuencia = objetivo({
  medicion: { tipo: 'frecuencia', meta: 40, veces: 3, periodo: 'semana' },
});
const cambio = objetivo({ medicion: { tipo: 'cambio', inicial: 6, meta: 12 }, unidad: '' });
const pasos = objetivo({
  medicion: { tipo: 'pasos' },
  pasos: [
    { id: 'p1', titulo: 'Anotarme', hechoEn: '2027-02-01', nota: 'Listo' },
    { id: 'p2', titulo: 'Rendir', hechoEn: null, nota: null },
  ],
});
const con = (o: Objetivo, cambios: Partial<Anotacion>): Anotacion => ({
  ...anotacionNueva('a1', o, HOY),
  ...cambios,
});

describe('anotar un avance', () => {
  it('empieza con hoy y con 1, salvo en cambio', () => {
    expect(con(objetivo({}), {})).toMatchObject({ fecha: HOY, valor: '1' });
    expect(con(cambio, {}).valor).toBe('');
    expect(con(pasos, {}).hechos).toEqual(['p1']);
  });

  it.each<[string, Objetivo, Partial<Anotacion>, string[]]>([
    ['cantidad con coma', objetivo({}), { valor: '1,5' }, []],
    ['cantidad en cero', objetivo({}), { valor: '0' }, ['valor']],
    ['frecuencia con coma', frecuencia, { valor: '1,5' }, ['valor']],
    ['cambio vacío', cambio, {}, ['valor']],
    ['cambio negativo', cambio, { valor: '-2' }, []],
    ['pasos sin tildar', pasos, {}, ['hechos']],
    ['pasos tildando', pasos, { hechos: ['p1', 'p2'] }, []],
    ['fecha anterior', objetivo({}), { fecha: '2027-01-02' }, []],
    ['fecha futura', objetivo({}), { fecha: '2027-03-11' }, ['fecha']],
    ['otro año', objetivo({}), { fecha: '2026-12-31' }, ['fecha']],
    ['sin fecha', objetivo({}), { fecha: '' }, ['fecha']],
  ])('valida %s', (_nombre, o, cambios, campos) => {
    expect(Object.keys(erroresAnotacion(o, con(o, cambios), HOY))).toEqual(campos);
  });

  it('resume lo hecho según el tipo', () => {
    expect(resumenAvance(objetivo({ avances: [avance('2027-01-02', 4)] }))).toBe('4 de 12 libros');
    expect(
      resumenAvance(objetivo({ medicion: { tipo: 'cantidad', meta: 2000000 }, unidad: '$' })),
    ).toBe('$0 de $2.000.000');
    // Una semana completa y otra a medias: cuenta una.
    const avances = [avance('2027-03-01', 3), avance('2027-03-08', 2)];
    expect(resumenAvance({ ...frecuencia, avances })).toBe('1 de 40 semanas');
    expect(resumenAvance(cambio)).toBe('6, meta 12');
    const medidos = [avance('2027-03-08', 8), avance('2027-02-01', 9)];
    expect(resumenAvance({ ...cambio, avances: medidos })).toBe('8, meta 12');
    expect(resumenAvance(pasos)).toBe('1 de 2 pasos');
  });

  it('aplicar dos veces la misma anotación no duplica', () => {
    const a = con(objetivo({}), { valor: '2' });
    const una = aplicar(objetivo({}), a);
    expect(aplicar(una, a)).toEqual(una);
    expect(una.avances).toEqual([{ id: 'a1', fecha: HOY, valor: 2, nota: null }]);
  });

  it('tildar un paso no cambia la fecha de los anteriores', () => {
    const despues = aplicar(pasos, con(pasos, { hechos: ['p1', 'p2'], nota: ' Aprobado ' }));
    expect(despues.pasos.map((p) => [p.hechoEn, p.nota])).toEqual([
      ['2027-02-01', 'Listo'],
      [HOY, 'Aprobado'],
    ]);
    expect(progresoDe(despues)).toBe(1);
  });

  it('el aviso dice qué cambió en el vitral', () => {
    const texto = (o: Objetivo, valor: string) =>
      describirGuardado(compararVitral([o], [aplicar(o, con(o, { valor }))], o.id));
    expect(texto(objetivo({}), '1')).toBe('Guardado: 1 vidrio nuevo');
    expect(texto(objetivo({}), '6')).toBe('Guardado: 6 vidrios nuevos');
    expect(texto(objetivo({}), '12')).toBe('Guardado: objetivo cumplido');
    expect(texto(frecuencia, '1')).toBe('Guardado: 1 vidrio nuevo');
    const empezado = { ...frecuencia, avances: [avance('2027-03-08', 1)] };
    expect(texto(empezado, '1')).toBe('Avance guardado');
  });

  it('se cumple una sola vez, y de nuevo si se deshace', () => {
    const casi = objetivo({ avances: [avance('2027-02-01', 11)] });
    const listo = aplicar(casi, con(casi, {}));
    const demas = aplicar(listo, { ...con(listo, {}), id: 'a2' });
    expect(compararVitral([casi], [listo], 'o1').cumplido).toBe(true);
    expect(compararVitral([listo], [demas], 'o1').cumplido).toBe(false);
    expect(compararVitral([listo], [casi], 'o1').cumplido).toBe(false);
  });

  it('la celebración nombra lo más grande que se completó', () => {
    const listo = objetivo({ avances: [avance('2027-02-01', 12)] });
    const otro = objetivo({ id: 'o2' });
    const lejos = objetivo({ id: 'o3', categoria: 'finanzas' });
    expect(detalleCumplido([listo], listo)).toContain('Tu vitral quedó completo.');
    expect(detalleCumplido([listo, lejos], listo)).toContain('Personal quedó completa.');
    expect(detalleCumplido([listo, otro], listo)).toBe('Objetivo cumplido.');
  });
});
