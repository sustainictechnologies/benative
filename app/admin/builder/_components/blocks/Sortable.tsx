'use client'

// Moving items inside a block in the builder (photos, activities, How to Reach cards and their lines).
// Each item gets a ⋮⋮ handle; dragging it and letting go over another item puts it in that one's place.
// Only the saved order changes: the live page shows items in that order after Publish.

import React, { createContext, useContext, useId } from 'react'
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
  type SortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

export { arrayMove } from '@dnd-kit/sortable'

// grid / list: the other items make room while one is dragged.
// stay: items of different sizes (photo shapes, wide and narrow cards) cannot make room neatly, so they stay put
// and the one under the pointer is outlined: letting go there puts the dragged item in its place.
type Layout = 'grid' | 'list' | 'stay'

const STRATEGY: Record<Layout, SortingStrategy> = {
  grid: rectSortingStrategy,
  list: verticalListSortingStrategy,
  stay: () => null,
}

// The item under the pointer, so an item lands where the pointer is even when its handle is at its edge;
// between items or with the keyboard (no pointer), the nearest one
const underPointer: CollisionDetection = args => {
  const hits = pointerWithin(args)
  return hits.length ? hits : closestCenter(args)
}

const LayoutContext = createContext<Layout>('grid')

export function SortableArea({ ids, layout, onMove, children }: {
  ids:      string[]                          // one per item, in the order shown, all different
  layout:   Layout
  onMove:   (from: number, to: number) => void
  children: React.ReactNode
}) {
  const contextId = `sort-${useId()}`   // the same on the server and in the browser
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to   = ids.indexOf(String(over.id))
    if (from >= 0 && to >= 0) onMove(from, to)
  }

  return (
    <DndContext
      id={contextId}
      // The hidden screen-reader texts go at the end of the page, not inside a grid or a list
      accessibility={{ container: typeof document === 'undefined' ? undefined : document.body }}
      sensors={sensors}
      collisionDetection={underPointer}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={ids} strategy={STRATEGY[layout]}>
        <LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>
      </SortableContext>
    </DndContext>
  )
}

// "item": a photo, an activity, a card. "line": a line inside a card, whose handle shows only when the line itself
// is pointed at, not the whole card.
const HOVER = {
  item: { group: 'group/sort',     handle: 'opacity-0 group-hover/sort:opacity-100' },
  line: { group: 'group/sortline', handle: 'opacity-0 group-hover/sortline:opacity-100' },
}

export function SortableItem({ id, disabled = false, as = 'div', level = 'item', className = '', handleClassName = '', children }: {
  id:               string
  disabled?:        boolean          // preview mode, or while the item is being typed in
  as?:              'div' | 'li'
  level?:           keyof typeof HOVER
  className?:       string
  handleClassName?: string           // where the handle sits on the item
  children:         React.ReactNode
}) {
  const layout = useContext(LayoutContext)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver, active } =
    useSortable({ id, disabled })

  const Tag = as
  const target = layout === 'stay' && isOver && !isDragging && !!active

  return (
    <Tag
      ref={setNodeRef as React.Ref<never>}
      style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 40 : undefined }}
      className={`relative ${HOVER[level].group} ${className} ${isDragging ? 'opacity-80 shadow-xl' : ''} ${target ? 'ring-2 ring-brand-500 ring-offset-1' : ''}`}
    >
      {children}
      {!disabled && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          onClick={e => e.stopPropagation()}
          title="Drag to move"
          aria-label="Drag to move"
          className={`absolute z-30 flex items-center justify-center rounded-md bg-white/95 border border-stone-200 text-stone-500 shadow-sm hover:text-brand-600 hover:border-brand-300 cursor-grab active:cursor-grabbing touch-none transition-opacity focus-visible:opacity-100 ${HOVER[level].handle} ${isDragging ? 'opacity-100' : ''} ${handleClassName}`}
        >
          <GripVertical size={level === 'line' ? 10 : 12} />
        </button>
      )}
    </Tag>
  )
}
