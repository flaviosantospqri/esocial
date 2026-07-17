import { useDeferredValue, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { DetailedTable } from '../components/DetailedTable';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { GroupedTable } from '../components/GroupedTable';
import { LoadingState } from '../components/LoadingState';
import { XmlModal } from '../components/XmlModal';
import { useAsyncData } from '../hooks/useAsyncData';
import { esocialApi } from '../services/esocial-api';
import { ESocialAction, EventResponsePayload, EventXmlResponse, PaginatedEventsResponse, eventTypeDescriptions } from '../types/esocial';

export function EventTypePage() {
  const { eventType = 'S-2240' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [xmlOpen, setXmlOpen] = useState(false);
  const [xmlState, setXmlState] = useState<EventXmlResponse & EventResponsePayload>({ eventId: '' });
  const [refreshKey, setRefreshKey] = useState(0);

  const view = searchParams.get('view') ?? 'companies';
  const companyExternalId = searchParams.get('companyExternalId') ?? '';
  const status = searchParams.get('status') ?? '';
  const statusBucket = searchParams.get('statusBucket') ?? '';
  const startDate = searchParams.get('startDate') ?? '2026-06-01';
  const endDate = searchParams.get('endDate') ?? '2026-06-30';
  const page = Number(searchParams.get('page') ?? '1');
  const workerSearch = searchParams.get('workerSearch') ?? '';
  const deferredWorkerSearch = useDeferredValue(workerSearch);
  const showingWorkers = view === 'workers';
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const sharedQuery = useMemo(() => {
    const params = new URLSearchParams();
    params.set('eventType', eventType);
    if (companyExternalId) params.set('companyExternalId', companyExternalId);
    if (status) params.set('status', status);
    if (statusBucket) params.set('statusBucket', statusBucket);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    return `?${params.toString()}`;
  }, [companyExternalId, endDate, eventType, startDate, status, statusBucket]);

  const listQuery = useMemo(() => {
    const params = new URLSearchParams(sharedQuery.slice(1));
    params.set('page', String(page));
    params.set('limit', '8');
    params.set('sort', 'createdAt:desc');
    if (deferredWorkerSearch) params.set('workerSearch', deferredWorkerSearch);
    return `?${params.toString()}`;
  }, [deferredWorkerSearch, page, sharedQuery]);

  const companiesState = useAsyncData(() => esocialApi.getCompanies(), []);
  const groupedState = useAsyncData(
    () => (showingWorkers ? Promise.resolve(null) : esocialApi.getGroupedByCompany(sharedQuery)),
    [refreshKey, sharedQuery, showingWorkers],
  );
  const eventsState = useAsyncData<PaginatedEventsResponse | null>(
    () => (showingWorkers ? esocialApi.getEvents(listQuery) : Promise.resolve(null)),
    [listQuery, refreshKey],
  );

  const updateQuery = (field: string, value: string, resetFields: string[] = []) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(field, value);
    } else {
      next.delete(field);
    }
    for (const resetField of resetFields) {
      next.delete(resetField);
    }
    if (field !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const openXml = async (eventId: string) => {
    const [xmlPayload, responsePayload] = await Promise.all([
      esocialApi.getXml(eventId),
      esocialApi.getResponse(eventId),
    ]);
    setXmlState({
      ...xmlPayload,
      ...responsePayload,
    });
    setXmlOpen(true);
  };

  const openCompanyWorkers = (nextCompanyExternalId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('companyExternalId', nextCompanyExternalId);
    next.set('view', 'workers');
    next.set('page', '1');
    setSearchParams(next);
  };

  const goBackToCompanies = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('companyExternalId');
    next.delete('workerSearch');
    next.delete('page');
    next.delete('view');
    setSearchParams(next);
  };

  const executeAction = async (eventId: string, action: ESocialAction) => {
    if (action === 'VIEW_XML') {
      await openXml(eventId);
      return;
    }

    if (action === 'RECTIFY') {
      const detail = await esocialApi.getEventById(eventId);
      await esocialApi.rectifyEvent(eventId, detail.payload);
    }

    if (action === 'DELETE_S3000') {
      await esocialApi.deleteEvent(eventId);
    }

    if (action === 'RETRY') {
      await esocialApi.retryEvent(eventId);
    }

    setRefreshKey((value) => value + 1);
  };

  return (
    <AppShell
      breadcrumb="Breadcrumb"
      title={(
        <span className="title-with-back">
          <button type="button" className="title-back-button" onClick={() => navigate('/esocial')} aria-label="Voltar">
            &larr;
          </button>
          <span>{eventType}</span>
        </span>
      )}
    >
      <section className="toolbar between">
        <div className="event-page-heading">
          <div className="toolbar-description">{eventTypeDescriptions[eventType as keyof typeof eventTypeDescriptions]}</div>
        </div>
        {showingWorkers ? (
          <button
            type="button"
            className="ghost-link"
            onClick={goBackToCompanies}
          >
            Voltar para empresas
          </button>
        ) : null}
      </section>

      <section className="detail-section">
        <div className="list-toolbar">
          <div className="list-toolbar-left">
            {showingWorkers ? (
              <input
                className="field search-field"
                value={workerSearch}
                onChange={(event) => updateQuery('workerSearch', event.target.value)}
                placeholder="Buscar colaborador"
              />
            ) : (
              <div className="section-copy">
                <strong>Empresas com o evento {eventType}</strong>
                <small>Selecione uma empresa para ver a lista de colaboradores.</small>
              </div>
            )}
            <button
              type="button"
              className={`filter-toggle ${showAdvancedFilters ? 'active' : ''}`}
              onClick={() => setShowAdvancedFilters((value) => !value)}
              aria-label="Abrir filtros"
            >
              <span className="filter-icon" />
            </button>
          </div>
          {showingWorkers ? (
            <select
              className="field company-select"
              value={companyExternalId}
              onChange={(event) => {
                if (event.target.value) {
                  updateQuery('companyExternalId', event.target.value, ['workerSearch']);
                  return;
                }

                goBackToCompanies();
              }}
            >
              <option value="">Todas as empresas</option>
              {(companiesState.data ?? []).map((company) => (
                <option key={company.externalId} value={company.externalId}>
                  {company.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {showAdvancedFilters ? (
          <div className="advanced-filters">
            <select className="field" value={status} onChange={(event) => updateQuery('status', event.target.value, ['statusBucket'])}>
              <option value="">Todos os status</option>
              <option value="COMPLETED">Concluidos</option>
              <option value="PENDING">Pendentes</option>
              <option value="VALIDATING">Validando</option>
              <option value="READY_TO_SEND">Pronto para envio</option>
              <option value="PROCESSING">Processando</option>
              <option value="VALIDATION_ERROR">Erro de validacao</option>
              <option value="TRANSMISSION_ERROR">Falha de transmissao</option>
              <option value="REJECTED">Rejeitado</option>
              <option value="RECTIFICATION_PENDING">Retificacao pendente</option>
              <option value="EXCLUSION_PENDING">Exclusao pendente</option>
              <option value="EXCLUDED">Excluido</option>
            </select>
            <input className="field" type="date" value={startDate} onChange={(event) => updateQuery('startDate', event.target.value)} />
            <input className="field" type="date" value={endDate} onChange={(event) => updateQuery('endDate', event.target.value)} />
          </div>
        ) : null}

        {!showingWorkers && groupedState.loading ? <LoadingState label="Carregando empresas..." /> : null}
        {!showingWorkers && groupedState.error ? <ErrorState message={groupedState.error} /> : null}
        {!showingWorkers && (groupedState.data?.length ?? 0) > 0 ? (
          <GroupedTable
            rows={groupedState.data ?? []}
            onOpenCompany={openCompanyWorkers}
          />
        ) : null}
        {!showingWorkers && groupedState.data && groupedState.data.length === 0 ? (
          <EmptyState title="Sem empresas para este evento" description="Ajuste os filtros para visualizar os quantitativos por empresa." />
        ) : null}

        {showingWorkers && eventsState.loading ? <LoadingState label="Carregando colaboradores..." /> : null}
        {showingWorkers && eventsState.error ? <ErrorState message={eventsState.error} /> : null}
        {showingWorkers && eventsState.data?.data.length ? (
          <DetailedTable
            rows={eventsState.data.data}
            pagination={{
              page: eventsState.data.pagination.page,
              totalPages: eventsState.data.pagination.totalPages,
            }}
            companyFiltered={Boolean(companyExternalId)}
            onPageChange={(nextPage) => updateQuery('page', String(nextPage))}
            onAction={executeAction}
          />
        ) : null}
        {showingWorkers && eventsState.data && eventsState.data.data.length === 0 ? (
          <EmptyState title="Sem colaboradores para este evento" description="Ajuste os filtros para visualizar os colaboradores desta empresa." />
        ) : null}
      </section>

      <XmlModal
        open={xmlOpen}
        xml={xmlState.xml}
        signedXml={xmlState.signedXml}
        returnXml={xmlState.responseXml}
        onClose={() => setXmlOpen(false)}
      />
    </AppShell>
  );
}
