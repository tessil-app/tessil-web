// The business that runs Tessil. Fill every line in when the registration
// is official; company.test.ts fails until then, so this cannot go live
// half done.

export const COMPANY = {
  /** The registered name, as on the KvK extract. */
  name: "",
  /** KvK number, eight digits. */
  kvk: "",
  /** VAT number, "NL...B01". */
  vat: "",
  street: "",
  postcode: "",
  city: "",
};

export type CompanyField = keyof typeof COMPANY;

/** The value, or a visible placeholder while it is still empty. */
export function company(field: CompanyField): string {
  return COMPANY[field] || `[${field}]`;
}
