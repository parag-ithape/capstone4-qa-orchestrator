import type { Locator, Page } from '@playwright/test';

// The top navigation, shown on every page when signed in. A component, not a page, so it doesn't extend BasePage.
// Locators recorded live by the Playwright generator (SCRUM-6, 2026-11-30): Admin and Logout are buttons, the rest links.
export class NavBar {
  constructor(private readonly page: Page) {}

  root(): Locator { return this.page.getByRole('navigation'); }

  home(): Locator { return this.root().getByRole('link', { name: 'Home', exact: true }); }
  events(): Locator { return this.root().getByRole('link', { name: 'Events', exact: true }); }
  myBookings(): Locator { return this.root().getByRole('link', { name: 'My Bookings' }); }
  apiDocs(): Locator { return this.root().getByRole('link', { name: 'API Docs' }); }
  admin(): Locator { return this.root().getByRole('button', { name: 'Admin' }); }
  logout(): Locator { return this.root().getByRole('button', { name: 'Logout' }); }

  // Admin menu items (links to /admin/events and /admin/bookings).
  manageEvents(): Locator { return this.root().getByRole('link', { name: 'Manage Events' }); }
  manageBookings(): Locator { return this.root().getByRole('link', { name: 'Manage Bookings' }); }

  async openAdminMenu(): Promise<void> {
    await this.admin().click();
  }

  async signOut(): Promise<void> {
    await this.logout().click();
  }
}
