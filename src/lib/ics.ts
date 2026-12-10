function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

export interface CalendarEventOptions {
  summary: string;
  description?: string;
  deadline: string; // YYYY-MM-DD
}

export function buildIcsContent(options: CalendarEventOptions): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.deadline)) {
    throw new Error("Некорректный формат даты для календаря");
  }

  const compactDate = options.deadline.replace(/-/g, "");
  const dtStamp = formatUtcTimestamp(new Date());
  const uid = `ponyatno-${compactDate}-${Math.random().toString(36).slice(2, 10)}@ponyatno.app`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ponyatno//Document Helper//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${compactDate}T090000`,
    `DTEND:${compactDate}T093000`,
    `SUMMARY:${escapeIcsText(options.summary)}`,
    ...(options.description
      ? [`DESCRIPTION:${escapeIcsText(options.description)}`]
      : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(options.summary)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadIcsEvent(options: CalendarEventOptions): void {
  const content = buildIcsContent(options);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const safeSlug = options.summary
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeSlug || "napominanie"}-${options.deadline}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
