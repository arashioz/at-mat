'use client';

import { useEffect, useRef } from 'react';
import { AuthForm } from './auth-form';
import { KitchenIcon } from './kitchen-icons';
import type { Member } from './types';
import './kitchen.css';

export function MemberAuthDialog({ label, onClose, onSuccess }: {
  label: string;
  onClose: () => void;
  onSuccess: (member: Member) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, []);
  return (
    <dialog ref={dialog} className="k-dialog k-member-dialog" aria-label={label} onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <button className="k-icon-button k-dialog__close" aria-label="بستن" type="button" onClick={() => dialog.current?.close()}>
        <KitchenIcon name="close" />
      </button>
      <AuthForm dialogTitle={label} onSuccess={member => { dialog.current?.close(); onSuccess(member); }} />
    </dialog>
  );
}
