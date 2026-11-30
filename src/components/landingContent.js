// Text of the public landing page in English and Telugu.
// Every statement describes what the product actually does; keep it that way
// when features change. Telugu text should be reviewed by a native speaker
// before marketing use.

export const LANDING_TEXT = {
  en: {
    nav: { features: 'Features', data: 'Your data', how: 'How it works', faq: 'Questions', signIn: 'Partner Sign In' },
    hero: {
      badge: 'A private database for every business',
      title1: 'The Sunday collection ledger',
      title2: 'for microfinance routes',
      sub: 'Record weekly payments village by village, see every balance instantly, settle the week\'s cash and close each 4-month period with a report you keep. Saved on the phone first, so nothing is lost when the signal drops.',
      cta: 'Open Collection Portal',
      more: 'See all features',
    },
    stats: [
      { value: '1', label: 'private database per business' },
      { value: '4', label: 'month periods, reports kept for good' },
      { value: '30 + 12', label: 'daily + monthly backups' },
      { value: '2', label: 'languages: Telugu & English' },
    ],
    phone: { week: 'Week 18', paid: 'Paid', balance: 'Balance', saved: 'All changes saved ✓', village: 'Kothapalli' },
    sections: [
      {
        id: 'collect',
        eyebrow: 'Sunday collections',
        title: 'A ledger that works the way your route does',
        items: [
          ['Village-wise weekly ledger', 'Customers grouped by village in your route order, one column per Sunday; dates fill in automatically.'],
          ['Telugu and English', 'Names in Telugu script, the app in either language, exports that open correctly in Excel.'],
          ['Balances worked out for you', 'Paid, balance and status for every customer, and route totals, updated as you type.'],
          ['Renewals and archive', 'Renew a loan and the old cycle stays visible while the new balance starts fresh.'],
          ['Weekly cash settlement', 'Opening cash, collections, expenses, new loans and salaries; net cash rolls into next week.'],
          ['PDF and Excel reports', 'A landscape PDF ledger with the cash settlement, and a Telugu-safe CSV for Excel.'],
        ],
      },
      {
        id: 'safe',
        eyebrow: 'Nothing gets lost',
        title: 'Built for villages with weak signal',
        items: [
          ['Saves without signal', 'Every entry is kept on the phone and sent in order when the connection returns; the screen shows what is still waiting.'],
          ['Change history', 'The database records what changed, from what, by whom and when. Nobody can edit it.'],
          ['Nightly backups', 'A full copy every night: the last 30 days plus one per month for a year.'],
          ['Your data in one click', '"My data" downloads your complete ledger as one file at any time.'],
        ],
      },
      {
        id: 'periods',
        eyebrow: '4-month periods',
        title: 'Close a period, keep the report, start fresh',
        items: [
          ['Reminder and review', 'Every 4 months you review totals, cash and every customer, then confirm.'],
          ['Closed weeks are locked', 'The database refuses changes, so a saved report never disagrees with the ledger. Mistakes are fixed with a correction and a reason.'],
          ['Reports kept for good', 'PDF, spreadsheet and data file for each period, in private storage, listed by month.'],
          ['Stays small and fast', 'Old payment detail folds into each customer\'s total; balances never change and the cash book is never deleted.'],
        ],
      },
      {
        id: 'secure',
        eyebrow: 'Security and access',
        title: 'Only your operator can open your ledger',
        items: [
          ['A private database per business', 'No other business shares your tables or sees your rows.'],
          ['Locked to signed-in operators', 'The public app key alone can read nothing; passwords are never stored in the browser.'],
          ['One device at a time', 'A second phone is refused while the account is open, so entries never overwrite each other.'],
          ['Strong passwords', 'At least 10 characters, lockout after repeated wrong attempts, and self-service password change.'],
          ['Lost phone?', 'The administrator ends the session; the phone is signed out within a minute.'],
        ],
      },
    ],
    visuals: {
      waiting: '3 changes waiting', sent: 'All changes saved ✓', history: 'History', backups: 'Backups',
      historyRows: ['Payment changed: ₹500 → ₹600', 'Customer added: సీత', 'Cash settlement changed'],
      periods: ['Period 1', 'Period 2', 'Period 3', 'Open'], locked: 'Locked', open: 'Open now',
      deviceA: 'Signed in', deviceB: 'Refused: already open on another device',
    },
    run: {
      title: 'Run by FinRoute for you',
      items: [
        ['Guided setup', 'Every new business gets the same protections and updates.'],
        ['Health watched automatically', 'Databases checked, error reports stripped of personal details, size warnings well before any limit.'],
        ['Support tools', 'Version, size, sessions, backups and period reports at a glance, and restore from a backup if ever needed.'],
      ],
    },
    data: {
      eyebrow: 'Your data',
      title: 'How we think about your records',
      sub: 'A collection business runs on trust: in the numbers, and in who can see them. These are the rules the product is built around.',
      principles: [
        ['Your data belongs to your business', 'Your customers, payments and cash records sit in a database set up only for your business. Download all of it at any time; every closed period comes with a PDF, a spreadsheet and a data file.'],
        ['Kept apart, and locked', 'One business can never see another\'s records. The database itself checks that the request comes from your signed-in operator, so a leaked link or key is useless on its own.'],
        ['Saved twice before it counts', 'A change stays on the phone until your database confirms it. On top come nightly backups (30 daily, 12 monthly) and period reports that are never deleted automatically.'],
        ['Every change leaves a trace', 'The database records who changed what and when, and closed periods cannot be edited. Corrections are added openly, with a reason, instead of quietly changing old numbers.'],
        ['Only what is needed', 'The ledger keeps what a collection business needs: names, villages, phone numbers, loan amounts, payments and cash. App error reports have names, phone numbers and amounts removed before they are sent.'],
        ['Kept small on purpose', 'Closing periods keeps the live database lean (around 25–35 MB for 200 customers), so the app stays fast on a phone, without losing any balance or report.'],
      ],
      table: {
        caption: 'How long each kind of record is kept',
        head: ['Record', 'Where it is kept', 'How long'],
        rows: [
          ['Current period ledger', 'Your private database', 'Until the period is closed and 3 more periods have passed'],
          ['Customer balances and weekly cash book', 'Your private database', 'Always (never deleted)'],
          ['Period reports (PDF, spreadsheet, data file)', 'Private storage, with a copy in the backups', 'Permanently'],
          ['Full backups', 'FinRoute backup storage (private)', '30 daily + 12 monthly'],
          ['Change history', 'Your private database', '2 years'],
          ['Unsent changes', 'The phone, until the database confirms them', 'Until sent'],
        ],
      },
    },
    how: {
      eyebrow: 'How it works',
      title: 'From Sunday collection to a closed period',
      steps: [
        ['Collect on Sunday', 'Open the route, tap each customer\'s cell and enter the amount. It is saved on the phone at once, even without signal.'],
        ['It reaches your database', 'As soon as there is a connection, changes go to your private database in order. "All changes saved" confirms it.'],
        ['Settle the cash', 'Enter expenses, new loans and salaries. Net cash in hand is worked out and carried into next Sunday.'],
        ['Close every 4 months', 'Review the period, close it, and its reports are saved for good. The screen starts fresh from the next week.'],
      ],
    },
    faq: {
      eyebrow: 'Questions',
      title: 'Common questions',
      items: [
        ['What happens if there is no internet in the village?', 'Keep collecting. Every entry is stored on the phone and sent automatically, in the right order, once the signal is back. The screen shows how many changes are still waiting.'],
        ['Can two collectors use the same account at once?', 'No. One account works on one device at a time, so entries can never overwrite each other. Logging out frees the account immediately.'],
        ['What if a phone is lost or stolen?', 'Ask your FinRoute administrator to end the session. The phone is signed out within a minute and can no longer reach your data. Change the password afterwards.'],
        ['I found a mistake in an old week. Can I fix it?', 'In the open period, just edit the cell; History keeps the old value. In a closed period, add a correction in the current week with a reason. It updates the balance and shows in the next report.'],
        ['How long are records kept?', 'Period reports (PDF, spreadsheet and data file) are kept permanently. Full backups are kept for 30 days plus one per month for a year. Change history is kept for two years.'],
        ['Can I get all my data out?', 'Yes. "My data" downloads the complete ledger in one click, and Download PDF / Export CSV give readable reports of the current period at any time.'],
        ['Does it work in Telugu?', 'Yes. Customer names and villages can be written in Telugu, the app can be switched to తెలుగు, and the PDF and Excel exports keep the Telugu text intact.'],
      ],
    },
    cta: {
      title: 'Ready to move your routes off paper and spreadsheets?',
      sub: 'Talk to FinRoute to set up your private database, or sign in if your business already has an account.',
      signIn: 'Partner Sign In',
      whatsapp: 'Contact on WhatsApp',
    },
    footer: { tagline: 'Microfinance & Weekly Route Ledger', login: 'Partner Login', rights: 'All rights reserved.' },
  },

  te: {
    nav: { features: 'లక్షణాలు', data: 'మీ డేటా', how: 'ఎలా పనిచేస్తుంది', faq: 'ప్రశ్నలు', signIn: 'భాగస్వామి లాగిన్' },
    hero: {
      badge: 'ప్రతి వ్యాపారానికి ప్రత్యేక ప్రైవేట్ డేటాబేస్',
      title1: 'ఆదివారం వసూళ్ల లెడ్జర్',
      title2: 'మైక్రోఫైనాన్స్ రూట్ల కోసం',
      sub: 'గ్రామాల వారీగా వారపు చెల్లింపులు నమోదు చేయండి, ప్రతి బాకీని వెంటనే చూడండి, వారం నగదు లెక్క తేల్చండి, ప్రతి 4 నెలల కాలాన్ని నివేదికతో ముగించండి. ముందుగా ఫోన్‌లోనే సేవ్ అవుతుంది, కాబట్టి సిగ్నల్ పోయినా ఏదీ కోల్పోరు.',
      cta: 'వసూళ్ల పోర్టల్ తెరవండి',
      more: 'అన్ని లక్షణాలు చూడండి',
    },
    stats: [
      { value: '1', label: 'ప్రతి వ్యాపారానికి ప్రైవేట్ డేటాబేస్' },
      { value: '4', label: 'నెలల కాలాలు, నివేదికలు శాశ్వతంగా' },
      { value: '30 + 12', label: 'రోజువారీ + నెలవారీ బ్యాకప్‌లు' },
      { value: '2', label: 'భాషలు: తెలుగు & ఇంగ్లీష్' },
    ],
    phone: { week: 'వారం 18', paid: 'చెల్లించింది', balance: 'బాకీ', saved: 'అన్ని మార్పులు సేవ్ అయ్యాయి ✓', village: 'కొత్తపల్లి' },
    sections: [
      {
        id: 'collect',
        eyebrow: 'ఆదివారం వసూళ్లు',
        title: 'మీ రూట్ పనిచేసే విధంగానే పనిచేసే లెడ్జర్',
        items: [
          ['గ్రామాల వారీగా వారపు లెడ్జర్', 'మీ రూట్ క్రమంలో గ్రామాల వారీగా కస్టమర్లు, ప్రతి ఆదివారానికి ఒక కాలమ్; తేదీలు ఆటోమేటిక్‌గా నిండుతాయి.'],
          ['తెలుగు మరియు ఇంగ్లీష్', 'పేర్లు తెలుగు లిపిలో, యాప్ ఏ భాషలోనైనా, ఎక్సెల్‌లో సరిగ్గా తెరుచుకునే ఎగుమతులు.'],
          ['బాకీలు ఆటోమేటిక్‌గా లెక్కింపు', 'ప్రతి కస్టమర్ చెల్లించింది, బాకీ, స్థితి మరియు రూట్ మొత్తాలు, మీరు టైప్ చేస్తుండగానే నవీకరించబడతాయి.'],
          ['లోన్ పునరుద్ధరణ, ఆర్కైవ్', 'లోన్ పునరుద్ధరించినా పాత విడత కనిపిస్తూనే ఉంటుంది, కొత్త బాకీ కొత్తగా మొదలవుతుంది.'],
          ['వారపు నగదు లెక్క', 'ప్రారంభ నగదు, వసూళ్లు, ఖర్చులు, కొత్త లోన్లు, జీతాలు; చేతిలో నికర నగదు వచ్చే వారానికి వెళ్తుంది.'],
          ['PDF, ఎక్సెల్ నివేదికలు', 'నగదు లెక్కతో కూడిన ల్యాండ్‌స్కేప్ PDF లెడ్జర్, తెలుగు సరిగ్గా కనిపించే ఎక్సెల్ CSV.'],
        ],
      },
      {
        id: 'safe',
        eyebrow: 'ఏదీ కోల్పోరు',
        title: 'బలహీన సిగ్నల్ ఉన్న గ్రామాల కోసం తయారైంది',
        items: [
          ['సిగ్నల్ లేకున్నా సేవ్', 'ప్రతి నమోదు ఫోన్‌లో ఉంచబడి, కనెక్షన్ వచ్చాక క్రమంగా పంపబడుతుంది; ఇంకా పంపాల్సినవి స్క్రీన్‌పై కనిపిస్తాయి.'],
          ['మార్పుల చరిత్ర', 'ఏమి మారింది, ముందు ఏముంది, ఎవరు, ఎప్పుడు అని డేటాబేస్ నమోదు చేస్తుంది. దీన్ని ఎవరూ మార్చలేరు.'],
          ['ప్రతి రాత్రి బ్యాకప్', 'ప్రతి రాత్రి పూర్తి కాపీ: చివరి 30 రోజులు, ఏడాది పాటు నెలకు ఒకటి.'],
          ['ఒక్క క్లిక్‌లో మీ డేటా', '"My data" ద్వారా పూర్తి లెడ్జర్‌ను ఎప్పుడైనా ఒకే ఫైల్‌గా డౌన్‌లోడ్ చేసుకోవచ్చు.'],
        ],
      },
      {
        id: 'periods',
        eyebrow: '4 నెలల కాలాలు',
        title: 'కాలాన్ని ముగించండి, నివేదిక భద్రపరచండి, కొత్తగా ప్రారంభించండి',
        items: [
          ['గుర్తుచేయడం, సమీక్ష', 'ప్రతి 4 నెలలకు మొత్తాలు, నగదు, ప్రతి కస్టమర్‌ను సమీక్షించి నిర్ధారిస్తారు.'],
          ['ముగిసిన వారాలు లాక్ అవుతాయి', 'డేటాబేస్ మార్పులను అనుమతించదు, కాబట్టి భద్రపరిచిన నివేదిక లెడ్జర్‌తో ఎప్పుడూ విభేదించదు. పొరపాట్లను కారణంతో కూడిన సవరణతో సరిచేస్తారు.'],
          ['నివేదికలు శాశ్వతంగా', 'ప్రతి కాలానికి PDF, స్ప్రెడ్‌షీట్, డేటా ఫైల్ ప్రైవేట్ స్టోరేజ్‌లో, నెలల వారీగా.'],
          ['చిన్నగా, వేగంగా', 'పాత చెల్లింపుల వివరాలు ప్రతి కస్టమర్ మొత్తంలో కలుస్తాయి; బాకీలు మారవు, నగదు పుస్తకం ఎప్పటికీ తొలగించబడదు.'],
        ],
      },
      {
        id: 'secure',
        eyebrow: 'భద్రత, ప్రవేశం',
        title: 'మీ ఆపరేటర్ మాత్రమే మీ లెడ్జర్ తెరవగలరు',
        items: [
          ['ప్రతి వ్యాపారానికి ప్రైవేట్ డేటాబేస్', 'మరే వ్యాపారం మీ పట్టికలను పంచుకోదు, మీ వివరాలను చూడదు.'],
          ['లాగిన్ అయిన ఆపరేటర్‌కే అనుమతి', 'పబ్లిక్ యాప్ కీతో మాత్రమే ఏమీ చదవలేరు; పాస్‌వర్డ్‌లు బ్రౌజర్‌లో నిల్వ చేయబడవు.'],
          ['ఒకేసారి ఒక పరికరం', 'ఖాతా తెరిచి ఉన్నప్పుడు రెండో ఫోన్‌ను అనుమతించదు, కాబట్టి నమోదులు ఒకదానిపై ఒకటి రాయబడవు.'],
          ['బలమైన పాస్‌వర్డ్‌లు', 'కనీసం 10 అక్షరాలు, పదే పదే తప్పు ప్రయత్నాలకు తాత్కాలిక లాక్, మీరే పాస్‌వర్డ్ మార్చుకునే వీలు.'],
          ['ఫోన్ పోయిందా?', 'అడ్మినిస్ట్రేటర్ సెషన్ ముగిస్తారు; ఒక నిమిషంలో ఫోన్ లాగౌట్ అవుతుంది.'],
        ],
      },
    ],
    visuals: {
      waiting: '3 మార్పులు పంపాల్సి ఉంది', sent: 'అన్ని మార్పులు సేవ్ అయ్యాయి ✓', history: 'చరిత్ర', backups: 'బ్యాకప్‌లు',
      historyRows: ['చెల్లింపు మార్పు: ₹500 → ₹600', 'కస్టమర్ జోడింపు: సీత', 'నగదు లెక్క మార్పు'],
      periods: ['కాలం 1', 'కాలం 2', 'కాలం 3', 'ప్రస్తుతం'], locked: 'లాక్', open: 'ఇప్పుడు తెరిచి ఉంది',
      deviceA: 'లాగిన్ అయింది', deviceB: 'నిరాకరించబడింది: మరో పరికరంలో తెరిచి ఉంది',
    },
    run: {
      title: 'మీ కోసం FinRoute నిర్వహిస్తుంది',
      items: [
        ['మార్గదర్శక సెటప్', 'ప్రతి కొత్త వ్యాపారానికి ఒకే రక్షణలు, ఒకే నవీకరణలు.'],
        ['ఆటోమేటిక్ ఆరోగ్య పర్యవేక్షణ', 'డేటాబేస్‌ల తనిఖీ, లోప నివేదికల నుండి వ్యక్తిగత వివరాల తొలగింపు, పరిమితికి ముందే పరిమాణ హెచ్చరికలు.'],
        ['సహాయ సాధనాలు', 'వెర్షన్, పరిమాణం, సెషన్లు, బ్యాకప్‌లు, కాల నివేదికలు ఒక్క చూపులో; అవసరమైతే బ్యాకప్ నుండి పునరుద్ధరణ.'],
      ],
    },
    data: {
      eyebrow: 'మీ డేటా',
      title: 'మీ రికార్డుల గురించి మా ఆలోచన',
      sub: 'వసూళ్ల వ్యాపారం నమ్మకంపై నడుస్తుంది: అంకెలపై, వాటిని ఎవరు చూడగలరనే దానిపై. ఈ ఉత్పత్తి ఈ నియమాలపై నిర్మించబడింది.',
      principles: [
        ['మీ డేటా మీ వ్యాపారానిదే', 'మీ కస్టమర్లు, చెల్లింపులు, నగదు రికార్డులు మీ వ్యాపారానికి మాత్రమే ఏర్పాటు చేసిన డేటాబేస్‌లో ఉంటాయి. ఎప్పుడైనా మొత్తం డౌన్‌లోడ్ చేసుకోవచ్చు; ప్రతి ముగిసిన కాలానికి PDF, స్ప్రెడ్‌షీట్, డేటా ఫైల్ లభిస్తాయి.'],
        ['వేరుగా, లాక్ చేసి', 'ఒక వ్యాపారం మరొకరి రికార్డులను ఎప్పటికీ చూడలేదు. అభ్యర్థన లాగిన్ అయిన మీ ఆపరేటర్ నుండే వచ్చిందని డేటాబేస్ స్వయంగా తనిఖీ చేస్తుంది, కాబట్టి లీకైన లింక్ లేదా కీ ఒక్కటే పనికిరాదు.'],
        ['లెక్కలోకి రాకముందే రెండుసార్లు భద్రం', 'డేటాబేస్ నిర్ధారించే వరకు మార్పు ఫోన్‌లోనే ఉంటుంది. దానికి తోడు ప్రతి రాత్రి బ్యాకప్‌లు (30 రోజువారీ, 12 నెలవారీ), ఆటోమేటిక్‌గా ఎప్పటికీ తొలగించని కాల నివేదికలు.'],
        ['ప్రతి మార్పుకు జాడ', 'ఎవరు ఏమి ఎప్పుడు మార్చారో డేటాబేస్ నమోదు చేస్తుంది; ముగిసిన కాలాలను మార్చలేరు. పాత అంకెలను మౌనంగా మార్చకుండా, సవరణలు కారణంతో బహిరంగంగా జోడించబడతాయి.'],
        ['అవసరమైనంత మాత్రమే', 'వసూళ్ల వ్యాపారానికి అవసరమైనవే నిల్వ: పేర్లు, గ్రామాలు, ఫోన్ నంబర్లు, లోన్ మొత్తాలు, చెల్లింపులు, నగదు. యాప్ లోప నివేదికల నుండి పేర్లు, ఫోన్ నంబర్లు, మొత్తాలు తొలగించాకే పంపబడతాయి.'],
        ['ఉద్దేశపూర్వకంగా చిన్నగా', 'కాలాలను ముగించడం వల్ల డేటాబేస్ చిన్నగా ఉంటుంది (200 కస్టమర్లకు సుమారు 25–35 MB), కాబట్టి ఫోన్‌లో యాప్ వేగంగా ఉంటుంది, ఏ బాకీ, ఏ నివేదిక కోల్పోకుండా.'],
      ],
      table: {
        caption: 'ఏ రికార్డు ఎంత కాలం ఉంచబడుతుంది',
        head: ['రికార్డు', 'ఎక్కడ ఉంచబడుతుంది', 'ఎంత కాలం'],
        rows: [
          ['ప్రస్తుత కాల లెడ్జర్', 'మీ ప్రైవేట్ డేటాబేస్', 'కాలం ముగిసి, మరో 3 కాలాలు గడిచే వరకు'],
          ['కస్టమర్ బాకీలు, వారపు నగదు పుస్తకం', 'మీ ప్రైవేట్ డేటాబేస్', 'ఎల్లప్పుడూ (ఎప్పటికీ తొలగించబడవు)'],
          ['కాల నివేదికలు (PDF, స్ప్రెడ్‌షీట్, డేటా ఫైల్)', 'ప్రైవేట్ స్టోరేజ్, బ్యాకప్‌లో కాపీ', 'శాశ్వతంగా'],
          ['పూర్తి బ్యాకప్‌లు', 'FinRoute బ్యాకప్ స్టోరేజ్ (ప్రైవేట్)', '30 రోజువారీ + 12 నెలవారీ'],
          ['మార్పుల చరిత్ర', 'మీ ప్రైవేట్ డేటాబేస్', '2 సంవత్సరాలు'],
          ['పంపని మార్పులు', 'డేటాబేస్ నిర్ధారించే వరకు ఫోన్‌లో', 'పంపే వరకు'],
        ],
      },
    },
    how: {
      eyebrow: 'ఎలా పనిచేస్తుంది',
      title: 'ఆదివారం వసూలు నుండి కాలం ముగింపు వరకు',
      steps: [
        ['ఆదివారం వసూలు చేయండి', 'రూట్ తెరిచి, ప్రతి కస్టమర్ సెల్‌ను తాకి మొత్తం నమోదు చేయండి. సిగ్నల్ లేకున్నా వెంటనే ఫోన్‌లో సేవ్ అవుతుంది.'],
        ['మీ డేటాబేస్‌కు చేరుతుంది', 'కనెక్షన్ రాగానే మార్పులు క్రమంగా మీ ప్రైవేట్ డేటాబేస్‌కు వెళ్తాయి. "అన్ని మార్పులు సేవ్ అయ్యాయి" అని నిర్ధారిస్తుంది.'],
        ['నగదు లెక్క తేల్చండి', 'ఖర్చులు, కొత్త లోన్లు, జీతాలు నమోదు చేయండి. చేతిలో నికర నగదు లెక్కించి వచ్చే ఆదివారానికి తీసుకెళ్తుంది.'],
        ['ప్రతి 4 నెలలకు ముగించండి', 'కాలాన్ని సమీక్షించి ముగించండి; దాని నివేదికలు శాశ్వతంగా భద్రం. తర్వాతి వారం నుండి స్క్రీన్ కొత్తగా మొదలవుతుంది.'],
      ],
    },
    faq: {
      eyebrow: 'ప్రశ్నలు',
      title: 'సాధారణ ప్రశ్నలు',
      items: [
        ['గ్రామంలో ఇంటర్నెట్ లేకపోతే ఏమవుతుంది?', 'వసూళ్లు కొనసాగించండి. ప్రతి నమోదు ఫోన్‌లో నిల్వ అయి, సిగ్నల్ రాగానే సరైన క్రమంలో ఆటోమేటిక్‌గా పంపబడుతుంది. ఇంకా ఎన్ని మార్పులు పంపాలో స్క్రీన్ చూపుతుంది.'],
        ['ఇద్దరు వసూలుదారులు ఒకే ఖాతాను ఒకేసారి వాడవచ్చా?', 'లేదు. ఒక ఖాతా ఒకేసారి ఒక పరికరంలోనే పనిచేస్తుంది, కాబట్టి నమోదులు ఒకదానిపై ఒకటి రాయబడవు. లాగౌట్ చేస్తే ఖాతా వెంటనే ఖాళీ అవుతుంది.'],
        ['ఫోన్ పోయినా, దొంగిలించబడినా?', 'మీ FinRoute అడ్మినిస్ట్రేటర్‌ను సెషన్ ముగించమని అడగండి. ఒక నిమిషంలో ఫోన్ లాగౌట్ అవుతుంది, ఇక మీ డేటాను చేరలేదు. తర్వాత పాస్‌వర్డ్ మార్చండి.'],
        ['పాత వారంలో పొరపాటు కనిపించింది. సరిచేయవచ్చా?', 'తెరిచి ఉన్న కాలంలో అయితే సెల్‌ను సవరించండి; పాత విలువ చరిత్రలో ఉంటుంది. ముగిసిన కాలంలో అయితే ప్రస్తుత వారంలో కారణంతో సవరణ జోడించండి. ఇది బాకీని నవీకరించి, తర్వాతి నివేదికలో కనిపిస్తుంది.'],
        ['రికార్డులు ఎంత కాలం ఉంచబడతాయి?', 'కాల నివేదికలు (PDF, స్ప్రెడ్‌షీట్, డేటా ఫైల్) శాశ్వతంగా ఉంటాయి. పూర్తి బ్యాకప్‌లు 30 రోజులు, ఏడాది పాటు నెలకు ఒకటి. మార్పుల చరిత్ర 2 సంవత్సరాలు.'],
        ['నా మొత్తం డేటాను తీసుకోవచ్చా?', 'అవును. "My data" ఒక్క క్లిక్‌లో పూర్తి లెడ్జర్‌ను డౌన్‌లోడ్ చేస్తుంది; Download PDF, Export CSV ద్వారా ప్రస్తుత కాలం నివేదికలు ఎప్పుడైనా పొందవచ్చు.'],
        ['ఇది తెలుగులో పనిచేస్తుందా?', 'అవును. కస్టమర్ పేర్లు, గ్రామాలు తెలుగులో రాయవచ్చు, యాప్‌ను తెలుగుకు మార్చవచ్చు, PDF, ఎక్సెల్ ఎగుమతుల్లో తెలుగు సరిగ్గా ఉంటుంది.'],
      ],
    },
    cta: {
      title: 'మీ రూట్లను కాగితం, స్ప్రెడ్‌షీట్ల నుండి మార్చడానికి సిద్ధమా?',
      sub: 'మీ ప్రైవేట్ డేటాబేస్ ఏర్పాటు కోసం FinRoute‌ను సంప్రదించండి, లేదా మీ వ్యాపారానికి ఇప్పటికే ఖాతా ఉంటే లాగిన్ అవ్వండి.',
      signIn: 'భాగస్వామి లాగిన్',
      whatsapp: 'WhatsApp లో సంప్రదించండి',
    },
    footer: { tagline: 'మైక్రోఫైనాన్స్ & వారపు రూట్ లెడ్జర్', login: 'భాగస్వామి లాగిన్', rights: 'సర్వ హక్కులు ప్రత్యేకించబడ్డాయి.' },
  },
};
