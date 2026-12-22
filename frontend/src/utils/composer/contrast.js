export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '')
  if (clean.length !== 6) return { r: 0, g: 0, b: 0 }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)))
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map(v => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex)
  const linearize = c => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

function darkenHex(hex, factor = 0.45) {
  const { r, g, b } = hexToRgb(hex)
  return rgbToHex(r * factor, g * factor, b * factor)
}

function lightenHex(hex, factor = 0.55) {
  const { r, g, b } = hexToRgb(hex)
  return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor)
}

/**
 * Evaluate WCAG contrast between motifColor and backgroundColor.
 * If ratio < 3, suggests a darker background or lighter motif with an actionable patch.
 */
export function evaluateContrast(motifColor, backgroundColor, palette = []) {
  const ratio = contrastRatio(motifColor, backgroundColor)
  if (ratio >= 3) {
    return {
      ratio,
      isGood: true,
      message: `Contrast ratio is ${ratio}:1 — good legibility between motif and background.`,
      suggestionLabel: null,
      applyPatch: null,
    }
  }

  // Prefer a palette color if one already gives >= 3 contrast
  const betterBg = palette.find(c => contrastRatio(motifColor, c) >= 3)
  if (betterBg) {
    const newRatio = contrastRatio(motifColor, betterBg)
    return {
      ratio,
      isGood: false,
      message: `Low contrast (${ratio}:1). Try switching background to ${betterBg} (${newRatio}:1) for clearer motif definition.`,
      suggestionLabel: 'Apply Suggested Background',
      applyPatch: { backgroundColor: betterBg },
    }
  }

  const bgLum = relativeLuminance(backgroundColor)
  const darkerBg = darkenHex(backgroundColor, 0.4)
  const lighterMotif = lightenHex(motifColor, 0.65)
  const darkBgRatio = contrastRatio(motifColor, darkerBg)
  const lightMotifRatio = contrastRatio(lighterMotif, backgroundColor)

  if (bgLum <= 0.25 || lightMotifRatio >= darkBgRatio) {
    return {
      ratio,
      isGood: false,
      message: `Low contrast (${ratio}:1). Try a lighter motif (${lighterMotif}, ${lightMotifRatio}:1) so woven motifs stand out.`,
      suggestionLabel: 'Apply Lighter Motif',
      applyPatch: { motifColor: lighterMotif },
    }
  }

  return {
    ratio,
    isGood: false,
    message: `Low contrast (${ratio}:1). Try a deeper background (${darkerBg}, ${darkBgRatio}:1) for better contrast.`,
    suggestionLabel: 'Apply Darker Background',
    applyPatch: { backgroundColor: darkerBg },
  }
}
