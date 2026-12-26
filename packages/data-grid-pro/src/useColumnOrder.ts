'use client';

import { useEffect, useRef, type KeyboardEvent as ReactKeyEvent } from 'react';
import {
  gridClasses, useGridApiContext, useGridRootProps, useGridSelector,
  type GridApi, type GridRowId,
} from '@mui/x-data-grid';
import * as grid from '@mui/x-data-grid/internals';

type ApiRef = Parameters<typeof grid.useGridRows>[0];
type Api = ApiRef['current'];
type Options = Parameters<typeof grid.useGridInitialization>[1];
type Handle = { field: string; x: number; y: number };
type Drag = Handle & {
  kind: 'mouse' | 'pointer';
  oldIndex: number;
  oldVisible: number;
  preview?: grid.DragPreview;
  detach?: () => void;
  stopScroll?: () => void;
};

const header = '[role="columnheader"][data-field]';
const interactive = 'input,button,a,textarea,select,[contenteditable="true"],[role="button"]';

function movable(api: GridApi, field: string): boolean {
  const column = api.getColumn(field);
  const pins = api.state.pinnedColumns;
  return !!column && !column.disableReorder &&
    !pins?.left?.includes(field) && !pins?.right?.includes(field);
}

export function useColumnKeyboardTarget(field: string): boolean {
  const ref = useGridApiContext();
  const props = useGridRootProps();
  const focused = useGridSelector(ref, ({ current: api }) => {
    const { keyboardUse, focus } = api.state;
    return keyboardUse.active && (focus.columnHeader ?? focus.cell)?.field === field &&
      movable(api, field);
  });
  return !props.disableColumnReorder && !props.listView && focused;
}

// Work in visible indexes for all gestures. The grid reports absolute indexes
// in change events, so callbacks can update an array that includes hidden fields.
function destination(api: Api, field: string, requested: number): number {
  const columns = api.getVisibleColumns();
  const from = api.getColumnIndex(field);
  if (from < 0 || from === requested || !movable(api, field)) return from;
  const step = Math.sign(requested - from);
  const groups = api.getAllGroupDetails();
  const locked = (name: string) =>
    api.getColumnGroupPath(name).filter((id) => !groups[id]?.freeReordering);
  const required = locked(field);
  let result = from;
  for (let i = from + step; step > 0 ? i <= requested : i >= requested; i += step) {
    const neighbor = columns[i];
    if (!neighbor || !movable(api, neighbor.field)) break;
    const path = locked(neighbor.field);
    if (required.some((id) => !path.includes(id))) break;
    // A column from outside a group may pass the whole group, never bisect it.
    const beyond = columns[i + step];
    if (beyond && path.some((id) =>
      !required.includes(id) && api.getColumnGroupPath(beyond.field).includes(id)
    )) continue;
    result = i;
  }
  return result;
}

function dispose(drag: Drag) {
  drag.detach?.();
  drag.stopScroll?.();
  drag.preview?.remove();
}

export function useColumnOrder(ref: ApiRef, options: Options) {
  const active = useRef<Drag | null>(null);
  const root = () => ref.current.rootElementRef.current;
  const enabled = () => !ref.current.rootProps.disableColumnReorder && !ref.current.rootProps.listView;

  // Promote the existing MIT method by identity. The registration writes to
  // both APIs, so a forwarding method calling ref.current would recurse.
  const methods: Partial<GridApi> & Pick<Api, 'setColumnIndex'> = {
    setColumnIndex: ref.current.setColumnIndex,
  };
  grid.useGridApiMethod(ref, methods, 'public');
  grid.useGridEventPriority(ref, 'columnOrderChange', options.onColumnOrderChange);
  grid.useGridEvent(ref, 'columnIndexChange', (change) => {
    if (!active.current && change.oldIndex !== change.targetIndex) {
      ref.current.publishEvent('columnOrderChange', change);
    }
  });

  function keyboard(field: string, event: ReactKeyEvent & { defaultMuiPrevented?: boolean }, id?: GridRowId) {
    if (!enabled() || active.current || !event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || grid.isEventForCellContent(event)) return;
    const api = ref.current;
    const rtl = api.state.isRtl;
    const from = api.getColumnIndex(field);
    const total = api.getVisibleColumns().length;
    let requested: number;
    switch (event.key) {
      case 'ArrowLeft': requested = from + (rtl ? 1 : -1); break;
      case 'ArrowRight': requested = from + (rtl ? -1 : 1); break;
      case 'Home': if (id !== undefined) return; requested = 0; break;
      case 'End': if (id !== undefined) return; requested = total - 1; break;
      default: return;
    }
    event.defaultMuiPrevented = true;
    event.preventDefault();
    const columnName = api.getColumn(field)?.headerName ?? field;
    if (!movable(api, field)) {
      api.announce(api.getLocaleText('columnReorderingAnnouncementDisabled')({ columnName }));
      return;
    }
    const to = destination(api, field, requested);
    if (to < 0 || to === from) {
      const start = requested < from || event.key === 'Home';
      api.announce(api.getLocaleText('columnReorderingAnnouncementEdge')({
        columnName, direction: start !== rtl ? 'left' : 'right',
      }));
      return;
    }
    api.setColumnIndex(field, to, true);
    api.scrollToIndexes({ colIndex: to });
    if (id === undefined) api.setColumnHeaderFocus(field, event);
    else api.setCellFocus(id, field);
    api.announce(api.getLocaleText('columnReorderingAnnouncementMoved')({
      columnName, position: to + 1, total,
    }));
  }
  grid.useGridEventPriority(ref, 'columnHeaderKeyDown', ({ field }, e) => keyboard(field, e));
  grid.useGridEventPriority(ref, 'cellKeyDown', ({ field, id, cellMode }, e) => {
    if (cellMode !== 'edit') keyboard(field, e, id);
  });

  function begin(handle: Handle, kind: Drag['kind']): Drag | null {
    const api = ref.current;
    const { field } = handle;
    if (!enabled() || active.current || !movable(api, field)) return null;
    const oldVisible = api.getColumnIndex(field);
    if (oldVisible < 0) return null;
    const drag: Drag = { ...handle, kind, oldVisible, oldIndex: api.getColumnIndex(field, false) };
    active.current = drag;
    api.setState((state) => ({ ...state, columnReorder: { dragCol: field } }));
    return drag;
  }

  function finish(commit: boolean) {
    const drag = active.current;
    if (!drag) return;
    const { field, oldIndex, oldVisible } = drag;
    const api = ref.current;
    dispose(drag);
    const column = api.getColumn(field);
    const current = api.getColumnIndex(field);
    const changed = column && current >= 0 && current !== oldVisible &&
      commit && enabled() && movable(api, field);
    // Roll back with an absolute index so hidden columns keep their order too.
    if (!changed && column && api.getColumnIndex(field, false) !== oldIndex) {
      api.setColumnIndex(field, oldIndex, false);
    }
    active.current = null;
    api.setState((state) => ({ ...state, columnReorder: { dragCol: '' } }));
    const targetIndex = api.getColumnIndex(field, false);
    if (changed && column && targetIndex !== oldIndex) {
      api.publishEvent('columnOrderChange', { column, oldIndex, targetIndex });
    }
  }

  function moveOver(drag: Drag, target: Element | null, x: number) {
    const cell = target?.closest('[data-field]');
    const field = cell?.getAttribute('data-field');
    if (!cell || !field || field === drag.field || cell.closest('.' + gridClasses.root) !== root()) return;
    const api = ref.current;
    const from = api.getColumnIndex(drag.field);
    const over = api.getColumnIndex(field);
    if (from < 0 || over < 0 || from === over) return;
    const rect = cell.getBoundingClientRect();
    const offset = (x - (rect.left + rect.width / 2)) * (api.state.isRtl ? -1 : 1);
    const step = Math.sign(over - from);
    const to = destination(api, drag.field, offset * step >= -0.5 ? over : over - step);
    if (to !== from) api.setColumnIndex(drag.field, to, true);
  }

  function track(drag: Drag, element: Element | null, x: number, y: number) {
    drag.preview?.move(x, y);
    moveOver(drag, element, x);
    drag.stopScroll?.();
    const scroller = ref.current.virtualScrollerRef.current;
    const win = scroller?.ownerDocument.defaultView;
    if (!scroller || !win || !grid.hasReachedAutoScrollDistance(drag.x, drag.y, x, y)) return;
    const rect = scroller.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
    const delta = grid.getEdgeScrollDelta(x, rect.left, rect.right);
    if (!delta) return;
    let frame: number;
    function tick() {
      if (active.current !== drag || !scroller || !win) return;
      const before = scroller.scrollLeft;
      scroller.scrollLeft += delta;
      if (before === scroller.scrollLeft) return;
      moveOver(drag, grid.getElementAtPoint(root(), x, y), x);
      frame = win.requestAnimationFrame(tick);
    }
    frame = win.requestAnimationFrame(tick);
    drag.stopScroll = () => win.cancelAnimationFrame(frame);
  }

  // Mouse dragging uses the grid's HTML drag events. Once a header travels
  // beyond the rendered columns its DOM node can detach, so listen on it too.
  grid.useGridEvent(ref, 'columnHeaderDragStart', ({ field }, event) => {
    const handle = { field, x: event.clientX, y: event.clientY };
    const drag = begin(handle, 'mouse');
    if (!drag) {
      event.preventDefault();
      return;
    }
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/x-grid-column', field);
    }
    const source = event.currentTarget;
    const onEnd = () => {
      if (active.current === drag) finish(ref.current.rootProps.keepColumnPositionIfDraggedOutside);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && active.current === drag) finish(false);
    };
    source.addEventListener('dragend', onEnd);
    source.ownerDocument.addEventListener('keydown', escape, true);
    drag.detach = () => {
      source.removeEventListener('dragend', onEnd);
      source.ownerDocument.removeEventListener('keydown', escape, true);
    };
  });
  grid.useGridNativeEventListener(ref, root, 'dragover', (event) => {
    const drag = active.current;
    if (drag?.kind !== 'mouse') return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    track(drag, event.target as Element, event.clientX, event.clientY);
  });
  grid.useGridNativeEventListener(ref, root, 'drop', (event) => {
    if (active.current?.kind !== 'mouse') return;
    event.preventDefault();
    finish(true);
  });
  grid.useGridEvent(ref, 'columnHeaderDragEnd', () => {
    if (active.current?.kind === 'mouse') finish(ref.current.rootProps.keepColumnPositionIfDraggedOutside);
  });

  // A short tap remains a normal sort click. The MIT recognizer distinguishes
  // long presses from scrolling and suppresses the click after a real drag.
  const { onPointerDown, cancel } = grid.usePointerDrag<Handle>({
    getCaptureElement: root,
    onDragStart({ data }) {
      const container = root();
      const source = ref.current.getColumnHeaderElement(data.field);
      if (!container || !source) return false;
      const drag = begin(data, 'pointer');
      if (!drag) return false;
      drag.preview = grid.createDragPreview(source, {
        container, clientX: data.x, clientY: data.y, className: gridClasses['columnHeader--dragging'],
      });
    },
    onDragMove({ clientX, clientY, elementAtPoint }) {
      const drag = active.current;
      if (drag?.kind === 'pointer') track(drag, elementAtPoint, clientX, clientY);
    },
    onDragEnd({ isInside, elementAtPoint, clientX }) {
      const drag = active.current;
      if (drag?.kind !== 'pointer') return;
      if (isInside) moveOver(drag, elementAtPoint, clientX);
      finish(isInside || ref.current.rootProps.keepColumnPositionIfDraggedOutside);
    },
    onDragCancel: () => finish(false),
  });
  grid.useGridNativeEventListener(ref, root, 'pointerdown', (event) => {
    if (!enabled() || active.current || !['touch', 'pen'].includes(event.pointerType)) return;
    const target = event.target as Element;
    if (target.closest(interactive) || target.closest('.' + gridClasses.root) !== root()) return;
    const handle = target.closest('.' + gridClasses.columnHeaderDraggableContainer + '[draggable="true"]');
    const field = handle?.closest(header)?.getAttribute('data-field');
    if (field) onPointerDown(event, { field, x: event.clientX, y: event.clientY });
  });
  grid.useGridNativeEventListener(ref, root, 'dragstart', (event) => {
    if (active.current?.kind === 'pointer') {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true });

  useEffect(() => {
    if (options.disableColumnReorder || options.listView) {
      cancel();
      finish(false);
    }
  }, [cancel, options.disableColumnReorder, options.listView]);
  useEffect(() => () => {
    if (active.current) dispose(active.current);
    active.current = null;
  }, []);
}
