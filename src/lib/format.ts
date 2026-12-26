const whole = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const number = (value: number) => whole.format(value);

/** Small amounts keep their cents, because KES 13.33 and KES 13.90 a click are not the same. */
export const money = (value: number) => `KES ${value !== 0 && value < 100 ? cents.format(value) : whole.format(value)}`;

export const NOT_AVAILABLE = "Not available";

export const costPerSale = (sales: number | null, cost: number | null) =>
  sales === null ? NOT_AVAILABLE : cost === null ? "None yet" : money(cost);

export const plural = (count: number, one: string, many = `${one}s`) => `${number(count)} ${count === 1 ? one : many}`;
