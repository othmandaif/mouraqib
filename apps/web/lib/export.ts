import { apiFetch } from '@/lib/api'

/** Archive de toutes les données du compte, téléchargée par le navigateur. Renvoie le nombre de parties (plusieurs au-delà de 1,5 Go). */
export async function telechargerExport(motDePasse: string): Promise<number> {
  const { liens } = await apiFetch<{ liens: string[] }>('/auth/export', { method: 'POST', body: JSON.stringify({ motDePasse }) })
  for (const [i, lien] of liens.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 1500)) // clics trop rapprochés : le navigateur n'en garde qu'un
    const a = document.createElement('a')
    a.href = `/api${lien}`; a.download = ''
    document.body.appendChild(a); a.click(); a.remove()
  }
  return liens.length
}
