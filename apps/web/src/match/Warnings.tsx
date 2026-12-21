/** The screen's warning banners, one above another in a single place, so two at once never cover each other. */
export function Warnings({ items }: { items: (string | null | false | undefined)[] }) {
  const shown = items.filter((w): w is string => !!w);
  if (!shown.length) return null;
  return (
    <div className="save-warnings">
      {shown.map((w) => (
        <div key={w} className="save-warning">
          {w}
        </div>
      ))}
    </div>
  );
}
