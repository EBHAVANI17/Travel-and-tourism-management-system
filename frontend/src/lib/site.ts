/**
 * Business details shown on legal and contact pages. Set them at build time (NEXT_PUBLIC_*) for your company;
 * the defaults are placeholders for development.
 */
export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  brand: "Travvy",
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME || "Travvy",
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "Bengaluru, Karnataka, India",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@travvy.example",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "",
  grievanceOfficer: process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER || "Grievance Officer",
  grievanceEmail: process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "grievance@travvy.example",
  policiesUpdated: "27 December 2026",
};
