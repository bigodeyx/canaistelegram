import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

// Shown when a page's data could not be loaded (temporary failure).
export function RouteLoadError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">Não foi possível carregar esta página</h1>
      <p className="mt-2 text-muted-foreground">Tivemos uma falha temporária. Tente novamente em instantes.</p>
      <button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="mt-6 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        Tentar novamente
      </button>
    </div>
  );
}
