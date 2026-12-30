import { describe, expect, it } from 'vitest'
import { radote, texteDepuisReponse } from '../ocr'

describe('texteDepuisReponse', () => {
  it('réponse HTML : blocs, tableau et entités', () => {
    expect(texteDepuisReponse('<div data-label="Title" data-bbox="1 2 3 4"><h1>المملكة المغربية</h1></div><div data-label="Table"><table><tr><td>رقم الملف</td><td>12/1201/2026</td></tr></table></div><div><p>Montant &amp; frais</p></div>'))
      .toBe('المملكة المغربية\nرقم الملف | 12/1201/2026\nMontant & frais')
  })
  it('réponse compacte des modèles GGUF', () => {
    expect(texteDepuisReponse('<|Text|><|12|><|40|><|980|><|95|><p>حكمت المحكمة</p><|Picture|><|1|><|2|><|3|><|4|>un tampon rond<|Text|><|1|><|2|><|3|><|4|>علنياً<|im_end|><|im_end|>'))
      .toBe('حكمت المحكمة\nعلنياً')
  })
  it('fin de réponse du modèle Q8', () => expect(texteDepuisReponse('<|Text|><p>علنياً</p><|im_end!>')).toBe('علنياً'))
  it('un signe « < » du texte est gardé', () => expect(texteDepuisReponse('<p>5 &lt; 10</p>')).toBe('5 < 10'))
})

describe('radote', () => {
  it('même ligne en boucle', () => expect(radote(Array(20).fill('محكمة').join('\n'))).toBe(true))
  it('page normale', () => expect(radote(Array.from({ length: 20 }, (_, i) => `سطر ${i}`).join('\n'))).toBe(false))
})
