// interface
interface ICalendarEvent { title: string; startsAt: Date; endsAt: Date; details?: string; location?: string }

// utils
export function googleCalendarUrl(event: ICalendarEvent) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.startsAt)}/${stamp(event.endsAt)}`,
  });

  if (event.details) params.set("details", event.details);
  if (event.location) params.set("location", event.location);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
