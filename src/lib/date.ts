export function beijingDay(date: string) {
  return new Date(Date.parse(date) + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}
