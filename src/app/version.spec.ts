import { queHacer } from './version';

describe('una pantalla que no baja', () => {
  const HORA = 3_600_000;

  it.each([
    'Failed to fetch dynamically imported module: https://ejemplo.com/chunk-A.js',
    'error loading dynamically imported module: https://ejemplo.com/chunk-A.js',
    'Importing a module script failed.',
    "'text/html' is not a valid JavaScript MIME type.",
  ])('recarga una vez: %s', (mensaje) => {
    expect(queHacer(new TypeError(mensaje), true, HORA)).toBe('recargar');
    expect(queHacer(new TypeError(mensaje), true, 1000)).toBe('avisar');
  });

  it('sin conexión avisa y no recarga: se perdería la app abierta', () => {
    expect(queHacer(new TypeError('Importing a module script failed.'), false, HORA)).toBe(
      'avisar',
    );
  });

  it('otros errores no se tapan con una recarga', () => {
    expect(queHacer(new Error('x is not a function'), true, HORA)).toBe('nada');
  });
});
