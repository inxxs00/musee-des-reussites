/* Contenu du musée. Modifier ici, pas dans app.js.
   Règle : chaque œuvre réelle a au moins une source vérifiée.
   Les œuvres de l'aile du futur sont de la fiction (fiction: true). */
window.MUSEE = {
  salles: [
    { id: "sante", nom: "Santé", couleur: "sante", icone: "coeur",
      intro: "Des vaccins nouveaux et des outils pour réparer l'ADN. Vingt ans qui ont changé la médecine." },
    { id: "climat", nom: "Climat et nature", couleur: "climat", icone: "feuille",
      intro: "Des accords entre presque tous les pays, et une énergie propre devenue bon marché." },
    { id: "espace", nom: "Espace", couleur: "espace", icone: "planete",
      intro: "Une comète, Mars, un trou noir, des ondes venues du fond de l'Univers." },
    { id: "numerique", nom: "Numérique", couleur: "numerique", icone: "puce",
      intro: "Des machines qui apprennent, des données mieux protégées, et une humanité en grande partie connectée." },
    { id: "societe", nom: "Société", couleur: "societe", icone: "mains",
      intro: "Des droits nouveaux, des objectifs communs et des voix qui comptent." }
  ],

  /* Collections thématiques, en dehors des cinq salles */
  collections: [
    { id: "insolite", nom: "Collection insolite", couleur: "insolite", icone: "ruban",
      intro: "Hasards heureux, savants un peu fous et aventures humaines : des réussites qu'on n'attendait pas." }
  ],

  /* Exposition éphémère : les vingt Nuits de l'Info (source : nuitdelinfo.com) */
  ephemere: {
    fin: "2026-12-04T08:01:00+01:00",
    source: { nom: "La Nuit de l'Info, site officiel", url: "https://www.nuitdelinfo.com/" },
    nuits: [
      { annee: 2007, theme: "Le défi d'une nuit, un projet de folie, votre seul ennui : le lever du soleil", participants: 202, equipes: 23 },
      { annee: 2008, theme: "Nuit « sociable », communicante et innovante !", participants: 231, equipes: 33 },
      { annee: 2009, theme: "Réseau social de récupération et valorisation des déchets informatiques", participants: 584, equipes: 79 },
      { annee: 2010, theme: "L'organisation du covoiturage au sein d'une communauté universitaire", participants: 1012, equipes: 115 },
      { annee: 2011, theme: "Réseau social, quand tu t'offres à nous !", participants: 1361, equipes: 144 },
      { annee: 2012, theme: "Promotion et valorisation du patrimoine culturel français", participants: 2113, equipes: 203 },
      { annee: 2013, theme: "Y-commerce, le commerce pour vous et par vous", participants: 2853, equipes: 294 },
      { annee: 2014, theme: "La Nuit au service de l'humanité", participants: 2913, equipes: 337 },
      { annee: 2015, theme: "Urgences et réseaux sociaux", participants: 2847, equipes: 366 },
      { annee: 2016, theme: "Venir en aide aux réfugiés", participants: 3064, equipes: 392 },
      { annee: 2017, theme: "En route pour la fête !", participants: 3325, equipes: 462 },
      { annee: 2018, theme: "L'assistance numérique d'un explorateur en conditions extrêmes", participants: 4027, equipes: 554 },
      { annee: 2019, theme: "Augmenter le pouvoir d'agir des étudiant·e·s en situation de précarité", participants: 4185, equipes: 528 },
      { annee: 2020, theme: "Suivre l'activité des surfeurs et l'exposition à leur milieu", participants: 1352, equipes: 232 },
      { annee: 2021, theme: "L'informatique à l'aide de l'histoire des sauvetages en mer", participants: 3546, equipes: 527 },
      { annee: 2022, theme: "SexInfo, la prévention par le jeu", participants: 4615, equipes: 695 },
      { annee: 2023, theme: "Faire face au changement climatique : le vrai du faux", participants: 5578, equipes: 806 },
      { annee: 2024, theme: "Et si l'océan était un corps humain ?", participants: 6027, equipes: 904 },
      { annee: 2025, theme: "Le village numérique résistant : comment les établissements scolaires peuvent tenir tête aux Big Tech ?", participants: 6635, equipes: 989 },
      { annee: 2026, theme: "La 20e édition : le musée des réussites de l'Humanité. Ce musée en est une réponse.", participants: null, equipes: null }
    ]
  },

  oeuvres: [
    /* ---------- COLLECTION INSOLITE ---------- */
    { id: "graphene", salle: "insolite", annee: 2010, date: "5 octobre 2010", icone: "ruban",
      titre: "Du ruban adhésif au prix Nobel",
      texte: "Andre Geim et Konstantin Novoselov arrachent de fines couches de graphite avec du simple ruban adhésif. Ils obtiennent le graphène : une seule couche d'atomes de carbone, très fine et très solide. Le 5 octobre 2010, ils reçoivent le prix Nobel de physique. Dix ans plus tôt, Andre Geim avait reçu un Ig Nobel, le prix des recherches qui font d'abord rire puis réfléchir, pour avoir fait léviter une grenouille avec un aimant.",
      simple: "Deux chercheurs utilisent du ruban adhésif. Ils obtiennent une matière très fine et très solide. Ils gagnent le prix Nobel en 2010. L'un d'eux avait aussi fait voler une grenouille avec un aimant.",
      sources: [
        { nom: "Fondation Nobel, prix de physique 2010", url: "https://www.nobelprize.org/prizes/physics/2010/summary/" },
        { nom: "Improbable Research, lauréats des Ig Nobel", url: "https://improbable.com/ig/winners/" }
      ] },
    { id: "foldit", salle: "insolite", annee: 2011, date: "Septembre 2011", icone: "proteine",
      titre: "Des joueurs de jeu vidéo résolvent une énigme scientifique",
      texte: "Dans le jeu en ligne Foldit, on plie des protéines comme un puzzle. En 2011, des joueurs trouvent la forme d'une protéine d'un virus de singe proche de celui du sida, que les chercheurs n'arrivaient pas à déterminer. L'article scientifique publié en septembre 2011 cite les équipes de joueurs parmi ses auteurs.",
      simple: "Des joueurs d'un jeu vidéo résolvent un problème de science. Les chercheurs n'y arrivaient pas. Les joueurs sont cités dans l'article scientifique.",
      sources: [
        { nom: "Nature Structural & Molecular Biology, 2011", url: "https://www.nature.com/articles/nsmb.2119" }
      ] },
    { id: "steak-cultive", salle: "insolite", annee: 2013, date: "5 août 2013", icone: "burger",
      titre: "Le premier steak haché cultivé en laboratoire",
      texte: "Le 5 août 2013 à Londres, des goûteurs mangent le premier steak haché fabriqué à partir de cellules de vache cultivées en laboratoire, sans abattre d'animal. Il a été créé par l'équipe du professeur Mark Post, de l'université de Maastricht. Il a coûté 215 000 livres sterling.",
      simple: "En 2013, des personnes goûtent un steak fait en laboratoire. On n'a pas tué de vache pour le faire.",
      sources: [
        { nom: "BBC News, 5 août 2013", url: "https://www.bbc.com/news/science-environment-23576143" }
      ] },
    { id: "pluton", salle: "insolite", annee: 2015, date: "14 juillet 2015", icone: "coeur",
      titre: "Un cœur sur Pluton",
      texte: "Partie en janvier 2006, la sonde New Horizons de la NASA passe près de Pluton le 14 juillet 2015, après plus de neuf ans de voyage. C'est la première fois qu'un engin explore Pluton de près. Ses photos révèlent une grande région claire en forme de cœur.",
      simple: "Une sonde voyage neuf ans jusqu'à Pluton. Elle découvre une grande tache en forme de cœur.",
      sources: [
        { nom: "NASA, mission New Horizons", url: "https://science.nasa.gov/mission/new-horizons/" },
        { nom: "NASA, Pluton", url: "https://science.nasa.gov/dwarf-planets/pluto/" }
      ] },
    { id: "tham-luang", salle: "insolite", annee: 2018, date: "10 juillet 2018", icone: "grotte",
      titre: "Le sauvetage de la grotte de Tham Luang",
      texte: "Le 23 juin 2018, en Thaïlande, douze jeunes footballeurs et leur entraîneur sont bloqués dans une grotte inondée. Des plongeurs et des volontaires venus de nombreux pays unissent leurs forces. Le 10 juillet, les treize sont sortis vivants. Un plongeur volontaire, Saman Gunan, a perdu la vie pendant l'opération.",
      simple: "Treize personnes sont bloquées dans une grotte pleine d'eau. Des plongeurs du monde entier les sauvent tous.",
      sources: [
        { nom: "BBC News, juillet 2018", url: "https://www.bbc.com/news/world-asia-44791998" }
      ] },
    { id: "ingenuity", salle: "insolite", annee: 2021, date: "19 avril 2021", icone: "helico",
      titre: "Un hélicoptère vole sur Mars",
      texte: "Le 19 avril 2021, le petit hélicoptère Ingenuity de la NASA décolle sur Mars. C'est le premier vol motorisé et contrôlé sur une autre planète. Prévu pour quelques vols d'essai, il en réalise finalement 72.",
      simple: "Un petit hélicoptère vole sur Mars en 2021. C'est une première. Il vole 72 fois.",
      sources: [
        { nom: "NASA, 19 avril 2021", url: "https://www.nasa.gov/news-release/nasas-ingenuity-mars-helicopter-succeeds-in-historic-first-flight/" },
        { nom: "NASA, hélicoptère Ingenuity", url: "https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/" }
      ] },

    /* ---------- SANTÉ ---------- */
    { id: "vaccin-hpv", salle: "sante", annee: 2006, date: "8 juin 2006", icone: "seringue",
      titre: "Premier vaccin contre le papillomavirus",
      texte: "Le 8 juin 2006, l'agence américaine du médicament (FDA) autorise le Gardasil. C'est le premier vaccin contre les papillomavirus humains (HPV). Ces virus causent la plupart des cancers du col de l'utérus. Pour la première fois, on peut prévenir un cancer par un vaccin dès l'adolescence.",
      simple: "En 2006, un nouveau vaccin arrive. Il protège contre un virus. Ce virus peut donner un cancer. Le vaccin aide à éviter ce cancer.",
      sources: [
        { nom: "Guttmacher Institute, juin 2006", url: "https://www.guttmacher.org/article/2006/06/cervical-cancer-vaccine-approved-fda" },
        { nom: "National Cancer Institute, Gardasil et Cervarix", url: "https://techtransfer.cancer.gov/about/success-stories/gardasilcervarix" }
      ] },
    { id: "crispr", salle: "sante", annee: 2012, date: "2012", icone: "adn",
      titre: "CRISPR-Cas9, les ciseaux génétiques",
      texte: "En 2012, Emmanuelle Charpentier et Jennifer Doudna décrivent un outil capable de couper l'ADN à un endroit précis. On peut ainsi modifier un gène de façon simple et rapide. Elles reçoivent le prix Nobel de chimie en 2020.",
      simple: "En 2012, deux chercheuses trouvent un outil. Il coupe l'ADN au bon endroit. L'ADN, c'est le mode d'emploi de notre corps. Elles gagnent le prix Nobel en 2020.",
      sources: [
        { nom: "Prix Nobel de chimie 2020, communiqué", url: "https://www.nobelprize.org/prizes/chemistry/2020/press-release/" }
      ] },
    { id: "vaccin-ebola", salle: "sante", annee: 2019, date: "novembre 2019", icone: "bouclier",
      titre: "Premier vaccin contre Ebola",
      texte: "En novembre 2019, l'Union européenne autorise Ervebo, le premier vaccin contre le virus Ebola. Les États-Unis suivent en décembre 2019. Ce vaccin avait déjà été utilisé pendant les épidémies en Afrique de l'Ouest et en République démocratique du Congo.",
      simple: "Ebola est une maladie très grave. En 2019, un vaccin contre Ebola est autorisé en Europe. Il protège les personnes en danger.",
      sources: [
        { nom: "Agence européenne du médicament, vaccins Ebola 2014 à 2019 (PDF)", url: "https://www.ema.europa.eu/en/documents/leaflet/ebola-vaccine-development-2014-2019_en.pdf" },
        { nom: "Institut Paul-Ehrlich, novembre 2019", url: "https://www.pei.de/EN/newsroom/hp-news/2019/191113-first-ebola-vaccine-authorised.html" },
        { nom: "Scientific American, autorisation FDA", url: "https://www.scientificamerican.com/article/fda-approves-an-ebola-vaccine-for-the-first-time/" }
      ] },
    { id: "arn-messager", salle: "sante", annee: 2020, date: "fin 2020", icone: "seringue",
      titre: "Les vaccins à ARN messager",
      texte: "Fin 2020, les premiers vaccins à ARN messager contre la Covid-19 sont autorisés, moins d'un an après l'apparition du virus. Ils reposent sur les travaux de Katalin Karikó et Drew Weissman, qui ont rendu l'ARN messager utilisable comme médicament. Les deux chercheurs reçoivent le prix Nobel de médecine en 2023.",
      simple: "Pendant le Covid, des vaccins d'un nouveau type sont créés très vite. Ils utilisent l'ARN messager. Deux chercheurs gagnent le prix Nobel pour cette idée.",
      sources: [
        { nom: "Prix Nobel de médecine 2023, communiqué", url: "https://www.nobelprize.org/prizes/medicine/2023/press-release/" }
      ] },
    { id: "vaccin-paludisme", salle: "sante", annee: 2021, date: "6 octobre 2021", icone: "moustique",
      titre: "Premier vaccin contre le paludisme",
      texte: "Le 6 octobre 2021, l'Organisation mondiale de la santé recommande le vaccin RTS,S pour les enfants qui vivent dans les zones à risque, d'abord en Afrique subsaharienne. C'est le premier vaccin recommandé contre le paludisme, une maladie transmise par les moustiques.",
      simple: "Le paludisme est une maladie donnée par des moustiques. Elle touche beaucoup d'enfants. En 2021, l'OMS recommande un premier vaccin pour les protéger.",
      sources: [
        { nom: "OMS, 6 octobre 2021", url: "https://www.who.int/news/item/06-10-2021-who-recommends-groundbreaking-malaria-vaccine-for-children-at-risk" }
      ] },
    { id: "casgevy", salle: "sante", annee: 2023, date: "novembre 2023", icone: "adn",
      titre: "Premier traitement fondé sur CRISPR",
      texte: "En novembre 2023, l'agence du médicament du Royaume-Uni (MHRA) autorise Casgevy. C'est le premier traitement au monde qui utilise les ciseaux génétiques CRISPR. Il vise à guérir la drépanocytose et la bêta-thalassémie, deux maladies héréditaires du sang.",
      simple: "En 2023, un traitement utilise les ciseaux génétiques pour la première fois. Il soigne des maladies du sang qu'on reçoit de ses parents.",
      sources: [
        { nom: "Gouvernement britannique (MHRA), novembre 2023", url: "https://www.gov.uk/government/news/mhra-authorises-world-first-gene-therapy-that-aims-to-cure-sickle-cell-disease-and-transfusion-dependent-thalassemia" }
      ] },

    /* ---------- CLIMAT ---------- */
    { id: "kigali", salle: "climat", annee: 2016, date: "15 octobre 2016", icone: "flocon",
      titre: "L'amendement de Kigali",
      texte: "Le 15 octobre 2016, à Kigali (Rwanda), les pays du Protocole de Montréal s'engagent à réduire les HFC. Ces gaz des frigos et des climatiseurs réchauffent fortement le climat. Selon l'Organisation météorologique mondiale, cet accord peut éviter jusqu'à 0,5 °C de réchauffement d'ici 2100.",
      simple: "Les frigos utilisaient des gaz qui réchauffent la planète. En 2016, les pays décident de les remplacer petit à petit.",
      sources: [
        { nom: "CCNUCC, octobre 2016", url: "https://unfccc.int/news/countries-agree-to-curb-powerful-greenhouse-gases-in-largest-climate-breakthrough-since-paris" },
        { nom: "Organisation météorologique mondiale, janvier 2023", url: "https://wmo.int/news/media-centre/ozone-layer-recovery-track-helping-avoid-global-warming-05degc" }
      ] },
    { id: "accord-paris", salle: "climat", annee: 2015, date: "12 décembre 2015", icone: "globe",
      titre: "L'Accord de Paris",
      texte: "Le 12 décembre 2015, à la COP21 de Paris, 195 pays adoptent un accord sur le climat. Objectif : garder le réchauffement nettement en dessous de 2 °C, et viser 1,5 °C. C'est le premier accord climatique qui engage presque tous les pays du monde.",
      simple: "En 2015, presque tous les pays signent un accord à Paris. Ils promettent de limiter le réchauffement de la planète.",
      sources: [
        { nom: "CCNUCC, qu'est-ce que l'Accord de Paris ?", url: "https://www.unfccc.int/fr/process-and-meetings/l-accord-de-paris/qu-est-ce-que-l-accord-de-paris" },
        { nom: "Vie publique", url: "https://www.vie-publique.fr/fiches/274839-quest-ce-que-laccord-de-paris-sur-le-climat" }
      ] },
    { id: "solaire", salle: "climat", annee: 2019, date: "2010 à 2019", icone: "soleil",
      titre: "Le solaire devient bon marché",
      texte: "Entre 2010 et 2019, le coût de l'électricité produite par les grandes centrales solaires a baissé de 82 %, selon l'Agence internationale pour les énergies renouvelables (IRENA). Le solaire est devenu dans beaucoup de pays une des façons les moins chères de produire de l'électricité.",
      simple: "Les panneaux solaires coûtaient cher. En dix ans, leur électricité est devenue beaucoup moins chère.",
      sources: [
        { nom: "IRENA, coûts de production 2019 (PDF)", url: "https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2020/Jun/IRENA_Costs_2019_EN.pdf" },
        { nom: "pv magazine, juin 2020", url: "https://www.pv-magazine.com/2020/06/03/Solar-Costs-Have-Fallen-82-Since-2010/" }
      ] },
    { id: "biodiversite", salle: "climat", annee: 2022, date: "19 décembre 2022", icone: "feuille",
      titre: "L'accord mondial pour la biodiversité",
      texte: "Le 19 décembre 2022, à Montréal, les pays adoptent le cadre mondial de Kunming-Montréal. Il fixe 23 cibles pour 2030. La plus connue : protéger au moins 30 % des terres et 30 % des océans.",
      simple: "En 2022, les pays promettent de protéger la nature. Le but : protéger presque un tiers des terres et des mers d'ici 2030.",
      sources: [
        { nom: "Convention sur la diversité biologique, 19 décembre 2022", url: "https://www.cbd.int/article/cop15-cbd-press-release-final-19dec2022" }
      ] },
    { id: "ozone", salle: "climat", annee: 2023, date: "janvier 2023", icone: "soleil",
      titre: "La couche d'ozone se répare",
      texte: "En janvier 2023, un rapport scientifique soutenu par l'ONU confirme que la couche d'ozone est en voie de se reconstituer. C'est le résultat du Protocole de Montréal, qui a interdit les gaz qui la détruisaient. Elle pourrait retrouver son état de 1980 au cours des prochaines décennies.",
      simple: "La couche d'ozone nous protège du soleil. Elle était abîmée. Grâce à un accord entre pays, elle guérit doucement.",
      sources: [
        { nom: "Organisation météorologique mondiale, janvier 2023", url: "https://wmo.int/news/media-centre/ozone-layer-recovery-track-helping-avoid-global-warming-05degc" },
        { nom: "ONU Info, janvier 2023", url: "https://news.un.org/en/node/1132277" }
      ] },
    { id: "haute-mer", salle: "climat", annee: 2026, date: "17 janvier 2026", icone: "vague",
      titre: "Le traité sur la haute mer entre en vigueur",
      texte: "Le traité de l'ONU sur la haute mer (accord BBNJ) entre en vigueur le 17 janvier 2026, après avoir dépassé 60 ratifications en septembre 2025. Il permet pour la première fois de créer des zones protégées dans les eaux internationales, qui couvrent près de la moitié de la surface de la planète.",
      simple: "La haute mer, c'est l'océan qui n'appartient à aucun pays. Depuis 2026, un traité permet de la protéger.",
      sources: [
        { nom: "Commission européenne, 16 janvier 2026", url: "https://oceans-and-fisheries.ec.europa.eu/news/high-seas-treaty-enters-force-milestone-ocean-conservation-2026-01-16_en" },
        { nom: "ONU Info, septembre 2025", url: "https://news.un.org/en/story/2025/09/1165901" },
        { nom: "Oceana", url: "https://oceana.org/press-releases/high-seas-treaty-enters-into-force/" }
      ] },

    /* ---------- ESPACE ---------- */
    { id: "curiosity", salle: "espace", annee: 2012, date: "6 août 2012", icone: "rover",
      titre: "Curiosity se pose sur Mars",
      texte: "Le 6 août 2012, le robot Curiosity de la NASA se pose dans le cratère Gale, sur Mars. Il a la taille d'une voiture. Il est déposé au sol par une grue volante propulsée par des fusées, une première. Il étudie si Mars a pu accueillir la vie.",
      simple: "En 2012, un robot grand comme une voiture arrive sur Mars. Il cherche si la vie a pu exister là-bas.",
      sources: [
        { nom: "NASA JPL, mission Curiosity", url: "https://www.jpl.nasa.gov/missions/mars-science-laboratory-curiosity-rover-msl/" },
        { nom: "Nature, 6 août 2012", url: "https://www.nature.com/doifinder/10.1038/nature.2012.11125" }
      ] },
    { id: "philae", salle: "espace", annee: 2014, date: "12 novembre 2014", icone: "comete",
      titre: "Philae, premier atterrissage sur une comète",
      texte: "Le 12 novembre 2014, le petit robot Philae, largué par la sonde européenne Rosetta, se pose sur la comète 67P/Tchourioumov-Guérassimenko. C'est la première fois qu'un engin se pose sur le noyau d'une comète.",
      simple: "En 2014, un petit robot européen se pose sur une comète. Personne ne l'avait jamais fait.",
      sources: [
        { nom: "Agence spatiale européenne, 12 novembre 2014", url: "https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Touchdown!_Rosetta_s_Philae_probe_lands_on_comet" }
      ] },
    { id: "ondes-gravitationnelles", salle: "espace", annee: 2016, date: "11 février 2016", icone: "ondes",
      titre: "On entend les ondes gravitationnelles",
      texte: "Le 11 février 2016, les chercheurs de LIGO annoncent la première détection directe d'ondes gravitationnelles. Le signal, capté le 14 septembre 2015, vient de la fusion de deux trous noirs. Einstein avait prédit ces ondes un siècle plus tôt.",
      simple: "Einstein avait imaginé des vagues dans l'espace. En 2016, des chercheurs prouvent qu'elles existent.",
      sources: [
        { nom: "LIGO Caltech, 11 février 2016", url: "https://ligo.caltech.edu/news/ligo20160211" }
      ] },
    { id: "trou-noir", salle: "espace", annee: 2019, date: "10 avril 2019", icone: "trou-noir",
      titre: "La première image d'un trou noir",
      texte: "Le 10 avril 2019, la collaboration Event Horizon Telescope publie la première image d'un trou noir, au cœur de la galaxie M87. Pour l'obtenir, des radiotélescopes répartis sur toute la Terre ont travaillé ensemble comme un seul télescope géant.",
      simple: "En 2019, on voit pour la première fois un trou noir en photo. Des télescopes du monde entier ont travaillé ensemble.",
      sources: [
        { nom: "Observatoire européen austral (ESO), avril 2019", url: "https://www.eso.org/public/news/eso1907/" }
      ] },
    { id: "james-webb", salle: "espace", annee: 2021, date: "25 décembre 2021", icone: "telescope",
      titre: "Le télescope James Webb",
      texte: "Le 25 décembre 2021, une fusée européenne Ariane 5 lance le télescope spatial James Webb depuis Kourou, en Guyane. Ses premières images, publiées le 12 juillet 2022, montrent des galaxies parmi les plus lointaines jamais observées.",
      simple: "En 2021, un très grand télescope part dans l'espace. Il voit des galaxies très, très lointaines.",
      sources: [
        { nom: "Agence spatiale européenne, lancement", url: "https://esa.int/Newsroom/Press_Releases/Webb_liftoff_on_Ariane_5_to_unlock_secrets_of_the_Universe" },
        { nom: "Agence spatiale européenne, premières images", url: "https://www.esa.int/Science_Exploration/Space_Science/Webb/First_images_from_Webb_telescope_reveal_unseen_universe" }
      ] },
    { id: "dart", salle: "espace", annee: 2022, date: "26 septembre 2022", icone: "fusee",
      titre: "DART dévie un astéroïde",
      texte: "Le 26 septembre 2022, la sonde DART de la NASA percute volontairement le petit astéroïde Dimorphos. Son orbite raccourcit de 32 minutes. C'est la première fois que l'humanité modifie la trajectoire d'un objet céleste. Un test pour protéger un jour la Terre.",
      simple: "En 2022, une sonde fonce sur un astéroïde et change sa route. C'est un test pour protéger la Terre.",
      sources: [
        { nom: "NASA, octobre 2022", url: "https://www.nasa.gov/news-release/nasa-confirms-dart-mission-impact-changed-asteroids-motion-in-space" }
      ] },

    /* ---------- NUMÉRIQUE ---------- */
    { id: "alphago", salle: "numerique", annee: 2016, date: "mars 2016", icone: "go",
      titre: "AlphaGo bat un champion de go",
      texte: "En mars 2016, le programme AlphaGo de DeepMind bat Lee Sedol, un des meilleurs joueurs de go au monde, par 4 parties à 1. Le go était considéré comme trop complexe pour une machine. Ce match montre la puissance de l'apprentissage automatique.",
      simple: "Le go est un jeu très difficile. En 2016, un programme bat un grand champion. L'ordinateur a appris à jouer tout seul.",
      sources: [
        { nom: "Nature, mars 2016", url: "https://www.nature.com/doifinder/10.1038/nature.2016.19575" },
        { nom: "NPR, 15 mars 2016", url: "https://www.npr.org/sections/thetwo-way/2016/03/15/470500441/achievement-unlocked-google-alphago-a-i-wins-go-series-4-1" }
      ] },
    { id: "rgpd", salle: "numerique", annee: 2018, date: "25 mai 2018", icone: "cadenas",
      titre: "Le RGPD protège nos données",
      texte: "Le 25 mai 2018, le Règlement général sur la protection des données (RGPD) entre en application dans toute l'Union européenne. Chacun peut savoir quelles données sont collectées sur lui, les corriger ou demander leur effacement.",
      simple: "Depuis 2018, en Europe, une loi protège tes informations personnelles. Tu peux demander à les voir ou à les effacer.",
      sources: [
        { nom: "CNIL", url: "https://www.cnil.fr/fr/comprendre-le-rgpd/reglement-general-sur-la-protection-des-donnees-ce-qui-change-pour-les-professionnels" }
      ] },
    { id: "alphafold", salle: "numerique", annee: 2020, date: "2020", icone: "proteine",
      titre: "AlphaFold prédit la forme des protéines",
      texte: "En 2020, Demis Hassabis et John Jumper présentent AlphaFold2, une intelligence artificielle qui prédit la forme 3D des protéines. Un problème vieux de 50 ans. Avec David Baker, qui conçoit de nouvelles protéines, ils reçoivent le prix Nobel de chimie 2024.",
      simple: "Les protéines sont les petites machines de notre corps. En 2020, une IA devine leur forme. Ses créateurs gagnent le prix Nobel en 2024.",
      sources: [
        { nom: "Prix Nobel de chimie 2024, communiqué", url: "https://www.nobelprize.org/prizes/chemistry/2024/press-release/" }
      ] },
    { id: "exascale", salle: "numerique", annee: 2022, date: "mai 2022", icone: "puce",
      titre: "Le premier supercalculateur exaflopique",
      texte: "En mai 2022, le supercalculateur Frontier, aux États-Unis, devient le premier à dépasser officiellement l'exaflop : plus d'un milliard de milliards de calculs par seconde. Ce genre de machine sert à simuler le climat, les médicaments ou les matériaux.",
      simple: "En 2022, un ordinateur géant fait plus d'un milliard de milliards de calculs par seconde. Il aide la science.",
      sources: [
        { nom: "TOP500, mai 2022", url: "https://www.top500.org/news/ornls-frontier-first-to-break-the-exaflop-ceiling" },
        { nom: "Oak Ridge National Laboratory", url: "https://www.olcf.ornl.gov/2022/05/29/frontier-supercomputer-debuts-as-worlds-fastest-breaking-exascale-barrier/" }
      ] },
    { id: "nobel-physique-ia", salle: "numerique", annee: 2024, date: "8 octobre 2024", icone: "reseau",
      titre: "Les réseaux de neurones artificiels reçoivent le prix Nobel",
      texte: "Le 8 octobre 2024, John Hopfield et Geoffrey Hinton reçoivent le prix Nobel de physique. Dès les années 1980, ils ont inventé des méthodes qui permettent à des réseaux de neurones artificiels d'apprendre à partir d'exemples. Ces travaux sont à la base de l'apprentissage automatique utilisé aujourd'hui partout.",
      simple: "Deux chercheurs ont appris aux ordinateurs à apprendre avec des exemples. En 2024, ils gagnent le prix Nobel de physique.",
      sources: [
        { nom: "Prix Nobel de physique 2024, communiqué", url: "https://www.nobelprize.org/prizes/physics/2024/press-release/" }
      ] },
    { id: "internet-pour-tous", salle: "numerique", annee: 2024, date: "2024", icone: "reseau",
      titre: "5,5 milliards de personnes en ligne",
      texte: "En 2024, selon l'Union internationale des télécommunications (UIT), environ 5,5 milliards de personnes utilisent Internet, soit 68 % de la population mondiale. Il reste du chemin : environ un tiers de l'humanité n'est toujours pas connecté.",
      simple: "En 2024, deux personnes sur trois dans le monde utilisent Internet. Mais une personne sur trois n'y a pas encore accès.",
      sources: [
        { nom: "UIT, Facts and Figures 2024", url: "https://www.itu.int/itu-d/reports/statistics/2024/11/10/ff24-internet-use" },
        { nom: "UIT, communiqué du 27 novembre 2024", url: "https://www.itu.int/en/mediacentre/Pages/PR-2024-11-27-facts-and-figures.aspx" }
      ] },

    /* ---------- SOCIÉTÉ ---------- */
    { id: "droits-handicap", salle: "societe", annee: 2006, date: "13 décembre 2006", icone: "accessibilite",
      titre: "Une convention pour les droits des personnes handicapées",
      texte: "Le 13 décembre 2006, l'Assemblée générale de l'ONU adopte la Convention relative aux droits des personnes handicapées. Elle entre en vigueur le 3 mai 2008. Elle affirme le droit à l'accessibilité, à l'éducation et à la participation de toutes et tous. Ce musée s'en inspire.",
      simple: "En 2006, l'ONU écrit un texte pour les droits des personnes handicapées. Tout le monde doit pouvoir participer. Ce musée suit cette idée.",
      sources: [
        { nom: "ONU, résolution A/RES/61/106 (PDF)", url: "https://treaties.un.org//doc/source/docs/A_RES_61_106-F.pdf" },
        { nom: "Confédération suisse, présentation de la convention", url: "https://www.eda.admin.ch/fr/convention-relative-aux-droits-des-personnes-handicapees" }
      ] },
    { id: "microcredit", salle: "societe", annee: 2006, date: "13 octobre 2006", icone: "piece",
      titre: "Le microcrédit reçoit le prix Nobel",
      texte: "Le 13 octobre 2006, Muhammad Yunus et la Grameen Bank, au Bangladesh, reçoivent le prix Nobel de la paix. Leur idée : prêter de petites sommes à des personnes pauvres, souvent des femmes, pour qu'elles lancent leur activité.",
      simple: "Une banque prête un peu d'argent à des personnes pauvres. Elles peuvent créer leur travail. En 2006, cette idée gagne le prix Nobel de la paix.",
      sources: [
        { nom: "Prix Nobel de la paix 2006, communiqué", url: "https://www.nobelprize.org/prizes/peace/2006/press-release/" }
      ] },
    { id: "malala", salle: "societe", annee: 2014, date: "10 octobre 2014", icone: "livre",
      titre: "Malala, plus jeune prix Nobel",
      texte: "Le 10 octobre 2014, Malala Yousafzai reçoit le prix Nobel de la paix à 17 ans, avec Kailash Satyarthi. Elle se bat pour que toutes les filles puissent aller à l'école. Elle est la plus jeune lauréate de l'histoire du prix Nobel.",
      simple: "Malala se bat pour que les filles aillent à l'école. En 2014, à 17 ans, elle gagne le prix Nobel de la paix.",
      sources: [
        { nom: "Nobel Prize, biographie de Malala Yousafzai", url: "https://www.nobelprize.org/prizes/peace/2014/yousafzai/biographical/" },
        { nom: "Guinness World Records", url: "https://www.guinnessworldrecords.com/records/hall-of-fame/malala-yousafzai-youngest-nobel-prize-winner" }
      ] },
    { id: "odd", salle: "societe", annee: 2015, date: "25 septembre 2015", icone: "cible",
      titre: "17 objectifs pour le monde",
      texte: "Le 25 septembre 2015, les États membres de l'ONU adoptent le Programme de développement durable à l'horizon 2030. Il fixe 17 objectifs communs : éliminer la pauvreté et la faim, garantir l'éducation, l'égalité, l'eau potable, protéger le climat.",
      simple: "En 2015, tous les pays de l'ONU choisissent 17 objectifs. Par exemple : plus de faim, l'école pour tous, protéger la planète.",
      sources: [
        { nom: "Vie publique, qu'est-ce que l'Agenda 2030 ?", url: "https://www.vie-publique.fr/fiches/274842-quest-ce-que-lagenda-2030" },
        { nom: "ONU, résolution A/RES/70/1 (PDF)", url: "https://digitallibrary.un.org/record/3923923/files/A_RES_70_1-FR.pdf?ln=en" }
      ] },
    { id: "nobel-paix-2018", salle: "societe", annee: 2018, date: "5 octobre 2018", icone: "mains",
      titre: "Un prix Nobel contre les violences de guerre",
      texte: "Le 5 octobre 2018, le médecin congolais Denis Mukwege et la militante yézidie Nadia Murad reçoivent le prix Nobel de la paix. Ils sont récompensés pour leur combat contre l'usage des violences sexuelles comme arme de guerre. Lui soigne les victimes, elle témoigne pour qu'elles soient entendues.",
      simple: "Un médecin et une militante aident les victimes de violences pendant les guerres. En 2018, ils gagnent le prix Nobel de la paix.",
      sources: [
        { nom: "Prix Nobel de la paix 2018, communiqué", url: "https://www.nobelprize.org/prizes/peace/2018/press-release/" }
      ] },
    { id: "parite-jo", salle: "societe", annee: 2024, date: "été 2024", icone: "medaille",
      titre: "Des Jeux olympiques à parité",
      texte: "Les Jeux olympiques de Paris 2024 sont les premiers de l'histoire à attribuer autant de places aux athlètes femmes qu'aux athlètes hommes, selon le Comité international olympique.",
      simple: "En 2024, aux Jeux de Paris, il y a autant de sportives que de sportifs. C'est la première fois.",
      sources: [
        { nom: "Comité international olympique", url: "https://olympics.com/ioc/news/genderequalolympics-paris-2024-making-history-on-the-field-of-play" },
        { nom: "Olympics.com, Paris 2024", url: "https://olympics.com/en/news/paris-2024-first-games-to-achieve-full-gender-parity" }
      ] }
  ],

  /* ---------- AILE DU FUTUR : FICTION ---------- */
  futur: [
    { id: "f-grippe", annee: 2029, icone: "seringue", titre: "Le vaccin universel contre la grippe",
      texte: "Un seul vaccin protège contre toutes les grippes pendant dix ans. Fini la piqûre chaque hiver.",
      simple: "Un vaccin protège de toutes les grippes pendant dix ans." },
    { id: "f-signes", annee: 2031, icone: "mains", titre: "Le traducteur en langue des signes",
      texte: "Des lunettes traduisent en direct la langue des signes en voix, et la voix en signes. Les personnes sourdes et entendantes se parlent sans interprète.",
      simple: "Des lunettes traduisent la langue des signes. Tout le monde se comprend." },
    { id: "f-plastique", annee: 2035, icone: "vague", titre: "Le dernier grand continent de plastique",
      texte: "Le plastique jetable est interdit partout. Des bactéries mangeuses de plastique nettoient le dernier grand amas de déchets du Pacifique.",
      simple: "Le plastique jetable n'existe plus. L'océan est nettoyé." },
    { id: "f-mars", annee: 2039, icone: "rover", titre: "Une équipe humaine sur Mars",
      texte: "Six astronautes de pays différents passent un an sur Mars. Ils cultivent les premières salades martiennes.",
      simple: "Des astronautes vivent un an sur Mars." },
    { id: "f-cancer", annee: 2042, icone: "adn", titre: "Le cancer devient une maladie chronique",
      texte: "Des traitements sur mesure, conçus pour chaque patient, transforment la plupart des cancers en maladies qu'on soigne comme le diabète.",
      simple: "On sait soigner la plupart des cancers." },
    { id: "f-musee", annee: 2046, icone: "accessibilite", titre: "Le musée que tu visites",
      texte: "Le musée des réussites ouvre ses portes à toutes et tous, partout, dans toutes les langues. Et tu en fais partie.",
      simple: "Ce musée est ouvert à tout le monde. Et tu es là." }
  ],

  quiz: [
    { q: "En quelle année a-t-on publié la première image d'un trou noir ?", choix: ["2009", "2019", "2024"], bon: 1, oeuvre: "trou-noir" },
    { q: "Combien de pays ont adopté l'Accord de Paris en 2015 ?", choix: ["50", "120", "195"], bon: 2, oeuvre: "accord-paris" },
    { q: "À quoi servent les ciseaux génétiques CRISPR-Cas9 ?", choix: ["Couper l'ADN à un endroit précis", "Photographier des galaxies", "Prévoir la météo"], bon: 0, oeuvre: "crispr" },
    { q: "Contre quelle maladie l'OMS a-t-elle recommandé un premier vaccin en 2021 ?", choix: ["La grippe", "Le paludisme", "La rougeole"], bon: 1, oeuvre: "vaccin-paludisme" },
    { q: "Quel âge avait Malala Yousafzai quand elle a reçu le prix Nobel de la paix ?", choix: ["17 ans", "25 ans", "32 ans"], bon: 0, oeuvre: "malala" },
    { q: "En 2024, quelle part de l'humanité utilise Internet selon l'UIT ?", choix: ["Environ un tiers", "Environ deux tiers", "Presque tout le monde"], bon: 1, oeuvre: "internet-pour-tous" }
  ],

  visite: [
    { cible: "hall", titre: "Bienvenue au musée",
      texte: "Bienvenue au musée des réussites de l'Humanité. Tu reviens d'un voyage en 2046, et tes souvenirs du futur s'effacent déjà. Nous allons parcourir vingt ans de progrès réels, de 2006 à 2026, puis imaginer les vingt prochaines années. Appuie sur Suivant quand tu es prêt ou prête." },
    { cible: "oeuvre-arn-messager", titre: "Salle Santé",
      texte: "Dans la salle Santé, arrête-toi devant les vaccins à ARN messager. Créés en moins d'un an pendant la pandémie de Covid-19, ils reposent sur des recherches récompensées par le prix Nobel de médecine 2023." },
    { cible: "oeuvre-accord-paris", titre: "Salle Climat et nature",
      texte: "Voici l'Accord de Paris, adopté le 12 décembre 2015 par 195 pays. Pour la première fois, presque tous les pays du monde s'engagent ensemble contre le réchauffement." },
    { cible: "oeuvre-trou-noir", titre: "Salle Espace",
      texte: "Lève les yeux. En 2019, des radiotélescopes répartis sur toute la Terre ont pris la première image d'un trou noir." },
    { cible: "oeuvre-alphafold", titre: "Salle Numérique",
      texte: "Ici, une intelligence artificielle qui prédit la forme des protéines. Ses créateurs ont reçu le prix Nobel de chimie en 2024." },
    { cible: "oeuvre-droits-handicap", titre: "Salle Société",
      texte: "Cette convention de l'ONU, adoptée en 2006, affirme que chacun doit pouvoir participer. C'est l'idée qui guide ce musée : ouvert à toutes et tous." },
    { cible: "oeuvre-ingenuity", titre: "Collection insolite",
      texte: "Petit détour par la collection insolite : du ruban adhésif qui mène au prix Nobel, des joueurs de jeu vidéo qui aident la science, et ce petit hélicoptère qui a volé sur Mars en 2021." },
    { cible: "frise", titre: "La grande frise",
      texte: "La frise relie toutes les œuvres, de 2006 à 2046. À gauche, le réel, avec ses sources. À droite, à partir de 2027, la fiction, marquée par des rayures." },
    { cible: "futur", titre: "L'aile du futur",
      texte: "Bienvenue dans l'aile du futur. Tout ce qui est ici est imaginé. Ce sont des réussites que l'on peut espérer d'ici 2046. Et toi, quelle réussite ajouterais-tu ?" }
  ]
};
