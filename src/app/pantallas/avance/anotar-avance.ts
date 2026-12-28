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
import { DatosObjetivos } from '../../datos/objetivos';
import {
  Anotacion,
  anotacionNueva,
  aplicar,
  erroresAnotacion,
  ErroresAnotacion,
  pideAvances,
  progresoDe,
  resumenAvance,
} from '../../dominio/anotar';
import { anotacionDe, quitar } from '../../dominio/detalle';
import { hoyLocal } from '../../dominio/fechas';
import { leerNumero } from '../../dominio/numeros';
import { describirPlazo, NOMBRE_CATEGORIA, Objetivo } from '../../dominio/objetivo';
import { CATEGORIAS, Categoria } from '../../dominio/tipos';
import { Boton } from '../../ui/boton/boton';
import { Hoja } from '../../ui/hoja/hoja';
import { Sonidos } from '../../ui/sonido/sonido';

/** Un objetivo antes y después de anotar: alcanza para mostrar el cambio y para deshacerlo. */
export interface AvanceGuardado {
  antes: Objetivo;
  despues: Objetivo;
  tipo: 'nuevo' | 'editado' | 'eliminado';
}

@Component({
  selector: 'app-anotar-avance',
  imports: [Boton, Hoja],
  templateUrl: './anotar-avance.html',
  styleUrl: './anotar-avance.css',
})
export class AnotarAvance {
  readonly objetivos = input.required<readonly Objetivo[]>();
  readonly guardado = output<AvanceGuardado>();

  private readonly datos = inject(DatosObjetivos);
  private readonly sonidos = inject(Sonidos);
  private readonly inyector = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly hoja = viewChild.required(Hoja);

  protected readonly resumen = resumenAvance;
  protected readonly plazo = describirPlazo;
  protected readonly pide = pideAvances;

  /** Se renueva al abrir: la app puede quedar abierta de un día para otro. */
  protected readonly hoy = signal(hoyLocal());
  protected readonly categoria = signal<Categoria | null>(null);
  protected readonly objetivo = signal<Objetivo | null>(null);
  protected readonly anotacion = signal<Anotacion | null>(null);
  protected readonly guardando = signal(false);
  protected readonly eliminando = signal(false);
  /** `false` cuando el objetivo ya viene elegido: no hay nada que elegir. */
  protected readonly eligiendo = signal(true);
  protected readonly editando = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly mostrarErrores = signal(false);

  protected readonly categorias = computed(() =>
    CATEGORIAS.filter((c) =>
      this.objetivos().some((o) => o.categoria === c && pideAvances(o, this.hoy())),
    ).map((valor) => ({ valor, nombre: NOMBRE_CATEGORIA[valor] })),
  );
  protected readonly opciones = computed(() =>
    this.objetivos().filter((o) => o.categoria === this.categoria() && o.cierre === null),
  );
  protected readonly errores = computed<ErroresAnotacion>(() => {
    const [o, a] = [this.objetivo(), this.anotacion()];
    return o && a && this.mostrarErrores()
      ? erroresAnotacion(o, a, this.hoy(), this.editando())
      : {};
  });
  protected readonly pasoEditado = computed(
    () => this.objetivo()?.pasos.find((p) => p.id === this.anotacion()?.id)?.titulo,
  );
  protected readonly puedeRestar = computed(
    () => (leerNumero(this.anotacion()?.valor ?? '') ?? 0) > 1,
  );

  /** Sin categoría, propone el primer objetivo que falta cumplir. */
  abrir(categoria?: Categoria): void {
    this.hoy.set(hoyLocal());
    const activos = this.objetivos().filter((o) => pideAvances(o, this.hoy()));
    const primero = activos.find((o) => progresoDe(o) < 1) ?? activos[0];
    if (!primero) return;
    this.limpiar(true, false);
    this.elegirCategoria(categoria ?? primero.categoria);
    this.hoja().abrir();
  }

  abrirEn(objetivo: Objetivo): void {
    this.limpiar(false, false);
    this.elegirObjetivo(objetivo);
    this.hoja().abrir();
  }

  /** `id` es el del avance, o el del paso en un objetivo de pasos. */
  editar(objetivo: Objetivo, id: string): void {
    const anotacion = anotacionDe(objetivo, id);
    if (!anotacion) return;
    this.limpiar(false, true);
    this.objetivo.set(objetivo);
    this.anotacion.set(anotacion);
    this.mostrarErrores.set(false);
    this.hoja().abrir();
  }

  private limpiar(eligiendo: boolean, editando: boolean): void {
    this.hoy.set(hoyLocal());
    this.eligiendo.set(eligiendo);
    this.editando.set(editando);
    this.anotacion.set(null);
    this.guardando.set(false);
    this.eliminando.set(false);
    this.error.set(null);
  }

  protected elegirCategoria(categoria: Categoria): void {
    this.categoria.set(categoria);
    const activos = this.opciones().filter((o) => pideAvances(o, this.hoy()));
    const elegido = activos.find((o) => progresoDe(o) < 1) ?? activos[0];
    if (elegido) this.elegirObjetivo(elegido);
  }

  /** La cantidad depende del objetivo; la fecha y la nota ya escritas se conservan. */
  protected elegirObjetivo(o: Objetivo): void {
    const previa = this.anotacion();
    const nueva = anotacionNueva(crypto.randomUUID(), o, this.hoy());
    this.objetivo.set(o);
    this.anotacion.set(previa ? { ...nueva, fecha: previa.fecha, nota: previa.nota } : nueva);
    this.mostrarErrores.set(false);
  }

  protected poner(cambios: Partial<Anotacion>): void {
    this.anotacion.update((a) => a && { ...a, ...cambios });
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected sumar(cuanto: 1 | -1): void {
    const actual = leerNumero(this.anotacion()?.valor ?? '') ?? 0;
    // Redondea para que 0,1 + 1 no muestre los decimales de más del punto flotante.
    const valor = Math.round(Math.max(1, actual + cuanto) * 1e6) / 1e6;
    this.poner({ valor: String(valor).replace('.', ',') });
  }

  protected tildar(id: string): void {
    const hechos = this.anotacion()?.hechos ?? [];
    this.poner({
      hechos: hechos.includes(id) ? hechos.filter((h) => h !== id) : [...hechos, id],
    });
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    const [antes, anotacion] = [this.objetivo(), this.anotacion()];
    // `disabled` se ve recién en el próximo render: esto frena también un doble toque muy rápido.
    if (this.guardando() || !antes || !anotacion) return;
    this.mostrarErrores.set(true);
    if (Object.keys(this.errores()).length > 0) {
      this.enfocar('[aria-invalid="true"], [data-falla] input');
      return;
    }
    this.guardando.set(true);
    // Antes de esperar a la base: el audio solo se habilita dentro del toque.
    this.sonidos.preparar('avance', `vidrio-${antes.categoria}`, 'objetivo-cumplido');
    this.error.set(null);
    await this.enviar(antes, aplicar(antes, anotacion), this.editando() ? 'editado' : 'nuevo');
  }

  /** No pide confirmación: después se ofrece "Deshacer". */
  protected async eliminar(): Promise<void> {
    const [antes, anotacion] = [this.objetivo(), this.anotacion()];
    if (this.guardando() || !antes || !anotacion) return;
    this.guardando.set(true);
    this.eliminando.set(true);
    this.sonidos.preparar('deshacer');
    this.error.set(null);
    await this.enviar(antes, quitar(antes, anotacion.id), 'eliminado');
  }

  private async enviar(
    antes: Objetivo,
    despues: Objetivo,
    tipo: AvanceGuardado['tipo'],
  ): Promise<void> {
    const error = await this.datos.guardarAvance(antes, despues);
    if (error) {
      this.error.set(error);
      this.guardando.set(false);
      this.eliminando.set(false);
      return;
    }
    // Sigue en "guardando" hasta la próxima vez que se abra: la hoja tarda un poco en bajar.
    this.hoja().cerrar();
    this.guardado.emit({ antes, despues, tipo });
  }

  private enfocar(selector: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.inyector },
    );
  }
}
