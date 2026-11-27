export type DatabaseStatus = "online" | "offline";

export interface DatabaseTableInfo {
  name: string;
  rows: string;
  size: string;
}

export interface DatabaseAccount {
  id: string;
  name: string;
  engine: string;
  version: string;
  host: string;
  user: string;
  database: string;
  schema: string;
  status: DatabaseStatus;
  latency?: number;
  tone: "signal" | "warning" | "success" | "muted";
  tables: DatabaseTableInfo[];
}

export const databaseAccounts: DatabaseAccount[] = [
  {
    id: "prod-postgres",
    name: "Production",
    engine: "PostgreSQL",
    version: "16.3",
    host: "10.24.8.21:5432",
    user: "postgres",
    database: "app_prod",
    schema: "public",
    status: "online",
    latency: 22,
    tone: "signal",
    tables: [
      { name: "users", rows: "48,201", size: "24 MB" },
      { name: "accounts", rows: "12,802", size: "8.2 MB" },
      { name: "sessions", rows: "184,201", size: "96 MB" },
      { name: "audit_log", rows: "2.1M", size: "840 MB" },
      { name: "invoices", rows: "31,440", size: "42 MB" },
    ],
  },
  {
    id: "staging-postgres",
    name: "Staging",
    engine: "PostgreSQL",
    version: "16.2",
    host: "10.24.12.8:5432",
    user: "deploy",
    database: "app_staging",
    schema: "public",
    status: "online",
    latency: 34,
    tone: "warning",
    tables: [
      { name: "users", rows: "3,120", size: "1.8 MB" },
      { name: "events", rows: "88,301", size: "24 MB" },
      { name: "job_runs", rows: "12,408", size: "6.4 MB" },
    ],
  },
  {
    id: "analytics-mysql",
    name: "Analytics",
    engine: "MySQL",
    version: "8.4",
    host: "10.24.20.5:3306",
    user: "analyst",
    database: "warehouse",
    schema: "reporting",
    status: "online",
    latency: 61,
    tone: "success",
    tables: [
      { name: "page_views", rows: "18.4M", size: "2.4 GB" },
      { name: "events", rows: "7.2M", size: "1.1 GB" },
      { name: "revenue_daily", rows: "730", size: "48 KB" },
    ],
  },
  {
    id: "local-sqlite",
    name: "Local dev",
    engine: "SQLite",
    version: "3.46",
    host: "~/pengudeck/dev.db",
    user: "local",
    database: "dev",
    schema: "main",
    status: "offline",
    tone: "muted",
    tables: [
      { name: "prototypes", rows: "24", size: "12 KB" },
      { name: "test_runs", rows: "840", size: "1.1 MB" },
    ],
  },
];

export function getDatabaseAccount(id: string): DatabaseAccount {
  return databaseAccounts.find((account) => account.id === id) ?? databaseAccounts[0];
}
