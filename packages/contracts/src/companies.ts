export type CompanyVerification = "yes" | "partial" | "no" | null
export interface Company {
  id: string
  name: string
  industry: string
  type: string
  specializations: string[]
  location: string
  slots: number
  description: string
  image: string
  website: string
  email: string
  phone: string
  hours: string
  status: "active" | "inactive"
  verified: CompanyVerification
  verified_on?: string | null
  /** Admin reads only: reviewer name and review time recorded by the server (FR-C07). */
  verified_by?: string | null
  verified_at?: string | null
}
export type CompanyInput = Omit<Company, "id" | "image" | "status" | "verified" | "verified_on" | "verified_by" | "verified_at"> & {
  imageId?: string | null
  status?: Company["status"]
  verified?: CompanyVerification
  verified_on?: string | null
}
export interface Bookmark { companyId: string; createdAt: string; company: Company }
/** Private projection for /companies reads; derived from the authenticated owner. */
export interface CompanyListing extends Company { bookmarked: boolean }
export const COMPANY_SPECIALIZATIONS = ["Software Development", "React / Node.js", "Web Development", "Mobile Development", "Data Analytics", "Machine Learning", "Cybersecurity", "Cloud Computing", "DevOps", "AI", "Automation", "UI/UX Design", "IT Consulting", "BPO", "Telecommunications", "FinTech", "Blockchain", "Network Engineering", "IT Support", "QA / Testing", "Database Management"] as const
export const COMPANY_NICHES: Record<string, { industry?: string; pattern?: string }> = {
  "All": {},
  "Web Development": { pattern: "web|react|node" },
  "Mobile Development": { pattern: "mobile" },
  "Data Science": { pattern: "data|analytics|machine learning" },
  "Cybersecurity": { industry: "Cybersecurity", pattern: "security|penetration|threat" },
  "Cloud & DevOps": { pattern: "cloud|devops" },
  "AI / ML": { pattern: "\\m(ai|ml|machine learning|artificial intelligence|automation)\\M" },
  "UI/UX Design": { pattern: "ui|ux|design" },
  "IT Consulting": { pattern: "it consult|technology consult|digital transformation" },
  "BPO": { industry: "Business Process Outsourcing (BPO)", pattern: "\\mbpo\\M|outsourc" },
  "Telecommunications": { industry: "Telecommunications" },
  "Banking / FinTech": { pattern: "fintech|blockchain|banking" },
  "Software Dev": { industry: "Software Development", pattern: "software" },
  "Network Engineering": { pattern: "network" },
  "IT Support": { pattern: "it support|helpdesk|help desk|technical support" },
}
/** FR-C07: profile fields an admin should fill before a company is considered complete. */
export const COMPANY_DEFAULT_IMAGE = "/getHiredLogo.png"
export type CompanyProfileField = "type" | "location" | "description" | "hours" | "specializations" | "contact" | "image"
export const COMPANY_PROFILE_FIELD_LABELS: Record<CompanyProfileField, string> = {
  type: "Company type", location: "Location", description: "Overview", hours: "Working hours",
  specializations: "Specializations", contact: "Contact details", image: "Image",
}
export function companyMissingFields(c: Pick<Company, "type" | "location" | "description" | "hours" | "specializations" | "website" | "email" | "phone" | "image">): CompanyProfileField[] {
  const blank = (v: string | null | undefined) => !v || !v.trim()
  const missing: CompanyProfileField[] = []
  if (blank(c.type)) missing.push("type")
  if (blank(c.location)) missing.push("location")
  if (blank(c.description)) missing.push("description")
  if (blank(c.hours)) missing.push("hours")
  if (!c.specializations?.length) missing.push("specializations")
  if (blank(c.website) && blank(c.email) && blank(c.phone)) missing.push("contact")
  if (blank(c.image) || c.image === COMPANY_DEFAULT_IMAGE) missing.push("image")
  return missing
}
/** FR-C05: a classification value and how many companies (any status) use it. */
export interface ClassificationUsage { name: string; count: number }
export interface Classifications { industries: ClassificationUsage[]; specializations: ClassificationUsage[] }
export type ClassificationKind = "industry" | "specialization"
export interface ClassificationRenameInput { kind: ClassificationKind; from: string; to: string }
export interface ClassificationRenameResult { kind: ClassificationKind; from: string; to: string; updated: number }
export const COMPANY_IMAGE_MAX_BYTES = 2 * 1024 * 1024
export const COMPANY_MULTIPART_MAX_BYTES = COMPANY_IMAGE_MAX_BYTES + 16 * 1024
