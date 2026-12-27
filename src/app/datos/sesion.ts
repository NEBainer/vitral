import { computed, inject, Injectable, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { mensajeDeError } from './errores';
import { SUPABASE } from './supabase';

/** Quién está usando la app. Supabase guarda la sesión en el dispositivo y la renueva solo. */
@Injectable({ providedIn: 'root' })
export class Sesion {
  private readonly auth = inject(SUPABASE).auth;
  /** `undefined` mientras se lee la sesión guardada; `null` si no hay. */
  private readonly actual = signal<Session | null | undefined>(undefined);

  readonly cargando = computed(() => this.actual() === undefined);
  readonly activa = computed(() => !!this.actual());
  readonly mail = computed(() => this.actual()?.user.email ?? '');

  /** Se resuelve cuando ya se sabe si hay sesión. Los guards la esperan. */
  readonly lista = new Promise<void>((resolver) => {
    this.auth.onAuthStateChange((_evento, sesion) => {
      this.actual.set(sesion);
      resolver();
    });
  });

  /** Devuelve el mensaje de error, o `null` si entró. */
  async ingresar(mail: string, clave: string): Promise<string | null> {
    const { error } = await this.auth.signInWithPassword({ email: mail, password: clave });
    return error ? mensajeDeError(error) : null;
  }

  /** Sale solo de este dispositivo: por defecto Supabase cierra también los demás. */
  async salir(): Promise<string | null> {
    const { error } = await this.auth.signOut({ scope: 'local' });
    return error ? mensajeDeError(error) : null;
  }
}
