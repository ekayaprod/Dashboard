import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SearchHelper, ListRenderer } from './app-ui.js'

describe('app-ui.js - SearchHelper', () => {
  it('should export SearchHelper', () => {
    expect(SearchHelper).toBeDefined()
  })

  it('createIndex should add non-enumerable _searchContent property', () => {
    const items = [
      { id: 1, name: 'Apple', desc: 'Red fruit' },
      { id: 2, name: 'Banana', desc: 'Yellow fruit' }
    ]

    SearchHelper.createIndex(items, ['name', 'desc'])

    expect(items[0]._searchContent).toBeDefined()
    expect(items[0]._searchContent).toContain('apple')
    expect(items[0]._searchContent).toContain('red fruit')
    expect(Object.keys(items[0])).not.toContain('_searchContent')
    expect(JSON.stringify(items[0])).not.toContain('_searchContent')
  })

  it('searchIndex should find items using the index', () => {
    const items = [
      { id: 1, name: 'Apple', desc: 'Red fruit' },
      { id: 2, name: 'Banana', desc: 'Yellow fruit' },
      { id: 3, name: 'Cherry', desc: 'Red fruit' }
    ]

    SearchHelper.createIndex(items, ['name', 'desc'])

    const results = SearchHelper.searchIndex(items, 'red')
    expect(results).toHaveLength(2)
    expect(results.map(i => i.name)).toEqual(['Apple', 'Cherry'])

    const results2 = SearchHelper.searchIndex(items, 'banana')
    expect(results2).toHaveLength(1)
    expect(results2[0].name).toBe('Banana')
  })

  it('searchIndex should return empty array for no matches', () => {
    const items = [{ id: 1, name: 'Apple' }]
    SearchHelper.createIndex(items, ['name'])

    expect(SearchHelper.searchIndex(items, 'orange')).toHaveLength(0)
  })

  it('searchIndex should be case-insensitive', () => {
    const items = [{ id: 1, name: 'Apple' }]
    SearchHelper.createIndex(items, ['name'])

    expect(SearchHelper.searchIndex(items, 'APPLE')).toHaveLength(1)
  })

  it('searchIndexAsync should find items asynchronously', async () => {
    const items = [
      { id: 1, name: 'Apple' },
      { id: 2, name: 'Banana' },
      { id: 3, name: 'Cherry' }
    ]

    SearchHelper.createIndex(items, ['name'])

    const results = await SearchHelper.searchIndexAsync(items, 'apple')
    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('Apple')
  })

  it('searchIndexAsync should handle chunking correctly', async () => {
    const items = Array.from({ length: 100 }, (_, i) => ({
      id: i,
      name: `Item ${i}`
    }))

    SearchHelper.createIndex(items, ['name'])

    const results = await SearchHelper.searchIndexAsync(items, 'item', 10)
    expect(results).toHaveLength(100)
  })

  it('searchIndexAsync should return all items if term is empty', async () => {
    const items = [{ id: 1, name: 'A' }]
    const results = await SearchHelper.searchIndexAsync(items, '')
    expect(results).toBe(items)
  })
})

describe('app-ui.js - ListRenderer', () => {
  beforeEach(() => {
    document.body.innerHTML = '<ul id="list-container"></ul>'
  })

  it('should pass index to createItemElement', () => {
    const container = document.getElementById('list-container')
    const items = ['a', 'b', 'c']
    const createItemElement = vi.fn((item, index) => {
      const li = document.createElement('li')
      li.textContent = `${item}-${index}`
      return li
    })

    ListRenderer.renderList({ container, items, createItemElement })

    expect(createItemElement).toHaveBeenCalledTimes(3)
    expect(createItemElement).toHaveBeenNthCalledWith(1, 'a', 0)
    expect(createItemElement).toHaveBeenNthCalledWith(2, 'b', 1)
    expect(createItemElement).toHaveBeenNthCalledWith(3, 'c', 2)
    expect(container.children.length).toBe(3)
    expect(container.children[0].textContent).toBe('a-0')
    expect(container.children[2].textContent).toBe('c-2')
  })

  const renderWithAppend = (appendFlag) => {
    const container = document.getElementById('list-container')
    container.innerHTML = '<li>Existing</li>'

    ListRenderer.renderList({
      container,
      items: ['new'],
      createItemElement: () => document.createElement('li'),
      append: appendFlag
    })
    return container.children.length
  }

  it('should clear container if append is false', () => {
    expect(renderWithAppend(false)).toBe(1)
  })

  it('should append to container if append is true', () => {
    expect(renderWithAppend(true)).toBe(2)
  })
})
