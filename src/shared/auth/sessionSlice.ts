import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MeDto } from '../api/types';

export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';
export interface SessionState {
  status: SessionStatus;
  user: MeDto | null;
  /** Where to send the user after sign-in (the page that bounced them to /login). */
  returnTo: string | null;
}

const initialState: SessionState = { status: 'unknown', user: null, returnTo: null };

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<MeDto>) {
      state.status = 'authenticated';
      state.user = action.payload;
    },
    signedOut(state) {
      state.status = 'anonymous';
      state.user = null;
    },
    returnToSaved(state, action: PayloadAction<string | null>) {
      state.returnTo = action.payload;
    },
  },
});

export const { signedIn, signedOut, returnToSaved } = sessionSlice.actions;

type WithSession = { session: SessionState };
export const selectSession = (s: WithSession) => s.session;
export const selectUser = (s: WithSession) => s.session.user;
