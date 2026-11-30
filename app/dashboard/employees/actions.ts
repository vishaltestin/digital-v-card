"use server"

import { revalidatePath } from "next/cache"

import { toActionError, type ActionResult } from "@/lib/action"
import { parseCsvObjects } from "@/lib/csv"
import { ServiceError } from "@/lib/services/context"
import {
  createEmployee,
  deleteEmployee,
  importEmployees,
  rotateQrToken,
  setEmployeesActive,
  updateEmployee,
  type ImportSummary,
} from "@/lib/services/employees"
import { getActor } from "@/lib/session"
import { missingCsvColumns, validateCsvRecords } from "@/lib/validation/people"

function refresh() {
  revalidatePath("/dashboard", "layout")
}

export async function createEmployeeAction(
  values: unknown
): Promise<ActionResult<{ id: string; employeeCode: string }>> {
  try {
    const actor = await getActor("employee:write")
    const employee = await createEmployee(actor, values)
    refresh()
    return {
      ok: true,
      data: { id: employee.id, employeeCode: employee.employeeCode },
      message: `${employee.firstName} ${employee.lastName} added as ${employee.employeeCode}. QR code generated.`,
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function updateEmployeeAction(
  id: string,
  values: unknown
): Promise<ActionResult<{ qrRegenerated: boolean }>> {
  try {
    const actor = await getActor("employee:write")
    const result = await updateEmployee(actor, id, values)
    refresh()
    return {
      ok: true,
      data: { qrRegenerated: result.qrRegenerated },
      message: result.qrRegenerated
        ? "Saved. The QR code now includes the new details."
        : "Saved",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function setEmployeesActiveAction(
  ids: string[],
  active: boolean
): Promise<ActionResult<{ count: number }>> {
  try {
    const actor = await getActor("employee:write")
    const count = await setEmployeesActive(actor, ids.slice(0, 1000), active)
    refresh()
    return {
      ok: true,
      data: { count },
      message: active
        ? `${count} employee${count === 1 ? "" : "s"} activated`
        : `${count} employee${count === 1 ? "" : "s"} deactivated. Their cards are now disabled.`,
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function deleteEmployeeAction(id: string): Promise<ActionResult> {
  try {
    const actor = await getActor("employee:write")
    await deleteEmployee(actor, id)
    refresh()
    return { ok: true, data: undefined, message: "Employee deleted" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function rotateQrAction(
  id: string
): Promise<ActionResult<{ cardSlug: string }>> {
  try {
    const actor = await getActor("employee:write")
    const employee = await rotateQrToken(actor, id)
    refresh()
    return {
      ok: true,
      data: { cardSlug: employee.cardSlug },
      message: "New QR token issued. Old Dynamic Card codes no longer work.",
    }
  } catch (error) {
    return toActionError(error)
  }
}

/** Server re-validates the CSV; the client-side preview is never trusted. */
export async function importEmployeesAction(
  csv: string
): Promise<ActionResult<ImportSummary & { invalid: number }>> {
  try {
    const actor = await getActor("employee:import")
    if (csv.length > 2_000_000)
      throw new ServiceError("CSV files must be under 2 MB")
    const { headers, records } = parseCsvObjects(csv)
    const missing = missingCsvColumns(headers)
    if (missing.length)
      throw new ServiceError(`Missing required columns: ${missing.join(", ")}`)
    const results = validateCsvRecords(records)
    const valid = results.flatMap((r) =>
      r.ok ? [{ line: r.line, data: r.data }] : []
    )
    const invalid = results.length - valid.length
    const summary = await importEmployees(actor, valid)
    refresh()
    return {
      ok: true,
      data: { ...summary, invalid },
      message: `Imported ${summary.created} new and updated ${summary.updated} existing employees`,
    }
  } catch (error) {
    return toActionError(error)
  }
}
