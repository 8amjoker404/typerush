import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { vehicle } from './vehicle.js'
import { cars } from '../data/courses.js'

// Limit concurrent image decoding. The same six shells serve both scenes.
export async function loadFleet(state, batch, signal, progress, dispose) {
  // Let a discarded React development mount abort before starting downloads.
  await Promise.resolve()
  signal.throwIfAborted()
  const loader = new GLTFLoader()
  const fleet = []
  let next = 0,
    ready = 0
  const base = matchMedia('(max-width: 700px), (pointer: coarse)').matches
    ? '/cars/mobile/'
    : '/cars/'
  const first = state.current.car
  async function load() {
    while (next < cars.length && !signal.aborted) {
      const id = (first + next++) % cars.length
      const response = await fetch(base + id + '.glb', { signal })
      if (!response.ok) throw new Error('Missing vehicle ' + id)
      const gltf = await loader.parseAsync(await response.arrayBuffer(), '')
      const shell = gltf.scene.children[0]
      if (signal.aborted) {
        dispose(shell)
        return
      }
      fleet[id] = vehicle(id, batch, shell)
      progress(++ready)
    }
  }
  const cleanup = () => fleet.forEach(dispose)
  signal.addEventListener('abort', cleanup, { once: true })
  await Promise.all([load(), load()])
  signal.removeEventListener('abort', cleanup)
  return fleet
}
