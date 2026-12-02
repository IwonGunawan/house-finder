import type { ReactNode } from 'react';
import type { ApiIssue } from '@phf/shared-types';
import { AlertIcon } from './icons';

export const controlClass =
  'mt-1.5 block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:opacity-60';

const labelClass = 'block text-sm font-medium text-ink';
const hintClass = 'mt-1 text-xs leading-relaxed text-muted';

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

export function FormSection({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-[11px] font-semibold text-brand-ink">
          {step}
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function IssueList({ issues }: { issues: ApiIssue[] }) {
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {issues.map((issue, index) => (
        <li key={`${issue.path}-${index}`} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
          <span>
            {issue.path ? (
              <strong className="font-semibold">{issue.path}: </strong>
            ) : null}
            {issue.message}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function FormIssues({
  title,
  issues,
}: {
  title: string;
  issues: ApiIssue[];
}) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4 text-danger"
    >
      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <IssueList issues={issues} />
      </div>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4 text-sm text-danger"
    >
      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
