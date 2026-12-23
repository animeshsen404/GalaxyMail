import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Inbox,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { DEFAULT_CAREER_SETTINGS } from '../config/platformConfig';
import {
  deleteAdminCareerEnquiry,
  deleteCareerPosting,
  hasCloudAdminAuth,
  resetCareerSettings,
  saveCareerPosting,
  saveCareerSettings,
  updateAdminCareerEnquiry,
} from '../services/adminStore';
import type {
  CareerEnquiry,
  CareerEnquiryStatus,
  CareerEnquiryType,
  CareerOpportunityType,
  CareerPosting,
  CareerPostingStatus,
  CareerSettings,
  CareerWorkMode,
} from '../types/galaxyMail';
import {
  CAREER_ENQUIRY_STATUSES,
  CAREER_WORK_MODES,
  isSafeHttpUrl,
  slugifyBlogTitle,
} from '../utils/galaxyMailLogic';

interface AdminCareersTabProps {
  careerSettings: CareerSettings;
  onCareerSettingsChange: (next: CareerSettings) => void;
  careerPostings: CareerPosting[];
  onCareerPostingsChange: (next: CareerPosting[]) => void;
  careerEnquiries: CareerEnquiry[];
  onCareerEnquiriesChange: (next: CareerEnquiry[]) => void;
  onRefreshEnquiries?: () => Promise<void>;
}

const ENQUIRY_STATUS_LABELS: Record<CareerEnquiryStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  shortlisted: 'Shortlisted',
  rejected: 'Rejected',
  hired: 'Hired',
};

const ENQUIRY_STATUS_CLASSES: Record<CareerEnquiryStatus, string> = {
  new: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  reviewing:
    'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  shortlisted:
    'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  rejected:
    'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  hired:
    'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
};

interface PostingEditorState {
  id?: string;
  title: string;
  slug: string;
  opportunityType: CareerOpportunityType;
  department: string;
  location: string;
  workMode: CareerWorkMode;
  employmentType: string;
  compensation: string;
  duration: string;
  summary: string;
  responsibilitiesText: string;
  requirementsText: string;
  status: CareerPostingStatus;
  featured: boolean;
  sortOrder: number;
}

function createEmptyPostingForm(nextOrder: number): PostingEditorState {
  return {
    title: '',
    slug: '',
    opportunityType: 'job',
    department: 'Engineering',
    location: 'Remote (India / Global)',
    workMode: 'Remote',
    employmentType: 'Full-Time',
    compensation: '',
    duration: '',
    summary: '',
    responsibilitiesText: '',
    requirementsText: '',
    status: 'open',
    featured: false,
    sortOrder: nextOrder,
  };
}

export function AdminCareersTab({
  careerSettings,
  onCareerSettingsChange,
  careerPostings,
  onCareerPostingsChange,
  careerEnquiries,
  onCareerEnquiriesChange,
  onRefreshEnquiries,
}: AdminCareersTabProps) {
  // 1. Career Page Content Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<CareerSettings>(careerSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // 2. Job / Internship Postings Editor Draft
  const [postingForm, setPostingForm] = useState<PostingEditorState>(() =>
    createEmptyPostingForm(careerPostings.length)
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [savingPosting, setSavingPosting] = useState(false);
  const [deletingPostingId, setDeletingPostingId] = useState<string | null>(null);
  const [postingFeedback, setPostingFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // 3. Enquiries Inbox & Triage
  const [typeFilter, setTypeFilter] = useState<'all' | CareerEnquiryType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CareerEnquiryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, CareerEnquiryStatus>>({});
  const [oppTypeDraft, setOppTypeDraft] = useState<Record<string, CareerEnquiryType>>({});
  const [busyEnquiryId, setBusyEnquiryId] = useState<string | null>(null);
  const [refreshingInbox, setRefreshingInbox] = useState(false);
  const [inboxFeedback, setInboxFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setSettingsDraft(careerSettings);
  }, [careerSettings]);

  const stats = useMemo(() => {
    const total = careerEnquiries.length;
    const newCount = careerEnquiries.filter((e) => e.status === 'new').length;
    const reviewing = careerEnquiries.filter((e) => e.status === 'reviewing').length;
    const shortlisted = careerEnquiries.filter(
      (e) => e.status === 'shortlisted' || e.status === 'hired'
    ).length;
    const jobApps = careerEnquiries.filter((e) => e.opportunityType === 'job').length;
    const internApps = careerEnquiries.filter(
      (e) => e.opportunityType === 'internship' || e.opportunityType === 'general'
    ).length;
    return { total, newCount, reviewing, shortlisted, jobApps, internApps };
  }, [careerEnquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return careerEnquiries.filter((item) => {
      if (typeFilter !== 'all' && item.opportunityType !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.postingTitle.toLowerCase().includes(q) ||
        item.referenceId.toLowerCase().includes(q) ||
        item.experienceSummary.toLowerCase().includes(q) ||
        item.coverMessage.toLowerCase().includes(q)
      );
    });
  }, [careerEnquiries, typeFilter, statusFilter, searchQuery]);

  // Settings Handlers
  const handlePerkChange = (idx: number, val: string) => {
    setSettingsDraft((prev) => ({
      ...prev,
      perks: prev.perks.map((p, i) => (i === idx ? val : p)),
    }));
  };

  const handleAddPerk = () => {
    if (settingsDraft.perks.length >= 8) return;
    setSettingsDraft((prev) => ({
      ...prev,
      perks: [...prev.perks, ''],
    }));
  };

  const handleRemovePerk = (idx: number) => {
    if (settingsDraft.perks.length <= 1) return;
    setSettingsDraft((prev) => ({
      ...prev,
      perks: prev.perks.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    setSettingsFeedback(null);
    setSavingSettings(true);
    try {
      const cleaned: CareerSettings = {
        ...settingsDraft,
        perks: settingsDraft.perks.map((p) => p.trim()).filter(Boolean),
      };
      const result = await saveCareerSettings(cleaned);
      onCareerSettingsChange(result.careerSettings);
      setSettingsDraft(result.careerSettings);
      setSettingsFeedback({
        type: 'success',
        message: result.persistedToCloud
          ? 'Careers page settings saved to Cloud Firestore & server.'
          : 'Careers page settings saved to server. Sign in with Google Admin for cloud sync.',
      });
    } catch (error) {
      setSettingsFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to save Careers settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetSettings = async () => {
    setSettingsFeedback(null);
    setSavingSettings(true);
    try {
      const result = await resetCareerSettings();
      onCareerSettingsChange(result.careerSettings);
      setSettingsDraft(result.careerSettings);
      setSettingsFeedback({
        type: 'success',
        message: 'Careers page text restored to defaults.',
      });
    } catch (error) {
      setSettingsFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to reset Careers settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  // Postings CRUD Handlers
  const handleSelectPostingToEdit = (posting: CareerPosting) => {
    setPostingForm({
      id: posting.id,
      title: posting.title,
      slug: posting.slug,
      opportunityType: posting.opportunityType,
      department: posting.department,
      location: posting.location,
      workMode: posting.workMode,
      employmentType: posting.employmentType,
      compensation: posting.compensation,
      duration: posting.duration,
      summary: posting.summary,
      responsibilitiesText: posting.responsibilities.join('\n'),
      requirementsText: posting.requirements.join('\n'),
      status: posting.status,
      featured: posting.featured,
      sortOrder: posting.sortOrder,
    });
    setSlugTouched(true);
    setPostingFeedback(null);
  };

  const handleNewPosting = () => {
    setPostingForm(createEmptyPostingForm(careerPostings.length));
    setSlugTouched(false);
    setPostingFeedback(null);
  };

  const handleSavePosting = async (event: React.FormEvent) => {
    event.preventDefault();
    setPostingFeedback(null);
    setSavingPosting(true);
    try {
      const responsibilities = postingForm.responsibilitiesText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const requirements = postingForm.requirementsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const nextList = await saveCareerPosting(
        {
          id: postingForm.id,
          title: postingForm.title,
          slug: postingForm.slug || slugifyBlogTitle(postingForm.title),
          opportunityType: postingForm.opportunityType,
          department: postingForm.department,
          location: postingForm.location,
          workMode: postingForm.workMode,
          employmentType: postingForm.employmentType,
          compensation: postingForm.compensation,
          duration: postingForm.duration,
          summary: postingForm.summary,
          responsibilities,
          requirements,
          status: postingForm.status,
          featured: postingForm.featured,
          sortOrder: postingForm.sortOrder,
        },
        careerPostings
      );

      onCareerPostingsChange(nextList);
      setPostingFeedback({
        type: 'success',
        message: postingForm.id
          ? 'Job/Internship posting updated and published.'
          : 'New Job/Internship posting created.',
      });
      setPostingForm(createEmptyPostingForm(nextList.length));
      setSlugTouched(false);
    } catch (error) {
      setPostingFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to save posting.',
      });
    } finally {
      setSavingPosting(false);
    }
  };

  const handleQuickToggleStatus = async (posting: CareerPosting) => {
    const nextStatus: CareerPostingStatus = posting.status === 'open' ? 'paused' : 'open';
    setPostingFeedback(null);
    try {
      const nextList = await saveCareerPosting(
        {
          ...posting,
          status: nextStatus,
        },
        careerPostings
      );
      onCareerPostingsChange(nextList);
      setPostingFeedback({
        type: 'success',
        message: `"${posting.title}" marked as ${nextStatus}.`,
      });
    } catch (error) {
      setPostingFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to update status.',
      });
    }
  };

  const handleDeletePosting = async (posting: CareerPosting) => {
    setDeletingPostingId(posting.id);
    setPostingFeedback(null);
    try {
      const nextList = await deleteCareerPosting(posting.id, careerPostings);
      onCareerPostingsChange(nextList);
      if (postingForm.id === posting.id) {
        setPostingForm(createEmptyPostingForm(nextList.length));
        setSlugTouched(false);
      }
      setPostingFeedback({
        type: 'success',
        message: `Removed "${posting.title}".`,
      });
    } catch (error) {
      setPostingFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to remove posting.',
      });
    } finally {
      setDeletingPostingId(null);
    }
  };

  // Enquiries Triage Handlers
  const handleSaveEnquiry = async (enquiry: CareerEnquiry) => {
    setBusyEnquiryId(enquiry.id);
    setInboxFeedback(null);
    try {
      const nextStatus = statusDraft[enquiry.id] ?? enquiry.status;
      const nextType = oppTypeDraft[enquiry.id] ?? enquiry.opportunityType;
      const nextNotes = notesDraft[enquiry.id] ?? enquiry.adminNotes ?? '';
      const updated = await updateAdminCareerEnquiry(
        enquiry,
        {
          status: nextStatus,
          opportunityType: nextType,
          adminNotes: nextNotes,
        },
        careerEnquiries
      );
      onCareerEnquiriesChange(updated);
      setInboxFeedback({
        type: 'success',
        message: `Updated ${enquiry.referenceId} (${enquiry.fullName}).`,
      });
    } catch (error) {
      setInboxFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to update application.',
      });
    } finally {
      setBusyEnquiryId(null);
    }
  };

  const handleDeleteEnquiry = async (enquiry: CareerEnquiry) => {
    setBusyEnquiryId(enquiry.id);
    setInboxFeedback(null);
    try {
      const updated = await deleteAdminCareerEnquiry(enquiry.id, careerEnquiries);
      onCareerEnquiriesChange(updated);
      setInboxFeedback({
        type: 'success',
        message: `Deleted application ${enquiry.referenceId}.`,
      });
    } catch (error) {
      setInboxFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to delete application.',
      });
    } finally {
      setBusyEnquiryId(null);
    }
  };

  const handleRefreshInbox = async () => {
    if (!onRefreshEnquiries) return;
    setRefreshingInbox(true);
    setInboxFeedback(null);
    try {
      await onRefreshEnquiries();
    } finally {
      setRefreshingInbox(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Panel 1: Career Applications & Enquiries Inbox */}
      <section className="rounded-xl border border-[#DED7C6] bg-white p-5 sm:p-6 dark:border-[#242C47] dark:bg-[#12182D]">
        <div className="flex flex-col gap-3 border-b border-[#E7E1D3] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#242C47]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Career Applications &amp; Enquiries
            </h2>
            <p className="mt-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
              Review job applications, internship enquiries, and general candidate submissions.
            </p>
          </div>
          {onRefreshEnquiries && (
            <button
              type="button"
              onClick={handleRefreshInbox}
              disabled={refreshingInbox}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] disabled:opacity-60 dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingInbox ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh Inbox</span>
            </button>
          )}
        </div>

        {/* Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[
            { label: 'Total Submissions', value: stats.total },
            { label: 'New Review', value: stats.newCount },
            { label: 'In Review', value: stats.reviewing },
            { label: 'Shortlisted / Hired', value: stats.shortlisted },
            { label: 'Job Apps', value: stats.jobApps },
            { label: 'Intern / General', value: stats.internApps },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-[#E7E1D3] bg-[#FBF9F4] px-3.5 py-3 dark:border-[#242C47] dark:bg-[#0D111F]"
            >
              <p className="text-[11px] font-medium text-[#5D6478] dark:text-[#98A2BE]">
                {stat.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#111528] tabular-nums dark:text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'job', label: 'Jobs' },
                { id: 'internship', label: 'Internships' },
                { id: 'general', label: 'General' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setTypeFilter(btn.id)}
                className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === btn.id
                    ? 'border-[#111528] bg-[#111528] text-white dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                    : 'border-[#DED7C6] bg-white text-[#282D40] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#D5DBEC]'
                }`}
              >
                {btn.label}
              </button>
            ))}

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | CareerEnquiryStatus)
              }
              aria-label="Filter applications by status"
              className="min-h-[38px] rounded-md border border-[#DED7C6] bg-white px-3 py-1.5 text-xs font-semibold text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            >
              <option value="all">All Statuses</option>
              {CAREER_ENQUIRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {ENQUIRY_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5D6478]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, role, reference..."
              className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white py-2 pr-3 pl-9 text-xs text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            />
          </div>
        </div>

        {inboxFeedback && (
          <div
            role="status"
            className={`mt-4 rounded-md border px-3.5 py-2.5 text-xs ${
              inboxFeedback.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
            }`}
          >
            {inboxFeedback.message}
          </div>
        )}

        {filteredEnquiries.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-[#DED7C6] bg-[#FBF9F4] p-8 text-center dark:border-[#242C47] dark:bg-[#0D111F]">
            <Inbox className="mx-auto h-7 w-7 text-[#85691B]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#111528] dark:text-[#F5F2EA]">
              No matching career applications found
            </p>
            <p className="mt-1 text-xs text-[#5D6478] dark:text-[#98A2BE]">
              Submissions from the public /careers page will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredEnquiries.map((item) => {
              const currentStatus = statusDraft[item.id] ?? item.status;
              const currentOppType = oppTypeDraft[item.id] ?? item.opportunityType;
              const currentNotes = notesDraft[item.id] ?? item.adminNotes ?? '';
              const isBusy = busyEnquiryId === item.id;
              const portfolioSafe =
                Boolean(item.portfolioUrl) && isSafeHttpUrl(item.portfolioUrl ?? '');

              return (
                <article
                  key={item.id}
                  className="min-w-0 rounded-lg border border-[#E7E1D3] bg-[#FBF9F4] p-4 sm:p-5 dark:border-[#242C47] dark:bg-[#0D111F]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#111528] dark:text-[#D6BA59]">
                          {item.referenceId}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${ENQUIRY_STATUS_CLASSES[item.status]}`}
                        >
                          {ENQUIRY_STATUS_LABELS[item.status]}
                        </span>
                        <span className="font-semibold capitalize text-[#85691B] dark:text-[#D6BA59]">
                          {item.opportunityType}
                        </span>
                        <span className="text-[#5D6478] dark:text-[#98A2BE]">
                          · {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="mt-2 break-words text-base font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        {item.fullName} — <span className="font-normal">{item.postingTitle}</span>
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
                        <a
                          href={`mailto:${item.email}`}
                          className="break-all font-mono text-[#111528] hover:underline dark:text-[#D6BA59]"
                        >
                          {item.email}
                        </a>
                        {item.phone && (
                          <a
                            href={`tel:${item.phone}`}
                            className="font-mono tabular-nums hover:underline"
                          >
                            {item.phone}
                          </a>
                        )}
                        {item.location && <span>{item.location}</span>}
                        <span className="font-medium text-[#111528] dark:text-[#F5F2EA]">
                          {item.experienceSummary}
                        </span>
                      </div>
                      {portfolioSafe && item.portfolioUrl && (
                        <p className="mt-2 text-xs">
                          <a
                            href={item.portfolioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 break-all font-mono font-medium text-[#0F766E] hover:underline dark:text-emerald-400"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{item.portfolioUrl}</span>
                          </a>
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 break-words rounded-md border border-[#E7E1D3] bg-white p-3 text-xs leading-relaxed text-[#282D40] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#D5DBEC]">
                    {item.coverMessage}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-[#5D6478] dark:text-[#98A2BE]">
                        Candidate Status
                      </label>
                      <select
                        value={currentStatus}
                        onChange={(e) =>
                          setStatusDraft((prev) => ({
                            ...prev,
                            [item.id]: e.target.value as CareerEnquiryStatus,
                          }))
                        }
                        className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white px-2.5 py-1.5 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        {CAREER_ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {ENQUIRY_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-[#5D6478] dark:text-[#98A2BE]">
                        Track Category
                      </label>
                      <select
                        value={currentOppType}
                        onChange={(e) =>
                          setOppTypeDraft((prev) => ({
                            ...prev,
                            [item.id]: e.target.value as CareerEnquiryType,
                          }))
                        }
                        className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white px-2.5 py-1.5 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        <option value="job">Job</option>
                        <option value="internship">Internship</option>
                        <option value="general">General</option>
                      </select>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-[11px] font-semibold text-[#5D6478] dark:text-[#98A2BE]">
                        Internal Hiring Notes
                      </label>
                      <input
                        type="text"
                        value={currentNotes}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Interview feedback, test score, availability..."
                        maxLength={1000}
                        className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-1.5 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteEnquiry(item)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#12182D] dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveEnquiry(item)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#111528] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E2542] disabled:opacity-50 dark:bg-[#D6BA59] dark:text-[#0D111F]"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isBusy ? 'Saving...' : 'Save Triage'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Panel 2: Jobs & Internships Postings Manager */}
      <section className="rounded-xl border border-[#DED7C6] bg-white p-5 sm:p-6 dark:border-[#242C47] dark:bg-[#12182D]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E1D3] pb-4 dark:border-[#242C47]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Manage Jobs &amp; Internships
            </h2>
            <p className="mt-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
              Publish, pause, edit, or remove job openings and internship cohorts visible on{' '}
              <span className="font-mono">/careers</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewPosting}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Posting</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 xl:grid-cols-12">
          {/* Create / Edit Form */}
          <form onSubmit={handleSavePosting} className="min-w-0 space-y-4 xl:col-span-7">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setPostingForm((prev) => ({
                    ...prev,
                    opportunityType: 'job',
                    employmentType:
                      prev.employmentType === 'Paid Internship'
                        ? 'Full-Time'
                        : prev.employmentType,
                  }))
                }
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${
                  postingForm.opportunityType === 'job'
                    ? 'border-[#111528] bg-[#111528] text-white dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                    : 'border-[#DED7C6] bg-[#FBF9F4] text-[#282D40] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#D5DBEC]'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Job Opening</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPostingForm((prev) => ({
                    ...prev,
                    opportunityType: 'internship',
                    employmentType:
                      prev.employmentType === 'Full-Time' || !prev.employmentType
                        ? 'Paid Internship'
                        : prev.employmentType,
                    duration: prev.duration || '3 – 6 Months',
                  }))
                }
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${
                  postingForm.opportunityType === 'internship'
                    ? 'border-[#111528] bg-[#111528] text-white dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                    : 'border-[#DED7C6] bg-[#FBF9F4] text-[#282D40] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-[#D5DBEC]'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Internship Posting</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Role Title *
                </label>
                <input
                  type="text"
                  value={postingForm.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setPostingForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugTouched ? prev.slug : slugifyBlogTitle(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Deliverability & SMTP Intern"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  URL Slug *
                </label>
                <input
                  type="text"
                  value={postingForm.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setPostingForm((prev) => ({
                      ...prev,
                      slug: slugifyBlogTitle(e.target.value),
                    }));
                  }}
                  placeholder="deliverability-smtp-intern"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 font-mono text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Department *
                </label>
                <input
                  type="text"
                  value={postingForm.department}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, department: e.target.value }))
                  }
                  placeholder="Engineering"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Location *
                </label>
                <input
                  type="text"
                  value={postingForm.location}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, location: e.target.value }))
                  }
                  placeholder="Remote (India)"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Work Mode
                </label>
                <select
                  value={postingForm.workMode}
                  onChange={(e) =>
                    setPostingForm((prev) => ({
                      ...prev,
                      workMode: e.target.value as CareerWorkMode,
                    }))
                  }
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-2.5 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                >
                  {CAREER_WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Employment Type *
                </label>
                <input
                  type="text"
                  value={postingForm.employmentType}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, employmentType: e.target.value }))
                  }
                  placeholder="Full-Time / Paid Internship"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Compensation / Stipend *
                </label>
                <input
                  type="text"
                  value={postingForm.compensation}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, compensation: e.target.value }))
                  }
                  placeholder="₹25,000 / month or ₹18L–₹28L"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Duration (Optional)
                </label>
                <input
                  type="text"
                  value={postingForm.duration}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, duration: e.target.value }))
                  }
                  placeholder="3 – 6 Months"
                  className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Role Summary *
              </label>
              <textarea
                rows={2}
                value={postingForm.summary}
                onChange={(e) =>
                  setPostingForm((prev) => ({ ...prev, summary: e.target.value }))
                }
                placeholder="Concise 1-2 sentence overview of the role..."
                className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Responsibilities (1 per line) *
                </label>
                <textarea
                  rows={4}
                  value={postingForm.responsibilitiesText}
                  onChange={(e) =>
                    setPostingForm((prev) => ({
                      ...prev,
                      responsibilitiesText: e.target.value,
                    }))
                  }
                  placeholder="Build DNS checks&#10;Maintain REST endpoints&#10;Write unit tests"
                  className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Requirements (1 per line) *
                </label>
                <textarea
                  rows={4}
                  value={postingForm.requirementsText}
                  onChange={(e) =>
                    setPostingForm((prev) => ({
                      ...prev,
                      requirementsText: e.target.value,
                    }))
                  }
                  placeholder="Strong TypeScript & React&#10;GitHub projects&#10;Clear technical writing"
                  className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-center">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Status
                </label>
                <select
                  value={postingForm.status}
                  onChange={(e) =>
                    setPostingForm((prev) => ({
                      ...prev,
                      status: e.target.value as CareerPostingStatus,
                    }))
                  }
                  className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white px-2.5 py-1.5 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                >
                  <option value="open">Open (Public)</option>
                  <option value="paused">Paused (Hidden)</option>
                  <option value="closed">Closed (Hidden)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                  Sort Order
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={postingForm.sortOrder}
                  onChange={(e) =>
                    setPostingForm((prev) => ({
                      ...prev,
                      sortOrder: Number(e.target.value) || 0,
                    }))
                  }
                  className="min-h-[38px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-1.5 font-mono text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                />
              </div>

              <label className="flex min-h-[38px] cursor-pointer items-center gap-2 pt-4 text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                <input
                  type="checkbox"
                  checked={postingForm.featured}
                  onChange={(e) =>
                    setPostingForm((prev) => ({ ...prev, featured: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[#DED7C6]"
                />
                <span>Priority / Featured Role</span>
              </label>
            </div>

            {postingFeedback && (
              <div
                role="status"
                className={`rounded-md border px-3.5 py-2.5 text-xs ${
                  postingFeedback.type === 'success'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {postingFeedback.message}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="submit"
                disabled={savingPosting}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111528] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E2542] disabled:opacity-60 dark:bg-[#D6BA59] dark:text-[#0D111F]"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {savingPosting
                    ? 'Saving...'
                    : postingForm.id
                    ? 'Update Posting'
                    : 'Create Posting'}
                </span>
              </button>
              {postingForm.id && (
                <button
                  type="button"
                  onClick={handleNewPosting}
                  className="min-h-[42px] rounded-md border border-[#DED7C6] bg-white px-4 py-2 text-xs font-semibold text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {/* Existing Postings Ledger */}
          <div className="min-w-0 space-y-3 xl:col-span-5">
            <h3 className="text-xs font-semibold tracking-wider text-[#5D6478] uppercase dark:text-[#98A2BE]">
              All Postings ({careerPostings.length})
            </h3>
            {careerPostings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#DED7C6] p-6 text-center text-xs text-[#5D6478] dark:border-[#242C47]">
                No jobs or internships created yet. Use the form to add one.
              </p>
            ) : (
              <div className="space-y-3">
                {careerPostings.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-4 ${
                      postingForm.id === item.id
                        ? 'border-[#9A7B22] bg-[#FAF6EC] dark:border-[#D6BA59] dark:bg-[#1A2138]'
                        : 'border-[#E7E1D3] bg-[#FBF9F4] dark:border-[#242C47] dark:bg-[#0D111F]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#85691B] uppercase dark:text-[#D6BA59]">
                        {item.opportunityType} · {item.workMode}
                      </span>
                      <span
                        className={`font-mono font-semibold uppercase ${
                          item.status === 'open'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 break-words text-sm font-semibold text-[#111528] dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                      {item.location} · {item.compensation}
                      {item.duration ? ` · ${item.duration}` : ''}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectPostingToEdit(item)}
                        className="min-h-[34px] rounded border border-[#DED7C6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickToggleStatus(item)}
                        className="min-h-[34px] rounded border border-[#DED7C6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                      >
                        {item.status === 'open' ? 'Pause' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingPostingId === item.id}
                        onClick={() => handleDeletePosting(item)}
                        className="min-h-[34px] rounded border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#12182D] dark:text-rose-400"
                      >
                        {deletingPostingId === item.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Panel 3: Careers Page Copy & Benefits Editor */}
      <section className="rounded-xl border border-[#DED7C6] bg-white p-5 sm:p-6 dark:border-[#242C47] dark:bg-[#12182D]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E1D3] pb-4 dark:border-[#242C47]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Careers Page Content &amp; Perks
            </h2>
            <p className="mt-1 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
              Customize the headline, engineering culture summary, benefits cards, and review timeline on{' '}
              <span className="font-mono">/careers</span>.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-semibold ${
              hasCloudAdminAuth()
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {hasCloudAdminAuth() ? 'Cloud Firestore Sync Active' : 'Local Server Sync'}
            </span>
          </span>
        </div>

        <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Hero Eyebrow
              </label>
              <input
                type="text"
                value={settingsDraft.heroEyebrow}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                }
                className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Hero Headline (H1)
              </label>
              <input
                type="text"
                value={settingsDraft.heroTitle}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, heroTitle: e.target.value }))
                }
                className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={settingsDraft.heroSubtitle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))
              }
              className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Culture Section Heading
              </label>
              <input
                type="text"
                value={settingsDraft.cultureHeading}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, cultureHeading: e.target.value }))
                }
                className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Application Review Note
              </label>
              <input
                type="text"
                value={settingsDraft.applicationNote}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, applicationNote: e.target.value }))
                }
                placeholder={DEFAULT_CAREER_SETTINGS.applicationNote}
                className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Culture Overview Paragraph
            </label>
            <textarea
              rows={3}
              value={settingsDraft.cultureSummary}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, cultureSummary: e.target.value }))
              }
              className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Perks &amp; Benefits ({settingsDraft.perks.length}/8)
              </label>
              <button
                type="button"
                disabled={settingsDraft.perks.length >= 8}
                onClick={handleAddPerk}
                className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#DED7C6] bg-[#FBF9F4] px-2.5 py-1 text-[11px] font-semibold text-[#111528] disabled:opacity-50 dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add Perk</span>
              </button>
            </div>
            <div className="space-y-2">
              {settingsDraft.perks.map((perk, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={perk}
                    onChange={(e) => handlePerkChange(idx, e.target.value)}
                    placeholder={`Perk #${idx + 1}`}
                    maxLength={160}
                    className="min-h-[38px] min-w-0 flex-1 rounded-md border border-[#DED7C6] bg-white px-3 py-1.5 text-xs text-[#111528] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={settingsDraft.perks.length <= 1}
                    onClick={() => handleRemovePerk(idx)}
                    aria-label={`Remove perk ${idx + 1}`}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[#DED7C6] bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-40 dark:border-[#242C47] dark:bg-[#0D111F] dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {settingsFeedback && (
            <div
              role="status"
              className={`rounded-md border px-3.5 py-2.5 text-xs ${
                settingsFeedback.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              {settingsFeedback.message}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111528] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E2542] disabled:opacity-60 dark:bg-[#D6BA59] dark:text-[#0D111F]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savingSettings ? 'Saving...' : 'Save Careers Page Content'}</span>
            </button>
            <button
              type="button"
              disabled={savingSettings}
              onClick={handleResetSettings}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#DED7C6] bg-white px-4 py-2 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] disabled:opacity-60 dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
