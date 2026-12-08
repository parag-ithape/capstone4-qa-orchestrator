import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

// My Bookings (/bookings): booking cards with the booking ref.
// Locators recorded live by the Playwright generator (SCRUM-8, 2026-11-30; SCRUM-9, 2026-12-03).
export class BookingsPage extends BasePage {
  readonly path = '/bookings';

  heading(): Locator { return this.page.getByRole('heading', { name: 'My Bookings', level: 1 }); }
  cards(): Locator { return this.page.getByTestId('booking-card'); }
  card(bookingRef: string): Locator { return this.cards().filter({ hasText: bookingRef }); }
  cardRef(bookingRef: string): Locator { return this.card(bookingRef).locator('.booking-ref'); }

  // SCRUM-9: cards found by the event title (h3) and the ticket count ("🎫 1 ticket" / "🎫 3 tickets").
  /** The card of the booking for `tickets` tickets of the event titled `title`. */
  bookingCard(title: string, tickets: number): Locator {
    return this.cards()
      .filter({ has: this.cardTitle(title) })
      .filter({ hasText: tickets === 1 ? '1 ticket' : `${tickets} tickets` });
  }
  /** The event title on a card (h3). */
  cardTitle(title: string): Locator { return this.page.getByRole('heading', { name: title, exact: true }); }
  /** The booking ID on a card, e.g. "#90150". */
  cardBookingId(card: Locator): Locator { return card.getByTestId('booking-id'); }
  viewDetailsButton(card: Locator): Locator { return card.getByRole('button', { name: 'View Details' }); }
  cancelBookingButton(card: Locator): Locator { return card.getByTestId('cancel-booking-btn'); }

  // Cancel confirmation dialog (labelled by its h2 "Cancel this booking?")
  confirmDialog(): Locator { return this.page.getByRole('dialog', { name: 'Cancel this booking?' }); }
  confirmYesButton(): Locator { return this.page.getByTestId('confirm-dialog-yes'); }
  /** Any text on the page, e.g. a toast or a dialog text from config/messages.config.ts (substring match). */
  message(text: string): Locator { return this.page.getByText(text); }

  // SCRUM-11: "Clear all bookings" (native browser confirm, not confirm-dialog-yes) and the empty state.
  // Recorded live by the Playwright generator, 2026-12-04.
  clearAllButton(): Locator { return this.page.getByRole('button', { name: 'Clear all bookings' }); }
  /** The empty-state heading (h3), e.g. "No bookings yet". */
  emptyState(text: string): Locator { return this.page.getByRole('heading', { name: text, level: 3 }); }
  /** A card by its booking ID (the `booking-id` text is "#<id>"). */
  cardByBookingId(id: number): Locator {
    return this.cards().filter({ has: this.page.getByTestId('booking-id').filter({ hasText: new RegExp(`^#${id}$`) }) });
  }

  protected ready(): Locator { return this.heading(); }

  /**
   * Clicks "Clear all bookings", accepts or dismisses the native browser dialog, and returns the dialog's message.
   * The handler is registered before the click so the dialog is never auto-dismissed.
   */
  async clearAll(accept: boolean): Promise<string> {
    const message = new Promise<string>((resolve) => {
      this.page.once('dialog', async (dialog) => {
        resolve(dialog.message());
        if (accept) await dialog.accept();
        else await dialog.dismiss();
      });
    });
    await this.clearAllButton().click();
    return message;
  }

  async viewDetails(card: Locator): Promise<void> {
    await this.viewDetailsButton(card).click();
  }

  async startCancel(card: Locator): Promise<void> {
    await this.cancelBookingButton(card).click();
  }

  async confirmCancel(): Promise<void> {
    await this.confirmYesButton().click();
  }

  /** "Cancel Booking" on the card, then "Yes, cancel it". */
  async cancelBooking(card: Locator): Promise<void> {
    await this.startCancel(card);
    await this.confirmCancel();
  }
}
