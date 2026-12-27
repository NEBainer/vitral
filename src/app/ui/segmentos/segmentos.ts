import { Component, input, model } from '@angular/core';

let siguiente = 0;

/** Elegir una entre pocas opciones. Son radios nativos: las flechas del teclado funcionan solas. */
@Component({
  selector: 'app-segmentos',
  template: `
    <fieldset [disabled]="deshabilitado()">
      <legend [class.solo-lector]="ocultarLeyenda()">{{ leyenda() }}</legend>
      <div class="riel">
        @for (opcion of opciones(); track opcion.valor) {
          <label>
            <input
              type="radio"
              class="solo-lector"
              [name]="nombre"
              [checked]="opcion.valor === valor()"
              (change)="valor.set(opcion.valor)"
            />
            <span>{{ opcion.texto }}</span>
          </label>
        }
      </div>
    </fieldset>
  `,
  styleUrl: './segmentos.css',
})
export class Segmentos<T extends string | number> {
  readonly leyenda = input.required<string>();
  readonly ocultarLeyenda = input(false);
  readonly opciones = input.required<readonly { valor: T; texto: string }[]>();
  readonly deshabilitado = input(false);
  readonly valor = model<T | null>(null);
  protected readonly nombre = `segmentos-${siguiente++}`;
}
