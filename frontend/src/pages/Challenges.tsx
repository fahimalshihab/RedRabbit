import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChartColumn,
  Clock,
  Flame,
  Search,
} from "lucide-react";
import { apiGet } from "../api/client";
import type { ChallengeSummary } from "../api/types";
import { ErrorBox, Pill, difficultyTone } from "../components/ui";
import { ServiceLogoBadge, serviceTheme } from "../components/ServiceLogo";
import {
  CategoryLogo,
  CategoryLogoBadge,
  categoryTheme,
} from "../components/CatalogLogo";
import { loadWebCatalog } from "../data/webCatalog";
import { LABS_CATALOG } from "../data/labsCatalog";
import { groupChallengesByService } from "../lib/services";
import { findCategory, groupServicesByCategory } from "../lib/categories";

export default function Challenges() {
  const { categoryId } = useParams<{ categoryId?: string }>();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? "" : current));
    }, 3500);
  };

  const challengesQuery = useQuery({
    queryKey: ["challenges"],
    queryFn: () => apiGet<ChallengeSummary[]>("/challenges"),
  });

  const webCatalogQuery = useQuery({
    queryKey: ["web-catalog"],
    queryFn: loadWebCatalog,
    staleTime: 5 * 60 * 1000,
  });
  const webTopics = webCatalogQuery.data?.topics ?? [];
  const webLabs = webTopics.reduce((sum, topic) => sum + topic.labs.length, 0);

  const challenges = challengesQuery.data ?? [];
  const services = useMemo(() => groupChallengesByService(challenges), [challenges]);
  const categories = useMemo(() => groupServicesByCategory(services), [services]);
  const category = useMemo(
    () => (categoryId ? findCategory(services, categoryId) : undefined),
    [services, categoryId],
  );

  const filteredServices = useMemo(() => {
    if (!category) return [];
    const value = search.trim().toLowerCase();
    if (!value) return category.services;
    return category.services.filter(
      (service) =>
        service.name.toLowerCase().includes(value) ||
        service.category.toLowerCase().includes(value) ||
        service.description.toLowerCase().includes(value) ||
        service.difficultyLabel.toLowerCase().includes(value) ||
        service.challenges.some((challenge) => challenge.name.toLowerCase().includes(value)),
    );
  }, [category, search]);

  const filteredTopics = useMemo(() => {
    if (!category) return [];
    const value = search.trim().toLowerCase();
    if (!value) return category.topics;
    return category.topics.filter((topic) => topic.name.toLowerCase().includes(value));
  }, [category, search]);

  const hasError = Boolean(challengesQuery.error);

  const toastNode = toast ? (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-40 w-[min(92vw,560px)] -translate-x-1/2 rounded-lg border border-line bg-panel px-4 py-2.5 text-xs text-ink shadow-[0_18px_50px_rgba(0,0,0,0.5)]"
    >
      {toast}
    </div>
  ) : null;

  if (categoryId) {
    if (category && category.services.length === 0 && category.topics.length > 0) {
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Link to="/challenges" className="inline-flex items-center gap-1.5 no-underline hover:text-red">
              <ArrowLeft size={12} />
              Modules
            </Link>
            <span>/</span>
            <span className="text-ink">{category.name}</span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-start gap-3">
              <CategoryLogoBadge categoryId={category.id} size={48} className="mt-0.5" />
              <div>
                <h1 className="hero-title">{category.name}</h1>
                <p className="max-w-[65ch] text-sm text-muted">{category.description}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="cond text-3xl font-bold leading-none">{category.topics.length}</div>
              <div className="mt-1 text-xs text-muted">Curriculum topics</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {category.id === "active-directory" ? (
              <Pill tone="ok">
                {LABS_CATALOG.length} lab{LABS_CATALOG.length === 1 ? "" : "s"}
              </Pill>
            ) : null}
            <Pill tone="red">{category.topics.length} topics</Pill>
            <Pill tone="neutral">Curriculum track</Pill>
          </div>

          {category.id === "active-directory" ? (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <CategoryLogoBadge categoryId="labs" size={36} />
                <div>
                  <h2 className="section-title">Labs</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Guided, self-contained labs for this domain. Open a lab to read the full
                    writeup.
                  </p>
                </div>
                <Pill tone="red" className="ml-auto">
                  {LABS_CATALOG.length} lab{LABS_CATALOG.length === 1 ? "" : "s"}
                </Pill>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {LABS_CATALOG.map((lab, index) => (
                  <Link
                    key={lab.id}
                    to={`/challenges/categories/active-directory/labs/${lab.id}`}
                    className="panel card-hover flex flex-col p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="cond rounded-md border border-red/40 bg-reddim px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-red">
                        Lab {String(index + 1).padStart(2, "0")}
                      </span>
                      <Pill tone={difficultyTone(lab.difficulty)}>{lab.difficulty}</Pill>
                    </div>
                    <h3 className="mb-2 text-[17px] font-semibold leading-snug">{lab.title}</h3>
                    <p className="mb-3 text-xs leading-relaxed text-muted">{lab.description}</p>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {lab.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-line px-1.5 py-0.5 text-[10.5px] text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-muted">
                        <Clock size={12} />
                        {lab.estimatedMinutes} min
                      </span>
                      <span className="cond inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wide text-red">
                        Open Lab
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-xs text-muted">
            {category.id === "active-directory"
              ? "Topic lessons and lab environments for these curriculum topics are not configured yet. Use the Labs section above for hands-on practice."
              : "Study track overview. Lessons and lab environments for these topics are not configured yet."}
          </div>

          <div className="flex justify-center">
            <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-5 py-2.5 text-muted focus-within:border-red/70">
              <Search size={16} className="flex-none opacity-80" />
              <input
                className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                placeholder={`Search ${category.name} topics`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label={`Search ${category.name} topics`}
              />
            </div>
          </div>

          {filteredTopics.length === 0 ? (
            <div className="text-center text-sm text-muted">No topics match your search.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTopics.map((topic, index) => (
                <article key={topic.id} className="panel flex flex-col p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="mono text-[11px] text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <Pill tone="neutral">Planned</Pill>
                  </div>
                  <h2 className="mb-3 text-[15px] font-semibold leading-snug text-ink">
                    {topic.name}
                  </h2>
                  <div className="mt-auto flex items-center gap-2 text-xs text-muted">
                    <CategoryLogo categoryId={category.id} size={16} />
                    <span>{category.name}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      );
    }
    if (challengesQuery.isLoading) {
      return <div className="p-6 text-sm text-muted">Loading category…</div>;
    }
    if (hasError || !category) {
      return (
        <div className="space-y-4">
          <ErrorBox
            message={
              challengesQuery.error instanceof Error
                ? challengesQuery.error.message
                : "Challenge category not found"
            }
          />
          <Link to="/challenges" className="btn no-underline">
            <ArrowLeft size={13} />
            Back to Modules
          </Link>
        </div>
      );
    }
    const totalChallenges = category.services.reduce(
      (sum, service) => sum + service.challenges.length,
      0,
    );
    const clearedServices = category.services.filter((service) => service.cleared).length;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link to="/challenges" className="inline-flex items-center gap-1.5 no-underline hover:text-red">
            <ArrowLeft size={12} />
            Challenges
          </Link>
          <span>/</span>
          <span className="text-ink">{category.name}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <CategoryLogoBadge categoryId={category.id} size={48} className="mt-0.5" />
            <div>
              <h1 className="hero-title">{category.name}</h1>
              <p className="max-w-[65ch] text-sm text-muted">{category.description}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="cond text-3xl font-bold leading-none">
              {clearedServices}
              <span className="text-lg text-muted">/{category.services.length}</span>
            </div>
            <div className="mt-1 text-xs text-muted">Services cleared</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Pill tone="red">{category.services.length} services</Pill>
          <Pill tone="neutral">{totalChallenges} challenges</Pill>
        </div>

        {hasError ? (
          <ErrorBox
            message={
              challengesQuery.error instanceof Error
                ? challengesQuery.error.message
                : "Failed to load services"
            }
          />
        ) : null}

        <div className="flex justify-center">
          <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-5 py-2.5 text-muted focus-within:border-red/70">
            <Search size={16} className="flex-none opacity-80" />
            <input
              className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              placeholder={`Search ${category.name} services`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={`Search ${category.name} services`}
            />
          </div>
        </div>

        {category.services.length === 0 && !challengesQuery.isLoading ? (
          <div className="panel p-8 text-center text-sm text-muted">
            No services in this category yet. Challenges will appear here when added.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filteredServices.map((service) => {
            const theme = serviceTheme(service.id, service.category);
            const ports = service.ports;
            const challengeCount = service.challenges.length;
            return (
              <article
                key={service.id}
                role="button"
                tabIndex={0}
                aria-label={`Open ${service.name}`}
                onClick={() => navigate(`/services/${service.id}`)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navigate(`/services/${service.id}`);
                  }
                }}
                className="panel card-hover flex cursor-pointer flex-col overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
              >
                <div
                  className="relative flex h-[138px] items-center justify-center overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 50% 24%, ${theme.glow}, transparent 58%), linear-gradient(155deg, #162136 0%, #0a0f1a 82%)`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-60"
                    style={{
                      background:
                        "radial-gradient(circle at 85% 115%, rgba(255,255,255,0.06), transparent 42%)",
                    }}
                  />
                  <ServiceLogoBadge
                    challengeId={service.id}
                    category={service.category}
                    size={64}
                    className="relative z-[1]"
                  />
                  {ports.length > 0 ? (
                    <div className="absolute bottom-2.5 left-3 flex flex-wrap items-center gap-1">
                      {ports.slice(0, 3).map((port) => (
                        <span
                          key={port}
                          className="mono rounded border border-white/10 bg-black/45 px-1.5 py-0.5 text-[10px] leading-none text-[#cbd7ea]"
                        >
                          :{port}
                        </span>
                      ))}
                      {ports.length > 3 ? (
                        <span className="mono rounded border border-white/10 bg-black/45 px-1.5 py-0.5 text-[10px] leading-none text-muted">
                          +{ports.length - 3}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  {service.cleared ? (
                    <div className="absolute right-0 top-0 z-[2] bg-red px-3 py-1 text-[11px] font-semibold leading-tight text-white [clip-path:polygon(14px_0,100%_0,100%_100%,0_100%)]">
                      Cleared
                      <small className="block text-[10px] font-normal opacity-85">RedRabbit Academy</small>
                    </div>
                  ) : !service.imageReady ? (
                    <div className="absolute right-0 top-0 z-[2] bg-line px-3 py-1 text-[11px] font-semibold leading-tight text-muted [clip-path:polygon(14px_0,100%_0,100%_100%,0_100%)]">
                      Image needed
                      <small className="block text-[10px] font-normal opacity-85">Import target image</small>
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="mb-2 text-[17px] font-semibold leading-snug">{service.name}</h2>
                  <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Flame size={13} className="text-amber" />
                    <span className="mono font-medium text-ink">{service.xp} XP</span>
                    <span>·</span>
                    <span>
                      {challengeCount} {challengeCount === 1 ? "challenge" : "challenges"}
                    </span>
                    <span>·</span>
                    <span>{service.objectiveCount} objectives</span>
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    <Pill tone="red">SOLO</Pill>
                    <Pill tone="ok">FREE</Pill>
                    <Pill tone={difficultyTone(service.difficulty)}>{service.difficultyLabel}</Pill>
                    <Pill tone={service.imageReady ? "live" : "neutral"}>
                      {service.imageReady ? "LIVE" : "NOT READY"}
                    </Pill>
                  </div>
                  <p className="mb-3 line-clamp-3 text-xs leading-relaxed text-muted">
                    {service.description}
                  </p>
                  <div className="mb-3 flex flex-wrap gap-1.5 text-[11px] text-muted">
                    <span className="rounded border border-line px-1.5 py-0.5">{category.name}</span>
                    <span className="rounded border border-line px-1.5 py-0.5">
                      {service.environmentType}
                    </span>
                    <span className="rounded border border-line px-1.5 py-0.5">
                      image: {service.requiredImage}
                    </span>
                  </div>
                  <div
                    className="mt-auto grid grid-cols-2 gap-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <button
                      className="card-action brief cond inline-flex items-center justify-center gap-1 rounded-[6px] bg-ok px-1 py-2 text-xs font-bold uppercase tracking-wide text-[#052014]"
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate(`/services/${service.id}`);
                      }}
                    >
                      <BookOpen size={12} />
                      Challenges
                    </button>
                    <button
                      className="card-action prog cond inline-flex items-center justify-center gap-1 rounded-[6px] bg-[#7a1420] px-1 py-2 text-xs font-bold uppercase tracking-wide text-white"
                      onClick={(event) => {
                        event.stopPropagation();
                        notify(
                          `${service.name}: ${service.objectivesCompleted}/${service.objectiveCount} objectives · ${service.challenges.length} ${
                            service.challenges.length === 1 ? "challenge" : "challenges"
                          }`,
                        );
                      }}
                    >
                      <ChartColumn size={12} />
                      Progress
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {!challengesQuery.isLoading && filteredServices.length === 0 && category.services.length > 0 ? (
          <div className="text-center text-sm text-muted">No services match your search.</div>
        ) : null}

        {toastNode}
      </div>
    );
  }

  const totalServices = categories.reduce((sum, item) => sum + item.services.length, 0);
  const totalChallenges = categories.reduce(
    (sum, item) => sum + item.services.reduce((n, service) => n + service.challenges.length, 0),
    0,
  );
  const clearedServices = categories.reduce(
    (sum, item) => sum + item.services.filter((service) => service.cleared).length,
    0,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="hero-title">Modules</h1>
          <p className="max-w-[65ch] text-sm text-muted">
            Choose a learning domain, open a service or topic track, then pick a challenge to start
            its lesson and isolated lab.
          </p>
        </div>
        <div className="text-right">
          <div className="cond text-3xl font-bold leading-none">
            {clearedServices}
            <span className="text-lg text-muted">/{totalServices}</span>
          </div>
          <div className="mt-1 text-xs text-muted">Services cleared</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Pill tone="red">{categories.length} categories</Pill>
        <Pill tone="neutral">{totalServices} services</Pill>
        <Pill tone="neutral">{totalChallenges} challenges</Pill>
      </div>

      {hasError ? (
        <ErrorBox
          message={
            challengesQuery.error instanceof Error
              ? challengesQuery.error.message
              : "Failed to load challenges"
          }
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((item) => {
          const theme = categoryTheme(item.id);
          const serviceCount = item.services.length;
          const challengeCount = item.services.reduce(
            (sum, service) => sum + service.challenges.length,
            0,
          );
          const completed = item.services.filter((service) => service.cleared).length;
          const isWebCategory = item.id === "web";
          const topicCount = isWebCategory ? webTopics.length : item.topics.length;
          return (
            <article
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={`Open ${item.name} category`}
              onClick={() => navigate(`/challenges/categories/${item.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/challenges/categories/${item.id}`);
                }
              }}
              className="panel card-hover flex cursor-pointer flex-col overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
            >
              <div
                className="relative flex h-[120px] items-center justify-center overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 24%, ${theme.glow}, transparent 58%), linear-gradient(155deg, #162136 0%, #0a0f1a 82%)`,
                }}
              >
                <CategoryLogoBadge
                  categoryId={item.id}
                  size={64}
                  className="relative z-[1]"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="mb-2 text-[18px] font-semibold leading-snug">{item.name}</h2>
                <p className="mb-3 text-xs leading-relaxed text-muted">{item.description}</p>
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {isWebCategory ? (
                    <>
                      <span className="mono font-medium text-ink">{topicCount} topics</span>
                      <span>·</span>
                      <span>{webLabs} labs</span>
                    </>
                  ) : serviceCount > 0 ? (
                    <>
                      <span className="mono font-medium text-ink">{serviceCount} services</span>
                      <span>·</span>
                      <span>{challengeCount} challenges</span>
                      <span>·</span>
                      <span>{completed} cleared</span>
                    </>
                  ) : topicCount > 0 ? (
                    <>
                      <span className="mono font-medium text-ink">{topicCount} topics</span>
                      <span>·</span>
                      <span>Curriculum track</span>
                    </>
                  ) : (
                    <span>{challengesQuery.isSuccess ? "No content yet" : "Loading…"}</span>
                  )}
                </div>
                <button
                  className="mt-auto cond inline-flex items-center justify-center gap-1 rounded-[6px] bg-ok px-3 py-2 text-xs font-bold uppercase tracking-wide text-[#052014]"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigate(`/challenges/categories/${item.id}`);
                  }}
                >
                  <BookOpen size={12} />
                  Open Category
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
