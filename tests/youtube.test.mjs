import { test } from 'node:test'
import assert from 'node:assert/strict'
import { YouTubeAdapter } from '../src/platform/YouTubeAdapter.ts'

test('Playables lifecycle, storage and load failure protection', async (t) => {
  const log = []
  const listeners = {}
  globalThis.window = { ytgame: {
    game: {
      firstFrameReady: () => log.push('frame'),
      gameReady: () => log.push('ready'),
      loadData: async () => 'saved',
      saveData: async data => log.push(data),
    },
    system: {
      isAudioEnabled: () => false,
      onPause: fn => listeners.pause = fn,
      onResume: fn => listeners.resume = fn,
      onAudioEnabledChange: fn => listeners.audio = fn,
    },
  }}
  t.after(() => { delete globalThis.window })
  const adapter = new YouTubeAdapter()
  await adapter.init()
  assert.equal(adapter.supportsAds, false)
  assert.equal(adapter.store.getItem(), 'saved')
  adapter.ready()
  listeners.pause()
  assert.ok(adapter.paused)
  listeners.resume()
  assert.ok(!adapter.paused)
  listeners.audio(true)
  assert.ok(adapter.audioEnabled)
  adapter.store.setItem('save', 'first')
  adapter.store.setItem('save', 'latest')
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(log, ['frame', 'ready', 'latest'])
  window.ytgame.game.loadData = async () => { throw Error() }
  const offline = new YouTubeAdapter()
  await offline.init()
  assert.throws(() => offline.store.setItem('save', 'empty'))
})
