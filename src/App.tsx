import { useState, useEffect, useRef } from 'react';
import { ToolList } from './components/ToolList';
import { ToolUsageData } from './types/usage';
import { DEFAULT_AGENTS } from './data/agents';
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
  const skipNextSave = useRef(false);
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
          const defaultTool = DEFAULT_AGENTS.find((t) => t.id === tool.id);
          let updatedTiers = tool.tiers;
          if (defaultTool) {
            updatedTiers = tool.tiers.map((t) => {
              const defTier = defaultTool.tiers.find((dt) => dt.id === t.id);
              return defTier ? { ...t, name: defTier.name, threshold: defTier.threshold, proportionalWeight: defTier.proportionalWeight } : t;
            });
          }

          if (tool.id === 'claude-code') {
            const hasMaxTiers = tool.tiers.some((t) => t.id === 'max-5x');
            if (!hasMaxTiers && defaultTool) {
              updatedTiers = defaultTool.tiers;
            }
          }
          if (tool.id === 'github-copilot') {
            const hasStudentTier = tool.tiers.some((t) => t.id === 'student');
            const hasFree50 = tool.tiers.some((t) => t.id === 'free' && t.threshold === 50);
            if ((hasStudentTier || !hasFree50) && defaultTool) {
              updatedTiers = defaultTool.tiers;
            }
          }
          return sanitizeToolData({
            ...tool,
            ...(tool.id === 'codex' && defaultTool ? {
              brandColor: defaultTool.brandColor,
              brandColorSecondary: defaultTool.brandColorSecondary,
              accentGlow: defaultTool.accentGlow,
            } : {}),
            unit: defaultTool?.unit || tool.unit,
            trackingMode: defaultTool?.trackingMode ?? tool.trackingMode,
            planNote: defaultTool?.planNote ?? tool.planNote,
            sourceUrl: defaultTool?.sourceUrl ?? tool.sourceUrl,
            usageUrl: defaultTool?.usageUrl ?? tool.usageUrl,
            tiers: updatedTiers,
          });
        });
        
        DEFAULT_AGENTS.forEach(defaultTool => {
          if (!mapped.some(t => t.id === defaultTool.id)) {
            mapped.push(sanitizeToolData(defaultTool));
          }
        });

        return sortHiddenToBottom(mapped);
      }
    } catch (e) {
      console.error('Failed to load usage tracker state from localStorage:', e);
    }
    return sortHiddenToBottom(DEFAULT_AGENTS.map(sanitizeToolData).sort((a, b) => a.name.localeCompare(b.name)));
  });

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [hideLockedPlans, setHideLockedPlans] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vibe_coding_hide_locked_plans') === 'true';
    } catch {
      return false;
    }
  });
  const [isProportional, setIsProportional] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('vibe_coding_proportional_tiers');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });


  // Persist tracker state together so reset can leave storage empty.
  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    try {
      const toolsToSave = tools.map((tool) => ({
        ...tool,
        tiers: tool.tiers.map((tier) => {
          const { name, ...rest } = tier;
          return rest;
        }),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toolsToSave));
      localStorage.setItem('vibe_coding_proportional_tiers', JSON.stringify(isProportional));
      localStorage.setItem('vibe_coding_hide_locked_plans', String(hideLockedPlans));
    } catch (e) {
      console.error('Failed to save usage tracker state to localStorage:', e);
    }
  }, [tools, isProportional, hideLockedPlans]);

  // Always-on compact view
  useEffect(() => {
    document.body.classList.add('compact-view');
    return () => { document.body.classList.remove('compact-view'); };
  }, []);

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
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith('vibe_coding_')) localStorage.removeItem(key);
      }
    } catch (e) {
      console.error('Failed to clear usage tracker state from localStorage:', e);
    }
    skipNextSave.current = true;
    setTools(sortHiddenToBottom(DEFAULT_AGENTS.map(sanitizeToolData).sort((a, b) => a.name.localeCompare(b.name))));
    setIsProportional(true);
    setHideLockedPlans(false);
  };

  return (
    <div className="app-shell">
      {/* Sticky header action controls */}
      <header className="sticky-header">
        <div className="sticky-header-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <label
              className="proportional-toggle-wrapper"
              title={isProportional ? "Tiers use proportional sizes; hover each bar for details" : "Each tier is equal sized"}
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
            <label className="proportional-toggle-wrapper" title="Hide plans with no unlocked tiers outside edit mode">
              <input
                type="checkbox"
                className="toggle-checkbox"
                checked={hideLockedPlans}
                onChange={(e) => setHideLockedPlans(e.target.checked)}
              />
              <span className="toggle-switch">
                <span className="toggle-knob" />
              </span>
              <span className="toggle-label">Hide locked plans</span>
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
      </header>

      <div className="app-container compact">
        {/* Main Sortable Tool Cards List */}
        <main>
          <ToolList
            tools={tools}
            isEditing={isEditing}
            hideLockedPlans={hideLockedPlans}
            isProportional={isProportional}
            isCompact={true}
            onToolsReorder={handleToolsReorder}
            onUpdateTool={handleUpdateTool}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
