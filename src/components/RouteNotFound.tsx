import type { ReactNode } from "react";

// Shown when the requested record does not exist; the route answers 404.
export function RouteNotFound({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      {children}
    </div>
  );
}
