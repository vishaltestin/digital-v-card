"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { QrStudio, type StudioCompany, type StudioEmployee } from "./qr-studio"

export function QrDialog({
  employee,
  company,
  baseUrl,
  onOpenChange,
}: {
  employee: StudioEmployee | null
  company: StudioCompany
  baseUrl: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={employee !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        {employee ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {employee.firstName} {employee.lastName}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <span className="font-mono">{employee.employeeCode}</span>
                <span>·</span>
                <span>{employee.designation}</span>
                <Button asChild variant="link" size="xs" className="ml-auto">
                  <Link href={`/dashboard/employees/${employee.id}`}>
                    Open profile
                  </Link>
                </Button>
              </DialogDescription>
            </DialogHeader>
            <QrStudio
              key={employee.id}
              employee={employee}
              company={company}
              baseUrl={baseUrl}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
