// Google Calendar API v3, read-only. Events are shown on HOME and kept in memory only (never saved or exported).
import type { FetchLike } from './drive';

export interface CalEvent {
  id: string;
  summary: string;
  start: string; // ISO dateTime or YYYY-MM-DD for all-day
  end: string;
  allDay: boolean;
  location?: string;
  htmlLink?: string;
}

export async function upcomingEvents(token: string, days = 14, max = 15, f: FetchLike = fetch, now = new Date()): Promise<CalEvent[]> {
  const timeMax = new Date(now.getTime() + days * 86400000);
  const u = `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=${max}&timeMin=${encodeURIComponent(now.toISOString())}&timeMax=${encodeURIComponent(timeMax.toISOString())}&fields=${encodeURIComponent('items(id,summary,start,end,location,htmlLink,status)')}`;
  const res = await f(u, { headers: { Authorization: `Bearer ${token}` } });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try { msg = JSON.parse(text).error?.message || text; } catch { /* */ }
    throw new Error(`Google Calendar ${res.status}: ${msg}`);
  }
  const j = JSON.parse(text) as { items?: { id: string; summary?: string; status?: string; location?: string; htmlLink?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }[] };
  return (j.items || [])
    .filter((e) => e.status !== 'cancelled')
    .map((e) => ({
      id: e.id,
      summary: e.summary || '(no title)',
      start: e.start?.dateTime || e.start?.date || '',
      end: e.end?.dateTime || e.end?.date || '',
      allDay: !e.start?.dateTime,
      location: e.location,
      htmlLink: e.htmlLink,
    }));
}
