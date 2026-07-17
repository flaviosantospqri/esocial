import { useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { DashboardCard } from '../components/DashboardCard';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { esocialApi } from '../services/esocial-api';
import { useAsyncData } from '../hooks/useAsyncData';

export function DashboardPage() {
  const [companyExternalId, setCompanyExternalId] = useState('');

  const dashboardQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (companyExternalId) params.set('companyExternalId', companyExternalId);
    const query = params.toString();
    return query ? `?${query}` : '';
  }, [companyExternalId]);

  const companiesState = useAsyncData(() => esocialApi.getCompanies(), []);
  const dashboardState = useAsyncData(() => esocialApi.getDashboard(dashboardQuery), [dashboardQuery]);

  return (
    <AppShell
      title="Portal e-Social"
      headerAction={(
        <div className="dashboard-header-action">
          <select className="field" value={companyExternalId} onChange={(event) => setCompanyExternalId(event.target.value)}>
            <option value="">PrevMet Principal</option>
            {(companiesState.data ?? []).map((company) => (
              <option key={company.externalId} value={company.externalId}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      )}
    >

      {dashboardState.loading ? <LoadingState label="Montando painel do eSocial..." /> : null}
      {dashboardState.error ? <ErrorState message={dashboardState.error} /> : null}
      {dashboardState.data && dashboardState.data.events.length === 0 ? (
        <EmptyState title="Sem eventos no periodo" description="Ajuste os filtros para visualizar os cards do dashboard." />
      ) : null}
      {dashboardState.data ? (
        <section className="grid-cards">
          {dashboardState.data.events.map((event) => (
            <DashboardCard
              key={event.eventType}
              eventType={event.eventType}
              totals={event.totals}
              companyExternalId={companyExternalId}
              companies={companiesState.data ?? []}
            />
          ))}
        </section>
      ) : null}
    </AppShell>
  );
}
