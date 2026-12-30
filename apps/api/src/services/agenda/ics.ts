/** Agenda au format iCalendar (RFC 5545), lu par Google Agenda, Outlook et l'agenda de l'iPhone. */
export interface EvenementAgenda {
  uid: string
  titre: string
  lieu?: string | null
  description?: string | null
  debut: Date
  /** Journée entière : la date de `jour` (AAAA-MM-JJ, au Maroc) remplace l'heure. */
  jour?: string
  dureeMin?: number
}

const echapper = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Lignes de 75 octets au plus, sans couper un caractère arabe en deux. */
function plier(ligne: string): string {
  const morceaux: string[] = []
  let courant = '', octets = 0
  for (const c of ligne) {
    const n = Buffer.byteLength(c)
    if (octets + n > (morceaux.length ? 74 : 75)) { morceaux.push(courant); courant = ''; octets = 0 }
    courant += c; octets += n
  }
  return [...morceaux, courant].join('\r\n ')
}

export function versIcs(nom: string, evenements: EvenementAgenda[], maintenant = new Date()): string {
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MalafiPro//Agenda//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${echapper(nom)}`,
    'X-WR-TIMEZONE:Africa/Casablanca', 'REFRESH-INTERVAL;VALUE=DURATION:PT4H', 'X-PUBLISHED-TTL:PT4H']
  for (const e of evenements) {
    lignes.push('BEGIN:VEVENT', `UID:${e.uid}@malafipro.ma`, `DTSTAMP:${utc(maintenant)}`)
    if (e.jour) {
      const lendemain = new Date(Date.parse(`${e.jour}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
      lignes.push(`DTSTART;VALUE=DATE:${e.jour.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${lendemain.replace(/-/g, '')}`, 'TRANSP:TRANSPARENT')
    } else {
      lignes.push(`DTSTART:${utc(e.debut)}`, `DTEND:${utc(new Date(e.debut.getTime() + (e.dureeMin ?? 60) * 60_000))}`)
    }
    lignes.push(`SUMMARY:${echapper(e.titre)}`)
    if (e.lieu) lignes.push(`LOCATION:${echapper(e.lieu)}`)
    if (e.description) lignes.push(`DESCRIPTION:${echapper(e.description)}`)
    lignes.push('END:VEVENT')
  }
  lignes.push('END:VCALENDAR')
  return lignes.map(plier).join('\r\n') + '\r\n'
}
