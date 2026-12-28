import { Component, inject, Injectable, signal } from '@angular/core';

const DURACION_MS = 4000;
/** Con algo para tocar hace falta más tiempo. */
const DURACION_CON_ACCION_MS = 7000;

interface Mensaje {
  texto: string;
  accion?: { texto: string; hacer: () => void };
}

/** Confirma que algo salió bien. Vive fuera de las pantallas para sobrevivir a la navegación. */
@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly actual = signal<Mensaje | null>(null);
  readonly mensaje = this.actual.asReadonly();
  private reloj?: ReturnType<typeof setTimeout>;

  /** `fijo`: no se va solo. Para cuando tocarlo es la única forma de seguir. */
  mostrar(texto: string, accion?: Mensaje['accion'], fijo = false): void {
    this.actual.set({ texto, accion });
    clearTimeout(this.reloj);
    if (fijo) return;
    this.reloj = setTimeout(
      () => this.actual.set(null),
      accion ? DURACION_CON_ACCION_MS : DURACION_MS,
    );
  }

  cerrar(): void {
    clearTimeout(this.reloj);
    this.actual.set(null);
  }
}

@Component({
  selector: 'app-aviso',
  // La región queda siempre en la página: si apareciera junto con el texto, no se leería.
  template: `
    <div class="region" role="status">
      @if (avisos.mensaje(); as mensaje) {
        <div class="aviso">
          <span>{{ mensaje.texto }}</span>
          @if (mensaje.accion; as accion) {
            <button type="button" (click)="hacer(accion.hacer)">{{ accion.texto }}</button>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './aviso.css',
})
export class Aviso {
  protected readonly avisos = inject(Avisos);

  /** Se cierra al tocar: así un doble toque no repite la acción. */
  protected hacer(accion: () => void): void {
    this.avisos.cerrar();
    accion();
  }
}
