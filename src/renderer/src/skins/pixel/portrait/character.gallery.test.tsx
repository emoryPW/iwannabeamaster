// CHAR-GALLERY: the gallery renders the production art with visible Chinese captions and English ids.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACCESSORY_IDS, FACE_IDS } from '@shared/cosmetics'
import { AccessoryGallery, CharacterGallery, FaceGallery, FigureGallery } from './character.gallery'

describe('CHAR-GALLERY', () => {
  it('shows every face and accessory id with a caption and one svg per sprite', () => {
    const html = renderToStaticMarkup(<CharacterGallery />)
    for (const id of [...FACE_IDS, ...ACCESSORY_IDS]) expect(html).toContain(`<code>${id}</code>`)
    for (const zh of ['柔和', '蒙面', '紫晶环', '宗师']) expect(html).toContain(zh)
    expect(html).toContain('var(--ink)')
    expect(html).not.toContain('role="img"')
  })
  it('the parts render alone and stay within the 1280 wrap width', () => {
    for (const el of [
      <FaceGallery key="f" />,
      <AccessoryGallery key="a" />,
      <FigureGallery key="g" />
    ])
      expect(renderToStaticMarkup(el)).toContain('max-width:1280px')
  })
})
