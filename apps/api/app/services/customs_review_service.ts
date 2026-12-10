import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import { getMarket, type DocumentReviewDecision } from '@a2b/core'
import Load from '#models/load'
import LoadDocument from '#models/load_document'
import User from '#models/user'
import DomainError from '#exceptions/domain_error'
import { lockLoad, transition } from '#services/load_lifecycle'
import { notifyBySms } from '#services/sms/index'

/*
|--------------------------------------------------------------------------
| Customs document review
|--------------------------------------------------------------------------
|
| An import load waits in IN_REVIEW until staff have checked every document
| it carries. Staff decide one document at a time; once none is left pending
| the load moves on its own:
|   - every document approved → OPEN (on the board), shipper told by SMS
|   - any document rejected   → back to DRAFT with the reasons, shipper told by SMS
|     to replace those files and submit again (approved ones stay approved)
|
*/

/** Imports waiting for staff, the longest-waiting first. */
export function reviewQueue() {
  return Load.query()
    .where('status', 'IN_REVIEW')
    .preload('shipper', (shipper) => shipper.preload('shipperProfile'))
    .preload('driver')
    .preload('escrow')
    .preload('documents', (documents) => documents.orderBy('id', 'asc'))
    .orderBy('updated_at', 'asc')
}

function labelOf(load: Load, requirementId: string) {
  return (
    getMarket(load.market).documents.find((d) => d.id === requirementId)?.label ?? requirementId
  )
}

/** Staff decision on one customs document of a load in review. */
export async function reviewLoadDocument(
  loadId: number,
  documentId: number,
  decision: DocumentReviewDecision,
  note: string | null | undefined,
  reviewer: User
) {
  const reason = note?.trim() || null
  if (decision === 'REJECTED' && !reason) {
    throw DomainError.invalid('Tell the shipper what is wrong with this document', 'E_INVALID')
  }

  const result = await db.transaction(async (trx) => {
    const load = await lockLoad(loadId, trx)
    if (load.status !== 'IN_REVIEW') {
      throw DomainError.conflict(
        'This load is not waiting for a document review',
        'E_NOT_IN_REVIEW'
      )
    }
    const documents = await LoadDocument.query({ client: trx })
      .where('load_id', load.id)
      .orderBy('id', 'asc')
    const document = documents.find((d) => d.id === documentId)
    if (!document) throw DomainError.notFound('Document not found')

    document.useTransaction(trx)
    document.merge({
      reviewStatus: decision,
      reviewNote: decision === 'REJECTED' ? reason : null,
      reviewedBy: reviewer.id,
      reviewedAt: DateTime.now(),
    })
    await document.save()

    // Wait until every document has a decision before moving the load
    if (documents.some((d) => d.reviewStatus === 'PENDING')) {
      return { load, document, outcome: null }
    }
    const rejected = documents.filter((d) => d.reviewStatus === 'REJECTED')
    const actor = { actor: 'system' as const, actorId: reviewer.id }
    if (rejected.length) {
      // Trailing full stops dropped: the SMS joins the reasons into one sentence
      const reasons = rejected.map(
        (d) => `${labelOf(load, d.requirementId)}: ${d.reviewNote?.replace(/[.\s]+$/, '')}`
      )
      // The event note column is short: name the documents; the reasons live on each one
      const sentBack = rejected.map((d) => labelOf(load, d.requirementId)).join(', ')
      await transition(
        load,
        'DRAFT',
        { ...actor, note: `Documents sent back: ${sentBack}`.slice(0, 255) },
        trx
      )
      return { load, document, outcome: { kind: 'rejected' as const, reasons } }
    }
    await transition(load, 'OPEN', { ...actor, note: 'Customs documents approved' }, trx)
    return { load, document, outcome: { kind: 'approved' as const } }
  })

  const { load, outcome } = result
  if (outcome) {
    const shipper = await User.find(load.shipperId)
    if (shipper) {
      await notifyBySms(
        shipper.phone,
        outcome.kind === 'approved'
          ? `A2B: the customs documents for load ${load.reference} are approved. It's now live for drivers.`
          : `A2B: we couldn't accept some customs documents for load ${load.reference}. ${outcome.reasons.join('; ')}. Open the A2B app to upload new ones and submit again.`
      )
    }
  }
  return result
}
