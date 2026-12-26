// Compile the entry points used by existing applications against emitted declarations.
import { DataGridPro, GridActionsCellItem, useGridApiRef, getGridDefaultColumnTypes } from '@orvessaccd/x-data-grid-pro';
import type { GridApi, GridColDef, GridRowModel } from '@orvessaccd/x-data-grid-pro';
import type { GridStateColDef } from '@orvessaccd/x-data-grid-pro/internals';
import material from '@orvessaccd/x-data-grid-pro/material';
import { zhCN } from '@orvessaccd/x-data-grid-pro/locales';
import { DataGridPro as DirectImport } from '@orvessaccd/x-data-grid-pro/DataGridPro';

export type CompatibleColumns = [GridColDef, GridStateColDef, GridRowModel, GridApi];
export const consumer = {
  DataGridPro, DirectImport, GridActionsCellItem, getGridDefaultColumnTypes, useGridApiRef, material, zhCN,
};
