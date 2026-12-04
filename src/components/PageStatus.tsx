import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function PageStatus({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-card px-5 py-8 sm:px-8">
      <Icon className="mb-4 size-6 text-primary" aria-hidden="true" />
      <p className="text-lg font-medium">{title}</p>
      <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PaperSkeletons({ label }: { label: string }) {
  return (
    <>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div aria-hidden="true" className="divide-y rounded-lg border bg-card">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-3 px-5 py-6 sm:px-7">
            <div className="h-5 w-4/5 max-w-lg rounded bg-muted" />
            <div className="h-4 w-1/2 max-w-64 rounded bg-muted" />
            <div className="h-3 w-2/3 max-w-80 rounded bg-muted" />
          </div>
        ))}
      </div>
    </>
  );
}

export function InlineError({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card px-4 py-2 text-sm">
      <p role="alert" className="text-destructive">
        {children}
      </p>
      {action}
    </div>
  );
}
