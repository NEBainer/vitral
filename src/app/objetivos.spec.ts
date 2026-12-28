import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { DatosObjetivos } from './datos/objetivos';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';
import { Borrador } from './dominio/borrador';
import { Objetivo } from './dominio/objetivo';
import { Avisos } from './ui/aviso/aviso';

const ejemplo = (cambios: Partial<Objetivo>): Objetivo => ({
  id: 'o1',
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
  ...cambios,
});

class DatosFalsos {
  lista: Objetivo[] = [];
  error: string | null = null;
  readonly creados: Borrador[] = [];
  readonly editados: Borrador[] = [];
  readonly borrados: string[] = [];

  async traerAnio(anio: number) {
    if (this.error) throw new Error(this.error);
    return this.lista.filter((o) => o.anio === anio);
  }
  async traer(id: string) {
    return this.lista.find((o) => o.id === id) ?? null;
  }
  async crear(b: Borrador) {
    this.creados.push(b);
    return this.error;
  }
  async editar(b: Borrador) {
    this.editados.push(b);
    return this.error;
  }
  async borrar(id: string) {
    this.borrados.push(id);
    return this.error;
  }
}

describe('objetivos', () => {
  let datos: DatosFalsos;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 2, 10, 12) });
    // jsdom todavía no implementa showModal ni close.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    datos = new DatosFalsos();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: SUPABASE, useValue: new SupabaseFalso(SESION_DE_PRUEBA) },
        { provide: DatosObjetivos, useValue: datos },
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const raiz = () => harness.fixture.nativeElement as HTMLElement;
  const texto = () => raiz().textContent!.replace(/\s+/g, ' ');
  const listo = () => harness.fixture.whenStable();
  const abrir = async (ruta: string) => {
    harness = await RouterTestingHarness.create(ruta);
    await listo();
  };
  const escribir = async (selector: string, valor: string) => {
    const campo = raiz().querySelector<HTMLInputElement>(selector)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    await listo();
  };
  const tocar = async (rotulo: string) => {
    const candidatos = [...raiz().querySelectorAll<HTMLElement>('button, a, label')];
    const elemento = candidatos.find((e) => e.textContent!.trim() === rotulo);
    if (!elemento) throw new Error(`No está "${rotulo}"`);
    elemento.click();
    await listo();
  };

  it('sin objetivos invita a crear el primero', async () => {
    await abrir('/objetivos');
    expect(texto()).toContain('Todavía no hay objetivos para 2027');
    await tocar('Crear el primero');
    expect(TestBed.inject(Router).url).toBe('/objetivos/nuevo?anio=2027');
  });

  it('agrupa por categoría y no deja agregar en la que está llena', async () => {
    datos.lista = ['a', 'b', 'c', 'd'].map((id) => ejemplo({ id }));
    await abrir('/objetivos');
    expect(texto()).toContain('Personal4 de 4');
    expect(texto()).toContain('12 libros · Hasta el 31 dic');
    expect(raiz().querySelector('[aria-label="Agregar objetivo en Personal"]')).toBeNull();
    expect(raiz().querySelector('[aria-label="Agregar objetivo en Finanzas"]')).not.toBeNull();
  });

  it('si no se puede leer, explica y permite reintentar', async () => {
    datos.error = 'No hay conexión.';
    await abrir('/objetivos');
    expect(raiz().querySelector('[role="alert"]')!.textContent).toContain('No hay conexión.');
    datos.error = null;
    await tocar('Probar de nuevo');
    expect(texto()).toContain('Todavía no hay objetivos');
  });

  it('el año se elige solo en diciembre', async () => {
    await abrir('/objetivos/nuevo');
    expect(texto()).not.toContain('¿Para qué año?');
    vi.setSystemTime(new Date(2026, 11, 27, 12));
    await harness.navigateByUrl('/objetivos');
    await harness.navigateByUrl('/objetivos/nuevo');
    await listo();
    expect(texto()).toContain('¿Para qué año?');
    await tocar('2027');
    await tocar('Bienestar');
    await escribir('#titulo', 'Correr 10 km');
    await tocar('Definir la meta');
    await escribir('#meta', '10');
    await tocar('Crear objetivo');
    expect(datos.creados[0]).toMatchObject({
      anio: 2027,
      empiezaEn: '2027-01-01',
      terminaEn: '2027-12-31',
    });
  });

  it('crea en dos pasos y confirma', async () => {
    await abrir('/objetivos/nuevo?categoria=finanzas');
    await escribir('#titulo', 'Dejar de pedir delivery');
    expect(texto()).toContain('no qué vas a dejar');
    await tocar('Usar esta frase');
    await tocar('Definir la meta');
    expect(texto()).toContain('Paso 2 de 2');
    await tocar('Crear objetivo');
    expect(datos.creados[0]).toMatchObject({
      categoria: 'finanzas',
      titulo: 'Cocinar en casa 4 noches por semana',
      tipo: 'frecuencia',
      veces: '4',
      empiezaEn: '2027-03-10',
    });
    expect(TestBed.inject(Router).url).toBe('/objetivos?anio=2027');
    expect(TestBed.inject(Avisos).mensaje()?.texto).toBe('Objetivo creado');
  });

  it('sin lo necesario no avanza, y lleva el foco al error', async () => {
    await abrir('/objetivos/nuevo?categoria=finanzas');
    document.body.append(raiz());
    await tocar('Definir la meta');
    expect(texto()).toContain('Paso 1 de 2');
    expect(texto()).toContain('Escribí qué querés lograr.');
    expect(document.activeElement?.id).toBe('titulo');
  });

  it('una categoría llena no se puede elegir', async () => {
    datos.lista = ['a', 'b', 'c', 'd'].map((id) => ejemplo({ id }));
    await abrir('/objetivos/nuevo?categoria=personal');
    expect(raiz().querySelector<HTMLInputElement>('input[value="personal"]')!.disabled).toBe(true);
    await escribir('#titulo', 'Uno más');
    await tocar('Definir la meta');
    expect(texto()).toContain('Ya tiene 4 objetivos. Elegí otra.');
  });

  it('si falla al guardar, muestra el motivo y conserva lo escrito', async () => {
    await abrir('/objetivos/nuevo?categoria=finanzas');
    await escribir('#titulo', 'Ahorrar para un viaje');
    await tocar('Definir la meta');
    await escribir('#meta', '1.500');
    datos.error = 'No hay conexión.';
    await tocar('Crear objetivo');
    expect(raiz().querySelector('[role="alert"]')!.textContent).toContain('No hay conexión.');
    expect(raiz().querySelector<HTMLInputElement>('#meta')!.value).toBe('1.500');
    datos.error = null;
    await tocar('Crear objetivo');
    // El mismo id en los dos intentos: el reintento no duplica.
    expect(datos.creados[0].id).toBe(datos.creados[1].id);
  });

  it('edita con los datos cargados y fija el tipo si ya hay avances', async () => {
    datos.lista = [ejemplo({ avances: [{ id: 'x', fecha: '2027-02-01', valor: 1, nota: null }] })];
    await abrir('/objetivos/o1/editar');
    await escribir('#titulo', 'Leer 15 libros');
    await tocar('Definir la meta');
    expect(raiz().querySelector('fieldset')!.disabled).toBe(true);
    await escribir('#meta', '15');
    await tocar('Guardar cambios');
    expect(datos.editados[0]).toMatchObject({ id: 'o1', titulo: 'Leer 15 libros', meta: '15' });
  });

  it('al borrar dice cuántos avances se pierden y espera la confirmación', async () => {
    const avances = ['x', 'y', 'z'].map((id) => ({
      id,
      fecha: '2027-02-01',
      valor: 1,
      nota: null,
    }));
    datos.lista = [ejemplo({ avances })];
    await abrir('/objetivos/o1/editar');
    await tocar('Eliminar objetivo');
    expect(raiz().querySelector('dialog')!.open).toBe(true);
    expect(raiz().querySelector('dialog')!.textContent).toContain('Se pierden 3 avances.');
    expect(datos.borrados).toEqual([]);
    await tocar('Eliminar');
    expect(datos.borrados).toEqual(['o1']);
    expect(TestBed.inject(Avisos).mensaje()?.texto).toBe('Objetivo eliminado');
  });

  it('avisa si el objetivo no existe', async () => {
    await abrir('/objetivos/no-esta/editar');
    expect(texto()).toContain('Este objetivo no existe');
  });
});
