"use server";

import type { ActionState } from "@/lib/action-state";
import { saveAward } from "@/server/admin/awards";

export async function saveAchievement(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return saveAward("achievements", fd);
}

export async function saveCertification(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return saveAward("certifications", fd);
}
