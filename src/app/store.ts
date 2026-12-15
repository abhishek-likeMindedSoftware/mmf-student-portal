import { sessionSlice } from '@shared';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../api';
import { compareSlice } from '../features/compare/compareSlice';

export const store = configureStore({
  reducer: { session: sessionSlice.reducer, compare: compareSlice.reducer, [baseApi.reducerPath]: baseApi.reducer },
  middleware: getDefault => getDefault().concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
