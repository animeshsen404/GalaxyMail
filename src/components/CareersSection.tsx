import { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { DEFAULT_CAREER_SETTINGS } from '../config/platformConfig';
import { submitCareerEnquiry } from '../services/adminStore';
import type {
  CareerEnquiry,
  CareerEnquiryType,
  CareerFormErrors,
  CareerFormValues,
  CareerPosting,
  CareerSettings,
} from '../types/galaxyMail';
import { validateCareerApplicationForm } from '../utils/galaxyMailLogic';
import { PageHeaderBand } from './PageHeaderBand';

interface CareersSectionProps {
  careerSettings: CareerSettings;
  careerPostings: CareerPosting[];
  onCareerEnquirySubmitted?: (enquiry: CareerEnquiry) => void;
}

export function CareersSection({
  careerSettings = DEFAULT_CAREER_SETTINGS,
  careerPostings,
  onCareerEnquirySubmitted,
}: CareersSectionProps) {
  const openPostings = useMemo(
    () => careerPostings.filter((item) => item.status === 'open'),
    [careerPostings]
  );

  const [typeFilter, setTypeFilter] = useState<'all' | 'job' | 'internship'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRoleIds, setExpandedRoleIds] = useState<Record<string, boolean>>({});

  const [values, setValues] = useState<CareerFormValues>(() => {
    const first = openPostings[0];
    return {
      opportunityType: first ? first.opportunityType : 'general',
      postingId: first ? first.id : '',
      postingTitle: first ? first.title : 'General Career / Internship Enquiry',
      fullName: '',
      email: '',
      phone: '',
      location: '',
      portfolioUrl: '',
      experienceSummary: '',
      coverMessage: '',
    };
  });
  const [errors, setErrors] = useState<CareerFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    referenceId: string;
    opportunityType: CareerEnquiryType;
    postingTitle: string;
    email: string;
  } | null>(null);

  const jobCount = useMemo(
    () => openPostings.filter((item) => item.opportunityType === 'job').length,
    [openPostings]
  );
  const internshipCount = useMemo(
    () => openPostings.filter((item) => item.opportunityType === 'internship').length,
    [openPostings]
  );

  const filteredPostings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return openPostings.filter((item) => {
      if (typeFilter !== 'all' && item.opportunityType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [openPostings, typeFilter, searchQuery]);

  const handleSelectRoleForApplication = (role: CareerPosting) => {
    setValues((prev) => ({
      ...prev,
      opportunityType: role.opportunityType,
      postingId: role.id,
      postingTitle: role.title,
    }));
    setSubmittedRecord(null);
    setSubmitError(null);
    if (typeof document !== 'undefined') {
      document.getElementById('career-apply-form')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectGeneralMode = (mode: 'internship' | 'general') => {
    setValues((prev) => ({
      ...prev,
      opportunityType: mode,
      postingId: '',
      postingTitle:
        mode === 'internship'
          ? 'General Internship Cohort Enquiry'
          : 'General Engineering & Operations Enquiry',
    }));
    setSubmittedRecord(null);
    setSubmitError(null);
    if (typeof document !== 'undefined') {
      document.getElementById('career-apply-form')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handlePostingSelectChange = (postingId: string) => {
    if (!postingId) {
      setValues((prev) => ({
        ...prev,
        postingId: '',
        opportunityType: prev.opportunityType === 'internship' ? 'internship' : 'general',
        postingTitle:
          prev.opportunityType === 'internship'
            ? 'General Internship Cohort Enquiry'
            : 'General Engineering & Operations Enquiry',
      }));
      return;
    }
    const matched = openPostings.find((item) => item.id === postingId);
    if (matched) {
      setValues((prev) => ({
        ...prev,
        postingId: matched.id,
        opportunityType: matched.opportunityType,
        postingTitle: matched.title,
      }));
    }
  };

  const toggleRoleDetails = (roleId: string) => {
    setExpandedRoleIds((prev) => ({
      ...prev,
      [roleId]: !prev[roleId],
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateCareerApplicationForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await submitCareerEnquiry(values);
      setSubmittedRecord({
        referenceId: saved.referenceId,
        opportunityType: saved.opportunityType,
        postingTitle: saved.postingTitle,
        email: saved.email,
      });
      onCareerEnquirySubmitted?.(saved);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to submit your application right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    const first = openPostings[0];
    setValues({
      opportunityType: first ? first.opportunityType : 'general',
      postingId: first ? first.id : '',
      postingTitle: first ? first.title : 'General Career / Internship Enquiry',
      fullName: '',
      email: '',
      phone: '',
      location: '',
      portfolioUrl: '',
      experienceSummary: '',
      coverMessage: '',
    });
    setErrors({});
    setSubmitError(null);
    setSubmittedRecord(null);
  };

  return (
    <>
      <PageHeaderBand
        eyebrow={careerSettings.heroEyebrow}
        title={careerSettings.heroTitle}
        subtitle={careerSettings.heroSubtitle}
      />

      {/* Team Culture & Perks Overview */}
      <section className="gm-gloss-canvas-alt border-b border-[#E7E1D3] py-12 sm:py-16 dark:border-[#242C47]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-[#85691B] uppercase dark:text-[#D6BA59]">
                How We Work
              </p>
              <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#111528] sm:text-3xl dark:text-[#F5F2EA]">
                {careerSettings.cultureHeading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4D5366] sm:text-base dark:text-[#B8C0D6]">
                {careerSettings.cultureSummary}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectGeneralMode('internship')}
                  className="gm-btn gm-gloss-btn-dark inline-flex min-h-[42px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F] dark:hover:bg-[#E5CE7B]"
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  <span>Internship Enquiry</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectGeneralMode('general')}
                  className="gm-btn gm-gloss-btn-light inline-flex min-h-[42px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
                >
                  <Sparkles className="h-4 w-4 text-[#9A7B22]" aria-hidden="true" />
                  <span>Open Career Enquiry</span>
                </button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {careerSettings.perks.map((perk, idx) => (
                  <div
                    key={`${idx}-${perk.slice(0, 12)}`}
                    className="gm-glass-card rounded-lg p-4 sm:p-5"
                  >
                    <p className="font-mono text-xs font-semibold text-[#85691B] tabular-nums dark:text-[#D6BA59]">
                      0{idx + 1}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#1E2438] dark:text-[#E8E4D8]">
                      {perk}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Open Roles + Application Form */}
      <section className="gm-gloss-canvas py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            {/* Left: Open Jobs & Internships Directory */}
            <div className="min-w-0 lg:col-span-7">
              <div className="flex flex-col gap-4 border-b border-[#E7E1D3] pb-6 dark:border-[#242C47]">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111528] sm:text-3xl dark:text-[#F5F2EA]">
                      Open Jobs &amp; Internships
                    </h2>
                    <p className="mt-1 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                      {openPostings.length} open{' '}
                      {openPostings.length === 1 ? 'opportunity' : 'opportunities'} across{' '}
                      engineering, deliverability, and product.
                    </p>
                  </div>
                </div>

                {/* Filter tabs + search */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTypeFilter('all')}
                      className={`gm-btn min-h-[40px] rounded-md px-3.5 py-2 text-xs font-semibold ${
                        typeFilter === 'all'
                          ? 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                          : 'gm-gloss-btn-light'
                      }`}
                    >
                      All Roles ({openPostings.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTypeFilter('job')}
                      className={`gm-btn min-h-[40px] rounded-md px-3.5 py-2 text-xs font-semibold ${
                        typeFilter === 'job'
                          ? 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                          : 'gm-gloss-btn-light'
                      }`}
                    >
                      Jobs ({jobCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTypeFilter('internship')}
                      className={`gm-btn min-h-[40px] rounded-md px-3.5 py-2 text-xs font-semibold ${
                        typeFilter === 'internship'
                          ? 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                          : 'gm-gloss-btn-light'
                      }`}
                    >
                      Internships ({internshipCount})
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5D6478]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter role or location..."
                      aria-label="Filter open jobs and internships"
                      className="min-h-[40px] w-full rounded-md border border-[#DED7C6] bg-white py-2 pr-3 pl-9 text-xs text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#12182D] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {filteredPostings.length === 0 ? (
                <div className="gm-glass-card mt-6 rounded-xl p-6 text-center sm:p-8">
                  <p className="text-base font-semibold text-[#111528] dark:text-[#F5F2EA]">
                    No matching open positions right now
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                    {openPostings.length === 0
                      ? 'We currently review candidates on a rolling basis. Submit an Internship or General Career Enquiry using the form.'
                      : 'Try clearing your filter or send a general application to introduce yourself.'}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {openPostings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setTypeFilter('all');
                          setSearchQuery('');
                        }}
                        className="min-h-[40px] rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-4 py-2 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                      >
                        Show All Open Roles
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSelectGeneralMode('general')}
                      className="min-h-[40px] rounded-md bg-[#111528] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E2542] dark:bg-[#D6BA59] dark:text-[#0D111F]"
                    >
                      Submit Open Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {filteredPostings.map((role) => {
                    const isExpanded = Boolean(expandedRoleIds[role.id]);
                    const isSelectedInForm = values.postingId === role.id;
                    return (
                      <article
                        key={role.id}
                        id={role.slug}
                        className={`gm-glass-card rounded-xl p-5 transition-all sm:p-6 ${
                          isSelectedInForm
                            ? 'ring-1 ring-[#9A7B22]/70 dark:ring-[#D6BA59]/80'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <p className="font-semibold text-[#85691B] dark:text-[#D6BA59]">
                            {role.opportunityType === 'internship' ? 'Internship' : 'Full-Time / Role'}
                            {' · '}
                            {role.department}
                            {' · '}
                            {role.workMode}
                          </p>
                          {role.featured && (
                            <span className="font-mono text-[11px] font-semibold tracking-wider text-[#0F766E] uppercase dark:text-emerald-400">
                              Priority Hiring
                            </span>
                          )}
                        </div>

                        <h3 className="font-display mt-2 break-words text-xl font-semibold text-[#111528] sm:text-2xl dark:text-[#F5F2EA]">
                          {role.title}
                        </h3>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4D5366] dark:text-[#B8C0D6]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                            <span>{role.location}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                            <span>{role.employmentType}</span>
                          </span>
                          <span className="font-mono font-semibold text-[#111528] tabular-nums dark:text-white">
                            {role.compensation}
                          </span>
                          {role.duration && (
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                              <span>{role.duration}</span>
                            </span>
                          )}
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                          {role.summary}
                        </p>

                        {isExpanded && (
                          <div className="mt-5 grid grid-cols-1 gap-5 border-t border-[#E7E1D3] pt-4 sm:grid-cols-2 dark:border-[#242C47]">
                            <div className="min-w-0">
                              <h4 className="text-xs font-semibold tracking-wider text-[#111528] uppercase dark:text-[#F5F2EA]">
                                What You Will Do
                              </h4>
                              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                                {role.responsibilities.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-semibold tracking-wider text-[#111528] uppercase dark:text-[#F5F2EA]">
                                What We Look For
                              </h4>
                              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                                {role.requirements.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#F0EAE0] pt-4 dark:border-[#242C47]">
                          <button
                            type="button"
                            onClick={() => handleSelectRoleForApplication(role)}
                            className="gm-btn gm-gloss-btn-dark inline-flex min-h-[42px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold dark:bg-[#D6BA59] dark:text-[#0D111F] dark:hover:bg-[#E5CE7B]"
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {role.opportunityType === 'internship'
                                ? 'Apply for Internship'
                                : 'Apply for Role'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRoleDetails(role.id)}
                            aria-expanded={isExpanded}
                            className="gm-btn gm-gloss-btn-light inline-flex min-h-[42px] items-center rounded-md px-4 py-2 text-xs font-semibold"
                          >
                            {isExpanded ? 'Hide Details' : 'View Responsibilities & Requirements'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Application & Career Enquiry Form */}
            <div id="career-apply-form" className="min-w-0 lg:col-span-5">
              <div className="gm-glass-card rounded-xl p-5 sm:p-7">
                {submittedRecord ? (
                  <div role="status" className="py-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 text-[#0F766E] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display mt-4 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      Application received
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                      Your submission for{' '}
                      <span className="font-semibold text-[#111528] dark:text-white">
                        {submittedRecord.postingTitle}
                      </span>{' '}
                      has been logged for our hiring team.
                    </p>
                    <dl className="mt-5 space-y-2 border-t border-b border-[#E7E1D3] py-4 text-xs dark:border-[#242C47]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="text-[#5D6478] dark:text-[#98A2BE]">Reference ID</dt>
                        <dd className="font-mono font-semibold text-[#111528] dark:text-[#D6BA59]">
                          {submittedRecord.referenceId}
                        </dd>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="text-[#5D6478] dark:text-[#98A2BE]">Track</dt>
                        <dd className="font-medium capitalize text-[#111528] dark:text-[#F5F2EA]">
                          {submittedRecord.opportunityType}
                        </dd>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="text-[#5D6478] dark:text-[#98A2BE]">Applicant Email</dt>
                        <dd className="break-all font-mono text-[#111528] dark:text-[#F5F2EA]">
                          {submittedRecord.email}
                        </dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="mt-6 min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-4 py-2.5 text-xs font-semibold text-[#111528] transition-colors hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                    >
                      Submit Another Application or Enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-[#85691B] uppercase dark:text-[#D6BA59]">
                        Apply or Enquire
                      </p>
                      <h3 className="font-display mt-1 text-xl font-semibold text-[#111528] sm:text-2xl dark:text-[#F5F2EA]">
                        Submit Application
                      </h3>
                    </div>

                    {/* Opportunity Track Selector */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        Application Track
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'job', label: 'Job Role' },
                            { id: 'internship', label: 'Internship' },
                            { id: 'general', label: 'General' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setValues((prev) => ({
                                ...prev,
                                opportunityType: opt.id,
                                postingId:
                                  opt.id === 'general' ? '' : prev.postingId,
                                postingTitle:
                                  opt.id === 'general'
                                    ? 'General Engineering & Operations Enquiry'
                                    : opt.id === 'internship' && !prev.postingId
                                    ? 'General Internship Cohort Enquiry'
                                    : prev.postingTitle || 'Open Role Application',
                              }))
                            }
                            className={`gm-btn min-h-[40px] rounded-md px-2 py-2 text-xs font-semibold ${
                              values.opportunityType === opt.id
                                ? 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0D111F]'
                                : 'gm-gloss-btn-light'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Open Role Selector or Subject */}
                    {openPostings.length > 0 && values.opportunityType !== 'general' && (
                      <div>
                        <label
                          htmlFor="career-posting-select"
                          className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                        >
                          Select Open Posting
                        </label>
                        <select
                          id="career-posting-select"
                          value={values.postingId}
                          onChange={(e) => handlePostingSelectChange(e.target.value)}
                          className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                        >
                          <option value="">
                            General {values.opportunityType === 'internship' ? 'Internship' : 'Role'} Enquiry
                          </option>
                          {openPostings.map((item) => (
                            <option key={item.id} value={item.id}>
                              [{item.opportunityType === 'internship' ? 'Internship' : 'Job'}]{' '}
                              {item.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="career-role-subject"
                        className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                      >
                        Role / Enquiry Subject
                      </label>
                      <input
                        id="career-role-subject"
                        type="text"
                        value={values.postingTitle}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, postingTitle: e.target.value }))
                        }
                        maxLength={120}
                        className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="career-full-name"
                          className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                        >
                          Full Name *
                        </label>
                        <input
                          id="career-full-name"
                          type="text"
                          value={values.fullName}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, fullName: e.target.value }))
                          }
                          placeholder="e.g. Aarav Sharma"
                          className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                        />
                        {errors.fullName && (
                          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="career-email"
                          className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                        >
                          Email Address *
                        </label>
                        <input
                          id="career-email"
                          type="email"
                          value={values.email}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, email: e.target.value }))
                          }
                          placeholder="you@domain.com"
                          className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                        />
                        {errors.email && (
                          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="career-phone"
                          className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                        >
                          Mobile / Phone (Optional)
                        </label>
                        <input
                          id="career-phone"
                          type="tel"
                          value={values.phone}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          placeholder="+91 98765 43210"
                          className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                        />
                        {errors.phone && (
                          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.phone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="career-location"
                          className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                        >
                          City / Country (Optional)
                        </label>
                        <input
                          id="career-location"
                          type="text"
                          value={values.location}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, location: e.target.value }))
                          }
                          placeholder="e.g. Bengaluru, India"
                          className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="career-portfolio"
                        className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                      >
                        Resume / GitHub / LinkedIn URL (Optional)
                      </label>
                      <input
                        id="career-portfolio"
                        type="url"
                        value={values.portfolioUrl}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, portfolioUrl: e.target.value }))
                        }
                        placeholder="https://github.com/username or Google Drive resume link"
                        className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                      />
                      {errors.portfolioUrl && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {errors.portfolioUrl}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="career-experience"
                        className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                      >
                        Experience / Academic Status *
                      </label>
                      <input
                        id="career-experience"
                        type="text"
                        value={values.experienceSummary}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            experienceSummary: e.target.value,
                          }))
                        }
                        placeholder={
                          values.opportunityType === 'internship'
                            ? 'e.g. B.Tech CS 2027 · Available 6 months remote'
                            : 'e.g. 4 yrs TypeScript, Node.js & SMTP pipelines'
                        }
                        className="min-h-[42px] w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                      />
                      {errors.experienceSummary && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {errors.experienceSummary}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="career-cover-message"
                        className="mb-1.5 block text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]"
                      >
                        Why GalaxyMail / Cover Note *
                      </label>
                      <textarea
                        id="career-cover-message"
                        rows={4}
                        value={values.coverMessage}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, coverMessage: e.target.value }))
                        }
                        placeholder="Share relevant systems you built, deliverability or engineering interest, and your earliest start date..."
                        className="w-full rounded-md border border-[#DED7C6] bg-white px-3 py-2.5 text-sm text-[#111528] focus:border-[#111528] focus:outline-none dark:border-[#242C47] dark:bg-[#0D111F] dark:text-white"
                      />
                      {errors.coverMessage && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {errors.coverMessage}
                        </p>
                      )}
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-md border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                      >
                        {submitError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="gm-btn gm-gloss-btn-dark inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#D6BA59] dark:text-[#0D111F] dark:hover:bg-[#E5CE7B]"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isSubmitting ? 'Submitting Application...' : 'Submit Application'}
                      </span>
                    </button>

                    <p className="text-xs leading-relaxed text-[#5D6478] dark:text-[#98A2BE]">
                      {careerSettings.applicationNote ||
                        'Applications are reviewed directly by our hiring team.'}{' '}
                      Questions? Email{' '}
                      <a
                        href="mailto:support@scriptgalaxy.in"
                        className="font-mono break-all text-[#85691B] hover:underline dark:text-[#D6BA59]"
                      >
                        support@scriptgalaxy.in
                      </a>
                      .
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
