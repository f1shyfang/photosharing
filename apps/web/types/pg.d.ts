declare module "pg" {
  export class Pool {
    constructor(options: unknown);
    query<T extends Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
    connect(): Promise<{
      query<T extends Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
      release(): void;
    }>;
  }
}
