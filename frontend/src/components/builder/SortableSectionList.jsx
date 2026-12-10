import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';

function SortableSectionRow({
  section,
  index,
  total,
  isSelected,
  onSelect,
  onToggleVisibility,
  onMove,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(section.id)}
      className={`group flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
        isDragging ? 'shadow-md bg-emerald-50 border-emerald-400 z-10' : ''
      } ${
        isSelected
          ? 'bg-emerald-50/70 border-emerald-600/50'
          : 'bg-white border-stone-200 hover:border-stone-300'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="p-1 text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-zinc-900 truncate">{section.title}</p>
        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
          {section.section_type}
        </p>
      </div>

      <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => onMove(index, -1)}
          disabled={index === 0}
          className="p-1 rounded text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
          title="Move up"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(index, 1)}
          disabled={index === total - 1}
          className="p-1 rounded text-zinc-400 hover:text-zinc-800 disabled:opacity-30"
          title="Move down"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onToggleVisibility(section.id)}
          className="p-1 rounded text-zinc-400 hover:text-zinc-800"
          title={section.is_visible ? 'Hide section' : 'Show section'}
        >
          {section.is_visible ? (
            <Eye className="h-3.5 w-3.5 text-emerald-700" />
          ) : (
            <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onDelete(section.id)}
          className="p-1 rounded text-zinc-400 hover:text-rose-600"
          title="Delete section"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function SortableSectionList({
  sections,
  selectedId,
  onSelect,
  onReorder,
  onToggleVisibility,
  onDelete,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = sections.findIndex((s) => s.id === active.id);
    const newIdx = sections.findIndex((s) => s.id === over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      onReorder(arrayMove(sections, oldIdx, newIdx));
    }
  };

  const handleMove = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    onReorder(arrayMove(sections, index, target));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {sections.map((section, idx) => (
            <SortableSectionRow
              key={section.id}
              section={section}
              index={idx}
              total={sections.length}
              isSelected={section.id === selectedId}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
              onMove={handleMove}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
