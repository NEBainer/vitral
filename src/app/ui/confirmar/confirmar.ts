import { Component, input, output, viewChild } from '@angular/core';
import { Boton } from '../boton/boton';
import { Hoja } from '../hoja/hoja';

/** Confirmación para algo que no se puede deshacer, o que cuesta rehacer. */
@Component({
  selector: 'app-confirmar',
  imports: [Boton, Hoja],
  template: `
    <app-hoja [titulo]="titulo()" [ocupada]="ocupado()">
      <p>{{ detalle() }}</p>
      @if (error(); as mensaje) {
        <p class="error" role="alert">{{ mensaje }}</p>
      }
      <div class="acciones">
        <button
          appBoton
          variante="neutro"
          type="button"
          autofocus
          [disabled]="ocupado()"
          (click)="hoja().cerrar()"
        >
          Cancelar
        </button>
        <button
          appBoton
          [variante]="variante()"
          type="button"
          [disabled]="ocupado()"
          (click)="confirmado.emit()"
        >
          {{ ocupado() ? accionEnCurso() : accion() }}
        </button>
      </div>
    </app-hoja>
  `,
  styleUrl: './confirmar.css',
})
export class Confirmar {
  readonly titulo = input.required<string>();
  readonly detalle = input.required<string>();
  readonly accion = input.required<string>();
  readonly accionEnCurso = input.required<string>();
  readonly variante = input<'peligro' | 'primario'>('peligro');
  readonly ocupado = input(false);
  readonly error = input<string | null>(null);
  readonly confirmado = output<void>();
  protected readonly hoja = viewChild.required(Hoja);

  abrir(): void {
    this.hoja().abrir();
  }

  cerrar(): void {
    this.hoja().cerrar();
  }
}
