// Admin pages show private data, so none of them is ever kept in a cache.
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return children;
}
