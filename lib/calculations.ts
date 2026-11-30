/**
 * Calcule le volume vendu et le montant en FCFA
 */
export function calculateVente(startIndex: string | number, endIndex: string | number, price: string | number) {
  const start = typeof startIndex === "string" ? parseFloat(startIndex) : startIndex;
  const end = typeof endIndex === "string" ? parseFloat(endIndex) : endIndex;
  const p = typeof price === "string" ? parseFloat(price) : price;

  if (isNaN(start) || isNaN(end) || isNaN(p)) return { liters: 0, amount: 0 };

  const liters = Math.max(0, end - start);
  const amount = Math.round(liters * p); // Arrondi au franc près (FCFA)

  return {
    liters: parseFloat(liters.toFixed(2)),
    amount: amount
  };
}
