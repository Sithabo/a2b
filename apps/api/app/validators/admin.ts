import vine from '@vinejs/vine'
import { DOCUMENT_REVIEW_DECISIONS, LOAD_STATUSES, MARKET_CODES, USER_ROLES } from '@a2b/core'

/** Staff search over every load, both markets. */
export const adminLoadsValidator = vine.create({
  /** Reference ("A2B-7K3P9Q"), a party's phone, name or company, or a place in the summary. */
  q: vine.string().trim().maxLength(120).optional(),
  market: vine.enum(MARKET_CODES).optional(),
  status: vine.enum(LOAD_STATUSES).optional(),
  page: vine.number().withoutDecimals().min(1).optional(),
})

/** Staff lookup of accounts. */
export const adminUsersValidator = vine.create({
  /** Phone (any part of it), name, email or company. */
  q: vine.string().trim().maxLength(120).optional(),
  role: vine.enum(USER_ROLES).optional(),
  market: vine.enum(MARKET_CODES).optional(),
  page: vine.number().withoutDecimals().min(1).optional(),
})

/** Staff decision on one customs document; a rejection needs the reason for the shipper. */
export const adminDocumentReviewValidator = vine.create({
  decision: vine.enum(DOCUMENT_REVIEW_DECISIONS),
  note: vine.string().trim().maxLength(500).optional(),
})
