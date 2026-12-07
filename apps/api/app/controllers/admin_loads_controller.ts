import type { HttpContext } from '@adonisjs/core/http'
import drive from '@adonisjs/drive/services/main'
import Load from '#models/load'
import Escrow from '#models/escrow'
import Fleet from '#models/fleet'
import LoadDocument from '#models/load_document'
import LoadDelivery from '#models/load_delivery'
import PaymentTransaction from '#models/payment_transaction'
import DomainError from '#exceptions/domain_error'
import LoadTransformer from '#transformers/load_transformer'
import LoadEventTransformer from '#transformers/load_event_transformer'
import LoadDocumentTransformer from '#transformers/load_document_transformer'
import FleetTransformer from '#transformers/fleet_transformer'
import {
  AdminCustomsQueueTransformer,
  AdminLoadRowTransformer,
  AdminPartyTransformer,
  AdminPaymentTransformer,
} from '#transformers/admin_transformers'
import { adminDocumentReviewValidator, adminLoadsValidator } from '#validators/admin'
import { reviewLoadDocument, reviewQueue } from '#services/customs_review_service'

const PAGE_SIZE = 25

async function findLoad(id: number) {
  const load = await Load.find(id)
  if (!load) throw DomainError.notFound('Load not found')
  return load
}

/** Staff view of every load, in both markets (admin role only). */
export default class AdminLoadsController {
  /** Newest first; filter by market and status, search by reference, party or place. */
  async index({ request, serialize }: HttpContext) {
    const { q, market, status, page = 1 } = await request.validateUsing(adminLoadsValidator)
    const query = Load.query()
      .preload('shipper', (shipper) => shipper.preload('shipperProfile'))
      .preload('driver')
      .preload('escrow')
      .orderBy('id', 'desc')
    if (market) query.where('market', market)
    if (status) query.where('status', status)
    if (q) {
      const like = `%${q}%`
      query.where((search) => {
        search
          .whereILike('reference', like)
          .orWhereILike('pickup_summary', like)
          .orWhereILike('dropoff_summary', like)
          .orWhereHas('shipper', (shipper) =>
            shipper
              .whereILike('phone', like)
              .orWhereILike('full_name', like)
              .orWhereHas('shipperProfile', (profile) => profile.whereILike('company_name', like))
          )
          .orWhereHas('driver', (driver) =>
            driver.whereILike('phone', like).orWhereILike('full_name', like)
          )
      })
    }
    const loads = await query.paginate(page, PAGE_SIZE)
    return serialize(AdminLoadRowTransformer.paginate(loads.all(), loads.getMeta()))
  }

  /**
   * Everything about one load: exact addresses and contacts, parties, fleet, the
   * full escrow history (voided ones included) with provider transactions, the
   * timeline, customs documents and proof of delivery.
   */
  async show({ params, serialize }: HttpContext) {
    const load = await Load.query()
      .where('id', params.id)
      .preload('location')
      .preload('escrow')
      .preload('driver')
      .preload('vehicle')
      .preload('delivery')
      .preload('shipper', (shipper) => shipper.preload('shipperProfile'))
      .preload('events', (events) => events.orderBy('id', 'asc'))
      .preload('documents', (documents) => documents.orderBy('id', 'asc'))
      .first()
    if (!load) throw DomainError.notFound('Load not found')

    const escrows = await Escrow.query().where('load_id', load.id).orderBy('id', 'asc')
    const payments = escrows.length
      ? await PaymentTransaction.query()
          .whereIn(
            'escrow_id',
            escrows.map((escrow) => escrow.id)
          )
          .orderBy('id', 'asc')
      : []
    const fleet = load.fleetId ? await Fleet.query().where('id', load.fleetId).first() : null

    return serialize({
      load: LoadTransformer.transform(load, { showLocation: true }),
      shipper: AdminPartyTransformer.transform(load.shipper),
      driver: load.driver ? AdminPartyTransformer.transform(load.driver) : null,
      fleet: fleet ? FleetTransformer.transform(fleet) : null,
      escrows: escrows.map((escrow) => ({
        id: escrow.id,
        status: escrow.status,
        amount: escrow.amount,
        currency: escrow.currency,
        depositMethod: escrow.depositMethod,
        fundingDueAt: escrow.fundingDueAt,
        heldAt: escrow.heldAt,
        releasedAt: escrow.releasedAt,
        refundedAt: escrow.refundedAt,
        releaseAttempts: escrow.releaseAttempts,
        createdAt: escrow.createdAt,
      })),
      payments: AdminPaymentTransformer.transform(payments),
      events: LoadEventTransformer.transform(load.events),
      documents: LoadDocumentTransformer.transform(load.documents),
    })
  }

  /** Streams one of the load's customs documents. */
  async document({ params, response }: HttpContext) {
    const load = await findLoad(params.id)
    const doc = await LoadDocument.query()
      .where('load_id', load.id)
      .where('id', params.documentId)
      .first()
    if (!doc) throw DomainError.notFound('Document not found')
    response.header('Content-Type', doc.mimeType)
    response.header(
      'Content-Disposition',
      `inline; filename="${doc.originalName.replace(/"/g, '')}"`
    )
    response.header('Cache-Control', 'private, no-store')
    return response.stream(await drive.use().getStream(doc.fileKey))
  }

  /** Streams the proof-of-delivery photo. */
  async deliveryPhoto({ params, response }: HttpContext) {
    const load = await findLoad(params.id)
    const delivery = await LoadDelivery.findBy('loadId', load.id)
    if (!delivery) throw DomainError.notFound('No proof of delivery yet')
    response.header('Content-Type', delivery.photoMimeType)
    response.header('Cache-Control', 'private, no-store')
    return response.stream(await drive.use().getStream(delivery.photoKey))
  }

  /** Imports waiting for a customs document review, the longest-waiting first. */
  async reviewQueue({ serialize }: HttpContext) {
    const loads = await reviewQueue()
    return serialize(AdminCustomsQueueTransformer.transform(loads))
  }

  /**
   * Approve or reject one customs document. Once every document has a decision
   * the load goes on the board, or back to the shipper with the reasons.
   */
  async reviewDocument({ auth, params, request, serialize }: HttpContext) {
    const { decision, note } = await request.validateUsing(adminDocumentReviewValidator)
    const { load, document } = await reviewLoadDocument(
      Number(params.id),
      Number(params.documentId),
      decision,
      note,
      auth.getUserOrFail()
    )
    return serialize({
      loadStatus: load.status,
      document: LoadDocumentTransformer.transform(document),
    })
  }
}
