import { Link } from "react-router-dom";
import { ArrowRight, FileText, Trophy } from "lucide-react";
import type { CryptoHackChallenge } from "../../data/cryptohack";
import { formatCryptoNumber } from "../../data/cryptohack";
import { Pill } from "../ui";

export default function CryptoHackChallengeCard({
  challenge,
  showFiles = true,
}: {
  challenge: CryptoHackChallenge;
  showFiles?: boolean;
}) {
  return (
    <Link
      to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(challenge.id)}`}
      className="panel card-hover group flex flex-col p-3.5 text-ink no-underline"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="text-[13px] font-semibold leading-snug text-ink transition group-hover:text-red">
          {challenge.title}
        </h3>
        <ArrowRight
          size={13}
          className="mt-0.5 flex-none text-muted transition group-hover:translate-x-0.5 group-hover:text-red"
        />
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {challenge.points !== null ? (
          <Pill tone="red">{challenge.points} pts</Pill>
        ) : (
          <Pill tone="neutral">Archive</Pill>
        )}
        {challenge.solves !== null ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-muted">
            <Trophy size={10} />
            {formatCryptoNumber(challenge.solves)} solves
          </span>
        ) : null}
        {challenge.solutions ? (
          <span className="text-[10px] text-muted">
            · {formatCryptoNumber(challenge.solutions)} solutions
          </span>
        ) : null}
        {showFiles && challenge.files?.length ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-muted">
            <FileText size={10} />
            {challenge.files.length} file{challenge.files.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
      <p className="line-clamp-3 text-[11px] leading-relaxed text-muted">
        {challenge.summary || "Open this challenge for details."}
      </p>
      <div className="mt-auto pt-2.5 text-[10.5px] text-muted">
        <span className="inline-flex items-center gap-1 text-red">
          Read challenge
          <ArrowRight size={10} />
        </span>
      </div>
    </Link>
  );
}
