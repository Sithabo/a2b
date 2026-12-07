/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| A2B API. All routes are under /api/v1; everything except requesting and
| verifying an SMS code needs a bearer access token.
|
*/

import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'
import { otpRequestThrottle, otpVerifyThrottle, placesThrottle } from '#start/limiter'

router.get('/', () => ({ name: 'a2b-api', status: 'ok' }))

router
  .group(() => {
    // Payment providers (signed; no user token)
    router.post('webhooks/payments', [controllers.PaymentWebhooks, 'handle'])

    router
      .group(() => {
        router.post('otp', [controllers.Auth, 'requestOtp']).use(otpRequestThrottle)
        router.post('verify', [controllers.Auth, 'verifyOtp']).use(otpVerifyThrottle)
        router.post('logout', [controllers.Auth, 'logout']).use(middleware.auth())
      })
      .prefix('auth')

    router
      .group(() => {
        // Account
        router.get('me', [controllers.Me, 'show'])
        router.patch('me', [controllers.Me, 'update'])
        router.delete('me', [controllers.Me, 'destroy'])
        router.post('me/avatar', [controllers.Avatars, 'store'])
        router.delete('me/avatar', [controllers.Avatars, 'destroy'])
        router
          .get('users/:id/avatar', [controllers.Avatars, 'show'])
          .where('id', router.matchers.number())
        router.put('me/shipper-profile', [controllers.Me, 'upsertShipperProfile'])
        router.put('me/driver-profile', [controllers.Me, 'upsertDriverProfile'])
        router.get('me/driver-documents', [controllers.DriverDocuments, 'index'])
        router.post('me/driver-documents', [controllers.DriverDocuments, 'store'])
        router
          .get('me/driver-documents/:id', [controllers.DriverDocuments, 'download'])
          .where('id', router.matchers.number())
        router.get('me/fleet-invites', [controllers.FleetInvites, 'index'])
        router
          .post('me/fleet-invites/:id/accept', [controllers.FleetInvites, 'accept'])
          .where('id', router.matchers.number())
        router
          .post('me/fleet-invites/:id/decline', [controllers.FleetInvites, 'decline'])
          .where('id', router.matchers.number())
        router.post('me/fleet/leave', [controllers.FleetInvites, 'leave'])

        // Place search (pickup / drop-off)
        router.get('places', [controllers.Places, 'search']).use(placesThrottle)
        router.get('places/details', [controllers.Places, 'details']).use(placesThrottle)
        router.get('places/reverse', [controllers.Places, 'reverse']).use(placesThrottle)

        // Fleet (fleet owners)
        router.post('fleet', [controllers.Fleets, 'store'])
        router.get('fleet', [controllers.Fleets, 'show'])
        router.patch('fleet', [controllers.Fleets, 'update'])
        router.get('fleet/vehicles', [controllers.Fleets, 'vehicles'])
        router.post('fleet/vehicles', [controllers.Fleets, 'addVehicle'])
        router
          .patch('fleet/vehicles/:id', [controllers.Fleets, 'updateVehicle'])
          .where('id', router.matchers.number())
        router
          .delete('fleet/vehicles/:id', [controllers.Fleets, 'deleteVehicle'])
          .where('id', router.matchers.number())
        router.get('fleet/drivers', [controllers.Fleets, 'drivers'])
        router.post('fleet/drivers', [controllers.Fleets, 'addDriver'])
        router
          .delete('fleet/drivers/:id', [controllers.Fleets, 'removeDriver'])
          .where('id', router.matchers.number())
        router.get('fleet/invites', [controllers.Fleets, 'invites'])
        router
          .post('fleet/invites/:id/cancel', [controllers.Fleets, 'cancelInvite'])
          .where('id', router.matchers.number())

        // Loads
        router
          .group(() => {
            router.get('/', [controllers.Loads, 'index'])
            router.post('/', [controllers.Loads, 'store'])
            router.get(':id', [controllers.Loads, 'show'])
            router.get(':id/events', [controllers.Loads, 'events'])
            router.get(':id/requirements', [controllers.Loads, 'requirements'])
            router.post(':id/publish', [controllers.Loads, 'publish'])
            router.post(':id/accept', [controllers.Loads, 'accept'])
            router.post(':id/assign', [controllers.Loads, 'assign'])
            router.post(':id/withdraw', [controllers.Loads, 'withdraw'])
            router.post(':id/cancel', [controllers.Loads, 'cancel'])
            router.post(':id/progress', [controllers.Loads, 'progress'])
            router.post(':id/deliver', [controllers.Loads, 'deliver'])
            router.get(':id/delivery-photo', [controllers.Loads, 'deliveryPhoto'])

            // Escrow
            router.post(':id/deposit', [controllers.Escrow, 'deposit'])
            router.post(':id/release-code', [controllers.Escrow, 'releaseCode'])
            router.post(':id/release', [controllers.Escrow, 'release'])

            // Customs documents
            router.get(':id/documents', [controllers.LoadDocuments, 'index'])
            router.post(':id/documents', [controllers.LoadDocuments, 'store'])
            router.get(':id/documents/:documentId', [controllers.LoadDocuments, 'download'])
          })
          .prefix('loads')
          .where('id', router.matchers.number())

        // Staff
        router
          .group(() => {
            router.get('drivers', [controllers.AdminDrivers, 'index'])
            router.get('drivers/:id', [controllers.AdminDrivers, 'show'])
            router.get('drivers/:id/documents/:documentId', [controllers.AdminDrivers, 'document'])
            router.post('drivers/:id/review', [controllers.AdminDrivers, 'review'])
            router.get('loads', [controllers.AdminLoads, 'index'])
            router.get('loads/review-queue', [controllers.AdminLoads, 'reviewQueue'])
            router.get('loads/:id', [controllers.AdminLoads, 'show'])
            router.get('loads/:id/documents/:documentId', [controllers.AdminLoads, 'document'])
            router.post('loads/:id/documents/:documentId/review', [
              controllers.AdminLoads,
              'reviewDocument',
            ])
            router.get('loads/:id/delivery-photo', [controllers.AdminLoads, 'deliveryPhoto'])
            router.get('users', [controllers.AdminUsers, 'index'])
            router.get('users/:id', [controllers.AdminUsers, 'show'])
          })
          .prefix('admin')
          .where('id', router.matchers.number())
          .where('documentId', router.matchers.number())
          .use(middleware.role({ roles: ['admin'] }))
      })
      .use(middleware.auth())
  })
  .prefix('/api/v1')
