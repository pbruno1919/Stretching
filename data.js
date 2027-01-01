/* Stretching — dati di partenza: gruppi muscolari, libreria esercizi, test di mobilità, pagine di teoria.
   Le descrizioni (descr) e i testi PNF (pnfDescr) arrivano da Bruno: per ora sono vuoti.
   Niente dati personali qui: questo file è pubblico. Programmi e routine personali si caricano
   sul dispositivo con un pacchetto privato (Altro → Importa programma). */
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

  /* PNF (versione 2): relax in allungamento per N respiri → contrazione a tempo →
     contrazione dell’antagonista a tempo (0 = no) → di nuovo relax più a fondo; ripetuto per i cicli. */
  const PNF_DEFAULT = { v: 2, relax: 6, contract: 10, antag: 0, cycles: 2 };
  const P2 = (relax, contract, antag, cycles) => ({ pnf: { v: 2, relax, contract, antag, cycles } });

  /* kind: 'hold' = tenuta a tempo, 'breath' = tenuta a respiri, 'mob' = mobilità a ripetizioni.
     def.phases (facoltativo): sequenza di fasi { t: 'breath'|'reps'|'time'|'pnf', n, label }. */
  function ex(id, name, group, kind, sec, sets, sides, how, cues, opts) {
    return Object.assign({
      id, name, group, groups2: [], kind,
      def: { sec, sets, sides, reps: kind === 'mob' ? sec : null },
      how, cues, descr: '', pnfDescr: '', pnf: null, anim: null, custom: false
    }, opts || {});
  }
  function br(id, name, group, breaths, sets, sides, how, cues, opts) {
    const e = ex(id, name, group, 'breath', 0, sets, sides, how, cues, opts);
    e.def.reps = breaths; e.def.sec = 0;
    return e;
  }
  function mob(id, name, group, reps, sets, sides, how, cues, opts) {
    const e = ex(id, name, group, 'mob', reps * 3, sets, sides, how, cues, opts);
    e.def.reps = reps;
    return e;
  }
  const rst = (sec, e) => { e.def.rest = sec; return e; };   // pausa tra le serie propria dell’esercizio
  const rsec = (sec, e) => { e.def.repSec = sec; return e; };   // durata di una ripetizione propria dell’esercizio
  const ph = (t, n, label) => ({ t, n, label });
  function comp(id, name, group, kind, sets, sides, how, cues, phases, opts) {
    const e = kind === 'mob' ? mob(id, name, group, 10, sets, sides, how, cues, opts) : br(id, name, group, 10, sets, sides, how, cues, opts);
    e.def.phases = phases;
    return e;
  }

  const EXERCISES = [
    // ---------------------------------------------------------------- collo
    ex('collo_incl', 'Inclinazione laterale del collo', 'collo', 'hold', 30, 2, 2, 'orecchio verso la spalla, mano che accompagna',
      ['Spalla opposta bassa, come se tenessi una borsa.', 'La mano appoggiata sulla testa, non tira.', 'Respira lento nel lato che si apre.']),
    ex('collo_rot', 'Rotazioni lente del capo', 'collo', 'mob', 30, 1, 1, 'semicerchi davanti, mai indietro',
      ['Mento verso lo sterno.', 'Porta l’orecchio verso una spalla e poi verso l’altra.', 'Movimento lento e continuo.']),

    // ---------------------------------------------------------------- petto
    br('petto_porta', 'Pettorale tra due stipiti', 'petto', 10, 2, 1, 'avambracci sugli stipiti, passo avanti',
      ['Gomiti all’altezza delle spalle o poco sopra.', 'Porta il petto oltre la porta, scapole basse.', 'Costole giù: non inarcare la schiena.'], Object.assign({ groups2: ['spalle'] }, P2(10, 12, 0, 2))),
    ex('petto_mani', 'Mani intrecciate dietro la schiena', 'petto', 'hold', 30, 2, 1, 'braccia tese, petto in alto',
      ['Intreccia le dita dietro di te.', 'Solleva le mani e apri il petto.', 'Sguardo avanti, collo lungo.'], { groups2: ['spalle'] }),
    br('petto_45', 'Pettorale con braccio a 45°', 'petto', 20, 1, 2, 'palmo al muro o a terra, braccio obliquo in alto',
      ['Braccio teso a 45° sopra la spalla.', 'Ruota piano il busto dalla parte opposta.', 'Ogni 5 respiri ruota un po’ di più.'], { groups2: ['spalle'] }),
    br('petto_anello', 'Pettorale all’anello', 'petto', 20, 1, 2, 'una mano all’anello, busto che si allontana',
      ['Anello all’altezza della spalla, braccio teso dietro.', 'Fai un passo avanti e ruota il busto in fuori.', 'Spalla bassa, lontana dall’orecchio.'], { groups2: ['spalle', 'braccia'] }),
    br('petto_anelli', 'Pettorale agli anelli', 'petto', 20, 2, 1, 'appoggio agli anelli, scendi tra le braccia',
      ['Anelli bassi, piedi a terra come supporto.', 'Lascia scendere il petto tra le mani.', 'Scarica peso sui piedi se tira troppo sulle spalle.'], { groups2: ['spalle'] }),

    // ---------------------------------------------------------------- spalle
    ex('spalle_cross', 'Braccio incrociato al petto', 'spalle', 'hold', 30, 2, 2, 'l’altra mano spinge sopra il gomito',
      ['Braccio teso all’altezza del petto.', 'Spingi sopra il gomito, non sull’articolazione.', 'Spalla lontana dall’orecchio.']),
    ex('spalle_ago', 'Infila l’ago', 'spalle', 'mob', 8, 2, 2, 'a quattro zampe, braccio sotto il corpo',
      ['Parti a quattro zampe.', 'Infila un braccio sotto il petto e appoggia la spalla.', 'Torna su aprendo il braccio verso il soffitto.'], { groups2: ['dorsali'] }),
    br('spalle_panca', 'Flessione spalle con panca sotto la schiena', 'spalle', 20, 3, 1, 'supino sulla panca, braccia oltre la testa',
      ['Panca sotto le scapole, bacino basso.', 'Braccia oltre la testa, lascia scendere i gomiti.', 'Costole giù: l’allungamento è nelle spalle, non nella schiena.'], { groups2: ['dorsali', 'petto'] }),
    br('spalle_flex_tese', 'Flessione spalle a braccia tese', 'spalle', 10, 2, 1, 'mani alla spalliera, busto che scende',
      ['Mani a un appoggio all’altezza del bacino.', 'Gambe sotto le anche, busto parallelo a terra.', 'Lascia scendere il petto tra le braccia.'], Object.assign({ groups2: ['dorsali'] }, P2(8, 12, 0, 1))),
    br('spalle_flex_flesse', 'Flessione spalle a braccia flesse', 'spalle', 10, 2, 1, 'gomiti su un appoggio, mani dietro la testa',
      ['Gomiti sulla panca, mani che si toccano dietro la nuca.', 'Bacino indietro sopra le ginocchia.', 'Lascia scendere il petto verso terra.'], Object.assign({ groups2: ['braccia', 'dorsali'] }, P2(8, 12, 0, 1))),
    br('spalle_est', 'Estensione spalle a braccia tese', 'spalle', 10, 2, 1, 'mani dietro alla spalliera, scendi',
      ['Spalle alla spalliera, mani dietro in presa.', 'Scendi piegando le gambe, braccia tese.', 'Petto aperto, spalle lontane dalle orecchie.'], Object.assign({ groups2: ['petto', 'braccia'] }, P2(10, 12, 0, 2))),
    comp('spalle_est_attiva', 'Estensione spalle attiva col bastone', 'spalle', 'mob', 2, 1, 'bastone in presa supina dietro di te',
      ['Busto dritto, braccia tese dietro.', 'Solleva il bastone senza piegarti in avanti.', 'Nessuno slancio: sali con il controllo.'],
      [ph('reps', 10, 'Solleva il bastone il più in alto possibile'), ph('time', 10, 'Tieni in alto')], { groups2: ['petto'] }),

    // ---------------------------------------------------------------- braccia
    ex('braccia_tri', 'Tricipite dietro la testa', 'braccia', 'hold', 30, 2, 2, 'gomito in alto, mano tra le scapole',
      ['Porta la mano tra le scapole.', 'L’altra mano spinge il gomito indietro.', 'Costole giù, non inarcare.']),
    ex('braccia_polso', 'Flessori del polso al muro', 'braccia', 'hold', 30, 2, 2, 'palmo sul muro, dita in basso',
      ['Palmo contro il muro, dita verso il pavimento.', 'Gomito disteso.', 'Avvicina la spalla al muro poco alla volta.']),

    // ---------------------------------------------------------------- dorsali
    ex('dorsali_hang', 'Sospensione alla sbarra', 'dorsali', 'hold', 30, 3, 1, 'appeso a braccia tese, corpo rilassato',
      ['Presa alla larghezza delle spalle.', 'Lascia scendere il peso del corpo.', 'Respira nelle costole.']),
    ex('dorsali_bimbo', 'Posizione del bambino laterale', 'dorsali', 'hold', 45, 2, 2, 'mani spostate da un lato',
      ['Glutei sui talloni, braccia avanti.', 'Sposta le mani verso un lato.', 'Senti allungarsi il fianco opposto.']),
    br('dorsali_lato', 'Dorsale alla spalliera di lato', 'dorsali', 20, 1, 2, 'mano alta alla spalliera, bacino che esce di lato',
      ['Fianco verso la spalliera, mano in alto.', 'Spingi il bacino lontano dalla spalliera.', 'Ogni 5 respiri allontana un po’ di più il bacino.'], { groups2: ['spalle'] }),
    br('dorsali_torsione', 'Dorsale alla spalliera in torsione', 'dorsali', 20, 1, 2, 'mano alla spalliera, busto che ruota sotto il braccio',
      ['Afferra la spalliera con un braccio teso.', 'Ruota il busto e lascia cadere il bacino indietro.', 'Senti il dorsale dalla scapola al fianco.'], { groups2: ['spalle'] }),
    br('dorsali_side', 'Side bend alla spalliera', 'dorsali', 20, 3, 2, 'in piedi di lato, braccio sopra la testa',
      ['Piedi vicini alla spalliera, mano alta.', 'Piegati di lato come un arco.', 'Bacino in fuori, costole che si aprono.'], { groups2: ['lombari', 'addome'] }),

    // ---------------------------------------------------------------- schiena bassa
    ex('lombari_gatto', 'Gatto e mucca', 'lombari', 'mob', 10, 2, 1, 'a quattro zampe, inarca e arrotonda',
      ['Inspira: pancia giù, sguardo in avanti.', 'Espira: arrotonda la schiena vertebra per vertebra.', 'Movimento lento, segui il respiro.']),
    ex('lombari_ginocchia', 'Ginocchia al petto', 'lombari', 'hold', 45, 2, 1, 'supino, abbraccia le ginocchia',
      ['Sdraiato sulla schiena.', 'Porta le ginocchia al petto.', 'Lascia che il bacino si stacchi appena da terra.'], { groups2: ['glutei'] }),

    // ---------------------------------------------------------------- addome e colonna (ponti)
    br('addome_cobra', 'Cobra', 'addome', 20, 3, 1, 'prono, spingi il petto in alto',
      ['Mani sotto le spalle.', 'Spingi il petto in alto, bacino a terra.', 'Ogni 5 respiri allunga un po’ di più le braccia.'], { groups2: ['anca', 'lombari'] }),
    br('ponte_corto', 'Ponte corto', 'addome', 20, 3, 1, 'supino, bacino in alto, spalle a terra',
      ['Piedi vicini ai glutei.', 'Spingi il bacino verso il soffitto.', 'Ginocchia parallele, non aprirle.'], { groups2: ['anca', 'quadricipiti'] }),
    br('ponte_basso', 'Ponte basso', 'addome', 20, 2, 1, 'testa a terra, mani accanto alle orecchie',
      ['Dal ponte corto porta le mani accanto alla testa.', 'Solleva il bacino e appoggia la sommità del capo.', 'Spingi il petto verso il muro dietro di te.'], { groups2: ['spalle', 'anca'] }),
    br('ponte_medio', 'Ponte medio', 'addome', 20, 2, 1, 'braccia tese a metà, testa sollevata',
      ['Spingi con le mani fino a staccare la testa.', 'Gomiti verso l’interno.', 'Ogni 5 respiri porta le spalle sopra i polsi.'], { groups2: ['spalle', 'anca'] }),
    br('ponte_alto', 'Ponte alto', 'addome', 15, 3, 1, 'braccia tese, il più alto possibile',
      ['Braccia e gambe tese il più possibile.', 'Spalle sopra le mani.', 'Fermati prima di comprimere la zona lombare.'], { groups2: ['spalle', 'anca', 'lombari'] }),
    comp('ponte_rialzo', 'Ponte con piedi su rialzo', 'addome', 'breath', 2, 1, 'piedi su una panca, spinte che aprono le spalle',
      ['Piedi su un rialzo stabile.', 'Spingi con le gambe per portare il petto oltre le mani.', 'Spalle aperte, gomiti tesi.'],
      [ph('breath', 5, 'In posizione'), ph('reps', 10, 'Spinte dinamiche con le gambe'), ph('breath', 5, 'Respiri finali in fondo')], { groups2: ['spalle', 'anca'] }),

    // ---------------------------------------------------------------- flessori dell’anca
    ex('anca_affondo', 'Affondo del flessore dell’anca', 'anca', 'hold', 45, 3, 2, 'ginocchio a terra, bacino in avanti',
      ['Ginocchio dietro appoggiato su un tappetino.', 'Stringi il gluteo della gamba dietro.', 'Porta il bacino avanti senza inarcare.'], Object.assign({ groups2: ['quadricipiti'] }, P2(6, 10, 0, 2))),
    br('anca_couch', 'Ileopsoas a muro', 'anca', 10, 1, 2, 'ginocchio contro il muro, busto eretto',
      ['Ginocchio vicino al muro, collo del piede in appoggio.', 'Bacino in retroversione, gluteo contratto.', 'Sali col busto solo se il bacino resta neutro.'], Object.assign({ groups2: ['quadricipiti'] }, P2(10, 15, 0, 3))),
    br('anca_band', 'Ileopsoas a muro con loop band', 'anca', 10, 1, 2, 'come a muro, elastico che tira il bacino avanti',
      ['Elastico attorno alla piega dell’anca, fissato davanti.', 'Lascia che l’elastico porti avanti il bacino.', 'Busto eretto, gluteo attivo.'], Object.assign({ groups2: ['quadricipiti'] }, P2(10, 15, 0, 3))),
    br('anca_buttock', 'Buttock stretch a terra', 'anca', 10, 1, 2, 'affondo profondo, blocco sotto il bacino',
      ['Bacino sempre spinto in basso, contro il blocco.', 'Spingi indietro il tallone della gamba dietro.', 'Stendi il ginocchio dietro solo finché il bacino non si alza.'], Object.assign({ groups2: ['quadricipiti'] }, P2(6, 10, 0, 2))),
    // id storico: l’esercizio era classificato per errore nei glutei
    br('glutei_panca', 'Buttock stretch con panca', 'anca', 6, 1, 2, 'coscia davanti sulla panca, gamba dietro lunga',
      ['Coscia davanti appoggiata sulla panca, ginocchio a circa 90°.', 'Bacino in basso, tallone dietro che spinge indietro.', 'L’allungamento è davanti all’anca della gamba dietro.'], Object.assign({ groups2: ['quadricipiti'] }, P2(6, 10, 0, 3))),
    comp('anca_affondo_peso', 'Ileopsoas in affondo con peso', 'anca', 'mob', 2, 2, 'affondo profondo, peso tenuto davanti',
      ['Ginocchio dietro a terra, peso in mano.', 'Scendi lentamente portando il bacino avanti e giù.', 'Fermati 2″ in basso a ogni ripetizione.'],
      [ph('reps', 6, 'Discesa lenta, 2″ fermo in basso'), ph('breath', 5, 'Resta nel punto più basso')], { groups2: ['quadricipiti'] }),
    br('anca_sagittale', 'Spaccata sagittale con supporti', 'anca', 20, 2, 2, 'blocchi sotto il bacino e ai lati',
      ['Blocchi sotto il bacino all’altezza che serve.', 'Bacino frontale, gamba dietro in linea.', 'Ogni 5 respiri togli un po’ di peso dalle mani.'], { groups2: ['femorali', 'quadricipiti'] }),

    // ---------------------------------------------------------------- quadricipiti
    ex('quad_piedi', 'Quadricipite in piedi', 'quadricipiti', 'hold', 30, 2, 2, 'tallone al gluteo, ginocchia unite',
      ['Tieniti a un appoggio.', 'Porta il tallone al gluteo.', 'Ginocchia vicine e bacino leggermente in avanti.']),
    br('quad_muro', 'Quadricipite a muro', 'quadricipiti', 10, 1, 2, 'ginocchio al muro, busto in avanti',
      ['Ginocchio contro il muro, piede in alto.', 'Busto inclinato avanti, mani a terra.', 'Avvicina il tallone al gluteo senza ruotare il bacino.'], Object.assign({ groups2: ['anca'] }, P2(10, 15, 0, 2))),

    // ---------------------------------------------------------------- adduttori
    ex('add_farfalla', 'Farfalla', 'adduttori', 'hold', 45, 2, 1, 'seduto, piante dei piedi unite',
      ['Piante dei piedi unite, talloni vicini.', 'Schiena lunga.', 'Lascia scendere le ginocchia, non spingerle.'], P2(6, 10, 0, 2)),
    ex('add_rana', 'Rana', 'adduttori', 'hold', 60, 2, 1, 'a quattro zampe, ginocchia larghe',
      ['Ginocchia larghe, caviglie in linea con le ginocchia.', 'Spingi il bacino indietro piano.', 'Appoggiati sugli avambracci.']),
    ex('add_cosacco', 'Squat del cosacco', 'adduttori', 'mob', 6, 2, 2, 'peso su un lato, l’altra gamba tesa',
      ['Gambe larghe.', 'Scendi su un lato, l’altra gamba tesa con la punta in su.', 'Passa al lato opposto senza alzarti del tutto.']),
    br('fem_pancake', 'Pancake seduto', 'adduttori', 20, 2, 1, 'seduto a gambe larghe, busto avanti a schiena lunga',
      ['Gambe larghe, rotule verso l’alto.', 'Scendi in avanti portando l’ombelico verso terra.', 'Piega dalle anche, non arrotondare la schiena.'], Object.assign({ groups2: ['femorali'] }, P2(10, 15, 0, 2))),
    br('add_taylor', 'Taylor pose', 'adduttori', 10, 1, 1, 'seduto, piante unite lontane, busto avanti',
      ['Piante dei piedi unite, più lontane della farfalla.', 'Busto avanti dalle anche.', 'Ginocchia libere di scendere.'], Object.assign({ groups2: ['glutei'] }, P2(10, 15, 0, 3))),
    br('add_diamond', 'Diamond pose', 'adduttori', 10, 1, 1, 'piedi uniti lontani, gambe a rombo',
      ['Piedi uniti lontano da te, le gambe formano un rombo.', 'Petto verso i piedi.', 'Lascia pesare il busto, senza tirare con le mani.'], Object.assign({ groups2: ['glutei', 'lombari'] }, P2(10, 15, 0, 3))),
    br('add_frog_sup', 'Frog supino con peso', 'adduttori', 10, 1, 1, 'supino, piante unite, peso sulle ginocchia',
      ['Supino, piante unite e ginocchia aperte.', 'Un peso leggero su ogni ginocchio.', 'Contrazione dell’antagonista: apri attivamente le ginocchia.'], P2(10, 15, 10, 3)),
    br('add_frog_prono', 'Frog prono a una gamba', 'adduttori', 6, 1, 2, 'prono, una gamba piegata a 90° di lato',
      ['Prono, una gamba di lato con il ginocchio a 90°.', 'Bacino che scende verso terra.', 'Antagonista: spingi il ginocchio verso l’alto e in fuori.'], P2(6, 10, 10, 2)),
    mob('add_frog_rolls', 'Frog rolls', 'adduttori', 20, 1, 1, 'dalla rana, rotola avanti e indietro',
      ['Parti in rana sugli avambracci.', 'Rotola il bacino avanti e indietro.', 'Unisci i piedi tra loro alla fine e passa in diamond.']),
    br('add_spaccata_muro', 'Spaccata frontale seduta al muro', 'adduttori', 10, 2, 1, 'glutei al muro, gambe aperte verso l’alto',
      ['Seduto con la schiena al muro, gambe larghe.', 'Lascia scendere le gambe di lato.', 'Antagonista: apri attivamente le gambe.'], Object.assign({ groups2: ['femorali'] }, P2(10, 15, 10, 2))),
    br('add_half_pancake', 'Half pancake', 'adduttori', 20, 2, 2, 'una gamba piegata, l’altra tesa di lato',
      ['Una gamba piegata dentro, l’altra tesa lateralmente.', 'Esplora angoli diversi: avanti, al centro, verso la gamba tesa.', 'Ogni 5 respiri scendi un po’ di più.'], { groups2: ['femorali'] }),
    comp('add_standing_pancake', 'Standing pancake', 'adduttori', 'mob', 2, 1, 'in piedi a gambe larghe, busto giù',
      ['Gambe larghe, ginocchia tese.', 'Passa da destra a sinistra esplorando tutti i gradi.', 'Un peso in mano aiuta a scendere.'],
      [ph('reps', 10, 'Passaggi da destra a sinistra'), ph('breath', 5, 'Raccolto al centro, petto verso terra')], { groups2: ['femorali'] }),
    br('add_box_split', 'Box split con supporti', 'adduttori', 10, 2, 1, 'spaccata frontale con blocchi sotto il bacino',
      ['Busto perpendicolare, blocchi sotto il bacino o il petto.', 'Ginocchia rivolte in alto.', 'Scarica peso sui supporti, non sulle ginocchia.'], Object.assign({ groups2: ['anca'] }, P2(10, 15, 0, 1))),
    br('add_lateral_pancake', 'Lateral pancake', 'adduttori', 10, 2, 2, 'gambe larghe, busto verso una gamba',
      ['Gambe larghe e tese.', 'Porta il busto lungo verso una gamba.', 'Ogni 5 respiri scendi un po’ di più.'], { groups2: ['femorali', 'dorsali'] }),
    comp('add_cosacco_basso', 'Cossack basso con peso davanti', 'adduttori', 'breath', 2, 2, 'in basso su una gamba, peso tenuto avanti',
      ['Scendi sul lato, l’altra gamba tesa.', 'Il peso davanti ti aiuta a restare in basso.', 'Tallone della gamba piegata a terra.'],
      [ph('breath', 6, 'In posizione bassa'), ph('reps', 10, 'Torsioni verso la gamba tesa'), ph('reps', 10, 'Piccole pulsazioni e cambio')], { groups2: ['glutei', 'femorali'] }),
    comp('add_sumo', 'Sumo squat con rotazioni', 'adduttori', 'breath', 1, 1, 'squat largo, gomiti che spingono le ginocchia',
      ['Piedi larghi e punte in fuori.', 'Gomiti dentro le ginocchia, spingi in fuori.', 'Talloni sempre a terra.'],
      [ph('breath', 10, 'In basso, gomiti che aprono le ginocchia'), ph('reps', 10, 'Rotazioni del busto sulle gambe'), ph('breath', 5, 'Respiri finali in basso')], { groups2: ['glutei', 'anca'] }),
    comp('add_squat_drill', 'Squat drill: ginocchia fuori e squat rolls', 'adduttori', 'mob', 1, 1, 'in squat profondo, ginocchia che si aprono',
      ['Squat profondo, bacino basso, talloni a terra.', 'Spingi il ginocchio in fuori con la mano dello stesso lato.', 'Negli squat rolls tieni le mani sui piedi e muovi bacino e petto, senza girare il busto.'],
      [ph('reps', 10, 'Un ginocchio alla volta, alternati'), ph('time', 10, 'Tieni: ginocchia aperte'), ph('reps', 10, 'Squat rolls: arrotonda e apri il petto')], { groups2: ['anca', 'glutei', 'lombari'] }),
    comp('add_ginocchia_fuori', 'Squat: due ginocchia fuori', 'adduttori', 'mob', 1, 1, 'squat profondo, gomiti dentro le ginocchia',
      ['Mani unite davanti al petto, gomiti all’interno delle ginocchia.', 'Apri spingendo con i gomiti e abbassa gli avambracci.', 'Bacino basso e schiena lunga.'],
      [ph('reps', 10, 'Apri le ginocchia con i gomiti'), ph('time', 10, 'Tieni nel punto più aperto')], { groups2: ['anca'] }),
    br('add_ginocchia_pnf', 'Squat: ginocchia fuori con PNF', 'adduttori', 5, 1, 1, 'squat profondo, gomiti contro le ginocchia',
      ['Gomiti all’interno delle ginocchia, bacino basso.', 'Contrai: stringi le ginocchia contro i gomiti, che resistono.', 'Rilascia e apri un po’ di più.'], Object.assign({ groups2: ['anca'] }, P2(5, 10, 0, 2))),
    mob('add_squat_rolls', 'Squat rolls', 'lombari', 10, 1, 1, 'squat profondo, mani sui piedi',
      ['Mani sui piedi, talloni a terra.', 'Chiudi il petto e porta il bacino sotto, resta un attimo.', 'Poi apri il petto e porta il bacino in antiversione.'], { groups2: ['adduttori', 'anca'] }),

    // ---------------------------------------------------------------- glutei
    ex('glutei_piccione', 'Piccione', 'glutei', 'hold', 60, 2, 2, 'gamba avanti piegata, l’altra dietro',
      ['Tibia avanti, il più possibile perpendicolare.', 'Gamba dietro distesa.', 'Scendi col busto sulla gamba avanti.'], { groups2: ['anca'] }),
    br('glutei_quattro', 'Glutei e piriformi supino', 'glutei', 10, 1, 2, 'caviglia sul ginocchio, tira a te',
      ['Sdraiato, caviglia sul ginocchio opposto.', 'Abbraccia la coscia di sotto e tirala a te.', 'Spalle e testa a terra.'], P2(10, 15, 0, 3)),
    br('glutei_seduto', 'Glutei e piriformi seduto', 'glutei', 10, 1, 2, 'seduto, caviglia sul ginocchio, busto avanti',
      ['Seduto, una caviglia sopra il ginocchio opposto.', 'Busto avanti dalle anche, schiena lunga.', 'Avvicina il piede di sotto per aumentare.'], P2(10, 15, 0, 2)),
    mob('glutei_9090_scambi', '90/90: scambi', 'glutei', 20, 1, 1, 'seduto in 90/90, passa da un lato all’altro',
      ['Seduto, entrambe le ginocchia a 90°.', 'Ruota le gambe da un lato all’altro.', 'Cerca il massimo range a ogni scambio.'], { groups2: ['anca'] }),
    br('glutei_9090', '90/90 con gamba dietro tesa', 'glutei', 10, 1, 2, 'gamba avanti a 90°, quella dietro distesa',
      ['Gamba avanti a 90°, l’altra distesa dietro.', 'Bacino frontale.', 'Busto avanti sulla gamba piegata.'], Object.assign({ groups2: ['anca'] }, P2(10, 15, 0, 2))),
    comp('glutei_9090_lift', '90/90 lifts', 'glutei', 'mob', 2, 2, 'in 90/90, solleva il piede della gamba dietro',
      ['Seduto in 90/90 con il busto dritto.', 'Solleva il piede della gamba dietro senza inclinarti.', 'Rinforzo a fine corsa: rotazione interna dell’anca.'],
      [ph('reps', 10, 'Sollevamenti con 1″ fermo in alto'), ph('time', 10, 'Tieni in alto')], { groups2: ['anca'] }),

    // ---------------------------------------------------------------- femorali
    ex('fem_elastico', 'Femorale supino con elastico', 'femorali', 'hold', 45, 3, 2, 'gamba tesa in alto, elastico al piede',
      ['L’altra gamba resta distesa a terra.', 'Tira l’elastico finché senti la coscia dietro.', 'Ginocchio quasi teso, punta del piede verso di te.'], P2(6, 10, 0, 2)),
    ex('fem_slanci', 'Slanci della gamba', 'femorali', 'mob', 12, 2, 2, 'in piedi, oscillazioni avanti e indietro',
      ['Tieniti a un appoggio.', 'Lascia oscillare la gamba come un pendolo.', 'Aumenta l’ampiezza poco alla volta.'], { groups2: ['anca'] }),
    comp('fem_chiusura_sup', 'Chiusura gamba-busto supina', 'femorali', 'breath', 1, 2, 'supino, gamba piegata e poi tesa verso il petto',
      ['Supino, l’altra gamba distesa a terra.', 'Prima gamba piegata al petto, poi stendila.', 'Bacino a terra, non sollevarlo.'],
      [ph('breath', 10, 'Gamba piegata, coscia al petto'), ph('pnf', 0, 'Stendi la gamba'), ph('breath', 10, 'Gamba tesa, respiri finali')], P2(10, 15, 0, 1)),
    br('fem_chiusura_muro', 'Chiusura gamba-busto con piede al muro', 'femorali', 10, 1, 2, 'ginocchio dietro a terra, pianta del piede davanti al muro',
      ['Gamba davanti tesa, pianta contro il muro; ginocchio dietro sotto l’anca.', 'Anche allineate e bacino in antiversione.', 'Scendi a petto aperto, busto un po’ verso l’esterno della gamba le prime volte.'], Object.assign({ groups2: ['polpacci'] }, P2(10, 15, 0, 3))),
    br('fem_chiusura_sag', 'Chiusura in spaccata sagittale a gamba flessa', 'femorali', 10, 1, 2, 'gamba avanti leggermente piegata, blocchi sotto il bacino',
      ['Spaccata sagittale con la gamba avanti flessa.', 'Blocchi sotto il bacino all’altezza che serve.', 'Petto sulla coscia, poi stendi piano.'], Object.assign({ groups2: ['anca'] }, P2(10, 15, 0, 3))),
    comp('fem_pike_seduto', 'Pike seduto con piega e stendi', 'femorali', 'breath', 2, 1, 'seduto, busto sulle cosce',
      ['Seduto a gambe unite, busto avanti.', 'Piega e stendi le ginocchia tenendo il petto sulle cosce.', 'Stendi solo fin dove il petto resta in contatto.'],
      [ph('breath', 5, 'In posizione'), ph('reps', 10, 'Piega e stendi le ginocchia'), ph('breath', 10, 'Gambe tese, respiri finali')], { groups2: ['polpacci'] }),
    comp('fem_pike_panca', 'Pike su panca con peso', 'femorali', 'breath', 2, 1, 'seduto su panca, peso tra le mani',
      ['Seduto sul bordo, gambe tese davanti.', 'Il peso porta il busto in basso.', 'Alterna le gambe fermandoti 2″ in fondo.'],
      [ph('breath', 5, 'In posizione'), ph('reps', 20, 'Piega e stendi alternando le gambe, 2″ in fondo'), ph('breath', 10, 'Respiri finali')], { groups2: ['polpacci'] }),
    comp('fem_pike_mono', 'Pike a terra a una gamba', 'femorali', 'breath', 2, 2, 'una gamba tesa, l’altra raccolta',
      ['Una gamba tesa, l’altra piegata.', 'Busto lungo sulla gamba tesa.', 'Cambia la posizione della gamba raccolta tra le due fasi.'],
      [ph('breath', 10, 'Gamba opposta raccolta davanti'), ph('breath', 10, 'Gamba opposta raccolta dietro')], { groups2: ['polpacci'] }),
    br('fem_pike_piedi', 'Pike in piedi a una gamba piegata', 'femorali', 6, 1, 2, 'in piedi, una gamba avanti tesa',
      ['Gamba avanti tesa, quella dietro piegata.', 'Busto avanti a schiena lunga.', 'Petto verso il ginocchio della gamba tesa.'], P2(6, 15, 0, 2)),
    br('fem_pike_terra', 'Pike a terra a gambe tese', 'femorali', 15, 2, 1, 'seduto, petto sulle gambe tese',
      ['Gambe tese e unite.', 'Piega dalle anche, petto sulle cosce.', 'Lascia pesare il busto, mani libere.'], { groups2: ['polpacci', 'lombari'] }),
    comp('fem_pike_inverso', 'Inverted pike alla spalliera', 'femorali', 'mob', 3, 1, 'appeso o appoggiato, gambe verso il viso',
      ['Schiena alla spalliera, gambe tese verso l’alto.', 'Porta i piedi verso il viso con il controllo.', 'Cerca ogni volta un po’ più di profondità.'],
      [ph('reps', 10, 'Piega e stendi cercando profondità'), ph('breath', 8, 'Respiri finali nella posizione più profonda')], { groups2: ['lombari'] }),

    // ---------------------------------------------------------------- polpacci
    br('polp_muro', 'Polpaccio al muro', 'polpacci', 6, 1, 2, 'gamba dietro tesa, tallone a terra',
      ['Mani al muro, una gamba dietro.', 'Tallone a terra, ginocchio teso.', 'Porta il bacino verso il muro.'], P2(6, 10, 0, 2)),
    ex('polp_soleo', 'Soleo a ginocchio piegato', 'polpacci', 'hold', 45, 2, 2, 'come sopra, ginocchio flesso',
      ['Stessa posizione del polpaccio al muro.', 'Piega il ginocchio dietro.', 'Tallone sempre a terra.']),
    br('polp_busto', 'Polpacci a busto flesso in avanti', 'polpacci', 20, 2, 1, 'in piedi, avampiedi su un rialzo, busto giù',
      ['Avampiedi su un rialzo, talloni a terra.', 'Piega il busto in avanti a gambe tese.', 'Ogni 5 respiri scendi un po’ di più.'], { groups2: ['femorali'] }),
    comp('polp_falso_affondo', 'Falso affondo dinamico', 'polpacci', 'mob', 1, 2, 'affondo corto, ginocchio che va oltre la punta',
      ['Piede avanti, tallone a terra.', 'Spingi il ginocchio oltre la punta del piede.', 'All’ultima ripetizione resta in fondo.'],
      [ph('reps', 10, 'Spinte del ginocchio in avanti'), ph('breath', 5, 'Fermo in fondo all’ultima')], { groups2: ['quadricipiti'] }),
    comp('anca_pulsazioni', 'Affondo con pulsazioni del bacino', 'anca', 'mob', 2, 2, 'ginocchio dietro a terra, mani dietro la testa',
      ['Ginocchio dietro su un tappetino.', 'Mani dietro la testa, busto eretto.', 'Piccole pulsazioni del bacino verso il basso.'],
      [ph('reps', 20, 'Pulsazioni lente verso il basso')], { groups2: ['quadricipiti'] }),
    // ---------------------------------------------------------------- varianti di casa (0.4.2): sedia, stipite, tavolo, blocchi
    br('glutei_piccione_blocco', 'Piccione con blocco sotto il bacino', 'glutei', 6, 1, 2, 'gamba avanti piegata, blocco sotto il gluteo',
      ['Tibia davanti il più possibile di traverso.', 'Blocco sotto il gluteo della gamba davanti: il bacino resta dritto.', 'Busto lungo in avanti sopra la gamba piegata.'], Object.assign({ groups2: ['anca'] }, P2(6, 10, 0, 2))),
    br('spalle_sedia', 'Flessione spalle con la sedia sotto la schiena', 'spalle', 20, 3, 1, 'seduto a terra, scapole sulla seduta, braccia oltre la testa',
      ['Sedia girata di lato e ferma contro il muro: lo schienale non ostacola le braccia.', 'Scapole sul bordo della seduta, bacino basso.', 'Costole giù: l’allungamento è nelle spalle, non nella schiena.'], { groups2: ['dorsali', 'petto'] }),
    br('dorsali_stipite', 'Side bend allo stipite', 'dorsali', 20, 3, 2, 'di fianco alla porta, mani sullo stipite sopra la testa',
      ['Piedi vicini allo stipite.', 'Afferra lo stipite in alto con la mano lontana e più in basso con l’altra.', 'Spingi il bacino lontano: il corpo fa un arco.'], { groups2: ['lombari', 'addome'] }),
    br('petto_sedie', 'Pettorale tra due sedie', 'petto', 20, 2, 1, 'mani su due sedie, petto che scende tra le mani',
      ['Due sedie stabili contro il muro, alla larghezza delle spalle o poco più.', 'Ginocchia a terra all’inizio, piedi quando sei più sciolto.', 'Scendi piano finché le spalle lo permettono.'], { groups2: ['spalle'] }),
    br('spalle_est_sedia', 'Estensione spalle alla sedia', 'spalle', 10, 2, 1, 'mani dietro sulla seduta, scendi',
      ['Sedia ferma contro il muro, mani sul bordo della seduta dietro di te.', 'Scendi piegando le gambe, braccia tese.', 'Petto aperto, spalle lontane dalle orecchie.'], Object.assign({ groups2: ['petto', 'braccia'] }, P2(10, 12, 0, 2))),
    br('spalle_flex_sedia', 'Flessione spalle allo schienale', 'spalle', 10, 2, 1, 'mani sullo schienale o sul tavolo, busto che scende',
      ['Mani su un appoggio all’altezza del bacino.', 'Gambe sotto le anche, busto parallelo a terra.', 'Lascia scendere il petto tra le braccia.'], Object.assign({ groups2: ['dorsali'] }, P2(8, 12, 0, 1))),
    br('dorsali_tavolo', 'Dorsale al tavolo di lato', 'dorsali', 20, 1, 2, 'mani sul bordo del tavolo, bacino indietro e di lato',
      ['Mani sul bordo del tavolo, braccia tese.', 'Bacino indietro finché il busto è quasi orizzontale.', 'Sposta il bacino di lato: si apre il fianco opposto.'], { groups2: ['spalle'] }),
    comp('fem_pike_blocchi', 'Pike seduto sui blocchi', 'femorali', 'breath', 2, 1, 'seduto sui blocchi, gambe tese, busto giù',
      ['Blocchi sotto i glutei, gambe tese davanti.', 'Piega dalle anche, petto verso le cosce.', 'Se vuoi, tieni uno zaino tra le mani come peso.'],
      [ph('breath', 5, 'In posizione'), ph('reps', 20, 'Piega e stendi alternando le gambe, 2″ in fondo'), ph('breath', 10, 'Respiri finali')], { groups2: ['polpacci', 'lombari'] }),
    comp('fem_pike_rialzo', 'Pike in piedi sui blocchi', 'femorali', 'mob', 3, 1, 'in piedi sui blocchi, mani oltre i piedi',
      ['Piedi uniti sui blocchi, ginocchia tese.', 'Piega dalle anche e lascia scendere le mani sotto il livello dei piedi.', 'Piega e stendi le ginocchia cercando ogni volta un po’ più di profondità.'],
      [ph('reps', 10, 'Piega e stendi cercando profondità'), ph('breath', 8, 'Respiri finali nella posizione più profonda')], { groups2: ['polpacci', 'lombari'] }),
    comp('ponte_sedia', 'Ponte con piedi sulla sedia', 'addome', 'breath', 2, 1, 'piedi sulla seduta, spinte che aprono le spalle',
      ['Sedia ferma contro il muro, piedi sulla seduta.', 'Sali in ponte con le mani a terra.', 'Spingi con le gambe per portare il petto oltre le mani.'],
      [ph('breath', 5, 'In posizione'), ph('reps', 10, 'Spinte dinamiche con le gambe'), ph('breath', 5, 'Respiri finali in fondo')], { groups2: ['spalle', 'anca'] }),

    // ---------------------------------------------------------------- tronco: mobilità, forza e rotazioni
    mob('tronco_quadrupedia', 'Rotazioni del torace in quadrupedia', 'dorsali', 8, 1, 2, 'a quattro zampe, mano dietro la testa',
      ['Ginocchia sotto le anche, bacino fermo.', 'Porta il gomito verso il braccio opposto, poi aprilo verso il soffitto.', 'Segui il gomito con lo sguardo.'], { groups2: ['spalle', 'lombari'] }),
    mob('tronco_libro', 'Libro aperto', 'dorsali', 8, 1, 2, 'sul fianco, ginocchia piegate, braccio che si apre',
      ['Ginocchia piegate, sovrapposte e ferme a terra.', 'Apri il braccio di sopra come la pagina di un libro.', 'Espira in apertura e lascia ruotare il petto.'], { groups2: ['petto', 'lombari'] }),
    mob('tronco_mulino', 'Mulino', 'addome', 6, 1, 2, 'in piedi, un braccio in alto, l’altra mano verso il piede',
      ['Piedi più larghi delle spalle, un braccio verso il soffitto.', 'Sposta il bacino di lato e scendi con la schiena lunga.', 'Guarda la mano in alto; fermati prima di arrotondarti.'], { groups2: ['femorali', 'glutei', 'spalle'] }),
    mob('tronco_tergicristallo', 'Tergicristalli', 'addome', 10, 1, 1, 'supino, ginocchia a 90° da un lato all’altro',
      ['Braccia aperte, spalle sempre a terra.', 'Ginocchia unite sopra le anche.', 'Scendi solo finché controlli il ritorno.'], { groups2: ['lombari'] }),
    mob('tronco_deadbug', 'Dead bug', 'addome', 12, 1, 1, 'supino, braccio e gamba opposti che si allontanano',
      ['Zona lombare a contatto con il tappetino.', 'Allontana braccio e gamba opposti, espirando.', 'Se la schiena si stacca, accorcia il movimento.']),
    mob('tronco_plank_rot', 'Plank laterale con rotazione', 'addome', 6, 1, 2, 'sull’avambraccio, il braccio libero passa sotto il busto',
      ['Gomito sotto la spalla, bacino alto.', 'Porta la mano sotto il busto e riaprila verso l’alto.', 'Più facile: ginocchio di sotto a terra.'], { groups2: ['spalle', 'dorsali'] }),
    mob('tronco_twist', 'Russian twist lento', 'addome', 16, 1, 1, 'seduto, busto indietro, ruota da un lato all’altro',
      ['Talloni a terra, schiena lunga e inclinata indietro.', 'Ruota il petto, non solo le braccia.', 'Per aumentare tieni uno zaino leggero.'], { groups2: ['lombari'] }),
    ex('tronco_hollow', 'Hollow hold', 'addome', 'hold', 20, 2, 1, 'supino, spalle e gambe sollevate',
      ['Zona lombare schiacciata a terra.', 'Spalle e gambe appena sollevate.', 'Più facile: ginocchia piegate o braccia lungo i fianchi.']),
    mob('tronco_jefferson', 'Jefferson curl leggero', 'lombari', 5, 2, 1, 'in piedi su un rialzo, scendi una vertebra alla volta',
      ['Mento al petto, poi arrotonda la schiena dall’alto verso il basso.', 'Ginocchia tese ma non bloccate.', 'Prima senza peso, poi con uno zaino molto leggero.'], { groups2: ['femorali'] }),
    mob('tronco_estensioni', 'Estensioni a terra con rotazione', 'lombari', 8, 1, 1, 'prono, mani dietro la testa, solleva e ruota',
      ['Stringi i glutei, piedi a terra.', 'Solleva poco il petto, poi ruota un gomito verso l’alto.', 'Torna al centro, scendi e cambia lato.'], { groups2: ['dorsali', 'glutei'] }),

    // ---------------------------------------------------------------- tecnica per squat e stacco, quadricipiti, compressione (0.7.0)
    mob('tec_hinge', 'Hip hinge col bastone', 'femorali', 8, 2, 1, 'in piedi, bastone lungo la schiena, bacino indietro',
      ['Bastone a contatto con nuca, dorso e sacro: i tre punti non si staccano mai.', 'Ginocchia appena piegate, bacino che va indietro.', 'Fermati quando uno dei tre contatti si perde.'], { groups2: ['lombari', 'glutei'] }),
    mob('tec_rockback', 'Rock-back a quattro zampe', 'glutei', 10, 1, 1, 'a quattro zampe, bacino verso i talloni',
      ['Schiena neutra, mani ferme.', 'Porta il bacino indietro lentamente.', 'Fermati appena senti il bacino ruotare sotto: quello è il tuo limite.'], { groups2: ['lombari', 'adduttori'] }),
    mob('tec_squat_pausa', 'Squat lento con pausa', 'quadricipiti', 5, 2, 1, 'scendi in 4″, resta 2-3″ sopra il butt wink',
      ['Scendi in 4 secondi con i piedi ben piantati.', 'Fermati poco prima che il bacino ruoti e resta 2-3 secondi.', 'Risali con la stessa forma. Filmati di lato per controllare.'], { groups2: ['glutei', 'adduttori'] }),
    mob('add_pancake_gm', 'Pancake good morning da seduto', 'adduttori', 8, 3, 1, 'gambe larghe, busto lungo che scende e risale',
      ['Siediti su un blocco se il bacino ruota indietro.', 'Scendi dalle anche a schiena lunga, zaino leggero al petto.', 'Risali con la forza, senza arrotondare.'], { groups2: ['femorali', 'lombari'] }),
    br('quad_hero', 'Hero pose su blocco', 'quadricipiti', 10, 1, 1, 'seduto tra i talloni, glutei sul blocco',
      ['Ginocchia vicine, dorso dei piedi a terra.', 'Glutei sul blocco, busto alto.', 'Se tirano le ginocchia, alza il blocco.'], { groups2: ['polpacci'] }),
    br('quad_hero_recl', 'Hero pose reclinata', 'quadricipiti', 8, 1, 1, 'dalla hero pose, busto indietro sui gomiti',
      ['Prima deve essere comoda la hero pose seduta.', 'Scendi sulle mani, poi sui gomiti o su un cuscino.', 'Glutei contratti e costole basse: non inarcare.'], { groups2: ['anca'] }),
    mob('quad_reverse_nordic', 'Reverse Nordic controllato', 'quadricipiti', 6, 2, 1, 'in ginocchio, busto indietro in un pezzo solo',
      ['Anche distese e glutei contratti.', 'Scendi in 4 secondi, come una tavola dalle ginocchia alla testa.', 'Cuscino o blocchi dietro come limite; lontano dal cedimento.'], { groups2: ['anca'] }),
    ex('anca_lsit', 'L-sit raccolto sui blocchi', 'anca', 'hold', 12, 3, 1, 'mani sui blocchi, bacino e piedi sollevati',
      ['Braccia tese, spinte a terra, spalle lontane dalle orecchie.', 'Solleva il bacino, poi le ginocchia al petto.', 'Più facile: un piede a terra. Più difficile: stendi una gamba.'], { groups2: ['addome', 'spalle'] }),
    mob('anca_compressioni', 'Compressioni a gambe tese', 'anca', 8, 2, 1, 'seduto a gambe larghe, solleva i talloni da terra',
      ['Mani a terra davanti alle cosce: più sono avanti, più è difficile.', 'Ginocchia tese, solleva i talloni di pochi centimetri.', 'Tieni il busto fermo, un secondo in alto.'], { groups2: ['addome', 'quadricipiti'] }),
    comp('anca_rot_seduto', 'Rotazioni dell’anca da seduto', 'glutei', 'mob', 1, 2, 'seduto su una sedia, elastico alle caviglie, la coscia resta ferma',
      ['Coscia ferma sulla sedia: si muove solo la gamba dal ginocchio in giù.', 'Piede verso l’esterno = rotazione interna dell’anca. Piede verso l’interno = rotazione esterna.', 'Un secondo di pausa in fondo, ritorno lento.'],
      [ph('reps', 8, 'Piede verso l’esterno'), ph('reps', 8, 'Piede verso l’interno')], { groups2: ['anca'] }),

    // ---------------------------------------------------------------- scale pancake e compressioni (0.9.0)
    mob('pan_bacino_sedia', 'Rotazioni del bacino sulla sedia', 'lombari', 8, 2, 1, 'sul bordo della sedia, arrotonda e poi apri il petto',
      ['Arrotonda la schiena e siediti sull’osso sacro.', 'Spingi il sedere indietro e apri il petto.', 'Il movimento parte dal bacino, non dalle spalle.'], { groups2: ['adduttori', 'anca'] }),
    mob('pan_sedia', 'Pancake sulla sedia', 'adduttori', 8, 3, 1, 'sul bordo della sedia, gambe larghe, busto avanti',
      ['Piedi piatti a terra, ginocchia in linea con le punte.', 'Porta avanti il petto piegandoti dalle anche.', 'Fermati appena la schiena si arrotonda.'], { groups2: ['femorali', 'lombari'] }),
    rst(20, comp('pan_piedi_sedia', 'Gambe larghe in piedi, mani sulla sedia', 'adduttori', 'mob', 2, 1, 'mani sulla sedia, piega e stendi piano le ginocchia',
      ['Sedia ferma contro il muro, peso sui piedi.', 'Schiena lunga, sedere indietro.', 'Stendi le ginocchia solo finché la schiena resta lunga.'],
      [ph('reps', 8, 'Piega e stendi le ginocchia'), ph('breath', 4, 'Resta fermo')], { groups2: ['femorali'] })),
    mob('add_rockback_lato', 'Rock-back con una gamba di lato', 'adduttori', 8, 2, 2, 'a quattro zampe, una gamba tesa di lato, bacino indietro',
      ['Piede di lato tutto a terra, punta in avanti.', 'Porta il bacino indietro con la schiena neutra.', 'Senti l’interno coscia, non l’inguine: se punge, accorcia.'], { groups2: ['femorali'] }),
    mob('pan_bacino_rialzo', 'Rotazioni del bacino su un rialzo', 'lombari', 8, 2, 1, 'seduto su un rialzo a gambe larghe, arrotonda e apri',
      ['Ginocchia piegate quanto serve.', 'Arrotonda, poi spingi il sedere indietro e apri il petto.', 'Cerca di sederti davanti agli ischi.'], { groups2: ['adduttori', 'anca'] }),
    mob('pan_rialzo', 'Pancake su un rialzo alto', 'adduttori', 8, 3, 1, 'rialzo di 20-30 cm, ginocchia piegate, busto avanti',
      ['Blocchi e cuscini stabili sotto il sedere.', 'Ginocchia piegate, talloni a terra.', 'Scendi dalle anche a schiena lunga.'], { groups2: ['femorali', 'lombari'] }),
    rst(20, comp('pan_piedi_blocchi', 'Gambe larghe in piedi, mani sui blocchi', 'adduttori', 'mob', 2, 1, 'mani su due blocchi in verticale, piega e stendi le ginocchia',
      ['Blocchi in verticale davanti a te.', 'Schiena lunga, sedere verso l’alto.', 'Stendi le ginocchia senza arrotondare la schiena.'],
      [ph('reps', 8, 'Piega e stendi le ginocchia'), ph('breath', 4, 'Resta fermo')], { groups2: ['femorali'] })),
    mob('pan_blocchi', 'Pancake su due blocchi', 'adduttori', 8, 3, 1, 'due blocchi sotto il sedere, ginocchia quasi tese',
      ['Due blocchi impilati e stabili.', 'Rotule verso l’alto, ginocchia quasi tese.', 'Porta avanti il petto, non la testa.'], { groups2: ['femorali', 'lombari'] }),
    rst(30, comp('pan_piedi_zaino', 'Gambe larghe in piedi con lo zaino', 'adduttori', 'mob', 2, 1, 'zaino sulle spalle, busto giù a schiena lunga',
      ['Zaino stretto, peso vicino alla schiena.', 'Sedere indietro, scendi in 3 secondi.', 'Fermati prima che la schiena si arrotondi.'],
      [ph('reps', 8, 'Scendi a schiena lunga e risali'), ph('breath', 4, 'Resta in basso')], { groups2: ['femorali', 'lombari'] })),
    mob('pan_cinghie', 'Pancake su un blocco con le cinghie', 'adduttori', 8, 3, 1, 'un blocco sotto il sedere, le cinghie ti tirano avanti',
      ['Una cinghia attorno a ogni piede.', 'Tirati avanti con il petto, spalle basse.', 'Cerca di appoggiare gli avambracci sui blocchi.'], { groups2: ['femorali', 'lombari'] }),
    rst(20, rsec(6, mob('comp_sedia_ginocchio', 'Compressione sulla sedia, ginocchio piegato', 'anca', 8, 2, 2, 'sollevi un ginocchio e resti su 3 secondi',
      ['Busto alto, mani ai lati della sedia.', 'Solleva il ginocchio e resta su 3 secondi.', 'Il bacino non si muove: se cede, sali di meno.'], { groups2: ['addome', 'quadricipiti'] }))),
    rst(20, rsec(5, mob('comp_sedia_tesa', 'Compressione sulla sedia, gamba tesa', 'anca', 8, 2, 2, 'una gamba tesa, solleva il tallone di pochi centimetri',
      ['Ginocchio teso prima di sollevare.', 'Pochi centimetri, un secondo in alto.', 'Il busto non va indietro.'], { groups2: ['addome', 'quadricipiti'] }))),
    rst(20, rsec(5, mob('comp_rialzo', 'Compressione su un rialzo, una gamba', 'anca', 8, 2, 2, 'seduto su 20-30 cm, una gamba tesa alla volta',
      ['Bacino dritto prima di partire.', 'Solleva una gamba tesa, un secondo in alto.', 'Mani leggere: non spingerti indietro.'], { groups2: ['addome', 'quadricipiti'] }))),
    rst(30, rsec(5, mob('comp_blocco', 'Compressioni su un blocco', 'anca', 8, 2, 1, 'seduto su un blocco, solleva insieme le due gambe tese',
      ['Mani a terra davanti alle cosce.', 'Solleva insieme i talloni, un secondo in alto.', 'Schiena lunga: quando si arrotonda hai finito.'], { groups2: ['addome', 'quadricipiti'] }))),

    // ---------------------------------------------------------------- verticale (0.8.0)
    rst(20, mob('vert_polsi', 'Sollevamento del palmo', 'braccia', 10, 2, 1, 'a quattro zampe, stacca la base del palmo',
      ['Mani sotto le spalle, dita aperte.', 'Spingi con le dita e stacca solo la base del palmo.', 'Torna giù lentamente, braccia tese.'])),
    rst(30, mob('vert_uscita', 'Uscita laterale dalla verticale', 'spalle', 5, 1, 2, 'dalla verticale, gira e scendi un piede alla volta',
      ['Libera lo spazio di fianco a te.', 'Fai un passo con una mano e lascia girare il bacino.', 'Scendi un piede alla volta, come in una ruota.'], { groups2: ['addome'] })),
    rst(60, ex('vert_muro', 'Verticale pancia al muro', 'spalle', 'hold', 30, 2, 1, 'pancia al muro, mani vicine alla parete',
      ['Spingi il pavimento lontano da te.', 'Costole chiuse e glutei contratti, corpo in linea.', 'Solo la punta dei piedi tocca il muro.'], { groups2: ['braccia', 'addome'] })),
    rst(45, mob('vert_spinte', 'Spinte delle spalle in verticale', 'spalle', 6, 2, 1, 'pancia al muro, braccia tese, si muovono solo le spalle',
      ['Gomiti sempre tesi.', 'Lascia scendere il corpo tra le spalle, poi spingi in alto.', 'Un secondo di pausa in alto.'], { groups2: ['addome'] })),
    rst(30, mob('vert_stacchi', 'Stacchi dal muro', 'spalle', 3, 6, 1, 'pancia al muro, stacca un piede e poi l’altro',
      ['Stacca un piede, poi l’altro, senza spingerti via.', 'Cadi verso le dita? Premi con i polpastrelli.', 'Cadi verso i palmi? Premi con la base della mano.'], { groups2: ['braccia', 'addome'] })),
    rst(45, mob('vert_slanci_muro', 'Slanci in verticale al muro', 'spalle', 3, 2, 1, 'mani a un palmo dal muro, slancia una gamba',
      ['Mani a terra prima dello slancio, braccia tese.', 'Una gamba slancia, l’altra spinge poco.', 'I talloni toccano il muro senza sbattere.'], { groups2: ['addome', 'femorali'] })),
    rst(60, mob('vert_libera', 'Slanci in verticale libera', 'spalle', 3, 3, 1, 'slancio senza muro, gambe aperte e poi unite',
      ['Solo se sai già uscire di lato.', 'Fermati a gambe aperte, poi uniscile.', 'Correggi con le dita, non con i gomiti.'], { groups2: ['braccia', 'addome'] })),
    rst(75, mob('vert_pike', 'Pike push-up', 'spalle', 5, 2, 1, 'bacino in alto, la testa scende davanti alle mani',
      ['Bacino alto, peso sulle mani.', 'La testa scende davanti alle mani, come la punta di un triangolo.', 'Fermati con 3 ripetizioni di margine.'], { groups2: ['braccia'] })),
    rst(90, mob('vert_pike_sedia', 'Pike push-up con i piedi sulla sedia', 'spalle', 5, 2, 1, 'piedi su una sedia ferma contro il muro, bacino alto',
      ['Sedia contro il muro: non deve scivolare.', 'Busto quasi verticale, bacino sopra le spalle.', 'Fermati con 3 ripetizioni di margine.'], { groups2: ['braccia'] }))
  ];

  // Descrizioni degli esercizi del programma (testi originali, scritti per l’app)
  const DESCR = {
      "pan_bacino_sedia": "Siediti sul bordo di una sedia stabile, gambe larghe e piedi a terra. Prima arrotonda la schiena e lascia ruotare il bacino indietro, poi fai il contrario: spingi il sedere indietro, allunga la schiena e apri il petto. È il gesto che serve per scendere in pancake senza arrotondare. Vai lento e cerca di muovere solo il bacino.",
      "pan_sedia": "Siediti sul bordo di una sedia stabile, gambe larghe, piedi piatti e ginocchia in linea con le punte. Spingi il sedere indietro e porta avanti il petto piegandoti dalle anche. Fermati appena la schiena comincia ad arrotondarsi, resta un attimo e risali. Nella tenuta appoggia i gomiti sulle cosce oppure le mani su due blocchi e respira con calma. La sedia tiene alto il bacino, per questo è il punto di partenza.",
      "pan_piedi_sedia": "In piedi a gambe larghe davanti a una sedia ferma contro il muro. Appoggia le mani sulla seduta con la schiena lunga e il sedere indietro. Piega un po’ le ginocchia, poi stendile lentamente finché senti tirare l’interno e il dietro delle cosce. Dopo le ripetizioni resta fermo qualche respiro. La tensione deve stare a metà coscia: se la senti dietro il ginocchio, piegalo un po’.",
      "add_rockback_lato": "Mettiti a quattro zampe e distendi una gamba di lato, con tutto il piede a terra e la punta in avanti. Tieni la schiena neutra e porta il bacino indietro verso il tallone della gamba piegata: senti allungare l’interno coscia della gamba tesa. Torna avanti e ripeti, poi resta indietro qualche respiro. Sei tu a decidere quanto scendere. Se senti pungere all’inguine, avvicina il piede o fermati prima.",
      "pan_bacino_rialzo": "Seduto su un rialzo di 20-30 cm fatto con blocchi e cuscini stabili, gambe larghe e ginocchia piegate. Arrotonda la schiena, poi spingi il sedere indietro e apri il petto fino a sentirti seduto dritto. È lo stesso gesto della sedia, ma con meno aiuto. Se non riesci a stare dritto, alza ancora il rialzo.",
      "pan_rialzo": "Siediti su un rialzo stabile di 20-30 cm, gambe larghe, talloni a terra e ginocchia piegate. Porta avanti il petto piegandoti dalle anche, con le mani che camminano a terra davanti a te. Fermati quando la schiena si arrotonda e risali. Le ginocchia si stendono da sole con le settimane: non forzarle adesso.",
      "pan_piedi_blocchi": "In piedi a gambe larghe, con le mani su due blocchi in verticale davanti a te. Tieni la schiena lunga e il sedere in alto. Piega le ginocchia e poi stendile piano, senza arrotondare la schiena. Chiudi con qualche respiro fermo. È il passo dopo la sedia, perché l’appoggio è più basso.",
      "pan_blocchi": "Siediti su due blocchi impilati, gambe larghe e ginocchia quasi tese, rotule verso l’alto. Porta avanti il petto dalle anche e lascia scorrere le mani a terra. L’obiettivo è un busto a circa 45 gradi con la schiena lunga, non toccare terra con la testa. Nella tenuta avanza di poco a ogni espirazione.",
      "pan_piedi_zaino": "In piedi a gambe larghe con uno zaino leggero sulle spalle. Spingi il sedere indietro e scendi lentamente con la schiena lunga, poi risali con glutei e femorali. Il peso ti porta più in basso e allena la forza proprio dove manca. Aumenta di poco e solo se la schiena resta lunga per tutta la serie.",
      "pan_cinghie": "Siediti su un solo blocco, gambe larghe e tese, con una cinghia attorno a ogni piede. Tieni le cinghie e tirati avanti con il petto, piegandoti dalle anche. Metti due blocchi davanti a te: sono il traguardo per gli avambracci. Tira con costanza, senza strappi, e lascia piegare un po’ le ginocchia se senti fastidio dietro.",
      "comp_sedia_ginocchio": "Siediti dritto a metà della sedia, con le mani ai lati. Solleva un ginocchio piegato sopra l’altezza dell’anca, resta su tre secondi e scendi piano. Il bacino deve restare fermo e la schiena lunga: conta l’altezza a cui ci riesci, non quella massima. Allena i flessori dell’anca quando sono accorciati, cioè dove di solito sono deboli. Un crampo davanti alla coscia è comune: fermati e riparti.",
      "comp_sedia_tesa": "Siediti dritto a metà della sedia e distendi una gamba davanti a te con il tallone a terra. Tendi il ginocchio e solleva il tallone di pochi centimetri, un secondo in alto e giù. Non andare indietro con il busto e non lasciare che la schiena si arrotondi. Se il ginocchio si piega, solleva di meno.",
      "comp_rialzo": "Seduto su un rialzo di 20-30 cm con le gambe tese e un po’ aperte, mani a terra o ai lati. Metti il bacino dritto, poi solleva una gamba tesa di pochi centimetri e resta un secondo. Quando il bacino comincia a ruotare indietro, la ripetizione è finita. Le mani servono solo per l’equilibrio.",
      "comp_blocco": "Seduto su un blocco a gambe larghe e tese, mani a terra davanti alle cosce. Solleva insieme i due talloni di pochi centimetri, resta un secondo e scendi piano. Tieni la schiena lunga e non andare indietro. Più porti avanti le mani, più è difficile.",
      "vert_polsi": "A quattro zampe, con le mani sotto le spalle e le dita aperte. Tieni le braccia tese e premi con le dita finché la base del palmo si solleva da terra; resta un istante e torna giù con controllo. È lo stesso gesto che userai per frenare quando in verticale cadi in avanti. Se i polsi fanno male, riduci il peso portando il bacino più indietro.",
      "vert_uscita": "È la prima cosa da imparare, perché ti permette di scendere senza cadere sulla schiena. Parti dalla verticale al muro con spazio libero di fianco. Sposta una mano di lato, lascia girare il bacino e fai scendere un piede e poi l’altro, come alla fine di una ruota. Provala da tutti e due i lati, prima lentamente. Quando ti viene senza pensarci puoi lavorare lontano dal muro.",
      "vert_muro": "Parti con le mani a terra e i piedi contro la parete, poi cammina con le mani verso il muro finché il corpo è quasi verticale. La pancia guarda la parete. Spingi il pavimento, chiudi le costole e stringi i glutei, lasciando al muro solo la punta dei piedi. Respira corto. Per scendere allontana le mani oppure usa l’uscita laterale. Fermati prima che le braccia cedano.",
      "vert_spinte": "Nella verticale con la pancia al muro tieni i gomiti tesi per tutto il tempo. Lascia che il corpo scenda di pochi centimetri tra le spalle, poi spingi il pavimento e porta le spalle verso le orecchie. Il movimento è piccolo e parte dalle scapole. Fai una pausa in alto: è la posizione da tenere in verticale.",
      "vert_stacchi": "Dalla verticale con la pancia al muro stacca un piede e portalo sopra il bacino, poi prova con l’altro. L’obiettivo è restare in equilibrio qualche istante, controllando con le dita e la base del palmo, senza spingerti via dal muro. Se perdi la linea, riappoggia un piede. All’inizio conta anche mezzo secondo.",
      "vert_slanci_muro": "Metti le mani a terra a circa un palmo dal muro, spalle sopra i polsi e sguardo tra le mani. Una gamba tesa slancia verso l’alto mentre l’altra dà una piccola spinta. Cerca di arrivare in verticale con la forza appena sufficiente: i talloni devono sfiorare il muro. Alterna la gamba che slancia.",
      "vert_libera": "Lontano dal muro, con spazio libero attorno e l’uscita laterale già sicura. Slancia come al muro, ma fermati con le gambe aperte: è più facile trovare l’equilibrio. Quando sei stabile, unisci le gambe piano. Se cadi verso le dita premi con i polpastrelli, se cadi verso i palmi premi con la base della mano. Se vai oltre, esci di lato.",
      "vert_pike": "Mani a terra poco più larghe delle spalle, piedi vicini e bacino in alto, come una V rovesciata. Piega i gomiti e porta la testa davanti alle mani, finché sfiora il pavimento, poi spingi e torna su. I gomiti vanno indietro, non in fuori. Il lavoro è per spalle e tricipiti: chiudi la serie con ancora tre ripetizioni possibili.",
      "vert_pike_sedia": "Come il pike push-up, ma con i piedi su una sedia stabile appoggiata al muro. Cammina con le mani verso la sedia finché il bacino è sopra le spalle e il busto quasi verticale. Scendi con la testa davanti alle mani e risali. È vicino alla spinta in verticale, quindi passaci solo quando la versione a terra è comoda.",
      "anca_rot_seduto": "Siediti su una sedia stabile con le cosce appoggiate e un elastico chiuso attorno alle caviglie. Tieni fermo un piede. Con l’altra gamba porta il piede verso l’esterno senza spostare la coscia, resta un secondo e torna: qui lavora la rotazione interna dell’anca. Nella seconda parte porta il piede verso l’interno, passando davanti all’altro, con l’elastico fissato di lato a una gamba del tavolo; se non puoi fissarlo, fallo senza elastico. Il bacino resta appoggiato su entrambi i lati.",
      "tec_hinge": "In piedi, tieni un manico di scopa lungo la schiena: una mano dietro la nuca e l’altra dietro la zona lombare. Il bastone tocca la nuca, il dorso e il sacro. Piega appena le ginocchia e porta il bacino indietro, lasciando che il busto si inclini. I tre contatti restano per tutto il movimento: se uno si stacca hai superato il tuo limite, quindi torna un po’ su. È lo stesso gesto dello stacco rumeno.",
      "tec_rockback": "Mettiti a quattro zampe con le ginocchia larghe come nel tuo squat. Tieni la schiena neutra e porta lentamente il bacino verso i talloni. A un certo punto il bacino comincia a ruotare sotto di te: fermati un attimo prima, resta un secondo e torna. Serve a sentire quel punto senza peso. Prova anche con le ginocchia un po’ più larghe o più strette e nota dove arrivi più lontano.",
      "tec_squat_pausa": "Fai uno squat a corpo libero o con uno zaino al petto. Scendi in 4 secondi e fermati poco sopra il punto in cui il bacino ruota. Resta 2-3 secondi mantenendo pancia attiva e piedi piantati, poi risali. Conta la qualità, non la profondità. Se i talloni si alzano, metti un piccolo rialzo. Filmati di lato: spesso la sensazione inganna.",
      "add_pancake_gm": "Seduto a gambe larghe, su un blocco se da terra il bacino ruota indietro. Tieni uno zaino leggero al petto. Porta il busto in avanti piegandoti dalle anche, con la schiena lunga, e fermati quando inizia ad arrotondarsi. Risali usando la forza della schiena e dei femorali. Le rotule restano verso l’alto.",
      "quad_hero": "In ginocchio con le ginocchia vicine e i piedi poco più larghi del bacino, dorso dei piedi a terra. Siediti su un blocco messo tra i talloni. Il busto è alto e i glutei pesano sul blocco. L’allungamento si sente davanti alla coscia e sul dorso del piede. Con il tempo abbassa il blocco. Se senti dolore nel ginocchio, alza l’appoggio o fermati.",
      "quad_hero_recl": "Dalla hero pose appoggia le mani dietro di te e inclina il busto all’indietro. Se è comodo scendi sui gomiti, oppure appoggia la schiena su un cuscino alto. Contrai i glutei e tieni basse le costole, così lavora il quadricipite e non si inarca la zona lombare. Le ginocchia restano a terra e vicine.",
      "quad_reverse_nordic": "In ginocchio su un tappetino, busto alto e glutei contratti. Inclina tutto il corpo all’indietro in 4 secondi, mantenendo in linea ginocchia, anche e spalle. Fermati dove riesci a tornare senza piegare le anche e risali. Un cuscino o dei blocchi dietro di te segnano la profondità, da aumentare nel tempo. Qui il lavoro è leggero: chiudi la serie con ancora diverse ripetizioni possibili.",
      "anca_lsit": "Siediti con due blocchi ai lati del bacino e appoggiaci le mani. Distendi le braccia e spingi verso il basso finché il bacino si solleva, poi porta le ginocchia verso il petto e stacca i piedi. Resta fermo respirando corto. Se è troppo, lascia un piede a terra. Quando tieni bene tutto il tempo, distendi una gamba e poi l’altra.",
      "anca_compressioni": "Seduto a gambe larghe e tese, appoggia le mani a terra davanti alle cosce. Senza piegare le ginocchia e senza andare indietro con il busto, solleva i talloni di pochi centimetri, resta un secondo e torna giù. È normale che all’inizio il movimento sia minimo o che arrivi qualche crampo davanti alla coscia: in quel caso avvicina le mani al bacino. Usa la mobilità del pancake con la forza dei flessori dell’anca.",
      "tronco_quadrupedia": "Mettiti a quattro zampe e porta una mano dietro la testa. Avvicina il gomito al braccio in appoggio, poi ruota il torace e apri il gomito verso il soffitto. Il bacino resta fermo sopra le ginocchia: si muove la parte alta della schiena. Vai lento, con un attimo di pausa in alto.",
      "tronco_libro": "Sdraiati su un fianco con le ginocchia piegate davanti a te e le braccia tese in avanti, una sull’altra. Solleva il braccio di sopra e aprilo dall’altra parte, seguendo la mano con lo sguardo. Le ginocchia restano unite a terra, così la rotazione avviene nel torace. Espira mentre apri e fermati un respiro nel punto più lontano.",
      "tronco_mulino": "In piedi con i piedi più larghi delle spalle, porta un braccio verso il soffitto. Sposta il bacino verso il lato del braccio alto e scendi con l’altra mano lungo la gamba opposta. La schiena resta lunga e il petto si apre verso il braccio alto. Scendi solo finché riesci a tenere la forma, poi risali spingendo con i glutei. Si comincia senza peso.",
      "tronco_tergicristallo": "Sdraiati con le braccia aperte e le ginocchia piegate a 90° sopra le anche. Lascia scendere le ginocchia unite verso un lato, fermati prima che la spalla opposta si stacchi, e torna al centro usando gli addominali. Poi cambia lato. Quando diventa facile, stendi un po’ le gambe.",
      "tronco_deadbug": "Supino, braccia verso il soffitto e ginocchia a 90° sopra le anche. Schiaccia la zona lombare a terra e allontana insieme un braccio e la gamba opposta. Torna e cambia. Conta ogni discesa come una ripetizione. Il punto è che la schiena non si muova, non arrivare il più lontano possibile.",
      "tronco_plank_rot": "Appoggiati su un avambraccio, gomito sotto la spalla, e solleva il bacino fino ad allineare il corpo. Il braccio libero parte verso il soffitto, passa sotto il busto facendolo ruotare e torna in alto. Il bacino resta alto per tutta la serie. Se è troppo, appoggia a terra il ginocchio di sotto.",
      "tronco_twist": "Seduto con le ginocchia piegate e i talloni a terra, inclina il busto indietro finché senti lavorare gli addominali. Unisci le mani e ruota lentamente il petto da un lato all’altro. La schiena resta lunga e il movimento parte dalle costole. Ogni rotazione conta come una ripetizione.",
      "tronco_hollow": "Supino, schiaccia la zona lombare a terra, poi solleva di poco spalle e gambe con le braccia oltre la testa. Tieni la posizione respirando corto e regolare. Se la schiena si stacca, piega le ginocchia o alza le gambe.",
      "tronco_jefferson": "In piedi su un rialzo stabile, porta il mento al petto e scendi arrotondando la schiena una vertebra alla volta, con le braccia che pendono. In fondo resta un attimo, poi risali al contrario partendo dal bacino. È un lavoro lento e leggero: inizia senza peso e aumenta di poco, solo se è comodo. Se hai mal di schiena o fastidio che scende nella gamba, saltalo.",
      "tronco_estensioni": "Prono, mani dietro la testa e glutei contratti. Solleva poco il petto da terra, ruota portando un gomito verso l’alto, torna al centro e scendi. Alla ripetizione dopo cambia lato. Il movimento è piccolo e controllato, senza slancio e senza comprimere la zona lombare.",
      "anca_buttock": "Parti in affondo con il ginocchio dietro a terra e quello davanti a 90°, mani a terra ai lati del ginocchio davanti. Fai scivolare indietro la gamba dietro mentre il bacino scende, senza cambiare l’angolo davanti. Metti un blocco sotto il bacino: è il tuo riferimento, il contatto non si deve perdere. Punta il piede dietro, spingi il tallone indietro e distendi il ginocchio quanto riesci; se sei rigido resta un po’ piegato e va bene così. L’allungamento è davanti all’anca e alla coscia della gamba dietro.",
      "add_ginocchia_fuori": "In squat profondo unisci le mani davanti al petto e appoggia i gomiti all’interno delle ginocchia. Spingi con i gomiti per aprire le ginocchia e intanto abbassa gli avambracci verso la posizione parallela al pavimento, poi torna. Tieni il bacino basso e la schiena il più lunga possibile. Se diventa facile, metti un blocco tra le mani. Se i talloni si staccano, usa un piccolo rialzo.",
      "add_ginocchia_pnf": "Stessa posizione di “Squat: due ginocchia fuori”. Respira lasciando che i gomiti aprano le ginocchia. Nella contrazione stringi le ginocchia verso l’interno contro i gomiti, che non cedono: non si muove niente. Poi rilascia espirando e cerca un’apertura un po’ più ampia.",
      "add_squat_rolls": "In squat profondo appoggia le mani sui piedi. Chiudi il petto, arrotonda la schiena e porta il bacino sotto di te; resta qualche istante. Poi inverti: apri il petto, spingi le braccia in fuori contro le gambe e porta il bacino in antiversione, con il busto il più verticale possibile. Movimento lento, senza forzare la zona lombare.",
      "glutei_piccione_blocco": "Da quattro zampe porta un ginocchio in avanti verso la mano dello stesso lato e appoggia la tibia a terra, il più possibile di traverso. La gamba dietro scivola indietro, distesa. Infila un blocco sotto il gluteo della gamba davanti, così il bacino resta dritto e non cade di lato. Allunga il busto in avanti sopra la gamba piegata: l’allungamento si sente sul gluteo e sul lato esterno dell’anca.",
      "spalle_sedia": "Metti una sedia contro il muro, girata di lato in modo che lo schienale non sia dietro di te, e siediti a terra davanti alla seduta, dandole le spalle. Appoggia le scapole sul bordo della seduta, tieni il bacino basso e i piedi a terra. Con una cinghia tesa tra le mani (o un manico di scopa) porta le braccia oltre la testa e lascia scendere i gomiti verso il pavimento. Tieni le costole basse: deve aprirsi la spalla, non inarcarsi la schiena.",
      "dorsali_stipite": "Mettiti di fianco a una porta aperta, con i piedi vicini allo stipite. Passa il braccio lontano sopra la testa e afferra lo stipite in alto; con l’altra mano afferralo all’altezza del petto. Spingi il bacino lontano dalla porta finché il corpo disegna un arco. Senti l’allungamento lungo tutto il fianco, dall’ascella all’anca.",
      "petto_sedie": "Metti due sedie stabili contro il muro, alla larghezza delle spalle o poco più, e appoggia una mano su ciascuna seduta. Parti con le ginocchia a terra; quando sei più sciolto puoi stare sulle punte dei piedi. Lascia scendere lentamente il petto tra le mani, piegando i gomiti, finché senti tirare davanti alle spalle. Respira in basso senza spingere.",
      "spalle_est_sedia": "Metti una sedia contro il muro e dalle le spalle. Appoggia le mani sul bordo della seduta dietro di te, dita in avanti e braccia tese. Scendi piegando le gambe e lascia salire le spalle verso l’alto e indietro. Petto aperto, spalle lontane dalle orecchie: l’allungamento è davanti alle spalle e sul petto.",
      "spalle_flex_sedia": "Appoggia le mani sullo schienale di una sedia contro il muro, o sul bordo del tavolo, all’altezza del bacino. Indietreggia finché le gambe sono sotto le anche e porta il busto parallelo al pavimento. Lascia scendere il petto tra le braccia tese. Senti l’allungamento sotto le ascelle e lungo i dorsali.",
      "dorsali_tavolo": "Afferra il bordo del tavolo con le braccia tese. Cammina indietro e porta il bacino indietro piegandoti dalle anche, fino ad avere il busto quasi parallelo al pavimento. Da qui sposta il bacino da un lato: si apre il fianco opposto, dall’ascella all’anca. Respira nel fianco che si allunga, poi cambia lato.",
      "fem_pike_blocchi": "Siediti su due blocchi con le gambe tese e unite davanti a te. Il rialzo aiuta il bacino a ruotare in avanti. Porta il petto verso le cosce piegandoti dalle anche, schiena lunga. Se vuoi, tieni uno zaino tra le mani come peso. Nella parte dinamica piega e stendi una gamba alla volta, fermandoti due secondi in fondo.",
      "fem_pike_rialzo": "Sali con i piedi uniti sui due blocchi, ginocchia tese. Piega il busto in avanti dalle anche e lascia scendere le mani oltre il bordo dei blocchi, sotto il livello dei piedi. Piega e stendi le ginocchia lentamente, cercando ogni volta un po’ più di profondità. Alla fine resta giù qualche respiro. Fallo vicino a un muro o a un mobile su cui appoggiarti.",
      "ponte_sedia": "Metti una sedia contro il muro e appoggia i piedi sulla seduta, sdraiato davanti a lei. Porta le mani accanto alle orecchie e sali in ponte. Spingi con le gambe per portare il petto oltre le mani e aprire le spalle, poi torna indietro: le spinte sono lente. Alla fine resta nella posizione più aperta qualche respiro.",
      "add_squat_drill": "Scendi in uno squat profondo con i talloni a terra; se si staccano, usa un rialzo di 4-6 cm. Inclina un po’ il busto e spingi un ginocchio verso l’esterno con la mano dello stesso lato, torna e cambia. Poi resta qualche secondo con le ginocchia aperte. Per gli squat rolls porta le mani sui piedi: arrotonda la schiena con il bacino sotto di te, poi apri il petto e inverti il movimento del bacino. Il busto non ruota.",
      "polp_falso_affondo": "Mettiti in ginocchio su un tappetino con un piede avanti, tallone ben piantato. Spingi il ginocchio davanti in avanti, oltre la punta del piede, poi torna indietro: il movimento è lento e controllato. Il tallone non deve mai sollevarsi, altrimenti il polpaccio smette di allungarsi. All’ultima ripetizione resta in fondo qualche respiro.",
      "add_sumo": "Apri i piedi molto larghi, punte in fuori, e scendi in uno squat profondo con il busto dritto. Appoggia i gomiti all’interno delle ginocchia e usali per spingerle verso l’esterno. Ruota poi il busto lentamente da un lato all’altro, tenendo il bacino basso e i talloni a terra.",
      "add_cosacco_basso": "Parti in piedi a gambe molto larghe con un peso tenuto al petto (va bene uno zaino con dentro libri o bottiglie). Scendi su un lato piegando quella gamba fino in fondo, mentre l’altra resta tesa con la punta del piede rivolta in alto. Il tallone della gamba piegata resta a terra e il peso davanti aiuta a stare bassi. Passa all’altro lato restando giù, senza rialzarti del tutto.",
      "anca_pulsazioni": "Mettiti in affondo con il ginocchio dietro appoggiato su un tappetino e le mani dietro la testa. Stringi il gluteo della gamba dietro e porta il bacino un po’ in avanti e in basso, poi fai piccole pulsazioni lente. Il busto resta verticale: l’allungamento va sentito davanti all’anca, non nella schiena.",
      "glutei_quattro": "Sdraiati sulla schiena con le ginocchia piegate. Appoggia una caviglia sul ginocchio opposto, poi infila le mani dietro la coscia della gamba di sotto e tirala verso il petto. Testa e spalle restano a terra, il bacino non ruota. Senti l’allungamento sul gluteo e sul lato esterno dell’anca della gamba incrociata.",
      "polp_muro": "In piedi davanti al muro, mani appoggiate all’altezza delle spalle, porta una gamba indietro tenendola tesa. Il tallone dietro resta a terra e la punta guarda avanti. Porta lentamente il bacino verso il muro piegando la gamba davanti: senti l’allungamento nel polpaccio della gamba dietro.",
      "polp_busto": "Appoggia la parte anteriore dei piedi su un piccolo rialzo, con i talloni a terra e le gambe tese. Piega il busto in avanti partendo dalle anche e lascia pendere le braccia verso il pavimento. Ogni pochi respiri scendi un po’ di più. L’allungamento arriva sui polpacci e, in fondo, anche sui femorali.",
      "fem_chiusura_sup": "Sdraiati sulla schiena con una gamba distesa a terra. Porta l’altra al petto con il ginocchio piegato e tienila con le mani dietro la coscia. Da qui stendi lentamente il ginocchio verso l’alto tenendo il bacino appoggiato. Allunga solo fin dove la gamba resta vicina al busto: l’allungamento si sente dietro la coscia.",
      "anca_couch": "Inginocchiati con la schiena rivolta al muro e porta un ginocchio nell’angolo tra muro e pavimento, con la tibia e il collo del piede appoggiati al muro. L’altro piede è avanti, a terra. Stringi il gluteo della gamba dietro e porta il bacino in retroversione prima di salire con il busto. Sali verso la verticale solo finché il bacino resta neutro e la schiena non si inarca.",
      "anca_band": "Si esegue come l’ileopsoas a muro, con in più un elastico agganciato davanti a te e passato attorno alla piega dell’anca della gamba dietro. L’elastico tira il bacino in avanti e rende più facile restare in posizione senza inarcare la schiena. Busto eretto e gluteo della gamba dietro sempre contratto.",
      "glutei_panca": "Mettiti in affondo con la panca davanti e appoggiaci sopra la coscia della gamba davanti, ginocchio a circa 90°. L’appoggio riduce l’estensione richiesta all’anca, quindi è la versione più accessibile. La gamba dietro è lunga, sulla punta del piede. Porta il bacino in basso, spingi indietro il tallone dietro e stendi il ginocchio quanto riesci. L’allungamento si sente davanti all’anca della gamba dietro.",
      "fem_pike_seduto": "Seduto a terra con le gambe unite, porta il busto sulle cosce piegando un po’ le ginocchia. Tenendo il petto a contatto con le cosce, stendi lentamente le ginocchia e poi ripiegale, più volte. Le ultime respirazioni si fanno a gambe tese, scendendo un po’ ogni volta. Il movimento parte dalle anche: la schiena non si arrotonda per arrivare più lontano.",
      "addome_cobra": "Sdraiati a pancia in giù con le mani sotto le spalle. Spingi con le braccia e solleva il petto, lasciando il bacino appoggiato a terra. Spalle basse e collo lungo, sguardo in avanti. Ogni pochi respiri distendi un po’ di più le braccia, solo finché la zona lombare resta comoda.",
      "ponte_corto": "Sdraiati sulla schiena con le ginocchia piegate e i piedi vicini ai glutei, braccia lungo i fianchi. Spingi con i piedi e porta il bacino verso il soffitto, mentre spalle e testa restano a terra. Tieni le ginocchia parallele e senti l’apertura sulla parte anteriore delle anche e dell’addome.",
      "ponte_basso": "Dalla posizione supina porta le mani accanto alle orecchie, dita verso le spalle. Solleva il bacino, poi spingi con le mani e appoggia la sommità del capo a terra. Spingi il petto verso il muro dietro di te e tieni i gomiti stretti. È il primo passo verso il ponte completo.",
      "ponte_medio": "Dal ponte basso spingi con le braccia fino a staccare la testa da terra, con i gomiti ancora un po’ piegati. Porta le spalle verso la verticale dei polsi e respira con calma. Fermati prima di sentire compressione nella zona lombare.",
      "ponte_alto": "Ponte completo: braccia e gambe tese il più possibile, spalle sopra le mani. Distribuisci la curva su tutta la colonna e sulle spalle, non solo sulla zona lombare. Fermati prima di sentire compressione nella schiena.",
      "ponte_rialzo": "Appoggia i piedi su una panca o un rialzo stabile e sali in ponte con le mani a terra. Spingi con le gambe per portare il petto oltre le mani e aprire le spalle, poi torna indietro, più volte. Chiudi con qualche respiro nella posizione più profonda. Le braccia restano tese.",
      "spalle_panca": "Siediti a terra e appoggia la parte alta della schiena su una panca o un box, con il bacino basso e i piedi a terra. Tieni un bastone con le mani e porta le braccia oltre la testa. Lascia scendere le braccia verso il pavimento con le costole basse: l’allungamento va sentito sulle spalle e sui dorsali, non nella schiena.",
      "glutei_9090_scambi": "Seduto a terra con entrambe le ginocchia piegate a 90°: una gamba davanti, una di lato dietro di te. Tenendo i piedi a terra, ruota le gambe e passa con le ginocchia all’altro lato, poi torna. Busto dritto e mani di appoggio dietro il bacino se servono. Cerca ogni volta un po’ più di ampiezza.",
      "glutei_9090": "Siediti in 90/90 con la gamba davanti piegata a 90° e la tibia parallela al bordo del tappetino. Bacino rivolto in avanti e schiena lunga. Porta il busto in avanti sopra la tibia piegandoti dalle anche: senti l’allungamento nel gluteo della gamba davanti.",
      "glutei_9090_lift": "Siediti in 90/90 con il busto dritto. Senza inclinarti e tenendo il ginocchio a terra, solleva il piede della gamba dietro, tienilo un secondo in alto e riportalo giù. È un lavoro attivo di rotazione interna dell’anca a fine corsa: il movimento è piccolo, conta il controllo.",
      "fem_pike_mono": "Seduto a terra con una gamba tesa davanti e l’altra piegata. Porta il busto in avanti sulla gamba tesa, schiena lunga, piegandoti dalle anche. Nella prima metà il piede della gamba piegata è raccolto davanti, nella seconda è raccolto dietro, a lato del bacino. L’allungamento è dietro la coscia della gamba tesa.",
      "add_taylor": "Seduto a terra, unisci le piante dei piedi un po’ più lontano dal corpo rispetto alla farfalla, con le ginocchia che scendono verso l’esterno. Porta il busto in avanti partendo dalle anche, senza tirare con le mani. Nella fase PNF spingi le ginocchia verso il basso contro la resistenza delle mani, poi rilassa e scendi un po’ di più.",
      "add_diamond": "Come la Taylor pose, ma con i piedi uniti ancora più lontani: le gambe disegnano un rombo. Lascia pesare il busto verso i piedi senza tirare con le braccia. Questa variante allunga gli adduttori e, in parte, anche la zona lombare.",
      "add_frog_sup": "Sdraiati sulla schiena, unisci le piante dei piedi e lascia cadere le ginocchia verso l’esterno. Un peso leggero su ogni ginocchio aiuta a scendere: bastano dei libri o due bottiglie d’acqua. Nella fase con l’antagonista apri attivamente le ginocchia verso il pavimento, poi rilassa.",
      "add_frog_prono": "Sdraiati a pancia in giù e porta una gamba di lato, con il ginocchio piegato a 90° all’altezza dell’anca. L’altra gamba resta distesa. Lascia scendere il bacino verso il pavimento. Nella fase con l’antagonista spingi il ginocchio in fuori e verso l’alto, poi rilassa.",
      "add_spaccata_muro": "Sdraiati con i glutei contro il muro e le gambe tese in alto appoggiate al muro. Apri le gambe e lasciale scendere di lato con il loro peso. Nella fase con l’antagonista aprile attivamente, poi rilassa e lascia che la gravità le porti più giù.",
      "add_standing_pancake": "In piedi a gambe molto larghe e ginocchia tese, piega il busto in avanti partendo dalle anche fino a portare le mani verso terra. Passa lentamente dalla gamba destra alla sinistra, esplorando tutti i gradi in mezzo. Chiudi al centro con il petto verso il pavimento. Un peso in mano aiuta a scendere.",
      "dorsali_side": "Mettiti di fianco alla spalliera con i piedi vicini. Afferra un piolo in alto con la mano lontana, passando il braccio sopra la testa, e uno più in basso con l’altra mano. Spingi il bacino lontano dalla spalliera piegandoti di lato come un arco. Senti l’allungamento sul fianco e sul dorsale del lato esterno.",
      "dorsali_lato": "Afferra la spalliera all’altezza del petto con le braccia tese. Cammina indietro e porta il bacino indietro piegandoti dalle anche, fino ad avere il busto quasi parallelo al pavimento. Lascia scendere il petto tra le braccia. Senti l’allungamento lungo i dorsali, dalle ascelle ai fianchi.",
      "petto_anello": "Prendi un anello con una mano, braccio teso all’altezza della spalla, dietro di te. Fai un passo avanti e ruota piano il busto dalla parte opposta. La spalla resta bassa, lontana dall’orecchio. Senti l’allungamento sul pettorale e sulla parte anteriore della spalla.",
      "petto_anelli": "Regola gli anelli bassi e appoggiati a loro con i piedi a terra, come in un piegamento inclinato. Lascia scendere lentamente il petto tra le mani, finché le spalle passano sotto il livello delle mani. Se tira troppo sulle spalle, sposta più peso sui piedi.",
      "spalle_est": "Mettiti di spalle alla spalliera e afferrala dietro di te con le braccia tese, all’altezza del bacino. Scendi piegando le gambe, tenendo le braccia tese e il petto aperto. Spalle lontane dalle orecchie. Senti l’allungamento sulla parte anteriore delle spalle e sul petto.",
      "fem_chiusura_muro": "Inginocchiati davanti a un muro e distendi una gamba in avanti, con il tallone a terra e la pianta contro il muro. Il ginocchio dietro resta a terra sotto l’anca, con il piede in linea dietro di lui. Tieni le due anche alla stessa altezza e il bacino in antiversione. Piega il busto dalle anche, a petto aperto, con le mani sulla gamba o a terra. Se hai una cinghia, passala dietro la pianta del piede e usala per tirarti avanti senza arrotondare la schiena. Con il busto dritto lavori al centro; spostandolo verso l’esterno della gamba senti di più il lato esterno della coscia. Se la posizione è già troppo intensa, allontanati un po’ dal muro.",
      "fem_chiusura_sag": "Mettiti in mezza spaccata sagittale con il ginocchio dietro a terra e la gamba davanti un po’ piegata. Usa dei blocchi sotto le mani all’altezza che ti serve. Porta il petto sulla coscia davanti e poi stendi piano il ginocchio, senza perdere il contatto. L’allungamento è dietro la coscia della gamba davanti.",
      "fem_pike_panca": "Seduto sul bordo di una panca con le gambe tese davanti e un peso tra le mani. Lascia che il peso porti il busto verso il basso. Alterna le gambe: una si piega mentre l’altra si stende, con una pausa di due secondi in fondo a ogni ripetizione.",
      "fem_pike_piedi": "In piedi, metti una gamba avanti tesa con il tallone a terra e la punta in alto, mentre l’altra resta dietro piegata. Porta il busto in avanti con la schiena lunga, piegandoti dall’anca, con il petto verso il ginocchio della gamba tesa. L’allungamento è dietro la coscia della gamba davanti.",
      "add_half_pancake": "Seduto a terra, tieni una gamba piegata con il piede verso l’interno coscia e l’altra tesa di lato. Esplora angoli diversi: busto verso la gamba tesa, al centro e in avanti. Ogni pochi respiri scendi un po’ di più. L’allungamento si sente sull’interno coscia e dietro la coscia della gamba tesa.",
      "spalle_flex_tese": "Appoggia le mani alla spalliera all’altezza del bacino e indietreggia fino ad avere le gambe sotto le anche. Porta il busto parallelo al pavimento e lascia scendere il petto tra le braccia tese. Senti l’allungamento sotto le ascelle e lungo i dorsali.",
      "anca_affondo_peso": "Mettiti in affondo con il ginocchio dietro su un tappetino e tieni un peso al petto, anche uno zaino. Scendi lentamente portando il bacino avanti e verso il basso, con il busto eretto, e fermati due secondi nel punto più basso. All’ultima ripetizione resta in fondo qualche respiro. Il peso aiuta a scendere oltre il punto in cui ti fermeresti da solo.",
      "anca_sagittale": "Spaccata sagittale con dei blocchi sotto il bacino all’altezza che ti serve. Bacino rivolto in avanti, gamba dietro in linea con il corpo, mani di appoggio sui blocchi ai lati. Ogni pochi respiri togli un po’ di peso dalle mani e lascialo scendere sui supporti.",
      "fem_pike_inverso": "Sdraiati sulla schiena con la testa vicino alla spalliera e afferrala con le mani sopra la testa. Porta le gambe tese verso l’alto e poi, con controllo, verso il viso, sollevando il bacino. Torna indietro e ripeti cercando ogni volta un po’ di profondità in più. Chiudi con qualche respiro nella posizione più profonda.",
      "add_frog_rolls": "Mettiti in rana sugli avambracci: ginocchia larghe, caviglie in linea con le ginocchia. Dondola lentamente il bacino in avanti e indietro, verso i talloni, mantenendo la schiena dritta. Fai ripetizioni lente e controllate, respirando con calma.",
      "add_box_split": "Spaccata frontale con un blocco sotto il bacino. Busto perpendicolare al pavimento e ginocchia rivolte verso l’alto. Scarica il peso sul blocco, non sulle ginocchia, e scendi solo quanto ti permettono i supporti. Nella fase PNF spingi le gambe verso il pavimento, poi rilassa.",
      "add_lateral_pancake": "Seduto a gambe larghe e tese, porta il busto lungo verso una gamba, piegandoti di lato. Il braccio esterno passa sopra la testa e allunga il fianco. Ogni pochi respiri scendi un po’ di più, poi cambia lato.",
      "spalle_est_attiva": "In piedi con un bastone dietro di te, impugnato con i palmi in avanti, busto dritto e braccia tese. Solleva il bastone il più in alto possibile senza piegarti in avanti, tienilo qualche secondo e riportalo giù. Il movimento è attivo e lento, senza slancio."
  };
  for (const e of EXERCISES) if (DESCR[e.id]) e.descr = DESCR[e.id];

  /* Scale di progressione: una voce di routine { ladder, role } prende l’esercizio del livello attuale.
     Si sale quando la prova è superata in due sedute di fila, senza dolore; si può sempre scendere. */
  const HOLD = (exId, note) => ({ exId, mode: 'breath', titleAdd: 'tenuta', note });
  const STAND = (exId, a, b, note) => ({ exId, mode: 'reps', phases: [ph('reps', 8, a), ph('breath', 4, b)], note });
  const KNEES = ['Piega e stendi le ginocchia', 'Resta fermo'], DOWN = ['Scendi a schiena lunga e risali', 'Resta in basso'];
  const OPEN = { exId: 'add_spaccata_muro', title: 'Gambe aperte al muro, da supino' };
  const LADDERS = [
    { id: 'pancake', name: 'Pancake', main: 'fold', levels: [
      { name: 'Sulla sedia', test: '8 discese lente fino a circa 45°, con la schiena sempre lunga.',
        roles: { tilt: { exId: 'pan_bacino_sedia' }, fold: { exId: 'pan_sedia' }, hold: HOLD('pan_sedia', 'Gomiti sulle cosce o mani sui blocchi.'), stand: STAND('pan_piedi_sedia', KNEES[0], KNEES[1]), open: OPEN } },
      { name: 'Rialzo alto, ginocchia piegate', test: 'Seduto dritto sul rialzo, senza mani, per 5 respiri.',
        roles: { tilt: { exId: 'pan_bacino_rialzo' }, fold: { exId: 'pan_rialzo' }, hold: HOLD('pan_rialzo', 'Mani a terra o sui blocchi.'), stand: STAND('pan_piedi_blocchi', KNEES[0], KNEES[1]), open: OPEN } },
      { name: 'Due blocchi, ginocchia quasi tese', test: 'Busto avanti a circa 45°, con la schiena lunga.',
        roles: { tilt: { exId: 'pan_bacino_rialzo' }, fold: { exId: 'pan_blocchi' }, hold: HOLD('pan_blocchi', 'Avanza di poco a ogni espirazione.'), stand: STAND('pan_piedi_zaino', DOWN[0], DOWN[1], 'Zaino da 4-6 kg.'), open: OPEN } },
      { name: 'Un blocco e cinghie', test: 'Avambracci appoggiati sui blocchi davanti a te.',
        roles: { tilt: { exId: 'pan_bacino_rialzo' }, fold: { exId: 'pan_cinghie' }, hold: HOLD('pan_cinghie', 'Tira piano con le cinghie, senza strappi.'), stand: STAND('pan_piedi_zaino', DOWN[0], DOWN[1], 'Zaino fino a 10-15 kg, aumentando poco alla volta.'), open: OPEN } },
      { name: 'A terra', test: 'Prima i gomiti a terra, poi l’addome, poi il petto.',
        roles: { tilt: { exId: 'pan_bacino_rialzo' }, fold: { exId: 'add_pancake_gm', note: 'Seduto a terra, schiena lunga.' }, hold: HOLD('fem_pancake', 'Gomiti, poi addome, poi petto.'), stand: STAND('pan_piedi_zaino', DOWN[0], DOWN[1], 'Zaino fino a 10-15 kg.'), open: OPEN } }
    ] },
    { id: 'compressioni', name: 'Compressioni', main: 'comp', levels: [
      { name: 'Sedia, ginocchio piegato', test: '2 serie da 8 per lato, 3 secondi in alto, bacino fermo.', roles: { comp: { exId: 'comp_sedia_ginocchio', sides: 2 } } },
      { name: 'Sedia, una gamba tesa', test: '2 serie da 8 per lato con il ginocchio sempre teso.', roles: { comp: { exId: 'comp_sedia_tesa', sides: 2 } } },
      { name: 'Rialzo, una gamba tesa', test: '2 serie da 8 per lato senza andare indietro con il busto.', roles: { comp: { exId: 'comp_rialzo', sides: 2 } } },
      { name: 'Un blocco, due gambe', test: '2 serie da 8, un secondo in alto, schiena lunga.', roles: { comp: { exId: 'comp_blocco', sides: 1 }, lsit: { exId: 'anca_lsit', onlyNote: 'Distendi una gamba, cambiandola a ogni serie.' } } },
      { name: 'A terra', test: 'Mani a terra oltre le ginocchia e talloni che si sollevano.', roles: { comp: { exId: 'anca_compressioni', sides: 1, note: 'Porta le mani più avanti quando diventa facile.' }, lsit: { exId: 'anca_lsit', onlyNote: 'Distendi una gamba, cambiandola a ogni serie.' } } }
    ] }
  ];

  /* Attrezzi per esercizio: servono per la riga “Ti serve” in cima alla scheda. Il numero è la quantità. */
  const GEAR_NAMES = { sedia: ['sedia stabile', 'sedie'], blocchi: ['blocco', 'blocchi'], cinghia: ['cinghia', 'cinghie'], loop: ['elastico ad anello'], cuscini: ['cuscini duri o una coperta arrotolata'], zaino: ['zaino con libri o bottiglie'], tappetino: ['tappetino'], muro: ['muro libero'] };
  const GEAR = {};
  const gear = (g, ids) => ids.split(' ').forEach(id => { GEAR[id] = Object.assign(GEAR[id] || {}, g); });
  gear({ sedia: 1 }, 'pan_bacino_sedia pan_sedia pan_piedi_sedia comp_sedia_ginocchio comp_sedia_tesa anca_rot_seduto ponte_sedia spalle_sedia spalle_est_sedia spalle_flex_sedia vert_pike_sedia');
  gear({ blocchi: 1 }, 'anca_buttock anca_sagittale glutei_piccione_blocco quad_hero add_box_split comp_blocco');
  gear({ blocchi: 2 }, 'anca_lsit fem_pike_rialzo fem_pike_blocchi fem_chiusura_sag tronco_jefferson pan_bacino_rialzo pan_rialzo pan_piedi_blocchi pan_blocchi comp_rialzo');
  gear({ blocchi: 3, cinghia: 2 }, 'pan_cinghie');
  gear({ cinghia: 1 }, 'fem_chiusura_muro spalle_sedia');
  gear({ loop: 1 }, 'anca_rot_seduto anca_band fem_elastico');
  gear({ cuscini: 1 }, 'quad_hero_recl pan_bacino_rialzo pan_rialzo comp_rialzo');
  gear({ zaino: 1 }, 'pan_piedi_zaino add_cosacco_basso anca_affondo_peso');
  gear({ muro: 1 }, 'fem_chiusura_muro anca_couch anca_band add_spaccata_muro polp_muro vert_muro vert_spinte vert_stacchi vert_slanci_muro');
  gear({ tappetino: 1 }, 'lombari_gatto lombari_ginocchia tronco_quadrupedia tronco_plank_rot tec_rockback add_rockback_lato add_frog_prono add_frog_rolls anca_pulsazioni anca_buttock anca_couch anca_sagittale polp_falso_affondo quad_reverse_nordic quad_hero quad_hero_recl glutei_9090 glutei_9090_lift glutei_9090_scambi fem_chiusura_muro fem_chiusura_sag dorsali_bimbo add_spaccata_muro glutei_piccione_blocco glutei_piccione');

  // Nomi della versione 0.1.0: servono a capire se l’utente aveva già modificato un esercizio a mano.
  const LEGACY_NAMES = {
    collo_incl: 'Inclinazione laterale del collo', collo_rot: 'Rotazioni lente del capo', petto_porta: 'Allungamento al telaio della porta',
    petto_mani: 'Mani intrecciate dietro la schiena', spalle_cross: 'Braccio incrociato al petto', spalle_ago: 'Infila l’ago',
    braccia_tri: 'Tricipite dietro la testa', braccia_polso: 'Flessori del polso al muro', dorsali_hang: 'Sospensione alla sbarra',
    dorsali_bimbo: 'Posizione del bambino laterale', lombari_gatto: 'Gatto e mucca', lombari_ginocchia: 'Ginocchia al petto', addome_cobra: 'Cobra',
    anca_affondo: 'Affondo del flessore dell’anca', anca_couch: 'Couch stretch', quad_piedi: 'Quadricipite in piedi', add_farfalla: 'Farfalla',
    add_rana: 'Rana', add_cosacco: 'Squat del cosacco', glutei_piccione: 'Piccione', glutei_quattro: 'Figura quattro supina',
    fem_elastico: 'Femorale supino con elastico', fem_pancake: 'Piegamento in avanti a gambe larghe', fem_slanci: 'Slanci della gamba',
    polp_muro: 'Polpaccio al muro', polp_soleo: 'Soleo a ginocchio piegato'
  };

  // Test di mobilità da ripetere ogni tanto. better: 'up' = più alto è meglio.
  const TESTS = [
    { id: 'sit_reach', name: 'Seduto, mani verso i piedi', unit: 'cm', better: 'up', how: 'Seduto a gambe tese. Misura quanti centimetri oltre (+) o prima (−) delle punte dei piedi arrivano le dita.' },
    { id: 'toe_touch', name: 'In piedi, mani verso terra', unit: 'cm', better: 'up', how: 'In piedi a gambe tese. Centimetri oltre (+) o sopra (−) il pavimento.' },
    { id: 'knee_wall', name: 'Ginocchio al muro (caviglia)', unit: 'cm', better: 'up', how: 'Affondo davanti al muro: distanza massima alluce-muro con il ginocchio che tocca il muro e il tallone a terra.' },
    { id: 'split', name: 'Spaccata frontale', unit: 'cm', better: 'down', how: 'Gambe larghe in spaccata frontale: distanza tra il bacino e il pavimento.' }
  ];

  /* Pagine di teoria: sintesi della letteratura scientifica scritta per l’app (dicembre 2026).
     Le fonti sono in fondo a ogni pagina. Si possono modificare dall’app: le modifiche a mano restano. */
  const THEORY = [
    { id: 'uso', title: 'Come usare l’app', body:
`Programma e blocchi
Il programma è diviso in blocchi di alcune settimane. In ogni blocco si alternano due sedute, A e B: la home mostra il blocco in corso con la settimana e la seduta di oggi; gli altri blocchi sono nei menu a tendina sotto.

Prima di iniziare
Toccando una routine si apre la sua scheda: esercizi con l’animazione, serie, respiri e PNF scritti per esteso, gruppi muscolari coinvolti e durata. Da lì puoi saltare un esercizio solo per oggi e poi premere Inizia.

I simboli
Arcate verdi = statico a respiri. Arcate con orologio = statico a tempo. Frecce ocra contrapposte = PNF contrai e rilassa. Onda rossa = mobilità dinamica.

Respiri, secondi e ripetizioni
Molti esercizi si contano in respiri. Il cerchio verde al centro del timer detta il ritmo: si allarga mentre inspiri e si stringe mentre espiri. Il numero grande è quanti respiri mancano. La durata del respiro si cambia in Altro.
Ogni 5 respiri senti una vibrazione breve: è il momento di scendere un po’ più a fondo, senza forzare.
Gli esercizi a tempo usano l’anello come timer. Le ripetizioni (piega e stendi, scambi, passaggi) non hanno un ritmo fisso: falle con calma e tocca “avanti” quando hai finito.

PNF
Nelle fasi PNF la sequenza è: rilassati in allungamento, contrai il muscolo allungato senza muoverti, eventualmente contrai il muscolo opposto per portarti più a fondo, poi di nuovo relax. Segnali: tre vibrazioni brevi = contrai, due = contrai l’antagonista, una lunga = rilascia.

Durante la seduta
Pausa, indietro e avanti sono in basso. Se interrompi dopo più di un minuto, il tempo fatto viene salvato. Il riepilogo finale mostra quanto hai allungato ogni gruppo muscolare.` },

    { id: 'statico', title: 'Stretching statico', body:
`Che cos’è
Si porta un muscolo in allungamento e si resta fermi nella posizione, a tempo o a respiri. È la forma più studiata e, insieme al PNF, quella che migliora di più il range di movimento nel lungo periodo.

Perché funziona
Nelle prime settimane il guadagno è soprattutto di tolleranza: il sistema nervoso accetta più tensione prima di segnalare fastidio, quindi arrivi più lontano con la stessa sensazione. Con l’allenamento continuato diminuisce anche la rigidità passiva del complesso muscolo-tendine. La lunghezza dei fascicoli muscolari, invece, con lo stretching statico non sembra cambiare: per allungare davvero il muscolo serve forza in allungamento (vedi “Stretching dinamico e mobilità”).

Quanto forte
Non serve arrivare al dolore. Le meta-analisi più recenti trovano guadagni simili stirando in modo intenso o in modo moderato, sotto la soglia del fastidio. Una buona regola: tensione chiara ma respirazione tranquilla. Se il respiro si blocca o i muscoli si irrigidiscono, sei troppo in fondo.

Come farlo bene
Entra in posizione piano, rilassa i muscoli che non servono, e ogni pochi respiri cerca un po’ di profondità in più. Il lavoro è attivo nell’attenzione, non nella forza.

Fonti
Konrad A. et al. (2024) J Sport Health Sci 13:186–194 — effetti cronici e moderatori.
Ingram L.A. et al. (2025) Sports Med 55:597–617 — dose dello stretching statico (189 studi).
Meta-analisi sui meccanismi dello stretching statico acuto e cronico (2025, PMC12152101) — tolleranza, rigidità, fascicoli.
Freitas S.R. et al. (2018) Scand J Med Sci Sports 28:794–806 — sotto le 8 settimane gli adattamenti sono soprattutto sensoriali.` },

    { id: 'dinamico', title: 'Stretching dinamico e mobilità', body:
`Che cos’è
Movimenti controllati che portano un’articolazione verso il fondo del suo range e tornano indietro: slanci, rotazioni, passaggi da un lato all’altro, piega e stendi. Le ripetizioni non vanno fatte a scatti: velocità moderata e controllo.

A cosa serve
Prima dell’allenamento lo stretching dinamico scalda e non toglie forza: in media migliora leggermente la prestazione che segue. Per guadagnare range di movimento nel tempo, invece, è meno efficace dello statico e del PNF. Per questo nelle sedute serve soprattutto come riscaldamento e come modo per esplorare la posizione prima delle tenute.

La forza come mobilità
L’allenamento con i pesi eseguito su tutto il range migliora la flessibilità quanto lo stretching. Lavorare in posizione allungata con un carico (affondi profondi con peso, pancake con peso, sollevamenti in 90/90) unisce i due effetti: più range e più controllo alla fine del range. È anche l’unico stimolo che fa pensare a un allungamento “strutturale” del muscolo.

Fonti
Behm D.G. et al. (2016) Appl Physiol Nutr Metab 41:1–11 — dinamico +1,3% sulla prestazione.
Konrad A. et al. (2024) J Sport Health Sci 13:186–194 — statico e PNF più efficaci del dinamico nel lungo periodo.
Afonso J. et al. (2021) Healthcare 9:427 e Alizadeh S. et al. (2023) Br J Sports Med — forza su tutto il range e flessibilità.` },

    { id: 'pnf', title: 'PNF: contrai e rilassa', body:
`Che cos’è
PNF significa facilitazione neuromuscolare propriocettiva. Nella forma più usata (contrai-rilassa) si porta il muscolo in allungamento, lo si contrae contro una resistenza senza muoversi, poi lo si rilassa e si scende più a fondo. Nella variante con l’antagonista (CRAC) si aggiunge una contrazione del muscolo opposto, che porta attivamente l’articolazione più in là.

Cosa dice la ricerca
Nel lungo periodo il PNF è efficace quanto lo stretching statico e più del dinamico. Non è dimostrato che sia nettamente superiore allo statico: è un modo diverso di accumulare tempo in allungamento, utile per andare più a fondo nelle posizioni difficili. La variante con l’antagonista è quella che, nelle rassegne, sembra dare i guadagni maggiori.

Quanto contrarre
Non serve una contrazione massimale né lunga. Contrazioni brevi (3–6 secondi) a intensità moderata danno risultati simili a quelle lunghe e intense, con meno fatica. Nelle sedute trovi contrazioni da 10–15 secondi: vanno bene, ma tienile leggere o moderate. Lunghe e massimali non aggiungono beneficio.

Come farlo nell’app
1. Relax: respira in allungamento.
2. Contrai: spingi contro il pavimento, il muro o le mani, senza muoverti (tre vibrazioni).
3. Antagonista, se c’è: contrai il muscolo opposto per portarti più in là (due vibrazioni).
4. Relax: espira e lascia andare, poi scendi un po’ più a fondo (una vibrazione lunga).

Prima dei pesi
Come lo statico lungo, il PNF fatto subito prima di uno sforzo di forza o potenza riduce leggermente la prestazione. Meglio farlo dopo l’allenamento o in sedute separate.

Fonti
Sharman M.J., Cresswell A.G., Riek S. (2006) Sports Med 36:929–939 — meccanismi, durata e intensità della contrazione.
Konrad A. et al. (2024) J Sport Health Sci 13:186–194 — PNF e statico più efficaci del dinamico.
Behm D.G. et al. (2016) Appl Physiol Nutr Metab 41:1–11 — PNF subito prima dello sforzo: −4,4%.` },

    { id: 'respiro', title: 'Respirazione', body:
`Perché conta
Il limite dello stretching, all’inizio, è soprattutto la tolleranza alla tensione. Respirare lento con un’espirazione lunga riduce la percezione del dolore negli esperimenti di laboratorio: lo stesso stimolo viene percepito meno intenso. Per questo ha senso usare il respiro come metronomo delle tenute.

Come respirare
Naso, ritmo lento e regolare. Inspira allargando le costole e la pancia, espira lasciando andare le spalle e la mandibola. L’espirazione è il momento giusto per scendere un po’ più a fondo e per rilasciare dopo una contrazione PNF.

Segnali di troppo
Apnea, respiro corto o affannoso, smorfie, tremori: sei oltre il livello utile. Torna indietro di qualche centimetro finché il respiro torna calmo. Come detto nella pagina sullo stretching statico, stirare più forte non dà più risultati.

Respiri come unità di misura
Contare i respiri invece dei secondi tiene l’attenzione sul rilassamento. Nell’app il cerchio verde dà il ritmo e la durata di un respiro si regola in Altro.

Fonti
Jafari H. et al. (2020) J Pain 21:1018–1030 — il respiro lento con espirazione lunga attenua il dolore sperimentale.
Ingram L.A. et al. (2025) Sports Med 55:597–617 — l’intensità dello stretching non cambia i guadagni.` },

    { id: 'quanto', title: 'Quanto tenere, quanto spesso', body:
`Volume per muscolo
Conta soprattutto il tempo totale in allungamento per gruppo muscolare nella settimana. Dalla meta-analisi più ampia (189 studi): in una seduta i benefici crescono fino a circa 4 minuti per muscolo; nel lungo periodo fino a circa 10 minuti per muscolo a settimana. Oltre, i guadagni aggiuntivi sono piccoli. Studi precedenti indicavano almeno 5 minuti a settimana come soglia per vedere miglioramenti.

Frequenza
A parità di tempo totale, la frequenza conta poco: 10 minuti possono essere due sedute da 5 o cinque da 2. Con più sedute è però più facile accumulare il volume e restare costanti.

Obiettivi estremi
Spaccate, pancake e ponte alto richiedono più volume e più mesi rispetto alla flessibilità “normale” studiata nella maggior parte delle ricerche. Per queste posizioni il volume del programma è volutamente più alto.

Mantenere i risultati
Se smetti per 2–6 settimane perdi una parte dei guadagni, non tutto. Dopo una pausa riparti da qualche settimana prima nel programma.

Stretching e pesi lo stesso giorno
Tenute statiche di 60 secondi o più sullo stesso muscolo, fatte subito prima di uno sforzo di forza, riducono la prestazione di circa il 4–5%. Sotto i 60 secondi l’effetto è trascurabile. Fai le sedute di stretching dopo l’allenamento o in giorni senza lavoro pesante sugli stessi muscoli.

Fonti
Ingram L.A. et al. (2025) Sports Med 55:597–617.
Thomas E. et al. (2018) Int J Sports Med 39:243–254 — almeno 5 minuti a settimana.
Konrad A. et al. (2025) Sports Med Open 11:141 — detraining dopo lo stop.
Behm D.G. et al. (2016) Appl Physiol Nutr Metab 41:1–11 — effetti acuti sulla prestazione.` },

    { id: 'progredire', title: 'Come progredire', body:
`La logica dei blocchi
Ogni blocco dura alcune settimane con le stesse sedute A e B, alternate. Stessi esercizi per più settimane significa poter misurare i progressi e accumulare volume sulle stesse posizioni.

Le leve della progressione, in ordine
1. Profondità: a parità di esercizio arrivi più in fondo. È il primo segno che funziona.
2. Volume: più respiri, più serie, più cicli PNF.
3. Variante più difficile: con il peso, con un supporto più basso, a una gamba, ponte più alto.
4. Più lavoro attivo: contrazione dell’antagonista, sollevamenti a fine range, carichi in allungamento.

Quando passare alla variante successiva
Quando la posizione attuale è comoda per tutta la tenuta, con respiro tranquillo, per almeno due sedute di fila.

Come capire se migliori
Il segnale più affidabile è la profondità nelle posizioni chiave a parità di sensazione: più giù con lo stesso respiro tranquillo. Una foto ogni qualche settimana nella stessa posizione, alla stessa ora e con la stessa inquadratura, aiuta a vedere differenze piccole.

Se ti blocchi
Un periodo senza progressi è normale. Prima di cambiare tutto controlla la costanza (quante sedute hai fatto davvero), il sonno e la distanza dagli allenamenti pesanti. Se dopo un blocco intero non cambia niente, cambia variante, non il programma.

Fonti
Ingram L.A. et al. (2025) Sports Med 55:597–617 — volume e frequenza.
Konrad A. et al. (2024) J Sport Health Sci 13:186–194 — progressi in almeno 2 settimane di stretching regolare.` }
  ];

  // Una routine di prova breve, per provare il timer e le fasi PNF. Si può cancellare.
  const SAMPLE_ROUTINE = {
    id: 'prova', name: 'Prova del timer', shape: 'cerchio',
    items: [
      { exId: 'collo_incl', mode: 'time', sec: 15, sets: 1, sides: 2, usePnf: false },
      { exId: 'fem_elastico', mode: 'time', sec: 20, sets: 1, sides: 1, usePnf: true, pnf: { v: 2, relax: 2, contract: 5, antag: 3, cycles: 2 } },
      { exId: 'lombari_gatto', mode: 'reps', sec: 20, reps: 6, sets: 1, sides: 1, usePnf: false }
    ]
  };

  function defaultSettings() {
    return { name: '', body: 'm', prep: 5, switchSec: 5, setRest: 10, sound: true, vibrate: true, notify: false, wakeLock: true, breath: true,
      breathIn: 3, breathOut: 3, deepenEvery: 5, repSec: 4 };
  }
  function exercisesMap() { const m = {}; for (const e of EXERCISES) m[e.id] = JSON.parse(JSON.stringify(e)); return m; }
  function emptyState(name) {
    return {
      schema: 3, settings: Object.assign(defaultSettings(), { name: name || '' }),
      exercises: exercisesMap(), routines: [], sessions: [],
      programs: [], activeProgram: null,
      tests: { defs: JSON.parse(JSON.stringify(TESTS)), log: {} },
      theory: JSON.parse(JSON.stringify(THEORY)), active: null
    };
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  window.Data = { GROUPS, LADDERS, GEAR, GEAR_NAMES, PNF_DEFAULT, EXERCISES, TESTS, THEORY, LEGACY_NAMES, defaultSettings, exercisesMap, emptyState, uid };
})();
