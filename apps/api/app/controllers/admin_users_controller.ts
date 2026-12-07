import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import Load from '#models/load'
import Fleet from '#models/fleet'
import DomainError from '#exceptions/domain_error'
import UserTransformer from '#transformers/user_transformer'
import FleetTransformer from '#transformers/fleet_transformer'
import { AdminLoadRowTransformer, AdminPartyTransformer } from '#transformers/admin_transformers'
import { adminUsersValidator } from '#validators/admin'

const PAGE_SIZE = 25
const RECENT_LOADS = 20

/** Staff lookup of shippers, drivers, fleet owners and staff (admin role only). */
export default class AdminUsersController {
  /** Newest first; filter by role and market, search by phone, name, email or company. */
  async index({ request, serialize }: HttpContext) {
    const { q, role, market, page = 1 } = await request.validateUsing(adminUsersValidator)
    const query = User.query()
      .preload('shipperProfile')
      // Deleted accounts are anonymised ("deleted:<id>"), not people staff can contact
      .whereNot('phone', 'like', 'deleted:%')
      .orderBy('id', 'desc')
    if (role) query.where('role', role)
    if (market) query.where('market', market)
    if (q) {
      const like = `%${q}%`
      query.where((search) => {
        search
          .whereILike('phone', like)
          .orWhereILike('full_name', like)
          .orWhereILike('email', like)
          .orWhereHas('shipperProfile', (profile) => profile.whereILike('company_name', like))
      })
    }
    const users = await query.paginate(page, PAGE_SIZE)
    return serialize(AdminPartyTransformer.paginate(users.all(), users.getMeta()))
  }

  /** The account with its profiles, fleet (owned or driving for), and recent loads. */
  async show({ params, serialize }: HttpContext) {
    const user = await User.query()
      .where('id', params.id)
      .preload('shipperProfile')
      .preload('driverProfile')
      .first()
    if (!user) throw DomainError.notFound('User not found')

    const fleetId = user.driverProfile?.fleetId
    const fleet =
      user.role === 'fleet_owner'
        ? await Fleet.findBy('ownerId', user.id)
        : fleetId
          ? await Fleet.find(fleetId)
          : null

    const loads = await Load.query()
      .where((q) => {
        q.where('shipper_id', user.id).orWhere('driver_id', user.id)
        if (user.role === 'fleet_owner' && fleet) q.orWhere('fleet_id', fleet.id)
      })
      .preload('shipper', (shipper) => shipper.preload('shipperProfile'))
      .preload('driver')
      .preload('escrow')
      .orderBy('id', 'desc')
      .limit(RECENT_LOADS)

    return serialize({
      user: UserTransformer.transform(user),
      fleet: fleet ? FleetTransformer.transform(fleet) : null,
      recentLoads: AdminLoadRowTransformer.transform(loads),
    })
  }
}
