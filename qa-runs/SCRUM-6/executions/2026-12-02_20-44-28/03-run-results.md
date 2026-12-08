# Run results: SCRUM-6
Status: APPROVED
Run: 2026-12-02_20-44-28   Test cases from: analysis/2026-11-30_10-47-52
Date: 2026-12-02   Passed: 11   Failed: 1

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/login.spec.ts | Invalid scenarios | LoginPage, HomePage, NavBar | PASSED | | |
| TC-EVENTHUB-002 | tests/ui/register.spec.ts | Valid scenarios | RegisterPage, LoginPage | PASSED | | |
| TC-EVENTHUB-003 | tests/ui/register.spec.ts | Invalid scenarios | RegisterPage, LoginPage | PASSED | | |
| TC-EVENTHUB-004 | tests/ui/register.spec.ts | Invalid scenarios | RegisterPage, LoginPage | PASSED | | |
| TC-EVENTHUB-005 | tests/ui/register.spec.ts | Valid scenarios | RegisterPage, LoginPage | PASSED | | |
| TC-EVENTHUB-006 | tests/ui/login.spec.ts | Valid scenarios | LoginPage, HomePage, NavBar | PASSED | | |
| TC-EVENTHUB-007 | tests/ui/navigation.spec.ts | Valid scenarios | NavBar | PASSED | | |
| TC-EVENTHUB-008 | tests/ui/navigation.spec.ts | Valid scenarios | NavBar | FAILED | expect(locator).toBeVisible() failed — getByRole('navigation').getByRole('link', { name: 'Manage All Events' }) not found | LOCATOR |
| TC-EVENTHUB-009 | tests/ui/login.spec.ts | Valid scenarios | LoginPage, HomePage, NavBar | PASSED | | |
| TC-EVENTHUB-010 | tests/ui/login.spec.ts | Invalid scenarios | LoginPage, HomePage, NavBar | PASSED | | |
| TC-EVENTHUB-011 | tests/ui/login.spec.ts | Invalid scenarios | LoginPage, HomePage, NavBar | PASSED | | |
| TC-EVENTHUB-012 | tests/ui/login.spec.ts | Valid scenarios | LoginPage, HomePage, NavBar | PASSED | | |

- TC-EVENTHUB-008 — LOCATOR: `pages/NavBar.ts:18` `manageEvents()` looks for link name "Manage All Events". `traces/ui-navigation-Navigation-V-a86c8--Events-and-Manage-Bookings-chromium/error-context.md` shows the Admin menu open with link "Manage Events" (/admin/events) next to "Manage Bookings", so the element exists under a different name. The requirement REQ-EVENTHUB-08 (01-requirements.md, SCRUM-6 AC6 / PDF p.2, p.7) also says "Manage Events", so the app matches the requirement and only the page-object locator is wrong.
