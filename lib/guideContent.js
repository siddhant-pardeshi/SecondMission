// GUIDE CONTENT — the Mission Guide may only describe REAL features of the
// running app. Tour targets are real selectors verified against the DOM
// (page + CommandCenter). Nothing here invents routes, pricing, or abilities.
// Answers are short, plain-language, and localized EN / HI / MR.

export const STARTERS = [
  { id: "tour", en: "Give me a quick tour", hi: "मुझे एक छोटा टूर दिखाओ", mr: "मला छोटा टूर दाखवा" },
  { id: "first", en: "What should I do first?", hi: "पहले मुझे क्या करना चाहिए?", mr: "पहिले मी काय करावे?" },
  { id: "guard", en: "What is Privacy Guard?", hi: "प्राइवेसी गार्ड क्या है?", mr: "प्रायव्हसी गार्ड काय आहे?" },
  { id: "write", en: "Help me write my record", hi: "मेरा रिकॉर्ड लिखने में मदद करो", mr: "माझे रेकॉर्ड लिहायला मदत करा" },
  { id: "example", en: "Use a safe example", hi: "एक सुरक्षित उदाहरण दिखाओ", mr: "एक सुरक्षित उदाहरण दाखवा" },
  { id: "results", en: "Explain my results", hi: "मेरे नतीजे समझाओ", mr: "माझे निकाल समजावा" },
  { id: "next", en: "Show me the next step", hi: "अगला कदम बताओ", mr: "पुढचे पाऊल सांग" },
  { id: "export", en: "Where can I export my resume?", hi: "रिज़्यूमे कहाँ से एक्सपोर्ट होगा?", mr: "रिझ्यूमे कुठून एक्सपोर्ट होईल?" },
];

const A = {
  first: {
    en: "Start simple: **type or speak a high-level description** of your service in the big box — role, years, what you managed or led. Never enter classified, unit, deployment or movement details. Then press **Translate my service into civilian strengths**.",
    hi: "आसान शुरुआत: बड़े बॉक्स में **अपनी सेवा का संक्षिप्त विवरण** लिखें या बोलें — भूमिका, वर्ष, आपने क्या संभाला। क्लासिफाइड, यूनिट, डिप्लॉयमेंट या मूवमेंट जानकारी कभी न डालें। फिर **Translate** दबाएँ।",
    mr: "सोपी सुरुवात: मोठ्या बॉक्समध्ये **तुमच्या सेवेचे संक्षिप्त वर्णन** लिहा किंवा बोला — भूमिका, वर्षे, तुम्ही काय सांभाळले. क्लासिफाइड, युनिट, डिप्लॉयमेंट किंवा हालचालीची माहिती कधीही टाकू नका. मग **Translate** दाबा.",
  },
  guard: {
    en: "**Privacy Guard** is a first-pass screen, not a guarantee. As you type it reduces obvious sensitive details — operation names, unit numbers, serials, movement details — replacing them with █ blocks on this device, by category. Screening is processing, and it can miss things — so review the reduced draft, and the safest option is to avoid sensitive details entirely.",
    hi: "**प्राइवेसी गार्ड** पहली-पास स्क्रीन है, गारंटी नहीं। टाइप करते समय वह स्पष्ट संवेदनशील विवरण — ऑपरेशन नाम, यूनिट नंबर, सीरियल, मूवमेंट डिटेल — इसी डिवाइस पर █ ब्लॉक से बदल देता है, श्रेणी-वार। स्क्रीनिंग प्रोसेसिंग है और चूक सकती है — घटा हुा ड्राफ्ट ज़रूर पढ़ें, और सबसे सुरक्षित है कि संवेदनशील जानकारी डालें ही नहीं।",
    mr: "**प्रायव्हसी गार्ड** हा पहिला-टप्पा स्क्रीन आहे, हमी नाही. टाइप करताना तो स्पष्ट संवेदनशील माहिती — ऑपरेशन नावे, युनिट नंबर, सीरियल, हालचालीचे तपशील — याच डिव्हाइसवर █ ब्लॉकनी बदलतो, प्रकारनिहाय. स्क्रीनिंग म्हणजे प्रोसेसिंग, आणि ती चुकू शकते — घटलेला मसुदा नक्की वाचा, आणि सर्वात सुरक्षित म्हणजे संवेदनशील माहिती टाकूच नका.",
  },
  write: {
    en: "Write it like you'd tell a friend: **role + years + what you handled**. Example: “Served 12 years in supply. Managed depot inventory, led a team of 9, trained recruits.” Numbers help — team size, years, equipment categories. Don't include unit numbers, operation names or movement details — the tool never needs them.",
    hi: "ऐसे लिखें जैसे दोस्त को बताते: **भूमिका + वर्ष + आपने क्या संभाला**। जैसे: “12 साल सप्लाई में। गोदाम का सामान मैनेज किया, 9 की टीम लीड की।” संख्याएँ मदद करती हैं — टीम, वर्ष, उपकरण श्रेणियाँ। यूनिट नंबर, ऑपरेशन नाम या मूवमेंट डिटेल न लिखें — टूल को उनकी ज़रूरत नहीं है।",
    mr: "मित्राला सांगता तसे लिहा: **भूमिका + वर्षे + तुम्ही काय सांभाळले**. उदा: “12 वर्षे सप्लायमध्ये. गोदामचा सामान सांभाळला, 9 ची टीम लीड केली.” आकडे उपयुक्त — टीम, वर्षे, उपकरण प्रकार. युनिट नंबर, ऑपरेशन नावे किंवा हालचालीचे तपशील लिहू नका — साधनाला त्यांची गरज नाही.",
  },
  example: {
    en: "Tap any **example card** below the input box to prefill it. The **safety demo** uses obviously fictional details (clearly labelled) so you can watch the warning catch them — nothing in it is real.",
    hi: "इनपुट बॉक्स के नीचे कोई भी **उदाहरण कार्ड** दबाएँ — बॉक्स भर जाएगा। **सेफ्टी डेमो** स्पष्ट रूप से काल्पनिक विवरण (लेबल सहित) रखता है — लोड करें और देखें कि चेतावनी उन्हें पकड़ती है। इसमें कुछ भी असली नहीं है।",
    mr: "इनपुट बॉक्सखालील कोणतेही **उदाहरण कार्ड** दाबा — बॉक्स भरेल. **सेफ्टी डेमो** स्पष्टपणे काल्पनिक माहिती (लेबलसह) वापरतो — लोड करा आणि चेतावणी ती पकडताना पहा. त्यात काहीही खरे नाही.",
  },
  results: {
    en: "After translating you get the **Command Center**: a printable **Skill Passport**, a **Strength Constellation** (your six civilian domains), **recruiter-ready resume bullets**, a **30/60/90 campaign**, **example pathways** (sample data with links to official sources — verify there), and a **Human Handoff** briefing you can export.",
    hi: "अनुवाद के बाद **Command Center** मिलता है: प्रिंट करने योग्य **Skill Passport**, **Strength Constellation** (आपके 6 सिविल डोमेन), **रिक्रूटर-रेडी रिज़्यूमे बुलेट्स**, **30/60/90 कैंपेन**, **उदाहरण मार्ग** (सैंपल डेटा, आधिकारिक स्रोतों के लिंक — वहीं जाँचें), और एक्सपोर्ट करने योग्य **Human Handoff** ब्रीफिंग।",
    mr: "अनुवादानंतर **Command Center** मिळते: प्रिंट करण्ययोग्य **Skill Passport**, **Strength Constellation** (तुमचे 6 सिव्हिल डोमेन), **रिक्रूटर-रेडी रिझ्यूमे बुलेट्स**, **30/60/90 कॅम्पेन**, **उदाहरण मार्ग** (सॅम्पल डेटा, अधिकृत स्रोतांचे दुवे — तिथेच तपासा), आणि एक्सपोर्ट करता येणारे **Human Handoff** ब्रीफिंग.",
  },
  next: {
    en: "Next step depends on where you are: **no translation yet** → write or load a safe record and press Translate. **Already translated** → open the **Transition campaign** section and tick one box today, then try a **Mission Guide** coaching action (mock interview is a great start).",
    hi: "अगला कदम इस बात पर है: **अनुवाद नहीं हुआ** → सुरक्षित रिकॉर्ड लिखें/लोड करें और Translate दबाएँ। **हो गया** → **Transition campaign** खोलें और आज एक बॉक्स टिक करें, फिर **Mission Guide** की कोई कोचिंग एक्शन आज़माएँ (mock interview सबसे अच्छी शुरुआत है)।",
    mr: "पुढचे पाऊल अवस्थेवर अवलंबून: **अनुवाद झाला नाही** → सुरक्षित रेकॉर्ड लिहा/लोड करा आणि Translate दाबा. **झाला** → **Transition campaign** उघडा आणि आज एक बॉक्स टिक करा, मग **Mission Guide** ची एक कोचिंग कृती करा (mock interview उत्तम सुरुवात).",
  },
  export: {
    en: "In the results view, the **Command Center** has the export actions: **Copy & download resume (.md)** right under the recruiter-ready bullets, **Print one-pager** for the passport, and **Copy briefing / Download .txt** in the Human Handoff section. Everything is generated locally — you own what you share.",
    hi: "नतीजों में **Command Center** में एक्सपोर्ट एक्शन हैं: रिक्रूटर-रेडी बुलेट्स के नीचे **Copy & download resume (.md)**, पासपोर्ट के लिए **Print one-pager**, और Human Handoff सेक्शन में **Copy briefing / Download .txt**। सब कुछ लोकली बनता है — जो साझा करना है, वह आपका निर्णय है।",
    mr: "निकालांमध्ये **Command Center** मध्ये एक्सपोर्ट कृती आहेत: रिक्रूटर-रेडी बुलेट्सखाली **Copy & download resume (.md)**, पासपोर्टसाठी **Print one-pager**, आणि Human Handoff विभागात **Copy briefing / Download .txt**. सर्व लोकली तयार होते — काय शेअर करायचे ते तुमचा निर्णय.",
  },
};

export function guideAnswer(id, lang = "en") {
  const a = A[id];
  if (!a) return null;
  return a[lang] || a.en;
}

export function starterLabel(s, lang = "en") {
  return s[lang] || s.en;
}

/* ---------- guided tour — real selectors only ---------- */
// Each step names a real element. TourLayer skips any step whose target is
// missing from the current view, and never clicks anything for the user.
export const TOUR_STEPS = [
  {
    view: "input",
    target: ".hero-title",
    title: { en: "Welcome to SecondMission", hi: "सेकंडमिशन में स्वागत है", mr: "सेकंडमिशनवर स्वागत आहे" },
    body: {
      en: "This tool turns a military service record into civilian career material. Everything below is private — screening happens on your device first.",
      hi: "यह टूल एक सैन्य सेवा रिकॉर्ड को सिविलियन करियर सामग्री में बदलता है। सब कुछ निजी है — जाँच पहले आपके डिवाइस पर होती है।",
      mr: "हे साधन सैन्य सेवा रेकॉर्ड सिव्हिलियन करिअर साहित्यात बदलते. सर्व खाजगी आहे — तपासणी आधी तुमच्या डिव्हाइसवर होते.",
    },
  },
  {
    view: "input",
    target: ".intake-head",
    title: { en: "Pick your language", hi: "अपनी भाषा चुनें", mr: "तुमची भाषा निवडा" },
    body: {
      en: "English, Hindi or Marathi — the translation and your profile come out in the language you pick. Job titles stay in English for recruiters.",
      hi: "English, हिंदी या मराठी — अनुवाद और प्रोफ़ाइल आपकी चुनी भाषा में आएँगे। नौकरी के खिताब रिक्रूटर के लिए English में रहते हैं।",
      mr: "English, हिंदी किंवा मराठी — अनुवाद आणि प्रोफाइल तुमच्या निवडलेल्या भाषेत येतील. नोकरीची नावे रिक्रूटरसाठी English मध्ये राहतील.",
    },
  },
  {
    view: "input",
    target: "#svc-input",
    title: { en: "Tell your service story", hi: "अपनी सेवा की कहानी लिखें", mr: "तुमच्या सेवेची गोष्ट सांगा" },
    body: {
      en: "Type or speak your record here: role, years, what you managed, led, maintained or trained. Plain sentences are perfect.",
      hi: "यहाँ अपना रिकॉर्ड लिखें या बोलें: भूमिका, वर्ष, आपने क्या संभाला, लीड किया, मेंटेन किया। साधे वाक्य काफी हैं।",
      mr: "येथे तुमचे रेकॉर्ड लिहा किंवा बोला: भूमिका, वर्षे, तुम्ही काय सांभाळले, लीड केले. साधी वाक्ये पुरेशी आहेत.",
    },
  },
  {
    view: "input",
    target: ".mic",
    title: { en: "Speak instead of typing", hi: "टाइप करने की जगह बोलें", mr: "टाइप ऐवजी बोला" },
    body: {
      en: "The microphone records your service record by voice (Chrome/Edge). Typing is always available and is the most private option.",
      hi: "माइक आपका रिकॉर्ड आवाज़ से लेता है (Chrome/Edge)। टाइपिंग हमेशा उपलब्ध है और सबसे निजी विकल्प है।",
      mr: "मायक्रोफोन तुमचे रेकॉर्ड आवाजाने घेते (Chrome/Edge). टाइपिंग नेहमी उपलब्ध आहे आणि सर्वात खाजगी पर्याय आहे.",
    },
  },
  {
    view: "input",
    target: ".safe-warning",
    title: { en: "The safety boundary", hi: "सुरक्षा सीमा", mr: "सुरक्षा सीमा" },
    body: {
      en: "Never enter classified, unit, deployment, movement or operational details. High-level descriptions only — that is all the tool needs, and it is the safest choice.",
      hi: "क्लासिफाइड, यूनिट, डिप्लॉयमेंट, मूवमेंट या ऑपरेशनल जानकारी कभी न डालें। केवल संक्षिप्त विवरण — टूल को बस इतना ही चाहिए, और यही सबसे सुरक्षित है।",
      mr: "क्लासिफाइड, युनिट, डिप्लॉयमेंट, हालचाल किंवा ऑपरेशनल माहिती कधीही टाकू नका. फक्त संक्षिप्त वर्णन — साधनाला इतकेच लागते, आणि तेच सर्वात सुरक्षित.",
    },
  },
  {
    view: "input",
    target: ".privacy-note",
    title: { en: "First-pass screen — with limits", hi: "पहली-पास स्क्रीन — सीमाओं के साथ", mr: "पहिला-टप्पा स्क्रीन — मर्यादांसह" },
    body: {
      en: "As you type, obvious sensitive details are reduced to █ blocks on this device, by category. Screening is processing and it cannot guarantee safety — treat it as a helpful first pass, not protection.",
      hi: "टाइप करते समय स्पष्ट संवेदनशील विवरण इसी डिवाइस पर श्रेणी-वार █ ब्लॉक से बदले जाते हैं। स्क्रीनिंग प्रोसेसिंग है और सुरक्षा की गारंटी नहीं — इसे एक मददगार पहली-पास समझें, सुरक्षा नहीं।",
      mr: "टाइप करताना स्पष्ट संवेदनशील माहिती याच डिव्हाइसवर प्रकारनिहाय █ ब्लॉकनी बदलली जाते. स्क्रीनिंग म्हणजे प्रोसेसिंग, आणि सुरक्षेची हमी नाही — याला मदतगार पहिला टप्पा समजा, संरक्षण नाही.",
    },
  },
  {
    view: "input",
    target: ".examples",
    title: { en: "Try a safe example", hi: "एक सुरक्षित उदाहरण आज़माएँ", mr: "सुरक्षित उदाहरण पहा" },
    body: {
      en: "Tap a card to prefill the box. The safety demo uses obviously fictional details — nothing in it is real.",
      hi: "कोई कार्ड दबाएँ — बॉक्स भर जाएगा। सेफ्टी डेमो में स्पष्ट रूप से काल्पनिक विवरण हैं — कुछ भी असली नहीं।",
      mr: "कार्ड दाबा — बॉक्स भरेल. सेफ्टी डेमोमध्ये स्पष्टपणे काल्पनिक माहिती आहे — काहीही खरे नाही.",
    },
  },
  {
    view: "input",
    target: ".btn-primary",
    title: { en: "Translate when ready", hi: "तैयार होने पर Translate दबाएँ", mr: "तयार असताना Translate दाबा" },
    body: {
      en: "One press turns your record into civilian competencies, resume bullets and matched roles. You'll review everything before sharing.",
      hi: "एक दबाते ही आपका रिकॉर्ड सिविलियन कॉम्पिटेंसी, रिज़्यूमे बुलेट्स और मैच किए रोल में बदल जाता है। शेयर करने से पहले सब कुछ आप समीक्षा करते हैं।",
      mr: "एका दाबाने तुमचे रेकॉर्ड सिव्हिलियन क्षमता, रिझ्यूमे बुलेट्स आणि जुळलेल्या भूमिकांमध्ये बदलते. शेअर करण्यापूर्वी सर्व तुम्ही तपासता.",
    },
  },
  {
    view: "result",
    target: "#cc-id",
    title: { en: "Your Skill Passport", hi: "आपका स्किल पासपोर्ट", mr: "तुमचा स्किल पासपोर्ट" },
    body: {
      en: "A printable civilian credential built from your sanitized record — take it to your ESM/DGR cell or a recruiter.",
      hi: "आपके सैनिटाइज़्ड रिकॉर्ड से बना प्रिंट करने योग्य सिविलियन क्रेडेंशियल — ESM/DGR सेल या रिक्रूटर को दिखाएँ।",
      mr: "तुमच्या सुरक्षित रेकॉर्डवरून तयार झालेले प्रिंट करण्ययोग्य सिव्हिलियन क्रेडेन्शियल — ESM/DGR सेल किंवा रिक्रूटरला दाखवा.",
    },
  },
  {
    view: "result",
    target: "#cc-st",
    title: { en: "Strength Constellation", hi: "स्ट्रेंथ कॉन्स्टेलेशन", mr: "स्ट्रेंथ कॉन्स्टेलेशन" },
    body: {
      en: "Six civilian domains drawn from your service signal. Tap any node or chip to see what it means in recruiter language.",
      hi: "आपकी सेवा से बने 6 सिविल डोमेन। किसी भी नोड पर टैप करें — रिक्रूटर भाषा में उसका मतलब दिखेगा।",
      mr: "तुमच्या सेवेवरून तयार झालेले 6 सिव्हिल डोमेन. कोणताही नोड दाबा — रिक्रूटर भाषेत त्याचा अर्थ दिसेल.",
    },
  },
  {
    view: "result",
    target: "#cc-ev",
    title: { en: "Recruiter-ready evidence", hi: "रिक्रूटर-रेडी सबूत", mr: "रिक्रूटर-रेडी पुरावा" },
    body: {
      en: "Your real record in civilian language: achievement bullets with copy/download, and transparent role fits with percentages.",
      hi: "आपका असली रिकॉर्ड सिविलियन भाषा में: कॉपी/डाउनलोड वाले बुलेट्स, और पारदर्शी रोल-फिट प्रतिशत।",
      mr: "तुमचा खरा रेकॉर्ड सिव्हिलियन भाषेत: कॉपी/डाउनलोड बुलेट्स, आणि पारदर्शी भूमिका-फिट टक्केवारी.",
    },
  },
  {
    view: "result",
    target: "#cc-cp",
    title: { en: "The 30/60/90 campaign", hi: "30/60/90 कैंपेन", mr: "30/60/90 कॅम्पेन" },
    body: {
      en: "A three-phase plan: clarify the narrative, close gaps, make verified connections. Progress stays in this session only — nothing is stored.",
      hi: "तीन-चरणीय योजना: कहानी साफ़ करें, कमियाँ पूरी करें, सत्यापित संपर्क बनाएँ। प्रगति केवल इसी सेशन में रहती है — कुछ भी स्टोर नहीं होता।",
      mr: "तीन-टप्प्यांचा नकाशा: कथा स्पष्ट करा, तोटे भरा, पडताळलेले संपर्क करा. प्रगती फक्त या सेशनमध्ये — काहीही साठवले जात नाही.",
    },
  },
  {
    view: "result",
    target: "#cc-op",
    title: { en: "Example pathways", hi: "उदाहरण मार्ग", mr: "उदाहरण मार्ग" },
    body: {
      en: "Sample lanes pointing at real public programs, each with a link to its official source. Matching signals only — always verify on the official site before applying.",
      hi: "असली सार्वजनिक कार्यक्रमों की ओर इशारा करते सैंपल लेन, हर एक के आधिकारिक स्रोत का लिंक। केवल मैचिंग सिग्नल — अप्लाई से पहले आधिकारिक साइट पर जाँचें।",
      mr: "खऱ्या सार्वजनिक कार्यक्रमांकडे असलेले सॅम्पल लेन, प्रत्येकी अधिकृत स्रोताच्या दुव्यासह. फक्त मॅचिंग सिग्नल — अर्ज करण्यापूर्वी अधिकृत साइटवर तपासा.",
    },
  },
  {
    view: "result",
    target: "#cc-ho",
    title: { en: "Human Handoff", hi: "ह्यूमन हैंडऑफ", mr: "ह्यूमन हँडऑफ" },
    body: {
      en: "Export a clean briefing for a mentor, counsellor or family member. You own what is shared — nothing is uploaded.",
      hi: "मेंटर, काउंसलर या परिवार के लिए साफ़ ब्रीफिंग एक्सपोर्ट करें। जो साझा करना है वह आपका निर्णय है — कुछ भी अपलोड नहीं होता।",
      mr: "मेंटर, कौन्सेलर किंवा कुटुंबासाठी स्वच्छ ब्रीफिंग एक्सपोर्ट करा. काय शेअर करायचे ते तुमचे — काहीही अपलोड होत नाही.",
    },
  },
];
