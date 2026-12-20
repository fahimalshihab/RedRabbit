import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, ShieldAlert } from "lucide-react";
import {
  OSI_ATTACKS,
  OSI_LAYERS,
  OSI_LAYER_BY_NUMBER,
  type OsiAttack,
  type OsiLayerNumber,
} from "../../data/osiLesson";
import { Pill } from "../ui";

function wrapText(text: string, maxChars = 20): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) current = word;
    else if (`${current} ${word}`.length <= maxChars) current = `${current} ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function AttackFlow({ attack }: { attack: OsiAttack }) {
  const count = attack.flow.length;
  const boxW = 200;
  const gap = 42;
  const width = Math.max(360, count * boxW + (count - 1) * gap + 24);
  const accent = OSI_LAYER_BY_NUMBER[attack.layerNumber].accent;
  return (
    <svg
      viewBox={`0 0 ${width} 118`}
      role="img"
      aria-label={`Attack flow for ${attack.name}`}
      className="h-auto w-full"
    >
      <defs>
        <marker id="attack-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill={accent} />
        </marker>
      </defs>
      {attack.flow.map((stage, index) => {
        const x = 12 + index * (boxW + gap);
        const lines = wrapText(stage);
        const isLast = index === attack.flow.length - 1;
        return (
          <g key={stage}>
            <rect
              x={x}
              y="24"
              width={boxW}
              height="66"
              rx="10"
              fill={isLast ? `${accent}14` : "#161d27"}
              stroke={isLast ? accent : "#3a4657"}
              strokeWidth="1.3"
            />
            <text
              x={x + 14}
              y="40"
              fill="#8995a5"
              fontSize="9.5"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {String(index + 1).padStart(2, "0")}
            </text>
            {lines.map((line, lineIndex) => (
              <text
                key={line}
                x={x + boxW / 2}
                y={60 + lineIndex * 14 - (lines.length - 1) * 7}
                textAnchor="middle"
                fill="#e6edf3"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="Inter, system-ui, sans-serif"
              >
                {line}
              </text>
            ))}
            {index < attack.flow.length - 1 ? (
              <line
                x1={x + boxW + 4}
                y1="57"
                x2={x + boxW + gap - 6}
                y2="57"
                stroke={accent}
                strokeWidth="1.8"
                markerEnd="url(#attack-arrow)"
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export default function AttackMapping({
  viewedAttacks,
  onAttackViewed,
  initialAttackId,
}: {
  viewedAttacks: string[];
  onAttackViewed: (attackId: string) => void;
  initialAttackId?: string;
}) {
  const [selectedId, setSelectedId] = useState(
    initialAttackId && OSI_ATTACKS.some((attack) => attack.id === initialAttackId)
      ? initialAttackId
      : OSI_ATTACKS[0].id,
  );
  const onAttackViewedRef = useRef(onAttackViewed);
  onAttackViewedRef.current = onAttackViewed;

  useEffect(() => {
    if (initialAttackId && OSI_ATTACKS.some((attack) => attack.id === initialAttackId)) {
      setSelectedId(initialAttackId);
    }
  }, [initialAttackId]);

  useEffect(() => {
    onAttackViewedRef.current(selectedId);
  }, [selectedId]);

  const attack = OSI_ATTACKS.find((item) => item.id === selectedId) ?? OSI_ATTACKS[0];
  const layer = OSI_LAYER_BY_NUMBER[attack.layerNumber];

  return (
    <div className="space-y-4">
      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Pill tone="red">Attack mapping</Pill>
              <span className="text-[10.5px] uppercase tracking-wide text-muted">
                Educational visualization only
              </span>
            </div>
            <h2 className="section-title">How Attackers Target the OSI Layers</h2>
            <p className="mt-1 max-w-[75ch] text-xs leading-relaxed text-muted">
              Select an attack to see which OSI layer it targets, how it works in beginner-friendly
              and technical terms, a simple attack flow, defensive measures, and a related RedRabbit
              learning module. No real targets or attack functionality are included.
            </p>
          </div>
          <Pill tone="neutral">
            {viewedAttacks.length}/{OSI_ATTACKS.length} attacks viewed
          </Pill>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[330px_1fr]">
        <aside className="panel space-y-3 p-4">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
            Attacks by OSI layer
          </div>
          <div className="space-y-2">
            {OSI_LAYERS.map((osiLayer) => {
              const attacks = OSI_ATTACKS.filter((item) => item.layerNumber === osiLayer.number);
              const activeLayer = osiLayer.number === attack.layerNumber;
              return (
                <div
                  key={osiLayer.number}
                  className={`rounded-lg border px-2.5 py-2 transition ${
                    activeLayer ? "border-red/50 bg-red/[0.05]" : "border-line bg-bg"
                  }`}
                  style={{ borderLeftWidth: "3px", borderLeftColor: osiLayer.accent }}
                >
                  <div className="mb-1.5 flex items-center gap-2">
                    <span
                      className="mono flex h-5 w-5 items-center justify-center rounded text-[9.5px]"
                      style={{
                        backgroundColor: `${osiLayer.accent}22`,
                        color: osiLayer.accent,
                      }}
                    >
                      {osiLayer.number}
                    </span>
                    <span className="text-[11.5px] font-semibold text-ink">{osiLayer.name}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {attacks.map((item) => {
                      const selected = item.id === attack.id;
                      const viewed = viewedAttacks.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-left text-[10.5px] transition ${
                            selected
                              ? "border-red bg-reddim/70 text-ink"
                              : "border-line bg-panel text-muted hover:border-red/40 hover:text-ink"
                          }`}
                          onClick={() => setSelectedId(item.id)}
                          title={item.short}
                        >
                          {item.name}
                          {viewed ? (
                            <CheckCircle2 size={10} className="flex-none text-ok" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Pill tone="red">
                  Layer {layer.number} · {layer.name}
                </Pill>
                <span className="text-[10.5px] text-muted">{attack.short}</span>
              </div>
              <h3 className="cond text-[26px] font-bold leading-none text-ink">{attack.name}</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-bg p-3">
              <h4 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Beginner explanation
              </h4>
              <p className="text-[12.5px] leading-relaxed text-ink-soft">{attack.explanation}</p>
            </div>
            <div className="rounded-lg border border-line bg-bg p-3">
              <h4 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                What happens technically
              </h4>
              <p className="text-[12px] leading-relaxed text-muted">{attack.technical}</p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Simple attack flow
            </h4>
            <div className="rounded-xl border border-line bg-bg p-3">
              <AttackFlow attack={attack} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-ok/30 bg-okdim/25 p-3">
              <h4 className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ok">
                <ShieldAlert size={12} />
                Defensive measures
              </h4>
              <ul className="space-y-1 text-[11.5px] text-muted">
                {attack.defenses.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <CheckCircle2 size={11} className="mt-0.5 flex-none text-ok" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-line bg-bg p-3">
              <h4 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Related RedRabbit learning
              </h4>
              {attack.module ? (
                <Link
                  to={attack.module.href}
                  className="btn btn-sm w-full no-underline"
                >
                  {attack.module.label}
                  <ArrowUpRight size={12} />
                </Link>
              ) : (
                <p className="text-[11px] text-muted">No linked module yet.</p>
              )}
              <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                Links open the existing RedRabbit learning domain or Web topic page.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-blue/30 bg-blue-dim/30 px-3 py-2 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-blue">Educational use only.</span> This view explains
            how attacks map to layers and how defenders mitigate them. It does not provide
            executable attack tooling or target instructions.
          </div>
        </section>
      </div>
    </div>
  );
}
