import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { Boton } from '../boton/boton';

/** Confirmación para algo que no se puede deshacer. `<dialog>` resuelve foco, fondo y Esc. */
@Component({
  selector: 'app-confirmar',
  imports: [Boton],
  template: `
    <dialog #dialogo aria-labelledby="confirmar-titulo" (cancel)="alCancelar($event)">
      <h2 id="confirmar-titulo">{{ titulo() }}</h2>
      <p>{{ detalle() }}</p>
      @if (error(); as mensaje) {
        <p class="error" role="alert">{{ mensaje }}</p>
      }
      <div class="acciones">
        <button appBoton variante="neutro" type="button" [disabled]="ocupado()" (click)="cerrar()">
          Cancelar
        </button>
        <button
          appBoton
          variante="peligro"
          type="button"
          [disabled]="ocupado()"
          (click)="confirmado.emit()"
        >
          {{ ocupado() ? accionEnCurso() : accion() }}
        </button>
      </div>
    </dialog>
  `,
  styleUrl: './confirmar.css',
})
export class Confirmar {
  readonly titulo = input.required<string>();
  readonly detalle = input.required<string>();
  readonly accion = input.required<string>();
  readonly accionEnCurso = input.required<string>();
  readonly ocupado = input(false);
  readonly error = input<string | null>(null);
  readonly confirmado = output<void>();
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  abrir(): void {
    this.dialogo().nativeElement.showModal();
  }

  protected cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  /** Con el borrado en curso, Esc no cierra: escondería el resultado. */
  protected alCancelar(evento: Event): void {
    if (this.ocupado()) evento.preventDefault();
  }
}
