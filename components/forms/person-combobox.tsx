"use client"

import { useState } from "react"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type PersonOption = {
  id: string
  firstName: string
  lastName: string
  designation: string
}

export function PersonCombobox({
  people,
  value,
  onChange,
  placeholder = "Select a person",
  id,
}: {
  people: PersonOption[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
  id?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = people.find((p) => p.id === value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span
            className={cn("truncate", !selected && "text-muted-foreground")}
          >
            {selected
              ? `${selected.firstName} ${selected.lastName}`
              : placeholder}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search people…" />
          <CommandList>
            <CommandEmpty>No one found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__none__"
                onSelect={() => {
                  onChange("")
                  setOpen(false)
                }}
              >
                <span className="text-muted-foreground">No one</span>
                {!value ? <CheckIcon className="ml-auto" /> : null}
              </CommandItem>
              {people.map((p) => (
                <CommandItem
                  key={p.id}
                  value={`${p.firstName} ${p.lastName} ${p.designation} ${p.id}`}
                  onSelect={() => {
                    onChange(p.id)
                    setOpen(false)
                  }}
                >
                  <div className="min-w-0">
                    <p className="truncate">
                      {p.firstName} {p.lastName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.designation}
                    </p>
                  </div>
                  {value === p.id ? <CheckIcon className="ml-auto" /> : null}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
