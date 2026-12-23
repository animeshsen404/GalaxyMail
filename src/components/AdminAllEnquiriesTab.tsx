import { useMemo, useState } from 'react';
import {
  Briefcase,
  ExternalLink,
  Headset,
  Inbox,
  RefreshCw,
  Save,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  deleteAdminCareerEnquiry,
  deleteAdminEnquiry,
  updateAdminCareerEnquiry,
  updateAdminEnquiry,
} from '../services/adminStore';
import type {
  CareerEnquiry,
  CareerEnquiryStatus,
  CareerEnquiryType,
  EnquiryDepartment,
  EnquiryStatus,
  SupportEnquiry,
} from '../types/galaxyMail';
import {
  CAREER_ENQUIRY_STATUSES,
  isSafeHttpUrl,
} from '../utils/galaxyMailLogic';

interface AdminAllEnquiriesTabProps {
  supportEnquiries: SupportEnquiry[];
  careerEnquiries: CareerEnquiry[];
  onSupportEnquiriesChange: (next: SupportEnquiry[]) => void;
  onCareerEnquiriesChange: (next: CareerEnquiry[]) => void;
  onRefreshEnquiries?: () => Promise<void>;
  isBusy: boolean;
  onSetBusy: (busy: boolean) => void;
  onStatusNotice: (notice: { ok: boolean; message: string } | null) => void;
}

type UnifiedFilter = 'all' | 'sales' | 'support' | 'careers';

type UnifiedEnquiryEntry =
  | {
      kind: 'support';
      sortMs: number;
      record: SupportEnquiry;
    }
  | {
      kind: 'career';
      sortMs: number;
      record: CareerEnquiry;
    };

const SUPPORT_STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const SUPPORT_STATUS_CLASSES: Record<EnquiryStatus, string> = {
  new: 'border-[#9A7B22] bg-[#FBF6E3] text-[#7A5E14]',
  in_progress: 'border-sky-300 bg-sky-50 text-sky-900',
  resolved: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  closed: 'border-[#DED6C1] bg-[#F4F0E5] text-[#4A4D5A]',
};

const CAREER_STATUS_LABELS: Record<CareerEnquiryStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  shortlisted: 'Shortlisted',
  rejected: 'Rejected',
  hired: 'Hired',
};

const CAREER_STATUS_CLASSES: Record<CareerEnquiryStatus, string> = {
  new: 'border-[#9A7B22] bg-[#FBF6E3] text-[#7A5E14]',
  reviewing: 'border-sky-300 bg-sky-50 text-sky-900',
  shortlisted: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  rejected: 'border-rose-300 bg-rose-50 text-rose-900',
  hired: 'border-indigo-300 bg-indigo-50 text-indigo-900',
};

function formatDateLabel(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Just now';
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(parsed));
}

export function AdminAllEnquiriesTab({
  supportEnquiries,
  careerEnquiries,
  onSupportEnquiriesChange,
  onCareerEnquiriesChange,
  onRefreshEnquiries,
  isBusy,
  onSetBusy,
  onStatusNotice,
}: AdminAllEnquiriesTabProps) {
  const [categoryFilter, setCategoryFilter] = useState<UnifiedFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [supportDrafts, setSupportDrafts] = useState<
    Record<
      string,
      {
        status: EnquiryStatus;
        department: EnquiryDepartment;
        adminNotes: string;
      }
    >
  >({});

  const [careerDrafts, setCareerDrafts] = useState<
    Record<
      string,
      {
        status: CareerEnquiryStatus;
        opportunityType: CareerEnquiryType;
        adminNotes: string;
      }
    >
  >({});

  const counts = useMemo(() => {
    const salesCount = supportEnquiries.filter((e) => e.department === 'sales').length;
    const supportCount = supportEnquiries.filter((e) => e.department === 'support').length;
    const careersCount = careerEnquiries.length;
    const unreadCount =
      supportEnquiries.filter((e) => e.status === 'new').length +
      careerEnquiries.filter((e) => e.status === 'new').length;

    return {
      total: supportEnquiries.length + careerEnquiries.length,
      salesCount,
      supportCount,
      careersCount,
      unreadCount,
    };
  }, [supportEnquiries, careerEnquiries]);

  const unifiedEntries = useMemo(() => {
    const combined: UnifiedEnquiryEntry[] = [
      ...supportEnquiries.map((record) => ({
        kind: 'support' as const,
        sortMs: Date.parse(record.createdAt) || 0,
        record,
      })),
      ...careerEnquiries.map((record) => ({
        kind: 'career' as const,
        sortMs: Date.parse(record.createdAt) || 0,
        record,
      })),
    ];

    combined.sort((a, b) => b.sortMs - a.sortMs);

    const q = searchQuery.trim().toLowerCase();
    return combined.filter((entry) => {
      if (categoryFilter === 'sales') {
        if (entry.kind !== 'support' || entry.record.department !== 'sales') {
          return false;
        }
      } else if (categoryFilter === 'support') {
        if (entry.kind !== 'support' || entry.record.department !== 'support') {
          return false;
        }
      } else if (categoryFilter === 'careers') {
        if (entry.kind !== 'career') {
          return false;
        }
      }

      if (!q) return true;

      if (entry.kind === 'support') {
        const r = entry.record;
        return (
          r.ticketId.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          (r.phone ?? '').toLowerCase().includes(q) ||
          r.topic.toLowerCase().includes(q) ||
          r.message.toLowerCase().includes(q)
        );
      }

      const c = entry.record;
      return (
        c.referenceId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q) ||
        c.postingTitle.toLowerCase().includes(q) ||
        (c.location ?? '').toLowerCase().includes(q) ||
        c.coverMessage.toLowerCase().includes(q)
      );
    });
  }, [supportEnquiries, careerEnquiries, categoryFilter, searchQuery]);

  const handleRefresh = async () => {
    if (!onRefreshEnquiries) return;
    setRefreshing(true);
    try {
      await onRefreshEnquiries();
    } finally {
      setRefreshing(false);
    }
  };

  const getSupportDraft = (item: SupportEnquiry) =>
    supportDrafts[item.id] ?? {
      status: item.status,
      department: item.department,
      adminNotes: item.adminNotes ?? '',
    };

  const getCareerDraft = (item: CareerEnquiry) =>
    careerDrafts[item.id] ?? {
      status: item.status,
      opportunityType: item.opportunityType,
      adminNotes: item.adminNotes ?? '',
    };

  const handleSaveSupport = async (item: SupportEnquiry) => {
    const draft = getSupportDraft(item);
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await updateAdminEnquiry(item, draft, supportEnquiries);
      onSupportEnquiriesChange(next);
      setSupportDrafts((prev) => {
        const clone = { ...prev };
        delete clone[item.id];
        return clone;
      });
      onStatusNotice({
        ok: true,
        message: `Updated ${item.ticketId} (${SUPPORT_STATUS_LABELS[draft.status]}).`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to update enquiry.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleDeleteSupport = async (item: SupportEnquiry) => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await deleteAdminEnquiry(item.id, supportEnquiries);
      onSupportEnquiriesChange(next);
      onStatusNotice({
        ok: true,
        message: `Deleted enquiry ${item.ticketId} from ${item.fullName}.`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to delete enquiry.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleSaveCareer = async (item: CareerEnquiry) => {
    const draft = getCareerDraft(item);
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await updateAdminCareerEnquiry(item, draft, careerEnquiries);
      onCareerEnquiriesChange(next);
      setCareerDrafts((prev) => {
        const clone = { ...prev };
        delete clone[item.id];
        return clone;
      });
      onStatusNotice({
        ok: true,
        message: `Updated application ${item.referenceId} (${CAREER_STATUS_LABELS[draft.status]}).`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to update application.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleDeleteCareer = async (item: CareerEnquiry) => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await deleteAdminCareerEnquiry(item.id, careerEnquiries);
      onCareerEnquiriesChange(next);
      onStatusNotice({
        ok: true,
        message: `Deleted application ${item.referenceId} from ${item.fullName}.`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to delete application.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-[#E2DAC3] bg-white p-5 sm:p-6 dark:border-[#242C47] dark:bg-[#12182D]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EDE7D8] pb-5 lg:flex-row lg:items-start dark:border-[#242C47]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Inbox className="h-5 w-5 shrink-0 text-[#9A7B22] dark:text-[#D6BA59]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F5F2EA]">
                Unified Enquiries Inbox
              </h2>
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#4A4D5A] dark:text-[#B8C0D6]">
              Every visitor enquiry across <span className="font-semibold">Plan &amp; Add-On Purchases</span>,{' '}
              <span className="font-semibold">Technical Support</span>, and{' '}
              <span className="font-semibold">Jobs &amp; Internships</span> arrives here and routes to{' '}
              <span className="font-mono">support@scriptgalaxy.in</span>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-sm border border-[#E2DAC3] bg-[#FBF9F4] px-3 py-2 text-center dark:border-[#242C47] dark:bg-[#0D111F]">
              <p className="font-mono text-base font-semibold text-[#111528] tabular-nums dark:text-white">
                {counts.total}
              </p>
              <p className="text-[11px] font-medium text-[#5D6478] dark:text-[#98A2BE]">
                All Enquiries
              </p>
            </div>
            <div className="rounded-sm border border-[#9A7B22]/40 bg-[#0D111F] px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-[#D6BA59] tabular-nums">
                {counts.salesCount}
              </p>
              <p className="text-[11px] font-medium text-[#E8E4D8]">Plan Purchases</p>
            </div>
            <div className="rounded-sm border border-sky-200 bg-sky-50 px-3 py-2 text-center dark:border-sky-900/60 dark:bg-sky-950/40">
              <p className="font-mono text-base font-semibold text-sky-900 tabular-nums dark:text-sky-300">
                {counts.supportCount}
              </p>
              <p className="text-[11px] font-medium text-sky-800 dark:text-sky-300">
                Support
              </p>
            </div>
            <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <p className="font-mono text-base font-semibold text-emerald-900 tabular-nums dark:text-emerald-300">
                {counts.careersCount}
              </p>
              <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                Jobs &amp; Interns
              </p>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs + Search + Refresh */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'sales', label: `Plan Purchases & Sales (${counts.salesCount})` },
                { id: 'support', label: `Support (${counts.supportCount})` },
                { id: 'careers', label: `Jobs & Internships (${counts.careersCount})` },
              ] as const
            ).map((btn) => {
              const active = categoryFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setCategoryFilter(btn.id)}
                  className={`rounded-sm px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border border-[#9A7B22] bg-[#0D111F] text-white dark:bg-[#D6BA59] dark:text-[#0D111F]'
                      : 'border border-[#DED6C1] bg-[#FBF9F4] text-[#4A4D5A] hover:border-[#9A7B22] hover:text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#B8C0D6]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#646775]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, name, email, plan, role..."
                className="w-full rounded-sm border border-[#DED6C1] bg-[#FBF9F4] py-2 pr-3 pl-8 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>

            {onRefreshEnquiries && (
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] disabled:opacity-60 dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            )}
          </div>
        </div>

        {/* Unified Feed */}
        {unifiedEntries.length === 0 ? (
          <div className="mt-6 rounded-md border border-dashed border-[#DED6C1] bg-[#FBF9F4] px-6 py-10 text-center dark:border-[#242C47] dark:bg-[#0D111F]">
            <p className="font-display text-base font-semibold text-[#181C2E] dark:text-white">
              {counts.total === 0
                ? 'No enquiries received yet'
                : 'No enquiries match your current filter'}
            </p>
            <p className="mt-1 text-xs text-[#5D6478] dark:text-[#98A2BE]">
              {counts.total === 0
                ? 'Job applications (/careers), plan purchase enquiries (/pricing), and support tickets (/support) will appear here automatically.'
                : 'Try clearing the search query or switching category tabs.'}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {unifiedEntries.map((entry) => {
              if (entry.kind === 'support') {
                const item = entry.record;
                const draft = getSupportDraft(item);
                const isSales = item.department === 'sales';
                const isDirty =
                  draft.status !== item.status ||
                  draft.department !== item.department ||
                  draft.adminNotes !== (item.adminNotes ?? '');

                return (
                  <article
                    key={`support-${item.id}`}
                    className="rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-5 dark:border-[#242C47] dark:bg-[#0D111F]"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-[#E7E1D3] pb-4 lg:flex-row lg:items-start dark:border-[#242C47]">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono rounded-sm border border-[#242C47] bg-[#0D111F] px-2 py-0.5 text-[11px] font-semibold text-[#D6BA59]">
                            {item.ticketId}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              isSales
                                ? 'border-[#0D111F] bg-[#151B2E] text-white'
                                : 'border-[#DED6C1] bg-white text-[#111528]'
                            }`}
                          >
                            {isSales ? (
                              <TrendingUp className="h-3 w-3 text-[#D6BA59]" aria-hidden="true" />
                            ) : (
                              <Headset className="h-3 w-3 text-[#9A7B22]" aria-hidden="true" />
                            )}
                            <span>{isSales ? 'Plan / Sales Purchase' : 'Support Enquiry'}</span>
                          </span>
                          <span
                            className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${SUPPORT_STATUS_CLASSES[item.status]}`}
                          >
                            {SUPPORT_STATUS_LABELS[item.status]}
                          </span>
                          <span className="font-mono text-[11px] text-[#5D6478] dark:text-[#98A2BE]">
                            {formatDateLabel(item.createdAt)}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-semibold text-[#111528] dark:text-white">
                          {item.topic}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
                          <span className="font-semibold text-[#111528] dark:text-white">
                            {item.fullName}
                          </span>
                          <a
                            href={`mailto:${item.email}`}
                            className="font-mono text-[#85691B] underline decoration-[#D6BA59]/60 underline-offset-2 hover:text-[#111528] dark:text-[#D6BA59]"
                          >
                            {item.email}
                          </a>
                          {item.phone && (
                            <a
                              href={`tel:${item.phone}`}
                              className="font-mono text-[#111528] underline decoration-[#DED6C1] underline-offset-2 hover:text-[#85691B] dark:text-[#EAE6D7]"
                            >
                              {item.phone}
                            </a>
                          )}
                          <span className="font-mono text-[#5D6478] dark:text-[#98A2BE]">
                            Volume: {item.monthlyVolume}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteSupport(item)}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-sm border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <p className="mt-3 rounded-sm border border-[#E7E1D3] bg-white p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-[#181C2E] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#E8E4D8]">
                      {item.message}
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
                      <div className="xl:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                          Team
                        </label>
                        <select
                          value={draft.department}
                          onChange={(e) =>
                            setSupportDrafts((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...draft,
                                department: e.target.value as EnquiryDepartment,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                        >
                          <option value="support">Support</option>
                          <option value="sales">Plan &amp; Sales</option>
                        </select>
                      </div>

                      <div className="xl:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                          Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setSupportDrafts((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...draft,
                                status: e.target.value as EnquiryStatus,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                        >
                          <option value="new">New</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 xl:col-span-6">
                        <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                          Internal Notes
                        </label>
                        <input
                          type="text"
                          maxLength={1000}
                          value={draft.adminNotes}
                          onChange={(e) =>
                            setSupportDrafts((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...draft,
                                adminNotes: e.target.value,
                              },
                            }))
                          }
                          placeholder="Add follow-up notes, invoice link, or resolution summary..."
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-2 xl:col-span-2">
                        <button
                          type="button"
                          disabled={isBusy || !isDirty}
                          onClick={() => void handleSaveSupport(item)}
                          className={`gm-btn inline-flex w-full items-center justify-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-semibold uppercase transition-colors ${
                            isDirty
                              ? 'border border-[#9A7B22] bg-[#0D111F] text-white hover:bg-[#1C233D]'
                              : 'border border-[#DED6C1] bg-white text-[#7E859A]'
                          } disabled:opacity-60`}
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Update</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              }

              // Career / Job / Internship entry
              const item = entry.record;
              const draft = getCareerDraft(item);
              const isDirty =
                draft.status !== item.status ||
                draft.opportunityType !== item.opportunityType ||
                draft.adminNotes !== (item.adminNotes ?? '');

              const typeBadge =
                item.opportunityType === 'job'
                  ? 'Job Application'
                  : item.opportunityType === 'internship'
                  ? 'Internship Application'
                  : 'General Career Enquiry';

              return (
                <article
                  key={`career-${item.id}`}
                  className="rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-5 dark:border-[#242C47] dark:bg-[#0D111F]"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E7E1D3] pb-4 lg:flex-row lg:items-start dark:border-[#242C47]">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono rounded-sm border border-[#242C47] bg-[#0D111F] px-2 py-0.5 text-[11px] font-semibold text-[#D6BA59]">
                          {item.referenceId}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 uppercase">
                          <Briefcase className="h-3 w-3" aria-hidden="true" />
                          <span>{typeBadge}</span>
                        </span>
                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${CAREER_STATUS_CLASSES[item.status]}`}
                        >
                          {CAREER_STATUS_LABELS[item.status]}
                        </span>
                        <span className="font-mono text-[11px] text-[#5D6478] dark:text-[#98A2BE]">
                          {formatDateLabel(item.createdAt)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#111528] dark:text-white">
                        {item.postingTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
                        <span className="font-semibold text-[#111528] dark:text-white">
                          {item.fullName}
                        </span>
                        <a
                          href={`mailto:${item.email}`}
                          className="font-mono text-[#85691B] underline decoration-[#D6BA59]/60 underline-offset-2 hover:text-[#111528] dark:text-[#D6BA59]"
                        >
                          {item.email}
                        </a>
                        {item.phone && (
                          <a
                            href={`tel:${item.phone}`}
                            className="font-mono text-[#111528] underline decoration-[#DED6C1] underline-offset-2 hover:text-[#85691B] dark:text-[#EAE6D7]"
                          >
                            {item.phone}
                          </a>
                        )}
                        {item.location && <span>{item.location}</span>}
                        {item.experienceSummary && (
                          <span className="font-medium text-[#111528] dark:text-[#EAE6D7]">
                            {item.experienceSummary}
                          </span>
                        )}
                        {item.portfolioUrl && isSafeHttpUrl(item.portfolioUrl) && (
                          <a
                            href={item.portfolioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#85691B] underline underline-offset-2 hover:text-[#111528] dark:text-[#D6BA59]"
                          >
                            <span>Portfolio / Resume</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteCareer(item)}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-sm border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <p className="mt-3 rounded-sm border border-[#E7E1D3] bg-white p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-[#181C2E] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#E8E4D8]">
                    {item.coverMessage}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
                    <div className="xl:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                        Track
                      </label>
                      <select
                        value={draft.opportunityType}
                        onChange={(e) =>
                          setCareerDrafts((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...draft,
                              opportunityType: e.target.value as CareerEnquiryType,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        <option value="job">Job</option>
                        <option value="internship">Internship</option>
                        <option value="general">General</option>
                      </select>
                    </div>

                    <div className="xl:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                        Stage
                      </label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setCareerDrafts((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...draft,
                              status: e.target.value as CareerEnquiryStatus,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        {CAREER_ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {CAREER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 xl:col-span-6">
                      <label className="block text-[11px] font-semibold text-[#4A4D5A] uppercase dark:text-[#98A2BE]">
                        Internal Hiring Notes
                      </label>
                      <input
                        type="text"
                        maxLength={1000}
                        value={draft.adminNotes}
                        onChange={(e) =>
                          setCareerDrafts((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...draft,
                              adminNotes: e.target.value,
                            },
                          }))
                        }
                        placeholder="Interview feedback, portfolio score, notice period..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      />
                    </div>

                    <div className="sm:col-span-2 xl:col-span-2">
                      <button
                        type="button"
                        disabled={isBusy || !isDirty}
                        onClick={() => void handleSaveCareer(item)}
                        className={`gm-btn inline-flex w-full items-center justify-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-semibold uppercase transition-colors ${
                          isDirty
                            ? 'border border-[#9A7B22] bg-[#0D111F] text-white hover:bg-[#1C233D]'
                            : 'border border-[#DED6C1] bg-white text-[#7E859A]'
                        } disabled:opacity-60`}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Update</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
