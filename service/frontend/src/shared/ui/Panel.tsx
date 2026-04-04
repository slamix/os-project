import type { PropsWithChildren } from 'react';

type PanelProps = PropsWithChildren<{
  title: string;
  actions?: React.ReactNode;
}>;

export function Panel({ title, actions, children }: PanelProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
