
/**
 * @fileOverview Notification Service for Janahid Market.
 * Handles app-to-email communication using client-side protocols.
 */

export class NotificationService {
  /**
   * Opens the user's default email client (e.g. Gmail) with a pre-filled draft.
   */
  static sendEmailNotification(to: string, subject: string, body: string) {
    const mailtoLink = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    // Using a hidden anchor to trigger the mailto without navigating away
    const link = document.createElement('a');
    link.href = mailtoLink;
    link.click();
  }

  /**
   * Generates a template for order confirmation.
   */
  static triggerOrderConfirmationEmail(userEmail: string, orderId: string, total: number) {
    const subject = `Order Confirmed: ${orderId} - Janahid Market`;
    const body = `Hello,\n\nYour order ${orderId} has been successfully placed on Janahid Market.\n\nTotal Amount: USH ${total.toLocaleString()}\n\nThank you for choosing Janahid Market!`;
    this.sendEmailNotification(userEmail, subject, body);
  }

  /**
   * Generates a template for inquiry.
   */
  static triggerSellerInquiryEmail(sellerEmail: string, productTitle: string, buyerName: string) {
    const subject = `Inquiry: ${productTitle} - Janahid Market`;
    const body = `Hello,\n\nI am interested in your listing: "${productTitle}". Is it still available?\n\nBest regards,\n${buyerName}`;
    this.sendEmailNotification(sellerEmail, subject, body);
  }
}
