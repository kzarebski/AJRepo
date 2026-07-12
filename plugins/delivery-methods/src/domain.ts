import type { PluginObject } from "../../sdk";

export interface DeliveryMethod {
  objectId: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface ProductDeliveryConfig {
  disabledMethodIds: string[];
}

export function toDeliveryMethod(obj: PluginObject): DeliveryMethod {
  return {
    objectId: obj.objectId,
    name: String(obj.data.name ?? ""),
    description: obj.data.description ? String(obj.data.description) : undefined,
    // Missing/malformed `active` degrades to "active" rather than silently vanishing
    // from every picker — defensive default, not just a create-time default.
    active: obj.data.active !== false,
  };
}

export function toProductDeliveryConfig(data: Record<string, unknown> | null | undefined): ProductDeliveryConfig {
  if (!data || !Array.isArray(data.disabledMethodIds)) return { disabledMethodIds: [] };
  return {
    disabledMethodIds: data.disabledMethodIds.filter((id): id is string => typeof id === "string"),
  };
}

export function isMethodEnabledForProduct(methodId: string, config: ProductDeliveryConfig): boolean {
  return !config.disabledMethodIds.includes(methodId);
}

/** Decode the EDIT permission out of a host JWT. Returns false for a missing or malformed token. */
export function getCanEditFromToken(token: string | null): boolean {
  if (!token) return false;
  try {
    // JWT payloads are Base64URL (uses -/_ instead of +//, no padding), but atob()
    // only understands standard Base64 and throws on those characters — convert first,
    // otherwise a subset of legitimately valid tokens would be misread as invalid.
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    const permissions = (payload.permissions ?? []) as string[];
    return permissions.includes("EDIT");
  } catch {
    return false;
  }
}
