const money = new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' });
export const euros = (cents: number) => money.format(cents / 100);

// Keep prices and travel costs in cents, including comma-decimal inputs.
export function parseCents(input: string): number | null {
  if (!/^\d{1,7}([.,]\d{0,2})?$/.test(input.trim())) return null;
  const [whole, fraction = ''] = input.trim().split(/[.,]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
