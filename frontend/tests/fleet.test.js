import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { vehicle } from '../src/game/vehicle.js'
import { cars } from '../src/data/courses.js'

test('every garage vehicle has a distinct silhouette and four grounded wheels', () => {
  const profiles = new Set()
  for (const id of cars.keys()) {
    const car = vehicle(id, () => {})
    const wheels = car.children.filter((part) => part.isGroup)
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
