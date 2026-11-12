/** Pidä synkassa tiedoston supabase_schema.sql funktion consume_receipt_credit kanssa. */
export const FREE_RECEIPT_LIMIT = 5

export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024

/** Moniosaisen lomakkeen yläraja. Itse tiedosto tarkistetaan erikseen 10 Mt:hen. */
export const MAX_REQUEST_BYTES = 11 * 1024 * 1024

export const PRO_PRICE_LABEL = "14,90 € / kk"

export const RECEIPT_ACCEPT = "application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
