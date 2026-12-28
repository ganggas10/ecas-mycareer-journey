import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/hooks/ThemeContext";

interface SkillScoreChartProps {
  scores: Record<string, number>;
}

export function SkillScoreChart({ scores }: SkillScoreChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const data = Object.entries(scores).map(([name, score]) => ({
    name: name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    score,
  }));

  if (data.length === 0) return null;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16, right: 20, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#26354D" : "#CBD5E1"} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: isDark ? "#CBD5E1" : "#334155" }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fontSize: 12, fill: isDark ? "#F1F5F9" : "#0F172A" }}
          />
          <Tooltip
            formatter={(val: number) => [`${val}%`, "Score"]}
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
            dataKey="score"
            fill={isDark ? "#2DD4BF" : "#0F9D92"}
            radius={[0, 6, 6, 0]}
            barSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
