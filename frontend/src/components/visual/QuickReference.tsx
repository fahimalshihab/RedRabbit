import {
  OSI_INTERVIEW_QUESTIONS,
  OSI_LAYERS,
  OSI_MISCONCEPTIONS,
  OSI_MNEMONICS,
  OSI_REVISION_NOTES,
} from "../../data/osiLesson";

export default function QuickReference() {
  return (
    <div className="space-y-5">
      <section className="panel p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="section-title">OSI Quick Reference</h2>
            <p className="mt-0.5 text-xs text-muted">
              Compact revision table for the seven layers, data units, protocols, and security
              relevance.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-wide text-muted">
                <th className="pb-2 pr-3 font-semibold">Layer</th>
                <th className="pb-2 pr-3 font-semibold">Name</th>
                <th className="pb-2 pr-3 font-semibold">Main responsibility</th>
                <th className="pb-2 pr-3 font-semibold">Data unit</th>
                <th className="pb-2 pr-3 font-semibold">Protocols / technologies</th>
                <th className="pb-2 font-semibold">Security relevance</th>
              </tr>
            </thead>
            <tbody>
              {OSI_LAYERS.map((layer) => (
                <tr key={layer.number} className="border-b border-line/60 align-top last:border-0">
                  <td className="py-2.5 pr-3">
                    <span
                      className="mono inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold"
                      style={{
                        borderColor: `${layer.accent}66`,
                        backgroundColor: `${layer.accent}14`,
                        color: layer.accent,
                      }}
                    >
                      {layer.number}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-ink">{layer.name}</td>
                  <td className="py-2.5 pr-3 text-muted">{layer.tagline}</td>
                  <td className="py-2.5 pr-3">
                    <span className="mono whitespace-nowrap text-[10.5px] text-ink-soft">
                      {layer.dataUnit}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{layer.protocols.join(", ")}</td>
                  <td className="py-2.5 text-muted">{layer.securityRelevance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="section-title mb-3">Mnemonics</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {OSI_MNEMONICS.map((item) => (
            <div key={item.direction} className="rounded-lg border border-line bg-bg p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                {item.direction}
              </div>
              <div className="cond mt-1 text-[20px] font-bold leading-tight text-ink">
                {item.phrase}
              </div>
              <div className="mt-1 text-[11px] text-muted">{item.expansion}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="panel p-5">
          <h2 className="section-title mb-3">Common interview questions</h2>
          <div className="space-y-2">
            {OSI_INTERVIEW_QUESTIONS.map((item) => (
              <details
                key={item.q}
                className="group rounded-lg border border-line bg-bg px-3 py-2 text-xs"
              >
                <summary className="cursor-pointer list-none font-medium text-ink-soft marker:hidden">
                  <span className="mr-1.5 text-red">›</span>
                  {item.q}
                </summary>
                <p className="mt-2 border-t border-line/60 pt-2 leading-relaxed text-muted">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="section-title mb-3">Common beginner misconceptions</h2>
          <div className="space-y-2.5">
            {OSI_MISCONCEPTIONS.map((item) => (
              <div key={item.myth} className="rounded-lg border border-line bg-bg p-3 text-xs">
                <div className="font-semibold text-red">Myth: {item.myth}</div>
                <div className="mt-1 leading-relaxed text-muted">
                  <span className="font-medium text-ink-soft">Reality:</span> {item.reality}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel p-5">
        <h2 className="section-title mb-3">Short revision notes</h2>
        <ul className="grid grid-cols-1 gap-2 text-xs text-muted md:grid-cols-2">
          {OSI_REVISION_NOTES.map((note) => (
            <li key={note} className="flex items-start gap-2 rounded-lg border border-line bg-bg p-2.5">
              <span className="mt-1 h-1.5 w-1.5 flex-none rounded-full bg-red" />
              <span className="leading-relaxed">{note}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
