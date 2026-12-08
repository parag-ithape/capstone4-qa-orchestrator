import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// Admin > Manage Bookings (/admin/bookings): total count, status filter, bookings table with View / Cancel.
// Locators recorded live by the Playwright generator (SCRUM-11, 2026-12-04).
// The status select has no label (only combobox on the page). Status cells are lowercase ("confirmed"), so they are matched
// case-insensitively. "View" opens a modal dialog named "Booking — <ref>", not a separate page.
// The cancel confirmation has no role=dialog; its Yes button is the `confirm-dialog-yes` test id.
export class AdminBookingsPage extends BasePage {
  readonly path = '/admin/bookings';

  heading(): Locator { return this.page.getByRole('heading', { name: 'Manage Bookings', level: 1 }); }
  /** Any text on the page, e.g. "3 total bookings" or "No bookings found" from config/messages.config.ts (substring match). */
  message(text: string): Locator { return this.page.getByText(text); }
  /** A toast, matched exactly (e.g. "Booking cancelled"). */
  toast(text: string): Locator { return this.page.getByText(text, { exact: true }); }

  // Status filter
  statusFilter(): Locator { return this.page.getByRole('combobox'); }
  statusOptions(): Locator { return this.statusFilter().getByRole('option'); }

  // Bookings table: booking rows are the rows with a View button (the header row has none).
  rows(): Locator { return this.page.getByRole('row').filter({ has: this.page.getByRole('button', { name: 'View' }) }); }
  /** The row of the booking on event `eventTitle` with total `total` (e.g. "$100"). */
  row(eventTitle: string, total: string): Locator { return this.rows().filter({ hasText: eventTitle }).filter({ hasText: total }); }
  /** A cell in a row whose text contains `text` (event title, customer name). */
  cellContaining(row: Locator, text: string): Locator { return row.getByRole('cell', { name: text }); }
  /** A cell in a row whose text is exactly `text` (tickets "1", total "$100"). */
  cellExact(row: Locator, text: string): Locator { return row.getByRole('cell', { name: text, exact: true }); }
  /** The booking reference cell, e.g. "Q-AB12CD". */
  referenceCell(row: Locator): Locator { return row.getByRole('cell', { name: /^Q-[A-Z0-9]+$/ }); }
  /** The booking date cell, e.g. "4 Dec 2026". */
  dateCell(row: Locator): Locator { return row.getByRole('cell', { name: /^\d{1,2} [A-Z][a-z]{2} \d{4}$/ }); }
  /** The status cell of a row (case-insensitive, the app writes "confirmed"). */
  statusCell(row: Locator, status: string): Locator { return row.getByRole('cell', { name: new RegExp(`^${status}$`, 'i') }); }
  /** Booking rows whose status is `status` (case-insensitive). */
  rowsWithStatus(status: string): Locator {
    return this.rows().filter({ has: this.page.getByRole('cell', { name: new RegExp(`^${status}$`, 'i') }) });
  }
  /** Booking rows whose status is not `status` (case-insensitive). */
  rowsWithoutStatus(status: string): Locator {
    return this.rows().filter({ hasNot: this.page.getByRole('cell', { name: new RegExp(`^${status}$`, 'i') }) });
  }
  viewButton(row: Locator): Locator { return row.getByRole('button', { name: 'View' }); }
  cancelButton(row: Locator): Locator { return row.getByRole('button', { name: 'Cancel' }); }

  /** The booking details opened by "View": a dialog named "Booking — <ref>". */
  bookingDialog(reference: string): Locator { return this.page.getByRole('dialog', { name: `Booking — ${reference}` }); }

  // Cancel confirmation
  confirmYesButton(): Locator { return this.page.getByTestId('confirm-dialog-yes'); }

  protected ready(): Locator { return this.heading(); }

  async filterByStatus(status: string): Promise<void> {
    await this.statusFilter().selectOption(status);
  }

  /** Reads the booking reference shown in a row. */
  async reference(row: Locator): Promise<string> {
    await this.referenceCell(row).waitFor();
    return ((await this.referenceCell(row).textContent()) ?? '').trim();
  }

  async view(row: Locator): Promise<void> {
    await this.viewButton(row).click();
  }

  async startCancel(row: Locator): Promise<void> {
    await this.cancelButton(row).click();
  }

  async confirmCancel(): Promise<void> {
    await this.confirmYesButton().click();
  }
}
