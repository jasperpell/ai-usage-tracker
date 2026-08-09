import { useState, useEffect } from 'react';
import { ToolList } from './components/ToolList';
import { ToolUsageData } from './types/usage';
import { INITIAL_TOOLS } from './data/initialTools';
import { RotateCcw, Pencil, Check } from 'lucide-react';

const STORAGE_KEY = 'vibe_coding_usage_tracker_tools_v10';

const sanitizeToolData = (tool: ToolUsageData): ToolUsageData => {
  return {
    ...tool,
    isHidden: tool.isHidden ?? false,
  };
};

const sortHiddenToBottom = (list: ToolUsageData[]): ToolUsageData[] => {
  const visible = list.filter((t) => !t.isHidden);
  const hidden = list.filter((t) => t.isHidden);
  return [...visible, ...hidden];
};

export function App() {
  const [tools, setTools] = useState<ToolUsageData[]>(() => {
    // Clear old stored states
    [
      'vibe_coding_usage_tracker_tools_v1',
      'vibe_coding_usage_tracker_tools_v2',
      'vibe_coding_usage_tracker_tools_v3',
      'vibe_coding_usage_tracker_tools_v4',
      'vibe_coding_usage_tracker_tools_v5',
      'vibe_coding_usage_tracker_tools_v6',
      'vibe_coding_usage_tracker_tools_v7',
      'vibe_coding_usage_tracker_tools_v8',
      'vibe_coding_usage_tracker_tools_v9',
    ].forEach((k) => {
      try { localStorage.removeItem(k); } catch {}
    });

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: ToolUsageData[] = JSON.parse(saved);
        const mapped = parsed.map((tool) => {
          const defaultTool = INITIAL_TOOLS.find((t) => t.id === tool.id);
          let updatedTiers = tool.tiers;
          if (defaultTool) {
            updatedTiers = tool.tiers.map((t) => {
              const defTier = defaultTool.tiers.find((dt) => dt.id === t.id);
              return defTier ? { ...t, name: defTier.name } : t;
            });
          }

          if (tool.id === 'claude-code') {
            const hasMaxTiers = tool.tiers.some((t) => t.id === 'max-5x');
            if (!hasMaxTiers && defaultTool) {
              updatedTiers = defaultTool.tiers;
            }
          }
          if (tool.id === 'github-copilot') {
            const hasProPlus = tool.tiers.some((t) => t.id === 'pro+');
            if (!hasProPlus && defaultTool) {
              updatedTiers = defaultTool.tiers;
            }
          }
          return sanitizeToolData({
            ...tool,
            tiers: updatedTiers,
          });
        });
        
        INITIAL_TOOLS.forEach(initialTool => {
          if (!mapped.some(t => t.id === initialTool.id)) {
            mapped.push(sanitizeToolData(initialTool));
          }
        });

        return sortHiddenToBottom(mapped);
      }
    } catch (e) {
      console.error('Failed to load usage tracker state from localStorage:', e);
    }
    return sortHiddenToBottom(INITIAL_TOOLS.map(sanitizeToolData));
  });

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isProportional, setIsProportional] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('vibe_coding_proportional_tiers');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [isCompact, setIsCompact] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('vibe_coding_compact_view');
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // Persist tools state to localStorage
  useEffect(() => {
    try {
      const toolsToSave = tools.map((tool) => ({
        ...tool,
        tiers: tool.tiers.map((tier) => {
          const { name, ...rest } = tier;
          return rest;
        }),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toolsToSave));
    } catch (e) {
      console.error('Failed to save usage tracker state to localStorage:', e);
    }
  }, [tools]);

  // Persist proportional setting to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('vibe_coding_proportional_tiers', JSON.stringify(isProportional));
    } catch (e) {
      console.error('Failed to save proportional tiers setting to localStorage:', e);
    }
  }, [isProportional]);

  // Persist compact view setting to localStorage and update body class
  useEffect(() => {
    try {
      localStorage.setItem('vibe_coding_compact_view', JSON.stringify(isCompact));
    } catch (e) {
      console.error('Failed to save compact view setting to localStorage:', e);
    }
    if (isCompact) {
      document.body.classList.add('compact-view');
    } else {
      document.body.classList.remove('compact-view');
    }
  }, [isCompact]);

  const handleUpdateTool = (updatedTool: ToolUsageData) => {
    setTools((prev) => {
      const updated = prev.map((t) => (t.id === updatedTool.id ? sanitizeToolData(updatedTool) : t));
      return sortHiddenToBottom(updated);
    });
  };

  const handleToolsReorder = (newTools: ToolUsageData[]) => {
    setTools(sortHiddenToBottom(newTools.map(sanitizeToolData)));
  };

  const handleResetDefaults = () => {
    setTools(sortHiddenToBottom(INITIAL_TOOLS.map(sanitizeToolData)));
  };

  return (
    <div className={`app-container ${isCompact ? 'compact' : ''}`}>
      {/* Sticky header action controls */}
      <div style={{ 
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'var(--bg-card)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-card)',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.25)',
        margin: isCompact ? '-0.85rem -0.85rem 0 -0.85rem' : '-1.25rem -1rem 0 -1rem',
        padding: isCompact ? '0.6rem 0.85rem' : '0.75rem 1rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '0.5rem',
        width: isCompact ? 'calc(100% + 1.7rem)' : 'calc(100% + 2rem)',
        borderRadius: 0,
        flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <label
            className="proportional-toggle-wrapper"
            title={isProportional ? "Tiers are sized proportionally to their threshold limits" : "Each tier is equal sized"}
          >
            <input
              type="checkbox"
              className="toggle-checkbox"
              checked={isProportional}
              onChange={(e) => setIsProportional(e.target.checked)}
            />
            <span className="toggle-switch">
              <span className="toggle-knob" />
            </span>
            <span className="toggle-label">Proportional tiers</span>
          </label>

          <label
            className="proportional-toggle-wrapper"
            title={isCompact ? "Switch to standard view" : "Switch to compact view"}
          >
            <input
              type="checkbox"
              className="toggle-checkbox"
              checked={isCompact}
              onChange={(e) => setIsCompact(e.target.checked)}
            />
            <span className="toggle-switch">
              <span className="toggle-knob" />
            </span>
            <span className="toggle-label">Compact view</span>
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEditing && (
            <button onClick={handleResetDefaults} className="btn-reset" title="Reset state to initial defaults">
              <RotateCcw size={18} />
              <span>Reset</span>
            </button>
          )}
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`btn-edit-mode ${isEditing ? 'active' : ''}`}
            title={isEditing ? 'Done Editing' : 'Edit Tool List'}
            aria-label={isEditing ? 'Done Editing' : 'Edit Tool List'}
            style={{ padding: '0.65rem' }}
          >
            {isEditing ? (
              <Check size={18} />
            ) : (
              <Pencil size={18} className="pencil-icon-animate" />
            )}
          </button>
        </div>
      </div>

      {/* Main Sortable Tool Cards List */}
      <main>
        <ToolList
          tools={tools}
          isEditing={isEditing}
          isProportional={isProportional}
          isCompact={isCompact}
          onToolsReorder={handleToolsReorder}
          onUpdateTool={handleUpdateTool}
        />
      </main>
    </div>
  );
}

export default App;
