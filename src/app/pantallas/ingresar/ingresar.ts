import { Component, effect, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Sesion } from '../../datos/sesion';
import { Boton } from '../../ui/boton/boton';

@Component({
  selector: 'app-ingresar',
  imports: [ReactiveFormsModule, Boton],
  templateUrl: './ingresar.html',
  styleUrl: './ingresar.css',
})
export class Ingresar {
  private readonly sesion = inject(Sesion);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly formulario = new FormGroup({
    mail: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    clave: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly enviando = signal(false);
  protected readonly claveVisible = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const router = inject(Router);
    // Cubre el ingreso y también una sesión que se recupera sola al volver la conexión.
    effect(() => {
      if (this.sesion.activa()) router.navigateByUrl('/');
    });
  }

  protected falla(campo: 'mail' | 'clave'): boolean {
    const control = this.formulario.controls[campo];
    return control.touched && control.invalid;
  }

  protected async enviar(): Promise<void> {
    if (this.enviando()) return;
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      const primero = this.falla('mail') ? 'mail' : 'clave';
      this.elemento.nativeElement.querySelector<HTMLInputElement>(`#${primero}`)?.focus();
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    const { mail, clave } = this.formulario.getRawValue();
    this.error.set(await this.sesion.ingresar(mail.trim(), clave));
    this.enviando.set(false);
  }
}
