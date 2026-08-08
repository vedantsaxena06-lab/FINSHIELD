const VERDICT_STYLES = {
  Safe: { color: "text-safe", ring: "#4ADE80", bg: "bg-safe/10", border: "border-safe/40" },
  "Caution Advised": { color: "text-caution", ring: "#F5B144", bg: "bg-caution/10", border: "border-caution/40" },
  "High Risk": { color: "text-caution", ring: "#F5B144", bg: "bg-caution/10", border: "border-caution/40" },
  Fraudulent: { color: "text-alert", ring: "#FF5C5C", bg: "bg-alert/10", border: "border-alert/40" }
};

export default function Result({ pipeline, quizResult }) {
  const { riskAssessment, fomoAnalysis, evidenceRetrieval } = pipeline;
  const style = VERDICT_STYLES[riskAssessment.verdict] || VERDICT_STYLES.Safe;
  const score = riskAssessment.riskScore;

  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference * (1 - score / 100);

  return (
    <div className="rounded-2xl border border-seam bg-hull/70 backdrop-blur p-6 md:p-7 h-fit sticky top-6">
      <p className="font-mono text-[11px] tracking-widest text-mist uppercase mb-5">Result</p>

      <div className="flex flex-col items-center">
        <div className="relative w-36 h-36">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#161F35" strokeWidth="9" />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={style.ring}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.4,0,0.2,1)" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-semibold text-chalk">{score}</span>
            <span className="text-[10px] font-mono text-mist uppercase tracking-wide">Risk / 100</span>
          </div>
        </div>

        <span
          className={`mt-4 inline-flex items-center gap-2 rounded-full border ${style.border} ${style.bg} ${style.color} px-4 py-1.5 text-sm font-display font-semibold`}
        >
          {riskAssessment.verdict}
        </span>
      </div>

      <div className="h-px bg-seam my-6" />

      <div className="space-y-4">
        <MetricRow label="FOMO Index" value={`${fomoAnalysis.fomoIndex}/100`} />
        <MetricRow label="Flagged entities" value={evidenceRetrieval.flaggedEntities.length} />
        <MetricRow label="Guideline matches" value={evidenceRetrieval.matchedGuidelines.length} />
        <MetricRow label="Verified entities" value={evidenceRetrieval.verifiedEntities.length} />
      </div>

      <div className="h-px bg-seam my-6" />

      <div>
        <h4 className="font-display text-sm font-semibold text-chalk mb-2.5">Why this verdict</h4>
        <ul className="space-y-2">
          {riskAssessment.reasons.map((reason, i) => (
            <li key={i} className="flex gap-2 text-[13px] text-mist leading-relaxed">
              <span className={`mt-1.5 w-1 h-1 rounded-full shrink-0 ${style.color.replace("text-", "bg-")}`} />
              {reason}
            </li>
          ))}
        </ul>
      </div>

      {evidenceRetrieval.matchedGuidelines.length > 0 && (
        <div className="mt-6">
          <h4 className="font-display text-sm font-semibold text-chalk mb-2.5">Regulatory basis</h4>
          <div className="space-y-2">
            {evidenceRetrieval.matchedGuidelines.map((g) => (
              <div key={g.id} className="rounded-lg border border-seam bg-plate/40 px-3 py-2.5">
                <p className="text-[12px] font-mono text-signal mb-0.5">{g.id}</p>
                <p className="text-[13px] text-chalk font-medium">{g.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {quizResult && (
        <div className="mt-6 rounded-lg border border-seam bg-plate/40 px-3.5 py-3">
          <p className="text-[13px] text-chalk font-medium">
            Knowledge check: {quizResult.correctCount}/{quizResult.total} correct
          </p>
          <p className="text-[12px] text-mist mt-1">
            Verdict shown above is independent of quiz performance — it reflects the content itself.
          </p>
        </div>
      )}
    </div>
  );
}

function MetricRow({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-mist">{label}</span>
      <span className="font-mono text-chalk">{value}</span>
    </div>
  );
}
