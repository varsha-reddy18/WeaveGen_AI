export const MOTIFS = [
  'floral',
  'geometric',
  'paisley',
  'butta',
  'temple',
  'traditional',
  'abstract',
]

export const SYMMETRIES = ['horizontal', 'vertical', 'radial', 'none']
export const DENSITIES = ['low', 'medium', 'high']
export const ENGINES = ['composer', 'cgan']

export const REGION_PRESETS = {
  Telangana: {
    label: 'Telangana (Pochampally)',
    description: 'Style preset inspired by Telangana Pochampally ikat & geometric traditions.',
    defaultMotif: 'geometric',
    defaultPalette: ['#681C2B', '#C6A15B', '#FAF6EF', '#1B4D3E'],
  },
  'Andhra Pradesh': {
    label: 'Andhra Pradesh (Mangalagiri)',
    description: 'Style preset inspired by Andhra Pradesh Mangalagiri temple-border weaves.',
    defaultMotif: 'temple',
    defaultPalette: ['#7A1F2B', '#D4AF37', '#F7EFE2', '#2E4057'],
  },
  Karnataka: {
    label: 'Karnataka (Ilkal)',
    description: 'Style preset inspired by Karnataka Ilkal kasuti & traditional borders.',
    defaultMotif: 'traditional',
    defaultPalette: ['#681C2B', '#E09F3E', '#FAF6EF', '#2B593F'],
  },
  'West Bengal': {
    label: 'West Bengal (Baluchari)',
    description: 'Style preset inspired by West Bengal Baluchari narrative floral motifs.',
    defaultMotif: 'floral',
    defaultPalette: ['#4A1220', '#C6A15B', '#EFE5D8', '#1F2F5C'],
  },
  Gujarat: {
    label: 'Gujarat (Patola)',
    description: 'Style preset inspired by Gujarat Patola double-ikat symmetry.',
    defaultMotif: 'geometric',
    defaultPalette: ['#8B1E3F', '#E6B800', '#FAF6EF', '#0F5257'],
  },
  'Tamil Nadu': {
    label: 'Tamil Nadu (Kanchipuram)',
    description: 'Style preset inspired by Tamil Nadu Kanchipuram rich zari temple borders.',
    defaultMotif: 'temple',
    defaultPalette: ['#681C2B', '#D4A843', '#FFF8EC', '#1B4332'],
  },
  Odisha: {
    label: 'Odisha (Sambalpuri)',
    description: 'Style preset inspired by Odisha Sambalpuri bandha & butta weaves.',
    defaultMotif: 'butta',
    defaultPalette: ['#5C1624', '#C6A15B', '#FAF6EF', '#264653'],
  },
  Other: {
    label: 'Other Handloom Style',
    description: 'Contemporary Indian handloom preset.',
    defaultMotif: 'floral',
    defaultPalette: ['#681C2B', '#C6A15B', '#FAF6EF', '#1B4D3E'],
  },
}

const HEX_RE = /^#[0-9A-Fa-f]{6}$/

export function normalizeChoice(val, allowed, fallback) {
  const lower = String(val || '').trim().toLowerCase()
  return allowed.includes(lower) ? lower : fallback
}

export function validateDesignSpec(raw) {
  const errors = []
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Design spec must be an object'], spec: null }
  }

  const motif = normalizeChoice(raw.motif, MOTIFS, '')
  if (!motif) errors.push(`Invalid motif: ${raw.motif}`)

  const region = String(raw.region || 'Telangana').trim() || 'Telangana'

  const symmetry = normalizeChoice(raw.symmetry, SYMMETRIES, '')
  if (!symmetry) errors.push(`Invalid symmetry: ${raw.symmetry}`)

  const density = normalizeChoice(raw.density, DENSITIES, '')
  if (!density) errors.push(`Invalid density: ${raw.density}`)

  const motifSizeNum = Number(raw.motifSize)
  if (!Number.isFinite(motifSizeNum) || motifSizeNum < 30 || motifSizeNum > 100) {
    errors.push('motifSize must be between 30 and 100')
  }

  const backgroundColor = String(raw.backgroundColor || '').trim()
  if (!HEX_RE.test(backgroundColor)) errors.push('backgroundColor must be a #RRGGBB hex color')

  const motifColor = String(raw.motifColor || '').trim()
  if (!HEX_RE.test(motifColor)) errors.push('motifColor must be a #RRGGBB hex color')

  const palette = Array.isArray(raw.palette) ? raw.palette.filter(c => HEX_RE.test(String(c))) : []
  if (palette.length === 0) errors.push('palette must contain at least one #RRGGBB color')

  const seedNum = Number(raw.seed)
  if (!Number.isInteger(seedNum) || seedNum < 0) errors.push('seed must be a non-negative integer')

  const engine = normalizeChoice(raw.engine || 'composer', ENGINES, '')
  if (!engine) errors.push(`Invalid engine: ${raw.engine}`)

  return {
    valid: errors.length === 0,
    errors,
    spec:
      errors.length === 0
        ? {
            motif,
            region,
            symmetry,
            density,
            motifSize: Math.round(motifSizeNum),
            backgroundColor: backgroundColor.toUpperCase(),
            motifColor: motifColor.toUpperCase(),
            palette: palette.map(c => c.toUpperCase()),
            seed: seedNum,
            engine,
          }
        : null,
  }
}

export function buildSpecFromForm(conditions = {}, seed = 4217) {
  const palette =
    Array.isArray(conditions.colors) && conditions.colors.length >= 2
      ? conditions.colors
      : ['#681C2B', '#C6A15B', '#FAF6EF', '#1B4D3E']
  const backgroundColor = palette[0] || '#681C2B'
  const motifColor = palette[1] || '#C6A15B'
  const candidate = {
    motif: normalizeChoice(conditions.motif, MOTIFS, 'floral'),
    region: conditions.region || 'Telangana',
    symmetry: normalizeChoice(conditions.symmetry, SYMMETRIES, 'horizontal'),
    density: normalizeChoice(conditions.pattern_density || conditions.density, DENSITIES, 'medium'),
    motifSize: Number(conditions.motifSize) || 70,
    backgroundColor,
    motifColor,
    palette,
    seed: Number.isInteger(Number(seed)) ? Math.abs(Number(seed)) : 4217,
    engine: normalizeChoice(conditions.engine, ENGINES, 'composer'),
  }
  const { spec } = validateDesignSpec(candidate)
  return spec
}
