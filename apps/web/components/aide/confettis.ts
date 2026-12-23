// Petite fête (une seconde) quand l'avocat termine quelque chose d'important : premier dossier ajouté, journée terminée.
// Sans bibliothèque ; rien ne bouge si l'appareil demande moins d'animations.
const COULEURS = ['#0E5A4E', '#2E8B6E', '#9FE0C6', '#F69320', '#F2A93B', '#22476A']

export function feter() {
  if (typeof document === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const zone = document.createElement('div')
  zone.setAttribute('aria-hidden', 'true')
  zone.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:90'
  document.body.appendChild(zone)
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('span')
    const cote = 6 + Math.random() * 7
    p.style.cssText = `position:absolute;left:50%;top:38%;width:${cote}px;height:${cote * (i % 3 ? 0.5 : 1)}px;border-radius:${i % 3 ? 2 : 99}px;background:${COULEURS[i % COULEURS.length]}`
    zone.appendChild(p)
    const x = (Math.random() - 0.5) * Math.min(window.innerWidth, 900), haut = -80 - Math.random() * 180
    p.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${x * 0.7}px,${haut}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x}px,${window.innerHeight * 0.55}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 },
    ], { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' })
  }
  setTimeout(() => zone.remove(), 2500)
}
