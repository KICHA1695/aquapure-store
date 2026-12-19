// Dealer bulk-order rules (client-side; Firestore rules cannot loop over order items).
export const DEALER_MIN_QTY = 5;   // minimum units per product line for a dealer order
export const DEALER_BULK_PRESETS = [10, 25, 50];

export function validateCartForRole(lines: Array<{ name: string; quantity: number; stock: number }>, isDealer: boolean): string | null {
  for (const l of lines) {
    if (l.quantity > l.stock) return `${l.name}: only ${l.stock} in stock.`;
    if (isDealer && l.quantity < DEALER_MIN_QTY) return `${l.name}: dealer orders need at least ${DEALER_MIN_QTY} units per product (bulk order).`;
  }
  return null;
}
