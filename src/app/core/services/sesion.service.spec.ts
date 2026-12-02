import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '@environments/environment';
import { SesionService } from './sesion.service';

/**
 * Renovación de la sesión: solo se cierra si el servidor rechaza la cookie.
 * Sin conexión o con el backend caído la sesión local se conserva (PWA offline).
 */
describe('SesionService', () => {
  let servicio: SesionService;
  let http: HttpTestingController;
  let expiro: boolean;
  const url = `${environment.apiUrl}/auth/refresh`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(SesionService);
    http = TestBed.inject(HttpTestingController);
    expiro = false;
    servicio.expirada$.subscribe(() => (expiro = true));
    localStorage.removeItem('np_auth_token');
  });

  afterEach(() => http.verify());

  it('guarda el token nuevo al renovar', async () => {
    const p = servicio.renovar();
    http.expectOne(url).flush({ ok: true, accessToken: 'nuevo', usuario: { id: 1 } });
    await p;
    expect(localStorage.getItem('np_auth_token')).toBe('nuevo');
    expect(expiro).toBeFalse();
  });

  it('cierra la sesión si el servidor responde 401', async () => {
    const p = servicio.renovar();
    http.expectOne(url).flush({ ok: false }, { status: 401, statusText: 'Unauthorized' });
    await expectAsync(p).toBeRejected();
    expect(expiro).toBeTrue();
  });

  it('conserva la sesión sin conexión (status 0)', async () => {
    const p = servicio.renovar();
    http.expectOne(url).error(new ProgressEvent('error'));
    await expectAsync(p).toBeRejected();
    expect(expiro).toBeFalse();
  });

  it('conserva la sesión si el backend está caído (503)', async () => {
    const p = servicio.renovar();
    http.expectOne(url).flush('', { status: 503, statusText: 'Service Unavailable' });
    await expectAsync(p).toBeRejected();
    expect(expiro).toBeFalse();
  });

  it('varias renovaciones simultáneas hacen una sola petición', async () => {
    const a = servicio.renovar();
    const b = servicio.renovar();
    http.expectOne(url).flush({ ok: true, accessToken: 't', usuario: { id: 1 } });
    expect(await a).toBe(await b);
  });
});
