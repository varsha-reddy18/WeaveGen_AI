/**
 * Pure motif drawing primitives for the WeaveGen Pattern Composer.
 * Each motif renders centered at (0, 0) within radius `r` using `motifColor` and `accentColor`.
 */

export const MOTIF_SVG_PATHS = {
  floral: 'M0,-24 C8,-12 8,-4 0,0 C-8,-4 -8,-12 0,-24 Z',
  geometric: 'M0,-24 L20,0 L0,24 L-20,0 Z',
  paisley: 'M0,-22 C16,-16 18,8 4,20 C-8,24 -16,12 -10,-2 C-6,-10 -2,-18 0,-22 Z',
  butta: 'M0,-22 C10,-14 14,4 0,20 C-14,4 -10,-14 0,-22 Z',
  temple: 'M0,-24 L18,16 L-18,16 Z',
  traditional: 'M0,-22 L12,-8 L22,0 L12,8 L0,22 L-12,8 L-22,0 L-12,-8 Z',
  abstract: 'M-18,-10 C-6,-24 18,-18 16,2 C14,20 -14,22 -18,-10 Z',
}

export function drawMotif(ctx, motif, x, y, radius, motifColor, accentColor) {
  ctx.save()
  ctx.translate(x, y)
  const scale = radius / 24
  ctx.scale(scale, scale)
  ctx.fillStyle = motifColor
  ctx.strokeStyle = accentColor || motifColor
  ctx.lineWidth = 1.4

  switch (motif) {
    case 'floral': {
      // 8-petal lotus/marigold rosette
      for (let i = 0; i < 8; i++) {
        ctx.save()
        ctx.rotate((i * Math.PI) / 4)
        ctx.beginPath()
        ctx.moveTo(0, -4)
        ctx.bezierCurveTo(7, -11, 6, -21, 0, -24)
        ctx.bezierCurveTo(-6, -21, -7, -11, 0, -4)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2)
      ctx.fillStyle = accentColor || motifColor
      ctx.fill()
      break
    }
    case 'geometric': {
      // Pochampally-inspired nested ikat diamond
      ctx.beginPath()
      ctx.moveTo(0, -23)
      ctx.lineTo(20, 0)
      ctx.lineTo(0, 23)
      ctx.lineTo(-20, 0)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(0, -13)
      ctx.lineTo(11, 0)
      ctx.lineTo(0, 13)
      ctx.lineTo(-11, 0)
      ctx.closePath()
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2)
      ctx.fillStyle = accentColor || motifColor
      ctx.fill()
      break
    }
    case 'paisley': {
      // Curved mango/ambi motif
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.bezierCurveTo(16, -15, 18, 9, 4, 20)
      ctx.bezierCurveTo(-8, 24, -17, 12, -10, -2)
      ctx.bezierCurveTo(-6, -11, -3, -17, 0, -22)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.arc(-1, 5, 5.5, 0, Math.PI * 2)
      ctx.fillStyle = accentColor || motifColor
      ctx.fill()
      break
    }
    case 'butta': {
      // Classic handloom teardrop butta with inner seed
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.bezierCurveTo(13, -10, 15, 10, 0, 21)
      ctx.bezierCurveTo(-15, 10, -13, -10, 0, -22)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(0, -11)
      ctx.bezierCurveTo(5, -4, 6, 5, 0, 11)
      ctx.bezierCurveTo(-6, 5, -5, -4, 0, -11)
      ctx.closePath()
      ctx.stroke()
      break
    }
    case 'temple': {
      // Stepped Kumbham / temple spire
      ctx.beginPath()
      ctx.moveTo(0, -23)
      ctx.lineTo(18, 17)
      ctx.lineTo(-18, 17)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(0, -12)
      ctx.lineTo(9, 10)
      ctx.lineTo(-9, 10)
      ctx.closePath()
      ctx.stroke()
      break
    }
    case 'traditional': {
      // 8-point heritage star & chakra
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        const rOut = i % 2 === 0 ? 22 : 13
        const px = Math.cos(angle) * rOut
        const py = Math.sin(angle) * rOut
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, 5, 0, Math.PI * 2)
      ctx.fillStyle = accentColor || motifColor
      ctx.fill()
      break
    }
    case 'abstract':
    default: {
      // Layered contemporary wave & orb
      ctx.beginPath()
      ctx.moveTo(-19, -8)
      ctx.bezierCurveTo(-6, -24, 18, -18, 17, 2)
      ctx.bezierCurveTo(15, 21, -13, 22, -19, -8)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(4, -2, 6, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
  }
  ctx.restore()
}
