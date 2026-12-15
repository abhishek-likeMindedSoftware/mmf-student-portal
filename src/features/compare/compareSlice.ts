import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export const MAX_COMPARE = 3;
interface CompareState { slugs: string[] }

/** The offers the student picked to compare. Holds at most three; a fourth is refused by the caller (plan 11). */
export const compareSlice = createSlice({
  name: 'compare',
  initialState: { slugs: [] } as CompareState,
  reducers: {
    toggled(state, { payload }: PayloadAction<string>) {
      if (state.slugs.includes(payload)) state.slugs = state.slugs.filter(s => s !== payload);
      else if (state.slugs.length < MAX_COMPARE) state.slugs.push(payload);
    },
    cleared(state) { state.slugs = []; },
    replaced(state, { payload }: PayloadAction<string[]>) { state.slugs = payload.slice(0, MAX_COMPARE); },
  },
});

export const { toggled, cleared, replaced } = compareSlice.actions;
export const selectCompare = (s: { compare: CompareState }) => s.compare.slugs;
