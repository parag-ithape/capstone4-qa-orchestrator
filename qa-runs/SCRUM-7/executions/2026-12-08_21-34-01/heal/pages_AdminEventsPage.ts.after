import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export type EventForm = {
  title: string;
  category: string;
  city: string;
  venue: string;
  /** datetime-local value, `YYYY-MM-DDTHH:mm` */
  date: string;
  price: number;
  totalSeats: number;
};

// Admin > Manage Events: "+ New Event" form and the All Events table.
// Locators recorded live by the Playwright generator (SCRUM-7, 2026-11-30).
// City is a free-text field here (not a select). Description's accessible name is its placeholder.
export class AdminEventsPage extends BasePage {
  readonly path = '/admin/events';

  // Form
  form(): Locator { return this.page.getByTestId('admin-event-form'); }
  formHeading(name: string): Locator { return this.page.getByRole('heading', { name }); }
  titleInput(): Locator { return this.page.getByRole('textbox', { name: 'Title*' }); }
  descriptionInput(): Locator { return this.page.getByRole('textbox', { name: 'Describe the event…' }); }
  categorySelect(): Locator { return this.page.getByRole('combobox', { name: 'Category*' }); }
  cityInput(): Locator { return this.page.getByRole('textbox', { name: 'City*' }); }
  venueInput(): Locator { return this.page.getByRole('textbox', { name: 'Venue*' }); }
  dateInput(): Locator { return this.page.getByRole('textbox', { name: 'Event Date & Time*' }); }
  priceInput(): Locator { return this.page.getByRole('spinbutton', { name: 'Price ($)*' }); }
  totalSeatsInput(): Locator { return this.page.getByRole('spinbutton', { name: 'Total Seats*' }); }
  imageUrlInput(): Locator { return this.page.getByRole('textbox', { name: 'Image URL (optional)' }); }
  addEventButton(): Locator { return this.page.getByRole('button', { name: '+ Add Event' }); }

  /** Any text on the page, e.g. a validation message or the "Event created!" toast from config/messages.config.ts. */
  message(text: string): Locator { return this.page.getByText(text); }

  // All Events table
  row(title: string): Locator { return this.page.getByTestId('event-table-row').filter({ hasText: title }); }
  seatsCell(title: string, seats: string): Locator { return this.row(title).getByRole('cell', { name: seats }); }
  deleteDialogConfirm(): Locator {
    return this.page.getByRole('dialog', { name: 'Delete this event?' }).getByRole('button', { name: 'Delete event' });
  }

  // Edit, delete and read-only rows (SCRUM-10). Recorded live by the Playwright generator, 2026-12-03.
  // In edit mode the form heading becomes "✏️ Edit Event" and the submit button is "💾 Update Event".
  editButton(title: string): Locator { return this.row(title).getByTestId('edit-event-btn'); }
  deleteButton(title: string): Locator { return this.row(title).getByTestId('delete-event-btn'); }
  /** A button in a row by its name ("Edit", "Delete"). */
  rowButton(row: Locator, name: string): Locator { return row.getByRole('button', { name, exact: true }); }
  updateEventButton(): Locator { return this.page.getByRole('button', { name: 'Update Event' }); }
  cancelEditButton(): Locator { return this.page.getByRole('button', { name: 'Cancel edit' }); }
  /** The price cell of a row, e.g. "$150". */
  priceCell(title: string, price: string): Locator { return this.row(title).getByRole('cell', { name: price, exact: true }); }
  deleteDialog(): Locator { return this.page.getByRole('dialog', { name: 'Delete this event?' }); }
  /** Text inside the delete confirmation dialog. */
  deleteDialogText(text: string): Locator { return this.deleteDialog().getByText(text); }
  /** Rows of featured (static) events: they carry a "Featured" badge. */
  featuredRows(): Locator {
    return this.page.getByTestId('event-table-row').filter({ has: this.page.getByText('Featured', { exact: true }) });
  }
  /** A cell of a row by its text, e.g. "Read-only" in the Actions cell. */
  cell(row: Locator, text: string): Locator { return row.getByRole('cell', { name: text }); }

  protected ready(): Locator { return this.addEventButton(); }

  async fill(event: EventForm): Promise<void> {
    await this.titleInput().fill(event.title);
    await this.categorySelect().selectOption(event.category);
    await this.cityInput().fill(event.city);
    await this.venueInput().fill(event.venue);
    await this.dateInput().fill(event.date);
    await this.priceInput().fill(String(event.price));
    await this.totalSeatsInput().fill(String(event.totalSeats));
  }

  async startEdit(title: string): Promise<void> {
    await this.editButton(title).click();
  }

  async setPrice(price: number): Promise<void> {
    await this.priceInput().fill(String(price));
  }

  async saveEdit(): Promise<void> {
    await this.updateEventButton().click();
  }

  async cancelEdit(): Promise<void> {
    await this.cancelEditButton().click();
  }

  async startDelete(title: string): Promise<void> {
    await this.deleteButton(title).click();
  }

  async confirmDelete(): Promise<void> {
    await this.deleteDialogConfirm().click();
  }

  async submit(): Promise<void> {
    await this.addEventButton().click();
  }

  /** Clicks "+ Add Event" and returns the new event's id from the POST /events response (for API cleanup). */
  async submitAndGetId(): Promise<number> {
    const [response] = await Promise.all([
      this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/events\/?$/.test(new URL(r.url()).pathname)),
      this.submit(),
    ]);
    const body = (await response.json()) as { data: { id: number } };
    return body.data.id;
  }
}
