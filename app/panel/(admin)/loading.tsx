export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="h-10 w-72 animate-pulse rounded-xl bg-sand" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-sand" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-sand" />
    </div>
  );
}
