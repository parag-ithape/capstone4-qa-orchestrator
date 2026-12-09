import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// Events list (/events): search, Category/City filters, event cards.
// Locators recorded live by the Playwright generator (SCRUM-7, 2026-11-30).
// The two filter selects have no accessible name, so they are found by their "All ..." option.
// Search results update about 300 ms after typing stops; specs wait with web-first assertions.
export class EventsPage extends BasePage {
  readonly path = '/events';

  searchBox(): Locator { return this.page.getByRole('textbox', { name: 'Search events, venues…' }); }
  categorySelect(): Locator {
    return this.page.getByRole('combobox').filter({ has: this.page.getByRole('option', { name: 'All Categories' }) });
  }
  citySelect(): Locator {
    return this.page.getByRole('combobox').filter({ has: this.page.getByRole('option', { name: 'All Cities' }) });
  }
  clearFiltersButton(): Locator { return this.page.getByRole('button', { name: 'Clear filters' }); }
  noEventsFound(text: string): Locator { return this.page.getByRole('heading', { name: text }); }

  cards(): Locator { return this.page.getByTestId('event-card'); }
  card(title: string): Locator { return this.cards().filter({ hasText: title }); }

  protected ready(): Locator { return this.searchBox(); }

  async search(text: string): Promise<void> {
    await this.searchBox().fill(text);
  }

  async selectCategory(value: string): Promise<void> {
    await this.categorySelect().selectOption(value);
  }

  async selectCity(value: string): Promise<void> {
    await this.citySelect().selectOption(value);
  }

  async clearFilters(): Promise<void> {
    await this.clearFiltersButton().click();
  }

  async openEvent(title: string): Promise<void> {
    await this.card(title).getByRole('link', { name: title }).click();
  }

  // "Book Now" on an event card is a link (data-testid book-now-btn). Recorded by the generator (SCRUM-8, 2026-11-30).
  bookNowButton(title: string): Locator {
    return this.page.getByRole('article').filter({ has: this.page.getByRole('heading', { name: title }) }).getByTestId('book-now-btn');
  }

  /** The "SOLD OUT" badge on an event card (recorded by the generator, SCRUM-8 2026-12-03). */
  soldOutBadge(title: string): Locator { return this.card(title).locator('span.bg-red-600').filter({ hasText: 'SOLD OUT' }); }

  // Page heading and card fields (SCRUM-16). Recorded live by the Playwright generator, 2026-12-08.
  // Date, location and price on a card have no role, label or test id, so the generator matched them by their text format.
  heading(name: string): Locator { return this.page.getByRole('heading', { name }); }
  cardTitle(card: Locator): Locator { return card.getByRole('heading', { level: 3 }); }
  /** "<venue>, <city>", e.g. "Pragati Maidan Exhibition Grounds, Delhi". */
  cardLocation(card: Locator): Locator { return card.getByText(/^.+, [A-Za-z][A-Za-z ]*$/); }
  /** e.g. "Tue, 20 Oct" (no year). */
  cardDate(card: Locator): Locator { return card.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} [A-Z][a-z]{2}$/); }
  /** e.g. "$1,500". */
  cardPrice(card: Locator): Locator { return card.getByText(/^\$[\d,]+(\.\d+)?$/); }
  /** Alerts with text. The page always has one empty role=alert (the route announcer), so empty ones are ignored. */
  errorAlerts(): Locator { return this.page.getByRole('alert').filter({ hasText: /\S/ }); }

  async bookNow(title: string): Promise<void> {
    await this.bookNowButton(title).click();
  }
}
