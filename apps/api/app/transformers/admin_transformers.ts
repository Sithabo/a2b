import type Load from '#models/load'
import type User from '#models/user'
import type PaymentTransaction from '#models/payment_transaction'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { avatarPathOf } from '#services/avatar_service'
import LoadDocumentTransformer from '#transformers/load_document_transformer'

/** A shipper, driver or fleet owner as staff see them in lists: who, and how to reach them. */
export class AdminPartyTransformer extends BaseTransformer<User> {
  toObject() {
    const shipper = this.resource.$preloaded.shipperProfile ? this.resource.shipperProfile : null
    return {
      ...this.pick(this.resource, ['id', 'fullName', 'phone', 'role', 'market', 'createdAt']),
      company: shipper?.companyName ?? null,
      avatarPath: avatarPathOf(this.resource),
    }
  }
}

/** One row of the staff loads list. */
export class AdminLoadRowTransformer extends BaseTransformer<Load> {
  toObject() {
    const shipper = this.resource.$preloaded.shipper ? this.resource.shipper : null
    const driver = this.resource.$preloaded.driver ? this.resource.driver : null
    const escrow = this.resource.$preloaded.escrow ? this.resource.escrow : null
    return {
      ...this.pick(this.resource, [
        'id',
        'reference',
        'market',
        'status',
        'pickupSummary',
        'dropoffSummary',
        'isImport',
        'cargoType',
        'offerPrice',
        'readyAt',
        'deadlineAt',
        'createdAt',
      ]),
      shipper: shipper ? AdminPartyTransformer.transform(shipper) : null,
      driver: driver ? AdminPartyTransformer.transform(driver) : null,
      escrowStatus: escrow?.status ?? null,
    }
  }
}

/** An import waiting in the customs review queue: the load row and the documents to check. */
export class AdminCustomsQueueTransformer extends BaseTransformer<Load> {
  toObject() {
    return {
      load: AdminLoadRowTransformer.transform(this.resource),
      documents: LoadDocumentTransformer.transform(this.resource.documents),
    }
  }
}

/** A payment provider transaction on a load's escrow (deposit, payout, refund). */
export class AdminPaymentTransformer extends BaseTransformer<PaymentTransaction> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'kind',
      'status',
      'method',
      'provider',
      'providerRef',
      'reference',
      'amount',
      'currency',
      'createdAt',
      'updatedAt',
    ])
  }
}
