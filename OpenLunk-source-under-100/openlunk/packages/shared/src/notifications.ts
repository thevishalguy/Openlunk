import type { InterviewSession, JobOffer, User } from './index.js';
export interface NotificationTemplate { subject: string; text: string; }
export function offerNotification(recipient: User, offer: JobOffer, companyName: string, webOrigin: string): NotificationTemplate {
  return { subject: `OpenLunk Job Offer · ${offer.roleTitle}`, text: `Hi ${recipient.displayName},\n\n${companyName} sent you a job offer for ${offer.roleTitle} (${offer.compensation}).\n\nReview it in OpenLunk: ${webOrigin}/messages?conversation=${encodeURIComponent(offer.conversationId)}\n\n— OpenLunk` };
}
export function interviewNotification(recipient: User, interview: InterviewSession, webOrigin: string): NotificationTemplate {
  return { subject: `OpenLunk Meet · ${interview.title}`, text: `Hi ${recipient.displayName},\n\nYour interview is ${interview.startsAt ? `scheduled for ${interview.startsAt}` : 'ready to join'}.\n\nOpenLunk Meet room: ${webOrigin}${interview.roomPath}\n\nSign in to enter the private room.\n\n— OpenLunk` };
}
export function messageNotification(recipient: User, senderName: string, conversationId: string, webOrigin: string): NotificationTemplate {
  return { subject: `New OpenLunk message from ${senderName}`, text: `Hi ${recipient.displayName},\n\nYou have a new message from ${senderName}.\n\nRead it in OpenLunk: ${webOrigin}/messages?conversation=${encodeURIComponent(conversationId)}\n\n— OpenLunk` };
}
