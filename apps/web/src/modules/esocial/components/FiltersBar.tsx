import { CompanyOption, ESocialStatus, statusLabels } from '../types/esocial';

interface FiltersBarProps {
  companies: CompanyOption[];
  companyExternalId: string;
  startDate: string;
  endDate: string;
  status?: ESocialStatus | '';
  workerSearch?: string;
  onChange: (field: string, value: string) => void;
}

const filterStatuses: ESocialStatus[] = [
  'COMPLETED',
  'PENDING',
  'VALIDATING',
  'READY_TO_SEND',
  'PROCESSING',
  'VALIDATION_ERROR',
  'TRANSMISSION_ERROR',
  'REJECTED',
  'RECTIFICATION_PENDING',
  'EXCLUSION_PENDING',
  'EXCLUDED',
];

export function FiltersBar(props: FiltersBarProps) {
  const { companies, companyExternalId, startDate, endDate, status = '', workerSearch = '', onChange } = props;

  return (
    <div className="filters">
      <input
        className="field"
        value={workerSearch}
        onChange={(event) => onChange('workerSearch', event.target.value)}
        placeholder="Buscar colaborador ou matricula"
      />
      <select className="field" value={companyExternalId} onChange={(event) => onChange('companyExternalId', event.target.value)}>
        <option value="">Todas as empresas</option>
        {companies.map((company) => (
          <option key={company.externalId} value={company.externalId}>
            {company.name}
          </option>
        ))}
      </select>
      <select className="field" value={status} onChange={(event) => onChange('status', event.target.value)}>
        <option value="">Todos os status</option>
        {filterStatuses.map((item) => (
          <option key={item} value={item}>
            {statusLabels[item]}
          </option>
        ))}
      </select>
      <input className="field" type="date" value={startDate} onChange={(event) => onChange('startDate', event.target.value)} />
      <input className="field" type="date" value={endDate} onChange={(event) => onChange('endDate', event.target.value)} />
    </div>
  );
}
