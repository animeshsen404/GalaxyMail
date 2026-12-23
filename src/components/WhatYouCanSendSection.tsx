const SEND_EXAMPLES = [
  {
    index: '01',
    title: 'Monthly newsletter',
    sentence:
      'Put your monthly product notes or company digest into a reusable template, inspect desktop and mobile previews, and send from your own domain.',
  },
  {
    index: '02',
    title: 'Transactional updates via API',
    sentence:
      'Connect your storefront or backend with authenticated SMTP or REST API keys so receipts, password resets, and order alerts leave on your domain.',
  },
  {
    index: '03',
    title: 'Event & webinar reminders',
    sentence:
      'Import attendee emails from CSV into a clean segment and schedule timed reminders ahead of workshops, launches, and briefings.',
  },
  {
    index: '04',
    title: 'Lifecycle & product updates',
    sentence:
      'Draft targeted announcements in the composer, dispatch exclusively to opted-in customers, and track delivered, clicked, and bounced telemetry.',
  },
] as const;

export function WhatYouCanSendSection() {
  return (
    <section
      id="what-you-can-send"
      className="gm-gloss-dark border-b border-[#242C47] py-16 text-[#F5F2EA] sm:py-22"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-[#D6BA59]" aria-hidden="true" />
                <p className="text-xs font-semibold tracking-wide text-[#D6BA59]">
                  Supported workloads
                </p>
              </div>
              <h2 className="font-display mt-3 [text-wrap:balance] text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                What you can send
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#B8C0D6]">
                Use the campaign editor for scheduled announcements, or connect your own software
                over authenticated SMTP and the Send API.
              </p>
            </div>
            <p className="mt-8 border-t border-[#242C47] pt-5 text-sm leading-relaxed text-[#98A2BE]">
              Need inbound replies or CRM sync? Provision domain mailboxes and stream HMAC-signed
              delivery webhooks directly into your customer database.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            {SEND_EXAMPLES.map((item) => (
              <div
                key={item.title}
                className="gm-gloss-dark-card rounded-xl border border-white/12 p-6 sm:p-7"
              >
                <p className="font-mono text-xs font-semibold text-[#D6BA59]">
                  {item.index}.
                </p>
                <h3 className="font-display mt-2 text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B8C0D6]">
                  {item.sentence}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
