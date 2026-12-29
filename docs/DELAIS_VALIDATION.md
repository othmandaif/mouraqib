# Délais de recours : fiche de relecture pour un avocat

État au 29 décembre 2026. **Ces règles ont été préparées par une IA à partir des textes et de sources juridiques en ligne. Aucun avocat inscrit au barreau ne les a encore validées.** Cette fiche sert à les faire relire en une demi-heure : cocher, corriger, signer.

## Principe retenu

La loi 58.25 (dahir 1.26.07, Bulletin officiel n° 7485 du 23 février 2026) est entrée en vigueur le **24 août 2026**. L'article 643 laisse les recours contre les décisions **rendues** avant cette date à l'ancien code, même si elles sont notifiées après. MalafiPro choisit donc la règle d'après la **date de la décision**.

## Règles appliquées par le logiciel

« Lu » : article lu sur une copie du Bulletin officiel. « Sources » : repris de sites juridiques concordants, article non lu directement. « À confirmer » : le logiciel l'affiche avec cette mention.

| Recours | Décision avant le 24/08/2026 | Décision depuis le 24/08/2026 | Départ | Accord ? |
|---|---|---|---|---|
| Appel, civil | 30 j (art. 134, sources) | 30 j (art. 204, lu) | notification | ☐ |
| Appel, famille | **15 j** (art. 134, sources) | 30 j (art. 204, sources) | notification | ☐ |
| Appel, commercial | 15 j (art. 18 loi 53-95, lu) | 30 j (art. 204, sources), avec rappel dès le 10e jour et conseil de viser 15 j | notification | ☐ |
| Appel, administratif | 30 j (art. 9 loi 80-03, lu) | 30 j (art. 204, sources) | notification | ☐ |
| Appel, social | 30 j (art. 287, sources) | 30 j (art. 323, sources) | notification | ☐ |
| Appel, référé | 15 j (art. 153, sources) | 15 j (art. 230, lu) | notification | ☐ |
| Appel du refus d'une ordonnance sur requête | 15 j (art. 148, sources) | 7 j (art. 225, lu) | **prononcé** | ☐ |
| Opposition à une injonction de payer | 15 j (art. 161, à confirmer : 8 j dans une version ancienne) | 15 j (art. 239, lu) | notification | ☐ |
| Opposition à un jugement par défaut **non susceptible d'appel** | 10 j (art. 130, sources) | 15 j (art. 200, lu) | notification | ☐ |
| Appel du jugement rendu sur opposition à une injonction de payer | 15 j (art. 155 et s., **à confirmer**) | **15 j** (art. 242, lu) | notification | ☐ |
| Appel d'un jugement sur la compétence matérielle seule | 10 j (art. 16, **à confirmer**) | **10 j** (art. 27, lu) | notification | ☐ |
| Appel, état civil | 30 j, délai court non trouvé, **à vérifier** | **15 j** (art. 279, sources) | notification | ☐ |
| Difficultés des entreprises : appel et cassation | 10 j (art. 764 et 766 code de commerce, lus) | idem | notification (prononcé pour le syndic et le parquet) | ☐ |
| Cassation | 30 j (art. 358 ; administratif : art. 16 loi 80-03, sources) | 30 j (art. 380, sources) | notification | ☐ |
| Pénal : appel, opposition, cassation | 10 j (art. 400, 393, 527 CPP) **à confirmer** | idem | prononcé, ou notification si le jugement est par défaut | ☐ |

## Calcul des dates

1. **Date limite affichée et utilisée pour les rappels** : date de départ + durée. Elle tombe volontairement au moins un jour avant la fin légale.
2. **Jour de dépôt conseillé** : si cette date est un samedi, un dimanche ou un jour férié, le dernier jour ouvrable **précédent**.
3. **Fin légale, affichée pour information** : délai « كامل » (ancien art. 512, art. 602 nouveau), ni le jour de départ ni le dernier jour ne comptent, report au premier jour ouvrable.

Exemple : notification le 18/11/2026, délai de 30 jours. Date limite affichée : vendredi 18/12/2026. Fin légale : samedi 19/12, reportée au lundi 21/12/2026.

Les jours fériés sont dans `feries.json` (2024 à 2028). Les fêtes religieuses de 2027 et 2028 sont des prévisions à un jour près : le logiciel évite aussi la veille et le lendemain, et ne repousse jamais une date à cause d'une fête seulement prévue. **À mettre à jour chaque année.**

## Points à trancher

1. L'article 644 abroge-t-il toute la loi 53-95 ? De la réponse dépend l'appel commercial : 30 ou 15 jours. ☐
2. Lire au Bulletin officiel les articles 323, 375, 380, 449, 602, 603, 639, 641, 643 et 644. ☐
3. Le samedi repousse-t-il la fin du délai sous l'article 603, comme dans la jurisprudence rendue sur l'article 512 ? ☐
4. Délais pénaux après la loi 03-23 (art. 393, 400, 527 CPP). ☐
5. Partie domiciliée hors du Maroc : délai d'appel doublé (art. 209), triplé sous l'ancien code (art. 136). Cela vaut-il pour l'opposition et la cassation ? Le logiciel ne l'applique jamais d'office. ☐
6. Cassation exclue sous 30 000 DH et pour certains loyers (art. 375) : le logiciel ne la filtre pas. ☐
7. Exceptions en matière familiale pour la cassation ; opposition contre un arrêt d'appel rendu par défaut. ☐
8. Point de départ en cas de notification électronique ou d'affichage. ☐
9. Délais courts ajoutés le 29 décembre 2026 : le logiciel les reconnaît aux mots du jugement ou à l'objet du dossier (« الأمر بالأداء », « الاختصاص النوعي », « الحالة المدنية », « مسطرة التصفية »…). Ces mots suffisent-ils ? Lire l'article 279 au Bulletin officiel. ☐
10. Jugement prononcé en présence des parties : la remise de la copie à l'audience vaut-elle toujours notification (art. 111) ? ☐

## Ce que le logiciel ne calcule pas

Tierce opposition, rétractation, appel incident, saisies et exécution, prescription. Ces délais restent à noter à la main avec un rappel.

## Sources

- Loi 58.25, copie du Bulletin officiel (articles 1 à 272 lus) : https://www.almistara.com/docs/law-58-25-official.pdf
- Bulletin officiel n° 7485, version à vérifier : https://www.sgg.gov.ma/BO/AR/3111/2026/BO_7485_Ar.pdf
- Droit transitoire, art. 643 : https://juritheque.com/ar/guides/nouveau-code-procedure-civile-maroc-2026
- Loi 58.25 commentée : https://www.bibliotdroit.com/2026/08/5825_01127137499.html
- Calcul « كامل » et jurisprudence sur l'art. 512 : https://www.bibliotdroit.com/2020/05/blog-post_861.html
- Appel commercial sous la loi 58.25 : https://khayateihoussaini.com/delai-appel-matiere-commerciale-loi-58-25/

- Code de procédure civile 58.25, copie du ministère de la Justice (articles 27, 204, 230, 239, 242) : https://adala.justice.gov.ma (fichier du 10/03/2026)
- Délais de recours de la loi 58.25 (articles 242, 279, 602) : https://www.qanony.net/2026/12/ajal-alisti2naf-58-25.html et https://www.bibliotdroit.com/2026/09/5825_01006590312.html
- Difficultés des entreprises, articles 763 à 766 du code de commerce : texte de la loi 73-17 voté par la Chambre des conseillers, https://www.chambredesconseillers.ma

## Relecture

Nom de l'avocat : ______________________  Barreau : ______________________  Date : ____ / ____ / ______  Signature :

*Pour les développeurs : règles dans `apps/api/src/services/deadlines/delaiRules.ts`, calcul des dates dans `apps/api/src/utils/dateMaroc.ts`.*
