import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';

type AppState = {
  currentPage: 'files' | 'disks' | 'processes' | 'registry' | 'windows' | 'network' | 'shell' | 'hooks' | 'settings';
};

const initialState: AppState = {
  currentPage: 'files'
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<AppState['currentPage']>) => {
      state.currentPage = action.payload;
    }
  }
});

export const { setCurrentPage } = appSlice.actions;

export const store = configureStore({
  reducer: {
    app: appSlice.reducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
