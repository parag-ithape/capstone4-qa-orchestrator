import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// Locators recorded live by the Playwright generator (SCRUM-6, 2026-11-30).
// The <label>s on /register aren't linked to their inputs, so Email/Password use test-ids
// and Confirm Password uses its placeholder-based accessible name.
export class RegisterPage extends BasePage {
  readonly path = '/register';

  /** Expected heading text comes from config/messages.config.ts. */
  heading(name: string): Locator { return this.page.getByRole('heading', { name }); }
  email(): Locator { return this.page.getByTestId('register-email'); }
  password(): Locator { return this.page.getByTestId('register-password'); }
  confirmPassword(): Locator { return this.page.getByRole('textbox', { name: 'Repeat your password' }); }
  createAccountButton(): Locator { return this.page.getByRole('button', { name: 'Create Account' }); }

  /** Any text on the page, e.g. a validation message from config/messages.config.ts. */
  message(text: string): Locator { return this.page.getByText(text); }

  protected ready(): Locator { return this.createAccountButton(); }

  async fill(email: string, password: string, confirmPassword: string = password): Promise<void> {
    await this.email().fill(email);
    await this.password().fill(password);
    await this.confirmPassword().fill(confirmPassword);
  }

  async submit(): Promise<void> {
    await this.createAccountButton().click();
  }

  async register(email: string, password: string, confirmPassword: string = password): Promise<void> {
    await this.fill(email, password, confirmPassword);
    await this.submit();
  }
}
