import { GroupedCompanyRow } from '../types/esocial';

interface GroupedTableProps {
  rows: GroupedCompanyRow[];
  onOpenCompany: (companyExternalId: string) => void;
}

export function GroupedTable({ rows, onOpenCompany }: GroupedTableProps) {
  return (
    <div className="card table-card">
      <table className="table grouped-list-table">
        <thead>
          <tr>
            <th>Empresa</th>
            <th>Total</th>
            <th>Concluidos</th>
            <th>Pendentes</th>
            <th>Processando</th>
            <th>Retificar</th>
            <th>Erro</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.companyExternalId}>
              <td>{row.companyName}</td>
              <td>{row.total}</td>
              <td>{row.completed}</td>
              <td>{row.pending}</td>
              <td>{row.processing}</td>
              <td>{row.rectificationPending}</td>
              <td>{row.error}</td>
              <td>
                <button className="outline-button" type="button" onClick={() => onOpenCompany(row.companyExternalId)}>
                  Ver todos
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
