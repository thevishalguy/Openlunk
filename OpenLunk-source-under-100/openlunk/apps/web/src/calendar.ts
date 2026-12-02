import type { InterviewSession } from '@openlunk/shared';

export function calendarLinks(interview: InterviewSession): { google: string; outlook: string } | null {
  if (!interview.startsAt) return null;
  const start = new Date(interview.startsAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const compact = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const room = new URL(interview.roomPath, window.location.origin).toString();
  const title = `OpenLunk Meet: ${interview.title}`;
  const google = new URL('https://calendar.google.com/calendar/render');
  google.searchParams.set('action', 'TEMPLATE'); google.searchParams.set('text', title);
  google.searchParams.set('dates', `${compact(start)}/${compact(end)}`);
  google.searchParams.set('details', room); google.searchParams.set('location', room);
  const outlook = new URL('https://outlook.live.com/calendar/0/deeplink/compose');
  outlook.searchParams.set('subject', title); outlook.searchParams.set('startdt', start.toISOString());
  outlook.searchParams.set('enddt', end.toISOString()); outlook.searchParams.set('body', room); outlook.searchParams.set('location', room);
  return { google: google.toString(), outlook: outlook.toString() };
}
