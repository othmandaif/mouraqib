// Styles du site public (en-tête clair, landing simple, blog, pied de page riche en liens).
// Tokens : skill malafipro-ui-style / docs/MARQUE.md. Propriétés logiques (inline-start/end) : valable en RTL et en LTR.
// Animations en CSS seul (entrées liées au défilement, bulles du héros) : aucun JavaScript, la page reste légère (seule la fenêtre d'inscription charge du JS, au clic).
export const CSS_SITE = `
.st{background:#F5F3EE;color:#15201E;overflow-x:hidden;overflow-x:clip}
.st *,.st *::before,.st *::after{box-sizing:border-box}
.st a{color:inherit;text-decoration:none}
.st[lang=fr] h1,.st[lang=fr] h2,.st[lang=fr] h3{font-family:var(--font-plex),var(--font-plex-ar),sans-serif}
.st .num{font-family:var(--font-plex),sans-serif;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}
.st a:focus-visible,.st button:focus-visible,.st summary:focus-visible{outline:2px solid #0E5A4E;outline-offset:2px;border-radius:12px}
.st-pied a:focus-visible,.st-sombre a:focus-visible{outline-color:#9FE0C6}
.st-wrap{max-width:1180px;margin:0 auto;padding-left:24px;padding-right:24px;width:100%}
.st-sec{padding-top:80px;padding-bottom:80px;scroll-margin-top:80px}
.st-sec.blanc{background:#FFFFFF;border-top:1px solid #EEEAE1;border-bottom:1px solid #EEEAE1}
.st-titre{display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;margin-bottom:40px}
.st-pastille{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;border-radius:999px;padding:6px 14px;background:#E3F0EC;color:#0B4A40}
.st-h2{margin:0;font-size:36px;font-weight:700;line-height:1.3;color:#083B34;text-wrap:balance}
.st-lead{margin:0;font-size:18px;line-height:1.8;color:#3B4A47;max-width:680px}

/* Boutons */
.st-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;font-size:16px;font-weight:600;border-radius:999px;padding:0 24px;min-height:52px;border:0;cursor:pointer;font-family:inherit;transition:transform .15s,background-color .15s}
.st-btn:hover{transform:translateY(-1px)}
.st-btn.action{background:var(--mp-action);color:var(--mp-action-texte);font-weight:700;box-shadow:0 12px 24px -14px rgba(156,82,10,.75)}
.st-btn.vert{background:#0E5A4E;color:#FFFFFF}
.st-btn.blanc{background:#FFFFFF;color:#083B34;border:1.5px solid #CFCAC0}
.st-btn.blanc:hover{border-color:#0E5A4E}
.st-btn.petit{min-height:44px;padding:0 18px;font-size:15px}
.st-lien{display:inline-flex;align-items:center;gap:8px;color:#0E5A4E;font-weight:600;min-height:44px}
.st-lien:hover{text-decoration:underline;text-underline-offset:4px}

/* En-tête */
.st-tete{position:sticky;top:0;z-index:40;background:rgba(245,243,238,.92);backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid #E4E0D6}
.st-barre{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:72px}
.st-nav{display:flex;align-items:center;gap:4px}
.st-nav a{font-size:15px;font-weight:500;color:#3B4A47;min-height:44px;display:inline-flex;align-items:center;padding:0 12px;border-radius:999px}
.st-nav a:hover{color:#083B34;background:#EEEAE1}
.st-nav a[aria-current=page]{color:#083B34;font-weight:700;background:#E3F0EC}
.st-actions{display:flex;align-items:center;gap:8px}
.st-langue,.st-connexion{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600;color:#083B34;min-height:44px;padding:0 12px;border-radius:999px}
.st-langue:hover,.st-connexion:hover{background:#EEEAE1}
.st-menu{display:none;position:relative}
.st-menu>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;border:1px solid #CFCAC0;color:#083B34;background:#FFFFFF}
.st-menu>summary::-webkit-details-marker{display:none}
.st-menu[open]>div{position:absolute;inset-inline-end:0;top:52px;z-index:50;min-width:250px;display:flex;flex-direction:column;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:8px;box-shadow:0 24px 48px -24px rgba(8,59,52,.45)}
.st-menu a{font-size:16px;min-height:44px;display:flex;align-items:center;padding:0 12px;border-radius:10px;color:#15201E}
.st-menu a:hover{background:#F5F3EE}
.st-menu a[aria-current=page]{background:#E3F0EC;color:#083B34;font-weight:700;box-shadow:inset 3px 0 0 #0E5A4E}

/* Héros */
.st-hero{padding-top:56px;padding-bottom:72px}
.st-hero-grille{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:48px;align-items:center}
.st-h1{margin:0;font-size:50px;line-height:1.22;font-weight:700;color:#083B34;text-wrap:balance;letter-spacing:-.01em}
.st[lang=ar] .st-h1,.st[lang=ar] .st-h2{letter-spacing:0}
.st-h1 em{font-style:normal;color:#0E5A4E;background:linear-gradient(transparent 62%,#CDE5DD 62%)}
.st-sous{margin:0;font-size:19px;line-height:1.85;color:#3B4A47;max-width:560px}
.st-confiance{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px 20px}
.st-confiance li{display:flex;align-items:center;gap:8px;font-size:14px;color:#3B4A47}
.st-visuel{margin:0;position:relative;border-radius:24px;overflow:hidden;background:#E3F0EC;box-shadow:0 40px 80px -48px rgba(8,59,52,.6);border:1px solid #E4E0D6;aspect-ratio:3/2}
.st-visuel img{display:block;width:100%;height:100%;object-fit:cover}

/* Cartes */
.st-grille3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.st-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:24px;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 30px -24px rgba(8,59,52,.35)}
.st-sec.blanc .st-carte{background:#F5F3EE}
.st-carte h3{margin:0;font-size:19px;font-weight:600;line-height:1.5;color:#083B34}
.st-carte p{margin:0;font-size:15px;line-height:1.85;color:#3B4A47}
.st-ico{flex:none;width:48px;height:48px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#E3F0EC;color:#0E5A4E}
a.st-carte{transition:border-color .15s,transform .15s}
a.st-carte:hover{border-color:#0E5A4E;transform:translateY(-2px)}
.st-plus{margin-top:auto;padding-top:6px;font-size:14px;font-weight:600;color:#0E5A4E;display:inline-flex;align-items:center;gap:6px}

/* Étapes */
.st-etapes{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;counter-reset:e}
.st-etapes li{display:flex;gap:14px;align-items:flex-start}
.st-etapes .n{flex:none;width:40px;height:40px;border-radius:50%;background:#0E5A4E;color:#FFFFFF;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
.st-etapes strong{display:block;font-size:17px;color:#083B34;margin-bottom:4px}
.st-etapes span{font-size:15px;line-height:1.8;color:#3B4A47}

/* Prix */
.st-prix{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-items:stretch}
.st-offre{position:relative;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:26px 20px;display:flex;flex-direction:column;gap:14px}
.st-offre.pop{border:2px solid #0E5A4E;box-shadow:0 30px 60px -40px rgba(8,59,52,.6)}
.st-offre.sombre{background:linear-gradient(135deg,#0E5A4E,#083B34);border-color:#083B34;color:#E3F0EC}
.st-offre h3{margin:0;font-size:22px;font-weight:700;color:#083B34}
.st-offre.sombre h3{color:#FFFFFF}
.st-offre .pour{font-size:14px;color:#5E6B67}
.st-offre .pour{line-height:1.6;min-height:3.2em}
.st-offre.sombre .pour,.st-offre.sombre .st-an{color:#CFE5DD}
.st-an{font-size:14px;color:#5E6B67}
.st-avant{font-size:14px;color:#083B34}
.st-offre.sombre .st-avant{color:#FFFFFF}
.st-coches li.sans{color:#5E6B67}.st-offre .st-coches li.sans svg{color:#8C877C}
.st-montant{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.st-montant b{font-size:42px;line-height:1;font-weight:700;color:#15201E}
.st-offre.sombre .st-montant b{color:#FFFFFF}
.st-montant span{font-size:15px;color:#3B4A47}
.st-offre.sombre .st-montant span{color:#CFE5DD}
.st-badge{align-self:flex-start;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:#F2A93B;color:#15201E}
.st-ruban{position:absolute;top:-14px;inset-inline-start:20px;font-size:12px;font-weight:700;border-radius:999px;padding:4px 12px;background:#E3F0EC;border:1px solid #CDE5DD;color:#083B34}
.st-coches{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}
.st-coches li{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.6}
.st-coches svg{flex:none;margin-top:3px;color:#0E5A4E}
.st-offre.sombre .st-coches svg{color:#9FE0C6}
.st-offre .st-btn{width:100%;padding:0 14px}
.st-offre.sombre .st-btn.blanc{border-color:#FFFFFF}
.st-chez{margin-top:20px;background:linear-gradient(120deg,#E3F0EC,#FFFFFF 62%);border:1px solid #CDE5DD;border-radius:24px;padding:28px;display:grid;grid-template-columns:auto minmax(0,1fr) minmax(240px,280px);gap:32px;align-items:center}
.st-chez-dessin{display:flex;flex-direction:column;align-items:center;gap:10px;font-size:14px;font-weight:600;color:#083B34;text-align:center}
.st-chez-dessin svg{max-width:100%;height:auto}
.st-chez-texte{display:flex;flex-direction:column;gap:12px}
.st-chez h3{margin:0;font-size:24px;line-height:1.4;font-weight:700;color:#083B34}
.st-chez p{margin:0;font-size:16px;line-height:1.8;color:#3B4A47}
.st-chez .st-coches{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 20px}
.st-chez-prix{background:#FFFFFF;border:1px solid #CDE5DD;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:12px}
.st-chez-prix strong{font-size:26px;line-height:1.3;font-weight:700;color:#15201E}
.st-chez-prix>span{font-size:14px;line-height:1.7;color:#5E6B67}
.st-chez-prix .st-btn{width:100%;padding:0 14px}
.st-note{margin:20px 0 0;text-align:center;font-size:15px;color:#3B4A47}

/* Tableau comparatif */
.st-table-zone{overflow-x:auto;border:1px solid #E4E0D6;border-radius:20px;background:#FFFFFF}
.st-table{width:100%;border-collapse:collapse;min-width:640px;font-size:15px}
.st-table th,.st-table td{padding:14px 16px;border-bottom:1px solid #EEEAE1;text-align:center;vertical-align:middle}
.st-table th:first-child,.st-table td:first-child{text-align:start}
.st-table thead th{background:#F5F3EE;color:#083B34;font-weight:700}
.st-table tbody th{font-weight:500;color:#15201E}
.st-table .groupe th{background:#E3F0EC;color:#0B4A40;font-weight:700;font-size:14px}
.st-table tr:last-child td,.st-table tr:last-child th{border-bottom:0}
.st-table td svg{margin:0 auto}
.st-oui{color:#0E5A4E}.st-non{color:#8C877C}
.st-table.comp td{width:17%}
@media (max-width:640px){.st-table.comp{min-width:0;font-size:13.5px}.st-table.comp th,.st-table.comp td{padding:10px 6px}.st-table.comp thead th{font-size:12.5px}}

/* Bloc sombre (installation, appel final) */
.st-sombre{background:radial-gradient(900px 460px at 85% -20%,#12705F 0%,#0A4A40 45%,#083B34 75%);color:#E3F0EC;border-radius:28px;padding:40px;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:32px;align-items:center}
.st-sombre h2{margin:0;font-size:32px;line-height:1.3;color:#FFFFFF;text-wrap:balance}
.st-sombre p{margin:0;font-size:17px;line-height:1.8;color:#CFE5DD}
.st-sombre .st-coches li{color:#E3F0EC}
.st-sombre .st-coches svg{color:#9FE0C6}
.st-fin{display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between}

/* FAQ */
.st-faq{display:flex;flex-direction:column;gap:10px;max-width:860px;margin:0 auto}
.st-faq details{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px}
.st-faq summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;min-height:56px}
.st-faq summary::-webkit-details-marker{display:none}
.st-faq summary h3{margin:0;font-size:17px;font-weight:600;line-height:1.5;color:#15201E}
.st-faq summary svg{flex:none;color:#0E5A4E;transition:transform .2s}
.st-faq details[open] summary svg{transform:rotate(45deg)}
.st-faq details p{margin:0;padding:0 20px 18px;font-size:16px;line-height:1.85;color:#3B4A47}

/* Blog : cartes */
.st-articles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.st-art{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:10px;transition:border-color .15s,transform .15s}
.st-art:hover{border-color:#0E5A4E;transform:translateY(-2px)}
.st-art .cat{align-self:flex-start;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:#EAF0F5;color:#22476A}
.st-art h3{margin:0;font-size:18px;font-weight:600;line-height:1.55;color:#083B34}
.st-art p{margin:0;font-size:15px;line-height:1.8;color:#3B4A47}
.st-art .meta{margin-top:auto;font-size:13px;color:#5E6B67;display:flex;gap:6px;align-items:center}

/* Blog : index */
.st-page-tete{padding-top:48px;padding-bottom:40px;border-bottom:1px solid #E4E0D6;background:#FFFFFF}
.st-fil{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:14px;color:#5E6B67;margin:0 0 14px;padding:0;list-style:none}
.st-fil a{color:#0E5A4E;font-weight:500}
.st-fil a:hover{text-decoration:underline}
.st-page-h1{margin:0;font-size:40px;line-height:1.3;font-weight:700;color:#083B34;text-wrap:balance}
.st-cats{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
.st-cats a{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;font-size:14px;font-weight:600;color:#083B34}
.st-cats a:hover{border-color:#0E5A4E;background:#E3F0EC}
.st-cats .nb{font-size:12px;color:#5E6B67}
.st-une{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px}
.st-une-art{display:flex;flex-direction:column;gap:12px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:28px;color:#15201E;text-decoration:none}
.st-une-art .cat{font-size:13px;font-weight:600;color:#0B4A40}
.st-une-art h2{margin:0;font-size:28px;line-height:1.4;color:#083B34}
.st-une-art p{margin:0;font-size:16px;line-height:1.85;color:#3B4A47}
.st-une-lois{display:flex;flex-direction:column;gap:10px;background:linear-gradient(135deg,#0E5A4E,#083B34);border-radius:20px;padding:28px;color:#E3F0EC;text-decoration:none}
.st-une-lois strong{font-size:22px;color:#FFFFFF}
.st-une-lois span{font-size:15px;line-height:1.8}
.st-une-lois .st-lien{color:#FFFFFF;margin-top:auto}
.st-une-art:hover,.st-une-lois:hover{box-shadow:0 18px 40px -28px rgba(8,59,52,.6)}
@media (max-width:900px){.st-une{grid-template-columns:1fr}.st-une-art h2{font-size:22px}}
.st-groupe{display:flex;flex-direction:column;gap:18px;scroll-margin-top:90px}
.st-groupe h2{margin:0;font-size:24px;color:#083B34}

/* Blog : article */
.st-article-grille{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:48px;align-items:start}
.st-prose{display:flex;flex-direction:column;gap:30px;min-width:0}
.st-prose h2{margin:0 0 12px;font-size:26px;line-height:1.4;color:#083B34;scroll-margin-top:90px}
.st-prose p{margin:0 0 12px;font-size:17px;line-height:1.95;color:#26312F}
.st-prose ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
.st-prose ul li{display:flex;gap:10px;align-items:flex-start;font-size:17px;line-height:1.9;color:#26312F}
.st-prose ul li svg{flex:none;margin-top:8px;color:#0E5A4E}
.st-retenir{background:#F1F8F5;border:1px solid #CDE5DD;border-radius:20px;padding:22px 24px}
.st-retenir h2{font-size:20px;display:flex;gap:10px;align-items:center}
.st-note{font-size:13px;line-height:1.8;color:#5E6B67;margin:0;padding-top:16px;border-top:1px solid #EEEAE1}
.st-cote{position:sticky;top:96px;display:flex;flex-direction:column;gap:16px}
.st-cote-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:10px}
.st-cote-carte h2{margin:0;font-size:16px;color:#083B34}
.st-cote-carte ol{margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.6}
.st-cote-carte ol a{color:#0E5A4E}
.st-cote-carte ol a:hover{text-decoration:underline}
.st-cote-cta{background:linear-gradient(135deg,#0E5A4E,#083B34);color:#E3F0EC;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:12px}
.st-cote-cta strong{font-size:18px;color:#FFFFFF;line-height:1.5}
.st-cote-cta p{margin:0;font-size:14px;line-height:1.75}
.st-meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;color:#5E6B67;margin-top:14px}
.st-sources{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.st-sources a{color:#0E5A4E;font-weight:600;text-decoration:underline;text-underline-offset:3px}

/* Pied de page */
.st-pied{background:#083B34;color:#CFE5DD;padding-top:56px;padding-bottom:28px;margin-top:0}
.st-pied-grille{display:grid;grid-template-columns:1.3fr repeat(4,minmax(0,1fr));gap:32px}
.st-pied h2{margin:0 0 14px;font-size:15px;font-weight:700;color:#FFFFFF}
.st-pied ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}
.st-pied li a{display:inline-flex;align-items:center;min-height:34px;font-size:14px;line-height:1.5;color:#CFE5DD}
.st-pied li a:hover{color:#FFFFFF;text-decoration:underline;text-underline-offset:3px}
.st-pied-marque{display:flex;flex-direction:column;gap:14px;font-size:14px;line-height:1.8}
.st-pied-marque a{display:inline-flex;align-items:center;gap:8px;min-height:36px;color:#E3F0EC}
.st-pied-bas{margin-top:36px;padding-top:18px;border-top:1px solid rgba(255,255,255,.12);display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;font-size:13px;color:#9FC9BE}
.st-pied-bas nav{display:flex;flex-wrap:wrap;gap:4px 18px}
.st-pied-bas a{color:#9FC9BE;min-height:32px;display:inline-flex;align-items:center}
.st-pied-bas a:hover{color:#FFFFFF}

/* Fenêtre d'inscription */

/* Bouton flottant (mobile) */
.st-flot{display:none}

.st-hero .pg-fil{color:#5E6B67}.st-hero .pg-fil a{color:#0E5A4E}
.st-hero-centre .st-h1{max-width:920px;font-size:52px}
.st-hero-centre .st-sous{max-width:720px}
.st-ecran{margin:0;width:100%;border-radius:18px;overflow:hidden;background:#FFFFFF;border:1px solid #E4E0D6;box-shadow:0 40px 80px -50px rgba(8,59,52,.55)}
.st-ecran img{display:block;width:100%;height:auto}
.st-hero-centre .st-ecran{max-width:1080px;margin-top:18px}
.st-ecran.portrait{max-width:340px;justify-self:center;border:0;background:transparent;box-shadow:none;border-radius:0}
.st-parcours{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;position:relative}
.st-parcours li{position:relative;display:flex;flex-direction:column;gap:8px;background:#F5F3EE;border:1px solid #EEEAE1;border-radius:18px;padding:22px 20px}
.st-parcours .n{width:36px;height:36px;border-radius:50%;background:#0E5A4E;color:#FFFFFF;font-weight:700;display:inline-flex;align-items:center;justify-content:center;margin-bottom:6px}
.st-parcours strong{font-size:17px;color:#083B34}
.st-parcours span:not(.n){font-size:15px;line-height:1.8;color:#3B4A47}
.st-sommaire{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.st-sommaire a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #E4E0D6;background:#FFFFFF;color:#15201E;font-size:14px;font-weight:600;text-decoration:none}
.st-sommaire a:hover{border-color:#0E5A4E;color:#0E5A4E}
.st-fonc{padding-top:56px;padding-bottom:56px;scroll-margin-top:80px}
.st-fonc.fond{background:#FFFFFF;border-top:1px solid #EEEAE1;border-bottom:1px solid #EEEAE1}
.st-fonc-grille{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:56px;align-items:center}
@media (min-width:901px){.st-fonc.inverse .st-fonc-grille{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)}}
.st-fonc.inverse .st-fonc-texte{order:2}
.st-fonc-texte{display:flex;flex-direction:column;gap:16px;align-items:flex-start}
.st-fonc-texte h2{margin:0;font-size:32px;line-height:1.35;font-weight:700;color:#083B34;text-wrap:balance}
.st-fonc-texte p{margin:0;font-size:17px;line-height:1.9;color:#3B4A47}
.st-fonc-texte ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.st-fonc-texte li{display:flex;gap:10px;align-items:flex-start;font-size:16px;line-height:1.7;color:#15201E}
.st-fonc-texte li svg{flex:none;margin-top:4px;color:#0E5A4E}
@media (max-width:1080px){
  .st-nav{display:none}.st-menu{display:block}
  .st-pied-grille{grid-template-columns:repeat(2,minmax(0,1fr))}
  .st-pied-marque{grid-column:1/-1}
  .st-article-grille{grid-template-columns:1fr}
  .st-cote{position:static}
}
@media (min-width:901px) and (max-width:1180px){.st-chez{grid-template-columns:minmax(0,1fr) minmax(240px,280px)}.st-chez-dessin{display:none}.st-prix{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}}
@media (max-width:900px){
  .st-fonc-grille{grid-template-columns:1fr;gap:28px}.st-fonc.inverse .st-fonc-texte{order:0}
  .st-parcours{grid-template-columns:1fr 1fr}
  .st-hero-grille,.st-sombre,.st-chez{grid-template-columns:1fr}
  .st-chez{max-width:520px;margin-inline:auto;padding:22px;gap:22px}.st-chez-dessin svg{width:170px}.st-chez .st-coches{grid-template-columns:1fr}
  .st-offre .pour{min-height:0}
  .st-grille3,.st-prix,.st-articles,.st-etapes{grid-template-columns:1fr}
  .st-prix{max-width:520px;margin:0 auto;gap:22px}
}
@media (max-width:760px){
  .st-sec{padding-top:56px;padding-bottom:56px}
  .st-hero{padding-top:32px;padding-bottom:48px}
  .st-h1,.st-hero-centre .st-h1{font-size:34px}.st-fonc-texte h2{font-size:26px}.st-parcours{grid-template-columns:1fr}.st-fonc{padding-top:40px;padding-bottom:40px}.st-h2{font-size:27px}.st-page-h1{font-size:30px}
  .st-sous,.st-lead{font-size:16px}
  .st-sombre{padding:26px;border-radius:22px}.st-sombre h2{font-size:25px}
  .st-langue span.long{display:none}
  .st-actions{gap:2px}.st-barre{gap:8px}.st-langue{padding:0 10px}
  .st-connexion{padding:0 8px;font-size:14px}
  .st-barre .st-btn.action{display:none}
  .st-flot{display:inline-flex;position:fixed;bottom:16px;inset-inline:16px;z-index:45;box-shadow:0 14px 30px -10px rgba(0,0,0,.45)}
  .st-pied{padding-bottom:96px}
  /* La barre « Compte gratuit » ne doit rien masquer : marge sous le contenu, et elle n'apparaît qu'après le haut de page
     (où les boutons du hero et des offres sont déjà visibles). Navigateurs sans animation au défilement : toujours affichée. */
  .st main{padding-bottom:84px}
  @supports (animation-timeline: scroll()){
    .st-flot{animation:st-flot linear both;animation-timeline:scroll(root);animation-range:0 520px}
    @keyframes st-flot{0%,80%{opacity:0;transform:translateY(120%);visibility:hidden}100%{opacity:1;transform:none;visibility:visible}}
  }
  .st-pied-grille{grid-template-columns:1fr 1fr;gap:24px}
}
/* Espace IA : mêmes formes que l'application (components/dashboard/EspaceIA.tsx), violet réservé à l'IA */
.st-ia .st-pastille{background:#EFEAF6;color:#4E3480}
.st-ia i{flex:none;display:inline-flex;align-items:center;justify-content:center;font-style:normal}
.st-ia-grille{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:56px;align-items:center}
.st-ia-demo{margin:0;min-width:0}
.st-ia-demo figcaption{margin-top:12px;text-align:center;font-size:13px;color:#5E6B67}
.st-ia-cadre{border-radius:26px;padding:2px;background:linear-gradient(120deg,#7D5BB5,#3A6D9C 38%,#2E8B6E 70%,#7D5BB5);box-shadow:0 34px 60px -40px rgba(78,52,128,.7)}
.st-ia-in{background:#FFFFFF;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:16px;font-size:16px;line-height:1.7}
.st-ia-tete{display:flex;align-items:center;gap:12px;font-size:20px;font-weight:600}
.st-ia-tete i{width:40px;height:40px;border-radius:14px;color:#FFFFFF;background:linear-gradient(140deg,#7D5BB5,#4E3480)}
.st-ia-dem{align-self:flex-start;max-width:90%;background:#EFEAF6;color:#2F2052;border-radius:18px;border-end-start-radius:5px;padding:10px 16px}
.st-ia-carte{border:1px solid #C9BBE3;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px}
.st-ia-carte>strong{display:flex;align-items:center;gap:10px;font-weight:600}
.st-ia-carte>strong i{width:36px;height:36px;border-radius:50%;background:#EFEAF6;color:#5B3F8C}
.st-ia-carte .ligne{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 16px;font-size:15px;border-top:1px solid #EEEAE1;padding-top:8px}
.st-ia-carte .ligne span{color:#5E6B67}.st-ia-carte .ligne b{font-weight:600}
.st-ia-choix{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.st-ia-choix b{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 18px;border-radius:999px;border:1px solid #8C877C;font-size:15px;font-weight:600}
.st-ia-choix .oui{background:var(--mp-action);border-color:var(--mp-action);color:var(--mp-action-texte)}
.st-ia-champ{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#FAF8F4;border:1px solid #CFCAC0;border-radius:30px;padding:6px;padding-inline-start:18px;color:#5E6B67}
.st-ia-champ i{width:40px;height:40px;border-radius:50%;background:#5B3F8C;color:#FFFFFF}
.st-ia-texte{display:flex;flex-direction:column;gap:18px;align-items:flex-start}
.st-ia-texte h3{margin:0;font-size:22px;font-weight:700;line-height:1.4;color:#083B34}
.st-ia-texte ul{list-style:none;margin:0;padding:0;width:100%;display:flex;flex-direction:column;gap:16px}
.st-ia-texte li{display:flex;gap:14px;align-items:flex-start;font-size:16px;line-height:1.7;color:#3B4A47}
.st-ia-texte li i{width:44px;height:44px;border-radius:14px;background:#EFEAF6;color:#5B3F8C}
.st-ia-texte li strong{display:block;color:#15201E}
.st-ia-texte p{margin:0;display:flex;gap:12px;align-items:flex-start;background:#F1F8F5;border:1px solid #CDE5DD;border-radius:16px;padding:14px 16px;font-size:15px;line-height:1.7;color:#3B4A47}
.st-ia-texte p strong{color:#083B34}.st-ia-texte p svg{flex:none;margin-top:3px;color:#0E5A4E}
@media (max-width:900px){.st-ia-grille{grid-template-columns:1fr;gap:32px}}
@media (max-width:760px){.st-ia-in{padding:18px 14px;font-size:15px;gap:14px}.st-ia-tete{font-size:18px}}
/* ── Couleur et mouvement (déc. 2026) ── */
.st-hero-centre{position:relative;isolation:isolate;overflow:hidden;overflow:clip;background:linear-gradient(180deg,#E3F0EC 0%,#EEF3F4 42%,#F5F3EE 100%)}
.st-hero-centre::before,.st-hero-centre::after{content:'';position:absolute;z-index:-1;border-radius:50%;pointer-events:none}
.st-hero-centre::before{width:680px;height:680px;top:-260px;inset-inline-start:-180px;background:radial-gradient(circle,rgba(46,139,110,.32),transparent 68%)}
.st-hero-centre::after{width:620px;height:620px;top:-120px;inset-inline-end:-200px;background:radial-gradient(circle,rgba(125,91,181,.2),rgba(58,109,156,.14) 40%,transparent 70%)}
.st-hero-centre .st-pastille{background:#FFFFFF;box-shadow:0 8px 20px -14px rgba(8,59,52,.5)}
.st-vitrine{position:relative;width:100%;max-width:1080px}
.st-bulle{position:absolute;display:flex;align-items:center;gap:12px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:18px;padding:10px 16px 10px 12px;font-size:13px;line-height:1.5;color:#5E6B67;text-align:start;box-shadow:0 24px 44px -20px rgba(8,59,52,.5)}
.st[lang=ar] .st-bulle{padding:10px 12px 10px 16px}
.st-bulle strong{display:block;font-size:15px;font-weight:600;color:#083B34}
.st-bulle i{flex:none;width:42px;height:42px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:21px;font-weight:700;color:#FFFFFF}
.st-bulle .ambre{background:#F2A93B;color:#15201E}.st-bulle .bleu{background:linear-gradient(140deg,#3A6D9C,#22476A)}.st-bulle .vert{background:linear-gradient(140deg,#1F7A63,#0B4A40)}
.st-bulle.b1{top:60%;inset-inline-end:-34px}.st-bulle.b2{top:38%;inset-inline-start:-38px}.st-bulle.b3{bottom:-20px;inset-inline-end:12%}
@media (max-width:1180px){.st-bulle.b1{inset-inline-end:-10px}.st-bulle.b2{inset-inline-start:-10px}}
@media (max-width:760px){.st-bulle{padding:7px 10px;gap:8px;font-size:11.5px;border-radius:14px}.st-bulle strong{font-size:12.5px}.st-bulle i{width:32px;height:32px;border-radius:10px;font-size:17px}.st-bulle.b1,.st-bulle.b2{display:none}.st-bulle.b3{bottom:-26px;inset-inline-end:16px}}
.st-parcours li{overflow:hidden}
.st-parcours li::before{content:'';position:absolute;inset:0 0 auto;height:4px;background:var(--t)}
.st-parcours .n{background:var(--t)}
.st-parcours li:nth-child(1){--t:#0E5A4E}.st-parcours li:nth-child(2){--t:#22476A}.st-parcours li:nth-child(3){--t:#5B3F8C}.st-parcours li:nth-child(4){--t:#8A5A2B}
/* Une teinte par fonctionnalité, la même que son icône dans l'application */
.st-fonc{--t:#0B4A40;--d:#E3F0EC}
.st-fonc.ton1{--t:#22476A;--d:#E4EDF6}.st-fonc.ton2{--t:#5B3F8C;--d:#EFEAF6}.st-fonc.ton3{--t:#7A4E24;--d:#F6EBDF}
.st-fonc .st-pastille{background:var(--d);color:var(--t)}
.st-fonc-texte li svg{color:var(--t)}
.st-fonc .st-ecran:not(.portrait){box-shadow:0 0 0 10px var(--d),0 40px 80px -46px rgba(8,59,52,.6)}
.st-grille3 .st-carte:nth-child(3n+2) .st-ico{background:#E4EDF6;color:#22476A}
.st-grille3 .st-carte:nth-child(3n) .st-ico{background:#EFEAF6;color:#5B3F8C}
.st-ico svg{transition:transform .3s cubic-bezier(.2,1.6,.4,1)}
.st-carte:hover .st-ico svg{transform:scale(1.18) rotate(-6deg)}
.st-offre{transition:transform .2s,box-shadow .2s}
@media (hover:hover){.st-offre:hover{transform:translateY(-4px);box-shadow:0 30px 54px -38px rgba(8,59,52,.7)}}
.st-fin{position:relative;overflow:hidden;overflow:clip;isolation:isolate}
.st-fin::before{content:'';position:absolute;z-index:-1;width:420px;height:420px;border-radius:50%;top:-220px;inset-inline-end:-80px;background:radial-gradient(circle,rgba(125,91,181,.45),transparent 68%)}
@keyframes st-derive{to{transform:translate(60px,40px) scale(1.12)}}
@keyframes st-arrive{from{opacity:0;transform:translateY(18px) scale(.92)}}
@keyframes st-flotte{50%{translate:0 -8px}}
@keyframes st-trait{from{background-size:0 100%}}
@keyframes st-entre{from{opacity:0;transform:translateY(34px)}}
@media (prefers-reduced-motion:no-preference){
  .st-hero-centre::before{animation:st-derive 19s ease-in-out infinite alternate}
  .st-hero-centre::after{animation:st-derive 24s ease-in-out infinite alternate-reverse}
  .st-fin::before{animation:st-derive 16s ease-in-out infinite alternate}
  .st-bulle{animation:st-arrive .6s cubic-bezier(.2,1.3,.4,1) backwards,st-flotte 5s ease-in-out infinite}
  .st-bulle.b1{animation-delay:.5s,1.1s}.st-bulle.b2{animation-delay:.9s,2s}.st-bulle.b3{animation-delay:1.3s,2.6s}
  .st-h1 em{background-repeat:no-repeat;background-position:0 0;background-size:100% 100%;animation:st-trait .9s .25s cubic-bezier(.2,.8,.2,1) backwards}
  .st[lang=ar] .st-h1 em{background-position:100% 0}
  /* Entrée au défilement : seulement si le navigateur sait la lier au défilement, sinon tout est déjà visible.
     « both » est sans risque ici : aucune fenêtre fixe dans ces blocs, et l'animation finit à l'état normal. */
  @supports (animation-timeline:view()){
    .st-parcours li,.st-fonc .st-fonc-texte,.st-fonc .st-ecran,.st-grille3>*,.st-offre,.st-art,.st-faq details{animation:st-entre linear both;animation-timeline:view();animation-range:entry 0% entry 55%}
  }
}
@media (prefers-reduced-motion:reduce){.st-btn,.st-carte,.st-art,a.st-carte{transition:none}.st-btn:hover,.st-art:hover,a.st-carte:hover{transform:none}}
`
