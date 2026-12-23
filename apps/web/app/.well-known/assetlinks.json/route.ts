// Confirme à Android que l'application (apps/android) appartient au site : sans ce fichier, la barre d'adresse reste affichée.
// Lu au démarrage du conteneur, pas au build : ANDROID_PACKAGE et ANDROID_EMPREINTES (deploy/env.prod.example).
export const dynamic = 'force-dynamic'

export function GET() {
  const empreintes = (process.env.ANDROID_EMPREINTES ?? '').split(',').map((e) => e.trim().toUpperCase()).filter((e) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(e))
  const corps = empreintes.length
    ? [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: process.env.ANDROID_PACKAGE || 'ma.malafipro.app', sha256_cert_fingerprints: empreintes } }]
    : []
  return Response.json(corps, { headers: { 'Cache-Control': 'public, max-age=3600' } })
}
