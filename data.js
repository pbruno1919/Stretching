/* Stretching — dati di partenza: gruppi muscolari, libreria esercizi, test di mobilità, pagine di teoria.
   Le descrizioni (descr) e i testi PNF (pnfDescr) arrivano da Bruno: per ora sono vuoti.
   Niente dati personali qui: questo file è pubblico. */
(function () {
  'use strict';

  const GROUPS = [
    { id: 'collo', name: 'Collo' },
    { id: 'petto', name: 'Petto' },
    { id: 'spalle', name: 'Spalle' },
    { id: 'braccia', name: 'Braccia' },
    { id: 'dorsali', name: 'Dorsali' },
    { id: 'lombari', name: 'Schiena bassa' },
    { id: 'addome', name: 'Addome' },
    { id: 'anca', name: 'Flessori dell’anca' },
    { id: 'quadricipiti', name: 'Quadricipiti' },
    { id: 'adduttori', name: 'Adduttori' },
    { id: 'glutei', name: 'Glutei' },
    { id: 'femorali', name: 'Femorali' },
    { id: 'polpacci', name: 'Polpacci' }
  ];

  // Parametri PNF di partenza (contrai-rilassa): si cambiano per esercizio e in ogni routine.
  const PNF_DEFAULT = { pre: 20, contract: 6, relax: 3, post: 20, cycles: 3 };

  function ex(id, name, group, kind, sec, sets, sides, how, cues, opts) {
    return Object.assign({
      id, name, group, groups2: [], kind,            // kind: 'hold' (tenuta) | 'mob' (mobilità dinamica)
      def: { sec, sets, sides, reps: kind === 'mob' ? sec : null },
      how, cues, descr: '', pnfDescr: '', pnf: null, anim: null, custom: false
    }, opts || {});
  }
  const PNF = { pnf: Object.assign({}, PNF_DEFAULT) };

  const EXERCISES = [
    ex('collo_incl', 'Inclinazione laterale del collo', 'collo', 'hold', 30, 2, 2, 'orecchio verso la spalla, mano che accompagna',
      ['Spalla opposta bassa, come se tenessi una borsa.', 'La mano appoggiata sulla testa, non tira.', 'Respira lento nel lato che si apre.']),
    ex('collo_rot', 'Rotazioni lente del capo', 'collo', 'mob', 30, 1, 1, 'semicerchi davanti, mai indietro',
      ['Mento verso lo sterno.', 'Porta l’orecchio verso una spalla e poi verso l’altra.', 'Movimento lento e continuo.']),
    ex('petto_porta', 'Allungamento al telaio della porta', 'petto', 'hold', 45, 3, 2, 'avambraccio sul telaio, passo avanti',
      ['Gomito all’altezza della spalla.', 'Fai un passo avanti finché senti il petto aprirsi.', 'Scapola giù e indietro, niente spalla in avanti.'], Object.assign({ groups2: ['spalle'] }, PNF)),
    ex('petto_mani', 'Mani intrecciate dietro la schiena', 'petto', 'hold', 30, 2, 1, 'braccia tese, petto in alto',
      ['Intreccia le dita dietro di te.', 'Solleva le mani e apri il petto.', 'Sguardo avanti, collo lungo.'], { groups2: ['spalle'] }),
    ex('spalle_cross', 'Braccio incrociato al petto', 'spalle', 'hold', 30, 2, 2, 'l’altra mano spinge sopra il gomito',
      ['Braccio teso all’altezza del petto.', 'Spingi sopra il gomito, non sull’articolazione.', 'Spalla lontana dall’orecchio.']),
    ex('spalle_ago', 'Infila l’ago', 'spalle', 'mob', 8, 2, 2, 'a quattro zampe, braccio sotto il corpo',
      ['Parti a quattro zampe.', 'Infila un braccio sotto il petto e appoggia la spalla.', 'Torna su aprendo il braccio verso il soffitto.'], { groups2: ['dorsali'] }),
    ex('braccia_tri', 'Tricipite dietro la testa', 'braccia', 'hold', 30, 2, 2, 'gomito in alto, mano tra le scapole',
      ['Porta la mano tra le scapole.', 'L’altra mano spinge il gomito indietro.', 'Costole giù, non inarcare.']),
    ex('braccia_polso', 'Flessori del polso al muro', 'braccia', 'hold', 30, 2, 2, 'palmo sul muro, dita in basso',
      ['Palmo contro il muro, dita verso il pavimento.', 'Gomito disteso.', 'Avvicina la spalla al muro poco alla volta.']),
    ex('dorsali_hang', 'Sospensione alla sbarra', 'dorsali', 'hold', 30, 3, 1, 'appeso a braccia tese, corpo rilassato',
      ['Presa alla larghezza delle spalle.', 'Lascia scendere il peso del corpo.', 'Respira nelle costole.']),
    ex('dorsali_bimbo', 'Posizione del bambino laterale', 'dorsali', 'hold', 45, 2, 2, 'mani spostate da un lato',
      ['Glutei sui talloni, braccia avanti.', 'Sposta le mani verso un lato.', 'Senti allungarsi il fianco opposto.']),
    ex('lombari_gatto', 'Gatto e mucca', 'lombari', 'mob', 10, 2, 1, 'a quattro zampe, inarca e arrotonda',
      ['Inspira: pancia giù, sguardo in avanti.', 'Espira: arrotonda la schiena vertebra per vertebra.', 'Movimento lento, segui il respiro.']),
    ex('lombari_ginocchia', 'Ginocchia al petto', 'lombari', 'hold', 45, 2, 1, 'supino, abbraccia le ginocchia',
      ['Sdraiato sulla schiena.', 'Porta le ginocchia al petto.', 'Lascia che il bacino si stacchi appena da terra.'], { groups2: ['glutei'] }),
    ex('addome_cobra', 'Cobra', 'addome', 'hold', 30, 2, 1, 'prono, spingi il petto in alto',
      ['Mani sotto le spalle.', 'Spingi il petto in alto, bacino a terra.', 'Glutei morbidi.'], { groups2: ['anca'] }),
    ex('anca_affondo', 'Affondo del flessore dell’anca', 'anca', 'hold', 45, 3, 2, 'ginocchio a terra, bacino in avanti',
      ['Ginocchio dietro appoggiato su un tappetino.', 'Stringi il gluteo della gamba dietro.', 'Porta il bacino avanti senza inarcare.'], Object.assign({ groups2: ['quadricipiti'] }, PNF)),
    ex('anca_couch', 'Couch stretch', 'anca', 'hold', 60, 2, 2, 'collo del piede sul divano o al muro',
      ['Ginocchio vicino al muro, piede in alto.', 'Busto dritto, gluteo contratto.', 'Sali col busto solo se il bacino resta neutro.'], { groups2: ['quadricipiti'] }),
    ex('quad_piedi', 'Quadricipite in piedi', 'quadricipiti', 'hold', 30, 2, 2, 'tallone al gluteo, ginocchia unite',
      ['Tieniti a un appoggio.', 'Porta il tallone al gluteo.', 'Ginocchia vicine e bacino leggermente in avanti.']),
    ex('add_farfalla', 'Farfalla', 'adduttori', 'hold', 45, 2, 1, 'seduto, piante dei piedi unite',
      ['Piante dei piedi unite, talloni vicini.', 'Schiena lunga.', 'Lascia scendere le ginocchia, non spingerle.'], PNF),
    ex('add_rana', 'Rana', 'adduttori', 'hold', 60, 2, 1, 'a quattro zampe, ginocchia larghe',
      ['Ginocchia larghe, caviglie in linea con le ginocchia.', 'Spingi il bacino indietro piano.', 'Appoggiati sugli avambracci.']),
    ex('add_cosacco', 'Squat del cosacco', 'adduttori', 'mob', 6, 2, 2, 'peso su un lato, l’altra gamba tesa',
      ['Gambe larghe.', 'Scendi su un lato, l’altra gamba tesa con la punta in su.', 'Passa al lato opposto senza alzarti del tutto.']),
    ex('glutei_piccione', 'Piccione', 'glutei', 'hold', 60, 2, 2, 'gamba avanti piegata, l’altra dietro',
      ['Tibia avanti, il più possibile perpendicolare.', 'Gamba dietro distesa.', 'Scendi col busto sulla gamba avanti.'], { groups2: ['anca'] }),
    ex('glutei_quattro', 'Figura quattro supina', 'glutei', 'hold', 45, 2, 2, 'caviglia sul ginocchio, tira a te',
      ['Sdraiato, caviglia sul ginocchio opposto.', 'Abbraccia la coscia di sotto e tirala a te.', 'Spalle e testa a terra.']),
    ex('fem_elastico', 'Femorale supino con elastico', 'femorali', 'hold', 45, 3, 2, 'gamba tesa in alto, elastico al piede',
      ['L’altra gamba resta distesa a terra.', 'Tira l’elastico finché senti la coscia dietro.', 'Ginocchio quasi teso, punta del piede verso di te.'], PNF),
    ex('fem_pancake', 'Piegamento in avanti a gambe larghe', 'femorali', 'hold', 60, 2, 1, 'seduto, busto avanti a schiena lunga',
      ['Gambe larghe, rotule verso l’alto.', 'Scendi in avanti portando l’ombelico verso terra.', 'Piega dalle anche, non arrotondare la schiena.'], Object.assign({ groups2: ['adduttori'] }, PNF)),
    ex('fem_slanci', 'Slanci della gamba', 'femorali', 'mob', 12, 2, 2, 'in piedi, oscillazioni avanti e indietro',
      ['Tieniti a un appoggio.', 'Lascia oscillare la gamba come un pendolo.', 'Aumenta l’ampiezza poco alla volta.'], { groups2: ['anca'] }),
    ex('polp_muro', 'Polpaccio al muro', 'polpacci', 'hold', 45, 2, 2, 'gamba dietro tesa, tallone a terra',
      ['Mani al muro, una gamba dietro.', 'Tallone a terra, ginocchio teso.', 'Porta il bacino verso il muro.']),
    ex('polp_soleo', 'Soleo a ginocchio piegato', 'polpacci', 'hold', 45, 2, 2, 'come sopra, ginocchio flesso',
      ['Stessa posizione del polpaccio al muro.', 'Piega il ginocchio dietro.', 'Tallone sempre a terra.'])
  ];

  // Test di mobilità da ripetere ogni tanto. better: 'up' = più alto è meglio.
  const TESTS = [
    { id: 'sit_reach', name: 'Seduto, mani verso i piedi', unit: 'cm', better: 'up', how: 'Seduto a gambe tese. Misura quanti centimetri oltre (+) o prima (−) delle punte dei piedi arrivano le dita.' },
    { id: 'toe_touch', name: 'In piedi, mani verso terra', unit: 'cm', better: 'up', how: 'In piedi a gambe tese. Centimetri oltre (+) o sopra (−) il pavimento.' },
    { id: 'knee_wall', name: 'Ginocchio al muro (caviglia)', unit: 'cm', better: 'up', how: 'Affondo davanti al muro: distanza massima alluce-muro con il ginocchio che tocca il muro e il tallone a terra.' },
    { id: 'split', name: 'Spaccata frontale', unit: 'cm', better: 'down', how: 'Gambe larghe in spaccata frontale: distanza tra il bacino e il pavimento.' }
  ];

  // Pagine di teoria: i testi arrivano da Bruno.
  const THEORY = [
    { id: 'uso', title: 'Come usare l’app', body: '' },
    { id: 'statico', title: 'Stretching statico', body: '' },
    { id: 'dinamico', title: 'Stretching dinamico e mobilità', body: '' },
    { id: 'pnf', title: 'PNF: contrai e rilassa', body: '' },
    { id: 'respiro', title: 'Respirazione', body: '' },
    { id: 'quanto', title: 'Quanto tenere, quanto spesso', body: '' }
  ];

  // Una routine di prova breve, per provare il timer e le fasi PNF. Si può cancellare.
  const SAMPLE_ROUTINE = {
    id: 'prova', name: 'Prova del timer', shape: 'cerchio',
    items: [
      { exId: 'collo_incl', sec: 15, sets: 1, sides: 2, usePnf: false },
      { exId: 'fem_elastico', sec: 20, sets: 1, sides: 1, usePnf: true, pnf: { pre: 10, contract: 5, relax: 3, post: 10, cycles: 2 } },
      { exId: 'lombari_gatto', sec: 20, sets: 1, sides: 1, usePnf: false }
    ]
  };

  function defaultSettings() {
    return { name: '', body: 'm', prep: 5, switchSec: 5, setRest: 10, sound: true, vibrate: true, notify: false, wakeLock: true, breath: true };
  }
  function exercisesMap() { const m = {}; for (const e of EXERCISES) m[e.id] = JSON.parse(JSON.stringify(e)); return m; }
  function emptyState(name) {
    return {
      schema: 1, settings: Object.assign(defaultSettings(), { name: name || '' }),
      exercises: exercisesMap(), routines: [JSON.parse(JSON.stringify(SAMPLE_ROUTINE))], sessions: [],
      tests: { defs: JSON.parse(JSON.stringify(TESTS)), log: {} },
      theory: JSON.parse(JSON.stringify(THEORY)), active: null
    };
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  window.Data = { GROUPS, PNF_DEFAULT, EXERCISES, TESTS, THEORY, defaultSettings, exercisesMap, emptyState, uid };
})();
