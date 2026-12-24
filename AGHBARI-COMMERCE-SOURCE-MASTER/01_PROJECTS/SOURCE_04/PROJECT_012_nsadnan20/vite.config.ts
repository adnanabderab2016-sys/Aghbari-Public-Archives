// The locked Lovable wrapper supplies TanStack Start, React, Tailwind, path aliases,
// Nitro/Cloudflare output, and preview integration. Avoid duplicate plugins.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Use the shared server wrapper for consistent, actionable SSR error reporting.
  tanstackStart: {
    server: { entry: "server" },
  },
  // Expose the Supabase connection under the names the generated client expects.
  // The Lovable wrapper provides SUPABASE_URL / SUPABASE_ANON_KEY; client.ts reads
  // VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Static replacement keeps the
  // values build-time only and avoids leaking anything beyond the public anon key.
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(process.env.SUPABASE_URL ?? ""),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
      process.env.SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
    ),
  },
});
