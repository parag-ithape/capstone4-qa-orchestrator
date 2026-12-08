// Module: Navigation bar (signed in)
// Stories: SCRUM-6 (test cases in qa-runs/SCRUM-6/analysis/<latest>/02-test-cases.md)
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { data } from '../../config/testData.config';
import { NavBar } from '../../pages/NavBar';
import { registerAndSignIn } from '../../pages/flows';

test.describe('Navigation', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-07
    test('TC-EVENTHUB-007 Signed-in nav shows all main links', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const nav = new NavBar(page);

      await test.step('1. Register and sign in with a new account.', async () => {
        await registerAndSignIn(page, uniqueEmail(), data.register.validPassword);
      });

      await test.step('2. Look at the navigation bar on the home page.', async () => {
        await nav.root().waitFor();
      });

      // Expected: The nav shows Home, Events, My Bookings, API Docs, Admin and Logout.
      await expect(nav.home()).toBeVisible();
      await expect(nav.events()).toBeVisible();
      await expect(nav.myBookings()).toBeVisible();
      await expect(nav.apiDocs()).toBeVisible();
      await expect(nav.admin()).toBeVisible();
      await expect(nav.logout()).toBeVisible();
    });

    // Jira: SCRUM-6 | Covers: REQ-EVENTHUB-08
    test('TC-EVENTHUB-008 Admin menu shows Manage Events and Manage Bookings', { tag: ['@ui', '@SCRUM-6'] }, async ({ page }) => {
      const nav = new NavBar(page);

      await test.step('1. Register and sign in with a new account.', async () => {
        await registerAndSignIn(page, uniqueEmail(), data.register.validPassword);
      });

      await test.step('2. Click "Admin" in the nav.', async () => {
        await nav.openAdminMenu();
      });

      // Expected: A menu opens showing Manage Events and Manage Bookings.
      await expect(nav.manageEvents()).toBeVisible();
      await expect(nav.manageBookings()).toBeVisible();
    });
  });
});
