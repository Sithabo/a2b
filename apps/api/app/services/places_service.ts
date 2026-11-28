import logger from '@adonisjs/core/services/logger'
import {
  customsZoneAt,
  distanceKm,
  getMarket,
  isWithinMarket,
  searchPlaces,
  type MarketCode,
  type MarketPlace,
} from '@a2b/core'
import DomainError from '#exceptions/domain_error'
import { placesProvider } from '#services/places/index'
import type { PlaceResult, PlacesDriver } from '#services/places/places_driver'

const SUGGESTION_COUNT = 8
const MAX_RESULTS = 10
const CACHE_TTL_MS = 10 * 60_000
const CACHE_MAX_ENTRIES = 500

const fromCatalog = (p: MarketPlace): PlaceResult => ({
  id: `catalog:${p.id}`,
  name: p.name,
  address: p.region,
  isPort: p.isPort,
  latitude: p.latitude,
  longitude: p.longitude,
  source: 'catalog',
})

/**
 * Recent provider suggestions per market and query. Keystrokes repeat a lot
 * ("kam", "kamp"…), and each provider call costs money.
 */
const cache = new Map<string, { at: number; results: PlaceResult[] }>()

async function cachedAutocomplete(
  provider: PlacesDriver,
  market: MarketCode,
  query: string,
  sessionToken?: string
) {
  const key = `${market}:${query.toLowerCase()}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.results
  const results = await provider.autocomplete(query, market, sessionToken)
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!)
  cache.set(key, { at: Date.now(), results })
  return results
}

/** Test hook: forget cached provider results. */
export const clearPlacesCache = () => {
  cache.clear()
  pinCache.clear()
}

/** Pins dragged a few centimetres apart are the same address; ~1 m precision. */
const PIN_PRECISION = 5
/** Without a provider, a pin is labelled after a known place this close. */
const NEAR_KNOWN_PLACE_KM = 25
/** `null`: another country; `undefined`: the provider knows no address there. */
const pinCache = new Map<string, { at: number; result: PlaceResult | null | undefined }>()

/**
 * Places matching what the shipper typed, in their market: our known places
 * (customs zones first) followed by the provider's suggestions. With fewer than
 * two characters, returns suggestions (customs zones, then towns).
 */
export async function searchPlacesFor(
  market: MarketCode,
  query: string,
  sessionToken?: string,
  provider: PlacesDriver | null = placesProvider
) {
  const known = getMarket(market).places
  const q = query.trim()
  if (q.length < 2) {
    return [...known]
      .sort((a, b) => Number(b.isPort) - Number(a.isPort))
      .slice(0, SUGGESTION_COUNT)
      .map(fromCatalog)
  }

  const fromUs = searchPlaces(known, q).map(fromCatalog)
  let fromProvider: PlaceResult[] = []
  if (provider) {
    try {
      fromProvider = await cachedAutocomplete(provider, market, q, sessionToken)
    } catch (error) {
      // Our own places still answer the search if the provider is down
      logger.error({ err: error }, 'place search provider failed')
    }
  }
  const names = new Set(fromUs.map((p) => p.name.toLowerCase()))
  return [...fromUs, ...fromProvider.filter((p) => !names.has(p.name.toLowerCase()))].slice(
    0,
    MAX_RESULTS
  )
}

/**
 * A picked place with coordinates. Provider places inside a customs zone are
 * flagged as port pickups, so the import flow starts for an address at the port
 * even when it wasn't picked from our list.
 */
export async function placeDetailsFor(
  market: MarketCode,
  id: string,
  sessionToken?: string,
  provider: PlacesDriver | null = placesProvider
) {
  const [source, placeId] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)]
  const known = getMarket(market).places

  if (source === 'catalog') {
    const place = known.find((p) => p.id === placeId)
    if (!place) throw DomainError.notFound('Place not found')
    return fromCatalog(place)
  }
  if (!provider || source !== provider.name || !placeId)
    throw DomainError.notFound('Place not found')

  const place = await provider.details(placeId, market, sessionToken)
  if (!place || place.latitude === null || place.longitude === null) {
    throw DomainError.invalid(
      `This place isn't in ${getMarket(market).name}`,
      'E_UNSUPPORTED_MARKET'
    )
  }
  const zone = customsZoneAt(known, { latitude: place.latitude, longitude: place.longitude })
  return { ...place, isPort: !!zone }
}

/**
 * The address at a pin the shipper dropped or dragged on the map. The pin keeps
 * its exact coordinates (the gate or warehouse they pointed at); the provider
 * only supplies the address. Without a provider, or when it's down, the pin is
 * labelled after the nearest known place so the shipper can still continue.
 */
export async function placeAt(
  market: MarketCode,
  latitude: number,
  longitude: number,
  provider: PlacesDriver | null = placesProvider
): Promise<PlaceResult> {
  const lat = Number(latitude.toFixed(PIN_PRECISION))
  const lng = Number(longitude.toFixed(PIN_PRECISION))
  const known = getMarket(market).places
  const zone = customsZoneAt(known, { latitude: lat, longitude: lng })

  const outside = () =>
    DomainError.invalid(`This spot isn't in ${getMarket(market).name}`, 'E_UNSUPPORTED_MARKET')

  if (provider) {
    const key = `${market}:${lat},${lng}`
    const hit = pinCache.get(key)
    let found: PlaceResult | null | undefined
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      found = hit.result
    } else {
      try {
        found = await provider.reverseGeocode(lat, lng, market)
        if (pinCache.size >= CACHE_MAX_ENTRIES) pinCache.delete(pinCache.keys().next().value!)
        pinCache.set(key, { at: Date.now(), result: found })
      } catch (error) {
        logger.error({ err: error }, 'reverse geocoding provider failed')
      }
    }
    if (found === null) throw outside()
    if (found) return { ...found, latitude: lat, longitude: lng, isPort: !!zone }
  }

  // No address from a provider (remote spot, outage, or catalog-only): accept the
  // pin if it is inside the country's box and label it after the nearest place
  if (!isWithinMarket({ latitude: lat, longitude: lng }, getMarket(market))) throw outside()
  const nearest = [...known]
    .map((p) => ({ p, km: distanceKm(p, { latitude: lat, longitude: lng }) }))
    .sort((a, b) => a.km - b.km)[0]
  const near = nearest && nearest.km <= NEAR_KNOWN_PLACE_KM ? nearest.p : null
  return {
    id: `pin:${lat},${lng}`,
    name: zone ? zone.name : near ? `Pinned location near ${near.name}` : 'Pinned location',
    address: near ? near.region : `${lat}, ${lng}`,
    isPort: !!zone,
    latitude: lat,
    longitude: lng,
    source: 'catalog',
  }
}
