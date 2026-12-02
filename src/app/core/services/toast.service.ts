import { Injectable, signal } from '@angular/core';

export type TipoToast = 'ok' | 'error' | 'aviso' | 'info';

export interface Toast {
  id: number;
  tipo: TipoToast;
  mensaje: string;
  /** Solo en confirmaciones: textos de los botones y quién espera la respuesta. */
  confirmacion?: {
    aceptar: string;
    cancelar: string;
    peligro: boolean;
    responder: (aceptado: boolean) => void;
  };
}

/** Etiqueta ASCII de cada tipo, como el resto de la interfaz (sin emojis). */
export const ETIQUETA_TOAST: Record<TipoToast, string> = {
  ok: '[ OK ]',
  error: '[ ERR ]',
  aviso: '[ !! ]',
  info: '[ i ]',
};

const DURACION_MS: Record<TipoToast, number> = {
  ok: 3500,
  info: 4000,
  aviso: 5000,
  error: 6000,
};

/**
 * Avisos tipo toast de la plataforma. Reemplazan a alert()/confirm() del navegador, que
 * rompen el diseño, bloquean la página y no se pueden estilizar.
 *
 * - ok/error/aviso/info: se cierran solos.
 * - confirmar(): toast con dos botones que devuelve una promesa (true = aceptó).
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private siguienteId = 1;
  private readonly temporizadores = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = signal<Toast[]>([]);

  ok(mensaje: string): void {
    this.mostrar('ok', mensaje);
  }

  error(mensaje: string): void {
    this.mostrar('error', mensaje);
  }

  aviso(mensaje: string): void {
    this.mostrar('aviso', mensaje);
  }

  info(mensaje: string): void {
    this.mostrar('info', mensaje);
  }

  /**
   * Pide confirmación al Usuario. No se cierra sola: espera a que elija.
   * Si ya hay una confirmación abierta, la anterior se responde como "cancelar".
   */
  confirmar(
    mensaje: string,
    opciones: { aceptar?: string; cancelar?: string; peligro?: boolean } = {},
  ): Promise<boolean> {
    this.toasts()
      .filter((t) => t.confirmacion)
      .forEach((t) => this.responder(t.id, false));

    return new Promise<boolean>((resolve) => {
      const id = this.siguienteId++;
      this.toasts.update((lista) => [
        ...lista,
        {
          id,
          tipo: opciones.peligro ? 'aviso' : 'info',
          mensaje,
          confirmacion: {
            aceptar: opciones.aceptar ?? 'Aceptar',
            cancelar: opciones.cancelar ?? 'Cancelar',
            peligro: opciones.peligro ?? false,
            responder: resolve,
          },
        },
      ]);
    });
  }

  /** Responde una confirmación y la quita de la pantalla. */
  responder(id: number, aceptado: boolean): void {
    const toast = this.toasts().find((t) => t.id === id);
    this.cerrar(id);
    toast?.confirmacion?.responder(aceptado);
  }

  cerrar(id: number): void {
    const t = this.temporizadores.get(id);
    if (t) clearTimeout(t);
    this.temporizadores.delete(id);
    this.toasts.update((lista) => lista.filter((x) => x.id !== id));
  }

  private mostrar(tipo: TipoToast, mensaje: string): void {
    const id = this.siguienteId++;
    // Máximo 4 avisos a la vez (las confirmaciones no cuentan): el más viejo se va.
    const normales = this.toasts().filter((t) => !t.confirmacion);
    normales.slice(0, Math.max(0, normales.length - 3)).forEach((t) => this.cerrar(t.id));
    this.toasts.update((lista) => [...lista, { id, tipo, mensaje }]);
    if (typeof window !== 'undefined') {
      this.temporizadores.set(
        id,
        setTimeout(() => this.cerrar(id), DURACION_MS[tipo]),
      );
    }
  }
}
