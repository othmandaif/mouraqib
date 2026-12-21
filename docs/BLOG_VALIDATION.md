# Blog juridique — points à faire valider par un avocat

Les articles (`apps/web/components/blog/articles.ar.ts` et `articles.fr.ts`) citent des articles de loi, des délais et des montants.
**Chaque ligne ci-dessous doit être vérifiée sur le texte officiel en vigueur avant la mise en ligne.**
Les points marqués *(presse)* viennent d'articles de presse de 2026, pas du Bulletin officiel lu directement.

| Article | Point à vérifier | Source utilisée |
|---|---|---|
| CPC 58-25 | Entrée en vigueur le 24 août 2026, remplace le dahir 1-74-447 | Hespress FR *(presse)* |
| CPC 58-25 | Art. 30 : dernier ressort jusqu'à 10 000 DH | Médias24, 4 mars 2026 *(presse)* |
| CPC 58-25 | Art. 31 : TPI compétent en commercial jusqu'à 80 000 DH sans tribunal de commerce | Médias24 *(presse)* |
| CPC 58-25 | Art. 375 : pas de cassation ≤ 30 000 DH ni pour loyers / révision du loyer | Médias24 *(presse)* |
| CPC 58-25 | Appel en référé : 15 jours ; assistance judiciaire : 8 jours (art. 43) ; CNIE (art. 86) | Hespress FR, Médias24 *(presse)* |
| CPC 58-25 | Délais d'appel / opposition / cassation : **non cités** (le projet prévoyait 15 j pour l'appel, à vérifier) | — |
| Chèque 71-24 | BO du 29 janvier 2026 ; amende 2 % ; 30 + 30 jours ; époux / ascendants / descendants 1er degré ; 4 ans après dissolution ; bracelet électronique | Médias24, 3 février 2026 *(presse)* |
| Chiqaq | Art. 94 à 97 du Code de la famille ; jugement en 6 mois max (art. 97) | Mémoire, à vérifier |
| Nafaqa | Art. 187, 189, 190, 198 (25 ans étudiants), 202 (abandon de famille après 1 mois) | Mémoire, à vérifier |
| Hadana | Art. 163, 166 (choix à 15 ans), 171 (mère, père, grand-mère maternelle), exceptions au remariage (< 7 ans) | Mémoire, à vérifier |
| Licenciement | Art. 35, 39, 41 (1,5 mois/an, plafond 36 mois), 53, 62 (8 jours), 63 (48 h), 65 (90 jours) du Code du travail | Mémoire, à vérifier |
| Bail habitation | Loi 67-12 : écrit à date certaine, dépôt ≤ 2 mois ; loi 07-03 : révision tous les 3 ans, 8 % / 10 % | Mémoire, à vérifier |
| Bail commercial | Loi 49-16 : renouvellement après 2 ans (art. 4), indemnité d'éviction (art. 7), cas sans indemnité | Mémoire, à vérifier |
| Suivi mahakim (série 2) | Structure du numéro (numéro / code / année), nouveau numéro en appel et en cassation, recherche sans compte | Usage du portail, à vérifier |
| Lire les actes mahakim | Libellés des actes (إدراج، تأخير، حجز للمداولة، تمديد، شطب) et leur sens | Usage du portail, à vérifier |
| Notification du jugement | Délais courant à compter de la notification ; notification électronique au compte professionnel (loi 58-25) | *(presse)*, à vérifier |
| Erreurs de délais | Règle de prorogation un jour férié ; mode de computation ; délai d'appel propre au référé | À vérifier sur le texte |
| Choisir un logiciel | Aucun point juridique ; affirmations produit vérifiées dans le code (2FA, export, rôles) | Code |
| Prescription | DOC art. 387 (15 ans), art. 106 (5 / 20 ans) ; Code de commerce art. 5 (5 ans) ; interruption | Mémoire, à vérifier |

⚠️ **Conséquence pour l'application** : le nouveau Code de procédure civile (loi 58-25, en vigueur depuis le 24 août 2026)
peut avoir changé des délais utilisés par `apps/api/src/services/deadlines/delaiRules.ts` (appel 30 jours, opposition 10 jours,
cassation 30 jours…). À faire vérifier en priorité, indépendamment du blog.

Après validation : corriger le texte si besoin et mettre à jour `maj` dans `apps/web/lib/blog.ts` (sitemap, JSON-LD).

## Page « Lois marocaines » (`components/lois/contenu.ts`)

À relire par un avocat : numéros et dates des textes (58-25 et sa date d'entrée en vigueur, 70-03, DOC 1913, 15-95 et 71-24, 65-99, 67-12, 49-16, Code pénal 1962, 22-01, 53-95, 41-90), et la mention « remplace le dahir de 1974 » pour la procédure civile. Les thèmes listés sont des sujets fréquents, sans règle chiffrée.

Ajouté en décembre 2026 : le **plan** des textes (livres de la Moudawana, du DOC et du Code de commerce, de mémoire, à vérifier sur Adala) et un réflexe « Au cabinet » par texte (conseil pratique, sans délai chiffré ; vérifier en particulier la phrase sur les délais pénaux qui « courent parfois du prononcé »).
