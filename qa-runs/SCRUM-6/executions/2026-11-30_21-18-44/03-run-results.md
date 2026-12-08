# Run results: SCRUM-6
Status: Approved
Run: 2026-11-30_21-18-44   Test cases from: analysis/2026-11-30_10-47-52
Date: 2026-11-30   Passed: 11   Failed: 1

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/login.spec.ts | Invalid scenarios | — | passed | | |
| TC-EVENTHUB-002 | tests/ui/register.spec.ts | Valid scenarios | LoginPage, RegisterPage | passed | | |
| TC-EVENTHUB-003 | tests/ui/register.spec.ts | Invalid scenarios | RegisterPage | passed | | |
| TC-EVENTHUB-004 | tests/ui/register.spec.ts | Invalid scenarios | RegisterPage | passed | | |
| TC-EVENTHUB-005 | tests/ui/register.spec.ts | Valid scenarios | RegisterPage, LoginPage | passed | | |
| TC-EVENTHUB-006 | tests/ui/login.spec.ts | Valid scenarios | LoginPage, HomePage | passed | | |
| TC-EVENTHUB-007 | tests/ui/navigation.spec.ts | Valid scenarios | NavBar | passed | | |
| TC-EVENTHUB-008 | tests/ui/navigation.spec.ts | Valid scenarios | NavBar | failed | Error: expect(locator).toBeVisible() failed — getByRole('navigation').getByRole('link', { name: 'Manage All Events' }) not found | LOCATOR |
| TC-EVENTHUB-009 | tests/ui/login.spec.ts | Valid scenarios | NavBar | passed | | |
| TC-EVENTHUB-010 | tests/ui/login.spec.ts | Invalid scenarios | LoginPage | passed | | |
| TC-EVENTHUB-011 | tests/ui/login.spec.ts | Invalid scenarios | LoginPage | passed | | |
| TC-EVENTHUB-012 | tests/ui/login.spec.ts | Valid scenarios | NavBar | passed | | |

- TC-EVENTHUB-008 (LOCATOR): `traces/ui-navigation-Navigation-V-a86c8--Events-and-Manage-Bookings-chromium/error-context.md` shows the Admin menu open with `link "Manage Events"` (/admin/events) and `link "Manage Bookings"` inside `navigation`. `pages/NavBar.ts:18` looks for a link named "Manage All Events", which isn't on the page. The requirement REQ-EVENTHUB-08 (`01-requirements.md`, SCRUM-6 AC6) says "Manage Events", which matches the app, so it's the page object locator that's wrong, not the app.
