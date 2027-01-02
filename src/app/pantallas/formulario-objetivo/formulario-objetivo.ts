import { Location } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import {
  Borrador,
  borradorDe,
  borradorNuevo,
  conAnio,
  empiezaEnNegativo,
  Errores,
  erroresPaso1,
  erroresPaso2,
  periodosDe,
  smart,
  Tipo,
} from '../../dominio/borrador';
import { estaCerrado } from '../../dominio/cierre';
import { aniosParaCargar, aniosParaElegir, hoyLocal, yaPaso } from '../../dominio/fechas';
import {
  avancesQuePierde,
  describirPerdida,
  Dificultad,
  NOMBRE_CATEGORIA,
} from '../../dominio/objetivo';
import { CATEGORIAS } from '../../dominio/tipos';
import { MAX_OBJETIVOS_POR_CATEGORIA } from '../../dominio/vitral';
import { Avisos } from '../../ui/aviso/aviso';
import { Boton } from '../../ui/boton/boton';
import { Confirmar } from '../../ui/confirmar/confirmar';
import { Segmentos } from '../../ui/segmentos/segmentos';

const EJEMPLO = 'Cocinar en casa 4 noches por semana';
type Plazo = 'fin' | 'mitad' | 'otra';

/** Alta y edición: son el mismo formulario de dos pasos. */
@Component({
  selector: 'app-formulario-objetivo',
  imports: [RouterLink, Boton, Confirmar, Segmentos],
  templateUrl: './formulario-objetivo.html',
  styleUrl: './formulario-objetivo.css',
})
export class FormularioObjetivo {
  /** Solo al editar. */
  readonly id = input<string>();
  readonly anio = input<string>();
  readonly categoria = input<string>();
  /** El paso va en la dirección: el gesto de volver del celular lleva al paso 1, no afuera. */
  readonly paso = input<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly router = inject(Router);
  private readonly ubicacion = inject(Location);
  private readonly avisos = inject(Avisos);
  private readonly inyector = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly dialogo = viewChild(Confirmar);

  private readonly hoy = hoyLocal();
  protected readonly ejemplo = EJEMPLO;
  protected readonly maximo = MAX_OBJETIVOS_POR_CATEGORIA;
  protected readonly anios = aniosParaElegir(this.hoy);
  protected readonly tipos: { valor: Tipo; texto: string }[] = [
    { valor: 'cantidad', texto: 'Cantidad' },
    { valor: 'frecuencia', texto: 'Frecuencia' },
    { valor: 'cambio', texto: 'Cambio' },
    { valor: 'pasos', texto: 'Pasos' },
  ];
  protected readonly periodos: { valor: 'semana' | 'mes'; texto: string }[] = [
    { valor: 'semana', texto: 'Semana' },
    { valor: 'mes', texto: 'Mes' },
  ];
  protected readonly dificultades: { valor: Dificultad; texto: string }[] = [
    { valor: 'facil', texto: 'Fácil' },
    { valor: 'desafiante', texto: 'Desafiante' },
    { valor: 'muy_dificil', texto: 'Muy difícil' },
  ];

  protected readonly original = resource({
    params: () => this.id(),
    loader: ({ params }) => this.datos.traer(params),
  });
  protected readonly editado = computed(() =>
    this.original.hasValue() ? this.original.value() : null,
  );

  protected readonly borrador = linkedSignal<Borrador>(() => {
    const original = this.editado();
    if (original) return borradorDe(original);
    const anio = this.anios.find((a) => String(a) === this.anio()) ?? aniosParaCargar(this.hoy)[0];
    return {
      ...borradorNuevo(crypto.randomUUID(), anio, this.hoy),
      categoria: CATEGORIAS.find((c) => c === this.categoria()) ?? null,
    };
  });

  /** Los objetivos del año, para no ofrecer una categoría llena. Si falla, frena la base. */
  private readonly delAnio = resource({
    params: () => this.borrador().anio,
    loader: ({ params }) => this.datos.traerAnio(params),
  });
  protected readonly categorias = computed(() => {
    const otros = this.delAnio.hasValue()
      ? this.delAnio.value().filter((o) => o.id !== this.borrador().id)
      : [];
    return CATEGORIAS.map((valor) => ({
      valor,
      nombre: NOMBRE_CATEGORIA[valor],
      llena: otros.filter((o) => o.categoria === valor).length >= MAX_OBJETIVOS_POR_CATEGORIA,
    }));
  });
  protected readonly llenas = computed(() =>
    this.categorias()
      .filter((c) => c.llena)
      .map((c) => c.nombre)
      .join(', '),
  );

  private readonly paso1Listo = signal(false);
  protected readonly pasoActual = computed<1 | 2>(() =>
    this.paso1Listo() && this.paso() === '2' ? 2 : 1,
  );
  protected readonly errores = computed<Errores>(() => {
    const b = this.borrador();
    if (this.pasoActual() === 2) return erroresPaso2(b);
    const errores = erroresPaso1(b);
    if (this.delAnio.hasValue() && estaCerrado(b.anio, this.delAnio.value(), this.hoy)) {
      errores.categoria = `Ya cerraste ${b.anio}. Reabrilo desde "Años" para sumar objetivos.`;
    }
    if (this.categorias().some((c) => c.llena && c.valor === b.categoria)) {
      errores.categoria = `Ya tiene ${MAX_OBJETIVOS_POR_CATEGORIA} objetivos. Elegí otra.`;
    }
    return errores;
  });
  private readonly intentado = signal<number>(0);
  private readonly tocados = signal<ReadonlySet<string>>(new Set());

  protected readonly letras = computed(() => smart(this.borrador(), this.pasoActual()));
  protected readonly smartListas = computed(
    () =>
      this.letras()
        .filter((l) => l.listo)
        .map((l) => l.nombre)
        .join(', ') || 'ninguna todavía',
  );
  protected readonly negativo = computed(() => empiezaEnNegativo(this.borrador().titulo));
  protected readonly cuantosPeriodos = computed(() => periodosDe(this.borrador()));
  protected readonly consejo = computed(() => {
    switch (this.borrador().dificultad) {
      case 'facil':
        return 'Si te sobra, animate a subirlo.';
      case 'desafiante':
        return 'Buen punto: exige, pero se puede.';
      case 'muy_dificil':
        return 'Probá achicarlo un poco. Siempre lo podés subir después.';
      default:
        return 'Elegí con sinceridad, solo vos lo ves.';
    }
  });

  protected readonly plazos = computed(() => {
    const { anio, empiezaEn } = this.borrador();
    const plazos: { valor: Plazo; texto: string }[] = [{ valor: 'fin', texto: '31 dic' }];
    if (empiezaEn <= `${anio}-06-30`) plazos.push({ valor: 'mitad', texto: '30 jun' });
    return [...plazos, { valor: 'otra' as const, texto: 'Otra fecha' }];
  });
  private readonly otraFecha = signal(false);
  protected readonly plazo = computed<Plazo>(() => {
    const { anio, terminaEn } = this.borrador();
    if (this.otraFecha()) return 'otra';
    if (terminaEn === `${anio}-12-31`) return 'fin';
    return terminaEn === `${anio}-06-30` ? 'mitad' : 'otra';
  });

  private readonly avances = computed(() => {
    const original = this.editado();
    return original ? avancesQuePierde(original) : 0;
  });
  /** Con avances cargados, otro tipo de medición los dejaría sin sentido. */
  protected readonly tipoFijo = computed(() => this.avances() > 0);
  protected readonly perdida = computed(() => describirPerdida(this.avances()));

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly borrando = signal(false);
  protected readonly errorBorrar = signal<string | null>(null);

  constructor() {
    // Un objetivo cerrado es de solo lectura, aunque se llegue por la dirección.
    effect(() => {
      if (this.editado()?.cierre) this.salir();
    });
    // Al pasar de paso cambia toda la pantalla: se vuelve arriba y se avisa con el foco.
    let anterior = 1;
    effect(() => {
      const paso = this.pasoActual();
      if (paso === anterior) return;
      anterior = paso;
      this.error.set(null);
      this.enfocar('h1');
    });
  }

  protected poner(cambios: Partial<Borrador>): void {
    this.borrador.update((b) => ({ ...b, ...cambios }));
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }

  protected tocar(campo: keyof Borrador): void {
    this.tocados.update((t) => new Set(t).add(campo));
  }

  /** El error se muestra al salir del campo o al intentar seguir, nunca mientras se escribe. */
  protected falla(campo: keyof Borrador): string | null {
    const visible = this.intentado() >= this.pasoActual() || this.tocados().has(campo);
    return (visible && this.errores()[campo]) || null;
  }

  protected elegirAnio(anio: number): void {
    this.otraFecha.set(false);
    this.borrador.update((b) => conAnio(b, anio, this.hoy));
  }

  protected usarEjemplo(): void {
    this.poner({ titulo: EJEMPLO, tipo: 'frecuencia', veces: '4', periodo: 'semana' });
  }

  protected elegirTipo(tipo: Tipo | null): void {
    if (!tipo) return;
    this.poner({ tipo });
    if (tipo === 'pasos' && this.borrador().pasos.length === 0) this.agregarPaso(false);
  }

  protected elegirPlazo(plazo: Plazo | null): void {
    const { anio } = this.borrador();
    this.otraFecha.set(plazo === 'otra');
    if (plazo === 'fin') this.poner({ terminaEn: `${anio}-12-31` });
    if (plazo === 'mitad') this.poner({ terminaEn: `${anio}-06-30` });
  }

  protected agregarPaso(enfocar = true): void {
    const id = crypto.randomUUID();
    this.poner({ pasos: [...this.borrador().pasos, { id, titulo: '' }] });
    if (enfocar) this.enfocar(`#paso-${id}`);
  }

  protected escribirPaso(id: string, titulo: string): void {
    this.poner({ pasos: this.borrador().pasos.map((p) => (p.id === id ? { id, titulo } : p)) });
  }

  protected quitarPaso(id: string): void {
    this.poner({ pasos: this.borrador().pasos.filter((p) => p.id !== id) });
    this.enfocar('#agregar-paso');
  }

  /** Enter en un paso agrega el siguiente, en vez de enviar el formulario. */
  protected enterEnPaso(evento: Event): void {
    evento.preventDefault();
    this.agregarPaso();
  }

  protected volver(): void {
    if (this.pasoActual() === 2) this.ubicacion.back();
    else this.salir();
  }

  protected async seguir(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.guardando()) return;
    const paso = this.pasoActual();
    this.intentado.set(paso);
    if (Object.keys(this.errores()).length > 0) {
      this.enfocar('[aria-invalid="true"], [data-falla] input:not(:disabled)');
      return;
    }
    if (paso === 1) {
      this.paso1Listo.set(true);
      this.router.navigate([], { queryParams: { paso: 2 }, queryParamsHandling: 'merge' });
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const editando = this.id() !== undefined;
    const borrador = this.borrador();
    const error = await (editando ? this.datos.editar(borrador) : this.datos.crear(borrador));
    this.guardando.set(false);
    if (error) {
      this.error.set(error);
      this.delAnio.reload();
      return;
    }
    this.avisos.mostrar(editando ? 'Cambios guardados' : 'Objetivo creado');
    this.salir(true);
  }

  protected confirmarBorrado(): void {
    this.errorBorrar.set(null);
    this.dialogo()?.abrir();
  }

  protected async borrar(): Promise<void> {
    if (this.borrando()) return;
    this.borrando.set(true);
    this.errorBorrar.set(null);
    const error = await this.datos.borrar(this.borrador().id);
    this.borrando.set(false);
    if (error) {
      this.errorBorrar.set(error);
      return;
    }
    this.avisos.mostrar('Objetivo eliminado');
    this.irALista(false);
  }

  /** Al editar se vuelve al objetivo; al crear, a la lista. */
  private salir(guardado = false): void {
    const id = this.editado()?.id;
    if (id) this.router.navigate(['/objetivos', id], { replaceUrl: true });
    else this.irALista(guardado);
  }

  /** Reemplaza la entrada del historial: "atrás" no vuelve a un formulario ya guardado. */
  private irALista(guardado: boolean): void {
    const { anio } = this.borrador();
    // Los años que ya pasaron se miran desde "Años"; uno vacío no tiene nada para mostrar.
    if (yaPaso(anio, this.hoy)) {
      const hayObjetivos = guardado || (this.delAnio.hasValue() && this.delAnio.value().length > 0);
      this.router.navigate(hayObjetivos ? ['/anios', anio] : ['/anios'], { replaceUrl: true });
      return;
    }
    this.router.navigate(['/objetivos'], {
      queryParams: { anio },
      replaceUrl: true,
    });
  }

  private enfocar(selector: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.inyector },
    );
  }
}
