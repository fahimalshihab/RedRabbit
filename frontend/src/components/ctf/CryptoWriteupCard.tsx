import { Link } from "react-router-dom";
import { ArrowRight, FileText } from "lucide-react";
import type { CryptoWriteupEntry } from "../../data/cryptoWriteups";
import { Pill } from "../ui";

export default function CryptoWriteupCard({
  entry,
  showCtf = true,
}: {
  entry: CryptoWriteupEntry;
  showCtf?: boolean;
}) {
  return (
    <Link
      to={`/ctf/categories/cryptography/writeups/entry/${encodeURIComponent(entry.id)}`}
      className="panel card-hover group flex flex-col p-3.5 text-ink no-underline"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="text-[13px] font-semibold leading-snug text-ink transition group-hover:text-red">
          {entry.title}
        </h3>
        <ArrowRight
          size={13}
          className="mt-0.5 flex-none text-muted transition group-hover:translate-x-0.5 group-hover:text-red"
        />
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {showCtf && entry.ctf ? <Pill tone="blue">{entry.ctf}</Pill> : null}
        {entry.category ? <Pill tone="neutral">{entry.category}</Pill> : null}
        {entry.points !== null ? <Pill tone="red">{entry.points} pts</Pill> : null}
        {entry.files?.length ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-muted">
            <FileText size={10} />
            {entry.files.length} file{entry.files.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
      <p className="line-clamp-3 text-[11px] leading-relaxed text-muted">
        {entry.summary || entry.subtitle || "Open this entry to read the write-up."}
      </p>
      <div className="mt-auto pt-2.5 text-[10.5px] text-red">
        <span className="inline-flex items-center gap-1">
          Read write-up
          <ArrowRight size={10} />
        </span>
      </div>
    </Link>
  );
}
