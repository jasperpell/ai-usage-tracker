import React from 'react';
import { Pencil, Check, Zap } from 'lucide-react';

interface HeaderProps {
  isEditing: boolean;
  onToggleEdit: () => void;
  totalToolsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  isEditing,
  onToggleEdit,
  totalToolsCount,
}) => {
  return (
    <header className="header-card">
      <div className="header-info">
        <div className="header-title-group">
          <div className="header-icon">
            <Zap size={22} />
          </div>
          <h1 className="header-title">Vibe-Coding Usage Tracker</h1>
        </div>
        <p className="header-subtitle">
          Tracking active quotas and subscription tiers across {totalToolsCount} AI coding assistants
        </p>
      </div>

      <button
        onClick={onToggleEdit}
        className={`btn-edit-mode ${isEditing ? 'active' : ''}`}
        title={isEditing ? 'Done Editing' : 'Edit Tool List'}
        aria-label={isEditing ? 'Done Editing' : 'Edit Tool List'}
      >
        {isEditing ? (
          <>
            <Check size={18} />
            <span>Done</span>
          </>
        ) : (
          <>
            <Pencil size={18} className="pencil-icon-animate" />
            <span>Edit List</span>
          </>
        )}
      </button>
    </header>
  );
};
