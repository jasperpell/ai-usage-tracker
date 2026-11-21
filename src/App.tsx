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

const defaultTools = (): ToolUsageData[] =>
  sortHiddenToBottom(DEFAULT_AGENTS.map(sanitizeToolData).sort((a, b) => a.name.localeCompare(b.name)));

export function App() {
  const skipNextSave = useRef(false);
  const [tools, setTools] = useState<ToolUsageData[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: ToolUsageData[] = JSON.parse(saved);
        const mapped = parsed.map((tool) => {
          const defaultTool = DEFAULT_AGENTS.find((t) => t.id === tool.id);
          if (!defaultTool) return sanitizeToolData(tool);

          const savedTier = tool.tiers.find((tier) => tier.id === tool.currentTierId) ?? tool.tiers[0];
          const currentTierId = tool.currentTierId === 'none' || defaultTool.tiers.some((tier) => tier.id === tool.currentTierId)
            ? tool.currentTierId
            : 'none';
          // Legacy plans stored usage in the selected tier's units. Keep the
          // displayed percentage when switching to independent plan tracking.
          const currentUsage = defaultTool.trackingMode === 'percentage' && tool.trackingMode !== 'percentage'
            ? savedTier?.threshold > 0
              ? Math.max(0, Math.min(100, Math.round((tool.currentUsage / savedTier.threshold) * 100)))
              : 0
            : tool.currentUsage;
          return sanitizeToolData({
            ...tool,
            ...(tool.id === 'codex' ? {
              brandColor: defaultTool.brandColor,
              brandColorSecondary: defaultTool.brandColorSecondary,
              accentGlow: defaultTool.accentGlow,
            } : {}),
            currentTierId,
            currentUsage,
            unit: defaultTool.unit,
            trackingMode: defaultTool.trackingMode,
            planNote: defaultTool.planNote,
            sourceUrl: defaultTool.sourceUrl,
            usageUrl: defaultTool.usageUrl,
            tiers: defaultTool.tiers,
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
    return defaultTools();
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
    const updatedAt = Date.now();
    setTools((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== updatedTool.id) return t;
        const usageChanged = t.currentUsage !== updatedTool.currentUsage || t.currentTierId !== updatedTool.currentTierId;
        return sanitizeToolData({ ...updatedTool, updatedAt: usageChanged ? updatedAt : t.updatedAt });
      });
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
    setTools(defaultTools());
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
