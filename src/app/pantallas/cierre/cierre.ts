import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { enVitral } from '../../dominio/anotar';
import {
  balance,
  cierreSugerido,
  contarCumplidos,
  enOrden,
  estaCerrado,
  OPCIONES_CIERRE,
  puedeCerrarse,
  siguientePendiente,
} from '../../dominio/cierre';
import { hoyLocal } from '../../dominio/fechas';
import { Objetivo } from '../../dominio/objetivo';
import { Cierre } from '../../dominio/tipos';
import { Boton } from '../../ui/boton/boton';
import { Sonidos } from '../../ui/sonido/sonido';
import { Vitral } from '../../ui/vitral/vitral';

interface Respuesta {
  cierre: Cierre | null;
  aprendizaje: string;
}

/** Recorre el año objetivo por objetivo. Cada uno se guarda al pasar: se puede dejar y retomar. */
@Component({
  selector: 'app-cierre',
  imports: [RouterLink, Boton, Vitral],
  templateUrl: './cierre.html',
  styleUrl: './cierre.css',
})
export class CierreAnio {
  readonly anio = input.required<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly router = inject(Router);
  private readonly sonidos = inject(Sonidos);
  private readonly inyector = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly hoy = hoyLocal();

  protected readonly opciones = OPCIONES_CIERRE;
  protected readonly balance = balance;
  private readonly numero = computed(() => Number(this.anio()));

  protected readonly vista = resource({
    params: () => this.numero(),
    loader: ({ params }) => this.traer(params),
  });
  protected readonly objetivos = computed(() => (this.vista.hasValue() ? this.vista.value() : []));
  protected readonly habilitado = computed(() => puedeCerrarse(this.numero(), this.hoy));
  protected readonly cerrado = computed(() =>
    estaCerrado(this.numero(), this.objetivos(), this.hoy),
  );
  protected readonly cumplidos = computed(() => contarCumplidos(this.objetivos()));
  protected readonly completo = computed(() => enVitral(this.objetivos()));

  protected readonly indice = signal(0);
  protected readonly actual = computed<Objetivo | null>(
    () => this.objetivos()[this.indice()] ?? null,
  );
  /** Solo el tramo del objetivo actual queda encendido. */
  protected readonly tramo = computed(() =>
    this.completo().map((o) => (o.id === this.actual()?.id ? o : { ...o, progreso: 0 })),
  );

  /** Lo elegido y escrito, por objetivo: ir y volver no lo pierde. */
  private readonly respuestas = signal<Record<string, Respuesta>>({});
  protected readonly respuesta = computed<Respuesta>(() => {
    const o = this.actual();
    if (!o) return { cierre: null, aprendizaje: '' };
    return (
      this.respuestas()[o.id] ?? { cierre: cierreSugerido(o), aprendizaje: o.aprendizaje ?? '' }
    );
  });

  protected readonly guardando = signal(false);
  protected readonly saliendo = signal(false);
  protected readonly falta = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Después de un error al salir, el botón deja irse igual. */
  protected readonly salirIgual = signal(false);

  protected poner(cambios: Partial<Respuesta>): void {
    const o = this.actual();
    if (!o) return;
    const respuesta = { ...this.respuesta(), ...cambios };
    this.respuestas.update((r) => ({ ...r, [o.id]: respuesta }));
    if (respuesta.cierre) this.falta.set(false);
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLTextAreaElement).value;
  }

  protected anterior(): void {
    if (!this.guardando()) this.ir(this.indice() - 1);
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    const [o, respuesta] = [this.actual(), this.respuesta()];
    if (this.guardando() || !o) return;
    if (!respuesta.cierre) {
      this.falta.set(true);
      this.enfocar('input[type="radio"]');
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    // El audio solo se habilita dentro del toque, antes de esperar a la base.
    this.sonidos.preparar('cierre-de-ano');
    const error = await this.datos.guardarCierre(o.id, respuesta.cierre, respuesta.aprendizaje);
    this.guardando.set(false);
    if (error) {
      this.error.set(error);
      return;
    }
    this.vista.update((lista) =>
      lista?.map((x) =>
        x.id === o.id
          ? { ...x, cierre: respuesta.cierre, aprendizaje: respuesta.aprendizaje.trim() || null }
          : x,
      ),
    );
    const proximo = siguientePendiente(this.objetivos(), this.indice());
    if (proximo >= 0) {
      this.ir(proximo);
      return;
    }
    this.sonidos.tocar('cierre-de-ano');
    this.enfocar('h1');
  }

  /** Lo escrito se guarda aunque no se haya elegido cómo cierra. */
  protected async salir(): Promise<void> {
    if (this.guardando()) return;
    const [o, { aprendizaje }] = [this.actual(), this.respuesta()];
    const cambio = o && aprendizaje.trim() !== (o.aprendizaje ?? '');
    if (cambio && !this.salirIgual()) {
      this.guardando.set(true);
      this.saliendo.set(true);
      this.error.set(null);
      const error = await this.datos.guardarCierre(o.id, o.cierre, aprendizaje);
      this.guardando.set(false);
      this.saliendo.set(false);
      if (error) {
        this.error.set(error);
        this.salirIgual.set(true);
        return;
      }
    }
    this.router.navigate(['/anios', this.anio()]);
  }

  private ir(indice: number): void {
    this.indice.set(indice);
    this.error.set(null);
    this.falta.set(false);
    this.salirIgual.set(false);
    // Cambia toda la pantalla: el foco va al título para que se lea y se vuelva arriba.
    this.enfocar('h1');
  }

  private async traer(anio: number): Promise<Objetivo[]> {
    if (!Number.isInteger(anio)) return [];
    const objetivos = enOrden(await this.datos.traerAnio(anio));
    this.indice.set(Math.max(0, siguientePendiente(objetivos, -1)));
    return objetivos;
  }

  private enfocar(selector: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.inyector },
    );
  }
}
