'use client';

import { useRef, type RefObject } from 'react';
import {
  useGridApiContext as useCommunityApiContext,
  type GridApi as CommunityApi,
  type GridApiCommon,
  type GridColumnReorderApi,
} from '@mui/x-data-grid';

export type GridApiPro = CommunityApi & GridColumnReorderApi;

/** Use this ref with the extended component to access its column ordering methods. */
export function useGridApiRef() {
  return useRef<GridApiPro | null>(null);
}

export function useGridApiContext<Api extends GridApiCommon = GridApiPro>(): RefObject<Api> {
  return useCommunityApiContext<Api>();
}
