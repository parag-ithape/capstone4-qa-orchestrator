// Module: Login, session and logout (/login)
// Stories: SCRUM-6 (test cases in qa-runs/SCRUM-6/analysis/<latest>/02-test-cases.md)
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { messages } from '../../config/messages.config';
import { data } from '../../config/testData.config';
import { LoginPage } from '../../pages/LoginPage';
import { HomePage } from '../../pages/HomePage';
import { NavBar } from '../../pages/NavBar';
import { registerAccount, registerAndSignIn } from '../../pages/flows';

test.describe('Login', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-06
    test('TC-EVENTHUB-006 Sign-in with the new account lands on the home page', { tag: ['@ui', '@SCRUM-6', '@smoke'] }, async ({ page }) => {
      const login = new LoginPage(page);
      const home = new HomePage(page);
      const email = uniqueEmail();
      const password = data.register.validPassword;

      await test.step('1. Register a new account (as in TC-EVENTHUB-005).', async () => {
        await registerAccount(page, email, password);
      });

      await test.step('2. Open `/login`, enter the email and password, click "Sign In".', async () => {
        await login.goto();
        await login.signIn(email, password);
      });

      // Expected: The URL is the home page `/`. "Discover & Book Amazing Events" and "Featured Events" are visible.
      await expect(page).toHaveURL(/\/$/);
      await expect(home.heading(messages.pageText.home.hero)).toBeVisible();
      await expect(home.heading(messages.pageText.home.featuredEvents)).toBeVisible();
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-09
    test('TC-EVENTHUB-009 Reloading keeps the user signed in', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const nav = new NavBar(page);

      await test.step('1. Register and sign in with a new account.', async () => {
        await registerAndSignIn(page, uniqueEmail(), data.register.validPassword);
        await nav.logout().waitFor();
      });

      await test.step('2. Reload the page.', async () => {
        await page.reload();
      });

      // Expected: The user is still signed in: the URL is not `/login` and Logout is still shown in the nav.
      await expect(page).not.toHaveURL(/\/login/);
      await expect(nav.logout()).toBeVisible();
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-12
    test('TC-EVENTHUB-012 Logout ends the session and /bookings redirects to /login', { tag: ['@ui', '@SCRUM-6', '@smoke'] }, async ({ page }) => {
      const nav = new NavBar(page);

      await test.step('1. Register and sign in with a new account.', async () => {
        await registerAndSignIn(page, uniqueEmail(), data.register.validPassword);
      });

      await test.step('2. Click "Logout".', async () => {
        await nav.signOut();
        await nav.logout().waitFor({ state: 'hidden' });
      });

      await test.step('3. Open `/bookings`.', async () => {
        await page.goto('/bookings');
      });

      // Expected: The URL is `/login` (session ended).
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-01
    test('TC-EVENTHUB-001 Signed-out user opening the app is redirected to /login', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      await test.step('1. With no session, open the app root `/`.', async () => {
        await page.goto('/');
      });

      // Expected: The URL is `/login`.
      await expect(page).toHaveURL(/\/login$/);
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-10
    test('TC-EVENTHUB-010 Wrong password shows an error and stays on /login', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const login = new LoginPage(page);
      const email = uniqueEmail();

      await test.step('1. Register a new account.', async () => {
        await registerAccount(page, email, data.register.validPassword);
      });

      await test.step('2. Open `/login`, enter that email with password `Wrong@12345`, click "Sign In".', async () => {
        await login.goto();
        await login.signIn(email, data.login.wrongPassword);
      });

      // Expected: An error is shown. The URL stays `/login`.
      // The test case gives no error text, so only the error toast's presence is checked.
      await expect(login.errorToast()).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-11
    test('TC-EVENTHUB-011 Badly formatted email shows "Enter a valid email"', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const login = new LoginPage(page);

      await test.step('1. Open `/login`.', async () => {
        await login.goto();
      });

      await test.step('2. Enter Email `not-an-email` and Password `Test@12345`, click "Sign In".', async () => {
        await login.signIn(data.login.badEmail, data.register.validPassword);
      });

      // Expected: "Enter a valid email" is shown.
      await expect(login.message(messages.validation.login.invalidEmail)).toBeVisible();
    });
  });
});
