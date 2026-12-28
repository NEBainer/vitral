import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { DatosObjetivos } from './datos/objetivos';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';
import { Objetivo } from './dominio/objetivo';
import { Avisos } from './ui/aviso/aviso';
import { Sonidos } from './ui/sonido/sonido';

const libros: Objetivo = {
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
const marca: Objetivo = {
  ...libros,
  id: 'marca',
  categoria: 'bienestar',
  titulo: 'Bajar mi marca',
  medicion: { tipo: 'cambio', inicial: 60, meta: 50 },
  unidad: 'minutos',
};
const examen: Objetivo = {
  ...libros,
  id: 'examen',
  categoria: 'profesional',
  titulo: 'Rendir una certificación',
  medicion: { tipo: 'pasos' },
  pasos: [
    { id: 'p1', titulo: 'Anotarme', hechoEn: null, nota: null },
    { id: 'p2', titulo: 'Rendir', hechoEn: null, nota: null },
  ],
};

describe('este año', () => {
  let harness: RouterTestingHarness;
  let lista: Objetivo[];
  let respuesta: string | null | Promise<null>;
  const guardar = vi.fn();
  const sonidos = { silenciado: () => false, preparar: vi.fn(), tocar: vi.fn(), alternar: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 2, 10, 12) });
    // jsdom todavía no implementa showModal ni close.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    respuesta = null;
    vi.clearAllMocks();
    guardar.mockReset().mockImplementation(async () => respuesta);
    const datos = {
      traerAnio: async (anio: number) => lista.filter((o) => o.anio === anio),
      guardarAvance: guardar,
    };
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: SUPABASE, useValue: new SupabaseFalso(SESION_DE_PRUEBA) },
        { provide: DatosObjetivos, useValue: datos },
        { provide: Sonidos, useValue: sonidos },
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const raiz = () => harness.fixture.nativeElement as HTMLElement;
  const texto = () => raiz().textContent!.replace(/\s+/g, ' ');
  const dialogo = () => raiz().querySelector('dialog')!;
  const listo = () => harness.fixture.whenStable();
  const abrir = async (...objetivos: Objetivo[]) => {
    lista = objetivos;
    harness = await RouterTestingHarness.create('/');
    await listo();
  };
  const boton = (rotulo: string) =>
    [...raiz().querySelectorAll<HTMLElement>('button, label')].find(
      (e) => e.textContent!.trim() === rotulo || e.getAttribute('aria-label') === rotulo,
    )!;
  const tocar = async (rotulo: string) => {
    boton(rotulo).click();
    await listo();
  };
  const escribir = async (selector: string, valor: string) => {
    const campo = raiz().querySelector<HTMLInputElement>(selector)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('change'));
    await listo();
  };
  const aviso = () => TestBed.inject(Avisos).mensaje();

  it('sin objetivos invita a crear el primero', async () => {
    await abrir();
    expect(texto()).toContain('Tu vitral está en blanco');
    expect(boton('Anotar avance')).toBeUndefined();
  });

  it('anota, enciende el vidrio y se puede deshacer', async () => {
    await abrir(libros);
    expect(texto()).toContain('0 de 12 vidrios encendidos');
    const vidrio = raiz().querySelectorAll<SVGPathElement>('.vidrio')[0];
    await tocar('Anotar avance');
    await tocar('Sumar 1');
    await escribir('#nota', 'Dos cortos');
    await tocar('Guardar avance');
    expect(guardar.mock.calls[0][1].avances[0]).toMatchObject({
      fecha: '2027-03-10',
      valor: 2,
      nota: 'Dos cortos',
    });
    expect(dialogo().open).toBe(false);
    expect(texto()).toContain('2 de 12 vidrios encendidos');
    expect(aviso()?.texto).toBe('Guardado: 2 vidrios nuevos');
    // Es el mismo elemento: si se recreara, el color cambiaría de golpe.
    expect(raiz().querySelectorAll('.vidrio')[0]).toBe(vidrio);

    aviso()!.accion!.hacer();
    await listo();
    expect(guardar.mock.calls[1][1].avances).toEqual([]);
    expect(texto()).toContain('0 de 12 vidrios encendidos');
    expect(aviso()?.texto).toBe('Avance deshecho');
  });

  it('un doble toque guarda una sola vez', async () => {
    let responder!: (r: null) => void;
    respuesta = new Promise<null>((r) => (responder = r));
    await abrir(libros);
    await tocar('Anotar avance');
    boton('Guardar avance').click();
    boton('Guardar avance')?.click();
    harness.fixture.detectChanges();
    const guardando = boton('Guardando…') as HTMLButtonElement;
    expect(guardando.disabled).toBe(true);
    guardando.closest('form')!.dispatchEvent(new Event('submit'));
    responder(null);
    await listo();
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('si falla la red, la hoja queda abierta con lo cargado y reintenta con el mismo id', async () => {
    await abrir(libros);
    await tocar('Anotar avance');
    await escribir('#valor', '3');
    await escribir('#nota', 'Trilogía');
    respuesta = 'No hay conexión.';
    await tocar('Guardar avance');
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain('No hay conexión.');
    expect(raiz().querySelector<HTMLInputElement>('#valor')!.value).toBe('3');
    expect(raiz().querySelector<HTMLInputElement>('#nota')!.value).toBe('Trilogía');
    expect(texto()).toContain('0 de 12 vidrios encendidos');
    respuesta = null;
    await tocar('Guardar avance');
    const ids = guardar.mock.calls.map((c) => c[1].avances[0].id);
    expect(ids[0]).toBe(ids[1]);
    expect(texto()).toContain('3 de 12 vidrios encendidos');
  });

  it('si no se pudo deshacer, lo dice y lo vuelve a ofrecer', async () => {
    await abrir(libros);
    await tocar('Anotar avance');
    await tocar('Guardar avance');
    respuesta = 'No hay conexión.';
    aviso()!.accion!.hacer();
    await listo();
    expect(aviso()).toMatchObject({
      texto: 'No se deshizo. No hay conexión.',
      accion: { texto: 'Deshacer' },
    });
    expect(texto()).toContain('1 de 12 vidrios encendidos');
  });

  it('cada tipo tiene su control', async () => {
    await abrir(libros, marca, examen);
    await tocar('Anotar avance');
    expect(boton('Sumar 1')).toBeDefined();
    await tocar('Bienestar');
    expect(boton('Sumar 1')).toBeUndefined();
    await tocar('Guardar avance');
    expect(texto()).toContain('Escribí el número de hoy.');
    expect(guardar).not.toHaveBeenCalled();
    await tocar('Profesional');
    await tocar('Anotarme');
    await tocar('Guardar avance');
    expect(guardar.mock.calls[0][1].pasos[0].hechoEn).toBe('2027-03-10');
  });

  it('tocar una categoría abre la hoja en esa categoría', async () => {
    await abrir(libros, marca);
    raiz().querySelectorAll<HTMLButtonElement>('button.fila')[1].click();
    await listo();
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain('Bajar mi marca');
  });

  it('un objetivo que no empezó no pide avances', async () => {
    await abrir({ ...libros, empiezaEn: '2027-04-01' });
    expect(texto()).toContain('Tus objetivos empiezan en abril.');
    expect(boton('Anotar avance')).toBeUndefined();
  });

  it('en diciembre, sin objetivos este año, muestra el próximo', async () => {
    vi.setSystemTime(new Date(2026, 11, 27, 12));
    await abrir(libros);
    expect(raiz().querySelector('h1')!.textContent).toBe('2027');
    expect(texto()).toContain('Tus objetivos empiezan en enero.');
  });

  it('suena una vez, cuando la base confirma, y se prepara antes', async () => {
    let responder!: (r: null) => void;
    respuesta = new Promise<null>((r) => (responder = r));
    await abrir(libros);
    await tocar('Anotar avance');
    boton('Guardar avance').click();
    expect(sonidos.preparar).toHaveBeenCalledTimes(1);
    expect(sonidos.tocar).not.toHaveBeenCalled();
    responder(null);
    await listo();
    expect(sonidos.tocar.mock.calls).toEqual([['vidrio-personal']]);
    aviso()!.accion!.hacer();
    await listo();
    expect(sonidos.tocar.mock.calls.at(-1)).toEqual(['deshacer']);
  });

  it('si falla al guardar, no suena', async () => {
    await abrir(libros);
    await tocar('Anotar avance');
    respuesta = 'No hay conexión.';
    await tocar('Guardar avance');
    expect(sonidos.tocar).not.toHaveBeenCalled();
  });

  it('al cumplir celebra una vez con el por qué, y después ofrece deshacer', async () => {
    const fiesta = () => raiz().querySelector<HTMLDialogElement>('app-celebracion dialog')!;
    await abrir({ ...libros, porQue: 'Me hace bien.' }, marca);
    await tocar('Anotar avance');
    await escribir('#valor', '12');
    await tocar('Guardar avance');
    expect(fiesta().open).toBe(true);
    expect(fiesta().textContent).toContain('Leer 12 libros');
    expect(fiesta().textContent).toContain('Personal quedó completa.');
    expect(fiesta().textContent).toContain('«Me hace bien.»');
    expect(sonidos.tocar.mock.calls).toEqual([['objetivo-cumplido']]);
    expect(aviso()).toBeNull();
    await tocar('Ver mi año');
    expect(aviso()?.accion?.texto).toBe('Deshacer');

    raiz().querySelector<HTMLButtonElement>('button.fila')!.click();
    await listo();
    await tocar('Guardar avance');
    expect(fiesta().open).toBe(false);
    expect(aviso()?.texto).toBe('Avance guardado');
  });

  it('abierta desde el año anterior, al volver en enero deja anotar', async () => {
    vi.setSystemTime(new Date(2026, 11, 31, 22));
    await abrir(libros);
    expect(boton('Anotar avance')).toBeUndefined();
    vi.setSystemTime(new Date(2027, 0, 1, 9));
    document.dispatchEvent(new Event('visibilitychange'));
    await listo();
    expect(boton('Anotar avance')).toBeDefined();
  });

  it('al volver otro día no toca lo que se está cargando', async () => {
    await abrir(libros);
    await tocar('Anotar avance');
    await escribir('#nota', 'A medio escribir');
    vi.setSystemTime(new Date(2027, 2, 11, 9));
    document.dispatchEvent(new Event('visibilitychange'));
    await listo();
    expect(dialogo().open).toBe(true);
    expect(raiz().querySelector<HTMLInputElement>('#nota')!.value).toBe('A medio escribir');
  });
});
