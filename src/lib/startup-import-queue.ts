export type ImportJobStatus = "queued" | "processing" | "completed" | "failed";

export type ImportJobError = {
  row: number;
  message: string;
};

export type ImportJob = {
  id: string;
  fileName: string;
  status: ImportJobStatus;
  totalRows: number;
  processedRows: number;
  upserted: number;
  failedRows: number;
  skippedRows: number;
  errors: ImportJobError[];
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  message?: string;
};

const jobs = new Map<string, ImportJob>();
const MAX_ERRORS_STORED = 200;
const JOB_TTL_MS = 60 * 60 * 1000;

function cleanupExpiredJobs() {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    if (!job.finishedAt) continue;
    const finishedAt = new Date(job.finishedAt).getTime();
    if (now - finishedAt > JOB_TTL_MS) {
      jobs.delete(id);
    }
  }
}

export function createImportJob(id: string, fileName: string, totalRows: number): ImportJob {
  cleanupExpiredJobs();

  const job: ImportJob = {
    id,
    fileName,
    status: "queued",
    totalRows,
    processedRows: 0,
    upserted: 0,
    failedRows: 0,
    skippedRows: 0,
    errors: [],
    createdAt: new Date().toISOString(),
    message: "Import queued",
  };

  jobs.set(id, job);
  return job;
}

export function getImportJob(id: string): ImportJob | null {
  cleanupExpiredJobs();
  return jobs.get(id) ?? null;
}

export function updateImportJob(id: string, updates: Partial<ImportJob>): ImportJob | null {
  const current = jobs.get(id);
  if (!current) return null;

  const next: ImportJob = {
    ...current,
    ...updates,
  };

  jobs.set(id, next);
  return next;
}

export function appendImportJobError(id: string, error: ImportJobError): ImportJob | null {
  const current = jobs.get(id);
  if (!current) return null;

  const nextErrors =
    current.errors.length >= MAX_ERRORS_STORED
      ? current.errors
      : [...current.errors, error];

  const next: ImportJob = {
    ...current,
    errors: nextErrors,
  };

  jobs.set(id, next);
  return next;
}
