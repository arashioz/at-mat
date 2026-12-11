import Link from 'next/link';
import { forwardRef, type ComponentProps, type ComponentPropsWithoutRef } from 'react';
import { AdminIcon } from './AdminIcon';

const createClass = 'admin-create';

export const AdminCreateButton = forwardRef<HTMLButtonElement, Omit<ComponentPropsWithoutRef<'button'>, 'children'> & { label: string }>(
  function AdminCreateButton({ label, className, ...props }, ref) {
    return <button {...props} ref={ref} type="button" className={className ? `${createClass} ${className}` : createClass} aria-label={label} title={label}>
      <AdminIcon name="plus" size={21} />
    </button>;
  },
);

export function AdminCreateLink({ label, ...props }: Omit<ComponentProps<typeof Link>, 'children' | 'className'> & { label: string }) {
  return <Link {...props} className={createClass} aria-label={label} title={label}><AdminIcon name="plus" size={21} /></Link>;
}
