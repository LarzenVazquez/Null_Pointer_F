import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PwaService } from '@core/services/pwa.service';

/**
 * Avisos de la PWA, fijos en la esquina inferior:
 * - Sin conexión: se navega con lo guardado en caché.
 * - Versión nueva lista: botón para actualizar.
 * - Instalar la app (solo si el navegador lo ofrece y el Usuario no lo cerró).
 */
@Component({
  selector: 'app-pwa-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pwa-stack" aria-live="polite">
      @if (pwa.sinConexion()) {
        <div class="pwa-toast pwa-offline" role="status">
          <span class="tag tag-off">[ OFFLINE ]</span>
          <span>Sin conexión · mostrando datos guardados</span>
        </div>
      }

      @if (pwa.actualizacionLista()) {
        <div class="pwa-toast" role="status">
          <span class="tag">[ UPD ]</span>
          <span>Hay una versión nueva de Null Pointer.</span>
          <button type="button" class="btn-accent" (click)="pwa.actualizar()">Actualizar</button>
          <button type="button" class="btn-ghost" aria-label="Cerrar" (click)="pwa.descartarActualizacion()">[x]</button>
        </div>
      }

      @if (pwa.puedeInstalar() && !pwa.instalada() && !cerrado()) {
        <div class="pwa-toast" role="status">
          <span class="tag">[ APP ]</span>
          <span>Instala Null Pointer para reservar más rápido.</span>
          <button type="button" class="btn-accent" (click)="pwa.instalar()">Instalar</button>
          <button type="button" class="btn-ghost" aria-label="Cerrar" (click)="cerrado.set(true)">[x]</button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .pwa-stack {
        position: fixed;
        left: 16px;
        bottom: 16px;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-width: calc(100vw - 32px);
        pointer-events: none;
      }
      .pwa-toast {
        pointer-events: auto;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 10px 14px;
        background: #1a1a1a;
        border: 1px solid #333;
        border-left: 3px solid var(--np-accent, #c8ff00);
        color: #f5f5f5;
        font-family: 'Space Mono', monospace;
        font-size: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
      }
      .pwa-offline {
        border-left-color: #ff4d00;
      }
      .tag {
        color: var(--np-accent, #c8ff00);
        font-weight: 700;
        letter-spacing: 1px;
        white-space: nowrap;
      }
      .tag-off {
        color: #ff4d00;
      }
      button {
        font: inherit;
        cursor: pointer;
        border: 0;
        padding: 6px 10px;
        min-height: 32px;
      }
      .btn-accent {
        background: var(--np-accent, #c8ff00);
        color: #0a0a0a;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .btn-ghost {
        background: transparent;
        color: #888;
      }
      @media (max-width: 480px) {
        .pwa-stack {
          left: 8px;
          right: 8px;
          bottom: 8px;
          max-width: none;
        }
      }
    `,
  ],
})
export class PwaBannerComponent {
  readonly pwa = inject(PwaService);
  readonly cerrado = signal(false);
}
