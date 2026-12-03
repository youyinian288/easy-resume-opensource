import { useEffect, useState } from "react";
import { cn } from "@/shared/utils/formatters";

interface DayActivity {
  date: string;
  count: number;
}

export interface GithubHeatmapCardProps {
  username?: string;
  githubKey?: string;
  className?: string;
  year?: number;
}

const HEATMAP_TIERS: Array<{ max: number; className: string }> = [
  { max: 0, className: "bg-[#ebedf0]" },
  { max: 3, className: "bg-[#9be9a8]" },
  { max: 7, className: "bg-[#40c463]" },
  { max: 12, className: "bg-[#30a14e]" },
];

function tierClassForCount(count: number): string {
  for (const tier of HEATMAP_TIERS) {
    if (count <= tier.max) return tier.className;
  }
  return "bg-[#216e39]";
}

function formatContributionDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

async function queryGithubCalendar(
  username: string,
  token: string
): Promise<DayActivity[]> {
  const graphqlQuery = `
    query($username: String!) {
      user(login: $username) {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                contributionCount
                date
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: graphqlQuery,
      variables: { username },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json();
    throw new Error(errBody.message || "Failed to fetch GitHub data");
  }

  const payload = await response.json();
  if (payload.errors) {
    throw new Error(payload.errors[0]?.message || "GitHub API Error");
  }

  const weeks =
    payload.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) {
    throw new Error("No contribution data found");
  }

  const flattened: DayActivity[] = [];
  for (const week of weeks) {
    for (const day of week.contributionDays) {
      flattened.push({ date: day.date, count: day.contributionCount });
    }
  }
  return flattened;
}

function chunkDaysIntoWeeks(days: DayActivity[]): DayActivity[][] {
  const columns: DayActivity[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    const slice = days.slice(i, i + 7);
    while (slice.length < 7) {
      slice.push({ date: "", count: 0 });
    }
    columns.push(slice);
  }
  return columns;
}

export default function GithubHeatmapCard({
  username,
  githubKey,
  className,
  year = new Date().getFullYear(),
}: GithubHeatmapCardProps) {
  const [columns, setColumns] = useState<DayActivity[][]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    let active = true;

    async function load() {
      try {
        setLoading(true);
        if (!githubKey) {
          throw new Error("GitHub token is required");
        }
        const days = await queryGithubCalendar(username!, githubKey);
        const filtered = days.filter(
          (day) => new Date(day.date).getFullYear() === year
        );
        if (!active) return;
        setColumns(chunkDaysIntoWeeks(filtered));
        setErrorMessage(null);
      } catch {
        if (active) {
          setErrorMessage("Failed to load GitHub contributions");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [githubKey, username, year]);

  if (loading) {
    return <div className="h-32 animate-pulse rounded-md bg-gray-200" />;
  }

  if (errorMessage) {
    return <div className="text-red-500">{errorMessage}</div>;
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <div
        className={cn(
          "flex w-full justify-start gap-[1px] overflow-hidden",
          className
        )}
      >
        {columns.map((week, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-[3px]">
            {week.map((day, dIdx) => (
              <div
                key={`${wIdx}-${dIdx}`}
                className={cn(
                  "group relative h-[13px] w-[13px] cursor-pointer rounded-[3px] transition-colors duration-200",
                  tierClassForCount(day.count)
                )}
                title={day.date}
                onClick={() =>
                  window.open(`https://github.com/${username}`, "_blank")
                }
              >
                {day.date && (
                  <div
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                    style={{
                      visibility: "hidden",
                      transitionProperty: "opacity, visibility",
                      transitionDuration: "150ms",
                    }}
                  >
                    {formatContributionDate(day.date)}: {day.count} contributions
                    <div className="absolute left-1/2 top-full -mt-1 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
