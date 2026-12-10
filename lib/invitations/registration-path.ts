import { getLoginDestination } from "@/app/login/login-destination";

export type RegisterQuery = Record<string, string | string[] | undefined>;

export function registerPath(params: URLSearchParams, ref: string | null) {
  const query = new URLSearchParams(params);
  query.delete("inviteCheck");
  query.delete("ref");
  if (ref) query.set("ref", ref);
  if (query.has("callbackUrl")) query.set("callbackUrl", getLoginDestination(query.get("callbackUrl")));
  return query.size ? `/register?${query.toString()}` : "/register";
}

export function registerSearchParams(query: RegisterQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") params.append(key, value);
    if (Array.isArray(value)) for (const item of value) params.append(key, item);
  }
  return params;
}
