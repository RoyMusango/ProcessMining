// Révision express : une leçon animée par chapitre (lecteur : js/express.js).
// Chaque élément affiché est un couple [HTML, phrase lue] ; une formule ($…$) a toujours sa phrase lue à part.
// Les marquages, heures et comptes viennent du simulateur : {m}, {clock}, {place:x}, {n}, {dead} dans les phrases lues.
// Les questions sont des QCM du cours (notion + rang), donc déjà contrôlés. verif/lint.mjs rejoue chaque animation.
(function () {
  const R = String.raw, C = window.COURSE;
  const L = {};

  L.pm1 = { scenes: [
    { t: 'title', h: 'Un deuxième box de vaccination ?', sub: 'Ronds, carrés, pions : la règle du jeu', say: 'Problème un. On modélise un centre de vaccination avec des ronds, des carrés et des pions.' },
    { t: 'points', h: 'Le vocabulaire', items: [
      ['<b>Rond</b> = une <b>place</b> : un lieu, un état, une condition, une ressource', 'Un rond est une place : un lieu, un état, une condition ou une ressource.'],
      ['<b>Carré</b> = une <b>transition</b> : une action, un événement', 'Un carré est une transition : une action ou un événement.'],
      ['<b>Pion</b> = ce qui occupe la place : un patient, une ressource libre', 'Un pion est ce qui occupe la place : un patient, ou une ressource libre.']] },
    { t: 'net', h: 'La règle du jeu', net: 'regle-B', steps: [
      { say: 'Un carré est jouable quand chacun de ses ronds d’entrée contient au moins un pion. Ici, e1 et e2 en ont un : t est jouable.' },
      { fire: 't', say: 'Le jouer retire un pion de chaque entrée et en dépose un dans chaque sortie. On obtient {m}.' }] },
    { t: 'net', h: 'Le total des pions peut changer', net: 'regle-D', steps: [
      { say: 'Une entrée, deux sorties.' },
      { fire: 't', say: 'Un pion pris, deux déposés : {m}. Le nombre total de pions n’est pas conservé.' }] },
    { t: 'slide', d: 'p1', n: 5, cap: 'Problème 1 · slide 5 : la règle du jeu', say: 'La règle, telle qu’elle figure sur la slide cinq du problème un.' },
    { t: 'net', h: 'Le premier plateau est infidèle', net: 'vacc-naif', steps: [
      { say: 'Le centre de vaccination : trois patients en attente.' },
      { fire: 'entrer', say: 'Un patient entre dans le box.' },
      { fire: 'entrer', say: 'Rien n’empêche un deuxième patient d’entrer : {m}. Deux patients dans un seul box : la réalité le refuse, le modèle est faux.' }] },
    { t: 'net', h: 'La place ressource box_libre', net: 'vacc-corrige', steps: [
      { say: 'On ajoute une place box libre, avec un pion. entrer la consomme.' },
      { fire: 'entrer', say: 'Après entrer : {m}. box libre est vide : entrer n’est plus jouable.' },
      { fire: 'vacciner', say: 'Le patient est vacciné.' },
      { fire: 'sortir', say: 'sortir rend le box : {m}. Un autre patient peut entrer. La règle du jeu n’a pas changé.' }] },
    { t: 'points', h: 'Qui décide du prochain coup ?', items: [
      ['Plusieurs carrés jouables : le réseau ne dit <b>pas</b> lequel sera joué', 'Quand plusieurs carrés sont jouables, le réseau ne dit pas lequel sera joué.'],
      ['Le réseau décrit <b>tous</b> les déroulements possibles', 'Il décrit l’ensemble des déroulements possibles.'],
      ['Garantir une propriété = la vérifier dans <b>tous</b> les déroulements', 'Pour garantir une propriété, il faut qu’elle soit vraie dans tous les déroulements : c’est l’objet du problème quatre.']] },
    { t: 'points', h: 'Et avec deux box ?', items: [
      ['Deux box identiques = <b>deux pions</b> dans box_libre', 'Deux box identiques : deux pions dans la place box libre, sans rien changer au dessin.'],
      ['Pions anonymes : on sait <b>combien</b> de box sont libres, pas <b>lesquels</b>', 'Les pions sont anonymes : on sait combien de box sont libres, pas lesquels.'],
      ['Le modèle ne dit rien du <b>temps</b>', 'Et le modèle ne dit rien du temps. Dire à quelles questions un modèle répond fait partie de la réponse.']] },
    { t: 'quiz', sec: 'pm1-regle', k: 1 },
    { t: 'quiz', sec: 'pm1-correction', k: 0 },
    { t: 'recap', items: [
      ['Jouable = au moins un pion dans <b>chaque</b> entrée', 'Jouable : au moins un pion dans chaque entrée.'],
      ['Jouer = −1 par entrée, +1 par sortie', 'Jouer : moins un par entrée, plus un par sortie.'],
      ['Capacité = place ressource, prise à l’entrée, rendue à la sortie', 'Une capacité : une place ressource, prise à l’entrée, rendue à la sortie.'],
      ['Plusieurs carrés jouables = un choix que le réseau ne tranche pas', 'Plusieurs carrés jouables : un choix que le réseau ne tranche pas.']] },
  ] };

  L.pm2 = { scenes: [
    { t: 'title', h: 'Expliquer le modèle à un ordinateur', sub: 'P, T, F, le marquage et deux formules', say: 'Problème deux. Décrire un réseau sans dessin, puis écrire la règle du jeu en deux formules.' },
    { t: 'formula', h: 'Un réseau sans dessin', tex: R`$$N=(P,T,F),\qquad F\subseteq(P\times T)\cup(T\times P)$$`, say: 'Un réseau, c’est trois ensembles : P, T et F.', items: [
      [R`$P$ : les places ; $T$ : les transitions`, 'P est l’ensemble des places, T celui des transitions.'],
      [R`$F$ : les flèches, chacune un <b>couple</b> (départ, arrivée)`, 'F est l’ensemble des flèches. Chaque flèche est un couple, et relie toujours une place et une transition.'],
      ['Le dessin n’ajoute <b>aucune</b> information', 'Positions, couleurs, noms parlants : le dessin n’ajoute aucune information.']] },
    { t: 'formula', h: 'La situation : le marquage', tex: R`$$m : P\to\mathbb N$$`, say: 'La situation est une fonction m, des places vers les entiers naturels.', items: [
      [R`$m(p)$ = nombre de pions dans $p$`, 'm de p donne le nombre de pions dans la place p.'],
      [R`On l’écrit en <b>vecteur</b>, dans l’ordre de $P$`, 'On l’écrit comme un vecteur, une case par place, dans l’ordre de P.'],
      [R`$[p_4,p_4]$ et $m(p_4)=2$ disent la même chose`, 'La liste p4, p4 et m de p4 égale deux disent la même chose.']] },
    { t: 'formula', h: 'Preset et postset', tex: R`$$\bullet t=\{p : (p,t)\in F\}\qquad t\bullet=\{p : (t,p)\in F\}$$`, say: 'Le preset et le postset se lisent directement dans F.', items: [
      [R`$\bullet t$ : les places d’<b>entrée</b> ; $t\bullet$ : les places de <b>sortie</b>`, 'Point t : les entrées de t. t point : ses sorties. Le point est du côté des places.'],
      [R`Centre corrigé : $\bullet\text{entrer}=\{\text{attente},\text{box\_libre}\}$`, 'Dans le centre corrigé, les entrées de entrer sont attente et box libre.']] },
    { t: 'formula', h: 'La règle du jeu en deux formules', tex: R`$$\text{activable}(t,m)\iff\forall p\in\bullet t,\ m(p)\ge 1$$$$m'(p)=m(p)-[p\in\bullet t]+[p\in t\bullet]$$`, say: 'Deux formules suffisent.', items: [
      ['Activable : chaque entrée a au moins un pion', 'Activable : chaque place d’entrée contient au moins un pion.'],
      ['Tir : une seule formule pour <b>toutes</b> les places', 'Tir : m prime de p égale m de p, moins un si p est une entrée, plus un si p est une sortie.'],
      ['Entrée <b>et</b> sortie : la place ne change pas', 'Une place à la fois entrée et sortie garde ses pions : elle conditionne le tir sans être modifiée.']] },
    { t: 'slide', d: 'p2', n: 5, cap: 'Problème 2 · slide 5 : les règles en formules', say: 'La slide cinq du problème deux pose exactement ces deux questions.' },
    { t: 'net', h: 'Les formules sur le message', net: 'message-pb2', steps: [
      { say: 'Le message du problème deux : trois places, un pion dans chacune, soit {m}.' },
      { fire: 't1', say: 'Après t1 : {m}. On le calcule place par place avec la formule unique.' },
      { say: 'Ce petit réseau est déjà non borné : une place peut grandir sans fin.' }] },
    { t: 'net', h: 'Le sas du bloc opératoire', net: 'sas', steps: [
      { say: 'Le sas : deux portes, et une place sas fermé avec un pion.' },
      { fire: 'ouvrir_1', say: 'La porte un s’ouvre et prend le pion de sas fermé : {m}.' },
      { say: 'ouvrir 2 n’est plus jouable : jamais deux portes ouvertes en même temps.' },
      { fire: 'fermer_1', say: 'fermer 1 rend le pion : {m}.' }] },
    { t: 'points', h: 'Les constructions des exercices', items: [
      ['Un objet à deux états = deux places, un pion', 'Un objet à deux états, comme une porte : deux places et un pion.'],
      ['Exclusion mutuelle = une place ressource à <b>un</b> pion', 'Une exclusion mutuelle : une place ressource à un seul pion.'],
      ['« Seulement quand X est là » = X en entrée <b>et</b> en sortie', 'Seulement quand la navette est là : la place navette est à la fois entrée et sortie de la transition.'],
      ['Deux acteurs = une transition qui a une entrée dans chaque cycle', 'Un événement qui concerne deux acteurs, le patient et le pharmacien, est une transition avec une entrée dans chacun de leurs cycles.']] },
    { t: 'quiz', sec: 'pm2-formules', k: 0 },
    { t: 'quiz', sec: 'pm2-preset', k: 1 },
    { t: 'recap', items: [
      [R`Réseau = $(P,T,F)$ + un marquage $m$`, 'Un réseau : P, T, F, plus un marquage.'],
      [R`$m$ en vecteur, dans l’ordre de $P$`, 'Le marquage s’écrit en vecteur, dans l’ordre de P.'],
      [R`$\bullet t$ et $t\bullet$ se lisent dans $F$`, 'Preset et postset se lisent dans F.'],
      [R`Tir : $m'(p)=m(p)-[p\in\bullet t]+[p\in t\bullet]$`, 'Le tir : moins un pour chaque entrée, plus un pour chaque sortie.']] },
  ] };

  L.pm3 = { scenes: [
    { t: 'title', h: 'Construire un modèle', sub: 'Choix, constructions et capacités', say: 'Problème trois. Les constructions à connaître pour traduire un énoncé en réseau.' },
    { t: 'vs', say: 'Deux stagiaires modélisent deux ambulances.', a: { h: 'Un circuit par ambulance', items: [['On sait <b>laquelle</b> est sortie', 'Un circuit par ambulance : on sait laquelle est sortie.'], ['Identité', 'Le modèle garde l’identité.']] }, b: { h: 'Deux pions, un circuit', items: [['On sait <b>combien</b> sont disponibles', 'Deux pions dans un circuit : on sait combien sont disponibles.'], ['Passe à 12 sans changer le dessin', 'Et on passe à douze ambulances sans toucher au dessin.']] } },
    { t: 'points', h: 'Le sens est dans les noms', items: [
      ['Même structure = même comportement', 'Un même réseau sans noms peut représenter des systèmes très différents.'],
      ['Toujours dire ce que représentent pions, places, transitions', 'Un modèle rendu doit toujours dire ce que représentent les pions, les places et les transitions.'],
      ['Un modèle se juge par rapport à une <b>question</b>', 'Un modèle se juge par rapport à la question qu’on lui pose.']] },
    { t: 'net', h: 'Une action qui dure, un appareil unique', net: 'sterilisation', steps: [
      { say: 'Une action qui dure devient deux transitions, lancer et terminer, avec une place en cycle entre les deux.' },
      { fire: 'lancer', say: 'lancer prend l’autoclave : {m}.' },
      { say: 'Tant que le cycle tourne, aucune autre boîte ne peut être lancée.' },
      { fire: 'terminer', say: 'terminer rend l’autoclave : {m}.' }] },
    { t: 'points', h: 'Le catalogue : séquence, ET, OU', items: [
      ['<b>Séquence</b> : transition, place, transition', 'La séquence : une transition, une place, une transition. C’est le « puis ».'],
      ['<b>ET</b> : une transition reliée à plusieurs places', 'Le ET est gouverné par les transitions : plusieurs sorties, c’est un AND split ; plusieurs entrées, un AND join.'],
      ['<b>OU</b> : une place reliée à plusieurs transitions', 'Le OU est gouverné par les places : plusieurs transitions de sortie, c’est un XOR split ; plusieurs transitions qui y déposent, un XOR join.'],
      ['On referme un ET par un ET, un OU par un OU', 'On referme toujours un ET par un ET, et un OU par un OU.']] },
    { t: 'net', h: 'Le trajet aux urgences', net: 'urgences', steps: [
      { fire: 'enregistrement', say: 'Le patient est enregistré.' },
      { fire: 'tri', say: 'Puis trié : une séquence.' },
      { fire: 'prescription', say: 'prescription dépose un pion dans chaque branche : {m}. C’est l’AND split, deux examens indépendants.' },
      { fire: 'prise_de_sang' },
      { fire: 'radio', say: 'Les deux examens sont faits.' },
      { fire: 'diagnostic', say: 'diagnostic attend les deux résultats : c’est l’AND join.' },
      { say: 'Ensuite, hospitalisation ou retour à domicile : un XOR split, refermé par la clôture, un XOR join.' }] },
    { t: 'slide', d: 'p3', n: 7, cap: 'Problème 3 · slide 7 : le trajet aux urgences', say: 'L’énoncé des urgences, slide sept du problème trois.' },
    { t: 'net', h: 'Capacité : trois lits', net: 'reveil', steps: [
      { say: 'La salle de réveil n’a que trois lits : une place lits libres à trois pions.' },
      { fire: 'entrer' }, { fire: 'entrer' },
      { fire: 'entrer', say: 'Trois patients en réveil : {m}. lits libres est vide, entrer n’est plus jouable.' },
      { say: 'm de en réveil plus m de lits libres vaut toujours trois, quel que soit le tir : c’est un invariant.' }] },
    { t: 'formula', h: 'Les arcs pondérés', tex: R`$$\text{activable}\iff\forall p\in\bullet t,\ m(p)\ge w(p,t)\qquad m'(p)=m(p)-w(p,t)+w(t,p)$$`, say: 'Quand une action prend ou dépose plusieurs pions d’un coup, on écrit un poids sur la flèche.', items: [
      [R`$w(p,t)$ : combien $t$ prend dans $p$`, 'w de p, t : combien de pions la transition prend dans p.'],
      [R`$w(t,p)$ : combien elle dépose dans $p$`, 'w de t, p : combien elle en dépose dans p.'],
      ['Sans chiffre sur la flèche, le poids vaut 1', 'Sans chiffre sur la flèche, le poids vaut un.']] },
    { t: 'net', h: 'Les poches de sang arrivent par lots', net: 'sang', steps: [
      { say: 'Le stock de poches de sang.' },
      { fire: 'livrer', say: 'Une livraison dépose tout le lot d’un coup : {m}.' }] },
    { t: 'quiz', sec: 'pm3-urgences', k: 1 },
    { t: 'quiz', sec: 'pm3-reveil', k: 0 },
    { t: 'quiz', sec: 'pm3-sang', k: 1 },
    { t: 'recap', items: [
      ['Identité = un circuit par objet ; nombre = des pions dans un circuit', 'Identité : un circuit par objet. Nombre : des pions dans un seul circuit.'],
      ['Durée = début + place « en cours » + fin', 'Une durée : un début, une place en cours, une fin.'],
      ['ET par les transitions, OU par les places', 'Le ET passe par les transitions, le OU par les places.'],
      [R`Capacité $N$ : $m(\text{en cours})+m(\text{libre})=N$`, 'Capacité N : en cours plus libre égale N, c’est l’invariant.']] },
  ] };

  L.pm4 = { scenes: [
    { t: 'title', h: 'Le graphe d’accessibilité', sub: 'Prouver plutôt que tester', say: 'Problème quatre. Le graphe d’accessibilité permet de prouver une propriété, pas seulement de la tester.' },
    { t: 'net', h: 'Deux services, un échographe, une infirmière', net: 'echo', steps: [
      { say: 'Le service A prend d’abord l’échographe, le service B d’abord l’infirmière.' },
      { fire: 'A_prend_écho' },
      { fire: 'B_prend_inf', say: 'Chacun tient une ressource et attend l’autre : {m}. Plus aucun carré n’est jouable : c’est un interblocage.' }] },
    { t: 'reach', h: 'Toutes les situations, d’un coup', net: 'echo', say: 'Le graphe d’accessibilité compte {n} situations, dont {dead} sans suite.', say2: 'L’une est la fin normale, l’autre est le blocage. Une garantie demande d’examiner toutes les situations.' },
    { t: 'points', h: 'La marche à suivre', items: [
      [R`Partir de $m_0$ ; deux listes : <b>à explorer</b>, <b>déjà vus</b>`, 'On part du marquage initial, avec deux listes : les marquages à explorer, et ceux déjà vus.'],
      ['Pour chaque marquage, tirer <b>chaque</b> transition activable', 'Pour chaque marquage à explorer, on tire chaque transition activable.'],
      ['Ajouter les marquages nouveaux ; s’arrêter quand il n’en reste plus', 'On ajoute les marquages nouveaux, jusqu’à ce que la liste à explorer soit vide.'],
      ['Sans suite = aucune flèche sortante', 'Un marquage sans suite est un sommet sans flèche sortante.']] },
    { t: 'slide', d: 'p4', n: 5, cap: 'Problème 4 · slide 5 : la marche à suivre', say: 'C’est la question de la slide cinq du problème quatre.' },
    { t: 'reach', h: 'Même ordre d’acquisition pour tous', net: 'echo-ordre', say: 'Si les deux services prennent l’échographe en premier : {n} situations, {dead} seule sans suite.', say2: 'C’est la fin normale : l’outil prouve que le blocage a disparu.' },
    { t: 'net', h: 'La limite : le réseau non borné', net: 'accueil', steps: [
      { fire: 'arrivée' }, { fire: 'arrivée' },
      { fire: 'arrivée', say: 'La salle d’attente grandit sans fin : {m}. Il y a une infinité de marquages, la marche à suivre ne s’arrête jamais.' }] },
    { t: 'reach', h: 'On borne avec une place ressource', net: 'accueil-borne', say: 'Avec une place de chaises libres, le réseau est borné : {n} situations.', say2: 'Signe d’un réseau non borné : un marquage qui contient strictement un marquage précédent du même chemin.' },
    { t: 'reach', h: 'Le centre de vaccination corrigé', net: 'vacc-corrige', say: 'Le centre corrigé : {n} marquages accessibles, {dead} sans suite.', say2: 'Aucun n’a deux pions dans dans box : c’est ainsi qu’on lit qu’il n’y a jamais deux personnes dans le box.' },
    { t: 'quiz', sec: 'pm4-marche', k: 1 },
    { t: 'quiz', sec: 'pm4-limite', k: 1 },
    { t: 'quiz', sec: 'pm4-echo', k: 2 },
    { t: 'recap', items: [
      ['Sommets = marquages accessibles ; flèches = tirs', 'Les sommets sont les marquages accessibles, les flèches sont les tirs.'],
      ['Ressources prises dans l’ordre inverse = interblocage possible', 'Deux ressources prises dans l’ordre inverse : interblocage possible.'],
      ['Même ordre pour tous = plus de blocage, prouvé par le graphe', 'Le même ordre pour tous supprime le blocage, et le graphe le prouve.'],
      ['Non borné = graphe infini ; on borne par une place ressource', 'Non borné : graphe infini. On borne avec une place ressource.']] },
  ] };

  L.pm5 = { scenes: [
    { t: 'title', h: 'Des jetons qui portent une valeur', sub: 'Types, variables, liaisons et gardes', say: 'Problème cinq. Les réseaux colorés : des jetons qui portent une valeur.' },
    { t: 'points', h: 'Pourquoi la couleur ?', items: [
      ['Jetons identiques : on sait <b>combien</b>, pas <b>qui</b> ni <b>quoi</b>', 'Avec des jetons identiques, on sait combien de tubes, pas à quel patient ils appartiennent ni quelle analyse ils demandent.'],
      ['Sans couleur : une copie du réseau par patient', 'Sans couleur, il faudrait recopier le réseau pour chaque patient.'],
      ['La solution : un jeton qui porte une valeur', 'La solution : un jeton qui porte une valeur.']] },
    { t: 'points', h: 'Le vocabulaire', items: [
      ['<b>Type</b> de place : string, int, unit, énumération, produit', 'Chaque place a un type : chaîne, entier, unit, énumération ou produit.'],
      ['Marquage d’une place = <b>multiensemble</b> de valeurs', 'Le marquage d’une place est un multiensemble : une même valeur peut y figurer plusieurs fois.'],
      ['<b>Inscription</b> d’arc = expression avec des variables', 'Une inscription d’arc est une expression avec des variables.'],
      ['<b>Liaison</b> = une valeur par variable, la même sur tous les arcs', 'Une liaison donne une valeur à chaque variable, la même sur tous les arcs de la transition.'],
      ['<b>Garde</b> = condition entre crochets', 'Une garde est une condition entre crochets : la liaison n’est tirable que si elle est vraie.']] },
    { t: 'cpn', h: 'La garde aiguille selon la donnée', net: 'pediatre', steps: [
      { say: 'Chaque patient porte son nom et son âge. Deux gardes complémentaires : moins de seize ans, ou seize ans et plus.' },
      { fire: 'vers_pédiatre', b: { p: 'ben' }, say: 'Ben a huit ans : seule la liaison vers le pédiatre rend sa garde vraie. Chez le pédiatre : {place:chez_pédiatre}.' }] },
    { t: 'cpn', h: 'Le laboratoire coloré', net: 'labo', steps: [
      { say: 'Chaque tube porte un couple : patient, analyse. Les gardes envoient chaque tube au bon automate.' },
      { fire: 'analyser_hémato', b: { p: 'ana' } },
      { fire: 'analyser_bio', b: { p: 'ana' }, say: 'Les deux résultats d’Ana sont prêts : {place:résultats}.' },
      { fire: 'consulter', b: { p: 'ana' }, say: 'consulter exige les deux résultats du même patient, grâce à la même variable p sur les deux jetons. Dossier complet : {place:dossier_complet}.' }] },
    { t: 'slide', d: 'p5', n: 4, cap: 'Problème 5 · slide 4 : le laboratoire coloré', say: 'Le laboratoire coloré, slide quatre du problème cinq.' },
    { t: 'points', h: 'Une lettre change tout', items: [
      ['Même variable = même valeur : « du même patient »', 'La même variable sur deux jetons impose la même valeur : du même patient.'],
      ['Deux variables <i>p</i>, <i>q</i> : la contrainte disparaît', 'Avec deux variables, p et q, la contrainte disparaît : on peut mélanger les patients.'],
      ['Une quantité = <b>un</b> jeton qui porte un nombre', 'Une quantité, comme un stock, se met dans un seul jeton qui porte un nombre : une garde le teste, l’arc de sortie le met à jour.']] },
    { t: 'points', h: 'La couleur rend le modèle compact', items: [
      ['Un réseau coloré se <b>déplie</b> : une place par couple (place, valeur)', 'Un réseau coloré se déplie en réseau sans couleur, avec une place par couple place, valeur.'],
      ['Même comportement, beaucoup plus court', 'Même comportement, mais beaucoup plus court à écrire : la couleur est une notation compacte, pas plus puissante.'],
      ['3 ou 100 patients : même réseau, autre marquage', 'Trois ou cent patients : même réseau, seul le marquage change.']] },
    { t: 'quiz', sec: 'pm5-valeur', k: 0 },
    { t: 'quiz', sec: 'pm5-garde', k: 1 },
    { t: 'quiz', sec: 'pm5-variable', k: 0 },
    { t: 'recap', items: [
      ['Jeton coloré = jeton qui porte une valeur du type de sa place', 'Un jeton coloré porte une valeur du type de sa place.'],
      ['Liaison : une valeur par variable, la même partout', 'Une liaison : une valeur par variable, la même sur tous les arcs.'],
      ['Garde : condition qui aiguille selon la donnée', 'Une garde aiguille selon la donnée.'],
      ['Couleur = compacité, pas plus de puissance', 'La couleur apporte la compacité, pas plus de puissance.']] },
  ] };

  L.pm6 = { scenes: [
    { t: 'title', h: 'Combien de temps attend le patient ?', sub: 'Horloge, horodatage et délais', say: 'Problème six. Ajouter le temps : horloge, horodatage et délais.' },
    { t: 'points', h: 'Ce que le réseau sans temps ne dit pas', items: [
      ['Il dit l’<b>ordre</b> possible, pas l’<b>heure</b>', 'Le réseau sans temps dit dans quel ordre les choses peuvent arriver, pas à quelle heure.'],
      ['Il faut des instants dans les jetons et des durées sur les arcs', 'Pour répondre à quelle heure et combien de temps, il faut des instants dans les jetons et des durées sur les arcs.']] },
    { t: 'points', h: 'Trois notions', items: [
      ['<b>Horloge globale</b> : une seule, part de 0', 'L’horloge globale : une seule pour tout le modèle, elle part de zéro.'],
      [R`<b>Horodatage</b> $x@t$ : pas consommable avant $t$`, 'L’horodatage : x arobase t, un jeton qui ne peut pas être consommé avant l’instant t.'],
      [R`<b>Délai</b> $@{+}d$ sur un arc de sortie : une durée`, 'Le délai : arobase plus d sur un arc de sortie représente une durée d.'],
      ['Un tir est <b>instantané</b>', 'Un tir, lui, ne prend pas de temps.']] },
    { t: 'cpn', h: 'Le scanner du matin', net: 'scanner', base: 480, steps: [
      { say: 'Trois patients : Ana, Ben et Cléo, arrivés à cinq minutes d’intervalle. Un seul scanner, un examen de vingt minutes.' },
      { fire: 'commencer', b: { p: 'ana' }, say: 'À {clock}, Ana commence son examen.' },
      { fire: 'terminer', b: { p: 'ana' }, say: 'Rien d’autre n’est tirable : l’horloge saute au prochain moment d’activation. Ana sort à {clock}.' },
      { fire: 'commencer', b: { p: 'ben' }, say: 'Ben et Cléo attendent tous les deux : à instant égal, le choix est non déterministe. Ici, Ben commence à {clock}.' },
      { fire: 'terminer', b: { p: 'ben' } },
      { fire: 'commencer', b: { p: 'cleo' } },
      { fire: 'terminer', b: { p: 'cleo' }, say: 'Cléo, la dernière, sort à {clock}.' }] },
    { t: 'points', h: 'Le moment d’activation', items: [
      ['Moment d’activation = <b>max</b> des horodatages consommés', 'Le moment d’activation d’une liaison est le plus grand horodatage des jetons qu’elle consomme.'],
      ['Rien de tirable : l’horloge <b>saute</b> au prochain', 'Si rien n’est tirable, l’horloge saute au plus petit moment d’activation à venir.'],
      ['À instant égal : choix au hasard ; un ordre se modélise (numéro + garde)', 'À instant égal, le choix se fait au hasard. Pour imposer l’ordre d’arrivée, on le modélise : un numéro et une garde.']] },
    { t: 'slide', d: 'p6', n: 4, cap: 'Problème 6 · slide 4 : le scanner temporisé', say: 'Le scanner temporisé, slide quatre du problème six.' },
    { t: 'cpn', h: 'Un deuxième scanner ?', net: 'scanner-2', base: 480, steps: [
      { say: 'Un deuxième jeton dans scanner libre suffit.' },
      { fire: 'commencer', b: { p: 'ana' } },
      { fire: 'commencer', b: { p: 'ben' }, say: 'Ben n’attend plus : il commence dès son arrivée, à {clock}.' },
      { fire: 'terminer', b: { p: 'ana' }, say: 'Ana sort à {clock}.' },
      { fire: 'commencer', b: { p: 'cleo' } },
      { fire: 'terminer', b: { p: 'ben' }, say: 'Ben sort à {clock}.' },
      { fire: 'terminer', b: { p: 'cleo' }, say: 'Cléo sort à {clock}. Le modèle temporisé permet de tester une décision avant de la prendre.' }] },
    { t: 'points', h: 'Délai = durée minimale', items: [
      ['L’horodatage donne l’instant le plus <b>tôt</b> où un jeton peut servir', 'L’horodatage donne l’instant le plus tôt où un jeton peut servir, pas l’instant où il sert.'],
      ['L’attente se <b>déduit</b>, elle ne se modélise pas', 'L’attente se déduit du modèle, elle ne se modélise pas.'],
      ['La durée peut dépendre de la valeur du jeton', 'La durée peut dépendre de la valeur du jeton : une fonction évite une transition par cas.'],
      ['Journaux horodatés → mesurer ; modèle temporisé → décider', 'Les journaux horodatés permettent de mesurer ; le modèle temporisé, de décider.']] },
    { t: 'quiz', sec: 'pm6-activation', k: 0 },
    { t: 'quiz', sec: 'pm6-activation', k: 1 },
    { t: 'quiz', sec: 'pm6-delai', k: 0 },
    { t: 'recap', items: [
      ['Horloge globale, horodatage, délai', 'Trois ingrédients : horloge globale, horodatage, délai.'],
      ['Activation = max des horodatages consommés', 'Le moment d’activation : le maximum des horodatages consommés.'],
      ['Rien de tirable : l’horloge saute', 'Rien de tirable : l’horloge saute au prochain moment d’activation.'],
      ['Une ressource de plus = un jeton de plus', 'Une ressource de plus : un jeton de plus.']] },
  ] };

  L.pmr = { scenes: [
    { t: 'title', h: 'Guide de routage', sub: 'ET, OU, pièges et ressources', say: 'Le mémento de routage : les ET, les OU, les deux pièges et la place ressource.' },
    { t: 'points', h: 'La règle d’or', items: [
      ['<b>ET</b> : plusieurs flèches sur une <b>transition</b>', 'Le ET est gouverné par les transitions : plusieurs flèches sur une transition.'],
      ['<b>OU</b> : plusieurs flèches sur une <b>place</b>', 'Le OU est gouverné par les places : plusieurs flèches sur une place.'],
      ['<b>Split</b> = ça se sépare ; <b>join</b> = ça se rejoint', 'Split : ça se sépare. Join : ça se rejoint.']] },
    { t: 'net', h: 'AND-split : tous les jetons partent', net: 'motif-and-split', steps: [
      { fire: 't_split', say: 'Une transition, plusieurs sorties : un jeton dans chaque branche, {m}. Les branches avancent indépendamment.' }] },
    { t: 'net', h: 'XOR-split : un seul l’emporte', net: 'motif-xor-split', steps: [
      { say: 'Une place, un seul jeton, deux transitions.' },
      { fire: 't_choixA', say: 'Une seule l’emporte : {m}. t choix B n’est plus jouable. Le XOR split est la source du non-déterminisme.' }] },
    { t: 'net', h: 'Piège 1 : XOR-split refermé par un AND-join', net: 'piege1', steps: [
      { fire: 'choisir_a', say: 'Le choix n’a produit qu’une branche : {m}.' },
      { say: 'réunir attend pa et pb : il ne sera jamais jouable. Blocage définitif.' }] },
    { t: 'reach', h: 'Le symptôme dans le graphe', net: 'piege1', say: '{n} situations, {dead} sans suite.', say2: 'Aucune n’est la fin attendue : des marquages sans suite qui ne sont pas la fin signalent le piège. Un XOR split se referme par un XOR join.' },
    { t: 'net', h: 'Piège 2 : AND-split refermé par un XOR-join', net: 'piege2', steps: [
      { fire: 'séparer' }, { fire: 'a' },
      { fire: 'b', say: 'Les deux branches déposent dans la même place : {m}. suite sera jouée deux fois.' },
      { say: 'Un AND split se referme par un AND join.' }] },
    { t: 'slide', d: 'guide', n: 2, cap: 'Guide de routage · page 2 : les deux pièges', say: 'Les deux pièges, page deux du guide de routage.' },
    { t: 'points', h: 'De la phrase au motif', items: [
      ['« puis » → séquence', 'Puis : une séquence.'],
      ['« sans ordre imposé » → AND-split', 'Sans ordre imposé : un AND split.'],
      ['« dès que les deux » → AND-join', 'Dès que les deux : un AND join.'],
      ['« soit… soit » → XOR-split', 'Soit, soit : un XOR split.'],
      ['« dans les deux cas » → XOR-join', 'Dans les deux cas : un XOR join.'],
      ['« un seul à la fois » → place ressource', 'Un seul à la fois : une place ressource, et son invariant en cours plus libre égale N.']] },
    { t: 'quiz', sec: 'pmr-arbre', k: 0 },
    { t: 'quiz', sec: 'pmr-arbre', k: 1 },
    { t: 'quiz', sec: 'pmr-piege2', k: 1 },
    { t: 'recap', items: [
      ['ET par les transitions, OU par les places', 'ET par les transitions, OU par les places.'],
      ['XOR-split + AND-join = blocage', 'Un choix refermé par une synchronisation : blocage.'],
      ['AND-split + XOR-join = dédoublement', 'Un parallélisme refermé par une fusion simple : dédoublement.'],
      ['Toujours finir en jouant le réseau', 'Et toujours finir en jouant le réseau, branche par branche.']] },
  ] };

  // Séances d'exercices : une scène par exercice (son résumé, lu tel quel), puis sa première question
  for (const ch of C.chapters.filter(c => c.id.startsWith('pmx'))) {
    const scenes = [{ t: 'title', h: ch.title, sub: 'Les exercices en bref', say: `${ch.short || ch.title}. L’essentiel de chaque exercice, en une phrase.` }];
    for (const id of ch.sections) {
      const s = C.sections[id];
      scenes.push({ t: 'points', h: s.title, items: [[s.summary, window.EXPRESS ? window.EXPRESS.plain(s.summary) : s.summary]] });
      if (C.quiz.some(q => q.sec === id)) scenes.push({ t: 'quiz', sec: id, k: 0 });
    }
    L[ch.id] = { scenes, auto: true };
  }

  for (const [id, l] of Object.entries(L)) { const ch = C.chapter(id); l.title = ch.title; l.kicker = ch.short; l.ch = id; }
  C.lessons = L;
})();
