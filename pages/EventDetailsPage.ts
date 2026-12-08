import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type Customer = { name: string; email: string; phone: string };

// Event details (/events/{id}). Shows "Loading" briefly, so ready() waits for the h1.
// Locators recorded live by the Playwright generator (SCRUM-7 and SCRUM-8, 2026-11-30).
// The booking form has no test IDs on the stepper count, the summary rows or the confirmation rows,
// so those use #ticket-count, .booking-ref and a div filtered by its label (the generator's choices).
export class EventDetailsPage extends BasePage {
  readonly path: string;

  constructor(page: Page, id?: number) {
    super(page);
    this.path = id === undefined ? '/events' : `/events/${id}`;
  }

  heading(title: string): Locator { return this.page.getByRole('heading', { name: title, level: 1 }); }
  /** A detail value shown on its own (venue, city, date). */
  value(text: string): Locator { return this.page.getByText(text, { exact: true }); }
  /**
   * Any text on the page, e.g. "Price per ticket" or a validation message from config/messages.config.ts.
   * Substring match but case-sensitive, so "SOLD OUT" finds the label and not the "Sold Out" button (healed SCRUM-8).
   */
  message(text: string): Locator {
    return this.page.getByText(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  /** A value shown in its own paragraph, e.g. the price "$150" under "Price per ticket" (SCRUM-10, generator 2026-12-03). */
  paragraph(text: string): Locator {
    return this.page.locator('p').filter({ hasText: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) });
  }
  /** The "Available" value, e.g. "20 / 20 seats". */
  seats(): Locator { return this.page.getByText(/^\d+ \/ \d+ seats$/); }
  /** The seats left as a number, read from seats() (SCRUM-9). */
  async availableSeats(): Promise<number> {
    await this.seats().waitFor();
    return Number(((await this.seats().textContent()) ?? '').split(' / ')[0]);
  }

  // Booking form (SCRUM-8)
  bookTicketsHeading(): Locator { return this.page.getByRole('heading', { name: 'Book Tickets' }); }
  fullNameInput(): Locator { return this.page.getByLabel('Full Name*'); }
  emailInput(): Locator { return this.page.getByLabel('Email*'); }
  phoneInput(): Locator { return this.page.getByLabel('Phone Number*'); }
  confirmBookingButton(): Locator { return this.page.getByRole('button', { name: 'Confirm Booking' }); }
  plusButton(): Locator { return this.page.getByRole('button', { name: '+' }); }
  /** The minus button uses the Unicode minus sign (−), not a hyphen. */
  minusButton(): Locator { return this.page.getByRole('button', { name: '−' }); }
  ticketCount(): Locator { return this.page.locator('#ticket-count'); }
  /** The summary line, e.g. "$100 x 3 tickets" (exact text; recorded by the generator, SCRUM-8 2026-12-03). */
  summaryLine(text: string): Locator { return this.page.getByText(text, { exact: true }); }
  /** On a sold-out event the booking button is a disabled "Sold Out" button (SCRUM-8 2026-12-03). */
  soldOutButton(): Locator { return this.page.getByRole('button', { name: 'Sold Out' }); }
  /** A labelled row in the booking summary or the confirmation card: "Total", "Customer", "Tickets". */
  row(label: string): Locator {
    return this.page.locator('div').filter({ has: this.page.getByText(label, { exact: true }) }).last();
  }

  // Confirmation (SCRUM-8)
  confirmationHeading(text: string): Locator { return this.page.getByRole('heading', { name: text }); }
  bookingRef(): Locator { return this.page.locator('.booking-ref'); }
  viewMyBookingsButton(): Locator { return this.page.getByRole('button', { name: 'View My Bookings' }); }

  protected ready(): Locator { return this.page.getByRole('heading', { level: 1 }); }

  /** Clicks + until the ticket count shows `quantity`. */
  async setQuantity(quantity: number): Promise<void> {
    for (let n = 1; n < quantity; n++) {
      await this.plusButton().click();
      await this.ticketCount().filter({ hasText: String(n + 1) }).waitFor();
    }
  }

  /** Clicks + until it is disabled (the stepper's maximum). Stops after 12 clicks. */
  async increaseToMax(): Promise<void> {
    for (let i = 0; i < 12 && (await this.plusButton().isEnabled()); i++) {
      await this.plusButton().click();
    }
  }

  async fillCustomer(customer: Customer): Promise<void> {
    await this.fullNameInput().fill(customer.name);
    await this.emailInput().fill(customer.email);
    await this.phoneInput().fill(customer.phone);
  }

  async confirmBooking(): Promise<void> {
    await this.confirmBookingButton().click();
  }

  async viewMyBookings(): Promise<void> {
    await this.viewMyBookingsButton().click();
  }
}
