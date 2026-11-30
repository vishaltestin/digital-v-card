"use server"

import { getActor } from "@/lib/session"
import { searchWorkspace } from "@/lib/services/search"

export async function searchAction(q: string) {
  const actor = await getActor("workspace:view")
  return searchWorkspace(actor.companyId, q.slice(0, 80))
}
