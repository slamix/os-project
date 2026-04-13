export type ProcessInfo = {
  pid: number;
  parentPid: number;
  name: string;
  threads: number;
};

export type ThreadInfo = {
  threadId: number;
  ownerProcessId: number;
};
