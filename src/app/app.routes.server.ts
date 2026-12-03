import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Cómo se genera cada ruta en el build.
 *
 * - Las páginas privadas (/usuario y /admin) dependen de la sesión, que vive en el navegador
 *   (localStorage). Si se prerenderizan, el servidor no ve la sesión y el guard las convierte
 *   en una redirección al login: al recargar (F5) te sacaba de la página. Por eso se renderizan
 *   solo en el navegador (index.csr.html; ver vercel.json).
 * - /reservas tampoco se prerenderiza: su guard decide según la sesión si manda al login
 *   o a /usuario/nueva-reserva.
 * - Todo lo demás es público y se prerenderiza (SEO y carga rápida).
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'reservas', renderMode: RenderMode.Client },
  { path: 'usuario', renderMode: RenderMode.Client },
  { path: 'usuario/**', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
