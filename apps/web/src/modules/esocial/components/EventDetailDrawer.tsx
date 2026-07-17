import { EventDetail, actionLabels, ESocialAction } from '../types/esocial';
import { ActionMenu } from './ActionMenu';
import { StatusBadge } from './StatusBadge';

interface EventDetailDrawerProps {
  event: EventDetail | null;
  open: boolean;
  onClose: () => void;
  onAction: (action: ESocialAction) => void;
  onViewXml: () => void;
}

export function EventDetailDrawer(props: EventDetailDrawerProps) {
  const { event, open, onClose, onAction, onViewXml } = props;

  if (!open || !event) {
    return null;
  }

  const extraActions = event.availableActions.filter((action) => action !== 'VIEW_XML');

  return (
    <div className="drawer-backdrop">
      <aside className="drawer">
        <div className="drawer-header">
          <div>
            <small>{event.eventType}</small>
            <h2>{event.companyName}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            x
          </button>
        </div>
        <div className="drawer-section">
          <div className="detail-grid">
            <div>
              <span className="detail-label">Colaborador</span>
              <strong>{event.workerName ?? 'Nao informado'}</strong>
            </div>
            <div>
              <span className="detail-label">Matricula</span>
              <strong>{event.workerRegistration ?? '--'}</strong>
            </div>
            <div>
              <span className="detail-label">Origem</span>
              <strong>{event.sourceType}</strong>
            </div>
            <div>
              <span className="detail-label">Status</span>
              <StatusBadge status={event.status} />
            </div>
            <div>
              <span className="detail-label">Protocolo</span>
              <strong>{event.protocol ?? '--'}</strong>
            </div>
            <div>
              <span className="detail-label">Recibo</span>
              <strong>{event.receipt ?? '--'}</strong>
            </div>
          </div>
          <div className="drawer-actions">
            <button type="button" className="outline-button" onClick={onViewXml}>
              Visualizar arquivo
            </button>
            {extraActions.length ? (
              <ActionMenu
                actions={extraActions}
                onSelect={onAction}
              />
            ) : null}
          </div>
        </div>
        <div className="drawer-section">
          <h3>Payload interno</h3>
          <pre className="code-block">{JSON.stringify(event.payload, null, 2)}</pre>
        </div>
        <div className="drawer-section">
          <h3>Historico</h3>
          <div className="timeline">
            {event.history.map((item) => (
              <div className="timeline-item" key={item.id}>
                <div className="timeline-dot" />
                <div>
                  <strong>{actionLabels[item.action as ESocialAction] ?? item.action}</strong>
                  <p>{item.message}</p>
                  <small>{new Date(item.createdAt).toLocaleString('pt-BR')}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="drawer-section">
          <h3>Tentativas</h3>
          <div className="list-stack">
            {event.attempts.map((attempt) => (
              <div className="subcard" key={attempt.id}>
                <StatusBadge status={attempt.resultStatus} />
                <p>{attempt.message}</p>
                <small>{new Date(attempt.attemptedAt).toLocaleString('pt-BR')}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="drawer-section">
          <h3>Versoes</h3>
          <div className="list-stack">
            {event.versions.map((version) => (
              <div className="subcard" key={version.id}>
                <strong>Versao {version.versionNumber}</strong>
                <p>Criada por {version.createdBy}</p>
                <small>{new Date(version.createdAt).toLocaleString('pt-BR')}</small>
              </div>
            ))}
          </div>
        </div>
        {event.errorMessage ? (
          <div className="drawer-section">
            <h3>Mensagem de erro</h3>
            <p>{event.errorMessage}</p>
          </div>
        ) : null}
        <div className="drawer-section">
          <h3>Empregador e trabalhador</h3>
          <pre className="code-block">{JSON.stringify({
            employerSnapshot: event.employerSnapshot,
            workerSnapshot: event.workerSnapshot,
          }, null, 2)}</pre>
        </div>
      </aside>
    </div>
  );
}
