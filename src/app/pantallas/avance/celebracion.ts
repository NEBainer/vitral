import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { detalleCumplido } from '../../dominio/anotar';
import { Objetivo } from '../../dominio/objetivo';
import { Boton } from '../../ui/boton/boton';
import { Vitral } from '../../ui/vitral/vitral';

/** Pantalla completa al cumplir un objetivo: solo su tramo queda encendido. */
@Component({
  selector: 'app-celebracion',
  imports: [Boton, Vitral],
  template: `
    <dialog
      #dialogo
      aria-labelledby="celebracion-titulo"
      [style.background]="fondo()"
      (close)="cerrada.emit()"
    >
      @if (objetivo(); as o) {
        <div class="contenido">
          <app-vitral aria-hidden="true" [objetivos]="tramo()" />
          <div class="textos">
            <h2 id="celebracion-titulo">{{ o.titulo }}</h2>
            <p>{{ detalle() }}</p>
          </div>
          @if (o.porQue) {
            <div class="por-que">
              <p class="rotulo">Lo que escribiste al crearlo</p>
              <p class="frase">«{{ o.porQue }}»</p>
            </div>
          }
          <button appBoton variante="claro" type="button" (click)="dialogo.close()">
            {{ salida() }}
          </button>
        </div>
      }
    </dialog>
  `,
  styleUrl: './celebracion.css',
})
export class Celebracion {
  /** Texto del botón: dice adónde se vuelve. */
  readonly salida = input.required<string>();
  readonly cerrada = output<void>();

  private readonly inyector = inject(Injector);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly objetivo = signal<Objetivo | null>(null);
  private readonly todos = signal<readonly Objetivo[]>([]);
  private readonly encendido = signal(false);

  protected readonly fondo = computed(() => `var(--fiesta-${this.objetivo()?.categoria})`);
  protected readonly detalle = computed(() => {
    const o = this.objetivo();
    return o ? detalleCumplido(this.todos(), o) : '';
  });
  protected readonly tramo = computed(() =>
    this.todos().map(({ id, categoria }) => ({
      id,
      categoria,
      progreso: this.encendido() && id === this.objetivo()?.id ? 1 : 0,
    })),
  );

  abrir(objetivo: Objetivo, todos: readonly Objetivo[]): void {
    this.encendido.set(false);
    this.objetivo.set(objetivo);
    this.todos.set(todos);
    const dialogo = this.dialogo().nativeElement;
    dialogo.showModal();
    afterNextRender(
      () => {
        // Medir obliga a dibujar el tramo apagado: sin eso no habría transición al encenderlo.
        dialogo.getBoundingClientRect();
        this.encendido.set(true);
        dialogo.querySelector('button')?.focus();
      },
      { injector: this.inyector },
    );
  }
}
