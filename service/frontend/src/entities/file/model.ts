export type FileEntry = {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size: number;
  modified: string;
  extension: string;
  deletable?: boolean;
};

export type FileContent = {
  path: string;
  content: string;
  size: number;
  truncated: boolean;
};
