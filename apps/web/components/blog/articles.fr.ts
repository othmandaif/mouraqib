// Articles du blog en français. Points chiffrés à faire valider : docs/BLOG_VALIDATION.md.
import type { ArticleIdBase } from '@/lib/blog'
import { source, type Article } from './types'

export const ARTICLES_FR: Record<ArticleIdBase, Article> = {
  'cpc-58-25': {
    nav: 'Nouveau Code de procédure civile (loi 58-25)',
    titre: 'Nouveau Code de procédure civile : loi 58-25 | MalafiPro',
    description: 'Loi 58-25 en vigueur depuis le 24 août 2026 : seuils d’appel et de cassation, notification électronique, référé. Ce qui change pour les avocats.',
    h1: 'Nouveau Code de procédure civile (loi 58-25) : ce qui change pour les avocats',
    resume: 'Entré en vigueur le 24 août 2026, il remplace le texte de 1974 : seuils de ressort, notifications électroniques, référé.',
    lecture: 5,
    aRetenir: [
      'La loi n° 58-25 relative à la procédure civile est en vigueur depuis le 24 août 2026. Elle remplace le dahir portant loi n° 1-74-447 de 1974.',
      'Le tribunal de première instance statue en dernier ressort jusqu’à 10 000 DH (art. 30) : au-dessous, pas d’appel.',
      'Pas de pourvoi en cassation pour les litiges jusqu’à 30 000 DH, ni pour le recouvrement des loyers et la révision du loyer (art. 375).',
      'Les numéros d’articles et certains délais ont changé : ne reprenez pas vos anciens modèles sans les relire.',
    ],
    sections: [
      { h2: 'Un nouveau texte, de nouveaux numéros', paras: [
        'Pendant cinquante ans, la procédure civile marocaine reposait sur le dahir du 28 septembre 1974. La loi n° 58-25 le remplace entièrement depuis le 24 août 2026. Les grands principes restent (double degré de juridiction, voies de recours ordinaires et extraordinaires), mais la numérotation des articles est nouvelle.',
        'Conséquence pratique : un acte qui cite « l’article 134 » ou « l’article 32 » de l’ancien code doit être relu. Les modèles de requêtes, d’appels et de mémoires du cabinet sont à mettre à jour.',
      ] },
      { h2: 'Seuils de ressort : moins d’appels et de pourvois', puces: [
        'Article 30 : le tribunal de première instance juge en premier et dernier ressort lorsque la valeur du litige ne dépasse pas 10 000 DH.',
        'Article 31 : là où il n’y a pas de tribunal de commerce, le tribunal de première instance peut connaître des affaires commerciales jusqu’à 80 000 DH.',
        'Article 375 : le pourvoi en cassation n’est pas recevable pour les affaires jusqu’à 30 000 DH, ni pour le recouvrement des loyers, des charges locatives et la révision du loyer.',
      ] },
      { h2: 'Notifications : place au numérique', paras: [
        'Les correspondances envoyées au compte professionnel électronique de l’avocat ont désormais une valeur probante. Les personnes morales de droit public doivent communiquer une adresse électronique ; les particuliers et les entreprises peuvent choisir ce mode de notification.',
        'Quand le défendeur est introuvable à l’adresse déclarée, la base de la carte nationale d’identité électronique peut servir à le localiser (art. 86).',
        'Pour le cabinet, cela veut dire : consulter ce compte professionnel chaque jour, car une notification qui y arrive peut faire courir un délai.',
      ] },
      { h2: 'Référé et assistance judiciaire', puces: [
        'L’appel contre une ordonnance de référé s’exerce dans un délai de quinze jours.',
        'Le recours contre un refus d’assistance judiciaire est transmis à la juridiction du second degré dans les huit jours du dépôt de la requête (art. 43).',
      ] },
      { h2: 'Et les délais d’appel, d’opposition et de cassation ?', paras: [
        'Les projets successifs ont modifié plusieurs délais de recours, et certains ont varié entre le projet et le texte final. Avant de calculer un délai, relisez l’article applicable dans la version publiée au Bulletin officiel, en tenant compte de la matière (civile, sociale, famille, commerciale) et de la date de la décision.',
        'Pour les affaires engagées avant le 24 août 2026, vérifiez aussi les dispositions transitoires.',
      ] },
    ],
    faq: [
      { q: 'Depuis quand la loi 58-25 s’applique-t-elle ?', r: 'Depuis le lundi 24 août 2026. Les dispositions transitoires précisent le sort des procédures déjà engagées.' },
      { q: 'Peut-on encore faire appel d’un jugement de 8 000 DH ?', r: 'Non, en principe : jusqu’à 10 000 DH, le tribunal de première instance statue en dernier ressort (art. 30). Le pourvoi en cassation obéit à ses propres conditions.' },
      { q: 'Faut-il changer nos modèles d’actes ?', r: 'Oui. Les numéros d’articles ont changé : toute référence à l’ancien code doit être vérifiée et mise à jour.' },
    ],
    sources: [source('sgg', 'fr'), source('adala', 'fr')],
    fonction: 'suivi',
  },

  'cheque-sans-provision': {
    nav: 'Chèque sans provision (loi 71-24)',
    titre: 'Chèque sans provision au Maroc : loi 71-24 | MalafiPro',
    description: 'Loi 71-24 : paiement qui éteint les poursuites, amende de 2 %, 30 jours pour régulariser, chèques entre proches. Ce qui a changé en 2026.',
    h1: 'Chèque sans provision : ce que change la loi 71-24',
    resume: 'Depuis 2026, payer met fin aux poursuites, l’amende passe à 2 % et les chèques entre époux et parents sortent du pénal.',
    lecture: 4,
    aRetenir: [
      'La loi n° 71-24, publiée au Bulletin officiel du 29 janvier 2026, modifie le régime pénal du chèque sans provision du Code de commerce.',
      'Le paiement ou le désistement du plaignant empêche ou éteint l’action publique, même après une condamnation définitive.',
      'L’amende est de 2 % du montant du chèque (contre 25 % minimum auparavant).',
      'Le tireur dispose de 30 jours pour régulariser après la plainte, prolongeables de 30 jours avec l’accord de la victime.',
    ],
    sections: [
      { h2: 'Pourquoi cette réforme ?', paras: [
        'Des milliers de personnes étaient poursuivies, parfois emprisonnées, pour des chèques impayés, sans que le créancier soit payé pour autant. La loi 71-24 privilégie le recouvrement : l’objectif est que le bénéficiaire récupère son argent.',
      ] },
      { h2: 'Ce qui change concrètement', puces: [
        'Pas d’arrestation immédiate après la plainte : le tireur reçoit un délai de 30 jours pour payer, prolongeable de 30 jours si la victime l’accepte.',
        'Pendant ce délai, le juge peut ordonner une surveillance judiciaire, y compris par bracelet électronique, pour éviter une fuite.',
        'Le paiement, ou le désistement du plaignant, éteint l’action publique. Une personne détenue est libérée dès le paiement et l’avis de recherche est levé.',
        'L’amende est fixée à 2 % du montant du chèque ou du découvert constaté.',
        'Les peines alternatives ne s’appliquent pas aux infractions liées au chèque.',
      ] },
      { h2: 'Les chèques entre proches', paras: [
        'Il n’y a plus d’infraction pénale lorsque le chèque oppose des époux, ou des ascendants et descendants au premier degré. La victime peut seulement saisir le juge civil pour être payée. Pour les époux, cette règle s’applique encore pendant quatre ans après la dissolution du mariage.',
      ] },
      { h2: 'Conseils pour l’avocat du bénéficiaire', puces: [
        'Conservez le certificat de refus de paiement de la banque et l’original du chèque.',
        'Notez la date de dépôt de la plainte : elle fait courir le délai de régularisation.',
        'Proposez la voie civile (injonction de payer ou action en paiement) quand la voie pénale est fermée, notamment entre proches.',
      ] },
    ],
    faq: [
      { q: 'Si le tireur paie, la plainte est-elle classée ?', r: 'Oui : le paiement ou le désistement empêche le déclenchement de l’action publique ou l’éteint, et met fin à l’exécution de la peine de prison.' },
      { q: 'Peut-on porter plainte contre son conjoint pour un chèque impayé ?', r: 'Non, plus au pénal. La loi 71-24 exclut l’infraction entre époux et entre parents et enfants au premier degré. Il reste l’action civile.' },
      { q: 'Quel est le montant de l’amende ?', r: '2 % du montant du chèque ou du découvert constaté.' },
    ],
    sources: [source('sgg', 'fr'), source('adala', 'fr')],
    fonction: 'actes',
  },

  'divorce-chiqaq': {
    nav: 'Divorce pour discorde (chiqaq)',
    titre: 'Divorce pour discorde (chiqaq) : procédure | MalafiPro',
    description: 'Divorce pour discorde (chiqaq) au Maroc : qui peut le demander, conciliation, arbitres, délai de six mois, droits de l’épouse. Articles 94 à 97 de la Moudawana.',
    h1: 'Divorce pour discorde (chiqaq) : la procédure expliquée',
    resume: 'La voie la plus utilisée au Maroc : ouverte aux deux époux, avec conciliation et jugement en six mois au plus.',
    lecture: 5,
    aRetenir: [
      'Le chiqaq est ouvert à l’époux comme à l’épouse, sans avoir à prouver une faute précise (art. 94 du Code de la famille).',
      'Le tribunal doit d’abord tenter de concilier les époux, et peut désigner deux arbitres (art. 95 et 96).',
      'Si la conciliation échoue, le tribunal constate la discorde et prononce le divorce (art. 97).',
      'Le tribunal statue dans un délai maximum de six mois à compter de la demande (art. 97).',
    ],
    sections: [
      { h2: 'Qu’est-ce que le divorce pour discorde ?', paras: [
        'Le Code de la famille (loi n° 70-03) permet à l’un des époux, ou aux deux, de demander au tribunal de régler un différend qui menace la continuité du mariage. C’est le chiqaq. Contrairement au divorce pour préjudice, le demandeur n’a pas à prouver un tort précis : il suffit que la vie commune soit devenue impossible.',
      ] },
      { h2: 'Les étapes de la procédure', puces: [
        'Dépôt de la requête au tribunal de première instance (section de la famille).',
        'Tentative de conciliation par le tribunal, avec la possibilité de désigner deux arbitres ou toute personne qualifiée.',
        'Rapport des arbitres sur les causes du différend et les responsabilités de chacun.',
        'En cas d’échec : jugement qui constate la discorde, prononce le divorce et fixe les droits dus, en tenant compte de la responsabilité de chaque époux.',
      ] },
      { h2: 'Les droits fixés par le jugement', paras: [
        'Le tribunal statue sur les droits de l’épouse et des enfants : reliquat de la dot (sadaq) éventuel, pension pendant la période de viduité (idda), don de consolation (mout’â) selon les cas, garde des enfants, pension alimentaire et logement des enfants.',
        'La responsabilité de chacun dans la discorde peut influer sur la réparation accordée.',
      ] },
      { h2: 'Points de vigilance', puces: [
        'Préparez dès le départ les pièces sur les revenus de chacun : elles servent au calcul des pensions.',
        'Le délai de six mois est un délai pour juger, pas un délai de recours : surveillez les dates d’audience.',
        'Vérifiez le délai d’appel applicable aux affaires de famille dans le Code de procédure civile en vigueur.',
      ] },
    ],
    faq: [
      { q: 'L’épouse peut-elle demander le chiqaq ?', r: 'Oui. L’article 94 ouvre cette procédure à chacun des époux ou aux deux.' },
      { q: 'Combien de temps dure la procédure ?', r: 'L’article 97 impose au tribunal de statuer dans un délai maximum de six mois à compter de l’introduction de la demande.' },
      { q: 'Faut-il prouver une faute ?', r: 'Non. Il faut montrer que le différend rend la vie commune impossible ; la responsabilité de chacun compte pour la réparation.' },
    ],
    sources: [source('adala', 'fr'), source('mahakim', 'fr')],
    fonction: 'suivi',
  },

  'pension-alimentaire': {
    nav: 'Pension alimentaire (nafaqa)',
    titre: 'Pension alimentaire (nafaqa) au Maroc | MalafiPro',
    description: 'Nafaqa au Maroc : qui la doit, ce qu’elle couvre, comment le juge la fixe, jusqu’à quel âge pour les enfants, et le délit d’abandon de famille.',
    h1: 'Pension alimentaire (nafaqa) : qui la doit et comment elle est fixée',
    resume: 'Ce que couvre la nafaqa, comment le juge l’évalue, jusqu’à quand elle est due aux enfants, et ce qui arrive en cas d’impayé.',
    lecture: 5,
    aRetenir: [
      'La nafaqa naît du mariage, de la parenté et de l’engagement (art. 187 du Code de la famille).',
      'Elle couvre l’alimentation, l’habillement, les soins, l’instruction des enfants et le logement (art. 189).',
      'Le juge l’évalue selon les revenus du débiteur, la situation du créancier et le coût de la vie (art. 190).',
      'Cesser de payer plus d’un mois sans excuse valable expose à des poursuites pour abandon de famille (art. 202).',
    ],
    sections: [
      { h2: 'Qui doit la nafaqa ?', paras: [
        'Le Code de la famille met la nafaqa à la charge de l’époux envers son épouse, des parents envers leurs enfants et des enfants envers leurs parents dans le besoin. Elle peut aussi résulter d’un engagement.',
      ] },
      { h2: 'Ce qu’elle comprend', puces: [
        'Alimentation et habillement.',
        'Soins médicaux.',
        'Instruction des enfants.',
        'Logement : pour les enfants, les frais de logement sont distincts de la pension et de la rémunération de la garde.',
      ] },
      { h2: 'Comment le juge la fixe', paras: [
        'Le tribunal tient compte des revenus du débiteur, de la situation du créancier, du coût de la vie et des usages du milieu, avec modération. Il s’appuie sur les déclarations des parties et sur les preuves produites, et peut recourir à une expertise.',
        'Pour garantir le paiement, le jugement peut ordonner un prélèvement direct sur le salaire du débiteur.',
      ] },
      { h2: 'Jusqu’à quand pour les enfants ?', puces: [
        'Jusqu’à la majorité, ou jusqu’à 25 ans pour les enfants qui poursuivent leurs études (art. 198).',
        'Pour la fille : jusqu’à ce qu’elle dispose de ressources propres ou que la nafaqa soit due par son mari.',
        'Pour l’enfant handicapé incapable de gagner sa vie : sans limite d’âge.',
      ] },
      { h2: 'En cas d’impayé', paras: [
        'La personne qui cesse de payer la pension due pendant plus d’un mois, sans excuse valable, s’expose aux sanctions de l’abandon de famille prévues par le Code pénal. Le créancier peut aussi engager l’exécution forcée du jugement.',
      ] },
    ],
    faq: [
      { q: 'La pension peut-elle être révisée ?', r: 'Oui, elle peut être augmentée ou réduite si la situation du débiteur ou du créancier change, sur demande au tribunal.' },
      { q: 'Jusqu’à quel âge un étudiant a-t-il droit à la pension ?', r: 'Jusqu’à 25 ans s’il poursuit ses études (art. 198).' },
      { q: 'Que faire si le père ne paie plus ?', r: 'Demander l’exécution forcée du jugement et, après plus d’un mois sans paiement injustifié, porter plainte pour abandon de famille.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'facturation',
  },

  'garde-enfants': {
    nav: 'Garde des enfants (hadana)',
    titre: 'Garde des enfants (hadana) au Maroc | MalafiPro',
    description: 'Hadana : à qui revient la garde, conditions, choix de l’enfant à 15 ans, logement, droit de visite. Ce que prévoit le Code de la famille marocain.',
    h1: 'Garde des enfants (hadana) : les règles du Code de la famille',
    resume: 'L’ordre de priorité, les conditions du gardien, le choix de l’enfant à 15 ans et le droit de visite.',
    lecture: 4,
    aRetenir: [
      'La garde consiste à protéger l’enfant et à veiller à son éducation, sa santé et ses intérêts (art. 163).',
      'Elle revient d’abord à la mère, puis au père, puis à la grand-mère maternelle (art. 171).',
      'Elle dure jusqu’à la majorité ; à partir de 15 ans, l’enfant choisit entre son père et sa mère (art. 166).',
      'Le parent qui n’a pas la garde a un droit de visite, organisé par accord ou par le tribunal.',
    ],
    sections: [
      { h2: 'L’intérêt de l’enfant d’abord', paras: [
        'Toutes les règles de la hadana sont guidées par l’intérêt de l’enfant. Le tribunal peut s’écarter de l’ordre légal si cet intérêt l’exige, et peut ordonner une enquête sociale.',
      ] },
      { h2: 'À qui revient la garde ?', puces: [
        'À la mère en premier lieu.',
        'Au père, si la mère ne peut ou ne veut pas l’exercer.',
        'À la grand-mère maternelle ensuite.',
        'À défaut, le tribunal choisit la personne la plus apte parmi les proches, en tenant compte de l’intérêt de l’enfant.',
      ] },
      { h2: 'Les conditions pour être gardien', puces: [
        'Être majeur.',
        'Être de bonne moralité et capable d’élever l’enfant, d’assurer sa sauvegarde et sa protection.',
        'Pour la mère qui se remarie, la garde n’est pas perdue dans les cas prévus par le Code, notamment si l’enfant a moins de sept ans ou si la séparation lui causerait un préjudice.',
      ] },
      { h2: 'Logement et frais', paras: [
        'Le logement de l’enfant gardé est une obligation distincte de la pension alimentaire et de la rémunération de la garde. Le tribunal fixe ces montants séparément.',
      ] },
      { h2: 'Le droit de visite', paras: [
        'Les parents organisent la visite par accord, consigné devant le tribunal. À défaut, le tribunal fixe la fréquence, le lieu et les modalités. Le voyage de l’enfant à l’étranger est encadré par le juge.',
      ] },
    ],
    faq: [
      { q: 'À quel âge l’enfant peut-il choisir ?', r: 'À 15 ans révolus, il choisit le parent chez qui il vivra (art. 166).' },
      { q: 'La mère perd-elle la garde si elle se remarie ?', r: 'Pas automatiquement : le Code prévoit des exceptions, notamment pour l’enfant de moins de sept ans ou lorsque la séparation lui nuirait.' },
      { q: 'Le logement est-il inclus dans la pension ?', r: 'Non : le logement de l’enfant est évalué séparément de la pension et de la rémunération de la garde.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'clients',
  },

  'licenciement-abusif': {
    nav: 'Licenciement abusif',
    titre: 'Licenciement abusif au Maroc : droits et délais | MalafiPro',
    description: 'Licenciement abusif au Maroc : procédure disciplinaire, faute grave, indemnités, plafond de 36 mois et délai de 90 jours pour agir. Code du travail.',
    h1: 'Licenciement abusif : procédure, indemnités et délai pour agir',
    resume: 'Entretien préalable, faute grave, indemnité de 1,5 mois par année plafonnée à 36 mois, et 90 jours pour saisir le tribunal.',
    lecture: 5,
    aRetenir: [
      'Un salarié en CDI ne peut être licencié sans motif valable lié à sa conduite, à sa compétence ou au fonctionnement de l’entreprise (art. 35 du Code du travail).',
      'Avant un licenciement disciplinaire, le salarié doit être entendu dans les huit jours suivant la constatation des faits (art. 62).',
      'Les dommages et intérêts pour licenciement abusif sont d’un mois et demi de salaire par année ou fraction d’année, dans la limite de 36 mois (art. 41).',
      'Le salarié dispose de 90 jours à compter de la réception de la décision pour saisir le tribunal (art. 65).',
    ],
    sections: [
      { h2: 'La procédure que l’employeur doit respecter', puces: [
        'Entretien avec le salarié, assisté s’il le souhaite d’un délégué des salariés ou d’un représentant syndical, dans les huit jours de la constatation des faits.',
        'Procès-verbal de l’entretien.',
        'Décision de licenciement remise en main propre contre reçu ou par lettre recommandée, dans les 48 heures de la décision (art. 63).',
        'Copie de la décision adressée à l’inspecteur du travail.',
      ] },
      { h2: 'La faute grave', paras: [
        'L’article 39 du Code du travail énumère des fautes graves (par exemple : vol, abus de confiance, ivresse publique, absence non justifiée de plus de quatre jours ou de huit demi-journées sur douze mois). La faute grave prive le salarié du préavis et de l’indemnité de licenciement, mais l’employeur doit toujours respecter la procédure.',
      ] },
      { h2: 'Les indemnités en cas de licenciement abusif', puces: [
        'Indemnité de préavis, si le préavis n’a pas été respecté.',
        'Indemnité de licenciement, après six mois de travail, calculée en heures de salaire par année d’ancienneté (art. 53).',
        'Dommages et intérêts : un mois et demi de salaire par année ou fraction d’année, plafonnés à 36 mois (art. 41).',
      ] },
      { h2: 'Conciliation et délai pour agir', paras: [
        'Le salarié peut d’abord recourir à la conciliation préliminaire devant l’inspecteur du travail. Un accord signé est définitif et ne peut plus être contesté en justice.',
        'Pour agir en justice, le délai est de 90 jours à compter de la réception de la décision de licenciement. Passé ce délai, l’action est irrecevable : c’est l’échéance à surveiller en priorité.',
      ] },
    ],
    faq: [
      { q: 'Quel est le délai pour contester un licenciement ?', r: '90 jours à compter de la réception de la décision de licenciement (art. 65 du Code du travail).' },
      { q: 'Combien peut-on obtenir en dommages et intérêts ?', r: 'Un mois et demi de salaire par année ou fraction d’année de travail, sans dépasser 36 mois de salaire (art. 41).' },
      { q: 'Un licenciement pour faute grave sans entretien est-il valable ?', r: 'Non : la procédure des articles 62 et 63 s’applique même en cas de faute grave ; son non-respect rend le licenciement abusif.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'alertes',
  },

  'bail-habitation': {
    nav: 'Bail d’habitation (loi 67-12)',
    titre: 'Bail d’habitation au Maroc : la loi 67-12 | MalafiPro',
    description: 'Bail d’habitation au Maroc (loi 67-12) : contrat écrit, état des lieux, dépôt de garantie, révision du loyer, mise en demeure et expulsion.',
    h1: 'Bail d’habitation : ce que prévoit la loi 67-12',
    resume: 'Contrat écrit, état des lieux, dépôt de garantie, révision du loyer et procédure en cas d’impayés.',
    lecture: 4,
    aRetenir: [
      'La loi n° 67-12 régit les baux des locaux à usage d’habitation et à usage professionnel.',
      'Le bail doit être écrit et avoir date certaine ; un état des lieux est établi à l’entrée.',
      'Le dépôt de garantie ne peut dépasser deux mois de loyer.',
      'La révision du loyer obéit à la loi 07-03 : au plus tous les trois ans, avec un plafond de hausse.',
    ],
    sections: [
      { h2: 'Le contrat', puces: [
        'Écrit, avec date certaine : identité des parties, description du logement, loyer, charges, durée.',
        'État des lieux contradictoire à l’entrée, annexé au bail ; à défaut, le logement est présumé reçu en bon état.',
        'Dépôt de garantie limité à deux mois de loyer, restitué à la sortie déduction faite des sommes dues.',
      ] },
      { h2: 'Obligations des parties', paras: [
        'Le bailleur délivre un logement en bon état et fait les grosses réparations. Le locataire paie le loyer aux échéances, use du logement en bon père de famille et fait les réparations locatives. Il ne peut sous-louer qu’avec l’accord écrit du bailleur.',
      ] },
      { h2: 'Révision du loyer', paras: [
        'Selon la loi n° 07-03, le loyer ne peut être révisé qu’une fois tous les trois ans au plus, et la hausse est plafonnée (8 % pour l’habitation, 10 % pour l’usage professionnel). À défaut d’accord, le juge fixe le nouveau loyer.',
      ] },
      { h2: 'Impayés et expulsion', paras: [
        'En cas de loyers impayés, le bailleur adresse une mise en demeure au locataire. Si le locataire ne régularise pas dans le délai, le bailleur peut demander en justice le paiement et l’expulsion. Les délais de la mise en demeure et les conditions exactes sont fixés par la loi 67-12 : relisez les articles applicables avant d’agir.',
        'Rappel : depuis le nouveau Code de procédure civile, le recouvrement des loyers et la révision du loyer ne sont plus susceptibles de pourvoi en cassation.',
      ] },
    ],
    faq: [
      { q: 'Un bail verbal est-il valable ?', r: 'La loi 67-12 exige un écrit à date certaine. Un bail non écrit expose surtout le bailleur à des difficultés de preuve.' },
      { q: 'Le bailleur peut-il augmenter le loyer chaque année ?', r: 'Non : la révision est possible au plus tous les trois ans, dans la limite du plafond légal.' },
      { q: 'Quel dépôt de garantie maximum ?', r: 'Deux mois de loyer.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'facturation',
  },

  'bail-commercial': {
    nav: 'Bail commercial (loi 49-16)',
    titre: 'Bail commercial au Maroc : la loi 49-16 | MalafiPro',
    description: 'Bail commercial (loi 49-16) : droit au renouvellement après deux ans, indemnité d’éviction, mise en demeure, cas sans indemnité. L’essentiel pour l’avocat.',
    h1: 'Bail commercial : l’essentiel de la loi 49-16',
    resume: 'Droit au renouvellement après deux ans, indemnité d’éviction, mise en demeure et cas où le bailleur ne doit rien.',
    lecture: 5,
    aRetenir: [
      'La loi n° 49-16 régit les baux des immeubles ou locaux à usage commercial, industriel ou artisanal.',
      'Le locataire acquiert le droit au renouvellement après deux ans de jouissance effective et continue (art. 4).',
      'En cas d’éviction, le bailleur doit une indemnité égale au préjudice subi, qui comprend la valeur du fonds de commerce (art. 7).',
      'L’éviction passe par une mise en demeure motivée, avec un délai qui dépend du motif.',
    ],
    sections: [
      { h2: 'Le contrat', paras: [
        'Le bail commercial est conclu par écrit, avec date certaine. Un état des lieux est établi à l’entrée. Le montant du « pas-de-porte » éventuellement versé doit être mentionné : il compte pour le droit au renouvellement.',
      ] },
      { h2: 'Le droit au renouvellement', paras: [
        'Après deux ans de jouissance effective et continue, le locataire bénéficie du droit au renouvellement (la « propriété commerciale »). Le bailleur peut refuser de renouveler, mais il doit alors payer une indemnité d’éviction, sauf dans les cas prévus par la loi.',
      ] },
      { h2: 'L’indemnité d’éviction', puces: [
        'Elle est égale au préjudice causé au locataire.',
        'Elle comprend la valeur du fonds de commerce, établie notamment à partir des déclarations fiscales des dernières années.',
        'S’y ajoutent les frais d’aménagement et de déménagement.',
      ] },
      { h2: 'Les cas d’éviction sans indemnité', puces: [
        'Loyers impayés malgré une mise en demeure restée sans effet dans le délai légal.',
        'Changement d’activité ou de destination des lieux sans accord du bailleur, ou détérioration.',
        'Perte du fonds de commerce, par exemple par fermeture prolongée.',
        'Immeuble menaçant ruine, dans les conditions de la loi.',
      ] },
      { h2: 'Procédure', paras: [
        'Le bailleur notifie une mise en demeure qui indique le motif et le délai accordé : délai court pour les impayés, plus long dans les autres cas. Si le locataire ne s’exécute pas, le bailleur saisit le tribunal. Vérifiez la juridiction compétente (tribunal de commerce ou de première instance) et les délais de la loi 49-16 avant tout acte.',
      ] },
    ],
    faq: [
      { q: 'Après combien de temps le locataire a-t-il droit au renouvellement ?', r: 'Après deux ans de jouissance effective et continue des lieux (art. 4 de la loi 49-16).' },
      { q: 'Comment se calcule l’indemnité d’éviction ?', r: 'Elle répare le préjudice, en incluant la valeur du fonds de commerce et les frais d’aménagement et de déménagement.' },
      { q: 'Le bailleur peut-il évincer sans indemnité ?', r: 'Oui, dans les cas limitativement prévus par la loi, comme les impayés après mise en demeure.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'suivi',
  },

  'prescription-civile': {
    nav: 'Prescription civile (DOC)',
    titre: 'Prescription en matière civile au Maroc (DOC) | MalafiPro',
    description: 'Prescription au Maroc : 15 ans en principe, 5 ans entre commerçants, 5 ans pour la responsabilité délictuelle, interruption. Dahir des obligations et contrats.',
    h1: 'Prescription civile : combien de temps pour agir ?',
    resume: 'Le délai de droit commun de 15 ans, les délais courts à connaître, et comment interrompre la prescription.',
    lecture: 4,
    aRetenir: [
      'En principe, les actions nées d’une obligation se prescrivent par quinze ans (art. 387 du DOC).',
      'L’action en réparation d’un délit ou quasi-délit se prescrit par cinq ans à partir de la connaissance du dommage et de son auteur, et en tout cas par vingt ans (art. 106).',
      'Entre commerçants, les obligations nées de leur commerce se prescrivent par cinq ans (art. 5 du Code de commerce).',
      'Une demande en justice ou une reconnaissance de dette interrompt la prescription.',
    ],
    sections: [
      { h2: 'Le principe : quinze ans', paras: [
        'Le Dahir des obligations et contrats (DOC) de 1913 fixe le délai de droit commun à quinze ans. Mais de nombreux délais plus courts existent, dans le DOC lui-même et dans les lois spéciales : il faut toujours vérifier s’il existe un texte particulier avant de conclure.',
      ] },
      { h2: 'Les délais courts à connaître', puces: [
        'Responsabilité délictuelle : cinq ans à compter de la connaissance du dommage et de son auteur, vingt ans au maximum (art. 106 DOC).',
        'Obligations commerciales entre commerçants : cinq ans (art. 5 du Code de commerce), sauf délai plus court.',
        'Plusieurs créances périodiques ou professionnelles ont des délais propres dans le DOC : vérifiez l’article applicable.',
        'Licenciement : 90 jours pour saisir le tribunal (art. 65 du Code du travail).',
      ] },
      { h2: 'Interrompre la prescription', puces: [
        'Une demande en justice, même devant un juge incompétent.',
        'Un acte conservatoire ou d’exécution sur les biens du débiteur.',
        'La reconnaissance du droit par le débiteur, écrite ou résultant de ses actes.',
      ] },
      { h2: 'À ne pas confondre', paras: [
        'La prescription éteint l’action ; elle doit être invoquée par la partie intéressée, le juge ne la relève pas d’office. Elle se distingue des délais de recours (appel, cassation) et des délais de forclusion, qui ne s’interrompent pas de la même façon.',
      ] },
    ],
    faq: [
      { q: 'Quel est le délai de prescription de droit commun au Maroc ?', r: 'Quinze ans, selon l’article 387 du DOC, sauf texte particulier.' },
      { q: 'Le juge peut-il soulever la prescription tout seul ?', r: 'Non : elle doit être invoquée par la partie qui en bénéficie.' },
      { q: 'Une lettre de relance interrompt-elle la prescription ?', r: 'Pas en principe. Ce sont la demande en justice, les actes d’exécution ou la reconnaissance du débiteur qui l’interrompent.' },
    ],
    sources: [source('adala', 'fr')],
    fonction: 'suivi',
  },
}
