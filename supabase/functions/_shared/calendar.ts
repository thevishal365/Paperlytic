const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function istDate(time = Date.now()) {
  return calendar.format(time);
}

export function monthStart(time = Date.now()) {
  return istDate(time).slice(0, 7) + "-01";
}

export function monthBounds(start: string) {
  const from = Date.parse(start + "T00:00:00+05:30");
  const nextMonth = new Date(start);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const next = nextMonth.toISOString().slice(0, 10);
  return { from, until: Date.parse(next + "T00:00:00+05:30") };
}
