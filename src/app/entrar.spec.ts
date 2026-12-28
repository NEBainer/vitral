import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Session } from '@supabase/supabase-js';
import { appConfig } from './app.config';
import { mensajeDeError } from './datos/errores';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';

describe('entrar', () => {
  const abrir = async (ruta: string, sesion: Session | null) => {
    const supabase = new SupabaseFalso(sesion);
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: SUPABASE, useValue: supabase }],
    });
    const harness = await RouterTestingHarness.create(ruta);
    const raiz = harness.fixture.nativeElement as HTMLElement;
    const esperar = () => harness.fixture.whenStable();
    await esperar();
    const escribir = (id: string, valor: string) => {
      const campo = raiz.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    };
    const enviar = async () => {
      raiz.querySelector('form')!.dispatchEvent(new Event('submit'));
      await esperar();
    };
    const salir = async () => {
      raiz.querySelector<HTMLButtonElement>('app-cuenta button')!.click();
      await esperar();
    };
    return {
      supabase,
      raiz,
      esperar,
      escribir,
      enviar,
      salir,
      url: () => TestBed.inject(Router).url,
    };
  };

  it.each(['/', '/objetivos', '/anios'])('sin sesión, %s lleva a ingresar', async (ruta) => {
    const { url, raiz } = await abrir(ruta, null);
    expect(url()).toBe('/ingresar');
    expect(raiz.querySelector('nav')).toBeNull();
  });

  it('con sesión guardada entra directo, también desde /ingresar', async () => {
    expect((await abrir('/ingresar', SESION_DE_PRUEBA)).url()).toBe('/');
  });

  it('con datos correctos entra', async () => {
    const p = await abrir('/ingresar', null);
    p.escribir('mail', ' ana@ejemplo.com ');
    p.escribir('clave', 'clave-de-prueba');
    await p.enviar();
    expect(p.supabase.intentos).toEqual([
      { email: 'ana@ejemplo.com', password: 'clave-de-prueba' },
    ]);
    expect(p.url()).toBe('/');
  });

  it('si falla, muestra el motivo y no borra lo escrito', async () => {
    const p = await abrir('/ingresar', null);
    p.supabase.respuestaIngreso = { error: { code: 'invalid_credentials', status: 400 } };
    p.escribir('mail', 'ana@ejemplo.com');
    p.escribir('clave', 'equivocada');
    await p.enviar();
    expect(p.raiz.querySelector('[role="alert"]')?.textContent).toContain('no coinciden');
    expect(p.raiz.querySelector<HTMLInputElement>('#mail')!.value).toBe('ana@ejemplo.com');
    expect(p.raiz.querySelector<HTMLInputElement>('#clave')!.value).toBe('equivocada');
    expect(p.url()).toBe('/ingresar');
  });

  it('mientras ingresa, el botón se deshabilita y un segundo envío no hace nada', async () => {
    const p = await abrir('/ingresar', null);
    let responder!: (r: { error: null }) => void;
    p.supabase.respuestaIngreso = new Promise((r) => (responder = r));
    p.escribir('mail', 'ana@ejemplo.com');
    p.escribir('clave', 'clave-de-prueba');
    await p.enviar();
    await p.enviar();
    const boton = p.raiz.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Ingresando');
    expect(p.supabase.intentos).toHaveLength(1);
    responder({ error: null });
  });

  it('con campos vacíos no llama a Supabase y explica qué falta', async () => {
    const p = await abrir('/ingresar', null);
    await p.enviar();
    expect(p.supabase.intentos).toHaveLength(0);
    expect(p.raiz.querySelector('#mail')?.getAttribute('aria-invalid')).toBe('true');
    expect(p.raiz.querySelector('#error-mail')?.textContent).toContain('Escribí tu mail');
    expect(p.raiz.querySelector('#error-clave')?.textContent).toContain('Escribí tu contraseña');
  });

  it('cerrar sesión sale solo de este dispositivo y vuelve a ingresar', async () => {
    const p = await abrir('/anios', SESION_DE_PRUEBA);
    await p.salir();
    expect(p.supabase.salidas).toEqual([{ scope: 'local' }]);
    expect(p.url()).toBe('/ingresar');
  });

  it('si no se puede cerrar sesión, avisa y sigue adentro', async () => {
    const p = await abrir('/anios', SESION_DE_PRUEBA);
    p.supabase.respuestaSalida = { error: { status: 0 } };
    await p.salir();
    expect(p.raiz.querySelector('app-cuenta [role="alert"]')?.textContent).toContain(
      'No hay conexión',
    );
    expect(p.url()).toBe('/anios');
  });

  it('si la sesión se pierde, vuelve a ingresar', async () => {
    const p = await abrir('/objetivos', SESION_DE_PRUEBA);
    p.supabase.vencer();
    await p.esperar();
    expect(p.url()).toBe('/ingresar');
  });

  it.each([
    [{ code: 'invalid_credentials', status: 400 }, 'no coinciden'],
    [{ code: 'email_not_confirmed', status: 400 }, 'confirmar'],
    [{ status: 0 }, 'No hay conexión'],
    [{ status: 429 }, 'Demasiados intentos'],
    [{ status: 500 }, 'Algo falló'],
  ])('el error %j se explica en español', (error, texto) => {
    expect(mensajeDeError(error)).toContain(texto);
  });
});
