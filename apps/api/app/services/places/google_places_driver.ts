import type { MarketCode } from '@a2b/core'
import type { PlaceResult, PlacesDriver } from '#services/places/places_driver'

const API = 'https://places.googleapis.com/v1'
const GEOCODE_API = 'https://maps.googleapis.com/maps/api/geocode/json'

interface AutocompleteResponse {
  suggestions?: {
    placePrediction?: {
      placeId: string
      text?: { text: string }
      structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } }
    }
  }[]
}

interface PlaceResponse {
  id: string
  displayName?: { text: string }
  formattedAddress?: string
  location?: { latitude: number; longitude: number }
  addressComponents?: { shortText?: string; types?: string[] }[]
}

interface GeocodeResponse {
  status: string
  results?: {
    place_id: string
    formatted_address?: string
    types?: string[]
    address_components?: { short_name?: string; types?: string[] }[]
  }[]
}

/** An Open Location Code ("Plus Code"), e.g. "6FXJ+CRP": a grid reference, not a name. */
const PLUS_CODE = /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{0,3}$/i

/** "6FXJ+CRP, Main Street, New Amsterdam, Guyana" → "Main Street, New Amsterdam, Guyana". */
function withoutPlusCode(address: string) {
  const parts = address.split(',').map((part) => part.trim())
  return (PLUS_CODE.test(parts[0] ?? '') ? parts.slice(1) : parts).join(', ')
}

/**
 * Google Places API (New): Autocomplete + Place Details, and the Geocoding API
 * for pins dropped on the map; all limited to the market's country.
 */
export default class GooglePlacesDriver implements PlacesDriver {
  readonly name = 'google' as const

  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async autocomplete(query: string, market: MarketCode, sessionToken?: string) {
    const response = await this.fetchImpl(`${API}/places:autocomplete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': this.apiKey },
      body: JSON.stringify({
        input: query,
        includedRegionCodes: [market.toLowerCase()],
        languageCode: 'en',
        ...(sessionToken ? { sessionToken } : {}),
      }),
    })
    if (!response.ok) throw new Error(`Google Places autocomplete failed (${response.status})`)
    const body = (await response.json()) as AutocompleteResponse
    return (body.suggestions ?? []).flatMap(({ placePrediction: p }): PlaceResult[] =>
      p
        ? [
            {
              id: `google:${p.placeId}`,
              name: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
              address: p.structuredFormat?.secondaryText?.text ?? '',
              isPort: false,
              latitude: null,
              longitude: null,
              source: 'google',
            },
          ]
        : []
    )
  }

  async details(placeId: string, market: MarketCode, sessionToken?: string) {
    const url = new URL(`${API}/places/${encodeURIComponent(placeId)}`)
    if (sessionToken) url.searchParams.set('sessionToken', sessionToken)
    const response = await this.fetchImpl(url, {
      headers: {
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents',
      },
    })
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Google Places details failed (${response.status})`)
    const body = (await response.json()) as PlaceResponse
    const country = body.addressComponents?.find((c) => c.types?.includes('country'))?.shortText
    if (!body.location || (country && country.toUpperCase() !== market)) return null
    return {
      id: `google:${body.id}`,
      name: body.displayName?.text ?? body.formattedAddress ?? '',
      address: body.formattedAddress ?? '',
      isPort: false,
      latitude: body.location.latitude,
      longitude: body.location.longitude,
      source: 'google' as const,
    }
  }

  async reverseGeocode(latitude: number, longitude: number, market: MarketCode) {
    const url = new URL(GEOCODE_API)
    url.searchParams.set('latlng', `${latitude},${longitude}`)
    url.searchParams.set('language', 'en')
    url.searchParams.set('key', this.apiKey)
    const response = await this.fetchImpl(url)
    if (!response.ok) throw new Error(`Google reverse geocoding failed (${response.status})`)
    const body = (await response.json()) as GeocodeResponse
    // No results, or only a Plus Code (common in rural Guyana): no address known
    if (body.status === 'ZERO_RESULTS') return undefined
    if (body.status !== 'OK') throw new Error(`Google reverse geocoding failed (${body.status})`)
    const results = body.results ?? []
    const countryOf = (r: (typeof results)[number]) =>
      r.address_components?.find((c) => c.types?.includes('country'))?.short_name
    const country = results.map(countryOf).find(Boolean)
    if (!country) return undefined
    if (country.toUpperCase() !== market) return null
    // Prefer the most specific result that is a real address, not a Plus Code
    const best = results.find((r) => !r.types?.includes('plus_code') && countryOf(r))
    if (!best) return undefined
    const address = withoutPlusCode(best.formatted_address ?? '')
    return {
      id: `google:${best.place_id}`,
      // "Lot 12 Water Street, Georgetown, Guyana" → "Lot 12 Water Street"
      name: address.split(',')[0]?.trim() || address,
      address,
      isPort: false,
      latitude,
      longitude,
      source: 'google' as const,
    }
  }
}
