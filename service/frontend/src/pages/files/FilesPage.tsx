import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import type { FileContent, FileEntry } from '../../entities/file/model';
import type { RootState } from '../../app/store';
import { api } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/i18n';
import { Panel } from '../../shared/ui/Panel';

const textPreviewExtensions = new Set([
  '.txt',
  '.md',
  '.json',
  '.xml',
  '.csv',
  '.log',
  '.ini',
  '.yaml',
  '.yml',
  '.go',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.css',
  '.html',
  '.docx'
]);

const browserPreviewMimeTypes: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

const protectedPathParts = [
  ':\\$recycle.bin',
  ':\\$winreagent',
  ':\\boot',
  ':\\documents and settings',
  ':\\program files',
  ':\\program files (x86)',
  ':\\programdata',
  ':\\recovery',
  ':\\system volume information',
  ':\\windows'
];

export function FilesPage() {
  const { t, formatError } = useI18n();
  const settings = useSelector((state: RootState) => state.app.settings);
  const defaultPath = settings?.defaultFilePath || 'C:\\';
  const [path, setPath] = useState(defaultPath);
  const [loadedPath, setLoadedPath] = useState(defaultPath);
  const [newDirectory, setNewDirectory] = useState('');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [suggestions, setSuggestions] = useState<FileEntry[]>([]);
  const [preview, setPreview] = useState<FileContent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FileEntry | null>(null);
  const [message, setMessage] = useState('');

  const directories = useMemo(() => files.filter((item) => item.type === 'directory'), [files]);
  const regularFiles = useMemo(() => files.filter((item) => item.type !== 'directory'), [files]);

  // load держит input пути и реально загруженный путь синхронизированными.
  const load = async (targetPath = path) => {
    setMessage('');
    try {
      const nextFiles = await api.getFiles(targetPath);
      setFiles(nextFiles);
      setLoadedPath(targetPath);
      setPath(targetPath);
      setSuggestions([]);
    } catch (err) {
      setFiles([]);
      setMessage(formatError(err, 'files.loadError'));
    }
  };

  const createDirectory = async () => {
    if (!newDirectory.trim()) {
      return;
    }
    setMessage('');
    try {
      await api.createDirectory(newDirectory);
      setNewDirectory('');
      await load(loadedPath);
    } catch (err) {
      setMessage(formatError(err, 'files.createError'));
    }
  };

  // confirmDelete вызывается только после модального подтверждения удаления.
  const confirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setMessage('');
    try {
      await api.deletePath(deleteTarget.path);
      setDeleteTarget(null);
      setFiles((current) => current.filter((item) => item.path !== deleteTarget.path));
      if (preview?.path === deleteTarget.path) {
        setPreview(null);
      }
      window.setTimeout(() => void load(loadedPath), 300);
    } catch (err) {
      setMessage(formatError(err, 'files.deleteError'));
    }
  };

  // openFile выбирает режим предпросмотра: текст в модалке, браузерные форматы в новой вкладке.
  const openFile = async (target: FileEntry) => {
    setMessage('');
    try {
      if (canPreviewAsText(target)) {
        setPreview(await api.getFileContent(target.path));
        return;
      }
      const blob = await api.getRawFile(target.path);
      const typedBlob = new Blob([blob], { type: browserPreviewMimeTypes[target.extension.toLowerCase()] ?? blob.type });
      const url = URL.createObjectURL(typedBlob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setPreview(null);
      setMessage(formatError(err, 'files.previewError'));
    }
  };

  const openEntry = (entry: FileEntry) => {
    if (entry.type === 'directory') {
      void load(entry.path);
      return;
    }
    void openFile(entry);
  };

  const goUp = () => {
    const parent = parentPath(loadedPath);
    if (parent) {
      void load(parent);
    }
  };

  // Подсказки строятся по содержимому родительской папки с небольшим debounce.
  useEffect(() => {
    void load(defaultPath);
  }, [defaultPath]);

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      const base = parentPath(path) || path;
      if (!base || base === path) {
        setSuggestions([]);
        return;
      }
      try {
        const entries = await api.getFiles(base);
        const query = leafName(path).toLowerCase();
        setSuggestions(entries.filter((entry) => entry.name.toLowerCase().startsWith(query)).slice(0, 8));
      } catch {
        setSuggestions([]);
      }
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [path]);

  return (
    <div className="grid gap-5">
      <Panel title={t('files.title')} actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700" onClick={() => load(path)}>{t('common.refresh')}</button>}>
        <div className="grid gap-4">
          <div className="relative">
            <label className="mb-1 block text-sm font-medium text-slate-600">{t('files.currentPath')}</label>
            <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:border-blue-400 hover:text-blue-700" onClick={goUp}>{t('files.up')}</button>
              <input className="min-w-0 rounded-md border border-slate-300 px-3 py-2" value={path} onChange={(event) => setPath(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && void load(path)} />
              <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100" onClick={() => load(path)}>{t('files.open')}</button>
            </div>
            {suggestions.length > 0 && (
              <div className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-md border border-slate-200 bg-white shadow-lg">
                {suggestions.map((item) => (
                  <button className="block w-full px-3 py-2 text-left text-sm hover:bg-blue-50" key={item.path} onClick={() => openEntry(item)}>
                    <span className="font-medium">{item.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{item.type}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input className="min-w-0 rounded-md border border-slate-300 px-3 py-2" placeholder={t('files.newDirectory')} value={newDirectory} onChange={(event) => setNewDirectory(event.target.value)} />
            <button className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700" onClick={createDirectory}>{t('files.create')}</button>
          </div>

          <div className="flex flex-wrap gap-2 text-sm">
            {pathParts(loadedPath).map((part) => (
              <button className="max-w-full truncate rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:border-blue-300 hover:text-blue-700" key={part.path} onClick={() => load(part.path)}>
                {part.label}
              </button>
            ))}
          </div>
        </div>

        {message && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{message}</p>}
      </Panel>

      <Panel title={t('files.explorer')}>
        <div className="grid h-[calc(100vh-420px)] min-h-[420px] gap-4 lg:grid-cols-2">
          <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase text-slate-500">{t('files.folders')}</h3>
              <span className="text-xs text-slate-400">{directories.length}</span>
            </div>
            <div className="grid min-h-0 content-start gap-2 overflow-auto pr-1">
              {directories.map((item) => (
                <button className="min-w-0 rounded-md border border-slate-200 p-3 text-left hover:border-blue-300 hover:bg-blue-50" key={item.path} onClick={() => load(item.path)}>
                  <span className="block truncate font-medium text-slate-900">{item.name}</span>
                  <span className="mt-1 block truncate text-xs text-slate-500">{item.path}</span>
                  {!isDeletablePath(item.path) && <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t('files.protected')}</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase text-slate-500">{t('files.fileList')}</h3>
              <span className="text-xs text-slate-400">{regularFiles.length}</span>
            </div>
            <div className="grid min-h-0 content-start gap-2 overflow-auto pr-1">
              {regularFiles.map((item) => (
                <article className="min-w-0 rounded-md border border-slate-200 p-3" key={item.path}>
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h4 className="truncate font-medium text-slate-900">{item.name}</h4>
                        {!isDeletablePath(item.path) && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t('files.protected')}</span>}
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">{item.modified}</p>
                    </div>
                    <span className="shrink-0 rounded bg-slate-50 px-2 py-1 text-xs text-slate-500">{formatSize(item.size)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:border-blue-400 hover:text-blue-700" onClick={() => openFile(item)}>{t('files.preview')}</button>
                    <button
                      className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                      disabled={!isDeletablePath(item.path)}
                      onClick={() => setDeleteTarget(item)}
                    >
                      {t('files.delete')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </Panel>

      {preview && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
          <div className="flex max-h-[88vh] w-full max-w-5xl flex-col rounded-md bg-white shadow-xl">
            <div className="border-b border-slate-200 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-slate-900">{t('files.preview')}</h3>
                  <p className="mt-1 truncate text-sm text-slate-500">{preview.path}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatSize(preview.size)}{preview.truncated ? ` · ${t('files.truncated')}` : ''}</p>
                </div>
                <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:border-blue-400 hover:text-blue-700" onClick={() => setPreview(null)}>{t('files.closePreview')}</button>
              </div>
            </div>
            <div className="min-h-0 overflow-auto p-5">
              <pre className="min-h-[360px] overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-950 p-4 text-xs leading-5 text-slate-100">{preview.content}</pre>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">{t('files.deleteTitle')}</h3>
            <p className="mt-2 text-sm text-slate-600">{t('files.deleteText')}</p>
            <p className="mt-3 break-all rounded-md bg-slate-50 p-3 text-sm text-slate-700">{deleteTarget.path}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium" onClick={() => setDeleteTarget(null)}>{t('files.cancel')}</button>
              <button className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700" onClick={confirmDelete}>{t('files.delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// parentPath возвращает путь на уровень выше с учётом корня диска Windows.
function parentPath(value: string) {
  const normalized = value.replace(/\//g, '\\').replace(/\\+$/, '');
  if (/^[A-Za-z]:$/.test(normalized)) {
    return `${normalized}\\`;
  }
  const index = normalized.lastIndexOf('\\');
  if (index < 0) {
    return '';
  }
  if (index === 2) {
    return `${normalized.slice(0, 2)}\\`;
  }
  return normalized.slice(0, index);
}

function leafName(value: string) {
  const normalized = value.replace(/\//g, '\\').replace(/\\+$/, '');
  const index = normalized.lastIndexOf('\\');
  return index >= 0 ? normalized.slice(index + 1) : normalized;
}

// pathParts строит хлебные крошки для текущего пути.
function pathParts(value: string) {
  const normalized = value.replace(/\//g, '\\').replace(/\\+$/, '');
  const drive = normalized.match(/^[A-Za-z]:/)?.[0];
  if (!drive) {
    return [{ label: normalized, path: value }];
  }
  const parts = normalized.slice(3).split('\\').filter(Boolean);
  const result = [{ label: `${drive}\\`, path: `${drive}\\` }];
  let current = `${drive}\\`;
  for (const part of parts) {
    current = `${current}${current.endsWith('\\') ? '' : '\\'}${part}`;
    result.push({ label: part, path: current });
  }
  return result;
}

function formatSize(value: number) {
  if (value < 1024) {
    return `${value} B`;
  }
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KiB`;
  }
  return `${(value / 1024 / 1024).toFixed(1)} MiB`;
}

function canPreviewAsText(file: FileEntry) {
  return textPreviewExtensions.has(file.extension.toLowerCase());
}

// isDeletablePath дублирует frontend-защиту; окончательное решение всё равно принимает backend.
function isDeletablePath(path: string) {
  const normalized = path.replace(/\//g, '\\').toLowerCase();
  if (/^[a-z]:\\?$/.test(normalized)) {
    return false;
  }
  return !protectedPathParts.some((part) => normalized.includes(part));
}
