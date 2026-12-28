import { pideAvances, anotacionNueva } from './anotar';
import {
  agruparPorAnio,
  balance,
  categoriaDestacada,
  cierreEmpezado,
  cierreSugerido,
  contarCumplidos,
  enOrden,
  estaCerrado,
  puedeCerrarse,
  respaldo,
  resumenAnio,
  siguientePendiente,
} from './cierre';
import { Objetivo } from './objetivo';
import { Categoria, Cierre } from './tipos';

const base: Objetivo = {
  id: 'libros',
  anio: 2027,
  categoria: 'personal',
  titulo: 'Leer 12 libros',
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
};
const avance = (valor: number) => ({ id: `a${valor}`, fecha: '2027-05-01', valor, nota: null });
const con = (cierre: Cierre | null, categoria: Categoria = 'personal', anio = 2027): Objetivo => ({
  ...base,
  id: `${anio}-${categoria}-${cierre}`,
  anio,
  categoria,
  cierre,
});

describe('cuándo se cierra', () => {
  it('se puede desde el 1 de diciembre, y también después', () => {
    expect(puedeCerrarse(2027, '2027-11-30')).toBe(false);
    expect(puedeCerrarse(2027, '2027-12-01')).toBe(true);
    expect(puedeCerrarse(2027, '2028-02-01')).toBe(true);
  });

  it('está cerrado cuando no queda ninguno abierto', () => {
    expect(estaCerrado(2027, [con('cumplido'), con(null)], '2027-12-10')).toBe(false);
    expect(estaCerrado(2027, [con('cumplido'), con('no_se_dio')], '2027-12-10')).toBe(true);
    expect(estaCerrado(2027, [], '2027-12-10')).toBe(false);
  });

  it('descartar el único objetivo en marzo no cierra el año ni empieza el cierre', () => {
    expect(estaCerrado(2027, [con('ya_no_era_para_mi')], '2027-03-10')).toBe(false);
    expect(cierreEmpezado([con('ya_no_era_para_mi')])).toBe(false);
    expect(cierreEmpezado([con('a_medias')])).toBe(true);
  });

  it('un objetivo cerrado no pide avances', () => {
    expect(pideAvances(con(null), '2027-03-10')).toBe(true);
    expect(pideAvances(con('ya_no_era_para_mi'), '2027-03-10')).toBe(false);
  });

  it('anotar en un año que ya pasó propone su último día', () => {
    expect(anotacionNueva('x', base, '2028-01-05').fecha).toBe('2027-12-31');
    expect(anotacionNueva('x', base, '2027-03-05').fecha).toBe('2027-03-05');
  });
});

describe('recorrido', () => {
  it('sigue el orden del vitral', () => {
    const lista = enOrden([con(null, 'profesional'), con(null, 'finanzas')]);
    expect(lista.map((o) => o.categoria)).toEqual(['finanzas', 'profesional']);
  });

  it('retoma en el primero sin cerrar y da la vuelta', () => {
    const lista = [con('cumplido'), con(null), con('a_medias'), con(null)];
    expect(siguientePendiente(lista, -1)).toBe(1);
    expect(siguientePendiente(lista, 1)).toBe(3);
    expect(siguientePendiente(lista, 3)).toBe(1);
    expect(siguientePendiente([con('cumplido')], 0)).toBe(-1);
    expect(siguientePendiente([], -1)).toBe(-1);
  });

  it('solo sugiere "Lo cumplí" si llegó a la meta', () => {
    expect(cierreSugerido({ ...base, avances: [avance(12)] })).toBe('cumplido');
    expect(cierreSugerido({ ...base, avances: [avance(11)] })).toBeNull();
    expect(cierreSugerido(con('no_se_dio'))).toBe('no_se_dio');
  });

  it('cuenta hasta dónde se llegó', () => {
    expect(balance({ ...base, avances: [avance(9)] })).toBe('Llegaste a 9 de 12 libros.');
    expect(balance({ ...base, avances: [avance(12)] })).toBe('Llegaste a la meta.');
    expect(balance(base)).toBe('Quedó sin avances anotados.');
    const marca: Objetivo = {
      ...base,
      medicion: { tipo: 'cambio', inicial: 60, meta: 50 },
      unidad: 'minutos',
      avances: [avance(53), avance(56)],
    };
    expect(balance(marca)).toBe('Tu mejor valor fue 53 minutos. La meta era 50.');
    const pasos = [
      { id: 'p1', titulo: 'Anotarme', hechoEn: '2027-02-01', nota: null },
      { id: 'p2', titulo: 'Rendir', hechoEn: null, nota: null },
    ];
    expect(balance({ ...base, medicion: { tipo: 'pasos' }, pasos })).toBe('Hiciste 1 de 2 pasos.');
  });
});

describe('años', () => {
  it('cuenta lo que la persona dio por cumplido', () => {
    expect(contarCumplidos([con('cumplido'), con('a_medias')])).toBe('1 de 2 cumplidos');
    expect(contarCumplidos([con('cumplido')])).toBe('1 de 1 cumplido');
  });

  it('resume cada año según su momento', () => {
    const [abierto, cerrado] = [[con(null), con('cumplido')], [con('cumplido')]];
    expect(resumenAnio(2027, abierto, '2027-06-01')).toBe('2 objetivos en curso');
    expect(resumenAnio(2027, abierto, '2027-12-05')).toBe('Falta cerrar 1 de 2');
    expect(resumenAnio(2027, abierto, '2026-12-20')).toBe('2 objetivos para empezar');
    expect(resumenAnio(2027, abierto, '2028-01-10')).toBe('Falta cerrar 1 de 2');
    expect(resumenAnio(2027, cerrado, '2028-01-10')).toBe('1 de 1 cumplido');
  });

  it('agrupa del más nuevo al más viejo', () => {
    const anios = agruparPorAnio([con(null, 'personal', 2026), con(null), con(null, 'finanzas')]);
    expect(anios.map((a) => [a.anio, a.objetivos.length])).toEqual([
      [2027, 2],
      [2026, 1],
    ]);
  });

  it('destaca una categoría solo con dos años cerrados y sin empate', () => {
    const uno = { anio: 2027, objetivos: [con('cumplido'), con('no_se_dio', 'finanzas')] };
    const otro = { anio: 2028, objetivos: [con('cumplido', 'personal', 2028)] };
    expect(categoriaDestacada([uno], '2029-01-01')).toBeNull();
    expect(categoriaDestacada([uno, otro], '2029-01-01')).toEqual({
      titulo: 'Personal es lo que más completás',
      detalle: 'Cumpliste sus 2 objetivos en los 2 años que cerraste.',
    });
    const empate = { anio: 2028, objetivos: [con('cumplido', 'finanzas', 2028)] };
    expect(categoriaDestacada([uno, empate], '2029-01-01')).toBeNull();
  });

  it('el respaldo se puede volver a leer y trae todo', () => {
    const objetivo = { ...con('a_medias'), aprendizaje: 'Con fecha fija.', avances: [avance(9)] };
    const leido = JSON.parse(respaldo(2027, [objetivo], '2027-12-31'));
    expect(leido).toEqual({
      app: 'Vitral',
      version: 1,
      anio: 2027,
      exportadoEl: '2027-12-31',
      objetivos: [objetivo],
    });
  });
});
