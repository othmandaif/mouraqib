import { describe, expect, it } from 'vitest'
import { classerSimplement, formatAudio } from '../transcription'

describe('Dictée', () => {
  it('reconnaît une tâche en darija et en français, avec « demain »', () => {
    expect(classerSimplement('خاصني نعيط للموكل غدا', '2026-12-31')).toMatchObject({ estTache: true, echeance: '2027-01-01' })
    expect(classerSimplement('Il faut déposer les conclusions demain', '2026-12-23')).toMatchObject({ estTache: true, echeance: '2026-12-24' })
    expect(classerSimplement('الموكل جاب الوثائق اليوم', '2026-12-23')).toMatchObject({ estTache: false, echeance: null })
  })
  it('accepte les formats des navigateurs', () => {
    expect(formatAudio('audio/webm;codecs=opus')).toBe('webm')
    expect(formatAudio('audio/mp4')).toBe('m4a')
    expect(formatAudio('text/html')).toBeNull()
  })
})
