import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FEATURES } from './app.routes';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="layout">
      <nav>
        <div class="brand">AG-UI <span>demo</span></div>
        <ul>
          @for (f of features; track f.path) {
            <li>
              <a [routerLink]="f.path" routerLinkActive="active">
                <span class="num">{{ f.num }}</span>{{ f.label }}
              </a>
            </li>
          }
        </ul>
      </nav>
      <main>
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      :host { display: block; height: 100dvh; }
      .layout { display: grid; grid-template-columns: 250px 1fr; height: 100%; }
      nav {
        background: var(--surface-2); border-right: 1px solid var(--border);
        overflow-y: auto; padding: 1rem 0.75rem;
      }
      .brand { font-weight: 700; font-size: 1.15rem; padding: 0.25rem 0.5rem 1rem; }
      .brand span { color: var(--accent); }
      nav ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.15rem; }
      nav a {
        display: flex; align-items: center; gap: 0.5rem; padding: 0.45rem 0.6rem;
        border-radius: 8px; color: inherit; text-decoration: none; font-size: 0.9rem;
      }
      nav a:hover { background: var(--surface); }
      nav a.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
      .num {
        display: inline-flex; align-items: center; justify-content: center;
        width: 1.4rem; height: 1.4rem; border-radius: 50%; background: var(--surface);
        font-size: 0.72rem; flex-shrink: 0;
      }
      main { overflow-y: auto; padding: 1.5rem 2rem; }
      @media (max-width: 800px) {
        .layout { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
        nav { border-right: none; border-bottom: 1px solid var(--border); }
        nav ul { flex-direction: row; flex-wrap: wrap; }
      }
    `,
  ],
})
export class App {
  readonly features = FEATURES;
}
