import { PropsWithChildren, ReactNode } from 'react';

const sections = [
  {
    title: 'Administracao',
    items: ['Home', 'Perfis de acesso', 'Usuarios', 'Gestao de franquias', 'Importacao de dados'],
  },
  {
    title: 'Cadastro',
    items: ['Estrutura', 'Saude', 'Seguranca', 'Financeiro'],
  },
  {
    title: 'Tarefas',
    items: ['Saude'],
  },
  {
    title: 'Relatorios',
    items: ['Relatorios emitidos', 'Gerenciais'],
  },
];

interface AppShellProps extends PropsWithChildren {
  breadcrumb?: ReactNode;
  title: ReactNode;
  headerAction?: ReactNode;
}

export function AppShell({ breadcrumb, title, headerAction, children }: AppShellProps) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">N</div>
          <div>
            <strong>NewPrev</strong>
            <span>67.448.543/0001-30</span>
          </div>
        </div>
        {sections.map((section) => (
          <div key={section.title} className="sidebar-section">
            <span className="sidebar-title">{section.title}</span>
            {section.items.map((item) => (
              <button key={item} className="sidebar-link" type="button">
                {item}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-section">
          <span className="sidebar-title">e-Social</span>
          <button className="sidebar-link active" type="button">
            Portal e-Social
          </button>
        </div>
        <div className="sidebar-footer">newprev</div>
      </aside>
      <main className="content">
        <header className="topbar">
          <div>
            {breadcrumb ? <div className="breadcrumb">Home &gt; Components &gt; {breadcrumb}</div> : null}
            <h1>{title}</h1>
          </div>
          {headerAction ?? (
            <div className="profile">
              <div>
                <strong>Max Verstappen</strong>
                <span>Enfermaria</span>
              </div>
              <div className="avatar">MV</div>
            </div>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
