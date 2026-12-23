import nodemailer from 'nodemailer';
import type {
  CareerEnquiry,
  SupportEnquiry,
  SupportSettings,
} from '../types/galaxyMail.ts';
import {
  isSafeHttpUrl,
  isValidEmailAddress,
} from '../utils/galaxyMailLogic.ts';

export const DEFAULT_ENQUIRY_INBOX = 'support@scriptgalaxy.in';

export interface EnquiryEmailPayload {
  to: string[];
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailDeliveryResult {
  sent: boolean;
  channel: 'smtp' | 'resend' | 'unconfigured' | 'error';
  recipients: string[];
  error?: string;
}

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHeaderValue(value: string, maxLength = 180): string {
  return String(value ?? '')
    .replace(/[\r\n\0]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function formatTextWithHtmlBreaks(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
}

function resolveAdminPortalUrl(appUrl?: string): string {
  const candidate = (appUrl ?? process.env.APP_URL ?? '').trim().replace(/\/+$/, '');
  if (candidate && /^https?:\/\//i.test(candidate)) {
    return `${candidate}/admin`;
  }
  return 'https://scriptgalaxy.in/admin';
}

export function resolveEnquiryRecipients(
  supportSettings?: SupportSettings | null,
  overrideEnvRecipient?: string
): string[] {
  const envOverride = (overrideEnvRecipient ?? process.env.ENQUIRY_ALERT_TO ?? '')
    .trim()
    .toLowerCase();
  if (envOverride && isValidEmailAddress(envOverride)) {
    return [envOverride];
  }

  const recipients: string[] = [DEFAULT_ENQUIRY_INBOX];
  const configuredPrimary = (supportSettings?.emailIds?.[0]?.email ?? '')
    .trim()
    .toLowerCase();
  if (
    configuredPrimary &&
    isValidEmailAddress(configuredPrimary) &&
    !recipients.includes(configuredPrimary)
  ) {
    recipients.push(configuredPrimary);
  }
  return recipients;
}

function resolveReplyTo(email: string): string | undefined {
  const cleaned = sanitizeHeaderValue(email, 160).toLowerCase();
  return isValidEmailAddress(cleaned) ? cleaned : undefined;
}

function renderEmailShell(options: {
  badgeText: string;
  heading: string;
  referenceId: string;
  summaryRows: Array<{ label: string; valueHtml: string }>;
  messageLabel: string;
  messageBody: string;
  adminUrl: string;
}): string {
  const rowsHtml = options.summaryRows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #EAE4D3;width:165px;font-size:12px;font-weight:600;color:#5D6478;vertical-align:top;background:#FBF9F4;">
            ${escapeHtml(row.label)}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #EAE4D3;font-size:13px;color:#111528;vertical-align:top;background:#FFFFFF;">
            ${row.valueHtml}
          </td>
        </tr>`
    )
    .join('');

  const safeAdminUrl = escapeHtml(options.adminUrl);

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#F6F3EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111528;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #DED7C6;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:#0D111F;padding:20px 24px;border-bottom:2px solid #D6BA59;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#D6BA59;">
            ${escapeHtml(options.badgeText)} &middot; ${escapeHtml(options.referenceId)}
          </p>
          <h1 style="margin:6px 0 0 0;font-size:20px;line-height:1.3;font-weight:600;color:#FFFFFF;">
            ${escapeHtml(options.heading)}
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #EAE4D3;border-collapse:collapse;border-radius:6px;overflow:hidden;">
            ${rowsHtml}
          </table>

          <div style="margin-top:18px;border:1px solid #EAE4D3;border-radius:6px;background:#FBF9F4;padding:14px 16px;">
            <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#5D6478;">
              ${escapeHtml(options.messageLabel)}
            </p>
            <div style="font-size:14px;line-height:1.6;color:#111528;">
              ${formatTextWithHtmlBreaks(options.messageBody)}
            </div>
          </div>

          <div style="margin-top:20px;">
            <a href="${safeAdminUrl}" style="display:inline-block;background:#0D111F;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:600;padding:10px 18px;border-radius:6px;border:1px solid #9A7B22;">
              Open GalaxyMail Admin Panel
            </a>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 24px;background:#FBF9F4;border-top:1px solid #EAE4D3;font-size:11px;color:#5D6478;">
          Sent automatically by GalaxyMail Enquiry Routing &middot; Reply directly to respond to the sender.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildSupportEnquiryEmailPayload(
  enquiry: SupportEnquiry,
  supportSettings?: SupportSettings | null,
  appUrl?: string,
  overrideEnvRecipient?: string
): EnquiryEmailPayload {
  const isSales = enquiry.department === 'sales';
  const categoryLabel = isSales ? 'Plan Purchase & Sales' : 'Technical Support';
  const safeTopic = sanitizeHeaderValue(enquiry.topic, 120) || 'General Enquiry';
  const safeTicketId = sanitizeHeaderValue(enquiry.ticketId, 32);
  const safeName = sanitizeHeaderValue(enquiry.fullName, 100);
  const replyTo = resolveReplyTo(enquiry.email);
  const adminUrl = resolveAdminPortalUrl(appUrl);
  const recipients = resolveEnquiryRecipients(supportSettings, overrideEnvRecipient);

  const subject = isSales
    ? `[GalaxyMail Plan & Sales] ${safeTicketId}: ${safeTopic} (${safeName})`
    : `[GalaxyMail Support] ${safeTicketId}: ${safeTopic} (${safeName})`;

  const text = [
    `New ${categoryLabel} Enquiry Received`,
    `Ticket ID: ${enquiry.ticketId}`,
    `Category: ${categoryLabel}`,
    `Plan / Topic: ${enquiry.topic}`,
    `Name: ${enquiry.fullName}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone || 'Not provided'}`,
    `Monthly Volume: ${enquiry.monthlyVolume}`,
    `Submitted At: ${enquiry.createdAt}`,
    '',
    'Message:',
    enquiry.message,
    '',
    `Manage in Admin Panel: ${adminUrl}`,
  ].join('\n');

  const html = renderEmailShell({
    badgeText: categoryLabel,
    heading: `New ${categoryLabel} Enquiry: ${enquiry.topic}`,
    referenceId: enquiry.ticketId,
    summaryRows: [
      { label: 'Enquiry Type', valueHtml: escapeHtml(categoryLabel) },
      { label: 'Plan / Topic', valueHtml: `<strong>${escapeHtml(enquiry.topic)}</strong>` },
      { label: 'Sender Name', valueHtml: escapeHtml(enquiry.fullName) },
      {
        label: 'Email',
        valueHtml: replyTo
          ? `<a href="mailto:${escapeHtml(replyTo)}" style="color:#85691B;text-decoration:underline;">${escapeHtml(enquiry.email)}</a>`
          : escapeHtml(enquiry.email),
      },
      {
        label: 'Phone / Mobile',
        valueHtml: escapeHtml(enquiry.phone || 'Not provided'),
      },
      { label: 'Estimated Volume', valueHtml: escapeHtml(enquiry.monthlyVolume) },
      { label: 'Submitted At', valueHtml: escapeHtml(enquiry.createdAt) },
    ],
    messageLabel: 'Customer Message',
    messageBody: enquiry.message,
    adminUrl,
  });

  return {
    to: recipients,
    replyTo,
    subject,
    text,
    html,
  };
}

export function buildCareerEnquiryEmailPayload(
  enquiry: CareerEnquiry,
  supportSettings?: SupportSettings | null,
  appUrl?: string,
  overrideEnvRecipient?: string
): EnquiryEmailPayload {
  const typeLabel =
    enquiry.opportunityType === 'job'
      ? 'Job Application'
      : enquiry.opportunityType === 'internship'
      ? 'Internship Application'
      : 'General Career / Internship Enquiry';

  const safeRef = sanitizeHeaderValue(enquiry.referenceId, 32);
  const safeRole = sanitizeHeaderValue(enquiry.postingTitle, 120) || 'Open Role Enquiry';
  const safeName = sanitizeHeaderValue(enquiry.fullName, 100);
  const replyTo = resolveReplyTo(enquiry.email);
  const adminUrl = resolveAdminPortalUrl(appUrl);
  const recipients = resolveEnquiryRecipients(supportSettings, overrideEnvRecipient);

  const portfolioCandidate = (enquiry.portfolioUrl ?? '').trim();
  const safePortfolioHref =
    portfolioCandidate && isSafeHttpUrl(portfolioCandidate) ? portfolioCandidate : '';

  const subject = `[GalaxyMail Careers — ${typeLabel}] ${safeRef}: ${safeRole} (${safeName})`;

  const text = [
    `New ${typeLabel} Received`,
    `Reference ID: ${enquiry.referenceId}`,
    `Track: ${typeLabel}`,
    `Role / Cohort: ${enquiry.postingTitle}`,
    `Candidate Name: ${enquiry.fullName}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone || 'Not provided'}`,
    `Location: ${enquiry.location || 'Not provided'}`,
    `Experience / Education: ${enquiry.experienceSummary || 'Not provided'}`,
    `Portfolio / Resume Link: ${safePortfolioHref || 'Not provided'}`,
    `Submitted At: ${enquiry.createdAt}`,
    '',
    'Cover Message:',
    enquiry.coverMessage,
    '',
    `Manage in Admin Panel: ${adminUrl}`,
  ].join('\n');

  const portfolioHtml = safePortfolioHref
    ? `<a href="${escapeHtml(safePortfolioHref)}" style="color:#85691B;text-decoration:underline;">${escapeHtml(safePortfolioHref)}</a>`
    : 'Not provided';

  const html = renderEmailShell({
    badgeText: `Careers · ${typeLabel}`,
    heading: `${typeLabel}: ${enquiry.postingTitle}`,
    referenceId: enquiry.referenceId,
    summaryRows: [
      { label: 'Application Track', valueHtml: escapeHtml(typeLabel) },
      { label: 'Role / Cohort', valueHtml: `<strong>${escapeHtml(enquiry.postingTitle)}</strong>` },
      { label: 'Applicant Name', valueHtml: escapeHtml(enquiry.fullName) },
      {
        label: 'Email',
        valueHtml: replyTo
          ? `<a href="mailto:${escapeHtml(replyTo)}" style="color:#85691B;text-decoration:underline;">${escapeHtml(enquiry.email)}</a>`
          : escapeHtml(enquiry.email),
      },
      { label: 'Phone / Mobile', valueHtml: escapeHtml(enquiry.phone || 'Not provided') },
      { label: 'Location', valueHtml: escapeHtml(enquiry.location || 'Not provided') },
      {
        label: 'Experience / Degree',
        valueHtml: escapeHtml(enquiry.experienceSummary || 'Not provided'),
      },
      { label: 'Portfolio / Resume', valueHtml: portfolioHtml },
      { label: 'Submitted At', valueHtml: escapeHtml(enquiry.createdAt) },
    ],
    messageLabel: 'Applicant Note & Background',
    messageBody: enquiry.coverMessage,
    adminUrl,
  });

  return {
    to: recipients,
    replyTo,
    subject,
    text,
    html,
  };
}

function isUsableConfigValue(value: string | undefined): boolean {
  const normalized = (value ?? '').trim();
  if (!normalized) return false;
  const lower = normalized.toLowerCase();
  if (
    lower === 'none' ||
    lower === 'unused' ||
    lower === 'na' ||
    lower === 'n/a' ||
    lower === 'null' ||
    lower === 'smtp.yourmailhost.com' ||
    normalized.startsWith('MY_')
  ) {
    return false;
  }
  return true;
}

export function getMailerTransportStatus(): {
  configured: boolean;
  mode: 'smtp' | 'resend' | 'unconfigured';
} {
  if (isUsableConfigValue(process.env.SMTP_HOST)) {
    return { configured: true, mode: 'smtp' };
  }
  if (isUsableConfigValue(process.env.RESEND_API_KEY)) {
    return { configured: true, mode: 'resend' };
  }
  return { configured: false, mode: 'unconfigured' };
}

export async function dispatchEnquiryEmail(
  payload: EnquiryEmailPayload
): Promise<MailDeliveryResult> {
  const smtpHost = isUsableConfigValue(process.env.SMTP_HOST)
    ? (process.env.SMTP_HOST ?? '').trim()
    : '';
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpSecureEnv = (process.env.SMTP_SECURE ?? '').trim().toLowerCase();
  const smtpSecure =
    smtpSecureEnv === 'true' ? true : smtpSecureEnv === 'false' ? false : smtpPort === 465;
  const smtpUser = isUsableConfigValue(process.env.SMTP_USER)
    ? (process.env.SMTP_USER ?? '').trim()
    : '';
  const smtpPass = isUsableConfigValue(process.env.SMTP_PASS)
    ? (process.env.SMTP_PASS ?? '')
    : '';
  const rawFrom = isUsableConfigValue(process.env.SMTP_FROM)
    ? process.env.SMTP_FROM
    : smtpUser || DEFAULT_ENQUIRY_INBOX;
  const fromAddress = sanitizeHeaderValue(rawFrom || DEFAULT_ENQUIRY_INBOX, 180) || DEFAULT_ENQUIRY_INBOX;

  if (smtpHost) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) && smtpPort > 0 ? smtpPort : 587,
        secure: smtpSecure,
        ...(smtpUser
          ? {
              auth: {
                user: smtpUser,
                pass: smtpPass,
              },
            }
          : {}),
        connectionTimeout: 6000,
        greetingTimeout: 6000,
        socketTimeout: 8000,
      });

      await transporter.sendMail({
        from: `GalaxyMail Enquiries <${fromAddress}>`,
        to: payload.to.join(', '),
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });

      return {
        sent: true,
        channel: 'smtp',
        recipients: payload.to,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'SMTP delivery error';
      console.warn(`[GalaxyMail Mailer] SMTP delivery failed: ${reason}`);
      return {
        sent: false,
        channel: 'error',
        recipients: payload.to,
        error: reason,
      };
    }
  }

  const resendApiKey = isUsableConfigValue(process.env.RESEND_API_KEY)
    ? (process.env.RESEND_API_KEY ?? '').trim()
    : '';
  if (resendApiKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `GalaxyMail Enquiries <${fromAddress}>`,
          to: payload.to,
          ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        }),
        signal: AbortSignal.timeout(7000),
      });

      if (!response.ok) {
        const reason = `Resend HTTP ${response.status}`;
        console.warn(`[GalaxyMail Mailer] ${reason}`);
        return {
          sent: false,
          channel: 'error',
          recipients: payload.to,
          error: reason,
        };
      }

      return {
        sent: true,
        channel: 'resend',
        recipients: payload.to,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Resend delivery error';
      console.warn(`[GalaxyMail Mailer] Resend delivery failed: ${reason}`);
      return {
        sent: false,
        channel: 'error',
        recipients: payload.to,
        error: reason,
      };
    }
  }

  return {
    sent: false,
    channel: 'unconfigured',
    recipients: payload.to,
  };
}

export async function sendSupportEnquiryEmail(
  enquiry: SupportEnquiry,
  supportSettings?: SupportSettings | null
): Promise<MailDeliveryResult> {
  const payload = buildSupportEnquiryEmailPayload(enquiry, supportSettings);
  return dispatchEnquiryEmail(payload);
}

export async function sendCareerEnquiryEmail(
  enquiry: CareerEnquiry,
  supportSettings?: SupportSettings | null
): Promise<MailDeliveryResult> {
  const payload = buildCareerEnquiryEmailPayload(enquiry, supportSettings);
  return dispatchEnquiryEmail(payload);
}
