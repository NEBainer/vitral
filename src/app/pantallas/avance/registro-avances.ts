import { Component, DestroyRef, inject, input, output, signal, viewChild } from '@angular/core';
import { DatosObjetivos } from '../../datos/objetivos';
import { compararVitral, describirGuardado } from '../../dominio/anotar';
import { Objetivo } from '../../dominio/objetivo';
import { sonidoDeAvance } from '../../dominio/sonidos';
import { Categoria } from '../../dominio/tipos';
import { Avisos } from '../../ui/aviso/aviso';
import { Sonidos } from '../../ui/sonido/sonido';
import { AnotarAvance, AvanceGuardado } from './anotar-avance';
import { Celebracion } from './celebracion';

const TEXTO_DESHECHO = { nuevo: 'Avance deshecho', editado: 'Cambio deshecho' };

/** Todo lo que pasa alrededor de un avance: hoja, sonido, celebración y "Deshacer". */
@Component({
  selector: 'app-registro-avances',
  imports: [AnotarAvance, Celebracion],
  template: `
    <app-anotar-avance [objetivos]="objetivos()" (guardado)="alGuardar($event)" />
    <app-celebracion [salida]="salida()" (cerrada)="alCerrarCelebracion()" />
  `,
})
export class RegistroAvances {
  /** Los del año completo: de ellos dependen los vidrios y la celebración. */
  readonly objetivos = input.required<readonly Objetivo[]>();
  /** Botón de la celebración: dice adónde se vuelve. */
  readonly salida = input('Ver mi año');
  /** El objetivo como quedó, ya guardado en la base. */
  readonly cambiado = output<Objetivo>();

  private readonly datos = inject(DatosObjetivos);
  private readonly avisos = inject(Avisos);
  private readonly sonidos = inject(Sonidos);
  private readonly hoja = viewChild.required(AnotarAvance);
  private readonly celebracion = viewChild.required(Celebracion);

  private readonly enCurso = signal(false);
  /** Mientras se deshace no se anota: los dos cambios se pisarían. */
  readonly deshaciendo = this.enCurso.asReadonly();
  /** Aviso que espera a que se cierre la celebración, que lo taparía. */
  private pendiente: (() => void) | null = null;

  constructor() {
    // "Deshacer" actualiza esta pantalla: si la persona se va, deja de ofrecerse.
    inject(DestroyRef).onDestroy(() => this.avisos.cerrar());
  }

  anotar(categoria?: Categoria): void {
    this.hoja().abrir(categoria);
  }

  anotarEn(objetivo: Objetivo): void {
    this.hoja().abrirEn(objetivo);
  }

  editar(objetivo: Objetivo, registroId: string): void {
    this.hoja().editar(objetivo, registroId);
  }

  protected alGuardar(cambio: AvanceGuardado): void {
    // Un "Deshacer" anterior ya no vale: volvería a un estado sin este cambio.
    this.avisos.cerrar();
    const antes = this.objetivos();
    const despues = antes.map((o) => (o.id === cambio.despues.id ? cambio.despues : o));
    this.cambiado.emit(cambio.despues);
    if (cambio.tipo === 'eliminado') {
      this.sonidos.tocar('deshacer');
      this.ofrecerDeshacer('Avance eliminado', cambio);
      return;
    }
    const efecto = compararVitral(antes, despues, cambio.despues.id);
    const avisar = () => this.ofrecerDeshacer(describirGuardado(efecto), cambio);
    this.sonidos.tocar(sonidoDeAvance({ categoria: cambio.despues.categoria, ...efecto }));
    if (efecto.cumplido) {
      this.pendiente = avisar;
      this.celebracion().abrir(cambio.despues, despues);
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
    this.enCurso.set(true);
    this.sonidos.preparar('deshacer');
    const error = await this.datos.guardarAvance(cambio.despues, cambio.antes);
    this.enCurso.set(false);
    if (error) {
      this.ofrecerDeshacer(`No se deshizo. ${error}`, cambio);
      return;
    }
    this.cambiado.emit(cambio.antes);
    this.sonidos.tocar('deshacer');
    this.avisos.mostrar(TEXTO_DESHECHO[cambio.tipo === 'nuevo' ? 'nuevo' : 'editado']);
  }
}
