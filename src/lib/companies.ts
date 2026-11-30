import type { Company as CompanyDto } from "@gethired/contracts"
import type { CompanyVerification } from "@gethired/contracts"
export type Company = Omit<CompanyDto, "verified"> & {
  saved: boolean
  deactivated: boolean
  /** True only for fully verified partners; see verification for the grade. */
  verified: boolean
  verification: CompanyVerification
  verified_on?: string
}
export const companyView = (company: CompanyDto, saved = false): Company => {
  const verified = company.verified === "yes"
  return {
    ...company,
    saved,
    deactivated: company.status === "inactive",
    verified,
    verification: company.verified,
    verified_on: company.verified_on || undefined,
  }
}
