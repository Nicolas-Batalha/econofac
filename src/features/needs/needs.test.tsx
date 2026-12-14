import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

const open = (repo = new MemoryRepo('demo')) => {
  render(<App repo={repo} initialPath="/precisamos" />)
  return repo
}

test('adding an item shows it in its list', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: '+ Item' }))
  const dialog = await screen.findByRole('dialog', { name: 'Novo item' })
  await userEvent.type(within(dialog).getByLabelText('Nome'), 'Rímel')
  await userEvent.type(within(dialog).getByLabelText(/Preço/), '80')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Maquiagem' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByRole('button', { name: 'Marcar Rímel como comprado' })).toBeInTheDocument()
  expect((await repo.listNeedItems()).find((i) => i.name === 'Rímel')).toMatchObject({ price: 8000 })
})

test('"Só marcar como comprado" marks the item bought without an expense', async () => {
  const repo = open()
  const before = (await repo.listTransactions()).length
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Base como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Só marcar como comprado' }))
  expect(await screen.findByRole('button', { name: 'Desmarcar Base' })).toBeInTheDocument()
  expect((await repo.listTransactions()).length).toBe(before)
})

test('"Lançar como gasto" + Salvar records the expense and marks bought', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Toalha de banho como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Lançar como gasto' }))
  const dialog = await screen.findByRole('dialog', { name: 'Nova movimentação' })
  expect(within(dialog).getByLabelText('Descrição')).toHaveValue('Toalha de banho')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Contas da casa' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByRole('button', { name: 'Desmarcar Toalha de banho' })).toBeInTheDocument()
  const tx = (await repo.listTransactions()).find((t) => t.note === 'Toalha de banho')
  expect(tx).toMatchObject({ type: 'expense', amount: 8000 })
})

test('closing the expense sheet without saving leaves the item pending', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Base como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Lançar como gasto' }))
  await screen.findByRole('dialog', { name: 'Nova movimentação' })
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('button', { name: 'Marcar Base como comprado' })).toBeInTheDocument()
  expect((await repo.listNeedItems()).find((i) => i.name === 'Base')?.boughtAt).toBeNull()
})

vi.setConfig({ testTimeout: 15000 })

test('Home shows a Precisamos card with pending count and estimate', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/" />)
  const card = await screen.findByRole('link', { name: /Precisamos/ })
  expect(card).toHaveTextContent('3 itens')
  expect(card).toHaveTextContent('~R$ 300,00')
})

test('deleting a list asks first, with the item count', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Editar listas' }))
  const dialog = await screen.findByRole('dialog', { name: 'Listas' })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir lista Casa' }))
  expect(confirm).toHaveBeenLastCalledWith('Apagar a lista Casa e 2 itens?')
  expect((await repo.listNeedLists()).map((l) => l.name)).toContain('Casa')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir lista Casa' }))
  await waitFor(async () => expect((await repo.listNeedLists()).map((l) => l.name)).toEqual(['Maquiagem']))
  confirm.mockRestore()
})

test('adding a list and linking it to a category', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Editar listas' }))
  const dialog = await screen.findByRole('dialog', { name: 'Listas' })
  await userEvent.type(within(dialog).getByLabelText('Nova lista'), 'Pet')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Adicionar lista' }))
  await waitFor(async () => expect((await repo.listNeedLists()).map((l) => l.name)).toContain('Pet'))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Ajustar lista Casa' }))
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Contas da casa' }))
  const casa = async () => (await repo.listNeedLists()).find((l) => l.name === 'Casa')
  const contas = (await repo.listCategories()).find((c) => c.name === 'Contas da casa')!
  await waitFor(async () => expect((await casa())?.categoryId).toBe(contas.id))
})

test('pasting a product link previews its photo, suggests the price and saves both', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ title: 'Rímel X', image: 'https://cdn.loja.com/rimel.jpg', price: 4990 }), {
      headers: { 'content-type': 'application/json' },
    }),
  )
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: '+ Item' }))
  const dialog = await screen.findByRole('dialog', { name: 'Novo item' })
  await userEvent.type(within(dialog).getByLabelText('Nome'), 'Rímel')
  await userEvent.type(within(dialog).getByLabelText(/Link do produto/), 'https://loja.com/rimel')
  await userEvent.tab()
  expect(await within(dialog).findByRole('img', { name: 'Foto de Rímel' })).toHaveAttribute('src', 'https://cdn.loja.com/rimel.jpg')
  expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/preview?url=https%3A%2F%2Floja.com%2Frimel'), expect.anything())
  expect(within(dialog).getByLabelText(/Preço/)).toHaveValue('49,90')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  await waitFor(async () =>
    expect((await repo.listNeedItems()).find((i) => i.name === 'Rímel')).toMatchObject({
      url: 'https://loja.com/rimel', imageUrl: 'https://cdn.loja.com/rimel.jpg', price: 4990,
    }),
  )
  expect(await screen.findByRole('link', { name: 'Abrir link de Rímel' })).toHaveAttribute('href', 'https://loja.com/rimel')
  fetchSpy.mockRestore()
})

test('a failed preview still lets the item be saved with its link', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: '+ Item' }))
  const dialog = await screen.findByRole('dialog', { name: 'Novo item' })
  await userEvent.type(within(dialog).getByLabelText('Nome'), 'Sofá')
  await userEvent.type(within(dialog).getByLabelText(/Link do produto/), 'https://loja.com/sofa')
  await userEvent.tab()
  expect(await within(dialog).findByText('Não achamos foto neste link.')).toBeInTheDocument()
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  await waitFor(async () => expect((await repo.listNeedItems()).find((i) => i.name === 'Sofá')).toMatchObject({ url: 'https://loja.com/sofa', imageUrl: null }))
  fetchSpy.mockRestore()
})
