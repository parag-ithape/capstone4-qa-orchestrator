import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// Locators recorded live by the Playwright generator (SCRUM-6, 2026-11-30):
// "Discover & Book Amazing Events" is the h1, "Featured Events" an h2.
// Expected texts are passed in from config/messages.config.ts, so they live in one place.
export class HomePage extends BasePage {
  readonly path = '/';

  heading(name: string): Locator { return this.page.getByRole('heading', { name }); }

  protected ready(): Locator { return this.page.getByRole('heading', { level: 1 }); }
}
