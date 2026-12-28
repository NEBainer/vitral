import { Component, computed, inject, Injectable, signal } from '@angular/core';
import { rutaSonido, Sonido } from '../../dominio/sonidos';

const CLAVE = 'vitral.silenciado';
/** Cuánto se espera a que el navegador habilite el audio. Más tarde, el sonido ya no acompaña. */
const ESPERA_MS = 500;

/** Milisegundos de vibración (y pausa) según el logro. */
const vibracionDe = (sonido: Sonido): number[] => {
  if (sonido === 'objetivo-cumplido' || sonido === 'cierre-de-ano') return [30, 60, 60];
  return sonido.startsWith('vidrio-') ? [25] : [10];
};

/** Sonido y vibración. Es un adorno: si algo falla, la app sigue sin avisar. */
@Injectable({ providedIn: 'root' })
export class Sonidos {
  private readonly silencio = signal(leerPreferencia());
  readonly silenciado = this.silencio.asReadonly();

  private contexto?: AudioContext;
  private habilitado: Promise<unknown> = Promise.resolve();
  private readonly cargados = new Map<Sonido, Promise<AudioBuffer>>();
  private sonando?: AudioBufferSourceNode;

  /**
   * Hay que llamarlo dentro del toque, antes de esperar a la red: el navegador solo habilita
   * audio mientras atiende un gesto. De paso adelanta la descarga.
   */
  preparar(...sonidos: Sonido[]): void {
    if (this.silencio()) return;
    try {
      this.contexto ??= new AudioContext();
      if (this.contexto.state !== 'running') {
        this.habilitado = this.contexto.resume().catch(() => {});
      }
      for (const sonido of sonidos) this.cargar(this.contexto, sonido).catch(() => {});
    } catch {
      // Sin Web Audio no hay sonido.
    }
  }

  async tocar(sonido: Sonido): Promise<void> {
    if (this.silencio()) return;
    vibrar(vibracionDe(sonido));
    const contexto = this.contexto;
    if (!contexto) return;
    try {
      const [buffer] = await Promise.all([
        this.cargar(contexto, sonido),
        Promise.race([this.habilitado, new Promise((r) => setTimeout(r, ESPERA_MS))]),
      ]);
      // Si sigue suspendido, `start()` quedaría en cola y sonaría en cualquier otro momento.
      if (this.silencio() || contexto.state !== 'running') return;
      this.sonando?.stop();
      this.sonando = contexto.createBufferSource();
      this.sonando.buffer = buffer;
      this.sonando.connect(contexto.destination);
      this.sonando.start();
    } catch {
      // Archivo que no bajó o no se pudo leer: se vuelve a intentar la próxima vez.
    }
  }

  alternar(): void {
    this.silencio.update((s) => !s);
    guardarPreferencia(this.silencio());
    if (this.silencio()) {
      this.sonando?.stop();
      return;
    }
    // Una muestra confirma que quedó activado.
    this.preparar('avance');
    this.tocar('avance');
  }

  private cargar(contexto: AudioContext, sonido: Sonido): Promise<AudioBuffer> {
    const previo = this.cargados.get(sonido);
    if (previo) return previo;
    const carga = fetch(rutaSonido(sonido))
      .then((r) => {
        if (!r.ok) throw new Error(`No se pudo bajar ${sonido}`);
        return r.arrayBuffer();
      })
      .then((datos) => contexto.decodeAudioData(datos));
    this.cargados.set(sonido, carga);
    carga.catch(() => this.cargados.delete(sonido));
    return carga;
  }
}

/** No existe en todos los navegadores (Safari, por ejemplo). */
function vibrar(patron: number[]): void {
  try {
    navigator.vibrate?.(patron);
  } catch {
    // Algunos navegadores la bloquean.
  }
}

// En modo privado o con el almacenamiento bloqueado, `localStorage` lanza un error.
function leerPreferencia(): boolean {
  try {
    return localStorage.getItem(CLAVE) === 'si';
  } catch {
    return false;
  }
}

function guardarPreferencia(silenciado: boolean): void {
  try {
    localStorage.setItem(CLAVE, silenciado ? 'si' : 'no');
  } catch {
    // Vale hasta que se cierre la app.
  }
}

@Component({
  selector: 'app-boton-sonido',
  template: `
    <button type="button" [attr.aria-label]="rotulo()" [title]="rotulo()" (click)="s.alternar()">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 7.5v5h3l4 3.5V4L6 7.5H3Z" />
        <path
          [attr.d]="
            s.silenciado()
              ? 'M13.5 8l4 4M17.5 8l-4 4'
              : 'M13 7.5c1.3 1.3 1.3 3.7 0 5M15.3 5.5c2.4 2.4 2.4 6.6 0 9'
          "
        />
      </svg>
    </button>
  `,
  styleUrl: './sonido.css',
})
export class BotonSonido {
  protected readonly s = inject(Sonidos);
  protected readonly rotulo = computed(() =>
    this.s.silenciado() ? 'Activar sonidos' : 'Silenciar sonidos',
  );
}
