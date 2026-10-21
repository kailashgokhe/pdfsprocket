export interface ToolSummary {
  id: string;
  title: string;
  summary: string;
  category: string;
  available?: boolean;
  limits: { minFiles: number; maxFiles: number; maxBytesPerFile: number };
}

export interface JobFile {
  filename: string;
  contentType: string;
  size: number;
}

export interface JobSnapshot {
  jobId: string;
  toolId: string;
  state: 'queued' | 'processing' | 'done' | 'failed';
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  error?: { code: string; message: string };
  result?: { files: JobFile[]; warnings?: string[] };
}

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } };
    return new ApiError(body.error?.code ?? 'UNKNOWN', body.error?.message ?? response.statusText);
  } catch {
    return new ApiError('UNKNOWN', response.statusText || 'Request failed');
  }
}

export async function fetchTools(): Promise<ToolSummary[]> {
  const response = await fetch('/api/tools');
  if (!response.ok) throw await readError(response);
  const body = (await response.json()) as { tools: ToolSummary[] };
  return body.tools;
}

export async function createJob(toolId: string, files: File[], options: Record<string, unknown>): Promise<string> {
  const form = new FormData();
  for (const file of files) form.append('files', file, file.name);
  form.append('options', JSON.stringify(options));

  const response = await fetch(`/api/tools/${toolId}/jobs`, { method: 'POST', body: form });
  if (!response.ok) throw await readError(response);
  const body = (await response.json()) as { jobId: string };
  return body.jobId;
}

export async function fetchJob(jobId: string): Promise<JobSnapshot> {
  const response = await fetch(`/api/jobs/${jobId}`);
  if (!response.ok) throw await readError(response);
  return (await response.json()) as JobSnapshot;
}

export function downloadUrl(jobId: string, index = 0): string {
  return `/api/jobs/${jobId}/download?index=${index}`;
}

export function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
