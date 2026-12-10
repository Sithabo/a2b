/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'payment_webhooks': {
    methods: ["POST"]
    pattern: '/api/v1/webhooks/payments'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_webhooks_controller').default['handle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_webhooks_controller').default['handle']>>>
    }
  }
  'auth.request_otp': {
    methods: ["POST"]
    pattern: '/api/v1/auth/otp'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').requestOtpValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').requestOtpValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['requestOtp']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['requestOtp']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.verify_otp': {
    methods: ["POST"]
    pattern: '/api/v1/auth/verify'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').verifyOtpValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').verifyOtpValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['verifyOtp']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['verifyOtp']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.logout': {
    methods: ["POST"]
    pattern: '/api/v1/auth/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
    }
  }
  'me.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/me_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/me_controller').default['show']>>>
    }
  }
  'me.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/me'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile').updateMeValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile').updateMeValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/me_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/me_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'me.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/me_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/me_controller').default['destroy']>>>
    }
  }
  'avatars.store': {
    methods: ["POST"]
    pattern: '/api/v1/me/avatar'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile').avatarValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile').avatarValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'avatars.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/me/avatar'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['destroy']>>>
    }
  }
  'avatars.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:id/avatar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/avatars_controller').default['show']>>>
    }
  }
  'me.upsert_shipper_profile': {
    methods: ["PUT"]
    pattern: '/api/v1/me/shipper-profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile').shipperProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile').shipperProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/me_controller').default['upsertShipperProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/me_controller').default['upsertShipperProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'me.upsert_driver_profile': {
    methods: ["PUT"]
    pattern: '/api/v1/me/driver-profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile').driverProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile').driverProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/me_controller').default['upsertDriverProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/me_controller').default['upsertDriverProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'driver_documents.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/me/driver-documents'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['index']>>>
    }
  }
  'driver_documents.store': {
    methods: ["POST"]
    pattern: '/api/v1/me/driver-documents'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/driver_verification').driverDocumentValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/driver_verification').driverDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'driver_documents.download': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/me/driver-documents/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['download']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/driver_documents_controller').default['download']>>>
    }
  }
  'fleet_invites.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/me/fleet-invites'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['index']>>>
    }
  }
  'fleet_invites.accept': {
    methods: ["POST"]
    pattern: '/api/v1/me/fleet-invites/:id/accept'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['accept']>>>
    }
  }
  'fleet_invites.decline': {
    methods: ["POST"]
    pattern: '/api/v1/me/fleet-invites/:id/decline'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['decline']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['decline']>>>
    }
  }
  'fleet_invites.leave': {
    methods: ["POST"]
    pattern: '/api/v1/me/fleet/leave'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['leave']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleet_invites_controller').default['leave']>>>
    }
  }
  'places.search': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/places'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/places').placeSearchValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/places_controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/places_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'places.details': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/places/details'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/places').placeDetailsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/places_controller').default['details']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/places_controller').default['details']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'places.reverse': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/places/reverse'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/places').placeReverseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/places_controller').default['reverse']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/places_controller').default['reverse']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.store': {
    methods: ["POST"]
    pattern: '/api/v1/fleet'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/fleet').createFleetValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/fleet').createFleetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/fleet'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['show']>>>
    }
  }
  'fleets.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/fleet'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/fleet').updateFleetValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/fleet').updateFleetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.vehicles': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/fleet/vehicles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['vehicles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['vehicles']>>>
    }
  }
  'fleets.add_vehicle': {
    methods: ["POST"]
    pattern: '/api/v1/fleet/vehicles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/fleet').createVehicleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/fleet').createVehicleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['addVehicle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['addVehicle']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.update_vehicle': {
    methods: ["PATCH"]
    pattern: '/api/v1/fleet/vehicles/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/fleet').updateVehicleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/fleet').updateVehicleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['updateVehicle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['updateVehicle']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.delete_vehicle': {
    methods: ["DELETE"]
    pattern: '/api/v1/fleet/vehicles/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['deleteVehicle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['deleteVehicle']>>>
    }
  }
  'fleets.drivers': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/fleet/drivers'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['drivers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['drivers']>>>
    }
  }
  'fleets.add_driver': {
    methods: ["POST"]
    pattern: '/api/v1/fleet/drivers'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/fleet').addDriverValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/fleet').addDriverValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['addDriver']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['addDriver']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'fleets.remove_driver': {
    methods: ["DELETE"]
    pattern: '/api/v1/fleet/drivers/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['removeDriver']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['removeDriver']>>>
    }
  }
  'fleets.invites': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/fleet/invites'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['invites']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['invites']>>>
    }
  }
  'fleets.cancel_invite': {
    methods: ["POST"]
    pattern: '/api/v1/fleet/invites/:id/cancel'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['cancelInvite']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/fleets_controller').default['cancelInvite']>>>
    }
  }
  'loads.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/load').listLoadsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.store': {
    methods: ["POST"]
    pattern: '/api/v1/loads'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').createLoadValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/load').createLoadValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['show']>>>
    }
  }
  'loads.events': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id/events'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['events']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['events']>>>
    }
  }
  'loads.requirements': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id/requirements'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['requirements']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['requirements']>>>
    }
  }
  'loads.publish': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/publish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['publish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['publish']>>>
    }
  }
  'loads.accept': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/accept'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').acceptLoadValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').acceptLoadValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['accept']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.assign': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/assign'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').assignLoadValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').assignLoadValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['assign']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['assign']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.withdraw': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/withdraw'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['withdraw']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['withdraw']>>>
    }
  }
  'loads.cancel': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/cancel'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').cancelLoadValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').cancelLoadValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.progress': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/progress'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').progressValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').progressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['progress']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['progress']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.deliver': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/deliver'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').deliverValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').deliverValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['deliver']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['deliver']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'loads.delivery_photo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id/delivery-photo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['deliveryPhoto']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/loads_controller').default['deliveryPhoto']>>>
    }
  }
  'escrow.deposit': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/deposit'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').depositValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').depositValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['deposit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['deposit']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'escrow.release_code': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/release-code'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['releaseCode']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['releaseCode']>>>
    }
  }
  'escrow.release': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/release'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').releaseValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').releaseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['release']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/escrow_controller').default['release']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'load_documents.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id/documents'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['index']>>>
    }
  }
  'load_documents.store': {
    methods: ["POST"]
    pattern: '/api/v1/loads/:id/documents'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/load').uploadDocumentValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/load').uploadDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'load_documents.download': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/loads/:id/documents/:documentId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; documentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['download']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/load_documents_controller').default['download']>>>
    }
  }
  'admin_drivers.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/drivers'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/driver_verification').reviewQueueValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin_drivers.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/drivers/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['show']>>>
    }
  }
  'admin_drivers.document': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/drivers/:id/documents/:documentId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; documentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['document']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['document']>>>
    }
  }
  'admin_drivers.review': {
    methods: ["POST"]
    pattern: '/api/v1/admin/drivers/:id/review'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/driver_verification').reviewDriverValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/driver_verification').reviewDriverValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['review']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_drivers_controller').default['review']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin_loads.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/loads'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/admin').adminLoadsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin_loads.review_queue': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/loads/review-queue'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['reviewQueue']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['reviewQueue']>>>
    }
  }
  'admin_loads.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/loads/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['show']>>>
    }
  }
  'admin_loads.document': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/loads/:id/documents/:documentId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; documentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['document']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['document']>>>
    }
  }
  'admin_loads.review_document': {
    methods: ["POST"]
    pattern: '/api/v1/admin/loads/:id/documents/:documentId/review'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/admin').adminDocumentReviewValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; documentId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/admin').adminDocumentReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['reviewDocument']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['reviewDocument']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin_loads.delivery_photo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/loads/:id/delivery-photo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['deliveryPhoto']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_loads_controller').default['deliveryPhoto']>>>
    }
  }
  'admin_users.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/users'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/admin').adminUsersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_users_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_users_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin_users.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/users/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_users_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_users_controller').default['show']>>>
    }
  }
}
