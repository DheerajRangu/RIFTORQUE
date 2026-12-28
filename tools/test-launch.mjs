import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'

// Exercise control routing without a WebGL context. Browser coverage lives
// in test-paddock.cjs and also checks layout and the live preview.
const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const input = read('index.html').split('<dialog id="menu">')[1].split('</dialog>')[0]
const nodes = new Map()
class Element {
  constructor(id = '') {
    this.id = id
    this.children = []
    if (id) nodes.set(id, this)
    this.dataset = {}
    this.classList = { add() {} }
    this.style = {
      setProperty: (key, url) => {
        assert(!url.includes('undefined'))
      },
    }
  }
  append(...items) {
    for (const item of items) {
      if (item.parent) item.parent.children = item.parent.children.filter((c) => c !== item)
      item.parent = this
      this.children.push(item)
    }
  }
  contains(item) {
    return item === this || this.children.some((c) => c.contains(item))
  }
  setAttribute(k, v) {
    this[k] = v
  }
  addEventListener() {}
  click() {
    this.onclick?.()
  }
  set innerHTML(v) {
    this.children = []
    for (const [, id] of v.matchAll(/id="([^"]+)"/g)) this.append(new Element(id))
  }
}
const menu = new Element('menu')
const buttons = []
for (const [, type, id] of input.matchAll(/<(button|small|div|p) id="([^"]+)"/g)) {
  const element = new Element(id)
  if (type === 'button' && !/^(watchReward|part\d)$/.test(id)) buttons.push(element)
  menu.append(element)
}
const pages = ['Home', 'Modes', 'Settings', 'Worlds', 'Workshop']
const dock = new Element()
menu.querySelectorAll = (q) =>
  q === ':scope>p'
    ? [nodes.get('chaosStats')]
    : q === ':scope>button'
      ? buttons
      : pages.map((n) => nodes.get('deck' + n))
menu.querySelector = (q) => (q === '.dock' ? dock : new Element())
let observe
const scope = {
  document: { getElementById: (id) => nodes.get(id), createElement: () => new Element() },
  garage: { selected: 0, credits: 520, owned: [0] },
  cars: [{ name: 'Kestrel', type: 'Street', power: 'Pulse' }],
  MutationObserver: class {
    constructor(cb) {
      observe = cb
    }
    observe() {}
  },
  shots: {},
}
for (const { id } of buttons)
  if (existsSync(new URL('../src/cards/' + id + '.jpg', import.meta.url)))
    scope.shots['./cards/' + id + '.jpg'] = id
const source = read('src/launch.ts')
  .replace(/^import .*$/gm, '')
  .replace(/const shots = import.meta.glob[^]*?\n\}\)/, '')
  .replace('export function launchDeck', 'function launchDeck')
runInNewContext(stripTypeScriptTypes(source), scope)
const deck = scope.launchDeck(
  menu,
  () => {},
  () => '#fff',
)
menu.open = true
assert.ok(nodes.get('switches').contains(nodes.get('bloodEffects')))
observe()
assert.equal(nodes.get('driverCar').textContent, 'Kestrel')
assert.equal(nodes.get('resume').textContent, 'Play  ›')
nodes.get('browseRides').click()
const modes = new Set()
for (const genre of nodes.get('genres').children) {
  genre.click()
  const list = nodes.get('linecards').children
  assert.equal(list.length, 5)
  for (const item of list) modes.add(item.id)
  for (const b of buttons) assert(menu.contains(b), b.id)
}
assert.equal(modes.size, 25)
assert(deck.back())
assert(!deck.back())
for (const tab of [3, 4, 0]) {
  dock.children[tab].click()
  assert.equal(pages.filter((n) => !nodes.get('deck' + n).hidden).length, 1)
}
menu.open = false
observe()
menu.open = true
observe()
assert.equal(nodes.get('resume').textContent, 'Resume  ›')
console.log('All 25 mode links, poster mappings, navigation and resume state passed')
