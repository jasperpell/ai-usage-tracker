import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
  DropAnimation,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { ToolUsageData } from '../types/usage';
import { ToolCard } from './ToolCard';

interface ToolListProps {
  tools: ToolUsageData[];
  isEditing: boolean;
  hideLockedPlans: boolean;
  isProportional?: boolean;
  isCompact?: boolean;
  onToolsReorder: (newTools: ToolUsageData[]) => void;
  onUpdateTool: (updatedTool: ToolUsageData) => void;
}

const dropAnimation: DropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: '0.35',
      },
    },
  }),
  duration: 180,
  easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
};

export const ToolList: React.FC<ToolListProps> = ({
  tools,
  isEditing,
  hideLockedPlans,
  isProportional = true,
  isCompact = false,
  onToolsReorder,
  onUpdateTool,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const displayedTools = isEditing ? tools : tools.filter((tool) => !tool.isHidden);
  const isFiltered = (tool: ToolUsageData) => {
    const activeTierIndex = tool.tiers.findIndex((tier) => tier.id === tool.currentTierId);
    const hasUnlockedTier = tool.tiers.some((tier, index) =>
      !tier.isPaid || tier.id === 'free' || index <= activeTierIndex
    );
    return !isEditing && hideLockedPlans && !hasUnlockedTier;
  };
  const visibleTools = displayedTools.filter((tool) => !isFiltered(tool));

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tools.findIndex((t) => t.id === active.id);
      const newIndex = tools.findIndex((t) => t.id === over.id);
      onToolsReorder(arrayMove(tools, oldIndex, newIndex));
    }
    setActiveId(null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const activeTool = activeId ? tools.find((t) => t.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext
        items={visibleTools.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className={`tools-list ${isCompact ? 'compact' : ''}`}>
          {displayedTools.map((tool) => (
            <div
              key={tool.id}
              className={`tool-list-item ${isFiltered(tool) ? 'filtered' : ''} ${isEditing ? 'editing' : ''} ${tool.id === visibleTools[visibleTools.length - 1]?.id ? 'last-visible' : ''}`}
              aria-hidden={isFiltered(tool) || undefined}
            >
              <div className="tool-list-item-content">
                <ToolCard
                  tool={tool}
                  isEditing={isEditing}
                  isProportional={isProportional}
                  isCompact={isCompact}
                  onUpdateTool={onUpdateTool}
                />
              </div>
            </div>
          ))}
          {!isEditing && visibleTools.length === 0 && (
            <div
              style={{
                textAlign: 'center',
                padding: '3rem 1.5rem',
                color: 'var(--text-muted)',
                background: 'var(--bg-card)',
                borderRadius: '1.25rem',
                border: '1px solid var(--border-card)',
              }}
            >
              <p style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                No active agents visible
              </p>
              <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
                {hideLockedPlans
                  ? 'Turn off Hide locked plans or use the pencil icon to edit agents.'
                  : 'Click the pencil icon above to edit and unhide agents.'}
              </p>
            </div>
          )}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={dropAnimation}>
        {activeTool ? (
          <ToolCard
            tool={activeTool}
            isEditing={isEditing}
            isProportional={isProportional}
            isCompact={isCompact}
            onUpdateTool={onUpdateTool}
            isOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

