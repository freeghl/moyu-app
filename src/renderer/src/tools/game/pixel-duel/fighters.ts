import { roster, setSpriteReader, spritePose, type HeroId, type Player } from '@shared/pixelDuel'

const palette: Record<HeroId, [string, string, string]> = {
  chiyan: ['#eb3036', '#811939', '#ffaf30'],
  binglan: ['#3381ed', '#203177', '#6ffaff'],
  leichi: ['#ffa817', '#a14a16', '#fff37e'],
  yeyan: ['#8534d1', '#421771', '#ff67ff'],
  qingheng: ['#18ad84', '#095654', '#98ffbd'],
  feiying: ['#ef3887', '#881450', '#ffabd7'],
  claude: ['#f97839', '#883521', '#ffdb91'],
  deepseek: ['#2f7bff', '#143a9c', '#8fe6ff'],
  gulu: ['#3fc48a', '#1d6b50', '#c8ffb0']
}
export const colors = roster.map(hero => palette[hero.id])

export async function loadFighters() {
  const sources = import.meta.glob(['./hero-*.png', './motion-*.png', './chibi-side.png'], { eager: true, import: 'default' }) as Record<string, string>
  const images = await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return [path, image] as const
  }))
  const atlas = Object.fromEntries(images)

  const canvas = document.createElement('canvas')
  const pixels = canvas.getContext('2d', { willReadFrequently: true })!
  setSpriteReader(sheet => {
    const image = atlas['./' + sheet]
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    pixels.drawImage(image, 0, 0)
    return pixels.getImageData(0, 0, canvas.width, canvas.height)
  })

  return (ctx: CanvasRenderingContext2D, p: Player, tick: number, ending = 0) => {
    const { sheet, x, y, w, h, a, b, c, d, e, f } = spritePose(p, tick, ending)
    ctx.save()
    if (p.spark > 14 && p.impact < 3) ctx.filter = 'brightness(1.8)'
    ctx.transform(a, b, c, d, e, f)
    ctx.drawImage(atlas['./' + sheet], x, y, w, h, 0, 0, w, h)
    ctx.restore()
  }
}
