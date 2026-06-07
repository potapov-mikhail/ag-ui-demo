import { Injectable, signal } from '@angular/core';

export type ThemeName = 'light' | 'dark' | 'solar' | 'ocean';

const THEMES: ThemeName[] = ['light', 'dark', 'solar', 'ocean'];

/** Applies a theme by toggling a class on <body>. Driven by the changeTheme client tool. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<ThemeName>('light');

  set(name: string): ThemeName {
    const normalized = (name?.toLowerCase().trim() as ThemeName) || 'light';
    const theme = THEMES.includes(normalized) ? normalized : 'light';
    this.theme.set(theme);
    if (typeof document !== 'undefined') {
      document.body.dataset['theme'] = theme;
    }
    return theme;
  }

  get available(): ThemeName[] {
    return [...THEMES];
  }
}
