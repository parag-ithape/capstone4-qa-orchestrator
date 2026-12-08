import type { Page } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

// Multi-page actions used by several test cases. No assertions here; waits only.

/** Registers a new account. The app then goes to "/" with the user signed in. */
export async function registerAccount(page: Page, email: string, password: string): Promise<void> {
  const register = new RegisterPage(page);
  await register.goto();
  await register.register(email, password);
  await page.waitForURL((url) => url.pathname !== '/register');
}

/** Registers a new account, then signs in with it on /login (as the SCRUM-6 test cases describe). */
export async function registerAndSignIn(page: Page, email: string, password: string): Promise<void> {
  await registerAccount(page, email, password);
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(email, password);
  await page.waitForURL((url) => url.pathname !== '/login');
}
