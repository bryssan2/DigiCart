import { requiredEnv } from "./supabase.ts";

type JekoPaymentLink = {
  id: string;
  storeId: string;
  amount: { amount: number; currency: string };
  allowMultiplePayments: boolean;
  canReceivePayments: boolean;
  link: string;
};

export interface PaymentProvider {
  createPaymentLink(title: string, amountCents: number, currency: string): Promise<JekoPaymentLink>;
  getPaymentLink(id: string): Promise<JekoPaymentLink>;
}

export class JekoPaymentProvider implements PaymentProvider {
  private readonly baseUrl = "https://api.jeko.africa/partner_api/payment_links";
  private readonly apiKey = requiredEnv("JEKO_API_KEY");
  private readonly apiKeyId = requiredEnv("JEKO_API_KEY_ID");
  readonly storeId = requiredEnv("JEKO_STORE_ID");

  async createPaymentLink(title: string, amountCents: number, currency: string) {
    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        "X-API-KEY": this.apiKey,
        "X-API-KEY-ID": this.apiKeyId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        storeId: this.storeId,
        title,
        amountCents,
        currency,
        allowMultiplePayments: false,
      }),
    });
    if (!response.ok) throw new Error(`Jèko refused payment-link creation (${response.status}).`);
    return this.parseLink(await response.json());
  }

  async getPaymentLink(id: string) {
    const response = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      headers: { "X-API-KEY": this.apiKey, "X-API-KEY-ID": this.apiKeyId },
    });
    if (!response.ok) throw new Error(`Jèko payment-link lookup failed (${response.status}).`);
    return this.parseLink(await response.json());
  }

  private parseLink(value: unknown): JekoPaymentLink {
    if (!value || typeof value !== "object") throw new Error("Jèko returned an invalid payment link.");
    const link = value as Record<string, unknown>;
    const amount = link.amount && typeof link.amount === "object"
      ? link.amount as Record<string, unknown>
      : null;
    const paymentUrl = typeof link.link === "string" ? link.link : "";
    let secureUrl = false;
    try {
      secureUrl = new URL(paymentUrl).protocol === "https:";
    } catch {
      secureUrl = false;
    }
    if (
      typeof link.id !== "string"
      || typeof link.storeId !== "string"
      || link.storeId !== this.storeId
      || typeof amount?.amount !== "number"
      || typeof amount.currency !== "string"
      || typeof link.allowMultiplePayments !== "boolean"
      || typeof link.canReceivePayments !== "boolean"
      || !paymentUrl
      || !secureUrl
    ) {
      throw new Error("Jèko returned a payment link with invalid details.");
    }
    return {
      id: link.id,
      storeId: link.storeId,
      amount: { amount: amount.amount, currency: amount.currency },
      allowMultiplePayments: link.allowMultiplePayments,
      canReceivePayments: link.canReceivePayments,
      link: paymentUrl,
    };
  }
}
