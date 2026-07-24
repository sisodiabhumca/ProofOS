import { headers } from "next/headers";
import { normalizeIdentity } from "./identity";

export async function currentUser(): Promise<string> {
  const headerStore = await headers();
  const value = headerStore.get("x-forwarded-user");
  if (!value) throw new Error("Missing identity");
  return normalizeIdentity(value);
}
