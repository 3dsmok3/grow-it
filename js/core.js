/* Grow-IT — logica centrale (pura, testabile in Node e nel browser) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- i18n: lingua corrente, dizionari, formattazione locale ----------
     Le stringhe sorgente sono in italiano (msgid gettext-style): t('Testo {x}', {x: 1})
     restituisce la traduzione nella lingua corrente o il testo italiano.
     Italiano, inglese, francese e spagnolo completi (fasi 1-2): nuovi
     dizionari registrati con registerI18n e dataset localizzati paralleli,
     senza toccare numeri, dosi o strutture. */
  var LANGS_AVAILABLE = ['it', 'en', 'fr', 'es'];
  var LANGS_PLANNED = []; /* nessuna lingua in arrivo */
  var LANG = 'it';
  var I18N_EN = {
    'Sola acqua': 'Plain water',
    'Compresse (per volume vaso)': 'Tablets (by pot volume)',
    ' (opzionale)': ' (optional)',
    'totale {r} {u} in {w} L d\u2019acqua': 'total {r} {u} in {w} L of water',
    '{r} gocce/L': '{r} drops/L',
    'totale {r} gocce in {w} L': 'total {r} drops in {w} L',
    '{r} g/L di substrato': '{r} g/L of substrate',
    '{r} g/vaso': '{r} g/pot',
    ' \u00d7 {n} = {r} g totali': ' \u00d7 {n} = {r} g total',
    'Imposta i litri del vaso per il totale in grammi': 'Set the pot size (L) for the total in grams',
    'primi 15 cm \u2248 {v} L \u00b7 riferimento {b} g/vaso {bl} L': 'top 15 cm \u2248 {v} L \u00b7 reference {b} g per {bl} L pot',
    ' \u00b7 \u00d7 {n} = {lo}\u2013{hi} g totali': ' \u00b7 \u00d7 {n} = {lo}\u2013{hi} g total',
    '{r} g/vaso da {p} L': '{r} g per {p} L pot',
    'scalatura approssimativa dalla base {bl} L (intervallo {lo}\u2013{hi} g)': 'approximate scaling from the {bl} L basis (range {lo}\u2013{hi} g)',
    ' \u00b7 \u00d7 {n} = {r} g totali': ' \u00b7 \u00d7 {n} = {r} g total',
    'Dose per vaso {bl} L: imposta litri o diametro del vaso per la dose esatta': 'Dose for a {bl} L pot: set the pot volume or diameter for the exact dose',
    'Compresse per volume vaso': 'Tablets by pot volume',
    ' \u00b7 oltre {x} L: 1 ogni 10 L (arrotondamento non specificato dal produttore)': ' \u00b7 above {x} L: 1 per 10 L (rounding not specified by the manufacturer)',
    'Vaso oltre l\u2019ultima fascia dichiarata: vale la regola 1 ogni 10 L, senza numero esatto': 'Pot above the last stated band: the 1 per 10 L rule applies, with no exact number',
    'Imposta i litri del vaso per il numero di compresse': 'Set the pot size (L) for the number of tablets',
    '{n} compressa/vaso': '{n} tablet/pot',
    '{n} compresse/vaso': '{n} tablets/pot',
    '\u00d7 {n} = {t} compresse totali': '\u00d7 {n} = {t} tablets total',
    'Crescita {n}': 'Growth {n}',
    'Fioritura {n}': 'Flowering {n}',
    'Fine ciclo': 'End of cycle',
    'switch {d}': 'switch {d}',
    'switch previsto {d}': 'planned switch {d}',
    'Ieri': 'Yesterday',
    '{n} giorni fa': '{n} days ago',
    'Oggi': 'Today',
    'Domani': 'Tomorrow',
    'Fra {n} giorni': 'In {n} days',
    'Fra {n} settimana': 'In {n} week',
    'Fra {n} settimane': 'In {n} weeks',
    'Fra {n} mese': 'In {n} month',
    'Fra {n} mesi': 'In {n} months',
    'Le percentuali sommano {s}%: devono fare 100%.': 'Percentages add up to {s}%: they must total 100%.',
    'Aerazione sotto il 20%: rischio compattamento e scarso drenaggio.': 'Aeration below 20%: risk of compaction and poor drainage.',
    'Humus/compost sopra il 30%: miscela pesante, valutare pi\u00f9 aerazione.': 'Humus/compost above 30%: heavy mix, consider more aeration.',
    'Cocco': 'Coco',
    'Torba / light mix': 'Peat / light mix',
    'Perlite / pomice (aerazione)': 'Perlite / pumice (aeration)',
    'Humus di lombrico': 'Worm castings',
    'Farina di kelp': 'Kelp meal',
    'Farina di neem/karanja': 'Neem/karanja meal',
    'Farina di granchio/crostacei': 'Crab/crustacean meal',
    'Polvere di roccia basaltica': 'Basalt rock dust',
    'Gesso': 'Gypsum',
    'Farina di conchiglie d\u2019ostrica': 'Oyster shell flour',
    'Cocco + perlite': 'Coco + perlite',
    'Cocco + perlite + humus': 'Coco + perlite + castings',
    'Terra organica potenziata': 'Boosted organic soil',
    'Terzi uguali: torba/cocco bufferizzato, aerazione, compost+humus (humus 10\u201320% del totale). Maturazione 2\u20134 settimane.': 'Equal thirds: peat/buffered coco, aeration, compost+castings (castings 10\u201320% of the total). Cook for 2\u20134 weeks.',
    'Variante KIS Organics: 50% torba, 33% aerazione, 17% compost/humus.': 'KIS Organics variant: 50% peat, 33% aeration, 17% compost/castings.',
    'Cocco bufferizzato; valutare CalMag; pH 5,8\u20136,0.': 'Buffered coco; consider CalMag; pH 5.8\u20136.0.',
    'Base organo-minerale con humus.': 'Organo-mineral base with castings.',
    'Torba/light mix con humus e ammendanti leggeri.': 'Peat/light mix with castings and light amendments.',
    'Il living soil classico: suolo vivo completo, solo acqua e top-dress. Per vasi grandi.': 'The classic living soil: complete living soil, water and top-dress only. For large pots.',
    'Living soil più leggero: più base e meno compost. Per chi inizia col suolo vivo.': 'A lighter living soil: more base, less compost. For living-soil beginners.',
    'Cocco inerte e drenante: nutrimento tutto dalla fertirrigazione. Per controllo totale.': 'Inert, free-draining coco: all nutrition from fertigation. For full control.',
    'Cocco con humus: base organo-minerale più tollerante. Per fertirrigazione con rete di sicurezza.': 'Coco with castings: a more forgiving organo-mineral base. Fertigation with a safety net.',
    'Terra leggera arricchita di humus: semplice e perdonante. Per organico senza living soil completo.': 'Light soil enriched with castings: simple and forgiving. Organic growing without full living soil.',
    'Germinazione e cloni': 'Germination and cuttings',
    'Vegetativa': 'Vegetative',
    'Fioritura precoce': 'Early flowering',
    'Fioritura tardiva': 'Late flowering',
    'Cloni e piantine': 'Cuttings and seedlings',
    'Fioritura': 'Flowering',
    'Madre': 'Mother',
    'Da seme': 'From seed',
    'Controllo radicazione ({n} giorni)': 'Rooting check ({n} days)',
    'Controllo essiccazione (T/UR e muffa)': 'Drying check (temp/RH and mould)',
    'Burping barattoli (giorno {n} di concia)': 'Jar burping (curing day {n})',
    'Risposta {s}': 'Response {s}',
    'Vaso sotto il minimo living soil (~{min} L, Ecothrive): con {l} L è più onesto parlare di organico in terra.': 'Pot below the living-soil minimum (~{min} L, Ecothrive): with {l} L it is more honest to call it organic soil growing.',
    'Conflitto di stile: il SOG usa vasi piccoli, sotto il minimo living soil (~{min} L).': 'Style conflict: SOG uses small pots, below the living-soil minimum (~{min} L).',
    'Vaso living soil nell’ideale {ideal}–60 L per piante grandi.': 'Living-soil pot in the ideal {ideal}–60 L range for large plants.',
    'Vaso living soil sopra il minimo ma sotto l’ideale {ideal}–60 L per piante grandi.': 'Living-soil pot above the minimum but below the ideal {ideal}–60 L for large plants.',
    'Prassi: sotto i {min} L un ciclo fotoperiodico completo è più difficile (nessun minimo ufficiale).': 'Practice: below {min} L a full photoperiod cycle is harder (no official minimum).',
    'Nessun volume minimo per questo metodo: con vasi piccoli serve irrigazione frequente e controllo del runoff.': 'No minimum volume for this method: small pots need frequent watering and runoff checks.',
    'Densità molto alta (oltre {max} piante/m²): rischio aria e umidità in fioritura.': 'Very high density (over {max} plants/m²): air and humidity risk in flowering.',
    'Densità fuori dalla fascia tipica dello stile ({min}–{max} piante/m²).': 'Density outside the style’s typical range ({min}–{max} plants/m²).',
    'Cella sotto i 35 cm: poco spazio per la chioma (riferimento 35–50 cm a fine fioritura).': 'Cell under 35 cm: little room for the canopy (35–50 cm reference by late flowering).',
    'Vaso grande per SOG: vegetativa più lunga del tipico SOG.': 'Large pot for SOG: longer vegetative phase than typical SOG.',
    'Vegetativa 4–8 settimane; rete SCROG consigliata.': 'Vegetative 4–8 weeks; SCROG net recommended.',
    'Vegetativa 3–6 settimane.': 'Vegetative 3–6 weeks.',
    'Vegetativa 0–2 settimane: talee uniformi dalla stessa madre; attenzione ad aria e umidità in fioritura.': 'Vegetative 0–2 weeks: uniform cuttings from the same mother; watch air and humidity in flowering.',
    'Vegetativa lunga: una sola pianta riempie la box.': 'Long vegetative: one single plant fills the box.',
    'Box piccola per piante grandi: una sola pianta ben condotta.': 'Small box for large plants: one single well-trained plant.',
    'Il vaso più grande che entra lasciando spazio per muoversi e irrigare.': 'The largest pot that fits while leaving room to move and water.',
    'Alternativa equilibrata compatibile con il living soil.': 'Balanced alternative compatible with living soil.',
        'Con questa lampada il livello consigliato è vicino all’aria di partenza: l’arricchimento CO2 non serve.': 'With this lamp the recommended level is close to the starting air: CO2 enrichment is not needed.',
    'Target sopra 1.500 ppm: fuori dalle tabelle della guida Zio Wu. Oltre questo livello i benefici calano e serve monitoraggio continuo.': 'Target above 1,500 ppm: outside the Zio Wu guide tables. Beyond this level benefits drop and continuous monitoring is needed.',
    'Con estrazione forte continua la CO2 viene buttata fuori: il consumo esplode. L’arricchimento ha senso solo in box sigillata o con ricambio controllato.': 'With strong continuous extraction the CO2 is blown out: consumption explodes. Enrichment only makes sense in a sealed box or with controlled exchange.',
    'Con estrazione moderata gran parte della CO2 esce dalla box: valuta di ridurre il ricambio durante le ore di luce o di sigillare meglio.': 'With moderate extraction much of the CO2 leaves the box: consider reducing exchange during light hours or sealing better.',
    'Sacchetti inefficaci con questo ricambio d’aria: la CO2 prodotta viene estratta prima di accumularsi.': 'Bags are ineffective with this air exchange: the CO2 produced is extracted before it can build up.',
    'Box sigillata e target alto: usa un sensore CO2 con allarme e ventila prima di entrare o di lavorare a lungo nella box.': 'Sealed box and high target: use a CO2 sensor with alarm and ventilate before entering or working in the box for long.',
    'rete non disponibile': 'network unavailable'
  };
  var I18N_EXTRA = {}; /* dizionari aggiuntivi registrati dall'app (UI) per lingua */
  function normalizeLang(l) { return LANGS_AVAILABLE.indexOf(l) >= 0 ? l : 'it'; }
  function setLang(l) { LANG = normalizeLang(l); return LANG; }
  function getLang() { return LANG; }
  function registerI18n(lang, dict) {
    if (!dict) return;
    I18N_EXTRA[lang] = Object.assign({}, I18N_EXTRA[lang] || {}, dict);
  }
  var I18N_FR = {
    "Sola acqua": "Eau claire",
    "Compresse (per volume vaso)": "Comprimés (par volume du pot)",
    " (opzionale)": " (facultatif)",
    "totale {r} {u} in {w} L d’acqua": "total {r} {u} dans {w} L d’eau",
    "{r} gocce/L": "{r} gouttes/L",
    "totale {r} gocce in {w} L": "total {r} gouttes dans {w} L",
    "{r} g/L di substrato": "{r} g/L de substrat",
    "{r} g/vaso": "{r} g/pot",
    " × {n} = {r} g totali": " × {n} = {r} g au total",
    "Imposta i litri del vaso per il totale in grammi": "Définis les litres du pot pour le total en grammes",
    "primi 15 cm ≈ {v} L · riferimento {b} g/vaso {bl} L": "premiers 15 cm ≈ {v} L · référence {b} g/pot de {bl} L",
    " · × {n} = {lo}–{hi} g totali": " · × {n} = {lo}–{hi} g au total",
    "{r} g/vaso da {p} L": "{r} g/pot de {p} L",
    "scalatura approssimativa dalla base {bl} L (intervallo {lo}–{hi} g)": "mise à l’échelle approximative à partir de la base de {bl} L (intervalle {lo}–{hi} g)",
    " · × {n} = {r} g totali": " · × {n} = {r} g au total",
    "Dose per vaso {bl} L: imposta litri o diametro del vaso per la dose esatta": "Dose pour un pot de {bl} L : définis les litres ou le diamètre du pot pour la dose exacte",
    "Compresse per volume vaso": "Comprimés par volume du pot",
    " · oltre {x} L: 1 ogni 10 L (arrotondamento non specificato dal produttore)": " · au-delà de {x} L : 1 tous les 10 L (arrondi non spécifié par le fabricant)",
    "Vaso oltre l’ultima fascia dichiarata: vale la regola 1 ogni 10 L, senza numero esatto": "Pot au-delà de la dernière plage déclarée : la règle de 1 tous les 10 L s’applique, sans nombre exact",
    "Imposta i litri del vaso per il numero di compresse": "Définis les litres du pot pour le nombre de comprimés",
    "{n} compressa/vaso": "{n} comprimé/pot",
    "{n} compresse/vaso": "{n} comprimés/pot",
    "× {n} = {t} compresse totali": "× {n} = {t} comprimés au total",
    "Crescita {n}": "Croissance {n}",
    "Fioritura {n}": "Floraison {n}",
    "Fine ciclo": "Fin de cycle",
    "switch {d}": "switch {d}",
    "switch previsto {d}": "switch prévu {d}",
    "Ieri": "Hier",
    "{n} giorni fa": "Il y a {n} jours",
    "Oggi": "Aujourd’hui",
    "Domani": "Demain",
    "Fra {n} giorni": "Dans {n} jours",
    "Fra {n} settimana": "Dans {n} semaine",
    "Fra {n} settimane": "Dans {n} semaines",
    "Fra {n} mese": "Dans {n} mois",
    "Fra {n} mesi": "Dans {n} mois",
    "Le percentuali sommano {s}%: devono fare 100%.": "Les pourcentages totalisent {s}% : ils doivent faire 100%.",
    "Aerazione sotto il 20%: rischio compattamento e scarso drenaggio.": "Aération en dessous de 20% : risque de compactage et de drainage insuffisant.",
    "Humus/compost sopra il 30%: miscela pesante, valutare più aerazione.": "Humus/compost au-dessus de 30% : mélange lourd, envisager plus d’aération.",
    "Cocco": "Coco",
    "Torba / light mix": "Tourbe / light mix",
    "Perlite / pomice (aerazione)": "Perlite / pierre ponce (aération)",
    "Humus di lombrico": "Turricules de vers",
    "Farina di kelp": "Farine de kelp",
    "Farina di neem/karanja": "Farine de neem/karanja",
    "Farina di granchio/crostacei": "Farine de crabe/crustacés",
    "Polvere di roccia basaltica": "Poudre de roche basaltique",
    "Gesso": "Gypse",
    "Farina di conchiglie d’ostrica": "Farine de coquilles d’huître",
    "Cocco + perlite": "Coco + perlite",
    "Cocco + perlite + humus": "Coco + perlite + humus",
    "Terra organica potenziata": "Terre organique renforcée",
    "Terzi uguali: torba/cocco bufferizzato, aerazione, compost+humus (humus 10–20% del totale). Maturazione 2–4 settimane.": "Tiers égaux : tourbe/coco tamponné, aération, compost+humus (humus 10–20% du total). Maturation 2–4 semaines.",
    "Variante KIS Organics: 50% torba, 33% aerazione, 17% compost/humus.": "Variante KIS Organics : 50% tourbe, 33% aération, 17% compost/humus.",
    "Cocco bufferizzato; valutare CalMag; pH 5,8–6,0.": "Coco tamponné ; envisager CalMag ; pH 5,8–6,0.",
    "Base organo-minerale con humus.": "Base organo-minérale avec humus.",
    "Torba/light mix con humus e ammendanti leggeri.": "Tourbe/light mix avec humus et amendements légers.",
    "Il living soil classico: suolo vivo completo, solo acqua e top-dress. Per vasi grandi.": "Le living soil classique : sol vivant complet, eau et top-dress seulement. Pour les grands pots.",
    "Living soil più leggero: più base e meno compost. Per chi inizia col suolo vivo.": "Un living soil plus léger : plus de base, moins de compost. Pour débuter en sol vivant.",
    "Cocco inerte e drenante: nutrimento tutto dalla fertirrigazione. Per controllo totale.": "Coco inerte et drainant : toute la nutrition par fertirrigation. Pour un contrôle total.",
    "Cocco con humus: base organo-minerale più tollerante. Per fertirrigazione con rete di sicurezza.": "Coco avec humus : base organo-minérale plus tolérante. Fertirrigation avec filet de sécurité.",
    "Terra leggera arricchita di humus: semplice e perdonante. Per organico senza living soil completo.": "Terre légère enrichie d'humus : simple et tolérante. Pour l'organique sans living soil complet.",
    "Germinazione e cloni": "Germination et boutures",
    "Vegetativa": "Croissance végétative",
    "Fioritura precoce": "Floraison précoce",
    "Fioritura tardiva": "Floraison tardive",
    "Cloni e piantine": "Boutures et plantules",
    "Fioritura": "Floraison",
    "Madre": "Pied-mère",
    "Da seme": "Issue de graine",
    "Controllo radicazione ({n} giorni)": "Contrôle d’enracinement ({n} jours)",
    "Controllo essiccazione (T/UR e muffa)": "Contrôle du séchage (T/HR et moisissure)",
    "Burping barattoli (giorno {n} di concia)": "Burping des bocaux (jour {n} d’affinage)",
    "Risposta {s}": "Réponse {s}",
    "Vaso sotto il minimo living soil (~{min} L, Ecothrive): con {l} L è più onesto parlare di organico in terra.": "Pot sous le minimum Living Soil (~{min} L, Ecothrive) : avec {l} L, il est plus honnête de parler d’organique en terre.",
    "Conflitto di stile: il SOG usa vasi piccoli, sotto il minimo living soil (~{min} L).": "Conflit de style : le SOG utilise de petits pots, sous le minimum Living Soil (~{min} L).",
    "Vaso living soil nell’ideale {ideal}–60 L per piante grandi.": "Pot Living Soil dans l’idéal {ideal}–60 L pour les grandes plantes.",
    "Vaso living soil sopra il minimo ma sotto l’ideale {ideal}–60 L per piante grandi.": "Pot Living Soil au-dessus du minimum mais sous l’idéal {ideal}–60 L pour les grandes plantes.",
    "Prassi: sotto i {min} L un ciclo fotoperiodico completo è più difficile (nessun minimo ufficiale).": "Pratique : sous les {min} L, un cycle photopériodique complet est plus difficile (aucun minimum officiel).",
    "Nessun volume minimo per questo metodo: con vasi piccoli serve irrigazione frequente e controllo del runoff.": "Aucun volume minimum pour cette méthode : les petits pots exigent des arrosages fréquents et le contrôle du runoff.",
    "Densità molto alta (oltre {max} piante/m²): rischio aria e umidità in fioritura.": "Densité très élevée (au-delà de {max} plantes/m²) : risque d’air et d’humidité en floraison.",
    "Densità fuori dalla fascia tipica dello stile ({min}–{max} piante/m²).": "Densité hors de la fourchette typique du style ({min}–{max} plantes/m²).",
    "Cella sotto i 35 cm: poco spazio per la chioma (riferimento 35–50 cm a fine fioritura).": "Cellule sous les 35 cm : peu de place pour la canopée (référence 35–50 cm en fin de floraison).",
    "Vaso grande per SOG: vegetativa più lunga del tipico SOG.": "Grand pot pour le SOG : croissance végétative plus longue que le SOG typique.",
    "Vegetativa 4–8 settimane; rete SCROG consigliata.": "Croissance végétative 4–8 semaines ; filet SCROG conseillé.",
    "Vegetativa 3–6 settimane.": "Croissance végétative 3–6 semaines.",
    "Vegetativa 0–2 settimane: talee uniformi dalla stessa madre; attenzione ad aria e umidità in fioritura.": "Croissance végétative 0–2 semaines : boutures uniformes de la même mère ; attention à l’air et à l’humidité en floraison.",
    "Vegetativa lunga: una sola pianta riempie la box.": "Croissance végétative longue : une seule plante remplit la box.",
    "Box piccola per piante grandi: una sola pianta ben condotta.": "Petite box pour les grandes plantes : une seule plante bien conduite.",
    "Il vaso più grande che entra lasciando spazio per muoversi e irrigare.": "Le plus grand pot qui rentre en laissant la place pour bouger et arroser.",
    "Alternativa equilibrata compatibile con il living soil.": "Alternative équilibrée compatible avec le Living Soil.",
        "Con questa lampada il livello consigliato è vicino all’aria di partenza: l’arricchimento CO2 non serve.": "Avec cette lampe, le niveau conseillé est proche de l’air de départ : l’enrichissement en CO2 n’est pas nécessaire.",
    "Target sopra 1.500 ppm: fuori dalle tabelle della guida Zio Wu. Oltre questo livello i benefici calano e serve monitoraggio continuo.": "Cible au-dessus de 1 500 ppm : hors des tableaux du guide Zio Wu. Au-delà, les bénéfices diminuent et une surveillance continue est nécessaire.",
    "Con estrazione forte continua la CO2 viene buttata fuori: il consumo esplode. L’arricchimento ha senso solo in box sigillata o con ricambio controllato.": "Avec une extraction forte continue, le CO2 est expulsé : la consommation explose. L’enrichissement n’a de sens que dans une box scellée ou avec un renouvellement contrôlé.",
    "Con estrazione moderata gran parte della CO2 esce dalla box: valuta di ridurre il ricambio durante le ore di luce o di sigillare meglio.": "Avec une extraction modérée, une grande partie du CO2 sort de la box : envisage de réduire le renouvellement pendant les heures de lumière ou de mieux sceller.",
    "Sacchetti inefficaci con questo ricambio d’aria: la CO2 prodotta viene estratta prima di accumularsi.": "Sachets inefficaces avec ce renouvellement d’air : le CO2 produit est extrait avant de s’accumuler.",
    "Box sigillata e target alto: usa un sensore CO2 con allarme e ventila prima di entrare o di lavorare a lungo nella box.": "Box scellée et cible élevée : utilise un capteur CO2 avec alarme et ventile avant d’entrer ou de travailler longtemps dans la box.",
    "rete non disponibile": "réseau non disponible"
  };
  var I18N_ES = {
    "Sola acqua": "Solo agua",
    "Compresse (per volume vaso)": "Pastillas (por volumen de maceta)",
    " (opzionale)": " (opcional)",
    "totale {r} {u} in {w} L d’acqua": "total {r} {u} en {w} L de agua",
    "{r} gocce/L": "{r} gotas/L",
    "totale {r} gocce in {w} L": "total {r} gotas en {w} L",
    "{r} g/L di substrato": "{r} g/L de sustrato",
    "{r} g/vaso": "{r} g/maceta",
    " × {n} = {r} g totali": " × {n} = {r} g en total",
    "Imposta i litri del vaso per il totale in grammi": "Configura los litros de la maceta para el total en gramos",
    "primi 15 cm ≈ {v} L · riferimento {b} g/vaso {bl} L": "primeros 15 cm ≈ {v} L · referencia {b} g/maceta {bl} L",
    " · × {n} = {lo}–{hi} g totali": " · × {n} = {lo}–{hi} g en total",
    "{r} g/vaso da {p} L": "{r} g/maceta de {p} L",
    "scalatura approssimativa dalla base {bl} L (intervallo {lo}–{hi} g)": "escalado aproximado desde la base {bl} L (intervalo {lo}–{hi} g)",
    " · × {n} = {r} g totali": " · × {n} = {r} g en total",
    "Dose per vaso {bl} L: imposta litri o diametro del vaso per la dose esatta": "Dosis para maceta de {bl} L: configura los litros o el diámetro de la maceta para la dosis exacta",
    "Compresse per volume vaso": "Pastillas por volumen de maceta",
    " · oltre {x} L: 1 ogni 10 L (arrotondamento non specificato dal produttore)": " · por encima de {x} L: 1 cada 10 L (redondeo no especificado por el fabricante)",
    "Vaso oltre l’ultima fascia dichiarata: vale la regola 1 ogni 10 L, senza numero esatto": "Maceta por encima del último rango declarado: vale la regla 1 cada 10 L, sin número exacto",
    "Imposta i litri del vaso per il numero di compresse": "Configura los litros de la maceta para el número de pastillas",
    "{n} compressa/vaso": "{n} pastilla/maceta",
    "{n} compresse/vaso": "{n} pastillas/maceta",
    "× {n} = {t} compresse totali": "× {n} = {t} pastillas en total",
    "Crescita {n}": "Crecimiento {n}",
    "Fioritura {n}": "Floración {n}",
    "Fine ciclo": "Fin del ciclo",
    "switch {d}": "switch {d}",
    "switch previsto {d}": "switch previsto {d}",
    "Ieri": "Ayer",
    "{n} giorni fa": "Hace {n} días",
    "Oggi": "Hoy",
    "Domani": "Mañana",
    "Fra {n} giorni": "Dentro de {n} días",
    "Fra {n} settimana": "Dentro de {n} semana",
    "Fra {n} settimane": "Dentro de {n} semanas",
    "Fra {n} mese": "Dentro de {n} mes",
    "Fra {n} mesi": "Dentro de {n} meses",
    "Le percentuali sommano {s}%: devono fare 100%.": "Los porcentajes suman {s}%: deben dar 100%.",
    "Aerazione sotto il 20%: rischio compattamento e scarso drenaggio.": "Aireación por debajo del 20%: riesgo de compactación y drenaje escaso.",
    "Humus/compost sopra il 30%: miscela pesante, valutare più aerazione.": "Humus/compost por encima del 30%: mezcla pesada, valorar más aireación.",
    "Cocco": "Coco",
    "Torba / light mix": "Turba / light mix",
    "Perlite / pomice (aerazione)": "Perlita / piedra pómez (aireación)",
    "Humus di lombrico": "Humus de lombriz",
    "Farina di kelp": "Harina de kelp",
    "Farina di neem/karanja": "Harina de neem/karanja",
    "Farina di granchio/crostacei": "Harina de cangrejo/crustáceos",
    "Polvere di roccia basaltica": "Polvo de roca basáltica",
    "Gesso": "Yeso",
    "Farina di conchiglie d’ostrica": "Harina de conchas de ostra",
    "Cocco + perlite": "Coco + perlita",
    "Cocco + perlite + humus": "Coco + perlita + humus",
    "Terra organica potenziata": "Tierra orgánica potenciada",
    "Terzi uguali: torba/cocco bufferizzato, aerazione, compost+humus (humus 10–20% del totale). Maturazione 2–4 settimane.": "Tercios iguales: turba/coco tamponado, aireación, compost+humus (humus 10–20% del total). Maduración 2–4 semanas.",
    "Variante KIS Organics: 50% torba, 33% aerazione, 17% compost/humus.": "Variante KIS Organics: 50% turba, 33% aireación, 17% compost/humus.",
    "Cocco bufferizzato; valutare CalMag; pH 5,8–6,0.": "Coco tamponado; valorar CalMag; pH 5,8–6,0.",
    "Base organo-minerale con humus.": "Base organo-mineral con humus.",
    "Torba/light mix con humus e ammendanti leggeri.": "Turba/light mix con humus y enmiendas ligeras.",
    "Il living soil classico: suolo vivo completo, solo acqua e top-dress. Per vasi grandi.": "El living soil clásico: suelo vivo completo, solo agua y top-dress. Para macetas grandes.",
    "Living soil più leggero: più base e meno compost. Per chi inizia col suolo vivo.": "Un living soil más ligero: más base y menos compost. Para empezar con el suelo vivo.",
    "Cocco inerte e drenante: nutrimento tutto dalla fertirrigazione. Per controllo totale.": "Coco inerte y drenante: toda la nutrición por fertirrigación. Para un control total.",
    "Cocco con humus: base organo-minerale più tollerante. Per fertirrigazione con rete di sicurezza.": "Coco con humus: base organo-mineral más tolerante. Fertirrigación con red de seguridad.",
    "Terra leggera arricchita di humus: semplice e perdonante. Per organico senza living soil completo.": "Tierra ligera enriquecida con humus: simple y tolerante. Para orgánico sin living soil completo.",
    "Germinazione e cloni": "Germinación y esquejes",
    "Vegetativa": "Crecimiento vegetativo",
    "Fioritura precoce": "Floración temprana",
    "Fioritura tardiva": "Floración tardía",
    "Cloni e piantine": "Esquejes y plántulas",
    "Fioritura": "Floración",
    "Madre": "Madre",
    "Da seme": "De semilla",
    "Controllo radicazione ({n} giorni)": "Control de enraizamiento ({n} días)",
    "Controllo essiccazione (T/UR e muffa)": "Control de secado (T/HR y moho)",
    "Burping barattoli (giorno {n} di concia)": "Burping de frascos (día {n} de curado)",
    "Risposta {s}": "Respuesta {s}",
    "Vaso sotto il minimo living soil (~{min} L, Ecothrive): con {l} L è più onesto parlare di organico in terra.": "Maceta por debajo del mínimo Living Soil (~{min} L, Ecothrive): con {l} L es más honesto hablar de orgánico en tierra.",
    "Conflitto di stile: il SOG usa vasi piccoli, sotto il minimo living soil (~{min} L).": "Conflicto de estilo: el SOG usa macetas pequeñas, por debajo del mínimo Living Soil (~{min} L).",
    "Vaso living soil nell’ideale {ideal}–60 L per piante grandi.": "Maceta Living Soil en el ideal {ideal}–60 L para plantas grandes.",
    "Vaso living soil sopra il minimo ma sotto l’ideale {ideal}–60 L per piante grandi.": "Maceta Living Soil por encima del mínimo pero por debajo del ideal {ideal}–60 L para plantas grandes.",
    "Prassi: sotto i {min} L un ciclo fotoperiodico completo è più difficile (nessun minimo ufficiale).": "Práctica: por debajo de {min} L un ciclo fotoperiódico completo es más difícil (sin mínimo oficial).",
    "Nessun volume minimo per questo metodo: con vasi piccoli serve irrigazione frequente e controllo del runoff.": "Sin volumen mínimo para este método: las macetas pequeñas requieren riego frecuente y control del runoff.",
    "Densità molto alta (oltre {max} piante/m²): rischio aria e umidità in fioritura.": "Densidad muy alta (más de {max} plantas/m²): riesgo de aire y humedad en floración.",
    "Densità fuori dalla fascia tipica dello stile ({min}–{max} piante/m²).": "Densidad fuera del rango típico del estilo ({min}–{max} plantas/m²).",
    "Cella sotto i 35 cm: poco spazio per la chioma (riferimento 35–50 cm a fine fioritura).": "Celda por debajo de 35 cm: poco espacio para la copa (referencia 35–50 cm al final de la floración).",
    "Vaso grande per SOG: vegetativa più lunga del tipico SOG.": "Maceta grande para SOG: crecimiento vegetativo más largo que el SOG típico.",
    "Vegetativa 4–8 settimane; rete SCROG consigliata.": "Crecimiento vegetativo 4–8 semanas; red SCROG recomendada.",
    "Vegetativa 3–6 settimane.": "Crecimiento vegetativo 3–6 semanas.",
    "Vegetativa 0–2 settimane: talee uniformi dalla stessa madre; attenzione ad aria e umidità in fioritura.": "Crecimiento vegetativo 0–2 semanas: esquejes uniformes de la misma madre; atención al aire y la humedad en floración.",
    "Vegetativa lunga: una sola pianta riempie la box.": "Crecimiento vegetativo largo: una sola planta llena la box.",
    "Box piccola per piante grandi: una sola pianta ben condotta.": "Box pequeña para plantas grandes: una sola planta bien guiada.",
    "Il vaso più grande che entra lasciando spazio per muoversi e irrigare.": "La maceta más grande que quepa dejando espacio para moverse y regar.",
    "Alternativa equilibrata compatibile con il living soil.": "Alternativa equilibrada compatible con el Living Soil.",
        "Con questa lampada il livello consigliato è vicino all’aria di partenza: l’arricchimento CO2 non serve.": "Con esta lámpara el nivel recomendado está cerca del aire de partida: el enriquecimiento de CO2 no hace falta.",
    "Target sopra 1.500 ppm: fuori dalle tabelle della guida Zio Wu. Oltre questo livello i benefici calano e serve monitoraggio continuo.": "Objetivo por encima de 1.500 ppm: fuera de las tablas de la guía Zio Wu. Más allá de este nivel los beneficios bajan y hace falta monitorización continua.",
    "Con estrazione forte continua la CO2 viene buttata fuori: il consumo esplode. L’arricchimento ha senso solo in box sigillata o con ricambio controllato.": "Con extracción fuerte continua el CO2 se expulsa: el consumo se dispara. El enriquecimiento solo tiene sentido en una box sellada o con recambio controlado.",
    "Con estrazione moderata gran parte della CO2 esce dalla box: valuta di ridurre il ricambio durante le ore di luce o di sigillare meglio.": "Con extracción moderada gran parte del CO2 sale de la box: valora reducir el recambio durante las horas de luz o sellar mejor.",
    "Sacchetti inefficaci con questo ricambio d’aria: la CO2 prodotta viene estratta prima di accumularsi.": "Bolsas ineficaces con este recambio de aire: el CO2 producido se extrae antes de acumularse.",
    "Box sigillata e target alto: usa un sensore CO2 con allarme e ventila prima di entrare o di lavorare a lungo nella box.": "Box sellada y objetivo alto: usa un sensor de CO2 con alarma y ventila antes de entrar o trabajar mucho tiempo en la box.",
    "rete non disponibile": "red no disponible"
  };
  var I18N_CORE = { en: I18N_EN, fr: I18N_FR, es: I18N_ES }; /* dizionari core per lingua */
  function t(s, vars) {
    var out = s;
    if (LANG !== 'it') {
      var extra = I18N_EXTRA[LANG] || {};
      if (extra[s] != null) out = extra[s];
      else if (I18N_CORE[LANG] && I18N_CORE[LANG][s] != null) out = I18N_CORE[LANG][s];
    }
    if (vars) out = out.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return out;
  }
  var MONTHS = {
    it: ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    fr: ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
    es: ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
  };
  var WEEKDAYS_SHORT = {
    it: ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'],
    en: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    fr: ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],
    es: ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']
  };
  function months() { return MONTHS[LANG] || MONTHS.it; }
  function weekdaysShort() { return WEEKDAYS_SHORT[LANG] || WEEKDAYS_SHORT.it; }
  function monthLabel(year, month1) { return months()[month1 - 1] + ' ' + year; }
  function decimalSep() { return LANG === 'en' ? '.' : ','; }

  /* ---------- Date (ISO yyyy-mm-dd, fuso locale, niente DST a mezzanotte UTC) ---------- */
  function parseDate(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  }
  function toISO(d) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }
  function addDays(iso, n) {
    var d = parseDate(iso); d.setUTCDate(d.getUTCDate() + n); return toISO(d);
  }
  function diffDays(a, b) { /* b - a in giorni */
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
  }
  function todayISO(now) {
    var d = now ? new Date(now) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = iso.split('-');
    if (LANG === 'en') return months()[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0];
    if (LANG === 'es') return (+p[2]) + ' de ' + months()[+p[1] - 1] + ' de ' + p[0];
    return (+p[2]) + ' ' + months()[+p[1] - 1] + ' ' + p[0];
  }
  function fmtShort(iso) {
    if (!iso) return '—';
    var p = iso.split('-');
    if (LANG === 'en') return p[1] + '/' + p[2] + '/' + p[0].slice(2);
    return p[2] + '/' + p[1] + '/' + p[0].slice(2);
  }
  function relLabel(fromISO, toISO) {
    var d = diffDays(fromISO, toISO);
    if (d < 0) return d === -1 ? t('Ieri') : t('{n} giorni fa', { n: Math.abs(d) });
    if (d === 0) return t('Oggi');
    if (d === 1) return t('Domani');
    if (d < 7) return t('Fra {n} giorni', { n: d });
    if (d <= 56) { var w = Math.round(d / 7); return w === 1 ? t('Fra {n} settimana', { n: w }) : t('Fra {n} settimane', { n: w }); }
    var m = Math.round(d / 30.44);
    return m === 1 ? t('Fra {n} mese', { n: m }) : t('Fra {n} mesi', { n: m });
  }

  /* ---------- Numeri ---------- */
  function fmtNum(n) {
    if (n == null || isNaN(n)) return '—';
    var r = Math.round(n * 100) / 100;
    return String(r).replace('.', decimalSep());
  }
  function fmtRange(min, max) {
    if (Math.abs(min - max) < 0.001) return fmtNum(min);
    return fmtNum(min) + '–' + fmtNum(max);
  }

  /* ---------- Cella dose ---------- */
  function cellValue(cell) { /* -> {min,max,opt,water} | null */
    if (cell == null) return null;
    if (cell === 'water') return { water: true };
    if (Array.isArray(cell)) return { min: cell[0], max: cell[1] };
    if (typeof cell === 'object') {
      if (cell.v === 'tab') return { tab: true, table: cell.table || null };
      if (Array.isArray(cell.v)) return { min: cell.v[0], max: cell.v[1], opt: !!cell.opt };
      return { min: cell.v, max: cell.v, opt: !!cell.opt };
    }
    return { min: cell, max: cell };
  }
  function cellText(cell) {
    var v = cellValue(cell);
    if (!v) return '';
    if (v.water) return t('Sola acqua');
    if (v.tab) return t('Compresse (per volume vaso)');
    return fmtRange(v.min, v.max) + (v.opt ? t(' (opzionale)') : '');
  }

  /* ---------- Dose calcolata per pianta ---------- */
  function top15Liters(diameterCm) {
    var r = diameterCm / 2;
    return Math.PI * r * r * 15 / 1000;
  }
  function tabletsFor(table, potLiters) {
    if (!table || potLiters == null) return null;
    for (var i = 0; i < table.length; i++) if (potLiters <= table[i][0]) return table[i][1];
    return null; /* oltre l'ultimo scaglione il produttore indica 1 ogni 10 L senza arrotondamento dichiarato: nessun numero inventato */
  }

  /* Restituisce {text, detail, warn} — text: dose principale; detail: totale ecc. */
  function doseFor(cell, row, plant, waterLiters) {
    var v = cellValue(cell);
    if (!v) return { text: '', detail: '', warn: '' };
    if (v.water) return { text: t('Sola acqua'), detail: '', warn: '' };
    var basis = row.doseBasis || 'water_ml_l';
    var count = (plant && plant.potCount) || 1;
    var potL = plant ? plant.potLiters : null;
    var dia = plant ? plant.potDiameterCm : null;
    var opt = v.opt ? t(' (opzionale)') : '';

    if (basis === 'water_ml_l' || basis === 'water_g_l') {
      var unit = basis === 'water_ml_l' ? 'ml/L' : 'g/L';
      var totUnit = basis === 'water_ml_l' ? 'ml' : 'g';
      var tx = fmtRange(v.min, v.max) + ' ' + unit + opt;
      var det = '';
      if (waterLiters) det = t('totale {r} {u} in {w} L d\u2019acqua', { r: fmtRange(v.min * waterLiters, v.max * waterLiters), u: totUnit, w: fmtNum(waterLiters) });
      return { text: tx, detail: det, warn: '' };
    }
    if (basis === 'drops_l') {
      var td = t('{r} gocce/L', { r: fmtRange(v.min, v.max) }) + opt;
      var dd = waterLiters ? t('totale {r} gocce in {w} L', { r: fmtRange(v.min * waterLiters, v.max * waterLiters), w: fmtNum(waterLiters) }) : '';
      return { text: td, detail: dd, warn: '' };
    }
    if (basis === 'plant_g' || basis === 'plant_ml') {
      var pu = basis === 'plant_g' ? 'g' : 'ml';
      var tp = t('{r} ' + pu + '/pianta', { r: fmtRange(v.min, v.max) }) + opt;
      var dp = count > 1 ? t('× {n} piante = {r} ' + pu + ' totali', { n: count, r: fmtRange(v.min * count, v.max * count) }) : '';
      return { text: tp, detail: dp, warn: '' };
    }
    if (basis === 'substrate_g_l') {
      var ts = t('{r} g/L di substrato', { r: fmtRange(v.min, v.max) }) + opt;
      var ds = '', ws = '';
      if (potL) {
        var perPot = t('{r} g/vaso', { r: fmtRange(v.min * potL, v.max * potL) });
        ds = perPot + (count > 1 ? t(' \u00d7 {n} = {r} g totali', { n: count, r: fmtRange(v.min * potL * count, v.max * potL * count) }) : '');
      } else ws = t('Imposta i litri del vaso per il totale in grammi');
      return { text: ts, detail: ds, warn: ws };
    }
    if (basis === 'pot_g') {
      var basisL = row.basisLiters || 56;
      var base = v.min; /* valore generatore per basisL */
      if (dia) {
        var vol = top15Liters(dia);
        var lo = vol * 1, hi = vol * 2;
        var txt = t('{r} g/vaso', { r: fmtNum(Math.round(lo)) + '\u2013' + fmtNum(Math.round(hi)) }) + opt;
        var det2 = t('primi 15 cm \u2248 {v} L \u00b7 riferimento {b} g/vaso {bl} L', { v: fmtNum(Math.round(vol * 10) / 10), b: fmtNum(base), bl: basisL });
        if (count > 1) det2 += t(' \u00b7 \u00d7 {n} = {lo}\u2013{hi} g totali', { n: count, lo: fmtNum(Math.round(lo) * count), hi: fmtNum(Math.round(hi) * count) });
        return { text: txt, detail: det2, warn: '' };
      }
      if (potL) {
        var scaled = base * potL / basisL;
        var loS = (row.rangePerBasis ? row.rangePerBasis[0] : base * 0.6) * potL / basisL;
        var hiS = (row.rangePerBasis ? row.rangePerBasis[1] : base * 1.2) * potL / basisL;
        if (v.max > v.min) { loS = v.min * potL / basisL; hiS = v.max * potL / basisL; scaled = (loS + hiS) / 2; }
        var txt2 = t('{r} g/vaso da {p} L', { r: (v.max > v.min ? fmtRange(Math.round(loS * 10) / 10, Math.round(hiS * 10) / 10) : fmtNum(scaled)), p: fmtNum(potL) }) + opt;
        var det3 = t('scalatura approssimativa dalla base {bl} L (intervallo {lo}\u2013{hi} g)', { bl: basisL, lo: fmtNum(loS), hi: fmtNum(hiS) });
        if (count > 1) det3 += t(' \u00b7 \u00d7 {n} = {r} g totali', { n: count, r: fmtNum(scaled * count) });
        if (potL === basisL) det3 = count > 1 ? t(' \u00d7 {n} = {r} g totali', { n: count, r: fmtNum(scaled * count) }).replace(/^\s+/, '') : '';
        return { text: txt2, detail: det3, warn: '' };
      }
      return { text: t('{r} g/vaso', { r: fmtNum(base) }) + opt, detail: '', warn: t('Dose per vaso {bl} L: imposta litri o diametro del vaso per la dose esatta', { bl: basisL }) };
    }
    if (basis === 'tablets_pot' || v.tab) {
      var table = v.table || row.tabletTable || [[5,1],[15,2],[25,3],[45,4],[50,5]];
      var n = tabletsFor(table, potL);
      if (n == null) return { text: t('Compresse per volume vaso'), detail: table.map(function (r) { return '\u2264' + r[0] + ' L: ' + r[1]; }).join(' \u00b7 ') + (potL ? t(' \u00b7 oltre {x} L: 1 ogni 10 L (arrotondamento non specificato dal produttore)', { x: table[table.length - 1][0] }) : ''), warn: potL ? t('Vaso oltre l\u2019ultima fascia dichiarata: vale la regola 1 ogni 10 L, senza numero esatto') : t('Imposta i litri del vaso per il numero di compresse') };
      return { text: n === 1 ? t('{n} compressa/vaso', { n: n }) : t('{n} compresse/vaso', { n: n }), detail: count > 1 ? t('\u00d7 {n} = {t} compresse totali', { n: count, t: n * count }) : '', warn: '' };
    }
    if (basis === 'mix_in') {
      return { text: cellText(cell), detail: row.mixNote || '', warn: '' };
    }
    return { text: cellText(cell), detail: '', warn: '' };
  }

  /* ---------- Timeline settimane di un segmento ---------- */
  function findVariant(brands, brandName, variantName) {
    var b = null, i;
    for (i = 0; i < brands.length; i++) if (brands[i].name === brandName || brands[i].id === brandName) b = brands[i];
    if (!b) return null;
    var v = null;
    for (i = 0; i < b.variants.length; i++) if (b.variants[i].name === variantName || b.variants[i].id === variantName) v = b.variants[i];
    if (!v && b.variants.length) v = b.variants[0];
    return v ? { brand: b, variant: v } : null;
  }

  /* weekDates: array di {index, phase:'crescita'|'fioritura'|'fine', num, start, basisText} */
  function weekDates(plant, seg, variant) {
    var veg = variant.vegWeeks, flo = variant.flowerWeeks;
    var startWeek = seg.startWeek || 0;
    var segStart = seg.startDate;
    var realSwitch = plant.switchDate && diffDays(segStart, plant.switchDate) >= 0 ? plant.switchDate : null;
    var plannedSwitch = plant.plannedSwitchDate || null;
    var switchDate, switchIsReal = false;
    if (startWeek < veg) {
      if (realSwitch) { switchDate = realSwitch; switchIsReal = true; }
      else if (plannedSwitch && diffDays(segStart, plannedSwitch) >= 0) switchDate = plannedSwitch;
      else switchDate = addDays(segStart, (veg - startWeek) * 7);
    } else {
      /* segmento che parte in fioritura */
      if (realSwitch) { switchDate = realSwitch; switchIsReal = true; }
      else switchDate = addDays(segStart, -(startWeek - veg) * 7);
    }
    var basis = switchIsReal ? t('switch {d}', { d: fmtShort(switchDate).slice(0, 5) }) : t('switch previsto {d}', { d: fmtShort(switchDate).slice(0, 5) });
    var out = [];
    for (var w = startWeek; w < veg + flo; w++) {
      var start;
      if (w < veg) start = addDays(segStart, (w - startWeek) * 7);
      else start = addDays(switchDate, (w - veg) * 7);
      out.push({
        index: w,
        phase: w < veg ? 'crescita' : 'fioritura',
        num: w < veg ? w + 1 : w - veg + 1,
        start: start,
        end: addDays(start, 6),
        basisText: basis
      });
    }
    out.push({ index: veg + flo, phase: 'fine', num: 0, start: addDays(switchDate, flo * 7), end: null, basisText: basis });
    return { weeks: out, switchDate: switchDate, switchIsReal: switchIsReal, basisText: basis };
  }

  function weekLabel(w) {
    if (w.phase === 'crescita') return t('Crescita {n}', { n: w.num });
    if (w.phase === 'fioritura') return t('Fioritura {n}', { n: w.num });
    return t('Fine ciclo');
  }

  /* ---------- Applicazioni generate ---------- */
  function appKey(plantId, segId, weekIndex, product) {
    return plantId + '|' + segId + '|' + weekIndex + '|' + product;
  }

  function computeApplications(plant, segments, brands, states, today) {
    var apps = [];
    var segs = segments.filter(function (s) { return s.plantId === plant.id; })
      .sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
    segs.forEach(function (seg, si) {
      var fv = findVariant(brands, seg.brand, seg.variant);
      if (!fv) return;
      var variant = fv.variant;
      var segEnd = si + 1 < segs.length ? segs[si + 1].startDate : null;
      var wd = weekDates(plant, seg, variant);
      wd.weeks.forEach(function (w) {
        if (segEnd && diffDays(w.start, segEnd) <= 0 && w.phase !== 'fine') {
          if (diffDays(w.start, segEnd) <= 0) return; /* settimana oltre il segmento successivo */
        }
        variant.rows.forEach(function (row) {
          if (row.reminder === false) return; /* righe complementari: in tabella, senza promemoria */
          var cell = w.phase === 'fine' ? row.end : row.weeks[w.index];
          var v = cellValue(cell);
          if (!v) return;
          var key = appKey(plant.id, seg.id, w.index, row.product);
          var st = states[key] || null;
          var effDate = st && st.status === 'postponed' && st.postponedTo ? st.postponedTo : w.start;
          var status;
          if (st && st.status === 'done') status = 'done';
          else if (st && st.status === 'skipped') status = 'skipped';
          else if (diffDays(effDate, today) > 0 && diffDays(w.start, today) >= 0 && w.phase !== 'fine') status = 'due'; /* settimana in corso o passata */
          else if (w.phase === 'fine' && diffDays(w.start, today) >= 0) status = 'due';
          else status = 'future';
          if (status !== 'done' && status !== 'skipped') {
            if (diffDays(w.start, today) >= 0) status = 'due';
            else status = 'future';
          }
          apps.push({
            key: key, plantId: plant.id, segmentId: seg.id,
            brand: fv.brand.name, variant: variant.name,
            product: row.product, group: row.group || '', application: row.application || '',
            doseBasis: row.doseBasis || 'water_ml_l', row: row, cell: cell,
            weekIndex: w.index, phase: w.phase, weekNum: w.num, weekLabel: weekLabel(w),
            date: w.start, weekEnd: w.end, effDate: effDate,
            basisText: w.basisText, switchDate: wd.switchDate, switchIsReal: wd.switchIsReal,
            status: status, state: st,
            isPast: diffDays(w.start, today) > 6 || (w.phase === 'fine' && diffDays(w.start, today) > 0)
          });
        });
      });
    });
    apps.sort(function (a, b) { return a.effDate < b.effDate ? -1 : a.effDate > b.effDate ? 1 : 0; });
    return apps;
  }

  function isDue(app, today) {
    if (app.status === 'done' || app.status === 'skipped') return false;
    return diffDays(app.date, today) >= 0;
  }
  function dueList(apps, today) { return apps.filter(function (a) { return isDue(a, today); }); }
  function upcomingList(apps, today, days) {
    return apps.filter(function (a) {
      if (a.status === 'done' || a.status === 'skipped') return false;
      var d = diffDays(today, a.effDate);
      return d > 0 && d <= days;
    });
  }
  function nextApplication(apps, today) {
    var fut = apps.filter(function (a) { return a.status !== 'done' && a.status !== 'skipped' && diffDays(today, a.effDate) > 0; });
    return fut.length ? fut[0] : null;
  }

  /* Settimana corrente di una pianta (per scheda) */
  function currentWeek(plant, segments, brands, today) {
    var segs = segments.filter(function (s) { return s.plantId === plant.id && diffDays(s.startDate, today) >= 0; })
      .sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
    if (!segs.length) return null;
    var seg = segs[segs.length - 1];
    var fv = findVariant(brands, seg.brand, seg.variant);
    if (!fv) return null;
    var wd = weekDates(plant, seg, fv.variant);
    var cur = null;
    wd.weeks.forEach(function (w) {
      if (diffDays(w.start, today) >= 0) cur = w;
    });
    if (!cur) return null;
    return { segment: seg, brand: fv.brand, variant: fv.variant, week: cur, label: weekLabel(cur), basisText: wd.basisText, switchDate: wd.switchDate, switchIsReal: wd.switchIsReal };
  }

  /* ---------- Calcolatore substrato ---------- */
  var SUBSTRATE_PRESETS = [
    { id: 'coots', name: 'Living Soil Coots', components: { torba: 33, aerazione: 33, compost: 17, humus: 17 }, amendments: true, desc: 'Il living soil classico: suolo vivo completo, solo acqua e top-dress. Per vasi grandi.', note: 'Terzi uguali: torba/cocco bufferizzato, aerazione, compost+humus (humus 10–20% del totale). Maturazione 2–4 settimane.' },
    { id: 'kis', name: 'Living Soil KIS', components: { torba: 50, aerazione: 33, compost: 9, humus: 8 }, amendments: true, desc: 'Living soil più leggero: più base e meno compost. Per chi inizia col suolo vivo.', note: 'Variante KIS Organics: 50% torba, 33% aerazione, 17% compost/humus.' },
    { id: 'cocco-perlite', name: 'Cocco + perlite', components: { cocco: 70, aerazione: 30 }, amendments: false, desc: 'Cocco inerte e drenante: nutrimento tutto dalla fertirrigazione. Per controllo totale.', note: 'Cocco bufferizzato; valutare CalMag; pH 5,8–6,0.' },
    { id: 'cocco-perlite-humus', name: 'Cocco + perlite + humus', components: { cocco: 50, aerazione: 30, humus: 20 }, amendments: false, desc: 'Cocco con humus: base organo-minerale più tollerante. Per fertirrigazione con rete di sicurezza.', note: 'Base organo-minerale con humus.' },
    { id: 'terra-potenziata', name: 'Terra organica potenziata', components: { torba: 60, aerazione: 20, humus: 20 }, amendments: true, desc: 'Terra leggera arricchita di humus: semplice e perdonante. Per organico senza living soil completo.', note: 'Torba/light mix con humus e ammendanti leggeri.' }
  ];
  var COMPONENT_LABELS = { cocco: 'Cocco', torba: 'Torba / light mix', aerazione: 'Perlite / pomice (aerazione)', humus: 'Humus di lombrico', compost: 'Compost', biochar: 'Biochar', vermiculite: 'Vermiculite' };
  /* Ammendanti Coots per litro di mix: ml e grammi approssimativi dichiarati */
  var AMENDMENTS = [
    { name: 'Farina di kelp', mlPerL: 4.2, gPerMl: 0.6 },
    { name: 'Farina di neem/karanja', mlPerL: 4.2, gPerMl: 0.6 },
    { name: 'Farina di granchio/crostacei', mlPerL: 4.2, gPerMl: 0.6 },
    { name: 'Polvere di roccia basaltica', mlPerL: 25, mlRange: [17, 33], gPerMl: 1.2 },
    { name: 'Gesso', mlPerL: 8.3, gPerMl: 0.9 },
    { name: 'Farina di conchiglie d\u2019ostrica', mlPerL: 8.3, gPerMl: 1.0 }
  ];
  function substrateCalc(componentsPct, totalLiters, potLiters) {
    var sum = 0, k;
    for (k in componentsPct) sum += componentsPct[k];
    var rows = [], warnings = [];
    for (k in componentsPct) {
      if (!componentsPct[k]) continue;
      rows.push({ key: k, label: t(COMPONENT_LABELS[k] || k), pct: componentsPct[k], liters: totalLiters * componentsPct[k] / 100 });
    }
    if (Math.round(sum) !== 100) warnings.push(t('Le percentuali sommano {s}%: devono fare 100%.', { s: fmtNum(sum) }));
    var aer = componentsPct.aerazione || 0;
    var hum = (componentsPct.humus || 0) + (componentsPct.compost || 0);
    if (aer < 20) warnings.push(t('Aerazione sotto il 20%: rischio compattamento e scarso drenaggio.'));
    if (hum > 30) warnings.push(t('Humus/compost sopra il 30%: miscela pesante, valutare pi\u00f9 aerazione.'));
    return { rows: rows, warnings: warnings, sum: sum };
  }
  /* Cucchiaio da tavola = 15 ml (conversione dichiarata in UI) */
  var TBSP_ML = 15;
  function amendmentsCalc(totalLiters) {
    return AMENDMENTS.map(function (a) {
      var ml = a.mlPerL * totalLiters;
      var out = { name: t(a.name), ml: ml, grams: ml * a.gPerMl, tbsp: ml / TBSP_ML };
      if (a.mlRange) { out.mlMin = a.mlRange[0] * totalLiters; out.mlMax = a.mlRange[1] * totalLiters; out.gMin = out.mlMin * a.gPerMl; out.gMax = out.mlMax * a.gPerMl; out.tbspMin = out.mlMin / TBSP_ML; out.tbspMax = out.mlMax / TBSP_ML; }
      return out;
    });
  }

  /* ---------- Magazzino prodotti (v1.21) ----------
     Giacenze locali con consumo automatico dalle applicazioni "Fatto".
     Unità ammesse: ml, L, g, kg, pezzi. Conversioni solo dentro la stessa
     famiglia (ml↔L, g↔kg); le gocce si stimano a 20 gocce ≈ 1 ml (dichiarato). */
  var STOCK_UNITS = ['ml', 'L', 'g', 'kg', 'pezzi'];
  var DROPS_PER_ML = 20; /* stima dichiarata: 20 gocce ≈ 1 ml */
  var SHOPPING_DEFAULT_WATER_L = 10; /* default dichiarato se mancano volume registrato e litri vaso */
  function unitFamily(u) { return (u === 'ml' || u === 'L') ? 'volume' : (u === 'g' || u === 'kg') ? 'peso' : 'pezzi'; }
  function convertAmount(amount, fromUnit, toUnit) {
    if (amount == null || isNaN(amount)) return null;
    if (fromUnit === toUnit) return amount;
    if (unitFamily(fromUnit) !== unitFamily(toUnit)) return null;
    var base = { ml: 1, L: 1000, g: 1, kg: 1000, pezzi: 1 };
    return amount * base[fromUnit] / base[toUnit];
  }
  function stockKey(brand, product) {
    return String(brand || '').trim().toLowerCase() + '|' + String(product || '').trim().toLowerCase();
  }
  function findStockItem(inventory, brand, product) {
    var k = stockKey(brand, product);
    var list = inventory || [];
    for (var i = 0; i < list.length; i++) if (stockKey(list[i].brand, list[i].product) === k) return list[i];
    return null;
  }
  function stockStatus(item) {
    if (!item) return 'assente';
    var q = +item.quantity || 0;
    if (q <= 0) return 'esaurito';
    if (item.threshold != null && q <= +item.threshold) return 'basso';
    return 'ok';
  }
  function lowStockItems(inventory) {
    return (inventory || []).filter(function (it) { var s = stockStatus(it); return s === 'basso' || s === 'esaurito'; });
  }
  function catalogProducts(brands) {
    var out = [], seen = {};
    (brands || []).forEach(function (b) {
      (b.products || []).forEach(function (p) {
        var k = stockKey(b.name, p.name);
        if (seen[k]) return; seen[k] = true;
        out.push({ brand: b.name, product: p.name, group: p.group || '', application: p.application || '', doseBasis: p.doseBasis || 'water_ml_l', formats: productFormats(p), formatsNote: p.formatsNote || '' });
      });
      (b.variants || []).forEach(function (v) {
        (v.rows || []).forEach(function (r) {
          var k = stockKey(b.name, r.product);
          if (seen[k]) return; seen[k] = true;
          out.push({ brand: b.name, product: r.product, group: r.group || '', application: r.application || '', doseBasis: r.doseBasis || 'water_ml_l' });
        });
      });
    });
    out.sort(function (a, b) { return a.brand === b.brand ? (a.product < b.product ? -1 : 1) : (a.brand < b.brand ? -1 : 1); });
    return out;
  }
  /* Formati ufficiali delle confezioni (v1.26, dati produttore nel dataset):
     ogni formato è {qty, unit} con unit tra STOCK_UNITS; flag facoltativi:
     ab = venduto come set A+B (qty per componente), variant = nome variante kit. */
  function productFormats(p) {
    if (!p || !Array.isArray(p.formats)) return [];
    return p.formats.filter(function (f) { return f && isFinite(+f.qty) && +f.qty > 0 && STOCK_UNITS.indexOf(f.unit) >= 0; });
  }
  function formatLabel(f) {
    if (!f) return '';
    var s = fmtNum(+f.qty) + ' ' + f.unit;
    if (f.variant) s = f.variant + ' · ' + s;
    if (f.ab) s += ' A+B (' + t('per componente') + ')';
    if (f.kit) s += ' (' + t('nel kit') + ')';
    return s;
  }
  function formatPreset(f) {
    if (!f || STOCK_UNITS.indexOf(f.unit) < 0 || !(+f.qty > 0)) return null;
    return { quantity: +f.qty, unit: f.unit };
  }
  function defaultUnitForBasis(basis) {
    if (basis === 'water_ml_l' || basis === 'drops_l' || basis === 'plant_ml') return 'ml';
    if (basis === 'tablets_pot') return 'pezzi';
    return 'g';
  }
  /* Quantità consumata da un'applicazione, in unità canonica (ml, g, pezzi).
     Restituisce {amount (proposta: centro intervallo), min, max, unit, exact, estimated} o null. */
  function consumptionFor(app, plant, waterLiters) {
    if (!app || !plant) return null;
    var v = cellValue(app.cell);
    if (!v || v.water) return null;
    var basis = app.doseBasis || (app.row && app.row.doseBasis) || 'water_ml_l';
    var count = plant.potCount || 1;
    var potL = plant.potLiters, dia = plant.potDiameterCm;
    function range(min, max, unit, exact) {
      return { amount: (min + max) / 2, min: min, max: max, unit: unit, exact: !!exact, estimated: !exact };
    }
    if (basis === 'water_ml_l' || basis === 'water_g_l') {
      if (!waterLiters) return null;
      return range(v.min * waterLiters, v.max * waterLiters, basis === 'water_ml_l' ? 'ml' : 'g', v.min === v.max);
    }
    if (basis === 'drops_l') {
      if (!waterLiters) return null;
      return range(v.min * waterLiters / DROPS_PER_ML, v.max * waterLiters / DROPS_PER_ML, 'ml', false);
    }
    if (basis === 'substrate_g_l') {
      if (!potL) return null;
      return range(v.min * potL * count, v.max * potL * count, 'g', v.min === v.max);
    }
    if (basis === 'plant_g' || basis === 'plant_ml') {
      return range(v.min * count, v.max * count, basis === 'plant_g' ? 'g' : 'ml', v.min === v.max);
    }
    if (basis === 'pot_g') {
      var row = app.row || {};
      var basisL = row.basisLiters || 56;
      if (dia) {
        var vol = top15Liters(dia);
        return range(vol * count, vol * 2 * count, 'g', false);
      }
      if (potL) {
        if (v.max > v.min) return range(v.min * potL / basisL * count, v.max * potL / basisL * count, 'g', false);
        return range(v.min * potL / basisL * count, v.min * potL / basisL * count, 'g', potL === basisL);
      }
      return range(v.min * count, v.min * count, 'g', false);
    }
    if (basis === 'tablets_pot' || v.tab) {
      var table = v.table || (app.row && app.row.tabletTable) || [[5, 1], [15, 2], [25, 3], [45, 4], [50, 5]];
      var n = tabletsFor(table, potL);
      if (n == null) return null;
      return range(n * count, n * count, 'pezzi', true);
    }
    return null; /* mix_in e basi non quantificabili: nessun numero inventato */
  }
  /* Scala una quantità (nell'unità del prodotto) dalla giacenza.
     Restituisce {quantity, movement} senza mutare l'input. */
  function applyStockConsumption(item, amountInItemUnit, meta) {
    meta = meta || {};
    var before = +item.quantity || 0;
    var amt = Math.max(0, +amountInItemUnit || 0);
    var after = Math.max(0, Math.round((before - amt) * 1000) / 1000);
    var movement = {
      id: meta.id != null ? meta.id : null, itemId: item.id,
      date: meta.date || null, type: 'consumo',
      amount: amt, unit: item.unit, before: before, after: after,
      clamped: amt > before,
      plantId: meta.plantId != null ? meta.plantId : null,
      plantName: meta.plantName || '', brand: item.brand, product: item.product,
      appKey: meta.appKey || null
    };
    return { quantity: after, movement: movement };
  }
  function lastWaterLiters(logs, plantId) {
    var best = null;
    (logs || []).forEach(function (l) {
      if (l.plantId === plantId && l.waterLiters) {
        if (!best || l.date >= best.date) best = l;
      }
    });
    return best ? +best.waterLiters : null;
  }
  /* Volume d'acqua stimato per un'applicazione in lista spesa:
     ultimo volume registrato per la pianta, altrimenti 5% del substrato
     totale (riferimento living soil dichiarato), altrimenti default 10 L. */
  function shoppingWaterLiters(plant, logs) {
    var last = lastWaterLiters(logs, plant.id);
    if (last) return { liters: last, basis: 'ultimo-registrato' };
    if (plant.potLiters) return { liters: Math.round((plant.potCount || 1) * plant.potLiters * 0.05 * 10) / 10, basis: 'cinque-percento-substrato' };
    return { liters: SHOPPING_DEFAULT_WATER_L, basis: 'default' };
  }
  /* Lista della spesa: fabbisogno delle applicazioni non fatte/saltate con
     data effettiva entro le prossime `weeks` settimane (scadute incluse),
     confrontato con le giacenze. Quantità = stime dichiarate. */
  function shoppingList(apps, plants, inventory, logs, today, weeks) {
    var horizon = addDays(today, (weeks || 4) * 7);
    var byId = {};
    (plants || []).forEach(function (p) { byId[p.id] = p; });
    var agg = {};
    (apps || []).forEach(function (a) {
      if (a.status === 'done' || a.status === 'skipped') return;
      if (diffDays(a.effDate, horizon) <= 0) return; /* oltre l'orizzonte */
      var plant = byId[a.plantId];
      if (!plant) return;
      var isWater = a.doseBasis === 'water_ml_l' || a.doseBasis === 'water_g_l' || a.doseBasis === 'drops_l';
      var w = isWater ? shoppingWaterLiters(plant, logs) : null;
      var c = consumptionFor(a, plant, w ? w.liters : null);
      if (!c) return;
      var k = stockKey(a.brand, a.product);
      if (!agg[k]) agg[k] = { brand: a.brand, product: a.product, unit: c.unit, needMin: 0, needMax: 0, applications: 0, waterBasis: w ? w.basis : null, estimated: false };
      agg[k].needMin += c.min; agg[k].needMax += c.max; agg[k].applications++;
      if (c.estimated) agg[k].estimated = true;
      if (w && agg[k].waterBasis !== w.basis) agg[k].waterBasis = 'mista';
    });
    var rows = [];
    Object.keys(agg).forEach(function (k) {
      var r = agg[k];
      var needMid = (r.needMin + r.needMax) / 2;
      var item = findStockItem(inventory, r.brand, r.product);
      var stock = item ? convertAmount(+item.quantity || 0, item.unit, r.unit) : 0;
      if (stock == null) stock = 0;
      var missing = Math.max(0, Math.round((needMid - stock) * 1000) / 1000);
      var status = !item ? 'mancante' : (missing > 0 ? 'mancante' : (stockStatus(item) !== 'ok' ? 'in-esaurimento' : 'ok'));
      rows.push({
        brand: r.brand, product: r.product, unit: r.unit,
        needMin: Math.round(r.needMin * 1000) / 1000, needMax: Math.round(r.needMax * 1000) / 1000, needMid: Math.round(needMid * 1000) / 1000,
        stock: Math.round(stock * 1000) / 1000, stockUnit: item ? item.unit : null,
        missing: missing, status: status, inStock: !!item,
        applications: r.applications, waterBasis: r.waterBasis, estimated: true
      });
    });
    rows.sort(function (a, b) {
      var rank = { mancante: 0, 'in-esaurimento': 1, ok: 2 };
      return rank[a.status] - rank[b.status] || (a.brand === b.brand ? (a.product < b.product ? -1 : 1) : (a.brand < b.brand ? -1 : 1));
    });
    return { rows: rows, horizon: horizon, weeks: weeks || 4 };
  }
  function stockLevelPct(item) {
    var q = +item.quantity || 0;
    if (q <= 0) return 0;
    var th = +item.threshold || 0;
    var full = Math.max(th * 4, q, 1);
    return Math.min(100, Math.round(q / full * 100));
  }

  /* ---------- Backup: normalizzazione import (formato APK + formato Muse) ---------- */
  var LOG_TYPE_MAP = {
    'cloni-semi': 'cloni-semi', 'trapianto': 'travaso', 'travaso': 'travaso', 'training': 'training',
    'switch-12-12': 'switch', 'switch': 'switch', 'irrigazione': 'irrigazione', 'concimazione': 'concimazione',
    'top-dress': 'top-dress', 'potatura': 'potatura', 'raccolta': 'raccolta', 'osservazione': 'osservazione', 'altro': 'altro'
  };
  function normalizeImport(data) {
    if (!data || typeof data !== 'object') throw new Error('File non valido');
    var plantsRaw = data.plants || [];
    var logsRaw = data.logs || data.log_entries || data.logEntries || [];
    var segsRaw = data.segments || data.plant_brand_segments || data.brandSegments || [];
    var tasksRaw = data.tasks || [];
    var mixesRaw = data.mixes || data.saved_mixes || data.savedMixes || [];
    var statesRaw = data.applicationStates || data.application_states || [];
    var plants = plantsRaw.map(function (p) {
      return {
        id: p.id, name: p.name || 'Pianta', strain: p.strain || '', color: p.color || '#059669',
        phase: p.phase || 'vegetativa', phaseStartDate: p.phaseStartDate || p.startDate || null,
        startDate: p.startDate || p.phaseStartDate || null,
        switchDate: p.switchDate || null, plannedSwitchDate: p.plannedSwitchDate || null,
        potCount: p.potCount != null ? p.potCount : 1, potLiters: p.potLiters != null ? p.potLiters : null,
        potDiameterCm: p.potDiameterCm != null ? p.potDiameterCm : null,
        method: p.method || '', notes: p.notes || '', humidityDays: p.humidityDays != null ? p.humidityDays : null,
        plantType: PLANT_TYPES[p.plantType] ? p.plantType : null,
        motherId: p.motherId != null ? p.motherId : null
      };
    });
    var logs = logsRaw.map(function (l) {
      return {
        id: l.id, plantId: l.plantId, date: l.date, type: LOG_TYPE_MAP[l.type] || 'altro',
        notes: l.notes || '', waterLiters: l.waterLiters != null ? l.waterLiters : null,
        ec: l.ec != null ? l.ec : null, ph: l.ph != null ? l.ph : null,
        photo: typeof l.photo === 'string' && l.photo.indexOf('data:image/') === 0 ? l.photo : null
      };
    });
    var cloneBatches = (data.cloneBatches || data.clone_batches || []).map(function (b) {
      return {
        id: b.id, motherId: b.motherId, date: b.date, count: b.count || 0,
        rootedCount: b.rootedCount || 0, notes: b.notes || '',
        check7Days: b.check7Days != null ? b.check7Days : 7, check14Days: b.check14Days != null ? b.check14Days : 14
      };
    });
    var lots = (data.lots || data.postHarvestLots || []).map(function (l) {
      return {
        id: l.id, plantId: l.plantId, harvestDate: l.harvestDate || null,
        freshWeightG: l.freshWeightG != null ? l.freshWeightG : null,
        dryWeightG: l.dryWeightG != null ? l.dryWeightG : null,
        phase: ['essiccazione', 'concia', 'concluso'].indexOf(l.phase) >= 0 ? l.phase : 'essiccazione',
        cureStart: l.cureStart || null,
        readings: Array.isArray(l.readings) ? l.readings : [],
        jars: Array.isArray(l.jars) ? l.jars : [],
        burps: Array.isArray(l.burps) ? l.burps : [],
        notes: l.notes || ''
      };
    });
    var segments = segsRaw.map(function (s) {
      return { id: s.id, plantId: s.plantId, brand: s.brand, variant: s.variant || '', startDate: s.startDate, startWeek: s.startWeek || 0 };
    });
    var tasks = tasksRaw.map(function (t) {
      return { id: t.id, plantId: t.plantId != null ? t.plantId : null, title: t.title || t.text || 'Promemoria', date: t.date || t.dueDate || null, repeatDays: t.repeatDays || t.intervalDays || null, done: !!t.done };
    });
    var mixes = mixesRaw.map(function (m) {
      return { id: m.id, name: m.name || 'Mix', totalLiters: m.totalLiters || null, components: m.components || [], amendments: !!m.amendments, presetId: m.presetId || null };
    });
    var states = {};
    if (Array.isArray(statesRaw)) {
      statesRaw.forEach(function (s) {
        var key = s.key || appKey(s.plantId, s.segmentId, s.weekIndex, s.product);
        states[key] = { status: s.status, postponedTo: s.postponedTo || null, logId: s.logId != null ? s.logId : null, date: s.date || null };
      });
    } else if (statesRaw && typeof statesRaw === 'object') {
      Object.keys(statesRaw).forEach(function (k) { states[k] = statesRaw[k]; });
    }
    var inventory = (data.inventory || data.stock || []).map(function (it) {
      return {
        id: it.id, brand: it.brand || '', product: it.product || it.name || '',
        catalog: !!it.catalog,
        quantity: it.quantity != null ? +it.quantity : 0,
        unit: STOCK_UNITS.indexOf(it.unit) >= 0 ? it.unit : 'ml',
        threshold: it.threshold != null ? +it.threshold : 0,
        expiry: it.expiry || null, notes: it.notes || ''
      };
    });
    var stockMovements = (data.stockMovements || data.stock_movements || []).map(function (m) {
      return {
        id: m.id, itemId: m.itemId, date: m.date || null, type: m.type || 'consumo',
        amount: m.amount != null ? +m.amount : 0, unit: m.unit || 'ml',
        before: m.before != null ? +m.before : null, after: m.after != null ? +m.after : null,
        clamped: !!m.clamped, plantId: m.plantId != null ? m.plantId : null,
        plantName: m.plantName || '', brand: m.brand || '', product: m.product || '',
        appKey: m.appKey || null
      };
    });
    /* Ricostruisci stati "done" dai log di concimazione collegati se assenti */
    return { plants: plants, logs: logs, segments: segments, tasks: tasks, mixes: mixes, states: states, settings: data.settings || null, cloneBatches: cloneBatches, lots: lots, inventory: inventory, stockMovements: stockMovements };
  }
  function buildExport(state, nowISO) {
    return {
      app: 'coltivazione-cannabis', formatVersion: 1, exportedAt: nowISO || new Date().toISOString(),
      plants: state.plants, logs: state.logs, segments: state.segments, tasks: state.tasks,
      mixes: state.mixes, cloneBatches: state.cloneBatches || [], lots: state.lots || [],
      inventory: state.inventory || [], stockMovements: state.stockMovements || [],
      applicationStates: Object.keys(state.states || {}).map(function (k) {
        var s = state.states[k]; return { key: k, status: s.status, postponedTo: s.postponedTo || null, logId: s.logId != null ? s.logId : null, date: s.date || null };
      }),
      settings: state.settings || {}
    };
  }

  /* ---------- Aggiornamenti app ---------- */
  function parseManifest(data) {
    if (!data || typeof data !== 'object') return null;
    var code = parseInt(data.versionCode, 10);
    if (!code || code < 1) return null;
    var url = typeof data.apkUrl === 'string' ? data.apkUrl.trim() : '';
    if (!/^https:\/\//i.test(url)) return null;
    var min = parseInt(data.minVersionCode, 10);
    return {
      versionCode: code,
      versionName: typeof data.versionName === 'string' && data.versionName ? data.versionName : String(code),
      apkUrl: url,
      notes: typeof data.notes === 'string' ? data.notes : '',
      minVersionCode: min >= 1 ? min : null
    };
  }
  /* -> {status:'update'|'current'|'invalid', manifest, forced} */
  function evaluateUpdate(data, currentCode) {
    var m = parseManifest(data);
    if (!m) return { status: 'invalid', manifest: null, forced: false };
    if (m.versionCode > currentCode) {
      return { status: 'update', manifest: m, forced: m.minVersionCode != null && currentCode < m.minVersionCode };
    }
    return { status: 'current', manifest: m, forced: false };
  }
  /* Stato persistente "aggiornamento disponibile": vale solo finché il versionCode
     salvato è maggiore di quello installato; a installazione avvenuta (locale >= manifest) si azzera. */
  function normalizeAvailableUpdate(saved, currentCode) {
    var m = parseManifest(saved);
    if (!m) return null;
    if (m.versionCode <= currentCode) return null;
    return {
      versionCode: m.versionCode, versionName: m.versionName, apkUrl: m.apkUrl, notes: m.notes,
      minVersionCode: m.minVersionCode,
      forced: m.minVersionCode != null && currentCode < m.minVersionCode,
      foundAt: saved && saved.foundAt ? saved.foundAt : null
    };
  }
  var AUTO_CHECK_RESUME_INTERVAL_MS = 5 * 60 * 1000; /* throttle solo per i resume ravvicinati: 5 minuti */
  /* Decisione controllo automatico aggiornamenti.
     session: { coldStart, lastAttemptMs, lastSucceeded } = stato in memoria della sessione corrente.
     - Avvio a freddo: sempre, senza throttle (il badge deve comparire da solo all'apertura).
     - Resume: mai throttlato se in questa sessione non c'è ancora stato un controllo automatico
       riuscito (mai fatto, oppure ultimo tentativo fallito).
     - Resume dopo un successo: al massimo una volta ogni 5 minuti. */
  function shouldAutoCheckNow(session, nowMs) {
    if (!session || session.coldStart) return true;
    if (!session.lastSucceeded) return true;
    if (!session.lastAttemptMs) return true;
    return (nowMs - session.lastAttemptMs) >= AUTO_CHECK_RESUME_INTERVAL_MS;
  }
  /* Corpo manifest: oggetto già parsato oppure stringa JSON (CapacitorHttp/fetch testuale) */
  function parseManifestBody(data) {
    if (data && typeof data === 'object') return data;
    if (typeof data === 'string') {
      try { var parsed = JSON.parse(data); return parsed && typeof parsed === 'object' ? parsed : null; } catch (e) { return null; }
    }
    return null;
  }
  /* -> evaluateUpdate oppure {status:'error', kind:'http', httpStatus} / {status:'invalid'} */
  function interpretManifestResponse(status, data, currentCode) {
    if (!(status >= 200 && status < 300)) return { status: 'error', kind: 'http', httpStatus: status || 0, manifest: null, forced: false };
    var body = parseManifestBody(data);
    if (!body) return { status: 'invalid', manifest: null, forced: false };
    return evaluateUpdate(body, currentCode);
  }
  function withTimeout(promise, timeoutMs) {
    if (!timeoutMs || timeoutMs <= 0) return promise;
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, timeoutMs);
      Promise.resolve(promise).then(function (v) { if (!done) { done = true; clearTimeout(timer); resolve(v); } },
        function (e) { if (!done) { done = true; clearTimeout(timer); reject(e); } });
    });
  }
  /* Scarica e interpreta il manifest provando i trasporti in ordine:
     1) CapacitorHttp nativo (deps.nativeHttp.request) — niente limiti CORS della WebView;
     2) fetch WebView (deps.fetchImpl).
     Se un trasporto fallisce (eccezione, timeout, HTTP non 2xx, corpo non valido) si prova il successivo.
     Esito finale in caso di fallimento totale: 'invalid' se un corpo 2xx non era un manifest valido,
     'error' kind 'http' se è arrivata una risposta HTTP non 2xx, altrimenti 'error' kind 'network'. */
  async function loadManifest(url, deps) {
    deps = deps || {};
    var currentCode = deps.currentCode || 0;
    var timeoutMs = deps.timeoutMs != null ? deps.timeoutMs : 10000;
    var sawInvalid = false, sawHttp = 0, lastMessage = '';
    async function tryNative() {
      var res = await withTimeout(deps.nativeHttp.request({
        url: url, method: 'GET', headers: { Accept: 'application/json' },
        responseType: 'json', connectTimeout: timeoutMs, readTimeout: timeoutMs
      }), timeoutMs);
      return interpretManifestResponse(res && res.status, res && res.data, currentCode);
    }
    async function tryFetch() {
      var ctrl = null, timer = null, signal;
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController(); signal = ctrl.signal;
        timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
      }
      try {
        var r = await withTimeout(deps.fetchImpl(url, { cache: 'no-store', signal: signal }), timeoutMs);
        if (!(r && r.status >= 200 && r.status < 300)) return interpretManifestResponse(r && r.status, null, currentCode);
        var data;
        if (r && typeof r.json === 'function') { try { data = await r.json(); } catch (e) { return { status: 'invalid', manifest: null, forced: false }; } }
        else if (r && typeof r.text === 'function') data = await r.text();
        else data = r && r.data;
        return interpretManifestResponse(r.status, data, currentCode);
      } finally { if (timer) clearTimeout(timer); }
    }
    var transports = [];
    if (deps.nativeHttp && typeof deps.nativeHttp.request === 'function') transports.push({ name: 'native', run: tryNative });
    if (typeof deps.fetchImpl === 'function') transports.push({ name: 'fetch', run: tryFetch });
    for (var i = 0; i < transports.length; i++) {
      try {
        var out = await transports[i].run();
        if (out.status === 'update' || out.status === 'current') { out.via = transports[i].name; return out; }
        if (out.status === 'invalid') sawInvalid = true;
        else if (out.kind === 'http') sawHttp = out.httpStatus;
      } catch (e) {
        lastMessage = e && e.message ? e.message : 'rete non disponibile';
      }
    }
    if (sawInvalid) return { status: 'invalid', manifest: null, forced: false };
    if (sawHttp) return { status: 'error', kind: 'http', httpStatus: sawHttp, message: t('Risposta {s}', { s: sawHttp }), manifest: null, forced: false };
    return { status: 'error', kind: 'network', message: lastMessage || t('rete non disponibile'), manifest: null, forced: false };
  }

  /* ---------- Ambiente: VPD e DLI ---------- */
  /* Pressione di vapore saturo (Tetens), kPa */
  function svpKpa(tC) { return 0.61078 * Math.exp((17.27 * tC) / (tC + 237.3)); }
  /* VPD foglia = SVP(Tfoglia) - SVP(Taria) * UR/100 ; offset foglia tipico -2°C (dichiarato, modificabile) */
  function vpdLeafKpa(airTempC, rhPct, leafOffsetC) {
    var off = leafOffsetC == null ? -2 : leafOffsetC;
    var leafT = airTempC + off;
    return svpKpa(leafT) - svpKpa(airTempC) * (rhPct / 100);
  }
  function dliMol(ppfd, hours) { return ppfd * hours * 0.0036; }
  /* Fasce di riferimento dichiarate (fonti tecniche: vedi guida VPD/DLI) */
  var VPD_TARGETS = [
    { id: 'cloni', label: 'Germinazione e cloni', min: 0.4, max: 0.8 },
    { id: 'vegetativa', label: 'Vegetativa', min: 0.8, max: 1.2 },
    { id: 'fioritura-precoce', label: 'Fioritura precoce', min: 1.0, max: 1.3 },
    { id: 'fioritura-tardiva', label: 'Fioritura tardiva', min: 1.2, max: 1.6 }
  ];
  var DLI_TARGETS = [
    { id: 'cloni', label: 'Cloni e piantine', min: 6, max: 20 },
    { id: 'vegetativa', label: 'Vegetativa', min: 20, max: 40 },
    { id: 'fioritura', label: 'Fioritura', min: 30, max: 50 }
  ];
  function rangeStatus(value, min, max) {
    if (value < min) return 'sotto';
    if (value > max) return 'sopra';
    return 'in fascia';
  }
  /* Interi con separatore migliaia per locale (PPFD, CO2, PPF) */
  function fmtInt(n) {
    if (n == null || isNaN(n)) return '—';
    var sep = LANG === 'en' ? ',' : (LANG === 'fr' ? ' ' : '.');
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }
  function fmtIntRange(min, max) {
    if (Math.abs(min - max) < 0.001) return fmtInt(min);
    return fmtInt(min) + '–' + fmtInt(max);
  }

  /* ---------- Illuminazione: tabelle operative (guida Zio Wu / IBLABS) ---------- */
  var LIGHT_PHASES = [
    { id: 'emergenza', label: 'Emergenza / Talee', vpdPhase: 'cloni', hours: 18 },
    { id: 'vegetativa', label: 'Vegetativa', vpdPhase: 'vegetativa', hours: 18 },
    { id: 'fioritura', label: 'Fioritura', vpdPhase: 'fioritura-tardiva', hours: 12 }
  ];
  function lightConfig(lighting, effId, watts) {
    if (!lighting || !lighting.efficiencies) return null;
    var e = lighting.efficiencies.find(function (x) { return x.id === effId; }) || lighting.efficiencies[0];
    if (!e) return null;
    var p = e.powers.find(function (x) { return x.w === watts; }) || e.powers[0];
    return p ? { eff: e, power: p } : null;
  }
  function lightCell(lighting, effId, watts, phaseId) {
    var cfg = lightConfig(lighting, effId, watts);
    if (!cfg) return null;
    var cell = cfg.power.phases[phaseId];
    return cell ? { eff: cfg.eff, power: cfg.power, phase: LIGHT_PHASES.find(function (x) { return x.id === phaseId; }) || LIGHT_PHASES[0], cell: cell } : null;
  }
  /* PPFD centrale della fascia (per precompilare il calcolatore DLI), arrotondato a 10 */
  function lightMidPpfd(cell) {
    if (!cell || !cell.ppfd) return null;
    return Math.round(((cell.ppfd[0] + cell.ppfd[1]) / 2) / 10) * 10;
  }

  /* ---------- Spazio e vasi (v1.19): pianificatore grow box ----------
     Geometria trasparente: griglia di vasi tondi con gap d'aria tra loro,
     i vasi possono toccare le pareti. Diametri tipici da fonti produttori/
     retailer, densita' da pratica colturale dichiarata, minimo living soil
     ~20 L Ecothrive ufficiale (brief spazio-vasi 21 dic 2026). I numeri di
     default qui sotto rispecchiano il blocco `space` di content.json
     (uguaglianza asserita dai test); l'interfaccia passa il blocco dati. */
  var SPACE_DEFAULTS = {
    gapCm: 3,
    pots: [
      { liters: 3, diameterCm: 19, heightCm: 17 }, { liters: 5, diameterCm: 22, heightCm: 20 },
      { liters: 7, diameterCm: 25, heightCm: 22 }, { liters: 11, diameterCm: 28, heightCm: 26 },
      { liters: 15, diameterCm: 32, heightCm: 26 }, { liters: 20, diameterCm: 36, heightCm: 29 },
      { liters: 25, diameterCm: 36, heightCm: 33 }, { liters: 30, diameterCm: 41, heightCm: 33 },
      { liters: 40, diameterCm: 43, heightCm: 38 }, { liters: 56, diameterCm: 46, heightCm: 35 }
    ],
    styles: [
      { id: 'grandi', densityMin: 1, densityMax: 4, potMin: 15, potMax: 56 },
      { id: 'equilibrato', densityMin: 4, densityMax: 9, potMin: 7, potMax: 20 },
      { id: 'sog', densityMin: 9, densityMax: 16, potMin: 3, potMax: 11 },
      { id: 'singola', densityMin: 0, densityMax: 1, potMin: 15, potMax: 56 }
    ],
    methodRules: [
      { methodId: 'living-soil', minLiters: 20, idealLiters: 40 },
      { methodId: 'organico', minLiters: 7, idealLiters: 0 },
      { methodId: 'minerale', minLiters: 0, idealLiters: 0 },
      { methodId: 'organo-minerale', minLiters: 0, idealLiters: 0 }
    ]
  };
  function spaceGrid(w, d, diameterCm, gap) {
    var g = gap == null ? 3 : gap;
    if (!(w > 0) || !(d > 0) || !(diameterCm > 0)) return { cols: 0, rows: 0, count: 0 };
    var cols = Math.floor((w + g) / (diameterCm + g));
    var rows = Math.floor((d + g) / (diameterCm + g));
    if (cols < 0) cols = 0;
    if (rows < 0) rows = 0;
    return { cols: cols, rows: rows, count: cols * rows };
  }
  function spaceRound(x, dec) { var f = Math.pow(10, dec); return Math.round(x * f) / f; }
  function spacePotScore(styleId, methodId, liters) {
    if (styleId === 'grandi') {
      if (methodId === 'living-soil') return liters >= 40 ? 3 : liters >= 20 ? 2 : liters >= 15 ? 1 : 0;
      return liters >= 15 ? 2 : liters >= 11 ? 1 : 0;
    }
    if (styleId === 'equilibrato') return (liters >= 7 && liters <= 20) ? 2 : (liters === 5 || liters > 20) ? 1 : 0;
    if (styleId === 'sog') return liters <= 11 ? 2 : 0; /* RQS: contenitori SOG 5-12 L */
    return liters >= 40 ? 3 : liters >= 20 ? 2 : 1;
  }
  function spaceDensityScore(style, density) {
    if (density >= style.densityMin && density <= style.densityMax) return 3;
    if (style.id === 'sog' && density > style.densityMax) return 2; /* mostrata con avviso */
    var dist = density < style.densityMin ? style.densityMin - density : density - style.densityMax;
    return Math.max(0, 1.5 - dist * 0.4);
  }
  function spaceVegNote(styleId) {
    if (styleId === 'grandi') return t('Vegetativa 4–8 settimane; rete SCROG consigliata.');
    if (styleId === 'sog') return t('Vegetativa 0–2 settimane: talee uniformi dalla stessa madre; attenzione ad aria e umidità in fioritura.');
    if (styleId === 'singola') return t('Vegetativa lunga: una sola pianta riempie la box.');
    return t('Vegetativa 3–6 settimane.');
  }
  function spaceBuildConfig(w, d, pot, cols, rows, style, rule, methodId) {
    var count = cols * rows;
    var areaM2 = (w * d) / 10000;
    var density = spaceRound(count / areaM2, 2);
    var cellW = spaceRound(w / cols, 1), cellD = spaceRound(d / rows, 1);
    var notes = [spaceVegNote(style.id)];
    var warnings = [];
    var isLS = methodId === 'living-soil';
    if (isLS && pot.liters < rule.minLiters) {
      warnings.push(style.id === 'sog'
        ? t('Conflitto di stile: il SOG usa vasi piccoli, sotto il minimo living soil (~{min} L).', { min: rule.minLiters })
        : t('Vaso sotto il minimo living soil (~{min} L, Ecothrive): con {l} L è più onesto parlare di organico in terra.', { min: rule.minLiters, l: pot.liters }));
    } else if (isLS && rule.idealLiters && pot.liters >= rule.idealLiters) {
      notes.push(t('Vaso living soil nell’ideale {ideal}–60 L per piante grandi.', { ideal: rule.idealLiters }));
    } else if (isLS && rule.idealLiters) {
      notes.push(t('Vaso living soil sopra il minimo ma sotto l’ideale {ideal}–60 L per piante grandi.', { ideal: rule.idealLiters }));
    }
    if (methodId === 'organico' && rule.minLiters && pot.liters < rule.minLiters) {
      warnings.push(t('Prassi: sotto i {min} L un ciclo fotoperiodico completo è più difficile (nessun minimo ufficiale).', { min: rule.minLiters }));
    }
    if ((methodId === 'minerale' || methodId === 'organo-minerale') && pot.liters <= 7) {
      notes.push(t('Nessun volume minimo per questo metodo: con vasi piccoli serve irrigazione frequente e controllo del runoff.'));
    }
    if (style.id === 'sog' && density > style.densityMax) {
      warnings.push(t('Densità molto alta (oltre {max} piante/m²): rischio aria e umidità in fioritura.', { max: style.densityMax }));
    } else if (style.id !== 'singola' && (density < style.densityMin || density > style.densityMax)) {
      warnings.push(t('Densità fuori dalla fascia tipica dello stile ({min}–{max} piante/m²).', { min: style.densityMin, max: style.densityMax }));
    }
    if (style.id !== 'sog' && style.id !== 'singola' && Math.min(cellW, cellD) < 35) {
      warnings.push(t('Cella sotto i 35 cm: poco spazio per la chioma (riferimento 35–50 cm a fine fioritura).'));
    }
    if (style.id === 'sog' && pot.liters > 11) {
      warnings.push(t('Vaso grande per SOG: vegetativa più lunga del tipico SOG.'));
    }
    if (style.id === 'grandi' && count === 1) notes.push(t('Box piccola per piante grandi: una sola pianta ben condotta.'));
    if (style.id === 'singola') notes.push(t('Il vaso più grande che entra lasciando spazio per muoversi e irrigare.'));
    return {
      pots: count, liters: pot.liters, cols: cols, rows: rows,
      diameterCm: pot.diameterCm, heightCm: pot.heightCm,
      cellW: cellW, cellD: cellD,
      areaPerPlantCm2: Math.round((w * d) / count),
      densityPerM2: density,
      totalLiters: count * pot.liters,
      notes: notes, warnings: warnings
    };
  }
  function spaceSelect(w, d, style, rule, methodId, data, gap) {
    var areaM2 = (w * d) / 10000;
    var byKey = {};
    data.pots.forEach(function (pot) {
      var max = spaceGrid(w, d, pot.diameterCm, gap);
      if (!max.count) return;
      for (var cols = 1; cols <= max.cols; cols++) {
        for (var rows = 1; rows <= max.rows; rows++) {
          var count = cols * rows;
          var density = count / areaM2;
          var fill = ((cols * pot.diameterCm + (cols - 1) * gap) / w) * ((rows * pot.diameterCm + (rows - 1) * gap) / d);
          /* Penalita' per griglie sbilanciate rispetto alla forma della box
             (es. 4x3 in una box quadrata): preferisce griglie armoniche. */
          var aspectPenalty = Math.abs(Math.log((cols / rows) / (w / d))) * 16;
          var score = spaceDensityScore(style, density) * 10 + spacePotScore(style.id, methodId, pot.liters) * 4 + fill * 3 + pot.liters / 100 - aspectPenalty;
          var key = pot.liters + 'x' + count;
          var cand = { pot: pot, cols: cols, rows: rows, count: count, score: score, fill: fill };
          var prev = byKey[key];
          if (!prev || score > prev.score || (score === prev.score && ((w >= d && cols > prev.cols) || (w < d && rows > prev.rows)))) byKey[key] = cand;
        }
      }
    });
    var cands = Object.keys(byKey).map(function (k) { return byKey[k]; });
    cands.sort(function (a, b) { return b.score - a.score || b.pot.liters - a.pot.liters || b.count - a.count; });
    var picked = [], perCount = {};
    cands.forEach(function (c) {
      if (picked.length >= 4) return;
      if ((perCount[c.count] || 0) >= 2) return;
      picked.push(c); perCount[c.count] = (perCount[c.count] || 0) + 1;
    });
    if (picked.length < 4) {
      cands.forEach(function (c) { if (picked.length < 4 && picked.indexOf(c) < 0) picked.push(c); });
    }
    return picked.map(function (c) { return spaceBuildConfig(w, d, c.pot, c.cols, c.rows, style, rule, methodId); });
  }
  function spaceConfigs(w, d, methodId, styleId, spaceData) {
    var data = spaceData || SPACE_DEFAULTS;
    w = parseFloat(w); d = parseFloat(d);
    if (!(w > 0) || !(d > 0) || !data.pots) return [];
    var gap = data.gapCm == null ? 3 : data.gapCm;
    var style = (data.styles || []).find(function (s) { return s.id === styleId; }) || SPACE_DEFAULTS.styles[1];
    var rule = (data.methodRules || []).find(function (r) { return r.methodId === methodId; }) || { methodId: methodId, minLiters: 0, idealLiters: 0 };
    if (style.id === 'singola') {
      /* Vaso piu' grande che entra lasciando margine per muoversi/irrigare:
         diametro <= lato minore - 2*gap (dichiarato in app). */
      var maxD = Math.min(w, d) - 2 * gap;
      var fitting = data.pots.filter(function (p) { return p.diameterCm <= maxD; }).sort(function (a, b) { return b.liters - a.liters; });
      if (!fitting.length) fitting = data.pots.filter(function (p) { return p.diameterCm <= Math.min(w, d); }).sort(function (a, b) { return b.liters - a.liters; });
      return fitting.slice(0, 3).map(function (p) { return spaceBuildConfig(w, d, p, 1, 1, style, rule, methodId); });
    }
    var out = spaceSelect(w, d, style, rule, methodId, data, gap);
    if (style.id === 'sog' && methodId === 'living-soil' && out.length) {
      /* Conflitto LS+SOG: configurazioni geometriche con avviso + alternativa
         equilibrata compatibile col living soil. */
      var eqStyle = (data.styles || []).find(function (s) { return s.id === 'equilibrato'; }) || SPACE_DEFAULTS.styles[1];
      var alt = spaceSelect(w, d, eqStyle, rule, methodId, data, gap).find(function (c) {
        return c.liters >= rule.minLiters && !out.some(function (o) { return o.pots === c.pots && o.liters === c.liters; });
      });
      if (alt) {
        alt.alternative = true;
        alt.notes.unshift(t('Alternativa equilibrata compatibile con il living soil.'));
        out = out.slice(0, 3).concat([alt]);
      }
    }
    return out;
  }

  /* ---------- Calcolatore CO2 (v1.23) ----------
     Fisica: densita' CO2 1,83 g/L a 20 C e 1 atm (1 ppm = 1,83 mg/m3).
     Livelli target dalla sinergia Luce-CO2 della guida Zio Wu (Sez. 21).
     Mantenimento = assorbimento piante (stima 4 g/m2/h a PPFD 1000,
     scalato sul PPFD centrale delle tabelle operative) + perdite per
     ricambio aria (V x ACH x delta-ppm). Sacchetti: coperture e durate
     dichiarate dal produttore ExHale, non verificate (brief co2 21 dic
     2026). I numeri di default rispecchiano il blocco `co2` di
     content.json (uguaglianza asserita dai test). */
  var CO2_DEFAULTS = {
    densityGL: 1.83,
    baselinePpm: 420,
    uptakePer1000: 4,
    bands: [
      { id: 'base', effMax: 2.4, co2: [420, 600] },
      { id: 'avanzato', effMax: 2.95, co2: [800, 1100] },
      { id: 'estremo', effMax: 99, co2: [1200, 1500] }
    ],
    exchange: [
      { id: 'sigillata', ach: 0.25 },
      { id: 'moderata', ach: 5 },
      { id: 'forte', ach: 30 }
    ],
    tanks: [2, 5, 10],
    bags: { originalM3: 3.4, xlM3: 8.2, risePpm: 500, claimPpm: 1300, months: 6, months365: 9, peakMonths: 6, colonizeDays: [30, 45] },
    ppfdFallback: { vegetativa: 550, fioritura: 1100 }
  };
  function co2Band(eff, co2Data) {
    var bands = (co2Data && co2Data.bands) || CO2_DEFAULTS.bands;
    var e = parseFloat(eff);
    if (!(e > 0)) e = 2.7;
    for (var i = 0; i < bands.length; i++) if (e <= bands[i].effMax) return bands[i];
    return bands[bands.length - 1];
  }
  function co2Round(x, dec) { var f = Math.pow(10, dec); return Math.round(x * f) / f; }
  /* PPFD centrale dalle tabelle operative: efficienza piu' vicina, 400 W */
  function co2PpfdMid(lighting, eff, phaseId, co2Data) {
    var fb = (co2Data && co2Data.ppfdFallback) || CO2_DEFAULTS.ppfdFallback;
    if (lighting && lighting.efficiencies) {
      var best = null, bd = 1e9;
      lighting.efficiencies.forEach(function (e) {
        var d = Math.abs((e.eff || 0) - eff);
        if (d < bd) { bd = d; best = e; }
      });
      if (best) {
        var found = lightCell(lighting, best.id, 400, phaseId);
        if (found) return lightMidPpfd(found.cell);
      }
    }
    return fb[phaseId] || fb.vegetativa;
  }
  function co2Calc(input, co2Data, lighting) {
    var D = co2Data || CO2_DEFAULTS;
    var rho = D.densityGL || 1.83;
    var w = parseFloat(input.w), d = parseFloat(input.d), h = parseFloat(input.h);
    if (!(w > 0) || !(d > 0) || !(h > 0)) return null;
    var eff = parseFloat(input.eff) > 0 ? parseFloat(input.eff) : 2.7;
    var phaseId = input.phaseId === 'fioritura' ? 'fioritura' : 'vegetativa';
    var baseline = parseFloat(input.baselinePpm) >= 0 ? parseFloat(input.baselinePpm) : (D.baselinePpm || 420);
    var band = co2Band(eff, D);
    var target = parseFloat(input.targetPpm) > 0 ? Math.round(parseFloat(input.targetPpm)) : Math.round((band.co2[0] + band.co2[1]) / 2);
    var ach = parseFloat(input.ach) >= 0 ? parseFloat(input.ach) : 0.25;
    var hours = parseFloat(input.hours) > 0 ? Math.min(24, parseFloat(input.hours)) : (phaseId === 'fioritura' ? 12 : 18);
    var vol = (w * d * h) / 1e6; /* m3 */
    var floor = (w * d) / 10000; /* m2 */
    var delta = Math.max(0, target - baseline);
    var fillG = vol * delta * rho / 1000;
    var fillL = vol * delta / 1000;
    var ppfd = parseFloat(input.ppfdMid) > 0 ? parseFloat(input.ppfdMid) : co2PpfdMid(lighting, eff, phaseId, D);
    var uptake = floor * (D.uptakePer1000 || 4) * (ppfd / 1000);
    var loss = vol * ach * delta * rho / 1000;
    var hold = uptake + loss;
    var daily = hold * hours;
    var tankKg = parseFloat(input.tankKg) > 0 ? parseFloat(input.tankKg) : 5;
    var tankDays = daily > 0 ? (tankKg * 1000) / daily : null;
    var refillPrice = parseFloat(input.refillPrice) > 0 ? parseFloat(input.refillPrice) : null;
    var bagPrice = parseFloat(input.bagPrice) > 0 ? parseFloat(input.bagPrice) : null;
    var bags = D.bags || CO2_DEFAULTS.bags;
    var nOriginal = Math.max(1, Math.ceil(vol / bags.originalM3));
    var nXl = Math.max(1, Math.ceil(vol / bags.xlM3));
    var sealed = ach <= 1;
    var reachableLow = baseline + bags.risePpm;
    var reachableHigh = Math.max(reachableLow, bags.claimPpm);
    var verdict;
    if (!sealed) verdict = 'inefficaci';
    else if (target <= reachableLow) verdict = 'plausibili';
    else if (target <= reachableHigh) verdict = 'limite';
    else verdict = 'insufficienti';
    var warnings = [];
    if (delta === 0) warnings.push(t('Con questa lampada il livello consigliato è vicino all’aria di partenza: l’arricchimento CO2 non serve.'));
    if (target > 1500) warnings.push(t('Target sopra 1.500 ppm: fuori dalle tabelle della guida Zio Wu. Oltre questo livello i benefici calano e serve monitoraggio continuo.'));
    if (ach >= 20) warnings.push(t('Con estrazione forte continua la CO2 viene buttata fuori: il consumo esplode. L’arricchimento ha senso solo in box sigillata o con ricambio controllato.'));
    else if (ach >= 5) warnings.push(t('Con estrazione moderata gran parte della CO2 esce dalla box: valuta di ridurre il ricambio durante le ore di luce o di sigillare meglio.'));
    if (!sealed) warnings.push(t('Sacchetti inefficaci con questo ricambio d’aria: la CO2 prodotta viene estratta prima di accumularsi.'));
    if (sealed && delta > 0) warnings.push(t('Box sigillata e target alto: usa un sensore CO2 con allarme e ventila prima di entrare o di lavorare a lungo nella box.'));
    return {
      volumeM3: co2Round(vol, 3), floorM2: co2Round(floor, 2),
      band: band, target: target, baseline: baseline, delta: delta,
      fillG: co2Round(fillG, 2), fillL: co2Round(fillL, 2),
      ppfdMid: ppfd, uptakeGh: co2Round(uptake, 2), lossGh: co2Round(loss, 2),
      holdGh: co2Round(hold, 2), holdLmin: co2Round(hold / rho / 60, 3),
      hours: hours, dailyG: co2Round(daily, 1),
      tankKg: tankKg, tankDays: tankDays == null ? null : co2Round(tankDays, 1),
      tankCostDay: (refillPrice && tankDays) ? co2Round(refillPrice / tankDays, 2) : null,
      bagsOriginal: nOriginal, bagsXl: nXl,
      reachableLow: reachableLow, reachableHigh: reachableHigh, verdict: verdict,
      bagCostDay: bagPrice ? co2Round(bagPrice * nOriginal / (bags.months * 30), 2) : null,
      warnings: warnings
    };
  }
  /* Stato sacchetti in uso: data di attivazione + durata dichiarata.
     replaceOn = attivazione + mesi; avviso negli ultimi 30 giorni. */
  function co2AddMonths(iso, months) {
    var dt = parseDate(iso);
    if (!dt) return null;
    dt.setUTCMonth(dt.getUTCMonth() + months);
    return toISO(dt);
  }
  function co2BagStatus(activatedOn, months, today) {
    if (!activatedOn || !(months > 0)) return null;
    var replaceOn = co2AddMonths(activatedOn, months);
    if (!replaceOn) return null;
    var daysLeft = diffDays(today, replaceOn);
    var state = daysLeft < 0 ? 'scaduto' : daysLeft <= 30 ? 'scadenza' : 'ok';
    return {
      activatedOn: activatedOn, months: months, replaceOn: replaceOn,
      daysLeft: daysLeft, monthsLeft: co2Round(Math.max(0, daysLeft) / 30.44, 1),
      state: state, warn: state !== 'ok'
    };
  }
  function co2BagMonths(bagType, co2Data) {
    var bags = (co2Data && co2Data.bags) || CO2_DEFAULTS.bags;
    return bagType === '365' ? (bags.months365 || 9) : (bags.months || 6);
  }

  /* ---------- Madri e cloni ---------- */
  var PLANT_TYPES = { madre: 'Madre', clone: 'Clone', seme: 'Da seme' };
  function cloneCheckDates(batch) {
    var d7 = batch.check7Days == null ? 7 : batch.check7Days;
    var d14 = batch.check14Days == null ? 14 : batch.check14Days;
    return [
      { kind: 'radicazione-7', date: addDays(batch.date, d7), label: t('Controllo radicazione ({n} giorni)', { n: d7 }) },
      { kind: 'radicazione-14', date: addDays(batch.date, d14), label: t('Controllo radicazione ({n} giorni)', { n: d14 }) }
    ];
  }
  function cloneStats(batches, motherId) {
    var taken = 0, rooted = 0;
    (batches || []).filter(function (b) { return b.motherId === motherId; }).forEach(function (b) {
      taken += b.count || 0; rooted += b.rootedCount || 0;
    });
    return { taken: taken, rooted: rooted, rate: taken ? Math.round((rooted / taken) * 100) : null };
  }
  /* Controlli radicazione dovuti (data <= oggi, lotto senza esito completo) */
  function dueCloneChecks(batches, today) {
    var out = [];
    (batches || []).forEach(function (b) {
      if ((b.rootedCount || 0) >= (b.count || 0) && b.count > 0) return;
      cloneCheckDates(b).forEach(function (c) {
        if (diffDays(c.date, today) >= 0) out.push({ batch: b, check: c });
      });
    });
    return out;
  }

  /* ---------- Post-raccolta: essiccazione e concia ---------- */
  /* Schema burping comune dichiarato e modificabile: giornaliero giorni 1-7,
     a giorni alterni giorni 8-21, settimanale oltre. */
  function burpSchedule(cureStartISO, horizonDays) {
    var out = [];
    var horizon = horizonDays || 56;
    for (var d = 1; d <= horizon; d++) {
      var due = d <= 7 || (d <= 21 && d % 2 === 0) || (d > 21 && (d - 21) % 7 === 0);
      if (due) out.push({ day: d, date: addDays(cureStartISO, d) });
    }
    return out;
  }
  function nextBurp(lot, today) {
    if (!lot || lot.phase !== 'concia' || !lot.cureStart) return null;
    var done = {};
    (lot.burps || []).forEach(function (b) { done[b.date] = true; });
    var sched = burpSchedule(lot.cureStart, 84);
    for (var i = 0; i < sched.length; i++) {
      if (!done[sched[i].date] && diffDays(sched[i].date, today) >= 0) return { date: sched[i].date, day: sched[i].day, overdue: diffDays(sched[i].date, today) > 0 };
    }
    for (var j = 0; j < sched.length; j++) {
      if (!done[sched[j].date] && diffDays(today, sched[j].date) > 0) return { date: sched[j].date, day: sched[j].day, overdue: false };
    }
    return null;
  }
  function lotYield(lot) {
    if (!lot || !lot.freshWeightG || !lot.dryWeightG) return null;
    return { dryPct: Math.round((lot.dryWeightG / lot.freshWeightG) * 1000) / 10, lossPct: Math.round((1 - lot.dryWeightG / lot.freshWeightG) * 1000) / 10 };
  }
  function duePostHarvest(lots, today) {
    var out = [];
    (lots || []).forEach(function (lot) {
      if (lot.phase === 'essiccazione') {
        var last = (lot.readings || []).length ? lot.readings[lot.readings.length - 1].date : lot.harvestDate;
        if (diffDays(last, today) >= 1) out.push({ lot: lot, kind: 'controllo-essiccazione', date: addDays(last, 1), label: t('Controllo essiccazione (T/UR e muffa)') });
      } else if (lot.phase === 'concia') {
        var nb = nextBurp(lot, today);
        if (nb && diffDays(nb.date, today) >= 0) out.push({ lot: lot, kind: 'burping', date: nb.date, label: t('Burping barattoli (giorno {n} di concia)', { n: nb.day }) });
      }
    });
    return out;
  }

  /* ---------- Foto diario ---------- */
  function backupSizeBytes(state) {
    try { return JSON.stringify(buildExport(state)).length; } catch (e) { return 0; }
  }
  var BACKUP_WARN_BYTES = 20 * 1024 * 1024;

  /* ---------- Tema ---------- */
  var THEME_CHOICES = ['chiaro', 'scuro', 'automatico'];
  function normalizeThemeChoice(choice) {
    return THEME_CHOICES.indexOf(choice) >= 0 ? choice : 'automatico';
  }
  function resolveTheme(choice, systemDark) {
    var c = normalizeThemeChoice(choice);
    if (c === 'scuro') return 'dark';
    if (c === 'chiaro') return 'light';
    return systemDark ? 'dark' : 'light';
  }

  return {
    t: t, setLang: setLang, getLang: getLang, normalizeLang: normalizeLang, registerI18n: registerI18n,
    LANGS_AVAILABLE: LANGS_AVAILABLE, LANGS_PLANNED: LANGS_PLANNED, monthLabel: monthLabel, weekdaysShort: weekdaysShort,
    parseManifest: parseManifest, evaluateUpdate: evaluateUpdate, normalizeAvailableUpdate: normalizeAvailableUpdate, shouldAutoCheckNow: shouldAutoCheckNow, AUTO_CHECK_RESUME_INTERVAL_MS: AUTO_CHECK_RESUME_INTERVAL_MS,
    parseManifestBody: parseManifestBody, interpretManifestResponse: interpretManifestResponse, loadManifest: loadManifest,
    THEME_CHOICES: THEME_CHOICES, normalizeThemeChoice: normalizeThemeChoice, resolveTheme: resolveTheme,
    parseDate: parseDate, toISO: toISO, addDays: addDays, diffDays: diffDays, todayISO: todayISO,
    fmtDate: fmtDate, fmtShort: fmtShort, relLabel: relLabel, fmtNum: fmtNum, fmtRange: fmtRange,
    cellValue: cellValue, cellText: cellText, doseFor: doseFor, top15Liters: top15Liters, tabletsFor: tabletsFor,
    findVariant: findVariant, weekDates: weekDates, weekLabel: weekLabel, appKey: appKey,
    computeApplications: computeApplications, isDue: isDue, dueList: dueList, upcomingList: upcomingList,
    nextApplication: nextApplication, currentWeek: currentWeek,
    SUBSTRATE_PRESETS: SUBSTRATE_PRESETS, COMPONENT_LABELS: COMPONENT_LABELS, AMENDMENTS: AMENDMENTS,
    substrateCalc: substrateCalc, amendmentsCalc: amendmentsCalc,
    normalizeImport: normalizeImport, buildExport: buildExport, LOG_TYPE_MAP: LOG_TYPE_MAP,
    svpKpa: svpKpa, vpdLeafKpa: vpdLeafKpa, dliMol: dliMol, VPD_TARGETS: VPD_TARGETS, DLI_TARGETS: DLI_TARGETS, rangeStatus: rangeStatus,
    fmtInt: fmtInt, fmtIntRange: fmtIntRange, LIGHT_PHASES: LIGHT_PHASES, lightConfig: lightConfig, lightCell: lightCell, lightMidPpfd: lightMidPpfd,
    SPACE_DEFAULTS: SPACE_DEFAULTS, spaceGrid: spaceGrid, spaceConfigs: spaceConfigs,
    CO2_DEFAULTS: CO2_DEFAULTS, co2Band: co2Band, co2PpfdMid: co2PpfdMid, co2Calc: co2Calc,
    co2AddMonths: co2AddMonths, co2BagStatus: co2BagStatus, co2BagMonths: co2BagMonths,
    PLANT_TYPES: PLANT_TYPES, cloneCheckDates: cloneCheckDates, cloneStats: cloneStats, dueCloneChecks: dueCloneChecks,
    burpSchedule: burpSchedule, nextBurp: nextBurp, lotYield: lotYield, duePostHarvest: duePostHarvest,
    STOCK_UNITS: STOCK_UNITS, DROPS_PER_ML: DROPS_PER_ML, SHOPPING_DEFAULT_WATER_L: SHOPPING_DEFAULT_WATER_L,
    convertAmount: convertAmount, stockKey: stockKey, findStockItem: findStockItem, stockStatus: stockStatus,
    lowStockItems: lowStockItems, catalogProducts: catalogProducts, defaultUnitForBasis: defaultUnitForBasis,
    productFormats: productFormats, formatLabel: formatLabel, formatPreset: formatPreset,
    consumptionFor: consumptionFor, applyStockConsumption: applyStockConsumption, lastWaterLiters: lastWaterLiters,
    shoppingWaterLiters: shoppingWaterLiters, shoppingList: shoppingList, stockLevelPct: stockLevelPct,
    backupSizeBytes: backupSizeBytes, BACKUP_WARN_BYTES: BACKUP_WARN_BYTES
  };
});
