export default function SecurityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl">
          Security posture
        </h2>
        <p className="text-sm text-[var(--muted)]">
          Production controls enabled in this build.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[
          {
            title: "Role-based access",
            text: "ADMIN, EXAMINER, and CENTER roles enforced in middleware and APIs.",
          },
          {
            title: "Time-locked release",
            text: "Papers stay sealed until releaseAt. Cron + center polling unlock them.",
          },
          {
            title: "Audit trail",
            text: "Creates, extractions, schedules, and downloads are logged in MongoDB.",
          },
          {
            title: "PDF integrity",
            text: "SHA-256 checksums are attached to every generated and downloaded paper.",
          },
          {
            title: "Rate limiting",
            text: "Sensitive endpoints throttle abusive traffic per client key.",
          },
          {
            title: "Hardened responses",
            text: "no-store downloads, nosniff, frame denial, and signed sessions.",
          },
        ].map((item) => (
          <div key={item.title} className="surface p-5">
            <h3 className="font-[family-name:var(--font-display)] text-lg text-[var(--ink)]">
              {item.title}
            </h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
