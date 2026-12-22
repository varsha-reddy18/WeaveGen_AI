import { describe, it, expect } from 'vitest'
import {
  validateDesignSpec,
  buildSpecFromForm,
  contrastRatio,
  evaluateContrast,
  renderComposerToCanvas,
} from '../utils/composer'

function createRecordingCanvas() {
  const ops = []
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: () => ops.push('save'),
    restore: () => ops.push('restore'),
    translate: (x, y) => ops.push(`tr:${x.toFixed(2)},${y.toFixed(2)}`),
    scale: (x, y) => ops.push(`sc:${x.toFixed(2)},${y.toFixed(2)}`),
    rotate: a => ops.push(`rot:${a.toFixed(3)}`),
    beginPath: () => ops.push('bp'),
    closePath: () => ops.push('cp'),
    moveTo: (x, y) => ops.push(`m:${x.toFixed(1)},${y.toFixed(1)}`),
    lineTo: (x, y) => ops.push(`l:${x.toFixed(1)},${y.toFixed(1)}`),
    bezierCurveTo: (...args) => ops.push(`b:${args.map(v => v.toFixed(1)).join(',')}`),
    arc: (...args) => ops.push(`a:${args.map(v => v.toFixed(1)).join(',')}`),
    fill: () => ops.push(`f:${ctx.fillStyle}`),
    stroke: () => ops.push(`s:${ctx.strokeStyle}`),
    fillRect: (x, y, w, h) => ops.push(`fr:${x},${y},${w},${h}:${ctx.fillStyle}`),
    clearRect: () => ops.push('cr'),
    drawImage: () => ops.push('di'),
  }
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
    hash: () => {
      // Deterministic FNV-1a 32-bit hash over recorded draw operations
      let h = 0x811c9dc5
      const str = ops.join('|')
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 0x01000193)
      }
      return (h >>> 0).toString(16)
    },
  }
}

describe('Design Spec validation', () => {
  it('validates a complete composer spec', () => {
    const res = validateDesignSpec({
      motif: 'Floral',
      region: 'Telangana',
      symmetry: 'Horizontal',
      density: 'Medium',
      motifSize: 70,
      backgroundColor: '#681c2b',
      motifColor: '#c6a15b',
      palette: ['#681C2B', '#C6A15B', '#FAF6EF'],
      seed: 1234,
      engine: 'composer',
    })
    expect(res.valid).toBe(true)
    expect(res.spec.motif).toBe('floral')
    expect(res.spec.backgroundColor).toBe('#681C2B')
  })

  it('rejects out-of-range motifSize and invalid hex colors', () => {
    const res = validateDesignSpec({
      motif: 'unknown',
      symmetry: 'horizontal',
      density: 'medium',
      motifSize: 15,
      backgroundColor: 'red',
      motifColor: '#C6A15B',
      palette: [],
      seed: -1,
      engine: 'composer',
    })
    expect(res.valid).toBe(false)
    expect(res.errors.length).toBeGreaterThanOrEqual(4)
  })
})

describe('WCAG Contrast helper', () => {
  it('computes high contrast for gold on deep burgundy and suggests fix when < 3', () => {
    expect(contrastRatio('#C6A15B', '#681C2B')).toBeGreaterThanOrEqual(3)
    const good = evaluateContrast('#C6A15B', '#681C2B', ['#681C2B', '#C6A15B'])
    expect(good.isGood).toBe(true)
    expect(good.applyPatch).toBeNull()

    const poor = evaluateContrast('#773344', '#681C2B', ['#773344', '#681C2B'])
    expect(poor.isGood).toBe(false)
    expect(poor.ratio).toBeLessThan(3)
    expect(poor.applyPatch).not.toBeNull()
  })
})

describe('Deterministic composer rendering', () => {
  it('produces identical output hash for same spec + same seed, and differs for new seed', () => {
    const specA = buildSpecFromForm({ motif: 'Floral', symmetry: 'None', pattern_density: 'Medium' }, 9991)
    const specB = buildSpecFromForm({ motif: 'Floral', symmetry: 'None', pattern_density: 'Medium' }, 9991)
    const specC = buildSpecFromForm({ motif: 'Floral', symmetry: 'None', pattern_density: 'Medium' }, 4444)

    const c1 = createRecordingCanvas()
    const c2 = createRecordingCanvas()
    const c3 = createRecordingCanvas()

    renderComposerToCanvas(c1, specA, 256)
    renderComposerToCanvas(c2, specB, 256)
    renderComposerToCanvas(c3, specC, 256)

    expect(c1.hash()).toBe(c2.hash())
    expect(c1.hash()).not.toBe(c3.hash())
  })
})
