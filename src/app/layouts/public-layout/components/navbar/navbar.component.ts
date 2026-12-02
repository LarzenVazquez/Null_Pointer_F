import { Component, signal, inject, PLATFORM_ID, HostListener } from '@angular/core';
import { NgIf, NgFor, isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@core/services/auth.service';

interface SubMenuItem {
  label: string;
  href: string;
  route?: string;
}
interface NavItem {
  label: string;
  route: string;
  submenu?: SubMenuItem[];
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [NgIf, NgFor, RouterLink, RouterLinkActive],
  template: `
    <nav class="np-nav" role="navigation" aria-label="Navegacion principal">
      <a class="np-logo" routerLink="/">
        <img src="/assets/logo_null.png" alt="Null Pointer Studio" class="np-logo-img" width="36" height="36" />
        <span class="np-logo-text">NULL<span class="accent">_</span>POINTER</span>
      </a>

      <ul class="np-nav-links" role="menubar">
        <li
          *ngFor="let item of navItems"
          class="np-nav-item"
          role="none"
          (mouseenter)="onHover(item.label)"
          (mouseleave)="onLeave()"
        >
          <a
            [routerLink]="item.route"
            routerLinkActive="active-link"
            [routerLinkActiveOptions]="{ exact: item.route === '/' }"
            role="menuitem"
            (click)="onClickItem(item.label)"
          >
            {{ item.label }}
            <span
              *ngIf="item.submenu"
              class="arrow"
              [class.open]="activeMenu() === item.label"
              >▾</span
            >
          </a>

          <ul
            *ngIf="item.submenu && activeMenu() === item.label"
            class="np-dropdown"
            role="menu"
          >
            <li *ngFor="let sub of item.submenu" role="none">
              <a [href]="sub.href" class="np-dropdown-item" role="menuitem">
                → {{ sub.label }}
              </a>
            </li>
          </ul>
        </li>
      </ul>

      <a class="np-cta-btn" routerLink="/reservas">Reservar ahora</a>

      <ng-container *ngIf="auth.isAuthenticated(); else loggedOut">
        <div class="np-account" (click)="toggleAccountMenu($event)">
          <button class="np-account-btn" type="button">
            {{ auth.currentUser()?.nombre?.split(' ')?.[0] }} ▾
          </button>
          <ul *ngIf="accountMenuOpen()" class="np-dropdown np-account-dropdown" role="menu">
            <li role="none">
              <a [routerLink]="auth.hasAnyRole('Administrador', 'Editor') ? '/admin' : '/usuario'" class="np-dropdown-item" role="menuitem">
                → Mi panel
              </a>
            </li>
            <li role="none">
              <a (click)="logout()" class="np-dropdown-item" role="menuitem">
                → Cerrar sesión
              </a>
            </li>
          </ul>
        </div>
      </ng-container>
      <ng-template #loggedOut>
        <a class="np-login-link" routerLink="/auth/login">Iniciar sesión</a>
      </ng-template>

      <!-- Menú para pantallas angostas (tablet y celular) -->
      <button
        class="np-burger"
        type="button"
        [attr.aria-expanded]="menuMovil()"
        aria-controls="np-menu-movil"
        [attr.aria-label]="menuMovil() ? 'Cerrar menú' : 'Abrir menú'"
        (click)="toggleMenuMovil($event)"
      >
        {{ menuMovil() ? '✕' : '☰' }}
      </button>
    </nav>

    <div *ngIf="menuMovil()" id="np-menu-movil" class="np-menu-movil" role="menu">
      <a
        *ngFor="let item of navItems"
        [routerLink]="item.route"
        routerLinkActive="active-link"
        [routerLinkActiveOptions]="{ exact: item.route === '/' }"
        class="np-menu-movil-item"
        role="menuitem"
        (click)="cerrarMenuMovil()"
        >→ {{ item.label }}</a
      >
      <a routerLink="/reservas" class="np-cta-btn np-menu-movil-cta" (click)="cerrarMenuMovil()">Reservar ahora</a>
    </div>

    <div *ngIf="activeMenu()" class="np-overlay" (click)="onLeave()"></div>
  `,
  styles: [`
    .np-login-link {
      color: var(--np-gray);
      text-decoration: none;
      font-size: 13px;
      letter-spacing: 1px;
      margin-left: 18px;
      white-space: nowrap;
      &:hover { color: var(--np-accent); }
    }
    .np-account { position: relative; margin-left: 18px; }
    .np-account-btn {
      background: transparent;
      border: 1px solid #333;
      color: var(--np-white);
      font-family: var(--font-mono);
      font-size: 13px;
      padding: 7px 12px;
      cursor: pointer;
      letter-spacing: 0.5px;
      &:hover { border-color: var(--np-accent); }
    }
    .np-account-dropdown {
      top: calc(100% + 6px);
      right: 0;
      left: auto;
    }

    /* ── Responsivo ── */
    .np-burger {
      display: none;
      background: transparent;
      border: 1px solid #333;
      color: var(--np-white);
      font-size: 18px;
      line-height: 1;
      width: 40px;
      height: 40px;
      margin-left: 12px;
      cursor: pointer;
      flex: none;
      &:hover { border-color: var(--np-accent); color: var(--np-accent); }
    }
    .np-menu-movil {
      position: sticky;
      top: 69px;
      z-index: 199;
      display: flex;
      flex-direction: column;
      background: #0d0d0d;
      border-bottom: 2px solid var(--np-accent);
      padding: 8px 20px 16px;
    }
    .np-menu-movil-item {
      padding: 12px 4px;
      color: var(--np-gray);
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-size: 14px;
      border-bottom: 1px solid #1a1a1a;
      &.active-link, &:hover { color: var(--np-accent); }
    }
    .np-menu-movil-cta { margin-top: 14px; text-align: center; }

    /* Laptops 1025–1280 px: enlaces más compactos para que quepa todo */
    @media (max-width: 1280px) {
      :host ::ng-deep .np-nav { padding: 16px 24px; }
      :host ::ng-deep .np-nav-item a { padding: 8px 10px; font-size: 13px; letter-spacing: 1px; }
      :host ::ng-deep .np-logo { font-size: 18px; letter-spacing: 2.5px; }
      .np-cta-btn { font-size: 12px; padding: 9px 14px; }
    }
    /* Tablet: los enlaces pasan al menú desplegable */
    @media (max-width: 1100px) {
      :host ::ng-deep .np-nav-links { display: none; }
      .np-burger { display: inline-flex; align-items: center; justify-content: center; }
      :host ::ng-deep .np-nav { gap: 8px; }
      :host ::ng-deep .np-logo { margin-right: auto; }
    }
    /* Celular: solo logo, cuenta y menú (el botón de reservar vive en el menú) */
    @media (max-width: 560px) {
      :host ::ng-deep .np-nav { padding: 12px 14px; }
      :host ::ng-deep .np-logo-text { display: none; }
      .np-nav > .np-cta-btn { display: none; }
      .np-account, .np-login-link { margin-left: 0; }
      .np-menu-movil { top: 65px; }
    }
  `],
})
export class NavbarComponent {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  auth = inject(AuthService);

  activeMenu = signal<string | null>(null);
  accountMenuOpen = signal(false);
  menuMovil = signal(false);

  navItems: NavItem[] = [
    { label: 'Inicio', route: '/' },
    {
      label: 'Salas',
      route: '/salas',
      submenu: [
        { label: 'Sala A — Premium', href: '/salas#sala-a' },
        { label: 'Sala B — Pro', href: '/salas#sala-b' },
        { label: 'Sala C — Estandar', href: '/salas#sala-c' },
      ],
    },
    { label: 'Reservas', route: '/reservas' },
    { label: 'Servicios', route: '/servicios' },
    { label: 'Nosotros', route: '/nosotros' },
    { label: 'Contacto', route: '/contacto' },
  ];

  onHover(label: string): void {
    const item = this.navItems.find((n) => n.label === label);
    if (item?.submenu) this.activeMenu.set(label);
  }

  onLeave(): void {
    this.activeMenu.set(null);
  }

  onClickItem(label: string): void {
    const item = this.navItems.find((n) => n.label === label);
    if (!item?.submenu) {
      this.onLeave();
      return;
    }
    this.activeMenu.update((cur) => (cur === label ? null : label));
  }

  toggleAccountMenu(event: Event): void {
    event.stopPropagation();
    this.accountMenuOpen.update((open) => !open);
  }

  toggleMenuMovil(event: Event): void {
    event.stopPropagation();
    this.menuMovil.update((v) => !v);
  }

  cerrarMenuMovil(): void {
    this.menuMovil.set(false);
  }

  @HostListener('document:click')
  closeAccountMenu(): void {
    this.accountMenuOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.accountMenuOpen.set(false);
    this.router.navigate(['/']);
  }
}
