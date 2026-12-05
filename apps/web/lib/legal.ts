/**
 * Operator details used by the Privacy Policy and Terms pages.
 * The owner MUST fill these in before launch; the pages show a visible draft notice while any field is empty.
 */
export const LEGAL = {
  operatorName: "",   // legal name of the person or organisation that runs GradeFlow
  contactEmail: "",   // address for privacy requests and support
  country: "",        // country whose law governs the terms
  effectiveDate: "",  // e.g. "1 December 2026"
};
export const legalIncomplete = Object.values(LEGAL).some(v => !v);
