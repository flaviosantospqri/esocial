import { EventListItem } from '../types/esocial';
import { ActionMenu } from './ActionMenu';
import { StatusBadge } from './StatusBadge';

interface DetailedTableProps {
  rows: EventListItem[];
  pagination: {
    page: number;
    totalPages: number;
  };
  companyFiltered: boolean;
  onPageChange: (page: number) => void;
  onAction: (id: string, action: EventListItem['availableActions'][number]) => void;
}

export function DetailedTable(props: DetailedTableProps) {
  const { rows, pagination, companyFiltered, onPageChange, onAction } = props;
  const pageNumbers = Array.from({ length: Math.min(3, pagination.totalPages) }, (_, index) => index + 1);

  return (
    <div className="card table-card">
      <table className="table detail-list-table">
        <thead>
          <tr>
            <th>{companyFiltered ? 'Unidade' : 'Empresa'}</th>
            <th>Funcionario</th>
            <th>Assinatura pendente</th>
            <th>Data da condicao</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{companyFiltered ? row.unitName ?? row.companyName : row.companyName}</td>
              <td>{row.workerName ?? 'Nao informado'}</td>
              <td>{row.signaturePending ? 'Sim' : 'Nao'}</td>
              <td>{new Date(row.occurrenceDate).toLocaleDateString('pt-BR')}</td>
              <td><StatusBadge status={row.status} /></td>
              <td>
                <ActionMenu actions={row.availableActions} onSelect={(action) => onAction(row.id, action)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pagination list-pagination">
        <button type="button" className="ghost-button" onClick={() => onPageChange(Math.max(1, pagination.page - 1))}>
          Anterior
        </button>
        <div className="pagination-pages">
          {pageNumbers.map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              className={`page-pill ${pageNumber === pagination.page ? 'active' : ''}`}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          {pagination.totalPages > 3 ? <span className="page-gap">...</span> : null}
        </div>
        <button type="button" className="ghost-button" onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}>
          Proximo
        </button>
      </div>
    </div>
  );
}
