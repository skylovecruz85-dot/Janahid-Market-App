
'use server';

/**
 * @fileOverview Server Actions for processing payments securely.
 * This file keeps sensitive API keys on the server and off the client.
 */

import { PaymentService, PaymentProvider, PaymentRequest } from "@/services/payment-service";

/**
 * Server-side entry point for processing marketplace payments.
 */
export async function executePaymentAction(provider: PaymentProvider, request: PaymentRequest) {
  try {
    const result = await PaymentService.processPayment(provider, request);
    return { 
      success: result.success, 
      transactionId: result.transactionId, 
      message: result.message 
    };
  } catch (error: any) {
    console.error("Payment action failure:", error);
    return { success: false, message: "Server-side payment processing failed." };
  }
}
