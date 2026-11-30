"use server"

import { revalidatePath } from "next/cache"

import { toActionError, type ActionResult } from "@/lib/action"
import {
  saveDepartment,
  setDepartmentArchived,
} from "@/lib/services/departments"
import { getActor } from "@/lib/session"

export async function saveDepartmentAction(
  id: string | null,
  values: unknown
): Promise<ActionResult> {
  try {
    const actor = await getActor("department:write")
    await saveDepartment(actor, id, values)
    revalidatePath("/dashboard", "layout")
    return {
      ok: true,
      data: undefined,
      message: id ? "Department updated" : "Department created",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function setDepartmentArchivedAction(
  id: string,
  archived: boolean
): Promise<ActionResult> {
  try {
    const actor = await getActor("department:write")
    await setDepartmentArchived(actor, id, archived)
    revalidatePath("/dashboard", "layout")
    return {
      ok: true,
      data: undefined,
      message: archived ? "Department archived" : "Department restored",
    }
  } catch (error) {
    return toActionError(error)
  }
}
