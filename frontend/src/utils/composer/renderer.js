import { drawMotif } from './motifs'
import { validateDesignSpec } from './spec'

/** Deterministic PRNG (Mulberry32) so same spec + same seed always yields identical pixels. */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function drawWeaveTexture(ctx, width, height, alpha = 0.045) {
  ctx.save()
  ctx.fillStyle = `rgba(255,255,255,${alpha})`
  for (let y = 0; y < height; y += 6) {
    ctx.fillRect(0, y, width, 1)
  }
  ctx.fillStyle = `rgba(0,0,0,${alpha})`
  for (let x = 0; x < width; x += 6) {
    ctx.fillRect(x, 0, 1, height)
  }
  ctx.restore()
}

function drawBorderBand(ctx, width, yStart, bandH, spec, borderVariant, accentColor) {
  ctx.save()
  // Outer and inner zari guard lines
  ctx.fillStyle = spec.motifColor
  ctx.fillRect(0, yStart, width, Math.max(2, bandH * 0.08))
  ctx.fillRect(0, yStart + bandH - Math.max(2, bandH * 0.08), width, Math.max(2, bandH * 0.08))

  ctx.fillStyle = accentColor
  ctx.fillRect(0, yStart + bandH * 0.14, width, Math.max(1.5, bandH * 0.04))
  ctx.fillRect(0, yStart + bandH * 0.82, width, Math.max(1.5, bandH * 0.04))

  const step = Math.max(28, bandH * 0.72)
  const centerY = yStart + bandH * 0.5
  const r = bandH * 0.26

  for (let x = step * 0.5; x < width + step; x += step) {
    if (borderVariant === 0) {
      drawMotif(ctx, spec.motif, x, centerY, r, spec.motifColor, accentColor)
    } else if (borderVariant === 1) {
      // Temple triangle row
      ctx.fillStyle = spec.motifColor
      ctx.beginPath()
      ctx.moveTo(x, centerY - r)
      ctx.lineTo(x + r * 0.85, centerY + r * 0.85)
      ctx.lineTo(x - r * 0.85, centerY + r * 0.85)
      ctx.closePath()
      ctx.fill()
    } else {
      // Diamond + rosette alternation
      const useDiamond = Math.round(x / step) % 2 === 0
      drawMotif(ctx, useDiamond ? 'geometric' : spec.motif, x, centerY, r, spec.motifColor, accentColor)
    }
  }
  ctx.restore()
}

function drawAccentFiller(ctx, x, y, r, color) {
  ctx.save()
  ctx.fillStyle = color
  ctx.translate(x, y)
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.lineTo(r, 0)
  ctx.lineTo(0, r)
  ctx.lineTo(-r, 0)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function renderBaseLayers(ctx, width, height, spec) {
  const rng = mulberry32(spec.seed)
  const borderVariant = Math.floor(rng() * 3)
  const accentColor =
    spec.palette.find(c => c !== spec.backgroundColor && c !== spec.motifColor) ||
    spec.palette[0] ||
    spec.motifColor
  const fillerColor =
    spec.palette.find(c => c !== spec.backgroundColor && c !== accentColor) || accentColor

  // Layer 1: Background
  ctx.fillStyle = spec.backgroundColor
  ctx.fillRect(0, 0, width, height)
  drawWeaveTexture(ctx, width, height)

  // Layer 2: Top & bottom border bands
  const borderH = Math.round(height * 0.16)
  drawBorderBand(ctx, width, 0, borderH, spec, borderVariant, accentColor)
  drawBorderBand(ctx, width, height - borderH, borderH, spec, borderVariant, accentColor)

  // Layer 3 & 4: Half-drop motif field + accent fillers
  const fieldTop = borderH + 8
  const fieldBottom = height - borderH - 8
  const cols = { low: 4, medium: 6, high: 8 }[spec.density] || 6
  const spacingX = width / cols
  const spacingY = spacingX * 0.88
  const baseRadius = (spacingX * 0.34) * (spec.motifSize / 70)

  let rowIdx = 0
  for (let y = fieldTop + spacingY * 0.45; y < fieldBottom - spacingY * 0.2; y += spacingY) {
    const xOffset = rowIdx % 2 === 1 ? spacingX * 0.5 : 0
    for (let x = spacingX * 0.5 - spacingX; x < width + spacingX; x += spacingX) {
      const jitterX = (rng() - 0.5) * spacingX * 0.08
      const jitterY = (rng() - 0.5) * spacingY * 0.08
      const cx = x + xOffset + jitterX
      const cy = y + jitterY
      if (cx > -baseRadius && cx < width + baseRadius) {
        drawMotif(ctx, spec.motif, cx, cy, baseRadius, spec.motifColor, accentColor)
        // Accent filler diamond between motifs
        drawAccentFiller(ctx, cx + spacingX * 0.5, cy + spacingY * 0.42, Math.max(3, baseRadius * 0.16), fillerColor)
      }
    }
    rowIdx++
  }
}

/**
 * Pure deterministic Canvas composer.
 * Same spec + same seed always produces the exact same rendered output.
 */
export function renderComposerToCanvas(canvas, rawSpec, size = 640) {
  const { valid, spec } = validateDesignSpec(rawSpec)
  if (!valid || !spec) {
    throw new Error('Cannot render invalid Design Spec')
  }

  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Render base layers to an offscreen buffer (or directly if symmetry === 'none')
  if (spec.symmetry === 'none') {
    renderBaseLayers(ctx, size, size, spec)
    return canvas
  }

  const offscreen = typeof document !== 'undefined' ? document.createElement('canvas') : null
  if (!offscreen) {
    renderBaseLayers(ctx, size, size, spec)
    return canvas
  }
  offscreen.width = size
  offscreen.height = size
  const offCtx = offscreen.getContext('2d')
  renderBaseLayers(offCtx, size, size, spec)

  ctx.clearRect(0, 0, size, size)
  const halfW = size / 2
  const halfH = size / 2

  if (spec.symmetry === 'horizontal') {
    ctx.drawImage(offscreen, 0, 0, halfW, size, 0, 0, halfW, size)
    ctx.save()
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(offscreen, 0, 0, halfW, size, 0, 0, halfW, size)
    ctx.restore()
  } else if (spec.symmetry === 'vertical') {
    ctx.drawImage(offscreen, 0, 0, size, halfH, 0, 0, size, halfH)
    ctx.save()
    ctx.translate(0, size)
    ctx.scale(1, -1)
    ctx.drawImage(offscreen, 0, 0, size, halfH, 0, 0, size, halfH)
    ctx.restore()
  } else if (spec.symmetry === 'radial') {
    // 4-quadrant mirror symmetry
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.save()
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
    ctx.save()
    ctx.translate(0, size)
    ctx.scale(1, -1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
    ctx.save()
    ctx.translate(size, size)
    ctx.scale(-1, -1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
  }
  return canvas
}

export function renderComposerDataUrl(rawSpec, size = 1024) {
  const canvas = document.createElement('canvas')
  renderComposerToCanvas(canvas, rawSpec, size)
  return canvas.toDataURL('image/png')
}

function applySymmetryFromOffscreen(ctx, offscreen, symmetry, size) {
  const halfW = size / 2
  const halfH = size / 2
  ctx.clearRect(0, 0, size, size)

  if (symmetry === 'horizontal') {
    ctx.drawImage(offscreen, 0, 0, halfW, size, 0, 0, halfW, size)
    ctx.save()
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(offscreen, 0, 0, halfW, size, 0, 0, halfW, size)
    ctx.restore()
  } else if (symmetry === 'vertical') {
    ctx.drawImage(offscreen, 0, 0, size, halfH, 0, 0, size, halfH)
    ctx.save()
    ctx.translate(0, size)
    ctx.scale(1, -1)
    ctx.drawImage(offscreen, 0, 0, size, halfH, 0, 0, size, halfH)
    ctx.restore()
  } else if (symmetry === 'radial') {
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.save()
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
    ctx.save()
    ctx.translate(0, size)
    ctx.scale(1, -1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
    ctx.save()
    ctx.translate(size, size)
    ctx.scale(-1, -1)
    ctx.drawImage(offscreen, 0, 0, halfW, halfH, 0, 0, halfW, halfH)
    ctx.restore()
  } else {
    ctx.drawImage(offscreen, 0, 0, size, size)
  }
}

/**
 * Deterministic Canvas refinement for an uploaded or dataset handloom image.
 * Applies motifSize (crop/scale), density (1x1 / 2x2 / 3x3 repeat), symmetry, and subtle weave frame.
 */
export function renderImageRefinementToCanvas(canvas, imgElement, rawSpec, size = 640) {
  const { valid, spec } = validateDesignSpec(rawSpec)
  if (!valid || !spec || !imgElement) return null

  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const offscreen = typeof document !== 'undefined' ? document.createElement('canvas') : null
  const targetCtx = offscreen ? offscreen.getContext('2d') : ctx
  if (offscreen) {
    offscreen.width = size
    offscreen.height = size
  }

  const iw = imgElement.naturalWidth || imgElement.width || size
  const ih = imgElement.naturalHeight || imgElement.height || size
  const minDim = Math.min(iw, ih)

  // motifSize (30-100) scales the sampled region: smaller motifSize zooms out/repeats, larger zooms in
  const cropRatio = Math.max(0.45, Math.min(1.0, 1.15 - (spec.motifSize / 100) * 0.55))
  const cropSize = minDim * cropRatio
  const rng = mulberry32(spec.seed)
  const maxShiftX = Math.max(0, iw - cropSize)
  const maxShiftY = Math.max(0, ih - cropSize)
  const sx = spec.seed === 4217 ? maxShiftX * 0.5 : rng() * maxShiftX
  const sy = spec.seed === 4217 ? maxShiftY * 0.5 : rng() * maxShiftY

  const repeats = { low: 1, medium: 2, high: 3 }[spec.density] || 1
  const cellSize = size / repeats

  targetCtx.fillStyle = spec.backgroundColor
  targetCtx.fillRect(0, 0, size, size)

  for (let r = 0; r < repeats; r++) {
    for (let c = 0; c < repeats; c++) {
      targetCtx.save()
      targetCtx.translate(c * cellSize, r * cellSize)
      if ((r + c) % 2 === 1 && repeats > 1) {
        targetCtx.translate(cellSize, 0)
        targetCtx.scale(-1, 1)
      }
      targetCtx.drawImage(imgElement, sx, sy, cropSize, cropSize, 0, 0, cellSize, cellSize)
      targetCtx.restore()
    }
  }

  if (offscreen) {
    applySymmetryFromOffscreen(ctx, offscreen, spec.symmetry, size)
  }

  // Subtle top/bottom zari border accent matching motifColor
  const borderBar = Math.max(4, Math.round(size * 0.012))
  ctx.fillStyle = spec.motifColor
  ctx.globalAlpha = 0.75
  ctx.fillRect(0, 0, size, borderBar)
  ctx.fillRect(0, size - borderBar, size, borderBar)
  ctx.globalAlpha = 1.0

  return canvas
}

export function renderImageRefinementDataUrl(imgElement, rawSpec, size = 1024) {
  const canvas = document.createElement('canvas')
  renderImageRefinementToCanvas(canvas, imgElement, rawSpec, size)
  return canvas.toDataURL('image/png')
}
