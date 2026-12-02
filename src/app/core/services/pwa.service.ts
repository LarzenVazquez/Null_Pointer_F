import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

/** Evento que Chrome/Edge disparan cuando la app cumple los requisitos para instalarse. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Capacidades PWA de la plataforma:
 * - Instalación (beforeinstallprompt / appinstalled).
 * - Estado de la red (online / offline) para avisar que se muestran datos guardados.
 * - Actualizaciones del service worker (nueva versión lista → botón "Actualizar").
 *
 * En el servidor (SSR / prerender) no hay window ni service worker: todo queda en su valor
 * inicial y no se registra ningún listener.
 */
@Injectable({ providedIn: 'root' })
export class PwaService {
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly swUpdate = inject(SwUpdate);
  private readonly destroyRef = inject(DestroyRef);

  private eventoInstalacion: BeforeInstallPromptEvent | null = null;

  /** true si el navegador ofreció instalar la app y todavía no se instala. */
  readonly puedeInstalar = signal(false);
  /** true cuando la app corre instalada (ventana propia, sin barra del navegador). */
  readonly instalada = signal(false);
  readonly enLinea = signal(true);
  /** Hay una versión nueva descargada; se aplica al recargar. */
  readonly actualizacionLista = signal(false);

  readonly sinConexion = computed(() => !this.enLinea());

  constructor() {
    if (!this.esNavegador) return;

    this.enLinea.set(navigator.onLine);
    this.instalada.set(
      window.matchMedia?.('(display-mode: standalone)').matches ||
        // Safari en iOS
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    );

    const alCambiarRed = () => this.enLinea.set(navigator.onLine);
    const alOfrecerInstalacion = (e: Event) => {
      e.preventDefault(); // se muestra nuestro botón en lugar del mini-infobar del navegador
      this.eventoInstalacion = e as BeforeInstallPromptEvent;
      this.puedeInstalar.set(true);
    };
    const alInstalar = () => {
      this.eventoInstalacion = null;
      this.puedeInstalar.set(false);
      this.instalada.set(true);
    };

    window.addEventListener('online', alCambiarRed);
    window.addEventListener('offline', alCambiarRed);
    window.addEventListener('beforeinstallprompt', alOfrecerInstalacion);
    window.addEventListener('appinstalled', alInstalar);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('online', alCambiarRed);
      window.removeEventListener('offline', alCambiarRed);
      window.removeEventListener('beforeinstallprompt', alOfrecerInstalacion);
      window.removeEventListener('appinstalled', alInstalar);
    });

    if (this.swUpdate.isEnabled) {
      const sub = this.swUpdate.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => this.actualizacionLista.set(true));
      this.destroyRef.onDestroy(() => sub.unsubscribe());

      // Si el worker quedó en un estado inválido (caché corrupta), se recarga limpio.
      const subRoto = this.swUpdate.unrecoverable.subscribe(() => location.reload());
      this.destroyRef.onDestroy(() => subRoto.unsubscribe());
    }
  }

  /** Muestra el diálogo nativo de instalación. Devuelve true si el Usuario aceptó. */
  async instalar(): Promise<boolean> {
    const evento = this.eventoInstalacion;
    if (!evento) return false;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    this.eventoInstalacion = null;
    this.puedeInstalar.set(false);
    return outcome === 'accepted';
  }

  /** Activa la versión nueva y recarga la página. */
  async actualizar(): Promise<void> {
    if (!this.esNavegador) return;
    try {
      if (this.swUpdate.isEnabled) await this.swUpdate.activateUpdate();
    } finally {
      location.reload();
    }
  }

  descartarActualizacion(): void {
    this.actualizacionLista.set(false);
  }
}
