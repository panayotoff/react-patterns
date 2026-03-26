/**
 * DOMAIN TYPES — the shape your application works with
 *
 * Rules:
 *   • camelCase, Date objects, enums — never raw API shapes
 *   • No imports from api/ or adapter/ — domain is the innermost layer
 *   • These are the only types used outside of the adapter boundary
 */

export enum UserStatus {
  Active   = "active",
  Inactive = "inactive",
  Invited  = "invited",
}

export interface User {
  id: string;
  name: string;
  role: "engineer" | "designer" | "pm";
  avatar: string;
  status: UserStatus;
  joinedAt: Date;
}
