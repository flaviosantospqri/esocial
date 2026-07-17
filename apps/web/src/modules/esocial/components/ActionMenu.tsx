import { useState } from 'react';
import { actionLabels, ESocialAction } from '../types/esocial';

interface ActionMenuProps {
  actions: ESocialAction[];
  onSelect: (action: ESocialAction) => void;
}

export function ActionMenu({ actions, onSelect }: ActionMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="action-menu">
      <button type="button" className="icon-button" onClick={() => setOpen((value) => !value)}>
        ...
      </button>
      {open ? (
        <div className="menu-popover">
          {actions.map((action) => (
            <button
              type="button"
              key={action}
              className={`menu-item ${action === 'DELETE_S3000' ? 'danger' : ''}`}
              onClick={() => {
                setOpen(false);
                onSelect(action);
              }}
            >
              {actionLabels[action]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
