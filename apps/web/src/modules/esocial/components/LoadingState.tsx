export function LoadingState({ label = 'Carregando dados do eSocial...' }: { label?: string }) {
  return (
    <div className="card state-card">
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}
