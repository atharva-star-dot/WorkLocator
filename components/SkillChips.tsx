export function SkillChips({
  skills,
  max = 5,
}: {
  skills: string[];
  max?: number;
}) {
  const visible = skills.slice(0, max);
  const extra = skills.length - visible.length;

  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
        >
          {skill}
        </span>
      ))}
      {extra > 0 ? (
        <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-brand-teal">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}
