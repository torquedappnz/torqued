export const CATEGORIES = ['job_types', 'customers', 'vehicles', 'inventory', 'quotes', 'jobs', 'invoices', 'invoice_items'] as const;   // import order
export type Category = typeof CATEGORIES[number];
export const CATEGORY_LABEL: Record<Category | 'ignore', string> = {
  job_types: 'Job types', customers: 'Customers', vehicles: 'Vehicles', inventory: 'Inventory', quotes: 'Quotes',
  jobs: 'Jobs', invoices: 'Invoices', invoice_items: 'Invoice lines', ignore: 'Not imported',
};
/** Torqued field → the workshop's column header. */
export type Mapping = Record<string, string>;
export interface Table { category: Category; headers: string[]; rows: string[][]; mapping: Mapping; }
export type Links = Partial<Record<'customer' | 'vehicle' | 'job' | 'invoice', string>>;
/** One thing to import. `key` identifies it in the source, so importing twice doesn't duplicate it. */
export interface Rec { category: Category; row: number; key: string; data: Record<string, any>; links: Links; warnings: WarningCode[]; }
export type WarningCode =
  | 'duplicate_customer' | 'merged_in_file' | 'vehicle_no_customer' | 'bad_rego' | 'invoice_no_job' | 'bad_date' | 'items_no_invoice' | 'missing_required';
export const WARNING_LABEL: Record<WarningCode, string> = {
  duplicate_customer: 'Same phone or email as another customer (kept separate, names differ)',
  merged_in_file: 'Listed twice in your export, imported once',
  vehicle_no_customer: 'Vehicle with no matching customer',
  bad_rego: 'Plate doesn’t look like a NZ registration',
  invoice_no_job: 'Invoice with no matching job',
  bad_date: 'Date couldn’t be read',
  items_no_invoice: 'Invoice line with no matching invoice (skipped)',
  missing_required: 'Row is missing something essential (skipped)',
};
