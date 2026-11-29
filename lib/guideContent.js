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
    en: "Start simple: **type or speak your service record** in the big box on this page — role, years, what you managed or led. Then press **Translate my service into civilian strengths**. The Privacy Guard screens your words first, automatically.",
    hi: "आसान शुरुआत: इस पेज के बड़े बॉक्स में **अपनी सेवा का रिकॉर्ड लिखें या बोलें** — भूमिका, वर्ष, आपने क्या संभाला। फिर **Translate** दबाएँ। प्राइवेसी गार्ड पहले आपके शब्दों की जाँच करता है, अपने आप।",
    mr: "सोपी सुरुवात: या पानावरच्या मोठ्या बॉक्समध्ये **तुमचे सेवा रेकॉर्ड लिहा किंवा बोला** — भूमिका, वर्षे, तुम्ही काय सांभाळले. मग **Translate** दाबा. प्रायव्हसी गार्ड आधी तुमचे शब्द तपासतो, आपोआप.",
  },
  guard: {
    en: "**Privacy Guard** is your safety net. Before anything leaves your device, it finds sensitive details — operation names, unit numbers, serials, movement details — and replaces them with █ blocks. You see exactly what was redacted, by category. The AI only ever receives the sanitized version.",
    hi: "**प्राइवेसी गार्ड** आपका सुरक्षा कवच है। आपके डिवाइस से कुछ भी जाने से पहले वह संवेदनशील विवरण ढूँढकर █ ब्लॉक से बदल देता है — ऑपरेशन नाम, यूनिट नंबर, सीरियल, मूवमेंट डिटेल। आपको हर श्रेणी दिखती है। AI को केवल सैनिटाइज़्ड टेक्स्ट मिलता है।",
    mr: "**प्रायव्हसी गार्ड** म्हणजे तुमचे सुरक्षा कवच. तुमच्या डिव्हाइसवरून काही जाण्यापूर्वी तो संवेदनशील माहिती शोधून █ ब्लॉकनी बदलतो — ऑपरेशन नावे, युनिट नंबर, सीरियल, हालचालीचे तपशील. प्रत्येक प्रकार तुम्हाला दिसतो. AI ला फक्त सुरक्षित मजकूर मिळतो.",
  },
  write: {
    en: "Write it like you'd tell a friend: **role + years + what you handled**. Example: “Served 12 years as Havildar in supply. Managed depot inventory, led a team of 9, trained recruits.” Numbers help — team size, years, equipment. Don't include unit numbers or operation names; the Guard protects you, but less sensitive input is even better.",
    hi: "ऐसे लिखें जैसे दोस्त को बताते: **भूमिका + वर्ष + आपने क्या संभाला**। जैसे: “सेना में 12 साल हवलदार, गोदाम का सामान मैनेज किया, 9 की टीम लीड की।” संख्याएँ मदद करती हैं — टीम, वर्ष, उपकरण। यूनिट नंबर या ऑपरेशन नाम न लिखें — कम संवेदनशील जानकारी हमेशा बेहतर।",
    mr: "मित्राला सांगता तसे लिहा: **भूमिका + वर्षे + तुम्ही काय सांभाळले**. उदा: “सेनेत 12 वर्षे हवलदार, गोदामचा सामान सांभाळला, 9 ची टीम लीड केली.” आकडे उपयुक्त — टीम, वर्षे, उपकरण. युनिट नंबर किंवा ऑपरेशन नावे लिहू नका — कमी संवेदनशील माहिती नेहमी चांगली.",
  },
  example: {
    en: "Tap any **example card** below the input box to prefill it. The **second one** deliberately contains sensitive details — load it and watch the Privacy Guard redact them live. That's the safest way to see the system work before using your own record.",
    hi: "इनपुट बॉक्स के नीचे कोई भी **उदाहरण कार्ड** दबाएँ — वह बॉक्स भर देगा। **दूसरा** जान-बूझकर संवेदनशील विवरण रखता है — लोड करें और देखें कि प्राइवेसी गार्ड उन्हें लाइव काटता है। अपना रिकॉर्ड देने से पहले सिस्टम समझने का सबसे सुरक्षित तरीका।",
    mr: "इनपुट बॉक्सखालील कोणतेही **उदाहरण कार्ड** दाबा — बॉक्स भरले जाईल. **दुसऱ्यात** मुद्दाम संवेदनशील माहिती आहे — लोड करा आणि प्रायव्हसी गार्ड ती लाइव कापताना पहा. स्वतःचे रेकॉर्ड देण्यापूर्वी सिस्टम समजून घेण्याचा सर्वात सुरक्षित मार्ग.",
  },
  results: {
    en: "After translating you get the **Command Center**: a printable **Skill Passport**, a **Strength Constellation** (your six civilian domains), **recruiter-ready resume bullets**, an honest **30/60/90 campaign**, sample **opportunity lanes** (always labelled — verify before applying), and a **Human Handoff** briefing you can export.",
    hi: "अनुवाद के बाद **Command Center** मिलता है: प्रिंट करने योग्य **Skill Passport**, **Strength Constellation** (आपके 6 सिविल डोमेन), **रिक्रूटर-रेडी रिज़्यूमे बुलेट्स**, ईमानदार **30/60/90 कैंपेन**, सैंपल **ऑपोर्च्युनिटी लेन** (हमेशा लेबल लगा है — अप्लाई से पहले जाँचें), और एक्सपोर्ट करने योग्य **Human Handoff** ब्रीफिंग।",
    mr: "अनुवादानंतर **Command Center** मिळते: प्रिंट करण्ययोग्य **Skill Passport**, **Strength Constellation** (तुमचे 6 सिव्हिल डोमेन), **रिक्रूटर-रेडी रिझ्यूमे बुलेट्स**, प्रामाणिक **30/60/90 कॅम्पेन**, सॅम्पल **ऑपॉर्च्युनिटी लेन** (नेहमी लेबल केलेले — अर्ज करण्यापूर्वी तपासा), आणि एक्सपोर्ट करता येणारे **Human Handoff** ब्रीफिंग.",
  },
  next: {
    en: "Next step depends on where you are: **no translation yet** → write or load a record and press Translate. **Already translated** → open the **Transition campaign** section and tick one box today, then try a **Mission Control** coaching action (mock interview is a great start).",
    hi: "अगला कदम इस बात पर है: **अनुवाद नहीं हुआ** → रिकॉर्ड लिखें/लोड करें और Translate दबाएँ। **हो गया** → **Transition campaign** खोलें और आज एक बॉक्स टिक करें, फिर **Mission Control** की कोई कोचिंग एक्शन आज़माएँ (mock interview सबसे अच्छी शुरुआत है)।",
    mr: "पुढचे पाऊल अवस्थेवर अवलंबून: **अनुवाद झाला नाही** → रेकॉर्ड लिहा/लोड करा आणि Translate दाबा. **झाला** → **Transition campaign** उघडा आणि आज एक बॉक्स टिक करा, मग **Mission Control** ची एक कोचिंग कृती करा (mock interview उत्तम सुरुवात).",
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
    target: ".privacy-note",
    title: { en: "Privacy Guard screens first", hi: "प्राइवेसी गार्ड पहले जाँच करता है", mr: "प्रायव्हसी गार्ड आधी तपासतो" },
    body: {
      en: "Before anything is sent, sensitive details — operation names, unit numbers, serials — are replaced with █ blocks on this device. You always see what was protected.",
      hi: "कुछ भी भेजने से पहले संवेदनशील विवरण — ऑपरेशन नाम, यूनिट नंबर, सीरियल — इसी डिवाइस पर █ ब्लॉक से बदल दिए जाते हैं। क्या सुरक्षित हुआ, यह आप हमेशा देखते हैं।",
      mr: "काहीही पाठवण्यापूर्वी संवेदनशील माहिती — ऑपरेशन नावे, युनिट नंबर, सीरियल — याच डिव्हाइसवर █ ब्लॉकनी बदलली जाते. काय सुरक्षित झाले ते तुम्ही नेहमी पहा.",
    },
  },
  {
    view: "input",
    target: ".examples",
    title: { en: "Try a safe example", hi: "एक सुरक्षित उदाहरण आज़माएँ", mr: "सुरक्षित उदाहरण पहा" },
    body: {
      en: "Tap a card to prefill the box. Example 2 deliberately includes sensitive details so you can watch the Privacy Guard redact them live.",
      hi: "कोई कार्ड दबाएँ — बॉक्स भर जाएगा। उदाहरण 2 में जान-बूझकर संवेदनशील विवरण हैं, ताकि आप गार्ड को लाइव काम करते देख सकें।",
      mr: "कार्ड दाबा — बॉक्स भरेल. उदाहरण 2 मध्ये मुद्दाम संवेदनशील माहिती आहे, म्हणून गार्ड लाइव काम करताना पाहू शकता.",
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
    title: { en: "Opportunity War Room", hi: "ऑपोर्च्युनिटी वॉर रूम", mr: "ऑपॉर्च्युनिटी वॉर रूम" },
    body: {
      en: "Every lane is labelled 'Sample data' — real programs to verify, never fake availability. Always confirm on the official source before applying.",
      hi: "हर लेन पर 'Sample data' लिखा है — सत्यापित करने योग्य असली प्रोग्राम, कभी झूठी उपलब्धता नहीं। अप्लाई से पहले आधिकारिक स्रोत से पुष्टि करें।",
      mr: "प्रत्येक लेनवर 'Sample data' लिहिले आहे — पडताळायचे खरे कार्यक्रम, कधीही खोटी उपलब्धता नाही. अर्ज करण्यापूर्वी अधिकृत स्रोतावर खात्री करा.",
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

// Where the tank parks its gentle check-in line — real copy, neutral tone.
export const TANK_MESSAGE = "Need a hand finding your next mission?";
