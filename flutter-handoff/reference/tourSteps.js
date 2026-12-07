// ==============================================================================
// Guided tour: chapters and steps (English + Telugu)
// ------------------------------------------------------------------------------
// Each step points at an element marked data-tour="<target>" in the app.
//   target   data-tour value, or null for a card in the middle of the screen
//   tab      switch the ledger tab first ('tracker' | 'archive')
//   open     open one of the app's windows first ('addCustomer' | 'history' | 'periods')
//   picture  shown in the card when the target is not on screen (e.g. an empty ledger)
// Steps never save, confirm or delete anything: the tour is look-only.
// If a target is missing and the step has no picture, the step is skipped.
// ==============================================================================

export const TOUR_WINDOWS = ['addCustomer', 'history', 'periods'];

const LEDGER_PICTURE = '/landing/ledger-phone.png';

export const TOUR_CHAPTERS = [
  {
    id: 'welcome',
    minutes: 2,
    title: { en: 'Welcome and the top bar', te: 'స్వాగతం మరియు పై బార్' },
    steps: [
      {
        target: null,
        title: { en: 'Welcome to FinRoute Collect', te: 'FinRoute Collect కు స్వాగతం' },
        text: {
          en: 'This guide shows you each part of the app. It only looks: nothing is changed or saved while it runs. Use Next and Back, or the arrow keys.',
          te: 'ఈ గైడ్ యాప్‌లోని ప్రతి భాగాన్ని చూపిస్తుంది. ఇది చూపిస్తుంది మాత్రమే: గైడ్ నడుస్తున్నప్పుడు ఏదీ మారదు, సేవ్ కాదు. తర్వాత, వెనక్కి బటన్లు లేదా బాణం కీలు వాడండి.',
        },
      },
      {
        target: 'brand',
        title: { en: 'Your business', te: 'మీ వ్యాపారం' },
        text: {
          en: 'Your business name is shown here. Your ledger is kept in your own private database, separate from every other business.',
          te: 'మీ వ్యాపారం పేరు ఇక్కడ కనిపిస్తుంది. మీ లెడ్జర్ మీ సొంత ప్రైవేట్ డేటాబేస్‌లో ఉంటుంది, ఇతర వ్యాపారాల నుండి వేరుగా.',
        },
      },
      {
        target: 'save-status',
        title: { en: 'Save status', te: 'సేవ్ స్థితి' },
        text: {
          en: '"All changes saved" means everything has reached your database. If it turns amber or red, your changes are safe on this phone and will be sent when the connection returns.',
          te: '"All changes saved" అంటే అన్నీ మీ డేటాబేస్‌కు చేరాయి. ఇది పసుపు లేదా ఎరుపుగా మారితే, మీ మార్పులు ఈ ఫోన్‌లో భద్రంగా ఉన్నాయి, కనెక్షన్ వచ్చాక పంపబడతాయి.',
        },
      },
      {
        target: 'language',
        title: { en: 'Telugu or English', te: 'తెలుగు లేదా ఇంగ్లీష్' },
        text: {
          en: 'Switch the language at any time. Your data stays the same.',
          te: 'ఎప్పుడైనా భాష మార్చుకోండి. మీ డేటా అలాగే ఉంటుంది.',
        },
      },
      {
        target: 'help',
        title: { en: 'Guide button', te: 'గైడ్ బటన్' },
        text: {
          en: 'Open this guide again from here, and pick any chapter you want to see.',
          te: 'ఈ గైడ్‌ను మళ్ళీ ఇక్కడి నుండి తెరవండి, మీకు కావలసిన అధ్యాయం ఎంచుకోండి.',
        },
      },
      // The top buttons, left to right: one line each (each chapter goes deeper)
      {
        target: 'add-customer',
        title: { en: 'Add Customer', te: 'కస్టమర్‌ను జోడించండి' },
        text: {
          en: 'Register a new customer loan.',
          te: 'కొత్త కస్టమర్ లోన్ నమోదు చేయండి.',
        },
      },
      {
        target: 'add-village',
        title: { en: 'Add Village Row', te: 'గ్రామం వరుస జోడించండి' },
        text: {
          en: 'Add a village heading to group customers by place.',
          te: 'కస్టమర్లను ప్రాంతాల వారీగా ఉంచడానికి గ్రామం శీర్షిక జోడించండి.',
        },
      },
      {
        target: 'add-week',
        title: { en: 'Add Week', te: 'వారం జోడించండి' },
        text: {
          en: 'Add the next Sunday as a new column.',
          te: 'తదుపరి ఆదివారాన్ని కొత్త కాలమ్‌గా జోడించండి.',
        },
      },
      {
        target: 'delete-week',
        title: { en: 'Delete Week', te: 'వారం తొలగించండి' },
        text: {
          en: 'Remove the newest week column. It always asks you first.',
          te: 'కొత్త వారం కాలమ్‌ను తొలగించండి. ముందు ఎప్పుడూ అడుగుతుంది.',
        },
      },
      {
        target: 'archive-renew',
        title: { en: 'Archive & Renew', te: 'ఆర్కైవ్ & పునరుద్ధరణ' },
        text: {
          en: 'Move finished loans to the archive and start new loan cycles.',
          te: 'పూర్తైన లోన్లను ఆర్కైవ్‌కు జరిపి, కొత్త లోన్ చక్రాలు మొదలుపెట్టండి.',
        },
      },
      {
        target: 'history',
        title: { en: 'History', te: 'చరిత్ర' },
        text: {
          en: 'See who changed what, and when.',
          te: 'ఎవరు ఏం మార్చారో, ఎప్పుడో చూడండి.',
        },
      },
      {
        target: 'periods',
        title: { en: 'Periods', te: 'కాలాలు' },
        text: {
          en: 'Reports of previous 4-month periods, the cash book, corrections, and closing the current period.',
          te: 'మునుపటి 4 నెలల కాలాల నివేదికలు, నగదు పుస్తకం, సవరణలు, ప్రస్తుత కాలాన్ని మూసివేయడం.',
        },
      },
      {
        target: 'backup',
        title: { en: 'My data', te: 'నా డేటా' },
        text: {
          en: 'Download a complete copy of your ledger to keep safe.',
          te: 'మీ లెడ్జర్ పూర్తి కాపీని డౌన్‌లోడ్ చేసి భద్రంగా ఉంచుకోండి.',
        },
      },
      {
        target: 'password',
        title: { en: 'Password', te: 'పాస్‌వర్డ్' },
        text: {
          en: 'Change your sign-in password.',
          te: 'మీ సైన్-ఇన్ పాస్‌వర్డ్ మార్చండి.',
        },
      },
      {
        target: 'pdf',
        title: { en: 'Download PDF', te: 'PDF డౌన్‌లోడ్' },
        text: {
          en: 'A printable report of the open period, with the cash settlement.',
          te: 'తెరిచి ఉన్న కాలం యొక్క ప్రింట్ చేయదగిన నివేదిక, నగదు లెక్కతో సహా.',
        },
      },
      {
        target: 'csv',
        title: { en: 'Export CSV', te: 'CSV ఎగుమతి' },
        text: {
          en: 'The same ledger as a spreadsheet file that opens in Excel.',
          te: 'అదే లెడ్జర్, Excel లో తెరుచుకునే స్ప్రెడ్‌షీట్ ఫైల్‌గా.',
        },
      },
      {
        target: 'logout',
        title: { en: 'Logout', te: 'లాగౌట్' },
        text: {
          en: 'Sign out when you finish. Each chapter of the guide explains these buttons in more detail.',
          te: 'పని అయ్యాక సైన్ అవుట్ చేయండి. గైడ్‌లోని ప్రతి అధ్యాయం ఈ బటన్లను మరింత వివరంగా చెబుతుంది.',
        },
      },
    ],
  },
  {
    id: 'ledger',
    minutes: 3,
    title: { en: 'The ledger: weekly collections', te: 'లెడ్జర్: వారపు వసూళ్లు' },
    steps: [
      {
        target: 'kpis',
        title: { en: 'Summary cards', te: 'సారాంశ కార్డులు' },
        text: {
          en: 'Money given, total payable, collected so far, balance still due, and the cash you should have in hand. They update as you type.',
          te: 'ఇచ్చిన డబ్బు, మొత్తం చెల్లించాల్సింది, ఇప్పటివరకు వసూలైంది, ఇంకా రావాల్సిన బాకీ, మీ చేతిలో ఉండాల్సిన నగదు. మీరు టైప్ చేసినప్పుడే ఇవి మారుతాయి.',
        },
      },
      {
        target: 'tabs',
        tab: 'tracker',
        title: { en: 'Active loans and Archive', te: 'యాక్టివ్ లోన్లు మరియు ఆర్కైవ్' },
        text: {
          en: 'The ledger shows running loans. Finished loans move to the Archive tab. The numbers show how many are in each.',
          te: 'లెడ్జర్‌లో నడుస్తున్న లోన్లు ఉంటాయి. పూర్తైన లోన్లు ఆర్కైవ్ ట్యాబ్‌కు వెళ్తాయి. ప్రతి దానిలో ఎన్ని ఉన్నాయో సంఖ్యలు చూపిస్తాయి.',
        },
      },
      {
        target: 'search',
        title: { en: 'Search', te: 'వెతకండి' },
        text: {
          en: 'Find a customer quickly by name, ID or phone number.',
          te: 'పేరు, ID లేదా ఫోన్ నంబర్‌తో కస్టమర్‌ను త్వరగా కనుగొనండి.',
        },
      },
      {
        target: 'status-filter',
        title: { en: 'Show only some customers', te: 'కొందరు కస్టమర్లను మాత్రమే చూపండి' },
        text: {
          en: 'Show everyone, only active loans, or only paid-off loans.',
          te: 'అందరినీ, యాక్టివ్ లోన్లను మాత్రమే, లేదా పూర్తిగా చెల్లించిన లోన్లను మాత్రమే చూపండి.',
        },
      },
      {
        target: 'village-row',
        picture: LEDGER_PICTURE,
        title: { en: 'Villages', te: 'గ్రామాలు' },
        text: {
          en: 'Customers are grouped by village, in the order you visit them on your route. Tap the village name to rename it.',
          te: 'కస్టమర్లు గ్రామాల వారీగా, మీ రూట్‌లో మీరు వెళ్ళే క్రమంలో ఉంటారు. పేరు మార్చడానికి గ్రామం పేరుపై నొక్కండి.',
        },
      },
      {
        target: 'add-here',
        title: { en: 'Add a customer to this village', te: 'ఈ గ్రామానికి కస్టమర్‌ను జోడించండి' },
        text: {
          en: 'Adds a new customer straight under this village.',
          te: 'కొత్త కస్టమర్‌ను నేరుగా ఈ గ్రామం కింద జోడిస్తుంది.',
        },
      },
      {
        target: 'col-name',
        title: { en: 'Customer name', te: 'కస్టమర్ పేరు' },
        text: {
          en: 'This column stays fixed on the left while you scroll sideways through the weeks, so you always know whose row it is. Names can be typed in Telugu.',
          te: 'మీరు వారాల మధ్య పక్కకు జరిపినప్పుడు ఈ కాలమ్ ఎడమవైపు స్థిరంగా ఉంటుంది, కాబట్టి ఇది ఎవరి వరుసో ఎప్పుడూ తెలుస్తుంది. పేర్లు తెలుగులో టైప్ చేయవచ్చు.',
        },
      },
      {
        target: 'col-payable',
        title: { en: 'ID and total payable', te: 'ID మరియు మొత్తం చెల్లించాల్సింది' },
        text: {
          en: 'Each customer has an ID and the total amount they must pay back for this loan.',
          te: 'ప్రతి కస్టమర్‌కు ఒక ID, ఈ లోన్‌కు వారు తిరిగి చెల్లించాల్సిన మొత్తం ఉంటాయి.',
        },
      },
      {
        target: 'col-week',
        title: { en: 'One column per Sunday', te: 'ప్రతి ఆదివారానికి ఒక కాలమ్' },
        text: {
          en: 'Each week has its own column. Only the first week\'s date can be changed; the others follow automatically, 7 days apart.',
          te: 'ప్రతి వారానికి సొంత కాలమ్ ఉంటుంది. మొదటి వారం తేదీ మాత్రమే మార్చవచ్చు; మిగతావి 7 రోజుల తేడాతో ఆటోమేటిక్‌గా వస్తాయి.',
        },
      },
      {
        target: 'payment-cell',
        picture: LEDGER_PICTURE,
        title: { en: 'Entering a payment', te: 'చెల్లింపు నమోదు చేయడం' },
        text: {
          en: 'Tap the cell for that customer and week, type the amount and press Enter. It is saved on the phone at once, then sent to your database, even if the signal comes back later.',
          te: 'ఆ కస్టమర్, ఆ వారం గడిపై నొక్కి, మొత్తం టైప్ చేసి Enter నొక్కండి. ఇది వెంటనే ఫోన్‌లో సేవ్ అవుతుంది, తర్వాత మీ డేటాబేస్‌కు పంపబడుతుంది, సిగ్నల్ తర్వాత వచ్చినా సరే.',
        },
      },
      {
        target: 'col-summary',
        title: { en: 'Paid, balance and status', te: 'చెల్లించింది, బాకీ, స్థితి' },
        text: {
          en: 'Total paid, remaining due and the loan status are worked out for you. You never add them up by hand.',
          te: 'మొత్తం చెల్లించింది, ఇంకా రావాల్సింది, లోన్ స్థితి మీ కోసం లెక్కించబడతాయి. మీరు చేతితో కూడాల్సిన అవసరం లేదు.',
        },
      },
      {
        target: 'row-actions',
        title: { en: 'Row buttons', te: 'వరుస బటన్లు' },
        text: {
          en: 'Move a customer up or down in the route, renew their loan, or delete the row. Delete always asks you first.',
          te: 'కస్టమర్‌ను రూట్‌లో పైకి లేదా కిందకు జరపండి, వారి లోన్ పునరుద్ధరించండి, లేదా వరుసను తొలగించండి. తొలగించే ముందు ఎప్పుడూ అడుగుతుంది.',
        },
      },
      {
        target: 'totals',
        title: { en: 'Totals', te: 'మొత్తాలు' },
        text: {
          en: 'The totals row adds up every column, including each week\'s collections.',
          te: 'మొత్తాల వరుస ప్రతి కాలమ్‌ను, ప్రతి వారం వసూళ్లతో సహా, కూడుతుంది.',
        },
      },
    ],
  },
  {
    id: 'adding',
    minutes: 1,
    title: { en: 'Adding customers, villages and weeks', te: 'కస్టమర్లు, గ్రామాలు, వారాలు జోడించడం' },
    steps: [
      {
        target: 'add-customer',
        title: { en: 'Add customer', te: 'కస్టమర్‌ను జోడించండి' },
        text: {
          en: 'Register a new loan: name, village, amount given, total payable, phone and date.',
          te: 'కొత్త లోన్ నమోదు చేయండి: పేరు, గ్రామం, ఇచ్చిన మొత్తం, చెల్లించాల్సిన మొత్తం, ఫోన్, తేదీ.',
        },
      },
      {
        target: 'add-customer-form',
        open: 'addCustomer',
        title: { en: 'The new customer form', te: 'కొత్త కస్టమర్ ఫారం' },
        text: {
          en: 'This is the form. The guide only shows it: it will close it without saving anything.',
          te: 'ఇదే ఫారం. గైడ్ దీన్ని చూపిస్తుంది మాత్రమే: ఏదీ సేవ్ చేయకుండా మూసేస్తుంది.',
        },
      },
      {
        target: 'add-village',
        title: { en: 'Add village', te: 'గ్రామాన్ని జోడించండి' },
        text: {
          en: 'Adds a village heading so you can group customers by place.',
          te: 'కస్టమర్లను ప్రాంతాల వారీగా ఉంచడానికి గ్రామం శీర్షికను జోడిస్తుంది.',
        },
      },
      {
        target: 'add-week',
        title: { en: 'Add week', te: 'వారాన్ని జోడించండి' },
        text: {
          en: 'Adds the next Sunday as a new column, 7 days after the last one.',
          te: 'చివరి వారం తర్వాత 7 రోజులకు, తదుపరి ఆదివారాన్ని కొత్త కాలమ్‌గా జోడిస్తుంది.',
        },
      },
      {
        target: 'delete-week',
        title: { en: 'Delete latest week', te: 'చివరి వారాన్ని తొలగించండి' },
        text: {
          en: 'Removes only the newest week, after asking you to confirm. Weeks in a closed period cannot be removed.',
          te: 'మీ నిర్ధారణ అడిగిన తర్వాత, కొత్త వారాన్ని మాత్రమే తొలగిస్తుంది. మూసిన కాలంలోని వారాలను తొలగించలేరు.',
        },
      },
    ],
  },
  {
    id: 'cash',
    minutes: 2,
    title: { en: 'Weekly cash settlement', te: 'వారపు నగదు లెక్క' },
    steps: [
      {
        target: 'settlement',
        title: { en: 'Cash settlement', te: 'నగదు లెక్క' },
        text: {
          en: 'Under the customers is the cash book for each week: what came in, what went out, and what should be in your hand.',
          te: 'కస్టమర్ల కింద ప్రతి వారం నగదు పుస్తకం ఉంటుంది: ఏం వచ్చింది, ఏం వెళ్ళింది, మీ చేతిలో ఎంత ఉండాలి.',
        },
      },
      {
        target: 'recon-prev',
        title: { en: 'Previous cash in hand', te: 'మునుపటి చేతిలో నగదు' },
        text: {
          en: 'Type it only for the first week. After that it is carried over from the week before automatically.',
          te: 'మొదటి వారానికి మాత్రమే టైప్ చేయండి. తర్వాత ముందు వారం నుండి ఆటోమేటిక్‌గా వస్తుంది.',
        },
      },
      {
        target: 'recon-collections',
        title: { en: 'Collections received', te: 'వచ్చిన వసూళ్లు' },
        text: {
          en: 'The total of that week\'s payments from the customers above. You don\'t type it.',
          te: 'పైన ఉన్న కస్టమర్ల నుండి ఆ వారం వచ్చిన చెల్లింపుల మొత్తం. దీన్ని మీరు టైప్ చేయనవసరం లేదు.',
        },
      },
      {
        target: 'recon-expenses',
        title: { en: 'Expenses, loans given, salaries', te: 'ఖర్చులు, ఇచ్చిన లోన్లు, జీతాలు' },
        text: {
          en: 'Type the week\'s expenses, the new loans you gave out, and any salaries paid.',
          te: 'ఆ వారం ఖర్చులు, మీరు ఇచ్చిన కొత్త లోన్లు, చెల్లించిన జీతాలు టైప్ చేయండి.',
        },
      },
      {
        target: 'recon-net',
        title: { en: 'Net cash in hand', te: 'నికర చేతిలో నగదు' },
        text: {
          en: 'Worked out for you and carried into next Sunday. Count your cash and compare. Weeks of a closed period show a lock and can\'t be changed.',
          te: 'మీ కోసం లెక్కించి, తదుపరి ఆదివారానికి తీసుకువెళ్తుంది. మీ నగదు లెక్కపెట్టి పోల్చండి. మూసిన కాలం వారాలకు తాళం ఉంటుంది, మార్చలేరు.',
        },
      },
    ],
  },
  {
    id: 'offline',
    minutes: 1,
    title: { en: 'Saving and working without signal', te: 'సేవ్ చేయడం, సిగ్నల్ లేకుండా పని' },
    steps: [
      {
        target: 'sync-bar',
        title: { en: 'Changes waiting to be sent', te: 'పంపాల్సిన మార్పులు' },
        text: {
          en: 'When changes are waiting, this bar shows how many, and lets you retry.',
          te: 'మార్పులు వేచి ఉన్నప్పుడు, ఎన్ని ఉన్నాయో ఈ బార్ చూపిస్తుంది, మళ్ళీ పంపే అవకాశం ఇస్తుంది.',
        },
      },
      {
        target: null,
        title: { en: 'No signal? Keep working', te: 'సిగ్నల్ లేదా? పని కొనసాగించండి' },
        text: {
          en: 'Every change is saved on the phone first. When the signal returns, changes are sent to your database in the order you made them.',
          te: 'ప్రతి మార్పు ముందు ఫోన్‌లో సేవ్ అవుతుంది. సిగ్నల్ వచ్చాక, మీరు చేసిన క్రమంలోనే మార్పులు మీ డేటాబేస్‌కు పంపబడతాయి.',
        },
      },
      {
        target: 'save-status',
        title: { en: 'Before you sign out', te: 'సైన్ అవుట్ చేసే ముందు' },
        text: {
          en: 'Wait for "All changes saved". If you sign out earlier, the app warns you; the changes stay on this phone and are sent the next time you sign in here.',
          te: '"All changes saved" వచ్చే వరకు ఆగండి. ముందే సైన్ అవుట్ చేస్తే యాప్ హెచ్చరిస్తుంది; మార్పులు ఈ ఫోన్‌లోనే ఉండి, తర్వాత ఇక్కడ సైన్ ఇన్ చేసినప్పుడు పంపబడతాయి.',
        },
      },
    ],
  },
  {
    id: 'renewals',
    minutes: 1,
    title: { en: 'Renewals and the archive', te: 'పునరుద్ధరణ మరియు ఆర్కైవ్' },
    steps: [
      {
        target: 'archive-renew',
        title: { en: 'Archive and renew', te: 'ఆర్కైవ్ మరియు పునరుద్ధరణ' },
        text: {
          en: 'When customers finish paying, move their loans to the archive and start new ones.',
          te: 'కస్టమర్లు చెల్లింపు పూర్తి చేసినప్పుడు, వారి లోన్లను ఆర్కైవ్‌కు జరిపి కొత్తవి మొదలుపెట్టండి.',
        },
      },
      {
        target: 'archive-table',
        tab: 'archive',
        title: { en: 'The archive', te: 'ఆర్కైవ్' },
        text: {
          en: 'Finished loans are kept here with their payments. A loan can be restored to the ledger if it was moved by mistake.',
          te: 'పూర్తైన లోన్లు వాటి చెల్లింపులతో ఇక్కడ ఉంటాయి. పొరపాటున జరిపితే లోన్‌ను మళ్ళీ లెడ్జర్‌కు తీసుకురావచ్చు.',
        },
      },
    ],
  },
  {
    id: 'periods',
    minutes: 2,
    title: { en: '4-month periods and reports', te: '4 నెలల కాలాలు మరియు నివేదికలు' },
    steps: [
      {
        target: 'periods',
        title: { en: 'Periods', te: 'కాలాలు' },
        text: {
          en: 'Every 4 months you close the period: the app saves a PDF, an Excel file and a data file, and the screen starts fresh with the open weeks only.',
          te: 'ప్రతి 4 నెలలకు కాలాన్ని మూసేస్తారు: యాప్ PDF, Excel, డేటా ఫైల్ సేవ్ చేస్తుంది, స్క్రీన్ తెరిచి ఉన్న వారాలతో మాత్రమే కొత్తగా మొదలవుతుంది.',
        },
      },
      {
        target: 'periods-tabs',
        open: 'periods',
        title: { en: 'Inside Periods', te: 'కాలాల లోపల' },
        text: {
          en: 'Previous periods: open their reports any time. Cash book: every week\'s cash, by year. Corrections: fix an amount in a closed period without unlocking it.',
          te: 'మునుపటి కాలాలు: వాటి నివేదికలు ఎప్పుడైనా తెరవండి. నగదు పుస్తకం: ప్రతి వారం నగదు, సంవత్సరాల వారీగా. సవరణలు: మూసిన కాలంలోని మొత్తాన్ని, దాన్ని తెరవకుండానే సరిచేయండి.',
        },
      },
      {
        target: 'periods-close',
        open: 'periods',
        title: { en: 'Review and close', te: 'సమీక్షించి మూసివేయండి' },
        text: {
          en: 'When a period is due, a reminder appears and this button opens the review. Check the numbers there before you close. The guide never presses it.',
          te: 'కాలం పూర్తైనప్పుడు ఒక గుర్తు కనిపిస్తుంది, ఈ బటన్ సమీక్షను తెరుస్తుంది. మూసే ముందు అక్కడ సంఖ్యలు సరిచూడండి. గైడ్ దీన్ని ఎప్పుడూ నొక్కదు.',
        },
      },
      {
        target: null,
        title: { en: 'After closing', te: 'మూసిన తర్వాత' },
        text: {
          en: 'Closed weeks are locked, fully paid customers are hidden from the screen, and the reports are kept for good. Balances carry on as before.',
          te: 'మూసిన వారాలు లాక్ అవుతాయి, పూర్తిగా చెల్లించిన కస్టమర్లు స్క్రీన్ నుండి దాచబడతారు, నివేదికలు శాశ్వతంగా ఉంటాయి. బాకీలు మునుపటిలాగే కొనసాగుతాయి.',
        },
      },
    ],
  },
  {
    id: 'records',
    minutes: 2,
    title: { en: 'Records, safety and your account', te: 'రికార్డులు, భద్రత, మీ ఖాతా' },
    steps: [
      {
        target: 'history',
        title: { en: 'History', te: 'చరిత్ర' },
        text: {
          en: 'See who changed what, and when: every payment, customer, week and cash entry.',
          te: 'ఎవరు ఏం మార్చారో, ఎప్పుడో చూడండి: ప్రతి చెల్లింపు, కస్టమర్, వారం, నగదు నమోదు.',
        },
      },
      {
        target: 'history-window',
        open: 'history',
        title: { en: 'The history window', te: 'చరిత్ర విండో' },
        text: {
          en: 'Search by customer, week, amount or person. Nothing here can be edited.',
          te: 'కస్టమర్, వారం, మొత్తం లేదా వ్యక్తి పేరుతో వెతకండి. ఇక్కడ ఏదీ మార్చలేరు.',
        },
      },
      {
        target: 'backup',
        title: { en: 'My data', te: 'నా డేటా' },
        text: {
          en: 'Download a complete copy of your ledger to keep safe. FinRoute also keeps daily and monthly backups for you.',
          te: 'మీ లెడ్జర్ పూర్తి కాపీని డౌన్‌లోడ్ చేసి భద్రంగా ఉంచుకోండి. FinRoute కూడా రోజువారీ, నెలవారీ బ్యాకప్‌లు ఉంచుతుంది.',
        },
      },
      {
        target: 'pdf',
        title: { en: 'PDF report', te: 'PDF నివేదిక' },
        text: {
          en: 'Download the open period as a PDF report: every customer, every week, and the cash settlement, ready to print or share.',
          te: 'తెరిచి ఉన్న కాలాన్ని PDF నివేదికగా డౌన్‌లోడ్ చేయండి: ప్రతి కస్టమర్, ప్రతి వారం, నగదు లెక్క, ప్రింట్ చేయడానికి లేదా పంపడానికి సిద్ధంగా.',
        },
      },
      {
        target: 'csv',
        title: { en: 'Excel file (CSV)', te: 'Excel ఫైల్ (CSV)' },
        text: {
          en: 'Download the same ledger as a spreadsheet. It opens in Excel or Google Sheets, with Telugu names shown correctly.',
          te: 'అదే లెడ్జర్‌ను స్ప్రెడ్‌షీట్‌గా డౌన్‌లోడ్ చేయండి. ఇది Excel లేదా Google Sheets లో తెరుచుకుంటుంది, తెలుగు పేర్లు సరిగ్గా కనిపిస్తాయి.',
        },
      },
      {
        target: 'password',
        title: { en: 'Password', te: 'పాస్‌వర్డ్' },
        text: {
          en: 'Change your password here. Don\'t share it: each person should have their own sign-in.',
          te: 'మీ పాస్‌వర్డ్ ఇక్కడ మార్చండి. ఎవరితో పంచుకోకండి: ప్రతి వ్యక్తికి సొంత సైన్-ఇన్ ఉండాలి.',
        },
      },
      {
        target: null,
        title: { en: 'One phone at a time', te: 'ఒకసారి ఒక ఫోన్ మాత్రమే' },
        text: {
          en: 'Your account can be open on one device at a time. After 5 minutes without the app open you are signed out, and FinRoute can end a session for you if a phone is lost.',
          te: 'మీ ఖాతా ఒకసారి ఒక పరికరంలో మాత్రమే తెరవబడుతుంది. యాప్ 5 నిమిషాలు తెరవకపోతే సైన్ అవుట్ అవుతారు. ఫోన్ పోతే FinRoute మీ సెషన్‌ను ముగించగలదు.',
        },
      },
      {
        target: 'logout',
        title: { en: 'Sign out', te: 'సైన్ అవుట్' },
        text: {
          en: 'Sign out when you finish, especially on a shared phone. That\'s the whole tour: open the Guide button any time to see a chapter again.',
          te: 'పని అయ్యాక సైన్ అవుట్ చేయండి, ముఖ్యంగా పంచుకునే ఫోన్‌లో. గైడ్ పూర్తైంది: ఏ అధ్యాయమైనా మళ్ళీ చూడటానికి గైడ్ బటన్ ఎప్పుడైనా తెరవండి.',
        },
      },
    ],
  },
];

/** All steps of a chapter, or of every chapter when chapterId is 'all'. */
export function stepsFor(chapterId) {
  if (chapterId === 'all') return TOUR_CHAPTERS.flatMap(c => c.steps.map(s => ({ ...s, chapter: c.id })));
  const c = TOUR_CHAPTERS.find(ch => ch.id === chapterId);
  return c ? c.steps.map(s => ({ ...s, chapter: c.id })) : [];
}

export function tourText(value, lang) {
  if (!value) return '';
  return value[lang === 'te' ? 'te' : 'en'] || value.en || '';
}
