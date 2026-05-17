export type NativeWindow = {
  hwnd: number;
  title: string;
  pid: number;
  visible: boolean;
  minimized: boolean;
};

export type LaunchableApp = {
  id: string;
  name: string;
  command: string;
  matchNames: string[];
};
