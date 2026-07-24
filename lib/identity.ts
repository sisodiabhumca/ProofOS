const ORG_EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@zuora\.com$/i;

export function isOrganizationEmail(value: string): boolean {
  return value.length <= 254 && ORG_EMAIL.test(value.trim());
}

export function normalizeIdentity(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!isOrganizationEmail(normalized)) throw new Error("Invalid organization identity");
  return normalized;
}
