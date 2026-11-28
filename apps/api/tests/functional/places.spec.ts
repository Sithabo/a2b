import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import GooglePlacesDriver from '#services/places/google_places_driver'
import type { PlaceResult, PlacesDriver } from '#services/places/places_driver'
import {
  clearPlacesCache,
  placeAt,
  placeDetailsFor,
  searchPlacesFor,
} from '#services/places_service'
import { getMarket } from '@a2b/core'
import { makeUser, dataOf } from '#tests/helpers'

/** Records what the driver sends and answers with canned Google responses. */
function fakeFetch(respond: (url: string, init?: RequestInit) => unknown, status = 200) {
  const calls: { url: string; init?: RequestInit }[] = []
  const impl = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return new Response(JSON.stringify(respond(String(url), init)), { status })
  }) as typeof fetch
  return { impl, calls }
}

/** A provider whose answers the test controls. */
function fakeProvider(overrides: Partial<PlacesDriver> = {}): PlacesDriver {
  return {
    name: 'google',
    autocomplete: async () => [],
    details: async () => null,
    reverseGeocode: async () => null,
    ...overrides,
  }
}

const suggestion = (id: string, name: string): PlaceResult => ({
  id: `google:${id}`,
  name,
  address: 'Kampala, Uganda',
  isPort: false,
  latitude: null,
  longitude: null,
  source: 'google',
})

test.group('Place search (catalog)', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('suggests the market’s customs zones first, and only that market', async ({
    client,
    assert,
  }) => {
    const ugandan = await makeUser('shipper', 'UG')
    const guyanese = await makeUser('shipper', 'GY')

    const ug = dataOf(await client.get('/api/v1/places').loginAs(ugandan))
    assert.isTrue(ug[0].isPort)
    assert.isTrue(ug.every((p: PlaceResult) => p.id.startsWith('catalog:ug_')))

    const gy = dataOf(await client.get('/api/v1/places').qs({ q: 'malaba' }).loginAs(guyanese))
    assert.lengthOf(gy, 0) // Malaba is in Uganda
  })

  test('finds known places and returns their coordinates', async ({ client, assert }) => {
    const shipper = await makeUser('shipper', 'UG')
    const [malaba] = dataOf(await client.get('/api/v1/places').qs({ q: 'malaba' }).loginAs(shipper))
    assert.equal(malaba.name, 'Malaba Border Post')
    assert.isTrue(malaba.isPort)

    const details = await client
      .get('/api/v1/places/details')
      .qs({ id: malaba.id })
      .loginAs(shipper)
    details.assertBodyContains({ data: { name: 'Malaba Border Post', isPort: true } })
    assert.isNumber(dataOf(details).latitude)

    ;(
      await client.get('/api/v1/places/details').qs({ id: 'catalog:nowhere' }).loginAs(shipper)
    ).assertStatus(404)
    // No provider configured in tests
    ;(
      await client.get('/api/v1/places/details').qs({ id: 'google:abc' }).loginAs(shipper)
    ).assertStatus(404)
  })

  test('needs a signed-in user', async ({ client }) => {
    ;(await client.get('/api/v1/places').qs({ q: 'kampala' })).assertStatus(401)
  })
})

test.group('Place search (provider)', (group) => {
  group.each.setup(() => clearPlacesCache())

  test('our places come first, then the provider’s, without duplicates', async ({ assert }) => {
    const provider = fakeProvider({
      autocomplete: async () => [
        suggestion('1', 'Malaba Border Post'),
        suggestion('2', 'Malaba Market'),
      ],
    })
    const results = await searchPlacesFor('UG', 'malaba', 'session-1', provider)
    assert.deepEqual(
      results.map((r) => r.name),
      ['Malaba Border Post', 'Malaba Market']
    )
    assert.equal(results[0].source, 'catalog')
  })

  test('a provider outage still returns our places', async ({ assert }) => {
    const provider = fakeProvider({
      autocomplete: async () => {
        throw new Error('quota exceeded')
      },
    })
    const results = await searchPlacesFor('UG', 'jinja', undefined, provider)
    assert.deepEqual(
      results.map((r) => r.name),
      ['Jinja']
    )
  })

  test('repeated keystrokes are served from the cache', async ({ assert }) => {
    let calls = 0
    const provider = fakeProvider({
      autocomplete: async () => {
        calls += 1
        return [suggestion('9', 'Nakawa Market')]
      },
    })
    await searchPlacesFor('UG', 'nakawa', undefined, provider)
    await searchPlacesFor('UG', 'Nakawa', undefined, provider)
    assert.equal(calls, 1)
  })

  test('an address inside a customs zone starts the import flow', async ({ assert }) => {
    const provider = fakeProvider({
      details: async () => ({
        ...suggestion('gate', 'Malaba Customs Yard'),
        latitude: 0.6372,
        longitude: 34.2705,
      }),
    })
    const atBorder = await placeDetailsFor('UG', 'google:gate', 's', provider)
    assert.isTrue(atBorder.isPort)

    const inTown = await placeDetailsFor(
      'UG',
      'google:town',
      's',
      fakeProvider({
        details: async () => ({
          ...suggestion('town', 'Shop'),
          latitude: 0.3476,
          longitude: 32.5825,
        }),
      })
    )
    assert.isFalse(inTown.isPort)
  })

  test('places outside the market are refused', async ({ assert }) => {
    await assert.rejects(
      () =>
        placeDetailsFor('UG', 'google:nairobi', 's', fakeProvider({ details: async () => null })),
      /isn't in Uganda/
    )
  })
})

test.group('Google Places driver', () => {
  test('autocomplete is limited to the market and keeps the key server-side', async ({
    assert,
  }) => {
    const { impl, calls } = fakeFetch(() => ({
      suggestions: [
        {
          placePrediction: {
            placeId: 'ChIJ123',
            text: { text: 'Nakasero Market, Kampala, Uganda' },
            structuredFormat: {
              mainText: { text: 'Nakasero Market' },
              secondaryText: { text: 'Kampala, Uganda' },
            },
          },
        },
      ],
    }))
    const driver = new GooglePlacesDriver('test-key', impl)
    const results = await driver.autocomplete('nakasero', 'UG', 'session-7')

    const body = JSON.parse(String(calls[0].init?.body))
    assert.deepEqual(body.includedRegionCodes, ['ug'])
    assert.equal(body.sessionToken, 'session-7')
    assert.equal((calls[0].init?.headers as Record<string, string>)['X-Goog-Api-Key'], 'test-key')
    assert.deepEqual(results, [
      {
        id: 'google:ChIJ123',
        name: 'Nakasero Market',
        address: 'Kampala, Uganda',
        isPort: false,
        latitude: null,
        longitude: null,
        source: 'google',
      },
    ])
  })

  test('details returns coordinates, and refuses another country', async ({ assert }) => {
    const place = (country: string) => ({
      id: 'ChIJ123',
      displayName: { text: 'Nakasero Market' },
      formattedAddress: 'Nakasero, Kampala, Uganda',
      location: { latitude: 0.317, longitude: 32.58 },
      addressComponents: [{ shortText: country, types: ['country', 'political'] }],
    })
    const ug = fakeFetch(() => place('UG'))
    const found = await new GooglePlacesDriver('k', ug.impl).details('ChIJ123', 'UG', 's1')
    assert.equal(found?.latitude, 0.317)
    assert.include(ug.calls[0].url, 'sessionToken=s1')
    assert.include(
      (ug.calls[0].init?.headers as Record<string, string>)['X-Goog-FieldMask'],
      'location'
    )

    const ke = fakeFetch(() => place('KE'))
    assert.isNull(await new GooglePlacesDriver('k', ke.impl).details('ChIJ123', 'UG'))
  })

  test('provider errors surface instead of returning nothing', async ({ assert }) => {
    const { impl } = fakeFetch(() => ({ error: 'denied' }), 403)
    await assert.rejects(() => new GooglePlacesDriver('k', impl).autocomplete('x y', 'UG'), /403/)
  })
})

test.group('Pins dropped on the map', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => clearPlacesCache())

  const port = getMarket('GY').places.find((p) => p.isPort && p.radiusKm)!
  const town = getMarket('GY').places.find((p) => !p.isPort)!

  const geocoded = (country: string) => ({
    status: 'OK',
    results: [
      {
        place_id: 'ChIJpin',
        formatted_address: 'Lot 12 Water Street, Georgetown, Guyana',
        address_components: [{ short_name: country, types: ['country', 'political'] }],
      },
    ],
  })

  test('the driver asks Google for the address and keeps the pin where it was dropped', async ({
    assert,
  }) => {
    const { impl, calls } = fakeFetch(() => geocoded('GY'))
    const found = await new GooglePlacesDriver('secret', impl).reverseGeocode(
      6.80448,
      -58.15527,
      'GY'
    )
    assert.include(calls[0].url, 'latlng=6.80448%2C-58.15527')
    assert.include(calls[0].url, 'key=secret')
    assert.deepInclude(found, {
      name: 'Lot 12 Water Street',
      address: 'Lot 12 Water Street, Georgetown, Guyana',
      latitude: 6.80448,
      longitude: -58.15527,
    })
  })

  test('Plus Codes never become the place name', async ({ assert }) => {
    const component = { short_name: 'GY', types: ['country', 'political'] }
    const plusCodeFirst = fakeFetch(() => ({
      status: 'OK',
      results: [
        {
          place_id: 'GhIJplus',
          types: ['plus_code'],
          formatted_address: '6FXJ+CRP, New Amsterdam, Guyana',
          address_components: [component],
        },
        {
          place_id: 'ChIJmain',
          types: ['route'],
          formatted_address: 'Main Street, New Amsterdam, Guyana',
          address_components: [component],
        },
      ],
    }))
    const preferred = await new GooglePlacesDriver('k', plusCodeFirst.impl).reverseGeocode(
      6.2486,
      -57.5179,
      'GY'
    )
    assert.deepInclude(preferred, {
      id: 'google:ChIJmain',
      name: 'Main Street',
      address: 'Main Street, New Amsterdam, Guyana',
    })

    // Only a code-prefixed address available: the code is dropped from it
    const prefixedOnly = fakeFetch(() => ({
      status: 'OK',
      results: [
        {
          place_id: 'ChIJcode',
          types: ['street_address'],
          formatted_address: 'RR7M+9VG, Main St, Georgetown, Guyana',
          address_components: [component],
        },
      ],
    }))
    const stripped = await new GooglePlacesDriver('k', prefixedOnly.impl).reverseGeocode(
      6.8133,
      -58.165,
      'GY'
    )
    assert.equal(stripped?.name, 'Main St')
    assert.equal(stripped?.address, 'Main St, Georgetown, Guyana')
  })

  test('the driver refuses another country and reports Google errors', async ({ assert }) => {
    const ve = fakeFetch(() => geocoded('VE'))
    assert.isNull(await new GooglePlacesDriver('k', ve.impl).reverseGeocode(6.5, -61, 'GY'))
    const none = fakeFetch(() => ({ status: 'ZERO_RESULTS', results: [] }))
    assert.isUndefined(await new GooglePlacesDriver('k', none.impl).reverseGeocode(0, -40, 'GY'))
    const denied = fakeFetch(() => ({ status: 'REQUEST_DENIED' }))
    await assert.rejects(
      () => new GooglePlacesDriver('k', denied.impl).reverseGeocode(6.8, -58.1, 'GY'),
      /REQUEST_DENIED/
    )
  })

  test('a pin inside a customs zone starts the import flow, with the exact pin coordinates', async ({
    assert,
  }) => {
    const lat = port.latitude + 0.0012345678
    const provider = fakeProvider({
      reverseGeocode: async (latitude, longitude) => ({
        id: 'google:ChIJport',
        name: 'Wharf Road',
        address: 'Wharf Road, Georgetown, Guyana',
        isPort: false,
        latitude,
        longitude,
        source: 'google',
      }),
    })
    const found = await placeAt('GY', lat, port.longitude, provider)
    assert.isTrue(found.isPort)
    assert.equal(found.name, 'Wharf Road')
    assert.equal(found.latitude, Number(lat.toFixed(5)))
  })

  test('a remote spot Google only knows by its Plus Code has no address, not another country', async ({
    assert,
  }) => {
    // What Google returns for interior Essequibo: one Plus Code, no country
    const { impl } = fakeFetch(() => ({
      status: 'OK',
      results: [{ place_id: 'GhIJrural', types: ['plus_code'], formatted_address: '68V36C22+22' }],
    }))
    assert.isUndefined(await new GooglePlacesDriver('k', impl).reverseGeocode(7.2, -58.6, 'GY'))
  })

  test('a remote pin inside the country is accepted and labelled', async ({ assert }) => {
    const provider = fakeProvider({ reverseGeocode: async () => undefined })
    const near = await placeAt('GY', town.latitude + 0.001, town.longitude, provider)
    assert.include(near.name, town.name)

    const interior = await placeAt('GY', 4.5, -59.0, provider)
    assert.equal(interior.name, 'Pinned location')
    assert.equal(interior.address, '4.5, -59')
    assert.deepInclude(interior, { latitude: 4.5, longitude: -59 })
  })

  test('without an address, a pin outside the country box is still refused', async ({ assert }) => {
    const unknown = fakeProvider({ reverseGeocode: async () => undefined })
    // Atlantic, north-east of Georgetown: no address and outside Guyana
    await assert.rejects(() => placeAt('GY', 9.5, -55.0, unknown), /isn't in Guyana/)
    // Catalog-only mode (no provider) checks the box too
    await assert.rejects(() => placeAt('GY', 10.48, -66.9, null), /isn't in Guyana/)
    await assert.rejects(() => placeAt('UG', -1.29, 36.82, null), /isn't in Uganda/)
  })

  test('a pin outside the market is refused', async ({ assert }) => {
    await assert.rejects(
      () => placeAt('GY', 10.5, -66.9, fakeProvider({ reverseGeocode: async () => null })),
      /isn't in Guyana/
    )
  })

  test('if the provider is down, the pin is labelled after the nearest known place', async ({
    assert,
  }) => {
    const provider = fakeProvider({
      reverseGeocode: async () => {
        throw new Error('Google is down')
      },
    })
    const found = await placeAt('GY', town.latitude + 0.001, town.longitude, provider)
    assert.include(found.name, town.name)
    assert.equal(found.id, `pin:${Number((town.latitude + 0.001).toFixed(5))},${town.longitude}`)
  })

  test('the same spot is looked up once', async ({ assert }) => {
    let calls = 0
    const provider = fakeProvider({
      reverseGeocode: async (latitude, longitude) => {
        calls += 1
        return { ...suggestion('x', 'Spot'), latitude, longitude }
      },
    })
    await placeAt('GY', 6.804481, -58.155271, provider)
    await placeAt('GY', 6.804483, -58.155269, provider) // same to ~1 m
    assert.equal(calls, 1)
  })

  test('GET /places/reverse answers for the user’s market and validates the point', async ({
    client,
    assert,
  }) => {
    const shipper = await makeUser('shipper', 'GY')
    const response = await client
      .get('/api/v1/places/reverse')
      .qs({ lat: town.latitude, lng: town.longitude })
      .loginAs(shipper)
    response.assertStatus(200)
    assert.include(dataOf(response).name, town.name)
    assert.equal(dataOf(response).latitude, Number(town.latitude.toFixed(5)))

    const bad = await client.get('/api/v1/places/reverse').qs({ lat: 120, lng: 0 }).loginAs(shipper)
    bad.assertStatus(422)
    ;(await client.get('/api/v1/places/reverse').qs({ lat: 6.8, lng: -58.1 })).assertStatus(401)
  })
})
