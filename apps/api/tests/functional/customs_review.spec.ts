import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import drive from '@adonisjs/drive/services/main'
import type { ApiClient } from '@japa/api-client'
import type User from '#models/user'
import Load from '#models/load'
import LoadEvent from '#models/load_event'
import { sms } from '#services/sms/index'
import { dataOf, makeLoad, makeUser } from '#tests/helpers'

/** What a Guyana general-cargo import needs (no sector or waiver documents). */
const REQUIRED = ['bill_of_lading', 'commercial_invoice', 'customs_declaration', 'import_license']

function upload(client: ApiClient, shipper: User, loadId: number, requirementId: string) {
  return client
    .post(`/api/v1/loads/${loadId}/documents`)
    .field('requirementId', requirementId)
    .file('file', Buffer.from('%PDF-1.4 scan'), {
      filename: `${requirementId}.pdf`,
      contentType: 'application/pdf',
    })
    .loginAs(shipper)
}

/** An import with every required document uploaded and submitted: IN_REVIEW. */
async function submittedImport(client: ApiClient) {
  const shipper = await makeUser('shipper', 'GY')
  const load = await makeLoad(shipper, {
    isImport: true,
    containerId: 'CON-GY-11111',
    cargo: { type: 'GENERAL_CARGO' },
  })
  const requirements = await client.get(`/api/v1/loads/${load.id}/requirements`).loginAs(shipper)
  const missing: string[] = dataOf(requirements).missing.map((d: { id: string }) => d.id)
  for (const id of missing) (await upload(client, shipper, load.id, id)).assertStatus(201)
  const published = await client.post(`/api/v1/loads/${load.id}/publish`).loginAs(shipper)
  published.assertStatus(200)
  return { shipper, load, required: missing }
}

async function documentsOf(client: ApiClient, shipper: User, loadId: number) {
  const docs = await client.get(`/api/v1/loads/${loadId}/documents`).loginAs(shipper)
  return dataOf(docs) as {
    id: number
    requirementId: string
    reviewStatus: string
    reviewNote: string | null
  }[]
}

function review(
  client: ApiClient,
  admin: User,
  loadId: number,
  documentId: number,
  body: { decision: 'APPROVED' | 'REJECTED'; note?: string }
) {
  return client
    .post(`/api/v1/admin/loads/${loadId}/documents/${documentId}/review`)
    .json(body)
    .loginAs(admin)
}

test.group('Customs review', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    drive.fake('fs')
    return () => drive.restore('fs')
  })
  /** Captures texts instead of logging them. */
  let texts: { to: string; message: string }[] = []
  group.each.setup(() => {
    texts = []
    const send = sms.send
    sms.send = async (to: string, message: string) => {
      texts.push({ to, message })
    }
    return () => {
      sms.send = send
    }
  })

  test('domestic loads skip the review; imports wait in it', async ({ client, assert }) => {
    const shipper = await makeUser('shipper', 'GY')
    const domestic = await makeLoad(shipper)
    const opened = await client.post(`/api/v1/loads/${domestic.id}/publish`).loginAs(shipper)
    opened.assertBodyContains({ data: { status: 'OPEN' } })

    const { load, required } = await submittedImport(client)
    assert.sameMembers(required, REQUIRED)
    await load.refresh()
    assert.equal(load.status, 'IN_REVIEW')
    assert.isNull(load.postedAt, 'not on the board yet')
  })

  test('approving every document puts the load on the board and texts the shipper', async ({
    client,
    assert,
  }) => {
    const admin = await makeUser('admin')
    const { shipper, load } = await submittedImport(client)
    const docs = await documentsOf(client, shipper, load.id)
    assert.isTrue(docs.every((d) => d.reviewStatus === 'PENDING'))

    for (const [i, doc] of docs.entries()) {
      const response = await review(client, admin, load.id, doc.id, { decision: 'APPROVED' })
      response.assertStatus(200)
      const last = i === docs.length - 1
      assert.equal(dataOf(response).loadStatus, last ? 'OPEN' : 'IN_REVIEW')
      assert.equal(dataOf(response).document.reviewStatus, 'APPROVED')
    }

    await load.refresh()
    assert.equal(load.status, 'OPEN')
    assert.isNotNull(load.postedAt)
    const event = await LoadEvent.query()
      .where('load_id', load.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.equal(event.actorRole, 'system')
    assert.equal(event.actorId, admin.id)
    assert.lengthOf(texts, 1)
    assert.equal(texts[0].to, shipper.phone)
    assert.include(texts[0].message, load.reference)
    assert.include(texts[0].message, 'approved')
  })

  test('a rejection sends the load back with reasons; the shipper replaces it and resubmits', async ({
    client,
    assert,
  }) => {
    const admin = await makeUser('admin')
    const { shipper, load } = await submittedImport(client)
    const [bill, invoice, ...others] = await documentsOf(client, shipper, load.id)

    // A rejection needs a reason for the shipper
    ;(await review(client, admin, load.id, bill.id, { decision: 'REJECTED' })).assertStatus(422)

    await review(client, admin, load.id, bill.id, {
      decision: 'REJECTED',
      note: 'The scan is cut off at the bottom',
    })
    await review(client, admin, load.id, invoice.id, { decision: 'APPROVED' })
    // Nothing moves, and nobody is texted, until every document has a decision
    await load.refresh()
    assert.equal(load.status, 'IN_REVIEW')
    assert.lengthOf(texts, 0)

    let last
    for (const doc of others) {
      last = await review(client, admin, load.id, doc.id, { decision: 'APPROVED' })
    }
    assert.equal(dataOf(last!).loadStatus, 'DRAFT')
    await load.refresh()
    assert.equal(load.status, 'DRAFT')
    const event = await LoadEvent.query()
      .where('load_id', load.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.equal(event.fromStatus, 'IN_REVIEW')
    assert.include(event.note!, 'Bill of Lading')
    assert.lengthOf(texts, 1)
    assert.include(texts[0].message, 'The scan is cut off at the bottom')

    // The shipper sees which document came back and why
    const afterReview = await documentsOf(client, shipper, load.id)
    const rejected = afterReview.find((d) => d.id === bill.id)!
    assert.equal(rejected.reviewStatus, 'REJECTED')
    assert.equal(rejected.reviewNote, 'The scan is cut off at the bottom')

    // The load itself says it was sent back, in the list and in full
    const mine = await client.get('/api/v1/loads').qs({ scope: 'mine' }).loginAs(shipper)
    const row = dataOf(mine).find((l: { id: number }) => l.id === load.id)
    assert.deepEqual(row.customsReview, { pending: 0, approved: 3, rejected: 1 })
    const full = await client.get(`/api/v1/loads/${load.id}`).loginAs(shipper)
    assert.equal(dataOf(full).customsReview.rejected, 1)

    // Resubmitting without replacing it is refused
    const early = await client.post(`/api/v1/loads/${load.id}/publish`).loginAs(shipper)
    early.assertStatus(422)
    early.assertBodyContains({ errors: [{ code: 'E_DOCUMENTS_REJECTED' }] })

    // A replacement starts a fresh review; the approved ones stay approved
    ;(await upload(client, shipper, load.id, bill.requirementId)).assertStatus(201)
    const replaced = await documentsOf(client, shipper, load.id)
    const fresh = replaced.find((d) => d.requirementId === bill.requirementId)!
    assert.equal(fresh.reviewStatus, 'PENDING')
    assert.isNull(fresh.reviewNote)
    assert.equal(replaced.find((d) => d.id === invoice.id)!.reviewStatus, 'APPROVED')

    const resubmitted = await client.post(`/api/v1/loads/${load.id}/publish`).loginAs(shipper)
    resubmitted.assertBodyContains({ data: { status: 'IN_REVIEW' } })
    const done = await review(client, admin, load.id, fresh.id, { decision: 'APPROVED' })
    assert.equal(dataOf(done).loadStatus, 'OPEN')
  })

  test('the queue lists imports in review, the longest-waiting first', async ({
    client,
    assert,
  }) => {
    const admin = await makeUser('admin')
    const first = await submittedImport(client)
    const second = await submittedImport(client)
    // Make the order explicit rather than relying on timestamps a millisecond apart
    await Load.query()
      .where('id', first.load.id)
      .update({ updatedAt: new Date('2026-01-01') })

    const queue = await client.get('/api/v1/admin/loads/review-queue').loginAs(admin)
    queue.assertStatus(200)
    const items = dataOf(queue) as { load: { id: number }; documents: unknown[] }[]
    assert.deepEqual(
      items.map((i) => i.load.id),
      [first.load.id, second.load.id]
    )
    assert.lengthOf(items[0].documents, REQUIRED.length)
  })

  test('only staff review, and only loads in review', async ({ client }) => {
    const admin = await makeUser('admin')
    const { shipper, load } = await submittedImport(client)
    const [doc] = await documentsOf(client, shipper, load.id)

    ;(await review(client, shipper, load.id, doc.id, { decision: 'APPROVED' })).assertStatus(403)
    ;(await client.get('/api/v1/admin/loads/review-queue').loginAs(shipper)).assertStatus(403)
    ;(await review(client, admin, load.id, doc.id + 999, { decision: 'APPROVED' })).assertStatus(
      404
    )

    // The shipper may still cancel while it waits; then there is nothing to review
    ;(await client.post(`/api/v1/loads/${load.id}/cancel`).loginAs(shipper)).assertStatus(200)
    const closed = await review(client, admin, load.id, doc.id, { decision: 'APPROVED' })
    closed.assertStatus(409)
    closed.assertBodyContains({ errors: [{ code: 'E_NOT_IN_REVIEW' }] })
  })
})
