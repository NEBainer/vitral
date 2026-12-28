import {
  Component,
  computed,
  DestroyRef,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import {
  compararVitral,
  describirGuardado,
  enVitral,
  pideAvances,
  progresoDe,
  resumenAvance,
} from '../../dominio/anotar';
import { aniosParaCargar, hoyLocal, nombreMes } from '../../dominio/fechas';
import { NOMBRE_CATEGORIA, Objetivo } from '../../dominio/objetivo';
import { sonidoDeAvance } from '../../dominio/sonidos';
import { CATEGORIAS } from '../../dominio/tipos';
import { construirVitral } from '../../dominio/vitral';
import { Avisos } from '../../ui/aviso/aviso';
import { Boton } from '../../ui/boton/boton';
import { BotonSonido, Sonidos } from '../../ui/sonido/sonido';
import { Vitral } from '../../ui/vitral/vitral';
import { AnotarAvance, AvanceGuardado } from './anotar-avance';
import { Celebracion } from './celebracion';

@Component({
  selector: 'app-este-anio',
  host: { '(document:visibilitychange)': 'alVolver()' },
  imports: [RouterLink, AnotarAvance, Boton, BotonSonido, Celebracion, Vitral],
  templateUrl: './este-anio.html',
  styleUrl: './este-anio.css',
})
export class EsteAnio {
  private readonly datos = inject(DatosObjetivos);
  private readonly avisos = inject(Avisos);
  private readonly sonidos = inject(Sonidos);
  private readonly hoy = signal(hoyLocal());
  protected readonly hoja = viewChild(AnotarAvance);
  private readonly celebracion = viewChild(Celebracion);

  protected readonly vista = resource({ loader: () => this.traer() });
  protected readonly anio = computed(() =>
    this.vista.hasValue() ? this.vista.value().anio : Number(this.hoy().slice(0, 4)),
  );
  protected readonly objetivos = computed(() =>
    this.vista.hasValue() ? this.vista.value().objetivos : [],
  );
  protected readonly enVitral = computed(() => enVitral(this.objetivos()));
  protected readonly cuenta = computed(() => {
    const { encendidos, total } = construirVitral(this.enVitral());
    return `${encendidos} de ${total} vidrios encendidos`;
  });
  protected readonly activos = computed(() =>
    this.objetivos().some((o) => pideAvances(o, this.hoy())),
  );
  /** Mes en que arranca el primero, para cuando todavía no empezó ninguno. */
  protected readonly empiezan = computed(() => {
    const [primera] = this.objetivos()
      .map((o) => o.empiezaEn)
      .sort();
    return primera ? nombreMes(primera) : '';
  });
  protected readonly filas = computed(() =>
    CATEGORIAS.map((categoria) => {
      const propios = this.objetivos().filter((o) => o.categoria === categoria);
      const nombre = NOMBRE_CATEGORIA[categoria];
      const detalle = propios.map((o) => `${o.titulo}: ${resumenAvance(o)}`).join('. ');
      return {
        categoria,
        nombre,
        activa: propios.some((o) => pideAvances(o, this.hoy())),
        barras: propios.map((o) => ({ id: o.id, porcentaje: progresoDe(o) * 100 })),
        descripcion: `${nombre}. ${detalle}`,
      };
    }),
  );

  /** Mientras se deshace no se anota: los dos cambios se pisarían. */
  protected readonly deshaciendo = signal(false);
  /** Aviso que espera a que se cierre la celebración, que lo taparía. */
  private pendiente: (() => void) | null = null;

  constructor() {
    // "Deshacer" actualiza esta pantalla: si la persona se va, deja de ofrecerse.
    inject(DestroyRef).onDestroy(() => this.avisos.cerrar());
  }

  /** La app instalada queda abierta de un día para el otro: al volver, puede ser otro año. */
  protected alVolver(): void {
    // Con algo abierto no se toca nada: se perdería lo que se está cargando.
    if (document.hidden || this.hoy() === hoyLocal() || document.querySelector('dialog[open]')) {
      return;
    }
    this.hoy.set(hoyLocal());
    this.vista.reload();
  }

  protected alGuardar(cambio: AvanceGuardado): void {
    const antes = this.objetivos();
    this.reemplazar(cambio.despues);
    const efecto = compararVitral(antes, this.objetivos(), cambio.despues.id);
    const avisar = () => this.ofrecerDeshacer(describirGuardado(efecto), cambio);
    this.sonidos.tocar(sonidoDeAvance({ categoria: cambio.despues.categoria, ...efecto }));
    if (efecto.cumplido) {
      this.pendiente = avisar;
      this.celebracion()?.abrir(cambio.despues, this.objetivos());
    } else {
      avisar();
    }
  }

  protected alCerrarCelebracion(): void {
    this.pendiente?.();
    this.pendiente = null;
  }

  private ofrecerDeshacer(texto: string, cambio: AvanceGuardado): void {
    this.avisos.mostrar(texto, { texto: 'Deshacer', hacer: () => this.deshacer(cambio) });
  }

  private async deshacer(cambio: AvanceGuardado): Promise<void> {
    this.deshaciendo.set(true);
    this.sonidos.preparar('deshacer');
    const error = await this.datos.guardarAvance(cambio.despues, cambio.antes);
    this.deshaciendo.set(false);
    if (error) {
      this.ofrecerDeshacer(`No se deshizo. ${error}`, cambio);
      return;
    }
    this.reemplazar(cambio.antes);
    this.sonidos.tocar('deshacer');
    this.avisos.mostrar('Avance deshecho');
  }

  private reemplazar(objetivo: Objetivo): void {
    this.vista.update((v) => {
      if (!v) return v;
      return { ...v, objetivos: v.objetivos.map((o) => (o.id === objetivo.id ? objetivo : o)) };
    });
  }

  /** En diciembre, si este año no tiene objetivos, se muestra el que viene ya preparado. */
  private async traer(): Promise<{ anio: number; objetivos: Objetivo[] }> {
    const [anio, proximo] = aniosParaCargar(this.hoy());
    const objetivos = await this.datos.traerAnio(anio);
    if (objetivos.length === 0 && proximo) {
      const delProximo = await this.datos.traerAnio(proximo);
      if (delProximo.length > 0) return { anio: proximo, objetivos: delProximo };
    }
    return { anio, objetivos };
  }
}
