import { useState } from "react";
import { PROTOCOL_MAPPINGS, OSI_LAYER_BY_NUMBER } from "../../data/osiLesson";
import { Pill } from "../ui";

export default function ProtocolMapping({
  onSelectLayer,
}: {
  onSelectLayer: (layerNumber: number) => void;
}) {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const selected = PROTOCOL_MAPPINGS.find((item) => item.name === selectedName) ?? null;

  return (
    <section className="panel p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="section-title">Protocols & Technologies</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Select a protocol or technology to see its commonly associated OSI layer.
          </p>
        </div>
        {selected ? (
          <Pill tone="red">
            {selected.name} → Layer {selected.layer} · {OSI_LAYER_BY_NUMBER[selected.layer as 7 | 6 | 5 | 4 | 3 | 2 | 1]?.name}
          </Pill>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PROTOCOL_MAPPINGS.map((item) => (
          <button
            key={item.name}
            type="button"
            className={`rounded-md border px-2 py-1 text-[11px] transition ${
              selectedName === item.name
                ? "border-red bg-reddim/70 text-ink"
                : "border-line bg-bg text-muted hover:border-red/40 hover:text-ink"
            }`}
            onClick={() => {
              setSelectedName(item.name);
              onSelectLayer(item.layer);
            }}
          >
            <span className="mono">{item.name}</span>
            <span className="ml-1.5 text-[10px] text-muted">L{item.layer}</span>
          </button>
        ))}
      </div>
      {selected ? (
        <div className="mt-3 rounded-lg border border-line bg-bg px-3 py-2 text-[11.5px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">
            {selected.name} — Layer {selected.layer} ({OSI_LAYER_BY_NUMBER[selected.layer as 7 | 6 | 5 | 4 | 3 | 2 | 1]?.name})
          </span>
          : {selected.note}
        </div>
      ) : null}
    </section>
  );
}
