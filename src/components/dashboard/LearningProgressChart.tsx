import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/ThemeContext";

interface LearningChartItem {
  id: string;
  title: string;
  progress: number;
}

interface LearningProgressChartProps {
  items: LearningChartItem[];
}

export function LearningProgressChart({ items }: LearningProgressChartProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridColor = isDark ? "#26354D" : "#CBD5E1";
  const axisColor = isDark ? "#334563" : "#94A3B8";
  const tickColor = isDark ? "#CBD5E1" : "#334155";

  const chartData = items.slice(0, 6).map((item) => ({
    name: item.title.replace(/^\[Demo\]\s*/i, "").slice(0, 18),
    progress: Math.round(item.progress),
  }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <GraduationCap className="h-4 w-4 text-brand-teal" />
          {t("dashboard.learningChartTitle")}
        </CardTitle>
        <Button asChild size="sm" variant="ghost">
          <Link to="/dashboard/learning">{t("actions.viewAll")}</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-brand-surface px-4 py-10 text-center">
            <GraduationCap className="h-8 w-8 text-brand-muted/50" />
            <p className="mt-2 max-w-xs text-xs text-brand-muted">
              {t("dashboard.learningChartEmpty")}
            </p>
            <Button asChild size="sm" variant="navy" className="mt-4">
              <Link to="/dashboard/learning">{t("empty.startCourse")}</Link>
            </Button>
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={{ stroke: axisColor }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: tickColor }}
                  unit="%"
                  axisLine={{ stroke: axisColor }}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, t("nav.learning")]}
                  contentStyle={{
                    borderRadius: "10px",
                    backgroundColor: isDark ? "#121B2E" : "#FFFFFF",
                    borderColor: isDark ? "#334563" : "#E2E8F0",
                    color: isDark ? "#F8FAFC" : "#172033",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: isDark ? "#F8FAFC" : "#172033", fontWeight: 600 }}
                  itemStyle={{ color: isDark ? "#2DD4BF" : "#0F9D92" }}
                />
                <Bar
                  dataKey="progress"
                  fill={isDark ? "#2DD4BF" : "#0F9D92"}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
