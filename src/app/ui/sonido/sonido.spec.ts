import { TestBed } from '@angular/core/testing';
import { Sonidos } from './sonido';

/** Doble de Web Audio: anota qué suena. */
class AudioFalso {
  static puedeSonar = true;
  static creados = 0;
  static sonaron: unknown[] = [];
  state = 'suspended';
  readonly destination = {};

  constructor() {
    AudioFalso.creados++;
  }
  async resume() {
    if (AudioFalso.puedeSonar) this.state = 'running';
  }
  async decodeAudioData(datos: ArrayBuffer) {
    return new TextDecoder().decode(datos);
  }
  createBufferSource() {
    const fuente = {
      buffer: null as unknown,
      connect: () => {},
      stop: () => {},
      start: () => AudioFalso.sonaron.push(fuente.buffer),
    };
    return fuente;
  }
}

describe('sonidos', () => {
  const vibrar = vi.fn();
  const bajar = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    AudioFalso.puedeSonar = true;
    AudioFalso.creados = 0;
    AudioFalso.sonaron = [];
    vibrar.mockReset();
    bajar.mockReset().mockImplementation(async (ruta: string) => new Response(ruta));
    vi.stubGlobal('AudioContext', AudioFalso);
    vi.stubGlobal('fetch', bajar);
    Object.defineProperty(navigator, 'vibrate', { value: vibrar, configurable: true });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it('suena después de prepararlo en el toque, y baja cada archivo una vez', async () => {
    const s = TestBed.inject(Sonidos);
    s.preparar('avance');
    await s.tocar('avance');
    await s.tocar('avance');
    expect(AudioFalso.sonaron).toEqual(['sonidos/avance.mp3', 'sonidos/avance.mp3']);
    expect(AudioFalso.creados).toBe(1);
    expect(bajar).toHaveBeenCalledTimes(1);
  });

  it('la vibración crece con el logro', async () => {
    const s = TestBed.inject(Sonidos);
    await s.tocar('avance');
    await s.tocar('vidrio-finanzas');
    await s.tocar('objetivo-cumplido');
    expect(vibrar.mock.calls.map(([p]) => p)).toEqual([[10], [25], [30, 60, 60]]);
  });

  it('silenciado no suena, no vibra y se recuerda en el dispositivo', async () => {
    const s = TestBed.inject(Sonidos);
    s.alternar();
    s.preparar('avance');
    await s.tocar('avance');
    expect(AudioFalso.creados).toBe(0);
    expect(vibrar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    expect(TestBed.inject(Sonidos).silenciado()).toBe(true);
  });

  it('si el navegador no habilita el audio, no deja un sonido en cola', async () => {
    AudioFalso.puedeSonar = false;
    const s = TestBed.inject(Sonidos);
    s.preparar('avance');
    await s.tocar('avance');
    expect(AudioFalso.sonaron).toEqual([]);
  });

  it('si el archivo no baja, sigue sin error y reintenta la próxima vez', async () => {
    const s = TestBed.inject(Sonidos);
    bajar.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    s.preparar();
    await s.tocar('avance');
    expect(AudioFalso.sonaron).toEqual([]);
    await s.tocar('avance');
    expect(AudioFalso.sonaron).toHaveLength(1);
  });

  it('sin Web Audio, sin vibración y sin almacenamiento no se rompe', async () => {
    vi.stubGlobal('AudioContext', undefined);
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    });
    const s = TestBed.inject(Sonidos);
    s.preparar('avance');
    await s.tocar('avance');
    s.alternar();
    expect(s.silenciado()).toBe(true);
  });
});
