import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import drive from '@adonisjs/drive/services/main'
import LoadDocument from '#models/load_document'
import { dataOf, deliver, JPEG_BYTES, makeLoad, makeUser } from '#tests/helpers'
import { deleteAccount } from '#services/account_service'

test.group('Admin / loads and users', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    drive.fake('fs')
    return () => drive.restore('fs')
  })

  test('only staff can use the admin endpoints', async ({ client }) => {
    const shipper = await makeUser('shipper')
    for (const path of ['/api/v1/admin/loads', '/api/v1/admin/users']) {
      ;(await client.get(path).loginAs(shipper)).assertStatus(403)
      ;(await client.get(path)).assertStatus(401)
    }
  })

  test('staff see loads from both markets, filtered and searched', async ({ client, assert }) => {
    const admin = await makeUser('admin')
    const ug = await makeUser('shipper', 'UG', 'Nile Shipper')
    const gy = await makeUser('shipper', 'GY', 'Demerara Shipper')
    const ugLoad = await makeLoad(ug)
    const gyLoad = await makeLoad(gy, {
      pickupSummary: 'Georgetown Wharves',
      dropoffSummary: 'Linden',
    })

    const all = await client.get('/api/v1/admin/loads').loginAs(admin)
    all.assertStatus(200)
    const refs = dataOf(all).map((l: { reference: string }) => l.reference)
    assert.includeMembers(refs, [ugLoad.reference, gyLoad.reference])
    const row = dataOf(all).find((l: { id: number }) => l.id === gyLoad.id)
    assert.equal(row.shipper.fullName, 'Demerara Shipper')
    assert.equal(row.shipper.company, 'Acme Logistics')
    assert.properties((all.body() as { metadata: object }).metadata, [
      'total',
      'perPage',
      'currentPage',
    ])

    const gyOnly = await client.get('/api/v1/admin/loads').qs({ market: 'GY' }).loginAs(admin)
    assert.isTrue(dataOf(gyOnly).every((l: { market: string }) => l.market === 'GY'))

    for (const q of [gyLoad.reference, gy.phone.slice(-6), 'Demerara Shipper', 'Linden']) {
      const found = await client.get('/api/v1/admin/loads').qs({ q }).loginAs(admin)
      assert.deepEqual(
        dataOf(found).map((l: { id: number }) => l.id),
        [gyLoad.id],
        `search "${q}"`
      )
    }
    // A status that doesn't exist (cast past the typed client on purpose)
    const invalid = await client
      .get('/api/v1/admin/loads')
      .qs({ status: 'NOPE' as never })
      .loginAs(admin)
    invalid.assertStatus(422)
  })

  test('a load in full: addresses, parties, escrow history, payments, timeline, proof of delivery', async ({
    client,
    assert,
  }) => {
    const admin = await makeUser('admin')
    const shipper = await makeUser('shipper')
    const driver = await makeUser('driver')
    const load = await makeLoad(shipper)
    await client.post(`/api/v1/loads/${load.id}/publish`).loginAs(shipper)
    await client.post(`/api/v1/loads/${load.id}/accept`).loginAs(driver)
    await client.post(`/api/v1/loads/${load.id}/deposit`).json({ method: 'mtn' }).loginAs(shipper)
    await client
      .post(`/api/v1/loads/${load.id}/progress`)
      .json({ status: 'IN_TRANSIT' })
      .loginAs(driver)
    ;(await deliver(client, load.id, driver)).assertStatus(200)

    const response = await client.get(`/api/v1/admin/loads/${load.id}`).loginAs(admin)
    response.assertStatus(200)
    const data = dataOf(response)
    assert.equal(data.load.status, 'DELIVERED')
    assert.isNotNull(data.load.location, 'staff see exact addresses')
    assert.equal(data.shipper.id, shipper.id)
    assert.equal(data.driver.id, driver.id)
    assert.equal(data.escrows.at(-1).status, 'HELD')
    assert.isAtLeast(data.payments.length, 1)
    assert.deepEqual(
      data.events.map((e: { toStatus: string }) => e.toStatus),
      ['DRAFT', 'OPEN', 'MATCHED', 'SECURED', 'IN_TRANSIT', 'DELIVERED']
    )
    assert.equal(data.load.delivery.receiverName, 'Peter Okello')

    const photo = await client.get(`/api/v1/admin/loads/${load.id}/delivery-photo`).loginAs(admin)
    photo.assertStatus(200)
    photo.assertHeader('cache-control', 'private, no-store')
    ;(await client.get('/api/v1/admin/loads/999999').loginAs(admin)).assertStatus(404)
  })

  test('staff can open a load’s customs documents', async ({ client }) => {
    const admin = await makeUser('admin')
    const shipper = await makeUser('shipper', 'GY')
    const load = await makeLoad(shipper)
    await drive.use().put('loads/test/bill.jpg', JPEG_BYTES)
    const doc = await LoadDocument.create({
      loadId: load.id,
      requirementId: 'bill_of_lading',
      fileKey: 'loads/test/bill.jpg',
      mimeType: 'image/jpeg',
      originalName: 'bill.jpg',
      sizeBytes: JPEG_BYTES.length,
      uploadedBy: shipper.id,
    })
    const file = await client
      .get(`/api/v1/admin/loads/${load.id}/documents/${doc.id}`)
      .loginAs(admin)
    file.assertStatus(200)
    file.assertHeader('content-type', 'image/jpeg')
    ;(
      await client.get(`/api/v1/admin/loads/${load.id}/documents/${doc.id + 1}`).loginAs(admin)
    ).assertStatus(404)
  })

  test('user lookup: search, role filter, and deleted accounts left out', async ({
    client,
    assert,
  }) => {
    const admin = await makeUser('admin')
    const shipper = await makeUser('shipper', 'GY', 'Rohan Persaud')
    const driver = await makeUser('driver', 'GY', 'Ravi Singh')
    const gone = await makeUser('shipper', 'GY', 'Gone Shipper')
    await makeLoad(gone) // history, so deletion anonymises instead of removing the row
    await deleteAccount(gone)

    const byName = await client.get('/api/v1/admin/users').qs({ q: 'Rohan' }).loginAs(admin)
    assert.deepEqual(
      dataOf(byName).map((u: { id: number }) => u.id),
      [shipper.id]
    )
    const byPhone = await client
      .get('/api/v1/admin/users')
      .qs({ q: driver.phone.slice(-5) })
      .loginAs(admin)
    assert.include(
      dataOf(byPhone).map((u: { id: number }) => u.id),
      driver.id
    )
    const drivers = await client.get('/api/v1/admin/users').qs({ role: 'driver' }).loginAs(admin)
    assert.isTrue(dataOf(drivers).every((u: { role: string }) => u.role === 'driver'))
    const all = await client.get('/api/v1/admin/users').qs({ q: 'deleted' }).loginAs(admin)
    assert.notInclude(
      dataOf(all).map((u: { id: number }) => u.id),
      gone.id
    )
  })

  test('a user in full: profiles and recent loads', async ({ client, assert }) => {
    const admin = await makeUser('admin')
    const shipper = await makeUser('shipper')
    const load = await makeLoad(shipper)

    const response = await client.get(`/api/v1/admin/users/${shipper.id}`).loginAs(admin)
    response.assertStatus(200)
    const data = dataOf(response)
    assert.equal(data.user.shipperProfile.companyName, 'Acme Logistics')
    assert.deepEqual(
      data.recentLoads.map((l: { id: number }) => l.id),
      [load.id]
    )
    ;(await client.get('/api/v1/admin/users/999999').loginAs(admin)).assertStatus(404)
  })
})
