// Генерирует демонстрационные GLB из параллелепипедов
import { mkdirSync, writeFileSync } from 'node:fs'
const colors = { 'Бетон': [.55,.55,.52], 'Стекло': [.1,.35,.6], 'Металл': [.3,.34,.38], 'Кровля': [.45,.12,.08], 'Дерево': [.3,.15,.05], 'Краска': [.05,.3,.2] }

function glb(file, groups) {
  mkdirSync(`public/models/${file.split('/').slice(0, -1).join('/')}`, { recursive: true })
  const pos = [], nor = [], idx = []
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const start = pos.length / 3
    for (const [u, v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const p = [0,0,0], n = [0,0,0]
      p[a] = s / 2; p[(a+1)%3] = u * s / 2; p[(a+2)%3] = v / 2; n[a] = s
      pos.push(...p); nor.push(...n)
    }
    idx.push(...[0,1,2,0,2,3].map(i => i + start))
  }
  const bin = Buffer.concat([Buffer.from(new Float32Array(pos).buffer), Buffer.from(new Float32Array(nor).buffer), Buffer.from(new Uint16Array(idx).buffer)])
  const names = Object.keys(colors), nodes = [], top = []
  for (const [group, parts] of groups) {
    const children = parts.map(([title, mat, translation, scale]) =>
      nodes.push({ name: `part-${nodes.length}`, mesh: names.indexOf(mat), translation, scale, extras: { title, material: mat } }) - 1)
    top.push(nodes.push({ name: `group-${top.length}`, children, extras: { title: group } }) - 1)
  }
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: top }], nodes,
    materials: names.map(name => ({ name, pbrMetallicRoughness: { baseColorFactor: [...colors[name], 1], metallicFactor: .1, roughnessFactor: .7 } })),
    meshes: names.map((_, material) => ({ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material }] })),
    buffers: [{ byteLength: bin.length }],
    bufferViews: [[0,288],[288,288],[576,72]].map(([byteOffset, byteLength]) => ({ buffer: 0, byteOffset, byteLength })),
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-.5,-.5,-.5], max: [.5,.5,.5] },
      { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' }]
  }
  let text = Buffer.from(JSON.stringify(json))
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)])
  const u32 = (...v) => Buffer.from(new Uint32Array(v).buffer)
  writeFileSync(`public/models/${file}`, Buffer.concat([u32(0x46546C67, 2, 28 + text.length + bin.length), u32(text.length, 0x4E4F534A), text, u32(bin.length, 0x004E4942), bin]))
}

const floors = [1, 2, 3]
glb('buildings/office.glb', [
  ...floors.map(f => [`Этаж ${f}`, [
    [`Стены, этаж ${f}`, 'Бетон', [0, f*3-1.5, 0], [12, 2.9, 6]],
    ...[-4,-1.3,1.3,4].map((x, i) => [`Окно ${f}0${i+1}`, 'Стекло', [x, f*3-1.3, 3.02], [1.6, 1.5, .1]])]]),
  ['Крыша и вход', [['Крыша', 'Кровля', [0,9.2,0], [12.6,.4,6.6]], ['Козырёк', 'Металл', [0,2.5,3.5], [3,.15,1]]]]])
glb('infrastructure/bridge.glb', [
  ['Пролёт', [['Дорожное полотно', 'Бетон', [0,3,0], [20,.5,5]]]],
  ['Опоры', [-7,0,7].map((x, i) => [`Опора ${i+1}`, 'Бетон', [x,1.4,0], [1,2.8,4]])],
  ['Ограждения', [-2.4,2.4].map((z, i) => [`Перила ${i+1}`, 'Металл', [0,3.9,z], [20,.2,.15]])]])
glb('equipment/pump.glb', [
  ['Основание', [['Рама', 'Металл', [0,.2,0], [6,.4,2.5]]]],
  ['Агрегат', [['Электродвигатель', 'Краска', [-1.5,1.3,0], [2.2,1.6,1.6]], ['Вал', 'Металл', [0,1.3,0], [.8,.3,.3]], ['Корпус насоса', 'Краска', [1.4,1.3,0], [2,1.8,1.4]]]],
  ['Трубы', [['Напорный патрубок', 'Металл', [1.4,2.8,0], [.7,1.2,.7]], ['Всасывающий патрубок', 'Металл', [3,1.3,0], [1.2,.7,.7]]]]])
