"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const trendConfig = {
  views: { label: "Card scans", color: "var(--chart-1)" },
  saves: { label: "Contact saves", color: "var(--chart-2)" },
} satisfies ChartConfig

export function ScanTrendChart({
  data,
}: {
  data: Array<{ date: string; views: number; saves: number }>
}) {
  return (
    <ChartContainer config={trendConfig} className="aspect-auto h-64 w-full">
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="fill-views" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--color-views)"
              stopOpacity={0.16}
            />
            <stop
              offset="100%"
              stopColor="var(--color-views)"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          strokeDasharray="3 3"
          stroke="var(--border)"
        />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={28}
          className="font-mono"
          fontSize={11}
          tickFormatter={(v: string) =>
            new Date(`${v}T00:00:00Z`).toLocaleDateString("en", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })
          }
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={32}
          allowDecimals={false}
          className="font-mono"
          fontSize={11}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
          content={
            <ChartTooltipContent
              indicator="line"
              labelFormatter={(v) =>
                new Date(`${String(v)}T00:00:00Z`).toLocaleDateString("en", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                })
              }
            />
          }
        />
        <Area
          dataKey="views"
          type="monotone"
          stroke="var(--color-views)"
          strokeWidth={1.75}
          fill="url(#fill-views)"
          activeDot={{ r: 3.5, strokeWidth: 0 }}
        />
        <Area
          dataKey="saves"
          type="monotone"
          stroke="var(--color-saves)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          fill="transparent"
        />
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  )
}

const headcountConfig = {
  employees: { label: "Active employees", color: "var(--chart-1)" },
} satisfies ChartConfig

export function HeadcountChart({
  data,
}: {
  data: Array<{ name: string; code: string; employees: number }>
}) {
  return (
    <ChartContainer
      config={headcountConfig}
      className="aspect-auto w-full"
      style={{ height: Math.max(160, data.length * 40 + 24) }}
    >
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 32 }}>
        <CartesianGrid
          horizontal={false}
          strokeDasharray="3 3"
          stroke="var(--border)"
        />
        <YAxis
          dataKey="name"
          type="category"
          tickLine={false}
          axisLine={false}
          width={96}
          fontSize={12}
        />
        <XAxis type="number" hide allowDecimals={false} />
        <ChartTooltip
          cursor={{ fill: "var(--subtle)" }}
          content={<ChartTooltipContent hideIndicator />}
        />
        <Bar
          dataKey="employees"
          fill="var(--color-employees)"
          radius={[0, 3, 3, 0]}
          barSize={16}
          fillOpacity={0.9}
        >
          <LabelList
            dataKey="employees"
            position="right"
            className="fill-foreground font-mono"
            fontSize={11}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
