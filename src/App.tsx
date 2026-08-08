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
          if (tool.id === 'claude-code') {
            const defaultClaude = INITIAL_TOOLS.find((t) => t.id === 'claude-code');
            const hasMaxTiers = tool.tiers.some((t) => t.id === 'max-5x');
            if (!hasMaxTiers && defaultClaude) {
              return sanitizeToolData({
                ...tool,
                tiers: defaultClaude.tiers,
              });
            }
          }
          if (tool.id === 'github-copilot') {
            const defaultCopilot = INITIAL_TOOLS.find((t) => t.id === 'github-copilot');
            const hasProPlus = tool.tiers.some((t) => t.id === 'pro+');
            if (!hasProPlus && defaultCopilot) {
              return sanitizeToolData({
                ...tool,
                tiers: defaultCopilot.tiers,
              });
            }
          }
          return sanitizeToolData(tool);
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

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tools));
    } catch (e) {
      console.error('Failed to save usage tracker state to localStorage:', e);
    }
  }, [tools]);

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
    <div className="app-container">
      {/* Header action controls (Edit Mode Toggle and optional Reset button) */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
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

      {/* Main Sortable Tool Cards List */}
      <main>
        <ToolList
          tools={tools}
          isEditing={isEditing}
          onToolsReorder={handleToolsReorder}
          onUpdateTool={handleUpdateTool}
        />
      </main>
    </div>
  );
}

export default App;
