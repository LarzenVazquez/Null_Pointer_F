import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ToastService } from './toast.service';

/** Toasts que reemplazan a alert()/confirm() del navegador. */
describe('ToastService', () => {
  let toast: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    toast = TestBed.inject(ToastService);
  });

  it('muestra un aviso y lo quita solo', fakeAsync(() => {
    toast.ok('Reserva cancelada.');
    expect(toast.toasts().length).toBe(1);
    expect(toast.toasts()[0].tipo).toBe('ok');
    tick(3600);
    expect(toast.toasts().length).toBe(0);
  }));

  it('no deja más de 4 avisos en pantalla', () => {
    for (let i = 0; i < 6; i++) toast.info(`aviso ${i}`);
    expect(toast.toasts().length).toBe(4);
    expect(toast.toasts()[0].mensaje).toBe('aviso 2');
  });

  it('confirmar devuelve true al aceptar', async () => {
    const respuesta = toast.confirmar('¿Eliminar?', { aceptar: 'Eliminar', peligro: true });
    const t = toast.toasts()[0];
    expect(t.confirmacion?.aceptar).toBe('Eliminar');
    toast.responder(t.id, true);
    expect(await respuesta).toBeTrue();
    expect(toast.toasts().length).toBe(0);
  });

  it('confirmar devuelve false al cancelar', async () => {
    const respuesta = toast.confirmar('¿Cancelar la reserva?');
    toast.responder(toast.toasts()[0].id, false);
    expect(await respuesta).toBeFalse();
  });

  it('una confirmación nueva cancela la que estaba abierta', async () => {
    const primera = toast.confirmar('primera');
    toast.confirmar('segunda');
    expect(await primera).toBeFalse();
    expect(toast.toasts().length).toBe(1);
    expect(toast.toasts()[0].mensaje).toBe('segunda');
  });

  it('las confirmaciones no se cierran solas', fakeAsync(() => {
    toast.confirmar('¿Seguro?');
    tick(60_000);
    expect(toast.toasts().length).toBe(1);
  }));
});
