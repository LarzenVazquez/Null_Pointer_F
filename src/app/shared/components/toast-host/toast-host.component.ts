import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { ETIQUETA_TOAST, ToastService } from '@core/services/toast.service';

/**
 * Contenedor de los toasts. Estética de terminal, igual que el resto de la plataforma:
 * etiqueta ASCII ([ OK ], [ ERR ], [ !! ]), tipografía monoespaciada, fondo #1A1A1A y un
 * borde izquierdo con el color del tipo. Sin emojis.
 */
@Component({
  selector: 'app-toast-host',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="np-toasts" aria-live="polite" aria-label="Avisos">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="np-toast"
          [class.ok]="t.tipo === 'ok'"
          [class.error]="t.tipo === 'error'"
          [class.aviso]="t.tipo === 'aviso'"
          [class.confirmar]="!!t.confirmacion"
          [attr.role]="t.confirmacion ? 'alertdialog' : t.tipo === 'error' ? 'alert' : 'status'"
        >
          <div class="np-toast-linea">
            <span class="np-toast-tag">{{ etiqueta[t.tipo] }}</span>
            <span class="np-toast-msg">{{ t.mensaje }}</span>
            @if (!t.confirmacion) {
              <button type="button" class="np-toast-x" aria-label="Cerrar aviso" (click)="toast.cerrar(t.id)">[x]</button>
            }
          </div>

          @if (t.confirmacion; as c) {
            <div class="np-toast-acciones">
              <button type="button" class="np-toast-btn" (click)="toast.responder(t.id, false)">
                &lt; {{ c.cancelar }}
              </button>
              <button
                type="button"
                class="np-toast-btn principal"
                [class.peligro]="c.peligro"
                (click)="toast.responder(t.id, true)"
              >
                {{ c.aceptar }} &gt;
              </button>
            </div>
          }

          @if (!t.confirmacion) {
            <div class="np-toast-barra" [class]="'dur-' + t.tipo"></div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .np-toasts {
        position: fixed;
        top: 88px;
        right: 20px;
        z-index: 2100;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: min(420px, calc(100vw - 32px));
        pointer-events: none;
      }
      .np-toast {
        --tono: #888;
        pointer-events: auto;
        position: relative;
        overflow: hidden;
        background: #1a1a1a;
        border: 1px solid #333;
        border-left: 3px solid var(--tono);
        color: #f5f5f5;
        font-family: var(--font-mono, 'Space Mono', monospace);
        font-size: 13px;
        line-height: 1.5;
        padding: 12px 14px;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
        animation: entrar 0.18s ease-out;
      }
      .np-toast.ok { --tono: var(--np-accent, #c8ff00); }
      .np-toast.error { --tono: #ff4d00; }
      .np-toast.aviso { --tono: #ffd166; }
      .np-toast.confirmar { border-color: var(--tono); }

      .np-toast-linea { display: flex; gap: 10px; align-items: flex-start; }
      .np-toast-tag {
        color: var(--tono);
        font-weight: 700;
        letter-spacing: 1px;
        white-space: nowrap;
      }
      .np-toast-msg { flex: 1; word-break: break-word; }
      .np-toast-x {
        background: none;
        border: 0;
        color: #888;
        font: inherit;
        cursor: pointer;
        padding: 0 2px;
        &:hover { color: var(--tono); }
      }

      .np-toast-acciones {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
      }
      .np-toast-btn {
        font: inherit;
        font-size: 12px;
        letter-spacing: 1px;
        text-transform: uppercase;
        cursor: pointer;
        padding: 8px 12px;
        min-height: 36px;
        background: transparent;
        color: #f5f5f5;
        border: 1px solid #444;
        &:hover { border-color: var(--np-accent, #c8ff00); color: var(--np-accent, #c8ff00); }
        &.principal { background: var(--np-accent, #c8ff00); border-color: var(--np-accent, #c8ff00); color: #0a0a0a; font-weight: 700; }
        &.principal.peligro { background: #ff4d00; border-color: #ff4d00; color: #0a0a0a; }
        &.principal:hover { filter: brightness(1.1); color: #0a0a0a; }
      }

      /* Barra que se vacía mientras el aviso sigue en pantalla */
      .np-toast-barra {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 2px;
        width: 100%;
        background: var(--tono);
        transform-origin: left;
        animation: vaciar linear forwards;
      }
      .dur-ok { animation-duration: 3.5s; }
      .dur-info { animation-duration: 4s; }
      .dur-aviso { animation-duration: 5s; }
      .dur-error { animation-duration: 6s; }

      @keyframes entrar { from { opacity: 0; transform: translateX(16px); } to { opacity: 1; transform: none; } }
      @keyframes vaciar { from { transform: scaleX(1); } to { transform: scaleX(0); } }

      @media (max-width: 560px) {
        .np-toasts { top: auto; bottom: 12px; right: 12px; left: 12px; width: auto; }
      }
      @media (prefers-reduced-motion: reduce) {
        .np-toast, .np-toast-barra { animation: none; }
      }
    `,
  ],
})
export class ToastHostComponent {
  readonly toast = inject(ToastService);
  readonly etiqueta = ETIQUETA_TOAST;

  /** Escape responde "cancelar" a la confirmación abierta. */
  @HostListener('document:keydown.escape')
  alEscape(): void {
    const abierta = this.toast.toasts().find((t) => t.confirmacion);
    if (abierta) this.toast.responder(abierta.id, false);
  }
}
