# GalaxyMail Firestore Security Specification

## 1. Data Invariants
1. All public storefront collections (`dashboardPhotos`, `pricingTiers`, `catalogProducts`, `careerPostings`) and the public singleton settings documents (`/siteSettings/branding`, `/siteSettings/support`, `/siteSettings/careers`) contain zero customer/applicant PII and allow unauthenticated document reads (`get`, plus `list` for multi-item storefront collections; `/siteSettings` disallows `list` and only exposes `settingId in ['branding', 'support', 'careers']`) so visitors see saved logos, support hours, phone numbers, email IDs, careers copy, job/internship postings, screenshots, plans, and products immediately.
2. Only verified administrator accounts (`request.auth.token.email_verified == true && (request.auth.token.email == 'sharspireanimesh@gmail.com' || exists(/databases/$(database)/documents/admins/$(request.auth.uid)))`) may create, update, or delete storefront documents or create/update `/siteSettings/branding`, `/siteSettings/support`, and `/siteSettings/careers` (deletion of `/siteSettings/*` is denied).
3. Support & Sales enquiries in `/supportEnquiries/{enquiryId}` and Career Applications / Internship Enquiries in `/careerEnquiries/{enquiryId}` contain submitter PII (`fullName`, `email`, `phone`, `portfolioUrl`, `coverMessage` / `message`), so `get`, `list`, `update`, and `delete` are strictly restricted to `isAdmin()`. Public visitors may only `create` a strictly validated enquiry with `status == 'new'`, `adminNotes == ''`, bounded field lengths, valid department/opportunityType enum, and `createdAt == request.time && updatedAt == request.time`.
4. Admin updates on `/supportEnquiries/{enquiryId}` may only mutate `status`, `department`, `adminNotes`, and `updatedAt`, and admin updates on `/careerEnquiries/{enquiryId}` may only mutate `status`, `opportunityType`, `adminNotes`, and `updatedAt` (with `updatedAt == request.time`), keeping applicant/visitor submission fields and `createdAt` immutable.
5. Every document ID must match `^[a-zA-Z0-9_-]+$` and stay at or under 128 characters.
6. Every string and list field enforces strict `.size()` bounds (`imageUrl <= 380000`, `logoUrl <= 380000`, `brandAlt <= 100`, `brandName <= 40`, `brandTagline <= 60`, `supportHours <= 120`, `emailIds` 1..10 items, `mobileNumbers` 0..10 items, `perks` 1..8 items, `responsibilities` 1..10 items, `requirements` 1..10 items, `message`/`coverMessage` <= 2000, `adminNotes` <= 1000, etc.) and required/allowed keys (`hasAll` + `hasOnly`) prevent shadow field injection.
7. `createdAt` must equal `request.time` on creation and remain immutable on updates for multi-document collections; `updatedAt` must equal `request.time` on both creation and updates.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/dashboardPhotos/photo-1`, `/siteSettings/branding`, `/siteSettings/support`, `/siteSettings/careers`, or `/careerPostings/job-1`.
2. Non-admin authenticated user attempting to read `/supportEnquiries/enq-1`, `/careerEnquiries/app-1`, list `/supportEnquiries` or `/careerEnquiries`, or write `/pricingTiers/hacked` / `/careerPostings/hacked`.
3. Admin email claim where `email_verified` is `false` (spoof test).
4. Shadow field injection (`isAdmin: true` or `extraField: "junk"`) inside `/catalogProducts/prod-1`, `/siteSettings/careers`, `/careerPostings/job-1`, or `/careerEnquiries/app-1`.
5. Oversized `imageUrl` / `logoUrl` > 380,000 chars or `message` / `coverMessage` > 2,000 chars attempting Denial of Wallet document bloat.
6. Malformed document ID containing slashes or spaces (`bad id/..`) or writing an arbitrary `/siteSettings/other` document.
7. Negative `monthlyPrice` (`-50`) or negative `price` (`-10`), invalid `department` (`billing`), invalid `opportunityType` (`executive`), or pre-approved `status` (`shortlisted`/`resolved`) on public enquiry creation.
8. Empty `emailIds` array or >10 items in `mobileNumbers` on `/siteSettings/support`, empty `perks` array on `/siteSettings/careers`, or invalid `slug` characters on `/careerPostings`.
9. Client-spoofed `createdAt` or `updatedAt` not matching `request.time` on create/update, or non-empty `adminNotes` on public support/career enquiry create.
10. Attempt to mutate `createdAt`, `email`, or `coverMessage`/`message` during an admin `update` on `/supportEnquiries/enq-1` or `/careerEnquiries/app-1`, or delete `/siteSettings/careers`.
11. Unauthenticated user attempting to read or write `/admins/{uid}`, list `/siteSettings`, or delete `/supportEnquiries/enq-1` or `/careerEnquiries/app-1`.
12. Non-string array element inside `highlights[0]`, `features[0]`, `perks[0]`, or `responsibilities[0]`, malformed map element inside `emailIds[0]`, or `showBrandName: true` with empty `brandName`.


