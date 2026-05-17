import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';

import type { AppSettings } from '../entities/settings/model';

type AppState = {
  currentPage: 'files' | 'disks' | 'processes' | 'registry' | 'windows' | 'network' | 'shell' | 'hooks' | 'settings';
  settings: AppSettings | null;
};

const initialState: AppState = {
  currentPage: 'files',
  settings: null
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<AppState['currentPage']>) => {
      state.currentPage = action.payload;
    },
    setSettings: (state, action: PayloadAction<AppSettings>) => {
      state.settings = action.payload;
    }
  }
});

export const { setCurrentPage, setSettings } = appSlice.actions;

export const store = configureStore({
  reducer: {
    app: appSlice.reducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
