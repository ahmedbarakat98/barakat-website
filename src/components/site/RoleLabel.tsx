/**
 * The hero's job titles, shown as a label pinned on the map: a survey line
 * wipes each title in and out. Pure CSS, so it ships no JavaScript and works
 * the same in Arabic and English.
 */
export default function RoleLabel({ roles }: { roles: string[] }) {
  const step = 3; // seconds per title
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden className="role-pin" />
      <span className="sr-only">{roles.join(", ")}</span>
      <span aria-hidden className="grid text-2xl max-[359px]:text-lg font-semibold text-brand-ink md:text-3xl">
        {roles.map((role, i) => (
          <span
            key={role}
            className="role"
            style={{ animationDuration: `${roles.length * step}s`, animationDelay: `${i * step}s` }}
          >
            {role}
          </span>
        ))}
      </span>
    </div>
  );
}
