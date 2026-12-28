import type { AnyRelations } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export type Database<TRelations extends AnyRelations> =
  NodePgDatabase<TRelations>;

export type DatabaseTransaction<TRelations extends AnyRelations> = Parameters<
  Parameters<Database<TRelations>['transaction']>[0]
>[0];

export type DatabaseExecutor<TRelations extends AnyRelations> =
  Database<TRelations> | DatabaseTransaction<TRelations>;
