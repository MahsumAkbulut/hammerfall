import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, stats, cost, resolveRound, settleRound, worlds } from '../src/core/GameState.ts'
import { resolvePath, payout } from '../src/core/RoundResolver.ts'
import { RewardService } from '../src/services/RewardService.ts'
import { SaveService } from '../src/services/SaveService.ts'
import { jarLayout } from '../src/core/Lanes.ts'
import { glassValues, specialGlass } from '../src/config/balance.ts'

const fresh = defaultSave()
const ads = () => new RewardService({ supportsAds: true, showRewardedAd: async () => 'completed' })

test('wings are cheapest and give power, stronger charges, protection and final shield', () => {
  for (let n = 1; n < 100; n++) {
    const save = { ...fresh, powerLevel: n, incomeLevel: n, wingsLevel: n }
    assert.ok(cost(save, 'wings') < cost(save, 'power'))
    assert.ok(cost(save, 'power') < cost(save, 'income'))
  }
  const max = { ...fresh, wingsLevel: 100, incomeLevel: 100 }
  assert.equal(stats(max).income, 8.93)
  assert.equal(stats(max).power, 70)
  assert.equal(resolvePath(max,70,['trap']).blockedTrap,true)
  assert.deepEqual(glassValues(100,100,100), {gold:42,charge:108,trap:72})
})

test('test upgrades have no daily cap across reloads', async () => {
  let raw = JSON.stringify({...fresh, adDay: new Date().toISOString().slice(0,10), adUses: {power:3,income:2,wings:3}})
  const service = new SaveService({getItem: () => raw, setItem: (_, value) => raw = value})
  for (const key of ['power', 'income', 'wings']) {
    const limit = 10
    for (let i = 0; i < limit; i++) service.write(await ads().freeUpgrade(service.load(),key))
    const save = service.load()
    assert.equal(save[key + 'Level'],1 + limit)
    assert.equal((await ads().freeUpgrade(save,key))[key+'Level'],12)
  }
})

test('first-clear chest never exceeds triple in either order and is not farmable', async () => {
  const save = {...fresh, powerLevel: 10,currentWorldLevel: 5,highestUnlockedWorldLevel: 5}
  const result = resolveRound(save)
  assert.ok(result.chest > 0 && result.perfect > 0)
  for (const order of [['triple','double'], ['double','triple']]) {
    let state = settleRound(save,result,'first')
    for (const key of order) {
      state = await ads()[key](state,result,'first')
      assert.equal(await ads()[key](state,result,'first'),state)
    }
    assert.equal(state.coins, 2 * payout(result) + result.chest)
    assert.equal(resolveRound({...state,currentWorldLevel:5}).chest,0)
  }
})

test('resume credits one extra shield at failed row without replaying earlier rewards', () => {
  const path = ['gold','coins','coins','coins','coins','coins','trap','trap','trap']
  const failed = resolvePath(fresh,30,path)
  const resumed = resolvePath(fresh,30,path,undefined,failed.broken)
  assert.ok(resumed.broken > failed.broken)
  assert.equal(resumed.laneBonus,failed.laneBonus)
  assert.equal(resumed.perfect,0)
  assert.equal(resumed.combo,1)
  const bank = settleRound(fresh,resumed,'once')
  assert.equal(bank.totalRounds,1)
  assert.deepEqual(bank.runs[1], { attempts: 1, wins: 0 })
  assert.equal(settleRound(bank,resumed,'twice'),bank)
})

test('special glass unlocks, double hazards and unique effects', () => {
  for (const {level} of worlds) {
    const layout = jarLayout({...fresh,currentWorldLevel:level})
    assert.equal(layout.filter(row=>row.filter(k=>k==='trap').length===2).length,Math.floor(level/20))
    for (const [i,kind] of specialGlass.entries()) if (level < [10,20,30,50,60,70][i]) assert.ok(!layout.flat().includes(kind))
  }
  const play = (...kinds) => resolvePath(fresh,100,kinds)
  assert.equal(play('gem').gems,1)
  assert.ok(!specialGlass.includes('ice'))
  assert.ok(play('gold','vault').extra > play('vault').extra)
  assert.ok(play('magnet','empty').extra > 0)
  assert.equal(play('bomb').extra,6)
  assert.equal(play('rainbow').extra,15)
  assert.ok(play('coins','coins','coins').combo > 1)
})

test('fiftieth wings tier reduces the first hit only and the save preserves local outcomes', () => {
  const save = {...fresh,wingsLevel:50}
  const one = resolvePath(save,100,['trap'])
  const two = resolvePath(save,100,['trap','coins','trap'])
  assert.ok(one.trapLoss < two.trapLoss)
  const won = settleRound(save,resolveRound(save),'won')
  const stored = new SaveService({getItem:()=>JSON.stringify(won)}).load()
  assert.deepEqual(stored.runs[1],{attempts:1,wins:1})
})

test('shield persists across pickups and breaks on exactly one trap', () => {
  const kinds = ['shield', 'coins']
  assert.equal(resolvePath(fresh, 100, kinds).shielded, true)
  const blocked = resolvePath(fresh, 100, [...kinds, 'trap'])
  assert.equal(blocked.lastKind, 'trap')
  assert.equal(blocked.blockedTrap, true)
  assert.equal(blocked.shielded, false)
  assert.equal(resolvePath(fresh, 100, [...kinds, 'trap', 'trap']).blockedTrap, false)
})
