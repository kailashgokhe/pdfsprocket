export type ToolCategory =
  | 'organize'
  | 'optimize'
  | 'convert-to-pdf'
  | 'convert-from-pdf'
  | 'edit'
  | 'security'
  | 'ai';

export interface UploadedFile {
  readonly fieldName: string;
  readonly filename: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
}

export interface ToolContext {
  readonly jobId: string;
  readonly toolId: string;
  readonly files: readonly UploadedFile[];
  readonly options: Record<string, unknown>;
  readonly workspace: WorkspaceHandle;
}

export interface OutputFile {
  readonly filename: string;
  readonly contentType: string;
  readonly bytes: Uint8Array;
}

export interface ToolResult {
  readonly files: readonly OutputFile[];
  readonly warnings?: readonly string[];
}

export interface ToolDescriptor {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly category: ToolCategory;
  readonly minFiles: number;
  readonly maxFiles: number;
  readonly maxBytesPerFile: number;
  readonly optionsSchema?: { parse(value: unknown): unknown };
}

export interface ToolHandler {
  readonly descriptor: ToolDescriptor;
  run(ctx: ToolContext): Promise<ToolResult>;
}

export interface WorkspaceHandle {
  readonly dir: string;
  path(...segments: string[]): string;
  write(name: string, data: Uint8Array): Promise<string>;
}

export type JobState = 'queued' | 'processing' | 'done' | 'failed';

export interface JobSnapshot {
  readonly jobId: string;
  readonly toolId: string;
  readonly state: JobState;
  readonly createdAt: number;
  readonly startedAt?: number;
  readonly finishedAt?: number;
  readonly error?: { readonly code: string; readonly message: string };
  readonly result?: { readonly files: readonly { filename: string; contentType: string; size: number }[]; readonly warnings?: readonly string[] };
}
