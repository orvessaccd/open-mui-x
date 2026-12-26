'use client';

import { useEffect, useMemo, useRef, type ComponentPropsWithoutRef } from 'react';
import {
  DATA_GRID_PROPS_DEFAULT_VALUES,
  GRID_DEFAULT_LOCALE_TEXT,
  GridSignature,
  type GridApi,
  type GridRoot,
  type GridValidRowModel,
} from '@mui/x-data-grid';
import * as grid from '@mui/x-data-grid/internals';
import { useMaterialCSSVariables } from '@mui/x-data-grid/material';
import type { DataGridProProps } from './DataGridPro.js';
import { useColumnOrder, useColumnKeyboardTarget } from './useColumnOrder.js';

// This adapter is the only place coupled to the community package's internal
// modules. Resolve opaque types from the installed API, without deep file imports.
type ApiRef = Parameters<typeof grid.useGridRows>[0];
type Options = Parameters<typeof grid.useGridInitialization>[1];

const configuration: grid.GridConfiguration = {
  hooks: {
    useCSSVariables: useMaterialCSSVariables,
    useGridAriaAttributes: grid.useGridAriaAttributes,
    useGridRowAriaAttributes: grid.useGridRowAriaAttributes,
    useGridRowsOverridableMethods: grid.useGridRowsOverridableMethodsCommunity,
    useGridParamsOverridableMethods: grid.useGridParamsOverridableMethods,
    useIsCellEditable: grid.useIsCellEditable,
    useFilterValueGetter: (ref) => ref.current.getRowValue,
    // Flat rows do not need grouping decorations or row-reorder targets.
    useColumnHeaderAdornment: () => null,
    useCellAggregationResult: () => null,
    useKeyboardReorderCellDescription: () => null,
    useKeyboardReorderColumnHeaderDescribedBy: () => undefined,
    useIsRowKeyboardReorderTarget: () => false,
    useIsColumnKeyboardReorderTarget: useColumnKeyboardTarget,
  },
};

function useOptions<R extends GridValidRowModel>(input: DataGridProProps<R>): Options {
  const slots = useMemo(() => grid.computeSlots({
    defaultSlots: grid.DATA_GRID_DEFAULT_SLOTS_COMPONENTS,
    slots: input.slots,
  }), [input.slots]);
  const localeText = useMemo(
    () => ({ ...GRID_DEFAULT_LOCALE_TEXT, ...input.localeText }),
    [input.localeText],
  );

  return useMemo(() => {
    const options: Options = {
      ...DATA_GRID_PROPS_DEFAULT_VALUES,
      ...input,
      slots,
      localeText,
      signature: GridSignature.DataGrid,
      disableColumnReorder: input.disableColumnReorder ?? false,
      keepColumnPositionIfDraggedOutside: input.keepColumnPositionIfDraggedOutside ?? false,
      listView: input.listView ?? false,
      multipleColumnsSortingMode: input.multipleColumnsSortingMode ?? 'withModifierKey',
      disableMultipleColumnsFiltering: input.disableMultipleColumnsFiltering ?? false,
      disableMultipleColumnsSorting: input.disableMultipleColumnsSorting ?? false,
      pagination: input.pagination ?? false,
    };
    for (const [key, fallback] of Object.entries(DATA_GRID_PROPS_DEFAULT_VALUES)) {
      if (options[key as keyof Options] == null) Object.assign(options, { [key]: fallback });
    }
    if (input.dataSource) {
      options.sortingMode = 'server';
      options.filterMode = 'server';
      options.paginationMode = 'server';
    }
    return options;
  }, [input, localeText, slots]);
}

// Keep hook calls unconditional. Each initializer can inspect earlier slices
// via the API, so install the row/column slices ahead of derived state.
function useInitialState(ref: ApiRef, options: Options) {
  grid.useGridInitialization(ref, options);
  grid.useGridRowSelectionPreProcessors(ref, options);
  grid.useGridRowsPreProcessors(ref);
  grid.useGridInitializeState(grid.propsStateInitializer, ref, options);
  grid.useGridInitializeState(grid.rowSelectionStateInitializer, ref, options);
  grid.useGridInitializeState(grid.columnsStateInitializer, ref, options);
  grid.useGridInitializeState(grid.rowsStateInitializer, ref, options);
  grid.useGridInitializeState(grid.paginationStateInitializer, ref, options);
  grid.useGridInitializeState(grid.sortingStateInitializer, ref, options);
  grid.useGridInitializeState(grid.filterStateInitializer, ref, options);
  grid.useGridInitializeState(grid.editingStateInitializer, ref, options);
  grid.useGridInitializeState(grid.focusStateInitializer, ref, options);
  grid.useGridInitializeState(grid.keyboardUseStateInitializer, ref, options);
  grid.useGridInitializeState(grid.columnMenuStateInitializer, ref, options);
  grid.useGridInitializeState(grid.preferencePanelStateInitializer, ref, options);
  grid.useGridInitializeState(grid.columnGroupsStateInitializer, ref, options);
  grid.useGridInitializeState(grid.columnResizeStateInitializer, ref, options);
  grid.useGridInitializeState(grid.rowSpanningStateInitializer, ref, options);
  grid.useGridInitializeState(grid.densityStateInitializer, ref, options);
  grid.useGridInitializeState(grid.virtualizationStateInitializer, ref, options);
  grid.useGridInitializeState(grid.dimensionsStateInitializer, ref, options);
  grid.useGridInitializeState(grid.rowsMetaStateInitializer, ref, options);
  grid.useGridInitializeState(grid.listViewStateInitializer, ref, options);
}

function useRecords(ref: ApiRef, options: Options) {
  grid.useGridKeyboardNavigation(ref, options);
  grid.useGridKeyboardUse(ref);
  grid.useGridRowSelection(ref, options);
  grid.useGridColumns(ref, options);
  grid.useGridRows(ref, options, configuration);
  grid.useGridParamsApi(ref, options, configuration);
  grid.useGridRowSpanning(ref, options);
  grid.useGridColumnSpanning(ref);
  grid.useGridColumnGrouping(ref, options);
  grid.useGridEditing(ref, options, configuration);
  grid.useGridFocus(ref, options);
  grid.useGridPreferencesPanel(ref, options);
  grid.useGridFilter(ref, options, configuration);
  grid.useGridSorting(ref, options);
}

function usePresentation(ref: ApiRef, options: Options) {
  grid.useGridDensity(ref, options);
  grid.useGridColumnResize(ref, options);
  grid.useGridPagination(ref, options);
  grid.useGridScroll(ref);
  grid.useGridColumnMenu(ref);
  grid.useGridCsvExport(ref, options);
  grid.useGridPrintExport(ref, options);
  grid.useGridClipboard(ref, options);
  grid.useGridDimensions(ref, options);
  grid.useGridEvents(ref, options);
  grid.useGridStatePersistence(ref);
  grid.useGridVirtualization(ref, options);
  grid.useGridListView(ref, options);
}

function useDataSource(ref: ApiRef, options: Options) {
  const { api, events, strategyProcessor: strategy, setStrategyAvailability } =
    grid.useGridDataSourceBase(ref, options);
  grid.useGridApiMethod(ref, api.public, 'public');
  grid.useGridRegisterStrategyProcessor(ref, strategy.strategyName, strategy.group, strategy.processor);
  grid.useGridEvent(ref, 'strategyAvailabilityChange', events.strategyAvailabilityChange);
  grid.useGridEvent(ref, 'sortModelChange', events.sortModelChange);
  grid.useGridEvent(ref, 'filterModelChange', events.filterModelChange);
  grid.useGridEvent(ref, 'paginationModelChange', events.paginationModelChange);
  useEffect(() => { setStrategyAvailability(); }, [setStrategyAvailability]);
}

type GridInstance = {
  provider: { privateApiRef: ApiRef; configuration: grid.GridConfiguration; props: Options };
  root: ComponentPropsWithoutRef<typeof GridRoot>;
};

export function useCommunityGrid<R extends GridValidRowModel>(input: DataGridProProps<R>): GridInstance {
  const props = useOptions(input);
  const ref = grid.useGridApiInitialization<ApiRef['current'], GridApi>(input.apiRef, props);
  useInitialState(ref, props);
  useRecords(ref, props);
  useColumnOrder(ref, props);
  usePresentation(ref, props);
  useDataSource(ref, props);

  // All pipeline registrations must be visible on first render, including SSR.
  const ready = useRef(false);
  if (!ready.current) {
    ref.current.runAppliersForPendingProcessors();
    ready.current = true;
  }
  useEffect(() => { ref.current.runAppliersForPendingProcessors(); });

  return {
    provider: { privateApiRef: ref, configuration, props },
    root: {
      ...grid.pickDataAttributes(props),
      className: props.className,
      style: props.style,
      sx: props.sx,
      ...props.slotProps?.root,
    },
  };
}
