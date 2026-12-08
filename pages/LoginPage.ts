import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// Locators recorded live by the Playwright generator (SCRUM-6, 2026-11-30).
// Password uses exact: true, as recorded.
export class LoginPage extends BasePage {
  readonly path = '/login';

  email(): Locator { return this.page.getByRole('textbox', { name: 'Email' }); }
  password(): Locator { return this.page.getByRole('textbox', { name: 'Password', exact: true }); }
  signInButton(): Locator { return this.page.getByRole('button', { name: 'Sign In' }); }
  registerLink(): Locator { return this.page.getByRole('link', { name: 'Register' }); }
  /** Error toast after a failed sign-in. It has no role=alert, so the generator used its Dismiss button.
   *  The toast disappears after a few seconds. */
  errorToast(): Locator { return this.page.getByRole('button', { name: 'Dismiss' }); }

  /** Any text on the page, e.g. a validation message from config/messages.config.ts. */
  message(text: string): Locator { return this.page.getByText(text); }

  protected ready(): Locator { return this.signInButton(); }

  async signIn(email: string, password: string): Promise<void> {
    await this.email().fill(email);
    await this.password().fill(password);
    await this.signInButton().click();
  }
}
