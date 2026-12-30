// Articles du blog, deuxième série (décembre 2026) : suivi mahakim, procédure en pratique, gestion du cabinet.
// Pas de numéro d'article ni de délai chiffré non vérifié. Relecture : docs/BLOG_VALIDATION.md.
import type { ArticleIdSerie2 } from '@/lib/blog'
import { source, type Article } from './types'

export const ARTICLES2_FR: Record<ArticleIdSerie2, Article> = {
  'suivre-dossier-mahakim': {
    nav: 'Suivre un dossier sur mahakim, étape par étape',
    titre: 'Suivre un dossier judiciaire sur mahakim : la méthode pas à pas',
    description: 'Comment suivre votre dossier sur le portail mahakim : choisir le tribunal, saisir le numéro, lire les actes et la prochaine audience. Et comment suivre des dizaines de dossiers sans refaire la recherche chaque jour.',
    h1: 'Suivre un dossier judiciaire sur mahakim : la méthode pas à pas',
    resume: 'Le tribunal, le numéro de dossier, puis les actes et la prochaine audience. Et ce qui change quand on suit cinquante dossiers, pas un seul.',
    lecture: 5,
    aRetenir: [
      'Le portail mahakim est un service public et gratuit du ministère de la Justice, qui affiche les données publiées sur les dossiers.',
      'Il vous faut trois éléments : le type de juridiction, le tribunal lui-même et le numéro complet (numéro, code, année).',
      'Ce que le portail affiche est une information, pas une notification : les délais courent à partir de la notification officielle, pas de la date d’apparition du jugement à l’écran.',
      'Avec beaucoup de dossiers, le problème n’est pas la recherche mais la répétition : refaire la même recherche chaque jour pour chaque dossier.',
    ],
    sections: [
      { h2: 'Étape 1 : choisir le bon tribunal', paras: [
        'Sur mahakim, vous choisissez d’abord la catégorie de juridiction (première instance, appel, commerce, administratif…) puis le tribunal. L’erreur la plus fréquente : chercher en première instance un dossier passé en appel. Devant la juridiction du second degré, le dossier porte un nouveau numéro.',
        'Un dossier porté devant la section de la famille ou une chambre spécialisée reste rattaché au tribunal de première instance où siège cette section.',
      ] },
      { h2: 'Étape 2 : saisir le numéro complet', paras: [
        'Le numéro de dossier comporte trois parties : le numéro d’ordre, le code et l’année. Chacune va dans son champ. Le code indique la nature de l’affaire et la section ; l’oublier ou le confondre avec le numéro donne un résultat vide, ou un autre dossier.',
      ], puces: [
        'Vérifiez l’année : c’est l’année d’enregistrement du dossier, pas celle de l’audience.',
        'N’ajoutez pas de zéros en tête s’ils ne figurent pas dans le numéro d’origine.',
        'Si rien ne s’affiche, vérifiez le tribunal avant de douter du numéro.',
      ] },
      { h2: 'Étape 3 : lire le résultat', paras: [
        'Le portail affiche en général les données du dossier (tribunal, parties ou leur qualité, nature de l’affaire) puis la liste des actes datés : inscription au rôle, renvoi, expertise, mise en délibéré, puis la décision. La dernière ligne est la plus importante : elle donne la prochaine audience ou annonce le jugement.',
        'Le sens de chaque acte est expliqué dans notre article sur la lecture des actes mahakim.',
      ] },
      { h2: 'Quand le suivi manuel devient une charge', paras: [
        'Pour un avocat qui suit cinquante ou cent dossiers, ouvrir le portail dossier par dossier chaque jour prend une heure ou plus, et un renvoi publié le vendredi soir peut passer inaperçu jusqu’au lundi.',
        'C’est ce que fait MalafiPro : vous ajoutez une fois le numéro et le tribunal, nous lisons les données publiques de mahakim plusieurs fois par jour et vous prévenons de toute nouveauté sur WhatsApp, avec les audiences dans l’agenda et les délais calculés à partir de la notification.',
      ] },
    ],
    faq: [
      { q: 'Faut-il un compte pour suivre un dossier sur mahakim ?', r: 'Non, la recherche par numéro et tribunal est accessible sans compte. MalafiPro non plus ne demande pas vos identifiants mahakim.' },
      { q: 'Pourquoi mon dossier n’apparaît-il pas ?', r: 'Le plus souvent à cause du tribunal (dossier passé en appel sous un nouveau numéro) ou du code. Un dossier récemment enregistré peut aussi tarder à apparaître.' },
      { q: 'Le jugement affiché sur le portail fait-il courir le délai ?', r: 'Non. Les délais de recours courent à partir de la notification prévue par la loi, pas de la publication de l’information sur le portail.' },
    ],
    sources: [source('mahakim', 'fr'), source('adala', 'fr')],
    fonction: 'suivi',
  },

  'numero-dossier-mahakim': {
    nav: 'Le numéro de dossier mahakim : composition et où le trouver',
    titre: 'Le numéro de dossier judiciaire sur mahakim : composition et où le trouver',
    description: 'Le numéro de dossier judiciaire au Maroc : numéro, code et année. Où le trouver (convocation, récépissé, jugement) et ce qu’il devient en appel et en cassation.',
    h1: 'Le numéro de dossier judiciaire : composition, où le trouver, quand il change',
    resume: 'Trois parties : numéro d’ordre, code et année. Où le trouver sur les documents, et pourquoi il change en appel.',
    lecture: 4,
    aRetenir: [
      'Le numéro de dossier se compose du numéro d’ordre, du code (nature de l’affaire et section) et de l’année d’enregistrement.',
      'Vous le trouvez sur la convocation, le récépissé de dépôt ou de paiement des taxes, la copie du jugement et le certificat de remise.',
      'En appel, un nouveau dossier est ouvert sous un nouveau numéro devant la juridiction du second degré ; de même devant la Cour de cassation.',
      'Gardez dans le dossier du cabinet tous les numéros successifs de l’affaire, avec le tribunal correspondant à chacun.',
    ],
    sections: [
      { h2: 'Trois parties, trois champs', paras: [
        'Le numéro d’ordre est attribué par le greffe à l’enregistrement. Le code indique la nature de l’affaire et la section qui en connaît (civil, famille, social, référé…) ; les codes varient selon la catégorie de juridiction. L’année est celle de l’enregistrement.',
        'Ainsi, 1845/1201/2026 désigne le dossier n° 1845, code 1201, enregistré en 2026. Sur mahakim, chaque partie se saisit dans son champ.',
      ] },
      { h2: 'Où trouver le numéro ?', puces: [
        'La convocation à l’audience : elle porte le numéro, le tribunal et la date d’audience.',
        'Le récépissé de dépôt de la requête ou de paiement des taxes judiciaires.',
        'La copie du jugement ou de l’ordonnance, et le certificat de remise après notification.',
        'Les courriers du greffe et du commissaire judiciaire.',
      ] },
      { h2: 'Quand le numéro change-t-il ?', paras: [
        'Chaque degré de juridiction ouvre un nouveau dossier : l’appel est enregistré à la cour d’appel sous un nouveau numéro et un nouveau code, le pourvoi en cassation de même devant la Cour de cassation. Le dossier d’exécution porte aussi son propre numéro.',
        'D’où l’intérêt de relier ces numéros dans le dossier du cabinet : chercher l’issue de l’appel avec le numéro de première instance ne donnera rien.',
      ] },
      { h2: 'Dans MalafiPro', paras: [
        'Vous saisissez le numéro, le code et l’année, choisissez le tribunal dans la liste, et nous assurons le suivi. Un même dossier du cabinet peut regrouper plusieurs numéros à travers les degrés de juridiction.',
      ] },
    ],
    faq: [
      { q: 'Que signifie le code dans le numéro de dossier ?', r: 'Il indique la nature de l’affaire et la section qui en connaît. La liste varie selon la juridiction ; le plus sûr est de recopier le code tel qu’il figure sur le document.' },
      { q: 'J’ai perdu la convocation, comment retrouver mon numéro ?', r: 'Adressez-vous au greffe du tribunal avec votre pièce d’identité et le nom des parties, ou à votre avocat qui conserve le numéro dans son dossier.' },
      { q: 'Le numéro reste-t-il le même en appel ?', r: 'Non, un nouveau dossier est ouvert sous un nouveau numéro devant la cour d’appel.' },
    ],
    sources: [source('mahakim', 'fr')],
    fonction: 'suivi',
  },

  'lire-actes-mahakim': {
    nav: 'Le sens des actes affichés sur mahakim',
    titre: 'Inscription, renvoi, délibéré : le sens des actes sur mahakim',
    description: 'Inscription au rôle, renvoi, expertise, mise en délibéré, prorogation du délibéré, jugement, radiation : ce que signifie chaque acte affiché sur mahakim et ce qu’il faut faire.',
    h1: 'Inscription, renvoi, délibéré : lire les actes de votre dossier sur mahakim',
    resume: 'Chaque acte affiché par le portail, en clair, et ce que l’avocat doit faire ensuite.',
    lecture: 5,
    aRetenir: [
      'L’inscription signifie que le dossier est placé au rôle d’une audience ; le renvoi, que l’audience est reportée à une date ultérieure, souvent avec un motif.',
      'La mise en délibéré signifie que le tribunal rendra sa décision à la date fixée, délibéré qui peut être prorogé.',
      'Le prononcé du jugement ne fait pas courir le délai de recours : celui-ci court à partir de la notification.',
      'La radiation demande une attention rapide : vérifiez son motif et la possibilité de réinscrire le dossier.',
    ],
    sections: [
      { h2: 'Les actes d’audience', puces: [
        'Inscription au rôle : le dossier figure au rôle d’une audience déterminée.',
        'Renvoi : l’audience est reportée. Le motif est parfois indiqué (pour notification, pour mémoire d’une partie, pour conciliation, pour comparution). Le motif vous dit ce que vous devez préparer.',
        'Renvoi pour notification : une partie n’a pas encore été notifiée ; suivez le certificat de remise ou le sort de la convocation.',
        'Mise en délibéré : les débats sont clos et la décision sera rendue à la date indiquée.',
        'Prorogation du délibéré : la décision est reportée à une nouvelle date.',
      ] },
      { h2: 'Les actes d’instruction et d’expertise', puces: [
        'Expertise ordonnée : le tribunal a désigné un expert. Attendez la convocation aux opérations d’expertise.',
        'Dépôt du rapport d’expertise : le rapport est au dossier. C’est le moment de préparer les conclusions après expertise avant l’audience suivante.',
        'Enquête ou constat : le tribunal a ordonné une mesure d’instruction, avec une date et un lieu.',
      ] },
      { h2: 'Les actes qui clôturent une étape', puces: [
        'Jugement ou ordonnance rendu : notez le dispositif, puis attendez la notification ou prenez l’initiative selon l’intérêt de votre client.',
        'Notification : ligne décisive, car c’est d’elle que se calculent les délais de recours. Vérifiez la date effective sur le certificat de remise.',
        'Radiation : le dossier est retiré du rôle. Vérifiez le motif ainsi que les conditions et délais applicables à la réinscription.',
      ] },
      { h2: 'De la lecture à l’action', paras: [
        'Chaque nouvelle ligne sur mahakim est un travail pour le cabinet : une écriture, une information au client ou un délai qui commence. Dans MalafiPro, chaque nouvel acte est classé automatiquement et vous arrive sur WhatsApp, et les renvois entrent dans l’agenda sans saisie.',
      ] },
    ],
    faq: [
      { q: 'Quelle différence entre renvoi et renvoi pour notification ?', r: 'Le renvoi pour notification est un renvoi motivé par le fait qu’une partie n’a pas encore été notifiée. Dans les deux cas, une nouvelle audience est fixée.' },
      { q: 'Le délibéré est passé et le jugement n’apparaît pas, que faire ?', r: 'Le délibéré a pu être prorogé, ou la publication du dispositif tarder. Renseignez-vous au greffe si cela dure.' },
      { q: '« Jugement rendu » signifie-t-il que le délai d’appel a commencé ?', r: 'Non. Le délai court à partir de la notification légale du jugement.' },
    ],
    sources: [source('mahakim', 'fr')],
    fonction: 'alertes',
  },

  'notification-jugement': {
    nav: 'La notification du jugement et le départ des délais',
    titre: 'Notification du jugement : pourquoi les délais de recours partent de là',
    description: 'La notification est le point de départ des délais d’appel, d’opposition et de cassation. Ses modes, le certificat de remise, la notification électronique dans la loi 58.25 et les points à vérifier.',
    h1: 'Notification du jugement : le point de départ des délais de recours',
    resume: 'C’est la notification, pas le jugement, qui fait courir les délais. Ses modes, le certificat de remise et le compte électronique professionnel de l’avocat.',
    lecture: 4,
    aRetenir: [
      'Les délais des voies de recours ordinaires et extraordinaires courent, en règle générale, à compter de la notification et non du prononcé.',
      'Le certificat de remise est la pièce qui établit la date de notification et la personne qui l’a reçue.',
      'Depuis la loi 58.25, la notification par le compte électronique professionnel de l’avocat prend plus de place : consultez-le chaque jour.',
      'Notez la date de notification dans le dossier du cabinet le jour même : tous les délais se calculent à partir d’elle.',
    ],
    sections: [
      { h2: 'Pourquoi la notification et non le jugement ?', paras: [
        'Une partie ne peut exercer un recours contre une décision dont elle n’a pas officiellement connaissance. La loi lie donc le départ des délais à la notification. La conséquence pratique est double : si le jugement est favorable à votre client, le notifier à l’adversaire fait courir son délai et rapproche le caractère définitif ; s’il est défavorable, c’est la date de notification à vous ou à votre client qu’il faut surveiller.',
      ] },
      { h2: 'Les modes de notification', puces: [
        'Par commissaire judiciaire.',
        'Par le greffe ou ses agents.',
        'Par voie électronique, via le compte professionnel de l’avocat ou l’adresse électronique déclarée, dans les conditions prévues par la loi 58.25.',
        'Par les autres modes prévus par la loi lorsque la notification à l’adresse déclarée est impossible.',
      ] },
      { h2: 'Ce qu’il faut vérifier sur le certificat de remise', puces: [
        'La date effective de remise.',
        'L’identité et la qualité de la personne qui a reçu l’acte (la partie, un proche, un préposé, un refus…).',
        'L’adresse, conforme à celle déclarée au dossier.',
        'Tout vice de forme qui pourrait rendre la notification discutable.',
      ] },
      { h2: 'Au cabinet', paras: [
        'Une seule erreur suffit à perdre un recours : calculer le délai depuis le jugement, ou manquer une notification arrivée sur le compte électronique. Dans MalafiPro, la date de notification vous est demandée une fois, au prononcé du jugement, et sert au calcul des délais à votre charge comme de ceux de l’adversaire, avec une alerte 7 jours et 48 heures avant l’échéance.',
      ] },
    ],
    faq: [
      { q: 'Les délais de recours courent-ils depuis la date du jugement ?', r: 'En règle générale non, ils courent depuis la notification. Vérifiez toujours le texte applicable à la nature de l’affaire.' },
      { q: 'Qui prend l’initiative de la notification ?', r: 'Le plus souvent la partie qui a intérêt à rendre la décision définitive, c’est-à-dire la partie gagnante.' },
      { q: 'La notification électronique est-elle valable ?', r: 'Oui, dans les limites prévues par la loi 58.25, notamment pour les envois au compte électronique professionnel de l’avocat.' },
    ],
    sources: [source('sgg', 'fr'), source('adala', 'fr')],
    fonction: 'suivi',
  },

  'erreurs-calcul-delais': {
    nav: 'Erreurs fréquentes dans le calcul des délais de recours',
    titre: 'Délais de recours : 6 erreurs de calcul qui coûtent un dossier',
    description: 'Partir de la date du jugement, confondre vos délais et ceux de l’adversaire, les jours fériés, les anciens modèles : six erreurs fréquentes dans le calcul des délais et comment les éviter.',
    h1: 'Calcul des délais de recours : six erreurs fréquentes et comment les éviter',
    resume: 'De la date du jugement au lieu de la notification aux jours fériés et aux anciens textes : les erreurs qui font perdre un recours.',
    lecture: 5,
    aRetenir: [
      'Le délai se calcule à partir de la notification, selon la nature de la décision et la matière, d’après le texte en vigueur.',
      'Vos délais et ceux de l’adversaire ne se gèrent pas de la même façon : les premiers pour agir, les seconds pour surveiller.',
      'Vérifiez la règle de prorogation quand le dernier jour tombe un jour férié, selon le texte applicable.',
      'Depuis le 24 août 2026, tout renvoi aux articles du code de 1974 doit être revu.',
    ],
    sections: [
      { h2: '1. Partir de la date du jugement', paras: ['L’erreur la plus coûteuse. Le prononcé du jugement et son affichage sur mahakim ne font pas courir le délai ; c’est la notification. Relevez la date de notification sur le certificat de remise, pas de mémoire.'] },
      { h2: '2. Appliquer le même délai à toutes les affaires', paras: ['Les délais varient selon la matière (civile, sociale, familiale, commerciale, référé) et selon la nature de la décision (contradictoire ou par défaut). L’ordonnance de référé, par exemple, a son propre délai d’appel. Ne retenez pas un chiffre unique pour tous les dossiers.'] },
      { h2: '3. Oublier le dernier jour férié', paras: ['Le dernier jour tombe un week-end ou un jour férié ? Vérifiez la règle de prorogation du texte applicable ; le plus prudent est de déposer avant. Dans MalafiPro, tout délai qui expire un week-end s’affiche avec l’alerte « Déposez avant vendredi ».'] },
      { h2: '4. Confondre vos délais et ceux de l’adversaire', paras: ['Quand le jugement est favorable à votre client, le délai d’appel est celui de l’adversaire : vous n’avez qu’à surveiller. Quand il est partiel, les deux parties peuvent faire appel. Séparer les deux évite à la fois la panique inutile et l’oubli grave.'] },
      { h2: '5. Utiliser d’anciens modèles et textes', paras: ['La loi 58.25 a changé la numérotation des articles et certains délais. Un modèle de requête d’appel qui renvoie aux articles du code de 1974 doit être revu, tout comme le tableau des délais affiché au cabinet.'] },
      { h2: '6. Se fier à la mémoire et à l’agenda papier', paras: ['Avec des dizaines de dossiers, un seul délai oublié suffit. Un registre central des délais, avec dates de début et de fin et référence, et une alerte suffisamment à l’avance, est le minimum. C’est exactement le rôle de la page délais de MalafiPro.'] },
    ],
    faq: [
      { q: 'Quel est le délai d’appel au Maroc ?', r: 'Il dépend de la nature de l’affaire, de la décision et du texte applicable. Reportez-vous à l’article applicable de la loi 58.25 ou du texte propre à la matière.' },
      { q: 'Le jour de la notification compte-t-il ?', r: 'Le mode de computation (délais francs, premier et dernier jour) est fixé par le texte applicable ; vérifiez-le avant tout calcul.' },
      { q: 'Un logiciel peut-il calculer le délai à ma place ?', r: 'Il le calcule et vous alerte, en affichant la référence de chaque délai pour que vous la vérifiiez. MalafiPro calcule à partir de la date de notification que vous saisissez.' },
    ],
    sources: [source('sgg', 'fr'), source('adala', 'fr')],
    fonction: 'alertes',
  },

  'choisir-logiciel-avocat': {
    nav: 'Choisir un logiciel de gestion de cabinet d’avocat',
    titre: 'Logiciel de gestion de cabinet d’avocat au Maroc : 8 critères de choix',
    description: 'Suivi mahakim, calcul des délais, alertes WhatsApp, arabe, facturation, confidentialité, prix et accompagnement : huit critères pour choisir un logiciel de cabinet d’avocat au Maroc.',
    h1: 'Choisir un logiciel de gestion de cabinet d’avocat au Maroc : huit critères',
    resume: 'Ce qu’un logiciel doit vraiment faire pour un avocat marocain, et les questions à poser avant de s’abonner.',
    lecture: 6,
    aRetenir: [
      'Premier critère : le logiciel suit-il vos dossiers sur mahakim automatiquement, ou saisissez-vous tout à la main ?',
      'Les délais doivent être calculés à partir de la notification et affichés avec leur référence, pas un simple rappel que vous écrivez.',
      'L’arabe de droite à gauche, le téléphone et WhatsApp ne sont pas des détails mais des conditions d’usage quotidien.',
      'Interrogez sur la confidentialité, l’export des données et l’accompagnement au démarrage.',
    ],
    sections: [
      { h2: '1. Le suivi mahakim automatique', paras: ['Un logiciel qui ne lit pas les actes publiés sur mahakim vous laisse le travail le plus lourd : refaire la recherche chaque jour. Demandez : combien de fois par jour vérifie-t-il ? A-t-il besoin de vos identifiants mahakim ? Couvre-t-il les cours d’appel, les tribunaux de commerce et administratifs ?'] },
      { h2: '2. Des délais calculés, pas de simples rappels', paras: ['Un rappel que vous saisissez vous-même ne vous protège pas d’une erreur de calcul. Il faut un délai calculé à partir de la notification selon la nature de l’affaire, avec sa référence, et une séparation nette entre vos délais et ceux de l’adversaire.'] },
      { h2: '3. L’alerte là où vous êtes', paras: ['L’avocat est au tribunal, pas devant son ordinateur. Une alerte WhatsApp et un résumé du matin valent mieux qu’une notification dans une application qu’on n’ouvre pas. Vérifiez aussi que les messages ne révèlent pas le nom des parties.'] },
      { h2: '4. L’arabe et le mobile', paras: ['Une vraie interface arabe de droite à gauche, utilisable sur téléphone dans le hall du tribunal, avec le français pour qui en a besoin.'] },
      { h2: '5. Clients et facturation', paras: ['Une fiche par client, des notes d’honoraires numérotées en continu, les provisions et règlements, les impayés. Ce qui n’est pas facturé à temps est perdu.'] },
      { h2: '6. Confidentialité et données', puces: ['Connexion chiffrée et vérification en deux étapes.', 'Droits par membre du cabinet.', 'Export des données ou suppression du compte.', 'Option d’installation sur les serveurs du cabinet pour les grandes structures.'] },
      { h2: '7. L’accompagnement', paras: ['Qui ajoute avec vous vos premiers dossiers ? Qui appeler quand quelque chose bloque ? Un logiciel sans accompagnement reste souvent inutilisé au bout de deux semaines.'] },
      { h2: '8. Le vrai prix', paras: ['Comparez ce que l’offre comprend vraiment : nombre d’utilisateurs, de dossiers, d’alertes, l’IA. Et le coût d’une heure par jour sur le portail, ou d’un seul recours perdu, dépasse de loin celui de l’abonnement.'] },
    ],
    faq: [
      { q: 'Peut-on essayer un logiciel avant de s’abonner ?', r: 'Demandez toujours une période d’essai sur vos vrais dossiers, pas sur des données de démonstration.' },
      { q: 'Excel suffit-il ?', r: 'Pour quelques dossiers, peut-être. Mais Excel ne lit pas mahakim, ne calcule pas les délais et n’envoie pas d’alertes.' },
      { q: 'Et pour un cabinet de plusieurs avocats ?', r: 'Vérifiez les droits, la répartition des dossiers et l’agenda partagé.' },
    ],
    sources: [source('mahakim', 'fr')],
    fonction: 'suivi',
  },
}
