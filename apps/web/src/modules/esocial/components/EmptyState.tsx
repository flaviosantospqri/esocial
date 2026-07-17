export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="card state-card">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
