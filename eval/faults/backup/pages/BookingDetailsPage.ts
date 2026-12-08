import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

// Booking details (/bookings/{id}): sections, Payment Summary, refund check, and the "Booking not found" state.
// Locators recorded live by the Playwright generator (SCRUM-9, 2026-12-03).
// "Total Paid" and its value are two plain elements with no role or test ID, so totalPaid() matches the row by its text.
export class BookingDetailsPage extends BasePage {
  readonly path: string;

  constructor(page: Page, id?: number | string) {
    super(page);
    this.path = id === undefined ? '/bookings' : `/bookings/${id}`;
  }

  /** A section heading: "Event Details", "Customer Details", "Payment Summary", "Booking Information". */
  section(name: string): Locator { return this.page.getByRole('heading', { name }); }
  /** A label or value shown on its own, e.g. "Booked on", "Booking ID", "#90150". */
  label(text: string): Locator { return this.page.getByText(text, { exact: true }); }
  /** The "Total Paid" row in Payment Summary, e.g. "Total Paid $300". */
  totalPaid(): Locator { return this.page.getByText(/^Total Paid\s*\$[\d,.]+$/); }

  // Refund check
  checkRefundButton(): Locator { return this.page.getByTestId('check-refund-btn'); }
  refundSpinner(): Locator { return this.page.getByTestId('refund-spinner'); }
  refundResult(): Locator { return this.page.getByTestId('refund-result'); }

  // Cancelled / unknown booking
  notFoundHeading(text: string): Locator { return this.page.getByRole('heading', { name: text }); }
  /**
   * The back control on the not-found page, as named in the requirement ("<- Back to My Bookings"; the arrow may be "←").
   * Matched by text because its role is not known: the generator found only a "View My Bookings" button there (SCRUM-9 REQ-SCRUM9-13).
   */
  backToMyBookings(): Locator { return this.page.getByText(/Back to My Bookings/); }

  protected ready(): Locator {
    return this.page.getByRole('heading', { level: 1 }).or(this.notFoundHeading('Booking not found'));
  }

  /** Reads "Total Paid" as a number (the API returns prices as strings, finding 1). */
  async totalPaidAmount(): Promise<number> {
    await this.totalPaid().waitFor();
    return Number(((await this.totalPaid().textContent()) ?? '').replace(/[^0-9.]/g, ''));
  }

  async checkRefund(): Promise<void> {
    await this.checkRefundButton().click();
  }

  async backToBookings(): Promise<void> {
    await this.backToMyBookings().click();
  }
}
