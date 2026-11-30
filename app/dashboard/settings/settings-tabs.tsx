"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { CardTemplateId } from "@/lib/card-templates"
import type { Role } from "@/lib/rbac"
import type {
  BrandingSettingsInput,
  CardTemplateInput,
} from "@/lib/validation/company"

import { BrandingForm } from "./branding-form"
import { DesignPanel } from "./design-panel"
import { DomainPanel, type DomainState } from "./domain-panel"
import { LocationsPanel, type LocationItem } from "./locations-panel"
import { TeamPanel, type InvitationItem, type MemberItem } from "./team-panel"
import { TemplateForm } from "./template-form"

const TABS = [
  "general",
  "locations",
  "design",
  "template",
  "domain",
  "team",
] as const
type Tab = (typeof TABS)[number]

export function SettingsTabs(props: {
  initialTab: string
  canEdit: boolean
  canManageTeam: boolean
  currentUserId: string
  baseUrl: string
  appBaseUrl: string
  appHost: string
  domain: DomainState
  sampleSlug: string | null
  company: { slug: string; logoData: string | null; accentColor: string }
  branding: BrandingSettingsInput
  template: CardTemplateInput
  design: { current: CardTemplateId; overrides: number }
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
        <TabsTrigger value="design" className="flex-none px-3">
          Card design
        </TabsTrigger>
        <TabsTrigger value="template" className="flex-none px-3">
          QR template &amp; fields
        </TabsTrigger>
        <TabsTrigger value="domain" className="flex-none px-3">
          Domain
          {props.domain.verifiedAt ? (
            <span className="ml-1 size-1.5 rounded-full bg-success" />
          ) : null}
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
      <TabsContent value="design">
        <DesignPanel
          current={props.design.current}
          overrides={props.design.overrides}
          canEdit={props.canEdit}
          company={{
            name: props.branding.name,
            logoData: props.company.logoData,
            accentColor: props.branding.accentColor,
            website: props.branding.website,
          }}
          cardFields={props.template.cardFields}
          baseUrl={props.baseUrl}
          sampleSlug={props.sampleSlug}
        />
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
      <TabsContent value="domain">
        <DomainPanel
          state={props.domain}
          appHost={props.appHost}
          sampleSlug={props.sampleSlug}
          canEdit={props.canEdit}
        />
      </TabsContent>
      <TabsContent value="team">
        <TeamPanel
          members={props.members}
          invitations={props.invitations}
          canManage={props.canManageTeam}
          currentUserId={props.currentUserId}
          baseUrl={props.appBaseUrl}
        />
      </TabsContent>
    </Tabs>
  )
}
