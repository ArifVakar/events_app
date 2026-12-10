import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';

/** Moves an item one step up (-1) or down (+1). Used by the arrow buttons. */
export function moveItem(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  return arrayMove(list, index, target);
}

function SortableItem({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: 'relative',
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.85 : 1,
  };
  return (
    <div ref={setNodeRef} style={style}>
      {children({ ...attributes, ...listeners })}
    </div>
  );
}

/**
 * Drag-and-drop list (mouse, touch and keyboard).
 * renderItem(item, index, dragHandleProps) - spread dragHandleProps on <DragHandle />.
 */
export function SortableList({ items, getId, onReorder, renderItem }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((item) => getId(item) === active.id);
    const to = items.findIndex((item) => getId(item) === over.id);
    onReorder(arrayMove(items, from, to));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map(getId)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {items.map((item, index) => (
            <SortableItem key={getId(item)} id={getId(item)}>
              {(handleProps) => renderItem(item, index, handleProps)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

export function DragHandle(props) {
  return (
    <button type="button" className="icon-btn cursor-grab touch-none active:cursor-grabbing" aria-label="Drag to reorder" {...props}>
      <GripVertical className="h-4 w-4" />
    </button>
  );
}

/** Up / down buttons (the simple alternative to dragging). */
export function MoveButtons({ index, count, onMove }) {
  return (
    <>
      <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onMove(index, -1)} aria-label="Move up">
        <ArrowUp className="h-4 w-4" />
      </button>
      <button type="button" className="icon-btn" disabled={index === count - 1} onClick={() => onMove(index, 1)} aria-label="Move down">
        <ArrowDown className="h-4 w-4" />
      </button>
    </>
  );
}
