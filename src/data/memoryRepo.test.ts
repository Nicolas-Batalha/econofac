import { describe, expect, test } from 'vitest'
import { computeBalances } from '../domain/balances'
import { MemoryRepo } from './memoryRepo'
import { RepoError } from './repository'

async function coupleWithOne() {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  const c = await repo.createCouple('Nós', 'Ana')
  return { repo, c }
}

describe('MemoryRepo couples', () => {
  test('create couple seeds goals and categories', async () => {
    const { repo } = await coupleWithOne()
    expect((await repo.listGoals()).map((g) => g.name)).toEqual(['Casa', 'Carro', 'Habilitação', 'Móveis', 'Casamento'])
    expect(await repo.listCategories()).toHaveLength(5)
  })

  test('second member joins, third is rejected', async () => {
    const { repo, c } = await coupleWithOne()
    await repo.signUp('b@x.com', 'secret1')
    await repo.joinCouple(c.inviteCode.toLowerCase(), 'Bia')
    expect(await repo.listMembers()).toHaveLength(2)
    await repo.signUp('c@x.com', 'secret1')
    await expect(repo.joinCouple(c.inviteCode, 'Caio')).rejects.toMatchObject({ code: 'couple_full' })
  })

  test('invalid code', async () => {
    const { repo } = await coupleWithOne()
    await repo.signUp('b@x.com', 'secret1')
    const err = await repo.joinCouple('NOPE00', 'Bia').catch((e) => e)
    expect(err).toBeInstanceOf(RepoError)
    expect(err.code).toBe('invalid_code')
  })

  test('wrong password', async () => {
    const { repo } = await coupleWithOne()
    await repo.signOut()
    await expect(repo.signIn('a@x.com', 'nope')).rejects.toMatchObject({ code: 'invalid_credentials' })
  })
})

describe('MemoryRepo money', () => {
  test('deleting a goal returns its money to free balance', async () => {
    const { repo } = await coupleWithOne()
    const me = (await repo.getMe())!
    const [casa] = await repo.listGoals()
    const base = { categoryId: null, memberId: me.id, date: '2026-12-01', note: null, isContribution: false }
    await repo.saveTransaction({ ...base, type: 'deposit', amount: 1000, goalId: null })
    await repo.saveTransaction({ ...base, type: 'goal_in', amount: 600, goalId: casa.id })
    expect(computeBalances(await repo.listTransactions()).free).toBe(400)
    await repo.deleteGoal(casa.id)
    expect(computeBalances(await repo.listTransactions()).free).toBe(1000)
  })

  test('subscribe notifies changes', async () => {
    const { repo } = await coupleWithOne()
    const seen: string[] = []
    const off = repo.subscribe((t) => seen.push(t))
    await repo.saveWeddingItem({ name: 'Bolo', price: 100, bought: false, sortOrder: 0 })
    off()
    await repo.saveWeddingItem({ name: 'Doces', price: 100, bought: false, sortOrder: 1 })
    expect(seen).toEqual(['wedding_items'])
  })

  test('demo seed is consistent', async () => {
    const repo = new MemoryRepo('demo')
    const b = computeBalances(await repo.listTransactions())
    expect(b.total).toBeGreaterThan(0)
    expect(b.free).toBeGreaterThan(0)
  })
})

test('category keeps chosen colour and icon', async () => {
  const { repo } = await coupleWithOne()
  const [first] = await repo.listCategories()
  await repo.saveCategory({ ...first, color: '#8FD3FF', icon: 'pet' })
  const saved = (await repo.listCategories()).find((c) => c.id === first.id)
  expect(saved).toMatchObject({ color: '#8FD3FF', icon: 'pet' })
})

describe('MemoryRepo needs', () => {
  test('a new couple starts with Casa and Maquiagem lists', async () => {
    const { repo } = await coupleWithOne()
    expect((await repo.listNeedLists()).map((l) => [l.name, l.icon])).toEqual([['Casa', 'house'], ['Maquiagem', 'makeup']])
  })

  test('deleting a list removes its items', async () => {
    const { repo } = await coupleWithOne()
    const me = (await repo.getMe())!
    const [casa, maq] = await repo.listNeedLists()
    await repo.saveNeedItem({ listId: casa.id, name: 'Toalha', price: 8000, requestedBy: me.id, boughtAt: null })
    await repo.saveNeedItem({ listId: maq.id, name: 'Base', price: null, requestedBy: me.id, boughtAt: null })
    await repo.deleteNeedList(casa.id)
    expect((await repo.listNeedItems()).map((i) => i.name)).toEqual(['Base'])
    expect((await repo.listNeedItems())[0].createdAt).toBeTruthy()
  })
})
