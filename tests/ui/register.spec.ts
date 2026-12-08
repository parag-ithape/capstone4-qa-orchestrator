// Module: Register (/register)
// Stories: SCRUM-6 (test cases in qa-runs/SCRUM-6/analysis/<latest>/02-test-cases.md)
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { messages } from '../../config/messages.config';
import { data } from '../../config/testData.config';
import { LoginPage } from '../../pages/LoginPage';
import { RegisterPage } from '../../pages/RegisterPage';

test.describe('Register', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-02
    test('TC-EVENTHUB-002 Register link opens "Create your account"', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const login = new LoginPage(page);
      const register = new RegisterPage(page);

      await test.step('1. Open `/login`.', async () => {
        await login.goto();
      });

      await test.step('2. Click the "Register" link.', async () => {
        await login.registerLink().click();
      });

      // Expected: The URL is `/register`. The heading "Create your account" is visible.
      await expect(page).toHaveURL(/\/register$/);
      await expect(register.heading(messages.pageText.register.heading)).toBeVisible();
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-05
    test('TC-EVENTHUB-005 Valid details create the account', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const register = new RegisterPage(page);
      const login = new LoginPage(page);
      const email = uniqueEmail();
      const password = data.register.validPassword;

      await test.step('1. Open `/register`.', async () => {
        await register.goto();
      });

      await test.step('2. Enter a unique email qa+<timestamp>@test.com.', async () => {
        await register.email().fill(email);
      });

      await test.step('3. Enter Password `Test@12345` and Confirm Password `Test@12345`.', async () => {
        await register.password().fill(password);
        await register.confirmPassword().fill(password);
      });

      await test.step('4. Click "Create Account".', async () => {
        await register.submit();
        // The app leaves /register for "/" after Create Account.
        await page.waitForURL((url) => url.pathname !== '/register');
      });

      await test.step('5. Sign in on `/login` with the same email and password.', async () => {
        await login.goto();
        await login.signIn(email, password);
      });

      // Expected: The account is created: signing in with it succeeds (the user leaves `/login`).
      await expect(page).not.toHaveURL(/\/login/);
    });
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-03
    test('TC-EVENTHUB-003 Weak password shows the password requirements error', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const register = new RegisterPage(page);

      await test.step('1. Open `/register`.', async () => {
        await register.goto();
      });

      await test.step('2. Enter a unique email qa+<timestamp>@test.com.', async () => {
        await register.email().fill(uniqueEmail());
      });

      await test.step('3. Enter Password `abc` and Confirm Password `abc`.', async () => {
        await register.password().fill(data.register.weakPassword);
        await register.confirmPassword().fill(data.register.weakPassword);
      });

      await test.step('4. Click "Create Account".', async () => {
        await register.submit();
      });

      // Expected: "Password does not meet the requirements below" is shown.
      await expect(register.message(messages.validation.register.weakPassword)).toBeVisible();
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-04
    test('TC-EVENTHUB-004 Mismatched Confirm Password shows "Passwords do not match"', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const register = new RegisterPage(page);

      await test.step('1. Open `/register`.', async () => {
        await register.goto();
      });

      await test.step('2. Enter a unique email qa+<timestamp>@test.com.', async () => {
        await register.email().fill(uniqueEmail());
      });

      await test.step('3. Enter Password `Test@12345` and Confirm Password `Test@99999`.', async () => {
        await register.password().fill(data.register.validPassword);
        await register.confirmPassword().fill(data.register.otherPassword);
      });

      await test.step('4. Click "Create Account".', async () => {
        await register.submit();
      });

      // Expected: "Passwords do not match" is shown.
      await expect(register.message(messages.validation.register.passwordMismatch)).toBeVisible();
    });
  });
});
