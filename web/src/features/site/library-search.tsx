import { NavIcon } from './nav-icons';

export function LibrarySearch({ label, placeholder, value, onChange }: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="at-search-control at-library-search">
      <NavIcon name="search" />
      <span className="sr-only">{label}</span>
      <input type="search" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}
