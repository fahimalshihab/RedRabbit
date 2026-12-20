import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { EmptyState, Pill } from "../components/ui";
import { CTF_CATEGORIES } from "../data/ctfCategories";

export default function CTFCategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const category = CTF_CATEGORIES.find((item) => item.slug === categoryId);

  if (!category) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Link to="/ctf" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            CTF
          </Link>
        </div>
        <EmptyState
          title="CTF category not found"
          hint="Choose one of the CTF categories from the CTF hub."
          action={
            <Link to="/ctf" className="btn btn-primary no-underline">
              Back to CTF
            </Link>
          }
        />
      </div>
    );
  }

  const Icon = category.icon;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <Link to="/ctf" className="text-muted no-underline hover:text-ink">
              CTF
            </Link>
            <span className="opacity-50">/</span>
            <span>{category.name}</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            {category.logoSrc ? (
              <img
                src={category.logoSrc}
                alt=""
                className="h-9 w-9 flex-none rounded-lg border border-line bg-bg object-contain"
              />
            ) : (
              <Icon size={22} className="text-red" />
            )}
            {category.name}
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">{category.description}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">CTF category</Pill>
            <Pill tone={category.status === "practice" ? "ok" : "neutral"}>
              {category.status === "practice" ? "Challenges available" : "Challenges planned"}
            </Pill>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ctf" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            CTF
          </Link>
        </div>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="section-title">Challenges</h2>
          <p className="mt-0.5 text-xs text-muted">
            Challenges belonging to this standalone CTF category appear here. CTF categories are
            separate from the learning Modules and Labs.
          </p>
        </div>

        <EmptyState
          title={`No ${category.name} CTF challenges yet`}
          hint="This is a separate CTF category. Challenges added here will be listed inside this category without linking to existing learning modules or labs."
          action={
            <Link to="/ctf" className="btn btn-primary no-underline">
              Back to CTF
            </Link>
          }
        />
      </section>
    </div>
  );
}
