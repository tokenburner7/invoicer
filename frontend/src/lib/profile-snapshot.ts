import type { BusinessProfile } from "./types";

export function profileFormSnapshot(profile: BusinessProfile): string {
  return JSON.stringify({
    business_name: profile.business_name,
    email: profile.email,
    phone: profile.phone,
    address: profile.address,
    tax_rate: profile.tax_rate,
    currency: profile.currency,
    invoice_prefix: profile.invoice_prefix,
    quote_prefix: profile.quote_prefix,
    payment_instructions: profile.payment_instructions,
  });
}