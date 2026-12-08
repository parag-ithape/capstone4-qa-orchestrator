import type { Locator, Page } from '@playwright/test';

/** Base for all page objects: navigation with a ready wait. No assertions here. */
export abstract class BasePage {
  /** Path relative to BASE_URL, e.g. '/login'. */
  abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** A real element that is visible once the page has loaded. */
  protected abstract ready(): Locator;

  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitForReady();
  }

  /** Waits for the page's ready element. Fails fast if the app sends a signed-in page back to /login. */
  async waitForReady(): Promise<void> {
    if (this.path === '/login') {
      await this.ready().waitFor({ state: 'visible' });
      return;
    }
    // The app redirects after load, so wait for either this page or the login form, then check which one it was.
    const loginForm = this.page.getByRole('button', { name: 'Sign In' });
    await this.ready().or(loginForm).first().waitFor({ state: 'visible' });
    if (new URL(this.page.url()).pathname === '/login') {
      throw new Error(`Expected ${this.path} but was redirected to /login (no session).`);
    }
  }
}
