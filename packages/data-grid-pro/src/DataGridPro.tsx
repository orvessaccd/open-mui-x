'use client';

import { forwardRef, memo, type JSX, type Ref, type RefAttributes } from 'react';
import { useThemeProps } from '@mui/material/styles';
import {
  GridContextProvider,
  GridRoot,
  type DataGridProps,
  type GridListViewColDef,
  type GridValidRowModel,
} from '@mui/x-data-grid';
import { useCommunityGrid } from './community.js';

/** The verified subset. Keep unimplemented features out of the public type. */
export type DataGridProProps<R extends GridValidRowModel = GridValidRowModel> =
  Omit<DataGridProps<R>, 'pagination'> & {
    multipleColumnsSortingMode?: 'withModifierKey' | 'always';
    disableMultipleColumnsSorting?: boolean;
    disableMultipleColumnsFiltering?: boolean;
    disableColumnReorder?: boolean;
    keepColumnPositionIfDraggedOutside?: boolean;
    pagination?: boolean;
    listView?: boolean;
    listViewColumn?: GridListViewColDef<R>;
    checkboxSelectionVisibleOnly?: boolean;
    hideFooterRowCount?: boolean;
    throttleRowsMs?: number;
  };

function Table<R extends GridValidRowModel>(input: DataGridProProps<R>, ref: Ref<HTMLDivElement>) {
  const options = useThemeProps({ props: input, name: 'MuiDataGrid' });
  const { provider, root } = useCommunityGrid(options);
  return (
    <GridContextProvider {...provider}>
      <GridRoot {...root} ref={ref} />
    </GridContextProvider>
  );
}

type TableComponent = <R extends GridValidRowModel = GridValidRowModel>(
  props: DataGridProProps<R> & RefAttributes<HTMLDivElement>,
) => JSX.Element;

export const DataGridPro = memo(forwardRef(Table)) as TableComponent;
