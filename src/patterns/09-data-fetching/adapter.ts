/**
 * ADAPTER LAYER
 *
 * Three responsibilities, three sections:
 *
 *  1. Response types  — mirror the raw API shape exactly (snake_case, strings)
 *  2. Decoder        — pure functions: raw → domain (mapping, parsing, renaming)
 *  3. Adapter fns    — take ApiProxy as first arg, call it, decode, return domain types
 *
 * Nothing in this file uses React or React Query.
 * The adapter is the only place allowed to import response types.
 * Domain types flow out; API shapes never leak through.
 */

import type { ApiProxy } from "./proxy";
import { UserStatus, type User } from "./core";

// ─── 1. Raw response types ────────────────────────────────────────────────────

type UserStatusResponse = "active" | "inactive" | "invited";

interface UserResponse {
  id: string;
  full_name: string;           // snake_case from API
  role: "engineer" | "designer" | "pm";
  avatar_emoji: string;
  status: UserStatusResponse;
  joined_at: string;           // ISO date string
}

interface UsersListResponse {
  data: UserResponse[];
}

interface UserDetailResponse {
  data: UserResponse;
}

// ─── 2. Decoder ───────────────────────────────────────────────────────────────

/**
 * Exhaustive mapping record — typed as Record<UserStatusResponse, UserStatus>
 * so TypeScript errors if the API adds a new status value and this isn't updated.
 *
 * Naming convention: <API_CONCEPT>_TO_<DOMAIN_CONCEPT>
 */
const USER_STATUS_TO_DOMAIN: Record<UserStatusResponse, UserStatus> = {
  active:   UserStatus.Active,
  inactive: UserStatus.Inactive,
  invited:  UserStatus.Invited,
};

function decodeUser(raw: UserResponse): User {
  return {
    id:       raw.id,
    name:     raw.full_name,          // rename
    role:     raw.role,
    avatar:   raw.avatar_emoji,       // rename
    status:   USER_STATUS_TO_DOMAIN[raw.status] ?? UserStatus.Inactive,
    joinedAt: new Date(raw.joined_at), // string → Date
  };
}

// ─── 3. Adapter functions — take proxy as first argument ─────────────────────

export async function getUsers(proxy: ApiProxy): Promise<User[]> {
  const res  = await proxy("/api/users");
  const body = (await res.json()) as UsersListResponse;
  return body.data.map(decodeUser);
}

export async function getUserById(proxy: ApiProxy, id: string): Promise<User> {
  const res  = await proxy(`/api/users/${id}`);
  const body = (await res.json()) as UserDetailResponse;
  return decodeUser(body.data);
}

export async function updateUser(
  proxy: ApiProxy,
  id: string,
  patch: Partial<Pick<User, "name" | "role">>
): Promise<User> {
  const res  = await proxy(`/api/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name: patch.name, role: patch.role }),
  });
  const body = (await res.json()) as UserDetailResponse;
  return decodeUser(body.data);
}
