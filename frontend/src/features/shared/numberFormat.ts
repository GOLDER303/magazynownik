const quantityFormat = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 3 });

// Quantity with a decimal comma, or a dash when missing.
export function formatQuantity(quantity: number | null): string {
  return quantity === null ? "—" : quantityFormat.format(quantity);
}
