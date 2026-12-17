"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

export type ChartRow = {
  month: string;
  succeeded: number;
  pending: number;
  canceled: number;
};

interface SalesOverviewChartProps {
  data: ChartRow[];
  totalRevenue?: number;
  growthPercent?: number | null;
}

const chartConfig = {
  succeeded: {
    label: "Succeeded",
    color: "var(--color-sky-400)",
  },
  pending: {
    label: "Pending",
    color: "rgba(56, 189, 248, 0.5)",
  },
  canceled: {
    label: "Canceled",
    color: "rgba(239, 68, 68, 0.6)",
  },
} satisfies ChartConfig;

const LEGEND = [
  { id: 1, title: "Успешно", color: "bg-sky-400" },
  { id: 2, title: "В ожидании",   color: "bg-sky-400/50" },
  { id: 3, title: "Отмененные",  color: "bg-red-500/60" },
];

export default function SalesOverviewChart({
  data,
  totalRevenue = 0,
  growthPercent = null,
}: SalesOverviewChartProps) {
  const formattedRevenue = totalRevenue.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (
    <Card className="w-full py-6 gap-6">
      <CardHeader className="flex sm:flex-row flex-col justify-between sm:items-center items-start gap-3 px-6">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-lg font-medium">
            Статистика поступлений
          </CardTitle>
          <div className="flex items-center gap-2">
            <h3 className="text-3xl font-medium text-card-foreground">
              {formattedRevenue}₽
            </h3>
            {growthPercent !== null && (
              <Badge
                className={cn(
                  "shadow-none",
                  growthPercent >= 0
                    ? "bg-teal-400/10 text-teal-600"
                    : "bg-red-400/10 text-red-600"
                )}
              >
                {growthPercent >= 0 ? "+" : ""}
                {growthPercent}%
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              за текущий год
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {LEGEND.map((item) => (
            <div key={item.id} className="flex items-center gap-2">
              <span className={cn("w-2.5 h-2.5 rounded-full", item.color)} />
              <p className="text-sm text-muted-foreground">{item.title}</p>
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent className="px-6">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart accessibilityLayer data={data}>
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="rgba(144, 164, 174, 0.3)"
            />
            <XAxis
              dataKey="month"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => String(value).slice(0, 3)}
              fontSize={12}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              fontSize={12}
              tickFormatter={(value) => `${value} ₽`}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value) => `${Number(value).toFixed(0)} ₽`}
                />
              }
            />
            <Bar
              dataKey="canceled"
              stackId="a"
              fill="var(--color-canceled)"
              radius={[0, 0, 4, 4]}
              barSize={20}
            />
            <Bar
              dataKey="pending"
              stackId="a"
              fill="var(--color-pending)"
              radius={[0, 0, 0, 0]}
              barSize={20}
            />
            <Bar
              dataKey="succeeded"
              stackId="a"
              fill="var(--color-succeeded)"
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}