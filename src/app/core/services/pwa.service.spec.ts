import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { EMPTY, Subject } from 'rxjs';
import { PwaService } from './pwa.service';

/** Capacidades PWA: estado de la red, instalación y aviso de versión nueva. */
describe('PwaService', () => {
  let versiones: Subject<unknown>;

  function crear(swHabilitado = true): PwaService {
    versiones = new Subject();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: swHabilitado,
            versionUpdates: versiones,
            unrecoverable: EMPTY,
            activateUpdate: () => Promise.resolve(true),
          },
        },
      ],
    });
    return TestBed.inject(PwaService);
  }

  it('detecta cuando se pierde y se recupera la conexión', () => {
    const pwa = crear();
    spyOnProperty(navigator, 'onLine').and.returnValue(false);
    window.dispatchEvent(new Event('offline'));
    expect(pwa.sinConexion()).toBeTrue();

    (Object.getOwnPropertyDescriptor(navigator, 'onLine')?.get as jasmine.Spy).and.returnValue(true);
    window.dispatchEvent(new Event('online'));
    expect(pwa.sinConexion()).toBeFalse();
  });

  it('ofrece instalar cuando el navegador lo permite y usa el diálogo nativo', async () => {
    const pwa = crear();
    const evento = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: string }>;
    };
    evento.prompt = jasmine.createSpy('prompt').and.resolveTo();
    evento.userChoice = Promise.resolve({ outcome: 'accepted' });

    window.dispatchEvent(evento);
    expect(pwa.puedeInstalar()).toBeTrue();

    const aceptado = await pwa.instalar();
    expect(evento.prompt).toHaveBeenCalled();
    expect(aceptado).toBeTrue();
    expect(pwa.puedeInstalar()).toBeFalse();
  });

  it('avisa cuando hay una versión nueva lista', () => {
    const pwa = crear();
    expect(pwa.actualizacionLista()).toBeFalse();
    versiones.next({ type: 'VERSION_DETECTED' });
    expect(pwa.actualizacionLista()).toBeFalse();
    versiones.next({ type: 'VERSION_READY' });
    expect(pwa.actualizacionLista()).toBeTrue();
  });

  it('sin service worker (desarrollo) no falla', () => {
    const pwa = crear(false);
    expect(pwa.actualizacionLista()).toBeFalse();
  });
});
