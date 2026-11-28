import type { HttpContext } from '@adonisjs/core/http'
import {
  placeDetailsValidator,
  placeReverseValidator,
  placeSearchValidator,
} from '#validators/places'
import { placeAt, placeDetailsFor, searchPlacesFor } from '#services/places_service'

/** Pickup and drop-off search, limited to the signed-in user's market. */
export default class PlacesController {
  async search({ auth, request }: HttpContext) {
    const { q, session } = await request.validateUsing(placeSearchValidator)
    return { data: await searchPlacesFor(auth.getUserOrFail().market, q ?? '', session) }
  }

  async details({ auth, request }: HttpContext) {
    const { id, session } = await request.validateUsing(placeDetailsValidator)
    return { data: await placeDetailsFor(auth.getUserOrFail().market, id, session) }
  }

  /** The address at a pin dropped on the map, in the user's market. */
  async reverse({ auth, request }: HttpContext) {
    const { lat, lng } = await request.validateUsing(placeReverseValidator)
    return { data: await placeAt(auth.getUserOrFail().market, lat, lng) }
  }
}
