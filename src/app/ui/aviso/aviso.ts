import { Component, inject, Injectable, signal } from '@angular/core';

const DURACION_MS = 4000;

/** Confirma que algo salió bien. Vive fuera de las pantallas para sobrevivir a la navegación. */
@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly actual = signal<string | null>(null);
  readonly mensaje = this.actual.asReadonly();
  private reloj?: ReturnType<typeof setTimeout>;

  mostrar(mensaje: string): void {
    clearTimeout(this.reloj);
    this.actual.set(mensaje);
    this.reloj = setTimeout(() => this.actual.set(null), DURACION_MS);
  }
}

@Component({
  selector: 'app-aviso',
  // La región queda siempre en la página: si apareciera junto con el texto, no se leería.
  template: `
    <div role="status">
      @if (avisos.mensaje(); as mensaje) {
        <p>{{ mensaje }}</p>
      }
    </div>
  `,
  styleUrl: './aviso.css',
})
export class Aviso {
  protected readonly avisos = inject(Avisos);
}
