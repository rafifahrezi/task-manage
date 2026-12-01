/** 42-cell grid starting Monday, covering the whole month plus leading/trailing days. */
export function monthGrid(month: Date): Date[] {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (start.getDay() + 6) % 7;
  const first = new Date(start.getFullYear(), start.getMonth(), 1 - offset);
  return Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
}
