// Vrai fichier Word (.docx, Office Open XML) à partir du HTML simple de nos modèles (M-17).
// Avant : du HTML renommé en « .doc », que Word ouvre en mode compatibilité et que Google Docs / Pages lisent mal.
// Éléments gérés : h1, h2, h3, p, br, b/strong, i/em, span, table/tr/th/td (colspan), ul/ol/li. Le reste devient du texte.
import {
  AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
  type ParagraphChild,
} from 'docx'

type Bloc = Paragraph | Table
interface Style { gras?: boolean; italique?: boolean }

const police = (rtl: boolean) => (rtl ? 'Arial' : 'Calibri') // Arial : glyphes arabes présents partout

function runs(noeud: Node, style: Style, rtl: boolean): ParagraphChild[] {
  if (noeud.nodeType === Node.TEXT_NODE) {
    const t = (noeud.textContent ?? '').replace(/\s+/g, ' ')
    return t ? [new TextRun({ text: t, bold: style.gras, italics: style.italique, rightToLeft: rtl, font: police(rtl), size: 24 })] : []
  }
  if (noeud.nodeType !== Node.ELEMENT_NODE) return []
  const el = noeud as Element
  const tag = el.tagName.toLowerCase()
  if (tag === 'br') return [new TextRun({ text: '', break: 1 })]
  const s: Style = { gras: style.gras || tag === 'b' || tag === 'strong' || tag === 'th', italique: style.italique || tag === 'i' || tag === 'em' }
  return Array.from(el.childNodes).flatMap((c) => runs(c, s, rtl))
}

function paragraphe(el: Element, rtl: boolean, opts: { titre?: 1 | 2 | 3; centre?: boolean; style?: Style } = {}): Paragraph {
  // Pas d'alignement explicite hors centrage : un paragraphe « bidirectional » s'aligne de lui-même à droite.
  // (Forcer jc="right" sur un paragraphe RTL l'aligne à gauche dans Word : bogue connu, docx #3419.)
  const align = opts.centre || /text-align:\s*center/.test(el.getAttribute('style') ?? '') ? AlignmentType.CENTER : undefined
  return new Paragraph({
    children: runs(el, { gras: !!opts.titre, ...opts.style }, rtl),
    bidirectional: rtl,
    alignment: align,
    heading: opts.titre === 1 ? HeadingLevel.HEADING_1 : opts.titre === 2 ? HeadingLevel.HEADING_2 : opts.titre === 3 ? HeadingLevel.HEADING_3 : undefined,
    spacing: { after: 120 },
  })
}

const BORD = { style: BorderStyle.SINGLE, size: 4, color: '555555' }

function tableau(el: Element, rtl: boolean, avecBords: boolean): Table {
  const lignes = Array.from(el.querySelectorAll(':scope > tr, :scope > tbody > tr, :scope > thead > tr'))
  const rows = lignes.map((tr) => new TableRow({
    children: Array.from(tr.children).filter((c) => /^(td|th)$/i.test(c.tagName)).map((c) => new TableCell({
      columnSpan: Number(c.getAttribute('colspan')) || undefined,
      children: blocsEnfants(c, rtl, avecBords).filter((b): b is Paragraph => b instanceof Paragraph).concat([]) as Paragraph[],
      borders: avecBords ? { top: BORD, bottom: BORD, left: BORD, right: BORD } : undefined,
    })),
  }))
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE }, visuallyRightToLeft: rtl })
}

function blocsEnfants(parent: Element, rtl: boolean, bords = true): Bloc[] {
  const out: Bloc[] = []
  let enLigne: ChildNode[] = [] // texte et éléments en ligne accumulés : un paragraphe
  const vider = () => {
    if (!enLigne.length) return
    const p = document.createElement('p')
    enLigne.forEach((n) => p.appendChild(n.cloneNode(true)))
    if ((p.textContent ?? '').trim()) out.push(paragraphe(p, rtl, { style: { gras: parent.tagName.toLowerCase() === 'th' } }))
    enLigne = []
  }
  for (const n of Array.from(parent.childNodes)) {
    const tag = n.nodeType === Node.ELEMENT_NODE ? (n as Element).tagName.toLowerCase() : ''
    if (['h1', 'h2', 'h3', 'p', 'table', 'ul', 'ol', 'div'].includes(tag)) {
      vider()
      const el = n as Element
      if (tag === 'h1') out.push(paragraphe(el, rtl, { titre: 1, centre: true }))
      else if (tag === 'h2') out.push(paragraphe(el, rtl, { titre: 2 }))
      else if (tag === 'h3') out.push(paragraphe(el, rtl, { titre: 3 }))
      else if (tag === 'p') out.push(paragraphe(el, rtl))
      else if (tag === 'table') out.push(tableau(el, rtl, !el.classList.contains('signature') && !el.classList.contains('entete')))
      else if (tag === 'ul' || tag === 'ol') Array.from(el.children).forEach((li, i) => {
        const p = document.createElement('p'); p.textContent = `${tag === 'ol' ? `${i + 1}.` : '•'} ${li.textContent ?? ''}`
        out.push(paragraphe(p, rtl))
      })
      else out.push(...blocsEnfants(el, rtl, bords))
    } else enLigne.push(n)
  }
  vider()
  if (!out.length) out.push(new Paragraph({ children: [], bidirectional: rtl }))
  return out
}

/** HTML du corps d'un document → Blob .docx (navigateur uniquement). */
export async function docxDepuisHtml(titre: string, corpsHtml: string, rtl: boolean): Promise<Blob> {
  const dom = new DOMParser().parseFromString(`<body>${corpsHtml}</body>`, 'text/html')
  const doc = new Document({
    title: titre,
    creator: 'MalafiPro',
    styles: { default: { document: { run: { font: police(rtl), size: 24 }, paragraph: { spacing: { line: 300 } } } } },
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: blocsEnfants(dom.body, rtl) }],
  })
  return Packer.toBlob(doc)
}

/** Nom de fichier .docx sûr. */
export const nomDocx = (nom: string) => `${nom.replace(/\.(docx?|html)$/i, '')}.docx`.replace(/[\\/:*?"<>|]/g, '')
