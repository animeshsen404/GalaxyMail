import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Cloud,
  CloudOff,
  Headset,
  Inbox,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { DEFAULT_SUPPORT_SETTINGS } from '../config/platformConfig';
import {
  deleteAdminEnquiry,
  resetSupportSettings,
  saveSupportSettings,
  updateAdminEnquiry,
} from '../services/adminStore';
import type {
  EnquiryDepartment,
  EnquiryStatus,
  SupportEmailContact,
  SupportEnquiry,
  SupportMobileContact,
  SupportSettings,
} from '../types/galaxyMail';
import {
  createDocumentSlug,
  normalizeSupportSettings,
} from '../utils/galaxyMailLogic';

interface AdminSupportTabProps {
  supportSettings: SupportSettings;
  enquiries: SupportEnquiry[];
  hasCloudSync: boolean;
  adminEmailHint: string;
  isBusy: boolean;
  onSetBusy: (busy: boolean) => void;
  onStatusNotice: (notice: { ok: boolean; message: string } | null) => void;
  onSupportSettingsChange: (settings: SupportSettings) => void;
  onEnquiriesChange: (enquiries: SupportEnquiry[]) => void;
  onConnectCloudSync: () => void;
}

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const STATUS_BADGE_CLASSES: Record<EnquiryStatus, string> = {
  new: 'border-[#9A7B22] bg-[#FBF6E3] text-[#7A5E14]',
  in_progress: 'border-sky-300 bg-sky-50 text-sky-900',
  resolved: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  closed: 'border-[#DED6C1] bg-[#F4F0E5] text-[#4A4D5A]',
};

function formatEnquiryDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(parsed));
}

export function AdminSupportTab({
  supportSettings,
  enquiries,
  hasCloudSync,
  adminEmailHint,
  isBusy,
  onSetBusy,
  onStatusNotice,
  onSupportSettingsChange,
  onEnquiriesChange,
  onConnectCloudSync,
}: AdminSupportTabProps) {
  // --- Support Contact Settings Form State ---
  const [supportHours, setSupportHours] = useState(supportSettings.supportHours);
  const [responseNote, setResponseNote] = useState(supportSettings.responseNote ?? '');
  const [emailIds, setEmailIds] = useState<SupportEmailContact[]>(
    supportSettings.emailIds
  );
  const [mobileNumbers, setMobileNumbers] = useState<SupportMobileContact[]>(
    supportSettings.mobileNumbers
  );

  // --- Enquiry Inbox Filter & Draft Notes State ---
  const [departmentFilter, setDepartmentFilter] = useState<'all' | EnquiryDepartment>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftEdits, setDraftEdits] = useState<
    Record<
      string,
      {
        status: EnquiryStatus;
        department: EnquiryDepartment;
        adminNotes: string;
      }
    >
  >({});

  useEffect(() => {
    const normalized = normalizeSupportSettings(
      supportSettings,
      DEFAULT_SUPPORT_SETTINGS
    );
    setSupportHours(normalized.supportHours);
    setResponseNote(normalized.responseNote ?? '');
    setEmailIds(normalized.emailIds);
    setMobileNumbers(normalized.mobileNumbers);
  }, [supportSettings]);

  const counts = useMemo(() => {
    const supportCount = enquiries.filter((e) => e.department === 'support').length;
    const salesCount = enquiries.filter((e) => e.department === 'sales').length;
    const newCount = enquiries.filter((e) => e.status === 'new').length;
    const inProgressCount = enquiries.filter((e) => e.status === 'in_progress').length;
    const resolvedCount = enquiries.filter((e) => e.status === 'resolved').length;
    return {
      total: enquiries.length,
      supportCount,
      salesCount,
      newCount,
      inProgressCount,
      resolvedCount,
    };
  }, [enquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (departmentFilter !== 'all' && item.department !== departmentFilter) {
        return false;
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.ticketId.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.phone ?? '').toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [enquiries, departmentFilter, statusFilter, searchQuery]);

  const getDraft = (item: SupportEnquiry) => {
    return (
      draftEdits[item.id] ?? {
        status: item.status,
        department: item.department,
        adminNotes: item.adminNotes ?? '',
      }
    );
  };

  const updateDraftField = (
    item: SupportEnquiry,
    patch: Partial<{
      status: EnquiryStatus;
      department: EnquiryDepartment;
      adminNotes: string;
    }>
  ) => {
    const current = getDraft(item);
    setDraftEdits((prev) => ({
      ...prev,
      [item.id]: {
        ...current,
        ...patch,
      },
    }));
  };

  const handleSaveEnquiry = async (item: SupportEnquiry) => {
    const draft = getDraft(item);
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await updateAdminEnquiry(
        item,
        {
          status: draft.status,
          department: draft.department,
          adminNotes: draft.adminNotes,
        },
        enquiries
      );
      onEnquiriesChange(next);
      setDraftEdits((prev) => {
        const clone = { ...prev };
        delete clone[item.id];
        return clone;
      });
      onStatusNotice({
        ok: true,
        message: `Updated ${item.department.toUpperCase()} enquiry ${item.ticketId} (${STATUS_LABELS[draft.status]}).`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to update enquiry.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleDeleteEnquiry = async (item: SupportEnquiry) => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const next = await deleteAdminEnquiry(item.id, enquiries);
      onEnquiriesChange(next);
      onStatusNotice({
        ok: true,
        message: `Deleted enquiry ${item.ticketId} from ${item.fullName}.`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to delete enquiry.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleAddEmailRow = () => {
    if (emailIds.length >= 10) return;
    setEmailIds((prev) => [
      ...prev,
      {
        id: createDocumentSlug('email', `desk-${prev.length + 1}`),
        label: prev.length === 0 ? 'Support Desk' : 'Team Desk',
        email: '',
      },
    ]);
  };

  const handleAddMobileRow = () => {
    if (mobileNumbers.length >= 10) return;
    setMobileNumbers((prev) => [
      ...prev,
      {
        id: createDocumentSlug('mob', `line-${prev.length + 1}`),
        label: prev.length === 0 ? 'Support Helpline' : 'Sales Helpline',
        number: '',
      },
    ]);
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const result = await saveSupportSettings({
        supportHours,
        responseNote,
        emailIds,
        mobileNumbers,
      });
      onSupportSettingsChange(result.supportSettings);
      onStatusNotice({
        ok: true,
        message: result.persistedToCloud
          ? 'Support hours, mobile numbers, and email IDs saved to Cloud Firestore and live Support page.'
          : 'Support hours, mobile numbers, and email IDs updated on the live Support page and Footer.',
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Unable to save support settings.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleResetSettings = async () => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const result = await resetSupportSettings();
      onSupportSettingsChange(result.supportSettings);
      onStatusNotice({
        ok: true,
        message: 'Restored default GalaxyMail support hours, phone lines, and email IDs.',
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Unable to reset support settings.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* SECTION 1: SUPPORT & SALES ENQUIRIES INBOX */}
      <div className="rounded-md border border-[#E2DAC3] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDE7D8] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-[#9A7B22]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#181C2E]">
                Support &amp; Sales Enquiries
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#4A4D5A]">
              View, triage, reassign between Support and Sales, record internal notes, and update resolution status for every visitor enquiry submitted on <span className="font-mono">/support</span>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            <div className="rounded-sm border border-[#E2DAC3] bg-[#FBF9F4] px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-[#111528] tabular-nums">
                {counts.total}
              </p>
              <p className="text-[11px] font-medium text-[#5D6478]">Total</p>
            </div>
            <div className="rounded-sm border border-[#9A7B22]/40 bg-[#FBF6E3] px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-[#7A5E14] tabular-nums">
                {counts.newCount}
              </p>
              <p className="text-[11px] font-medium text-[#7A5E14]">New</p>
            </div>
            <div className="rounded-sm border border-sky-200 bg-sky-50 px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-sky-900 tabular-nums">
                {counts.inProgressCount}
              </p>
              <p className="text-[11px] font-medium text-sky-800">Active</p>
            </div>
            <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-emerald-900 tabular-nums">
                {counts.resolvedCount}
              </p>
              <p className="text-[11px] font-medium text-emerald-800">Resolved</p>
            </div>
            <div className="rounded-sm border border-[#E2DAC3] bg-white px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-[#111528] tabular-nums">
                {counts.supportCount}
              </p>
              <p className="text-[11px] font-medium text-[#5D6478]">Support</p>
            </div>
            <div className="rounded-sm border border-[#E2DAC3] bg-[#0D111F] px-3 py-2 text-center">
              <p className="font-mono text-base font-semibold text-[#D6BA59] tabular-nums">
                {counts.salesCount}
              </p>
              <p className="text-[11px] font-medium text-[#E8E4D8]">Sales</p>
            </div>
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All Teams (${counts.total})` },
                { id: 'support', label: `Support (${counts.supportCount})` },
                { id: 'sales', label: `Plan & Sales (${counts.salesCount})` },
              ] as const
            ).map((btn) => {
              const active = departmentFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setDepartmentFilter(btn.id)}
                  className={`rounded-sm px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border border-[#9A7B22] bg-[#0D111F] text-white'
                      : 'border border-[#DED6C1] bg-[#FBF9F4] text-[#4A4D5A] hover:border-[#9A7B22] hover:text-[#111528]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter enquiries by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | EnquiryStatus)
              }
              className="rounded-sm border border-[#DED6C1] bg-[#FBF9F4] px-3 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            <div className="relative min-w-0 flex-1 sm:w-64 sm:min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#646775]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket, name, email, topic..."
                className="w-full rounded-sm border border-[#DED6C1] bg-[#FBF9F4] py-2 pr-3 pl-8 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Enquiries List */}
        {filteredEnquiries.length === 0 ? (
          <div className="mt-6 rounded-md border border-dashed border-[#DED6C1] bg-[#FBF9F4] px-6 py-10 text-center">
            <p className="font-display text-base font-semibold text-[#181C2E]">
              {enquiries.length === 0
                ? 'No support or sales enquiries recorded yet'
                : 'No enquiries match your current filter'}
            </p>
            <p className="mt-1 text-xs text-[#5D6478]">
              {enquiries.length === 0
                ? 'Submissions from the /support page (both Support and Sales enquiries) will appear here for management.'
                : 'Try clearing the search term or switching team/status filters.'}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredEnquiries.map((item) => {
              const draft = getDraft(item);
              const isDirty =
                draft.status !== item.status ||
                draft.department !== item.department ||
                draft.adminNotes !== (item.adminNotes ?? '');

              return (
                <article
                  key={item.id}
                  className="rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-5"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E7E1D3] pb-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono rounded-sm border border-[#242C47] bg-[#0D111F] px-2 py-0.5 text-[11px] font-semibold text-[#D6BA59]">
                          {item.ticketId}
                        </span>
                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            item.department === 'sales'
                              ? 'border-[#0D111F] bg-[#151B2E] text-white'
                              : 'border-[#DED6C1] bg-white text-[#111528]'
                          }`}
                        >
                          {item.department === 'sales'
                            ? 'Plan / Sales Purchase'
                            : 'Support Enquiry'}
                        </span>
                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASSES[item.status]}`}
                        >
                          {STATUS_LABELS[item.status]}
                        </span>
                        <span className="font-mono text-[11px] text-[#5D6478]">
                          {formatEnquiryDate(item.createdAt)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#111528]">
                        {item.topic}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5366]">
                        <span className="font-semibold text-[#111528]">
                          {item.fullName}
                        </span>
                        <a
                          href={`mailto:${item.email}`}
                          className="font-mono text-[#85691B] underline decoration-[#D6BA59]/60 underline-offset-2 hover:text-[#111528]"
                        >
                          {item.email}
                        </a>
                        {item.phone && (
                          <a
                            href={`tel:${item.phone}`}
                            className="font-mono text-[#111528] underline decoration-[#DED6C1] underline-offset-2 hover:text-[#85691B]"
                          >
                            {item.phone}
                          </a>
                        )}
                        <span className="font-mono text-[#5D6478]">
                          Volume: {item.monthlyVolume}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteEnquiry(item)}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-sm border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <p className="mt-3 rounded-sm border border-[#E7E1D3] bg-white p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-[#181C2E]">
                    {item.message}
                  </p>

                  {/* Triage Controls */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
                    <div className="xl:col-span-2">
                      <label
                        htmlFor={`enq-dept-${item.id}`}
                        className="block text-[11px] font-semibold text-[#4A4D5A] uppercase"
                      >
                        Team
                      </label>
                      <select
                        id={`enq-dept-${item.id}`}
                        value={draft.department}
                        onChange={(e) =>
                          updateDraftField(item, {
                            department: e.target.value as EnquiryDepartment,
                          })
                        }
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
                      >
                        <option value="support">Support</option>
                        <option value="sales">Sales</option>
                      </select>
                    </div>

                    <div className="xl:col-span-2">
                      <label
                        htmlFor={`enq-status-${item.id}`}
                        className="block text-[11px] font-semibold text-[#4A4D5A] uppercase"
                      >
                        Status
                      </label>
                      <select
                        id={`enq-status-${item.id}`}
                        value={draft.status}
                        onChange={(e) =>
                          updateDraftField(item, {
                            status: e.target.value as EnquiryStatus,
                          })
                        }
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-2.5 py-2 text-xs font-medium text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 xl:col-span-6">
                      <label
                        htmlFor={`enq-notes-${item.id}`}
                        className="block text-[11px] font-semibold text-[#4A4D5A] uppercase"
                      >
                        Admin Internal Notes / Reply Log
                      </label>
                      <input
                        id={`enq-notes-${item.id}`}
                        type="text"
                        maxLength={1000}
                        value={draft.adminNotes}
                        onChange={(e) =>
                          updateDraftField(item, { adminNotes: e.target.value })
                        }
                        placeholder="Add follow-up notes, assigned engineer, or quote details..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2 xl:col-span-2">
                      <button
                        type="button"
                        disabled={isBusy || !isDirty}
                        onClick={() => void handleSaveEnquiry(item)}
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

      {/* SECTION 2: SUPPORT HOURS, MOBILE NUMBERS & EMAIL IDS SETTINGS */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <form
          onSubmit={handleSaveSettings}
          className="min-w-0 space-y-5 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-7"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Headset className="h-5 w-5 text-[#9A7B22]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[#181C2E]">
                  Support Hours, Mobile Numbers &amp; Email IDs
                </h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#4A4D5A]">
                Configure the support schedule, phone/mobile helplines, and Support/Sales email addresses shown on the public <span className="font-mono">/support</span> page and website footer.
              </p>
            </div>
          </div>

          {hasCloudSync ? (
            <div className="flex items-start gap-2.5 rounded-sm border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>
                Cloud Firestore sync active. Changes save across server restarts and all visitors immediately.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#D6BA59] bg-[#FBF6E3] px-3.5 py-2.5 text-xs text-[#2B240A]">
              <div className="flex min-w-[200px] flex-1 items-start gap-2">
                <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-[#9A7B22]" aria-hidden="true" />
                <p>
                  Saving to server &amp; browser cache. Connect Google Cloud Sync (<span className="font-mono">{adminEmailHint}</span>) to replicate to Cloud Firestore.
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={onConnectCloudSync}
                className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#9A7B22] bg-[#0D111F] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-white uppercase hover:bg-[#1C233D] disabled:opacity-60"
              >
                <Cloud className="h-3.5 w-3.5 text-[#D6BA59]" aria-hidden="true" />
                <span>Connect Cloud Sync</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="admin-support-hours"
                className="block text-xs font-medium text-[#4A4D5A]"
              >
                Support Time Hours
              </label>
              <input
                id="admin-support-hours"
                type="text"
                value={supportHours}
                maxLength={120}
                onChange={(e) => setSupportHours(e.target.value)}
                placeholder="Mon–Sat, 10:00 AM – 6:30 PM"
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-support-note"
                className="block text-xs font-medium text-[#4A4D5A]"
              >
                Response SLA Note (Optional)
              </label>
              <input
                id="admin-support-note"
                type="text"
                value={responseNote}
                maxLength={200}
                onChange={(e) => setResponseNote(e.target.value)}
                placeholder="Deliverability engineers typically reply within 2 business hours."
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#9A7B22] focus:outline-none"
              />
            </div>
          </div>

          {/* Email IDs Manager */}
          <div className="space-y-3 rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#9A7B22]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#181C2E]">
                  Email IDs ({emailIds.length}/10)
                </span>
              </div>
              <button
                type="button"
                disabled={emailIds.length >= 10}
                onClick={handleAddEmailRow}
                className="inline-flex items-center gap-1 rounded-sm border border-[#9A7B22] bg-white px-2.5 py-1 text-xs font-semibold text-[#111528] hover:bg-[#F3EDE0] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Email ID</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {emailIds.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                >
                  <input
                    type="text"
                    aria-label={`Email #${idx + 1} label`}
                    value={entry.label}
                    maxLength={40}
                    onChange={(e) =>
                      setEmailIds((prev) =>
                        prev.map((row) =>
                          row.id === entry.id ? { ...row, label: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Label (e.g. Support Desk)"
                    className="rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none sm:col-span-4"
                  />
                  <input
                    type="email"
                    aria-label={`Email #${idx + 1} address`}
                    value={entry.email}
                    maxLength={120}
                    onChange={(e) =>
                      setEmailIds((prev) =>
                        prev.map((row) =>
                          row.id === entry.id ? { ...row, email: e.target.value } : row
                        )
                      )
                    }
                    placeholder="support@scriptgalaxy.in"
                    className="font-mono rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none sm:col-span-7"
                  />
                  <button
                    type="button"
                    aria-label={`Remove email ${entry.email || idx + 1}`}
                    disabled={emailIds.length <= 1}
                    onClick={() =>
                      setEmailIds((prev) => prev.filter((row) => row.id !== entry.id))
                    }
                    className="inline-flex items-center justify-center rounded-sm border border-red-200 bg-white px-2.5 py-2 text-xs text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Numbers Manager */}
          <div className="space-y-3 rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#9A7B22]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#181C2E]">
                  Mobile / Helpline Numbers ({mobileNumbers.length}/10)
                </span>
              </div>
              <button
                type="button"
                disabled={mobileNumbers.length >= 10}
                onClick={handleAddMobileRow}
                className="inline-flex items-center gap-1 rounded-sm border border-[#9A7B22] bg-white px-2.5 py-1 text-xs font-semibold text-[#111528] hover:bg-[#F3EDE0] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Mobile Number</span>
              </button>
            </div>

            {mobileNumbers.length === 0 ? (
              <p className="text-xs text-[#5D6478]">
                No mobile numbers configured. Click "Add Mobile Number" to display a support or sales phone number on the Support page and footer.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mobileNumbers.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                  >
                    <input
                      type="text"
                      aria-label={`Mobile #${idx + 1} label`}
                      value={entry.label}
                      maxLength={40}
                      onChange={(e) =>
                        setMobileNumbers((prev) =>
                          prev.map((row) =>
                            row.id === entry.id ? { ...row, label: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Label (e.g. Sales Desk)"
                      className="rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none sm:col-span-4"
                    />
                    <input
                      type="tel"
                      aria-label={`Mobile #${idx + 1} number`}
                      value={entry.number}
                      maxLength={28}
                      onChange={(e) =>
                        setMobileNumbers((prev) =>
                          prev.map((row) =>
                            row.id === entry.id ? { ...row, number: e.target.value } : row
                          )
                        )
                      }
                      placeholder="+1 (555) 014-8820"
                      className="font-mono rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#9A7B22] focus:outline-none sm:col-span-7"
                    />
                    <button
                      type="button"
                      aria-label={`Remove mobile number ${entry.number || idx + 1}`}
                      onClick={() =>
                        setMobileNumbers((prev) =>
                          prev.filter((row) => row.id !== entry.id)
                        )
                      }
                      className="inline-flex items-center justify-center rounded-sm border border-red-200 bg-white px-2.5 py-2 text-xs text-red-700 hover:bg-red-50 sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={isBusy}
              className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60"
            >
              Save Support Settings
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleResetSettings()}
              className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </form>

        {/* Live Public Support Card Preview */}
        <div className="min-w-0 space-y-4 xl:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#181C2E]">
            Live Support Page &amp; Footer Preview
          </h3>
          <div className="rounded-md border border-[#E2DAC3] bg-white p-6">
            <p className="text-xs font-semibold tracking-wider text-[#85691B] uppercase">
              Public /support Contact Details
            </p>
            <dl className="mt-4 space-y-3 border-t border-b border-[#E7E1D3] py-4 text-sm">
              {emailIds.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <dt className="flex items-center gap-1.5 text-[#5D6478]">
                    <Mail className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                    <span>{entry.label || 'Email'}</span>
                  </dt>
                  <dd className="font-mono font-medium text-[#111528]">
                    {entry.email || '—'}
                  </dd>
                </div>
              ))}
              {mobileNumbers.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <dt className="flex items-center gap-1.5 text-[#5D6478]">
                    <Phone className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                    <span>{entry.label || 'Phone'}</span>
                  </dt>
                  <dd className="font-mono font-medium text-[#111528] tabular-nums">
                    {entry.number || '—'}
                  </dd>
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-[#5D6478]">
                  <Clock className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                  <span>Support Hours</span>
                </dt>
                <dd className="font-mono font-medium text-[#111528] tabular-nums">
                  {supportHours || '—'}
                </dd>
              </div>
            </dl>
            {responseNote.trim() && (
              <p className="mt-3 text-xs leading-relaxed text-[#4D5366]">
                {responseNote}
              </p>
            )}

            <p className="mt-6 text-xs font-semibold tracking-wider text-[#85691B] uppercase">
              Footer Bottom Bar Preview
            </p>
            <div className="mt-2 rounded-sm bg-[#090C16] px-4 py-3 text-xs text-[#B8C0D6]">
              Support hours: {supportHours || 'Mon–Sat, 10:00 AM – 6:30 PM'}
              <span className="mx-2 text-[#D6BA59]" aria-hidden="true">
                ·
              </span>
              SPF, DKIM &amp; DMARC Ready
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
