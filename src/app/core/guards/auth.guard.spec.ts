import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { authGuard, guestGuard } from './auth.guard';

/** Pruebas de los guards de rutas: acceso a páginas privadas y regreso después del login. */
describe('Guards de autenticación', () => {
  let autenticado: boolean;
  let roles: string[];

  const authFalso = {
    isAuthenticated: () => autenticado,
    hasAnyRole: (...r: string[]) => r.some((x) => roles.includes(x)),
  };

  function ruta(query: Record<string, string> = {}): ActivatedRouteSnapshot {
    return { queryParamMap: convertToParamMap(query) } as ActivatedRouteSnapshot;
  }

  const estado = (url: string) => ({ url }) as RouterStateSnapshot;

  beforeEach(() => {
    autenticado = false;
    roles = [];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authFalso }],
    });
  });

  it('authGuard deja pasar con sesión', () => {
    autenticado = true;
    const r = TestBed.runInInjectionContext(() => authGuard(ruta(), estado('/usuario/perfil')));
    expect(r).toBeTrue();
  });

  it('authGuard sin sesión manda al login recordando la página', () => {
    const router = TestBed.inject(Router);
    const nav = spyOn(router, 'navigate').and.resolveTo(true);
    const r = TestBed.runInInjectionContext(() => authGuard(ruta(), estado('/usuario/mis-reservas')));
    expect(r).toBeFalse();
    expect(nav).toHaveBeenCalledWith(['/auth/login'], { queryParams: { redirect: '/usuario/mis-reservas' } });
  });

  it('guestGuard deja ver el login a quien no tiene sesión', () => {
    const r = TestBed.runInInjectionContext(() => guestGuard(ruta(), estado('/auth/login')));
    expect(r).toBeTrue();
  });

  it('guestGuard con sesión regresa a la página de ?redirect', () => {
    autenticado = true;
    roles = ['Usuario'];
    const r = TestBed.runInInjectionContext(() =>
      guestGuard(ruta({ redirect: '/usuario/favoritos' }), estado('/auth/login')),
    ) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/usuario/favoritos');
  });

  it('guestGuard ignora redirecciones a otros sitios (//sitio-externo)', () => {
    autenticado = true;
    roles = ['Usuario'];
    const r = TestBed.runInInjectionContext(() =>
      guestGuard(ruta({ redirect: '//evil.example.com' }), estado('/auth/login')),
    ) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/usuario');
  });

  it('guestGuard manda al panel de admin a Administradores', () => {
    autenticado = true;
    roles = ['Administrador'];
    const r = TestBed.runInInjectionContext(() => guestGuard(ruta(), estado('/auth/login'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/admin');
  });
});
