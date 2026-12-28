import { Component, computed, inject, resource, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { enVitral, pideAvances, progresoDe, resumenAvance } from '../../dominio/anotar';
import { contarCumplidos, estaCerrado, puedeCerrarse } from '../../dominio/cierre';
import { aniosParaCargar, hoyLocal, nombreMes } from '../../dominio/fechas';
import { NOMBRE_CATEGORIA, Objetivo } from '../../dominio/objetivo';
import { CATEGORIAS } from '../../dominio/tipos';
import { construirVitral } from '../../dominio/vitral';
import { Boton } from '../../ui/boton/boton';
import { BotonSonido } from '../../ui/sonido/sonido';
import { Vitral } from '../../ui/vitral/vitral';
import { RegistroAvances } from '../avance/registro-avances';

@Component({
  selector: 'app-este-anio',
  host: { '(document:visibilitychange)': 'alVolver()' },
  imports: [RouterLink, Boton, BotonSonido, RegistroAvances, Vitral],
  templateUrl: './este-anio.html',
  styleUrl: './este-anio.css',
})
export class EsteAnio {
  private readonly datos = inject(DatosObjetivos);
  private readonly hoy = signal(hoyLocal());
  protected readonly registro = viewChild(RegistroAvances);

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
      .filter((o) => o.cierre === null)
      .map((o) => o.empiezaEn)
      .sort();
    return primera ? nombreMes(primera) : '';
  });
  protected readonly cerrado = computed(() =>
    estaCerrado(this.anio(), this.objetivos(), this.hoy()),
  );
  protected readonly cumplidos = computed(() => contarCumplidos(this.objetivos()));
  protected readonly cerrable = computed(
    () => puedeCerrarse(this.anio(), this.hoy()) && !this.cerrado(),
  );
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

  /** La app instalada queda abierta de un día para el otro: al volver, puede ser otro año. */
  protected alVolver(): void {
    // Con algo abierto no se toca nada: se perdería lo que se está cargando.
    if (document.hidden || this.hoy() === hoyLocal() || document.querySelector('dialog[open]')) {
      return;
    }
    this.hoy.set(hoyLocal());
    this.vista.reload();
  }

  protected reemplazar(objetivo: Objetivo): void {
    this.vista.update((v) => {
      if (!v) return v;
      return { ...v, objetivos: v.objetivos.map((o) => (o.id === objetivo.id ? objetivo : o)) };
    });
  }

  /** En diciembre, si este año no tiene objetivos o ya se cerró, se muestra el que viene ya preparado. */
  private async traer(): Promise<{ anio: number; objetivos: Objetivo[] }> {
    const [anio, proximo] = aniosParaCargar(this.hoy());
    const objetivos = await this.datos.traerAnio(anio);
    const terminado = objetivos.length === 0 || estaCerrado(anio, objetivos, this.hoy());
    if (terminado && proximo) {
      const delProximo = await this.datos.traerAnio(proximo);
      if (delProximo.length > 0) return { anio: proximo, objetivos: delProximo };
    }
    return { anio, objetivos };
  }
}
