/**
 * Indonesian Payment Provider Abstraction Layer for Disbursements
 * Supports future integration with licensed Indonesian payout providers
 * (e.g. Xendit, Midtrans Iris, Oy! Indonesia, Flip Business) via server-side Edge Functions.
 *
 * IMPORTANT:
 * - Never embeds provider secret keys in frontend code.
 * - Never simulates or claims a real bank/e-wallet disbursement succeeded unless
 *   verified by a configured server-side provider webhook or authorized admin confirmation.
 */

export type PayoutChannel = "gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer";

export interface CreatePayoutInput {
  withdrawalId: string;
  idempotencyKey: string;
  channel: PayoutChannel;
  accountName: string;
  accountNumberMasked: string;
  bankCode?: string | null;
  netAmountIdr: number;
}

export interface PayoutOperationResult {
  mode: "manual" | "provider_sandbox" | "provider_live";
  providerConfigured: boolean;
  providerReference: string | null;
  status: "manual_review_required" | "processing" | "paid" | "failed";
  message: string;
}

export interface PayoutWebhookInput {
  provider: string;
  externalEventId: string;
  withdrawalId: string;
  eventStatus: "paid" | "failed" | "processing";
  referenceNumber?: string | null;
  signatureHeader?: string | null;
}

export interface PayoutProviderAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  createPayout(input: CreatePayoutInput): Promise<PayoutOperationResult>;
  checkPayoutStatus(withdrawalId: string, providerReference: string): Promise<PayoutOperationResult>;
  verifyPayoutResult(withdrawalId: string, providerReference: string): Promise<boolean>;
  handleWebhook(event: PayoutWebhookInput): Promise<{ accepted: boolean; reason: string }>;
  retryFailedPayout(input: CreatePayoutInput): Promise<PayoutOperationResult>;
}

/**
 * Default Safe Manual Payout Adapter.
 * Active whenever no external server-side disbursement provider is configured.
 * Admins inspect withdrawal_requests, transfer via official channels, enter the
 * official reference number, and confirm Paid through admin_process_withdrawal().
 */
export class ManualPayoutProviderAdapter implements PayoutProviderAdapter {
  readonly providerName = "manual_bank_ewallet";
  readonly isConfigured = false;

  async createPayout(input: CreatePayoutInput): Promise<PayoutOperationResult> {
    return {
      mode: "manual",
      providerConfigured: false,
      providerReference: null,
      status: "manual_review_required",
      message: `Manual mode active for withdrawal ${input.withdrawalId}. Authorized admin must verify and transfer Rp ${input.netAmountIdr.toLocaleString("id-ID")} via official channel.`,
    };
  }

  async checkPayoutStatus(
    withdrawalId: string,
    providerReference: string,
  ): Promise<PayoutOperationResult> {
    return {
      mode: "manual",
      providerConfigured: false,
      providerReference: providerReference || null,
      status: "manual_review_required",
      message: `No automated payment provider connected for ${withdrawalId}. Check status in Admin Withdrawals.`,
    };
  }

  async verifyPayoutResult(): Promise<boolean> {
    return false;
  }

  async handleWebhook(): Promise<{ accepted: boolean; reason: string }> {
    return {
      accepted: false,
      reason: "External payment provider webhooks require a configured Supabase Edge Function with signature verification.",
    };
  }

  async retryFailedPayout(input: CreatePayoutInput): Promise<PayoutOperationResult> {
    return this.createPayout(input);
  }
}

export const activePayoutProvider: PayoutProviderAdapter = new ManualPayoutProviderAdapter();
