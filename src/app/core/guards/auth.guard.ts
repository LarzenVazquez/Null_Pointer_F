import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { UserRole } from '@models/user.model';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) return true;

  router.navigate(['/auth/login'], { queryParams: { redirect: state.url } });
  return false;
};

export const roleGuard = (...rolesPermitidos: UserRole[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (auth.isAuthenticated() && auth.hasAnyRole(...rolesPermitidos)) {
      return true;
    }

    router.navigate(['/']);
    return false;
  };
};

export function rutaInicioSegunRol(auth: AuthService): string {
  if (auth.hasAnyRole('Administrador', 'Editor')) return '/admin';
  return '/usuario';
}

export const guestGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) return true;

  // Si ya hay sesión y venía de una página interna (?redirect=/usuario/...), se regresa ahí.
  const redirect = route.queryParamMap.get('redirect');
  const destino =
    redirect && redirect.startsWith('/') && !redirect.startsWith('//')
      ? redirect
      : rutaInicioSegunRol(auth);
  return router.parseUrl(destino);
};

/**
 * /reservas: reservar requiere cuenta. Con sesión se va al flujo real
 * (/usuario/nueva-reserva); sin sesión, al login y de regreso al flujo.
 * Conserva la sala elegida (?sala=Sala A).
 */
export const reservarGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const sala = route.queryParamMap.get('sala');
  const destino = router.serializeUrl(
    router.createUrlTree(['/usuario/nueva-reserva'], {
      queryParams: sala ? { sala } : {},
    }),
  );

  if (auth.isAuthenticated()) return router.parseUrl(destino);
  return router.createUrlTree(['/auth/login'], {
    queryParams: { redirect: destino },
  });
};
