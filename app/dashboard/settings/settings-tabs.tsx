"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Role } from "@/lib/rbac"
import type {
  BrandingSettingsInput,
  CardTemplateInput,
} from "@/lib/validation/company"

import { BrandingForm } from "./branding-form"
import { LocationsPanel, type LocationItem } from "./locations-panel"
import { TeamPanel, type InvitationItem, type MemberItem } from "./team-panel"
import { TemplateForm } from "./template-form"

const TABS = ["general", "locations", "template", "team"] as const
type Tab = (typeof TABS)[number]

export function SettingsTabs(props: {
  initialTab: string
  canEdit: boolean
  canManageTeam: boolean
  currentUserId: string
  baseUrl: string
  company: { slug: string; logoData: string | null; accentColor: string }
  branding: BrandingSettingsInput
  template: CardTemplateInput
  locations: LocationItem[]
  members: Array<MemberItem & { role: Role }>
  invitations: InvitationItem[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [tab, setTab] = useState<Tab>(
    (TABS as readonly string[]).includes(props.initialTab)
      ? (props.initialTab as Tab)
      : "general"
  )

  function change(next: string) {
    setTab(next as Tab)
    router.replace(`${pathname}?tab=${next}`, { scroll: false })
  }

  return (
    <Tabs value={tab} onValueChange={change} className="gap-6">
      <TabsList variant="line" className="w-full justify-start border-b">
        <TabsTrigger value="general" className="flex-none px-3">
          General
        </TabsTrigger>
        <TabsTrigger value="locations" className="flex-none px-3">
          Offices{" "}
          <span className="ml-1 font-mono text-xs text-muted-foreground tabular-nums">
            {props.locations.length}
          </span>
        </TabsTrigger>
        <TabsTrigger value="template" className="flex-none px-3">
          QR template &amp; fields
        </TabsTrigger>
        <TabsTrigger value="team" className="flex-none px-3">
          Team{" "}
          <span className="ml-1 font-mono text-xs text-muted-foreground tabular-nums">
            {props.members.length}
          </span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <BrandingForm
          defaults={props.branding}
          slug={props.company.slug}
          canEdit={props.canEdit}
        />
      </TabsContent>
      <TabsContent value="locations">
        <LocationsPanel locations={props.locations} canEdit={props.canEdit} />
      </TabsContent>
      <TabsContent value="template">
        <TemplateForm
          defaults={props.template}
          canEdit={props.canEdit}
          logoData={props.company.logoData}
          companyName={props.branding.name}
          website={props.branding.website}
          baseUrl={props.baseUrl}
        />
      </TabsContent>
      <TabsContent value="team">
        <TeamPanel
          members={props.members}
          invitations={props.invitations}
          canManage={props.canManageTeam}
          currentUserId={props.currentUserId}
          baseUrl={props.baseUrl}
        />
      </TabsContent>
    </Tabs>
  )
}
