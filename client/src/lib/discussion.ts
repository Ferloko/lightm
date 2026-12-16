import { isDemoMode, supabase } from "./supabase";

export const originalKey = "legacy:vestirse-de-futuro";
export type Message = {
  id: string;
  parent: string | null;
  name: string;
  body: string;
  posted: string;
  editable: boolean;
  edited: boolean;
  removed: boolean;
  hidden: boolean;
  pinned: boolean;
  likes: number;
  liked: boolean;
  reported: boolean;
  reports: number | null;
};
export type Feed = { mode: "open" | "closed" | "hidden"; items: Message[]; total: number; more: boolean };
export type Action =
  | Feed["mode"]
  | "list"
  | "post"
  | "edit"
  | "delete"
  | "like"
  | "unlike"
  | "report"
  | "moderate"
  | "hide"
  | "restore"
  | "pin"
  | "unpin"
  | "dismiss"
  | "erase";
export type Request = { action: Action; id?: string; name?: string; body?: string; limit?: number };

let memoryToken: string | undefined;
function guestToken() {
  const key = "light.guest-comments.v1";
  if (memoryToken) return memoryToken;
  const fresh = crypto.randomUUID();
  try {
    memoryToken = localStorage.getItem(key) || fresh;
    localStorage.setItem(key, memoryToken);
  } catch {
    memoryToken = fresh;
  }
  return memoryToken;
}

export async function discussion(story: string, { action, id, name, body, limit }: Request): Promise<Feed> {
  const args = {
    p_story: story,
    p_action: action,
    p_token: guestToken(),
    p_id: id ?? null,
    p_name: name ?? "",
    p_body: body ?? "",
    p_limit: limit ?? 5,
  };
  const fallback = "No se pudieron cargar los comentarios. Inténtalo de nuevo.";
  if (supabase) {
    const { data, error } = await supabase.rpc("guest_discussion", args);
    if (error) throw new Error(error.code === "P0001" ? error.message : fallback);
    return data;
  }
  if (!isDemoMode || import.meta.env.VITE_DEMO_COMMUNITY !== "true") throw new Error(fallback);
  const response = await fetch("/api/demo-community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || fallback);
  return data;
}

export function threads(items: Message[]) {
  const children = new Map<string, Message[]>();
  for (const item of items)
    if (item.parent) {
      const replies = children.get(item.parent) || [];
      replies.push(item);
      children.set(item.parent, replies);
    }
  return items.filter(item => !item.parent).map(root => [root, ...(children.get(root.id) || []).reverse()]);
}
