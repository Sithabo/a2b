import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Staff review of import customs documents:
 * - a new load status IN_REVIEW (import submitted, waiting for staff)
 * - a review state on each load document
 *
 * The status lists are spelled out rather than imported from @a2b/core, so this
 * migration keeps meaning the same thing when the shared list changes again.
 */
const STATUSES = [
  'DRAFT',
  'IN_REVIEW',
  'OPEN',
  'MATCHED',
  'SECURED',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
]
const PREVIOUS_STATUSES = STATUSES.filter((s) => s !== 'IN_REVIEW')

const STATUS_COLUMNS = [
  { table: 'loads', column: 'status' },
  { table: 'load_events', column: 'from_status' },
  { table: 'load_events', column: 'to_status' },
]

export default class extends BaseSchema {
  private allowStatuses(statuses: string[]) {
    const list = statuses.map((s) => `'${s}'`).join(', ')
    for (const { table, column } of STATUS_COLUMNS) {
      // Knex enums are text columns with a <table>_<column>_check constraint
      this.schema.raw(`ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${table}_${column}_check`)
      this.schema.raw(
        `ALTER TABLE ${table} ADD CONSTRAINT ${table}_${column}_check CHECK (${column} IN (${list}))`
      )
    }
  }

  async up() {
    this.allowStatuses(STATUSES)

    this.schema.alterTable('load_documents', (table) => {
      table
        .enum('review_status', ['PENDING', 'APPROVED', 'REJECTED'])
        .notNullable()
        .defaultTo('PENDING')
      /** Why staff rejected it, shown to the shipper. */
      table.string('review_note', 500).nullable()
      table.integer('reviewed_by').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.timestamp('reviewed_at').nullable()
      table.index(['reviewed_by'])
    })
  }

  async down() {
    this.schema.raw(`UPDATE loads SET status = 'DRAFT' WHERE status = 'IN_REVIEW'`)
    this.schema.raw(
      `DELETE FROM load_events WHERE to_status = 'IN_REVIEW' OR from_status = 'IN_REVIEW'`
    )
    this.allowStatuses(PREVIOUS_STATUSES)

    this.schema.alterTable('load_documents', (table) => {
      table.dropColumn('review_status')
      table.dropColumn('review_note')
      table.dropColumn('reviewed_by')
      table.dropColumn('reviewed_at')
    })
  }
}
