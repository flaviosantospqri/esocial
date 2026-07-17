export function ErrorState({ message }: { message: string }) {
  return (
    <div className="card state-card error">
      <h3>Falha ao carregar</h3>
      <p>{message}</p>
    </div>
  );
}
