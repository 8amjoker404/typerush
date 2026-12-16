import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { vehicle } from '../src/game/vehicle.js'
import { cars } from '../src/data/courses.js'

// Load actual GLB geometry in Node. Texture decoding is verified in Chrome.
async function readShell(id, folder = '') {
  const bytes = await readFile(
    new URL('../public/cars/' + folder + id + '.glb', import.meta.url),
  )
  assert.equal(bytes.subarray(0, 4).toString(), 'glTF')
  assert.ok(bytes.length < 1200000)
  const end = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.subarray(20, end))
  assert.equal(json.images.length, 2)
  assert.equal(json.materials[1].name, 'Glazing')
  json.materials[0].pbrMetallicRoughness = {}
  const header = JSON.stringify(json)
  bytes.write(header.padEnd(end - 20, ' '), 20)
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const shell = gltf.scene.children[0]
  for (const mesh of shell.children) {
    const normals = mesh.geometry.getAttribute('normal')
    const n = new Vector3()
    for (let i = 0; i < normals.count; i++) {
      assert.ok(
        Math.abs(n.fromBufferAttribute(normals, i).lengthSq() - 1) < 0.001,
        'Invalid normal on ' + shell.name,
      )
    }
  }
  return shell
}

test('every garage vehicle has a distinct silhouette and four grounded wheels', async () => {
  const profiles = new Set()
  for (const id of cars.keys()) {
    const shell = await readShell(id)
    const car = vehicle(id, () => {}, shell)
    const wheels = car.children.filter((part) => part.isGroup && part !== shell)
    assert.equal(wheels.length, 4)
    for (const wheel of wheels)
      assert.ok(Math.abs(new Box3().setFromObject(wheel).min.y) < 0.005)
    const size = new Box3().setFromObject(car).getSize(new Vector3())
    assert.ok(size.x < 3 && size.z < 5.2)
    // Compare the roofline along the length of each body, including the rear deck.
    const roofline = Array(10).fill(0)
    const vertex = new Vector3()
    car.traverse((part) => {
      if (!part.isMesh) return
      const points = part.geometry.attributes.position
      for (let i = 0; i < points.count; i++) {
        vertex.fromBufferAttribute(points, i).applyMatrix4(part.matrixWorld)
        const slot = Math.max(0, Math.min(9, Math.floor((vertex.z + 2.5) * 2)))
        roofline[slot] = Math.max(roofline[slot], Math.round(vertex.y * 100))
      }
    })
    profiles.add(roofline.join(','))
  }
  assert.equal(profiles.size, cars.length)
})

test('mobile shells match desktop fitment and use smaller texture payloads', async () => {
  for (const id of cars.keys()) {
    const desktop = await readShell(id)
    const mobile = await readShell(id, 'mobile/')
    assert.deepEqual(mobile.userData, desktop.userData)
    for (const part of mobile.children) assert.ok(part.geometry.index.count > 0)
    const sizes = await Promise.all(
      ['', 'mobile/'].map(
        async (folder) =>
          (
            await readFile(
              new URL(
                '../public/cars/' + folder + id + '.glb',
                import.meta.url,
              ),
            )
          ).length,
      ),
    )
    assert.ok(sizes[1] < sizes[0] * 0.8)
  }
})
