'use client';

export function LibraryFilters({ label, allLabel, options, value, onChange }: {
  label: string;
  allLabel: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="at-filter-row" role="group" aria-label={label} onFocus={({ target }) => {
      if (target.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }}>
      {[{ value: '', label: allLabel }, ...options].map(option => (
        <button key={option.value} className="at-pill" type="button" aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}
