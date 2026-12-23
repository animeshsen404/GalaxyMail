import { CheckCircle2 } from 'lucide-react';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="gm-gloss-canvas-alt border-b border-[#E7E1D3]/90 py-16 sm:py-24 dark:border-[#242C47]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7E1D3] pb-8 sm:flex-row sm:items-end dark:border-[#242C47]">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
                Workflow architecture
              </p>
            </div>
            <h2 className="font-display mt-2.5 [text-wrap:balance] text-3xl font-semibold tracking-tight text-[#111528] sm:text-4xl dark:text-[#F5F2EA]">
              How it works
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
              Five disciplined steps from adding your sending domain to inspecting message-level delivery logs.
            </p>
          </div>
          <p className="font-mono text-xs text-[#5D6478] dark:text-[#98A2BE]">
            01 — 05 · End-to-end dispatch pipeline
          </p>
        </div>

        <ol className="divide-y divide-[#E7E1D3] dark:divide-[#242C47]">
          {/* Step 1: Connect domain */}
          <li className="py-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                  01. Domain verification
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Connect your domain
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                  Enter the domain you send from and copy the SPF, DKIM, and DMARC entries into
                  your DNS host. GalaxyMail verifies propagation automatically before any message queues.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="gm-glass-card overflow-x-auto rounded-lg border border-white/80 p-4 text-xs sm:p-5 dark:border-[#242C47]">
                  <div className="grid min-w-[440px] grid-cols-12 items-center gap-2 border-b border-[#E7E1D3] pb-2.5 font-medium text-[#5D6478] dark:border-[#242C47] dark:text-[#98A2BE]">
                    <span className="col-span-2">Type</span>
                    <span className="col-span-3">Host</span>
                    <span className="col-span-5">Record value</span>
                    <span className="col-span-2 text-right">Status</span>
                  </div>
                  <div className="font-mono mt-2.5 grid min-w-[440px] grid-cols-12 items-center gap-2 text-[#111528] dark:text-[#E8E4D8]">
                    <span className="col-span-2 font-semibold">SPF</span>
                    <span className="col-span-3 text-[#4D5366] dark:text-[#B8C0D6]">@</span>
                    <span className="col-span-5 truncate text-[#4D5366] dark:text-[#B8C0D6]">
                      v=spf1 include:relay.scriptgalaxy.in ~all
                    </span>
                    <span className="col-span-2 text-right font-semibold text-[#0F766E] dark:text-emerald-400">
                      Verified
                    </span>
                  </div>
                  <div className="font-mono mt-2.5 grid min-w-[440px] grid-cols-12 items-center gap-2 border-t border-[#EAE3D3] pt-2.5 text-[#111528] dark:border-[#242C47] dark:text-[#E8E4D8]">
                    <span className="col-span-2 font-semibold">DKIM</span>
                    <span className="col-span-3 truncate text-[#4D5366] dark:text-[#B8C0D6]">
                      gm1._domainkey
                    </span>
                    <span className="col-span-5 truncate text-[#4D5366] dark:text-[#B8C0D6]">
                      k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...
                    </span>
                    <span className="col-span-2 text-right font-semibold text-[#0F766E] dark:text-emerald-400">
                      Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </li>

          {/* Step 2: Import contacts */}
          <li className="py-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                  02. Audience hygiene
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Import contacts
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                  Upload a CSV file into a named contact list with live MX scrubbing. Configure each
                  list for single opt-in or double opt-in while global suppressions remain protected.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="gm-glass-card rounded-lg border border-white/80 p-4 text-xs sm:p-5 dark:border-[#242C47]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      subscribers-november.csv
                    </span>
                    <span className="font-mono text-[#5D6478] dark:text-[#98A2BE]">
                      Mapped columns: email, first_name
                    </span>
                  </div>
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E1D3] pt-3.5 dark:border-[#242C47]">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[#5D6478] dark:text-[#98A2BE]">Opt-in policy:</span>
                      <span className="text-[#4D5366] dark:text-[#B8C0D6]">Single opt-in</span>
                      <span aria-hidden="true" className="text-[#9A7B22] dark:text-[#D6BA59]">
                        /
                      </span>
                      <span className="font-semibold text-[#85691B] underline decoration-[#9A7B22] underline-offset-4 dark:text-[#D6BA59]">
                        Double opt-in active
                      </span>
                    </div>
                    <span className="font-mono text-[#0F766E] dark:text-emerald-400">
                      0 invalid MX domains
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </li>

          {/* Step 3: Build the email */}
          <li className="py-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                  03. Campaign composition
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Build the email
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                  Start from a clean template in the editor, validate personalization fallbacks, and
                  inspect desktop and mobile renderings side by side before queuing.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="gm-glass-card rounded-lg border border-white/80 p-4 text-xs sm:p-5 dark:border-[#242C47]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D3] pb-3 dark:border-[#242C47]">
                    <span className="font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      Template: Monthly Release Dispatch
                    </span>
                    <span className="font-mono text-[#5D6478] dark:text-[#98A2BE]">
                      Viewports: Desktop · Mobile
                    </span>
                  </div>
                  <p className="mt-3 font-medium text-[#111528] dark:text-[#F5F2EA]">
                    Subject: November schedule and domain relay updates
                  </p>
                  <p className="mt-1.5 text-[#5D6478] dark:text-[#98A2BE]">
                    Hi {'{{first_name | there}}'}, here are this month&apos;s delivery improvements and
                    scheduled maintenance windows...
                  </p>
                </div>
              </div>
            </div>
          </li>

          {/* Step 4: Send or schedule */}
          <li className="py-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                  04. Paced dispatch
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Send or schedule
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                  Choose your target subscriber segment, trigger immediate delivery, or lock in a
                  scheduled send window with automatic ISP rate pacing.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="gm-glass-card flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/80 p-4 text-xs sm:p-5 dark:border-[#242C47]">
                  <div>
                    <p className="text-[#5D6478] dark:text-[#98A2BE]">Target list</p>
                    <p className="mt-1 font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      Newsletter Subscribers (9,850)
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5D6478] dark:text-[#98A2BE]">Dispatch window</p>
                    <p className="font-mono mt-1 font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      Tuesday · 09:00 UTC
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[#85691B] dark:text-[#D6BA59]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Scheduled for dispatch</span>
                  </div>
                </div>
              </div>
            </div>
          </li>

          {/* Step 5: Read the results */}
          <li className="pt-10 pb-2">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                  05. Delivery telemetry
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Read the results
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                  Inspect delivered, opened, clicked, bounced, and delayed queue counts in real time,
                  and drill into individual SMTP logs whenever needed.
                </p>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="gm-glass-card rounded-lg border border-white/80 p-4 text-xs sm:p-5 dark:border-[#242C47]">
                  <div className="flex items-center justify-between border-b border-[#E7E1D3] pb-2.5 dark:border-[#242C47]">
                    <span className="font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      Dashboard counts &amp; logs
                    </span>
                    <span className="font-mono text-[#5D6478] dark:text-[#98A2BE]">
                      Sample telemetry
                    </span>
                  </div>
                  <dl className="mt-3.5 grid grid-cols-2 gap-4 sm:grid-cols-5">
                    <div>
                      <dt className="text-[#5D6478] dark:text-[#98A2BE]">Delivered</dt>
                      <dd className="font-mono mt-1 text-sm font-semibold text-[#0F766E] tabular-nums dark:text-emerald-400">
                        98.4%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5D6478] dark:text-[#98A2BE]">Opened</dt>
                      <dd className="font-mono mt-1 text-sm font-semibold text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                        41.2%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5D6478] dark:text-[#98A2BE]">Clicked</dt>
                      <dd className="font-mono mt-1 text-sm font-semibold text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                        6.8%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5D6478] dark:text-[#98A2BE]">Bounced</dt>
                      <dd className="font-mono mt-1 text-sm font-semibold text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                        1.6%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5D6478] dark:text-[#98A2BE]">Queued</dt>
                      <dd className="font-mono mt-1 text-sm font-semibold text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                        0
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
