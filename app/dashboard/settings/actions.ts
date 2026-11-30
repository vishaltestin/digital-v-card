"use server"

import { resolveTxt } from "node:dns/promises"
import { revalidatePath } from "next/cache"

import type { MemberRole } from "@/generated/prisma/client"
import { toActionError, type ActionResult } from "@/lib/action"
import { ROLES } from "@/lib/rbac"
import {
  deleteLocation,
  removeCustomDomain,
  setCustomDomain,
  verifyCustomDomain,
  inviteMember,
  removeMember,
  revokeInvitation,
  saveLocation,
  setPrimaryLocation,
  updateBranding,
  updateCardDesign,
  updateCardTemplate,
  updateMemberRole,
} from "@/lib/services/company"
import { ServiceError } from "@/lib/services/context"
import { getActor } from "@/lib/session"

function refresh() {
  revalidatePath("/dashboard", "layout")
}

export async function updateBrandingAction(
  values: unknown
): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await updateBranding(actor, values)
    refresh()
    return { ok: true, data: undefined, message: "Branding saved" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function updateCardTemplateAction(
  values: unknown
): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await updateCardTemplate(actor, values)
    refresh()
    return {
      ok: true,
      data: undefined,
      message: "QR template saved. All cards now use the new fields.",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function updateCardDesignAction(
  values: unknown
): Promise<ActionResult<{ overridesCleared: number }>> {
  try {
    const actor = await getActor("company:update")
    const result = await updateCardDesign(actor, values)
    refresh()
    return {
      ok: true,
      data: { overridesCleared: result.overridesCleared },
      message: "Card design saved. Cards update immediately.",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function saveLocationAction(
  id: string | null,
  values: unknown
): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await saveLocation(actor, id, values)
    refresh()
    return {
      ok: true,
      data: undefined,
      message: id ? "Office updated" : "Office added",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function setPrimaryLocationAction(
  id: string
): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await setPrimaryLocation(actor, id)
    refresh()
    return { ok: true, data: undefined, message: "Primary office updated" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function deleteLocationAction(id: string): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await deleteLocation(actor, id)
    refresh()
    return { ok: true, data: undefined, message: "Office deleted" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function inviteMemberAction(
  values: unknown
): Promise<ActionResult<{ link: string; delivered: boolean }>> {
  try {
    const actor = await getActor("team:manage")
    const { link, delivered } = await inviteMember(actor, values)
    refresh()
    return {
      ok: true,
      data: { link, delivered },
      message: delivered
        ? "Invitation sent"
        : "Invitation created. Email delivery failed, so share the link instead.",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function revokeInvitationAction(
  id: string
): Promise<ActionResult> {
  try {
    const actor = await getActor("team:manage")
    await revokeInvitation(actor, id)
    refresh()
    return { ok: true, data: undefined, message: "Invitation revoked" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function updateMemberRoleAction(
  membershipId: string,
  role: string
): Promise<ActionResult> {
  try {
    const actor = await getActor("team:manage")
    if (!(ROLES as readonly string[]).includes(role))
      throw new ServiceError("Unknown role")
    await updateMemberRole(actor, membershipId, role as MemberRole)
    refresh()
    return { ok: true, data: undefined, message: "Role updated" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function removeMemberAction(
  membershipId: string
): Promise<ActionResult> {
  try {
    const actor = await getActor("team:manage")
    await removeMember(actor, membershipId)
    refresh()
    return { ok: true, data: undefined, message: "Member removed" }
  } catch (error) {
    return toActionError(error)
  }
}

export async function setCustomDomainAction(
  values: unknown
): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    const result = await setCustomDomain(actor, values)
    refresh()
    return {
      ok: true,
      data: undefined,
      message: `${result.domain} added. Publish the DNS records, then verify.`,
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function verifyCustomDomainAction(): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    const result = await verifyCustomDomain(actor, resolveTxt)
    refresh()
    return {
      ok: true,
      data: undefined,
      message: `${result.domain} verified. New QR codes and links use it.`,
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function removeCustomDomainAction(): Promise<ActionResult> {
  try {
    const actor = await getActor("company:update")
    await removeCustomDomain(actor)
    refresh()
    return { ok: true, data: undefined, message: "Custom domain removed" }
  } catch (error) {
    return toActionError(error)
  }
}
