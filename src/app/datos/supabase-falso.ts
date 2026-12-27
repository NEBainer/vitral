import { AuthChangeEvent, Session } from '@supabase/supabase-js';

export const SESION_DE_PRUEBA = { user: { email: 'ana@ejemplo.com' } } as Session;

type Respuesta = { error: { code?: string; status?: number } | null };
type Avisar = (evento: AuthChangeEvent, sesion: Session | null) => void;

/** Doble de Supabase para los tests: solo la parte de `auth` que usa la app. */
export class SupabaseFalso {
  readonly intentos: { email: string; password: string }[] = [];
  readonly salidas: unknown[] = [];
  respuestaIngreso: Respuesta | Promise<Respuesta> = { error: null };
  respuestaSalida: Respuesta = { error: null };
  private avisar: Avisar = () => {};

  constructor(private readonly inicial: Session | null) {}

  readonly auth = {
    onAuthStateChange: (avisar: Avisar) => {
      this.avisar = avisar;
      queueMicrotask(() => avisar('INITIAL_SESSION', this.inicial));
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
    signInWithPassword: async (datos: { email: string; password: string }) => {
      this.intentos.push(datos);
      const respuesta = await this.respuestaIngreso;
      if (!respuesta.error) this.avisar('SIGNED_IN', SESION_DE_PRUEBA);
      return respuesta;
    },
    signOut: async (opciones: unknown) => {
      this.salidas.push(opciones);
      if (!this.respuestaSalida.error) this.avisar('SIGNED_OUT', null);
      return this.respuestaSalida;
    },
  };

  /** Simula que la sesión se perdió sin que la persona haya salido. */
  vencer(): void {
    this.avisar('SIGNED_OUT', null);
  }
}
