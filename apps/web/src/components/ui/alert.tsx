import type { ReactNode } from 'react';
import { AlertIcon } from './icons';

export function Alert({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4 text-sm text-danger"
    >
      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        <div className="mt-1 text-danger/80">{children}</div>
      </div>
    </div>
  );
}
