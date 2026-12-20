import { Link } from "react-router-dom";
import type { ChallengeSummary, ProgressData } from "../api/types";
import type { WebCatalogMeta } from "../data/webCatalog";
import { buildDomainSummaries } from "../lib/dashboard";
import { useWebProgress } from "../lib/webProgress";
import { CategoryLogoBadge } from "./CatalogLogo";
import { Pill } from "./ui";

export default function LearningDomainGrid({
  challenges,
  progress,
  webMeta,
  limit,
}: {
  challenges: ChallengeSummary[];
  progress?: ProgressData | null;
  webMeta?: WebCatalogMeta | null;
  limit?: number;
}) {
  const webProgress = useWebProgress();
  const domains = buildDomainSummaries({
    challenges,
    progress,
    webMeta,
    webCoreDone: webProgress.coreCompleted.length,
    webLabsDone: webProgress.labsCompleted.length,
  });
  const shown = limit ? domains.slice(0, limit) : domains;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {shown.map((domain) => {
        const statusTone =
          domain.status === "Completed"
            ? "ok"
            : domain.status === "In progress"
              ? "blue"
              : "neutral";
        return (
          <Link
            key={domain.id}
            to={domain.href}
            className="panel card-hover group flex flex-col p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <CategoryLogoBadge categoryId={domain.id} size={40} />
              <Pill tone={statusTone}>{domain.status}</Pill>
            </div>
            <h3 className="mb-1.5 text-[14px] font-semibold leading-snug text-ink transition-colors group-hover:text-red">
              {domain.name}
            </h3>
            <p className="mb-3 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
              {domain.description}
            </p>
            <div className="mt-auto space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                <span>{domain.countLabel}</span>
                <span className="mono text-ink">{domain.percent}%</span>
              </div>
              <div className="sbar">
                <i
                  className={domain.status === "Completed" ? "bg-ok" : "bg-red"}
                  style={{ width: `${domain.percent}%` }}
                />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
