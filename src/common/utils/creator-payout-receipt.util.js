const AGREED_PAYOUT_LABEL = "Agreed payout";
const STRIPE_FEE_LABEL = "Stripe processing fee";
const AMOUNT_RECEIVED_LABEL = "Amount received";

function centsOf(value) {
  if (value == null || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.round(numeric) : null;
}

export function formatReceiptCents(cents, currency = "USD") {
  const amount = (Number(cents) || 0) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Agreed creator payout in cents. Commission charged to the client is excluded. */
export function agreedCreatorPayoutCents(payment = {}) {
  const creator = centsOf(payment.creator_amount_cents ?? payment.creatorAmountCents);
  if (creator != null) return Math.max(0, creator);
  const gross = centsOf(payment.gross_amount_cents ?? payment.grossAmountCents) || 0;
  const commission = centsOf(payment.commission_cents ?? payment.commissionCents) || 0;
  return Math.max(0, gross - commission);
}

/**
 * Payout receipt figures. Stripe's fee and the amount received are included only
 * after the payout is complete and Stripe has reported the exact fee.
 */
export function creatorPayoutReceipt(payment = {}) {
  const currency = payment.currency || "USD";
  const agreedCents = agreedCreatorPayoutCents(payment);
  const feeCents = centsOf(payment.stripe_fee_cents ?? payment.stripeFeeCents);
  const payoutComplete =
    payment.payoutPaid === true ||
    payment.payout_status === "transferred" ||
    payment.payout_status === "PAID" ||
    payment.payout_status === "COMPLETED";

  const agreedLine = {
    label: AGREED_PAYOUT_LABEL,
    amountCents: agreedCents,
    amountLabel: formatReceiptCents(agreedCents, currency),
  };

  if (feeCents == null || !payoutComplete) {
    return { exact: false, currency, agreedCents, lines: [agreedLine] };
  }

  const storedNet = centsOf(payment.net_payout_cents ?? payment.netPayoutCents);
  const receivedCents =
    storedNet == null ? Math.max(0, agreedCents - Math.max(0, feeCents)) : storedNet;
  const feeLabel =
    feeCents > 0
      ? `-${formatReceiptCents(feeCents, currency)}`
      : formatReceiptCents(0, currency);

  return {
    exact: true,
    currency,
    agreedCents,
    feeCents: Math.max(0, feeCents),
    receivedCents,
    lines: [
      agreedLine,
      {
        label: STRIPE_FEE_LABEL,
        amountCents: Math.max(0, feeCents),
        amountLabel: feeLabel,
      },
      {
        label: AMOUNT_RECEIVED_LABEL,
        amountCents: receivedCents,
        amountLabel: formatReceiptCents(receivedCents, currency),
      },
    ],
  };
}
