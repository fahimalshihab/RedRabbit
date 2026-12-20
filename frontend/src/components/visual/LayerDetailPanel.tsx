import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { ATTACK_BY_ID, type OsiLayer } from "../../data/osiLesson";
import { Pill } from "../ui";

export default function LayerDetailPanel({
  layer,
  onOpenAttack,
}: {
  layer: OsiLayer;
  onOpenAttack?: (attackId: string) => void;
}) {
  return (
    <section className="panel flex flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Pill tone="red">Layer {layer.number}</Pill>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: layer.accent }}
            />
            <span className="text-[10.5px] uppercase tracking-wide text-muted">
              OSI layer detail
            </span>
          </div>
          <h2 className="cond text-[28px] font-bold leading-none text-ink">{layer.name}</h2>
          <p className="mt-1 text-xs text-muted">{layer.tagline}</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
            Data unit
          </div>
          <div className="mt-1">
            <Pill tone="neutral">{layer.dataUnit}</Pill>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <h3 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
            Simple explanation
          </h3>
          <p className="text-[13px] leading-relaxed text-ink-soft">{layer.simpleExplanation}</p>
        </div>

        <div>
          <h3 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
            Technical explanation
          </h3>
          <p className="text-[12px] leading-relaxed text-muted">{layer.technicalExplanation}</p>
        </div>

        {layer.accuracyNote ? (
          <div className="flex items-start gap-2 rounded-lg border border-blue/30 bg-blue-dim/40 p-3 text-[11.5px] leading-relaxed text-ink-soft">
            <Info size={14} className="mt-0.5 flex-none text-blue" />
            <span>{layer.accuracyNote}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <h3 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Primary responsibilities
            </h3>
            <ul className="space-y-1 text-[11.5px] text-muted">
              {layer.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <CheckCircle2 size={11} className="mt-0.5 flex-none text-ok" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Protocols / technologies
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {layer.protocols.map((protocol) => (
                <span
                  key={protocol}
                  className="mono rounded-md border border-line bg-bg px-2 py-0.5 text-[10.5px] text-ink-soft"
                >
                  {protocol}
                </span>
              ))}
            </div>
            <h3 className="mb-1.5 mt-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Hardware / software
            </h3>
            <ul className="space-y-1 text-[11.5px] text-muted">
              {layer.hardwareSoftware.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-bg p-3">
          <h3 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
            Real-world example
          </h3>
          <p className="text-[12px] leading-relaxed text-ink-soft">{layer.realWorldExample}</p>
        </div>

        <div className="rounded-lg border border-red/30 bg-red/[0.04] p-3">
          <div className="mb-1 flex items-center gap-1.5">
            <ShieldAlert size={13} className="text-red" />
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-red">
              Security relevance
            </h3>
          </div>
          <p className="text-[12px] leading-relaxed text-muted">{layer.securityRelevance}</p>
          {layer.attacks.length ? (
            <div className="mt-2.5">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                Common attacks / weaknesses
              </div>
              <div className="flex flex-wrap gap-1.5">
                {layer.attacks.map((attackId) => {
                  const attack = ATTACK_BY_ID[attackId];
                  if (!attack) return null;
                  return onOpenAttack ? (
                    <button
                      key={attackId}
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2 py-1 text-left text-[11px] text-ink-soft transition hover:border-red/50 hover:text-red"
                      onClick={() => onOpenAttack(attackId)}
                      title={attack.short}
                    >
                      <AlertTriangle size={10} className="text-amber" />
                      {attack.name}
                    </button>
                  ) : (
                    <span
                      key={attackId}
                      className="rounded-md border border-line bg-panel px-2 py-1 text-[11px] text-ink-soft"
                    >
                      {attack.name}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
