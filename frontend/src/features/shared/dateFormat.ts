const dateFormat = new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });

// Local calendar date as yyyy-mm-dd.
export function getLocalIsoDate(date: Date): string {
  const monthText = String(date.getMonth() + 1).padStart(2, "0");
  const dayText = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${monthText}-${dayText}`;
}

// Date or date-time as dd.mm.yyyy, or a dash when missing.
export function formatDate(isoDate: string | null): string {
  if (!isoDate) return "—";
  const [yearText, monthText, dayText] = isoDate.slice(0, 10).split("-");
  return dateFormat.format(new Date(Number(yearText), Number(monthText) - 1, Number(dayText)));
}

// Whole calendar days from one yyyy-mm-dd date to another.
export function getDaysBetween(fromIsoDate: string, toIsoDate: string): number {
  const toUtcDay = (isoDate: string) => {
    const [yearText, monthText, dayText] = isoDate.slice(0, 10).split("-");
    return Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText));
  };
  return Math.round((toUtcDay(toIsoDate) - toUtcDay(fromIsoDate)) / 86_400_000);
}

// Days past the due date with the Polish plural.
export function getDaysOverdueLabel(daysOverdue: number): string {
  return `${daysOverdue} ${daysOverdue === 1 ? "dzień" : "dni"} po terminie`;
}
