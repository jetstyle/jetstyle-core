import { pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core'
import { drizzle } from 'drizzle-orm/pg-proxy'
import { describe, expect, test } from 'vitest'

import { crudList, ListQueryValidator } from '../src/index.js'

const TableItems = pgTable('items', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 256 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  tenant: varchar('tenant', { length: 256 }).notNull(),
})

function recordingDb() {
  const queries: Array<string> = []
  const db = drizzle(async (sql) => {
    queries.push(sql)
    return { rows: [] }
  })
  return { db, queries }
}

function listQuery(params: Record<string, string>) {
  return ListQueryValidator.parse(params)
}

describe('crudList sorting', () => {
  test('sorts by id descending by default', async () => {
    const { db, queries } = recordingDb()
    await crudList(db, TableItems, listQuery({}))
    expect(queries[0]).toContain('order by "items"."id" desc')
  })

  test('sorts by a column the table has', async () => {
    const { db, queries } = recordingDb()
    await crudList(db, TableItems, listQuery({ sortby: 'createdAt', sortdir: 'asc' }))
    expect(queries[0]).toContain('order by "items"."created_at" asc')
  })

  test('falls back to id when the table has no column for sortby', async () => {
    const { db, queries } = recordingDb()
    await crudList(db, TableItems, listQuery({ sortby: 'price', sortdir: 'asc' }))
    expect(queries[0]).toContain('order by "items"."id" asc')
  })

  test('keeps the custom order when one is given', async () => {
    const { db, queries } = recordingDb()
    await crudList(db, TableItems, listQuery({ sortby: 'price' }), null, undefined, TableItems.createdAt)
    expect(queries[0]).toContain('order by "items"."created_at", "items"."id" asc')
  })
})
