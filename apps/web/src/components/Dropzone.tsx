import { useCallback, useRef, useState } from 'react';
import { humanSize } from '../api.ts';

interface DropzoneProps {
  accept: string;
  kindLabel: string;
  multiple: boolean;
  maxFiles: number;
  files: File[];
  onChange(files: File[]): void;
  onError(message: string): void;
  disabled?: boolean;
}

function matchesAccept(file: File, tokens: string[]): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    const value = token.trim().toLowerCase();
    if (!value) return false;
    if (value.startsWith('.')) return name.endsWith(value);
    if (value.includes('/*')) return type.startsWith(value.slice(0, value.indexOf('/*')));
    return type === value;
  });
}

export function Dropzone({ accept, kindLabel, multiple, maxFiles, files, onChange, onError, disabled = false }: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const tokens = accept.split(',');

  const addFiles = useCallback(
    (incoming: FileList | null) => {
      if (disabled || !incoming) return;
      const picked = [...incoming];
      const accepted = picked.filter((file) => matchesAccept(file, tokens));
      if (accepted.length !== picked.length) {
        onError(`Only ${kindLabel} files are supported here.`);
      }
      const next = multiple ? [...files, ...accepted].slice(0, maxFiles) : accepted.slice(0, maxFiles);
      if (multiple && files.length + accepted.length > maxFiles) {
        onError(`At most ${maxFiles} files are allowed.`);
      }
      onChange(next);
    },
    [files, kindLabel, maxFiles, multiple, onChange, onError, tokens],
  );

  const remove = (index: number) => onChange(files.filter((_, i) => i !== index));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    const a = next[index];
    const b = next[target];
    if (a && b) {
      next[index] = b;
      next[target] = a;
      onChange(next);
    }
  };

  return (
    <div>
      <div
        className={`dropzone${dragging ? ' dropzone--active' : ''}${disabled ? ' dropzone--off' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(event) => {
          // Ignore dragleave events fired when moving over children; they would
          // otherwise make the highlight flicker while dragging.
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        role="button"
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) inputRef.current?.click();
        }}
      >
        <strong>Choose {multiple ? `${kindLabel} files` : `a ${kindLabel} file`}</strong>
        <span>or drop {multiple ? 'them' : 'it'} here</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          disabled={disabled}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="filelist">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              <span className="filelist__name">
                {multiple && <b className="filelist__index">{index + 1}</b>}
                {file.name}
              </span>
              <span className="filelist__meta">{humanSize(file.size)}</span>
              {multiple && (
                <span className="filelist__actions">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === files.length - 1} aria-label="Move down">↓</button>
                </span>
              )}
              <button type="button" className="filelist__remove" onClick={() => remove(index)} aria-label="Remove">✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
