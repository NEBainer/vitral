import { Component, ElementRef, input, viewChild } from '@angular/core';

let siguiente = 0;

/** Hoja desde abajo (diálogo en pantallas anchas). `<dialog>` resuelve foco, fondo y Esc. */
@Component({
  selector: 'app-hoja',
  template: `
    <dialog #dialogo [attr.aria-labelledby]="idTitulo" (cancel)="alCancelar($event)">
      <header>
        <h2 [id]="idTitulo">{{ titulo() }}</h2>
        <button type="button" aria-label="Cerrar" [disabled]="ocupada()" (click)="cerrar()">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
        </button>
      </header>
      <ng-content />
    </dialog>
  `,
  styleUrl: './hoja.css',
})
export class Hoja {
  readonly titulo = input.required<string>();
  /** Con algo guardándose no se cierra: escondería el resultado. */
  readonly ocupada = input(false);
  protected readonly idTitulo = `hoja-${siguiente++}`;
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  abrir(): void {
    this.dialogo().nativeElement.showModal();
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  protected alCancelar(evento: Event): void {
    if (this.ocupada()) evento.preventDefault();
  }
}
