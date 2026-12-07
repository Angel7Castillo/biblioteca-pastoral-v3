export type SqlBindValue = string | number | boolean | null | Uint8Array;

export interface SqlExecuteResult {
  readonly rowsAffected: number;
}

export interface ISqlStorageEngine {
  initialize(): Promise<void>;
  execute(sql: string, params?: readonly SqlBindValue[]): Promise<SqlExecuteResult>;
  select<T extends Record<string, unknown>>(sql: string, params?: readonly SqlBindValue[]): Promise<readonly T[]>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}
