/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LanguageCode = "en" | "hi" | "te";

export interface UserProfile {
  userId: string;
  name: string;
  language: LanguageCode;
  scanCount: number;
  learningProgress?: number; // 0 to 100 percentage
  updatedAt?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface ScientificSchematicNode {
  id: string;
  label: string;
  x: number;
  y: number;
  description: string;
  colorHex?: string;
  shape: "circle" | "rect" | "ellipse" | "rhombus";
}

export interface ScientificSchematicConnection {
  from: string;
  to: string;
  label: string;
}

export interface ScientificSchematic {
  hasSchematic: boolean;
  title: string;
  description?: string;
  nodes: ScientificSchematicNode[];
  connections: ScientificSchematicConnection[];
}

export interface HistoryItem {
  id: string; // Document ID
  userId: string;
  topic: string;
  timestamp: string;
  summary: string;
  keyPoints: string[]; // Stored as Array or JSON
  formulas: string[];
  definitions: string[];
  diagramDescription?: string;
  flowchart?: string[];
  arModel?: string;
  imageUrl?: string; // base64 thumbnail of what was scanned
  quiz?: QuizQuestion[];
  scientificSchematic?: ScientificSchematic;
  hasDownloadedPdf?: boolean; // Track if the user generated a PDF
}

export interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

export interface ScanAnalysisResult {
  topic: string;
  easyDefinition?: string;
  ocrText: string;
  summaryShort: string;
  summaryMedium: string;
  summaryDetailed: string;
  keyPoints: string[];
  formulas: string[];
  definitions: string[];
  diagramDescription: string;
  flowchart: string[];
  arModel: string;
  narrationScript: string;
  quiz?: QuizQuestion[];
  scientificSchematic?: ScientificSchematic;
  _isMock?: boolean;
  _errorMessage?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
}

// Translations structure for multilingual context
export interface TranslationDictionary {
  appName: string;
  splashSlogan: string;
  continueBtn: string;
  loginTitle: string;
  usernameField: string;
  passwordField: string;
  loginBtn: string;
  signUpBtn: string;
  rememberMe: string;
  forgotPassword: string;
  logoutBtn: string;
  scanBtnLabel: string;
  historySearchPlaceholder: string;
  noHistoryMessage: string;
  darkMode: string;
  lightMode: string;
  profileTitle: string;
  scansStat: string;
  progressStat: string;
  backToDashboard: string;
  chatbotPlaceholder: string;
  chatbotHeader: string;
  quickQuizBtn: string;
  scanProcessTitle: string;
  scanProcessSlogan: string;
  resultShortTab: string;
  resultMedTab: string;
  resultDetailedTab: string;
  keyPointsTitle: string;
  formulasTitle: string;
  definitionsTitle: string;
  arViewerTitle: string;
  videoGuideTitle: string;
  refreshBtn: string;
  downloadPdfBtn: string;
  chatSpeechBtn: string;
  webcamNotAvailable: string;
  uploadScanLabel: string;
  selectManualSample: string;
  topicSearchPlaceholder: string;
  topicSearchBtn: string;
  topicSearchHint: string;
  easyDefinitionLabel: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    appName: "AR Study Companion",
    splashSlogan: "Study Companion",
    continueBtn: "Continue",
    loginTitle: "Log In",
    usernameField: "Username or Email",
    passwordField: "Password",
    loginBtn: "Log In",
    signUpBtn: "Sign Up / Register",
    rememberMe: "Remember Me",
    forgotPassword: "Forgot Password?",
    logoutBtn: "Log Out",
    scanBtnLabel: "SCAN TEXTBOOK PAGE",
    historySearchPlaceholder: "Search scan history...",
    noHistoryMessage: "No scanned or searched pages found. Use the Search Bar or Textbook Scan above to study your first page!",
    darkMode: "Dark Theme",
    lightMode: "Light Theme",
    profileTitle: "Student Profile",
    scansStat: "Total Scans",
    progressStat: "Study Path",
    backToDashboard: "Go Back",
    chatbotPlaceholder: "Ask a doubt about this topic...",
    chatbotHeader: "AI Study Tutor",
    quickQuizBtn: "Quick Quiz MCQ",
    scanProcessTitle: "Scanning Document",
    scanProcessSlogan: "AI Multimodal OCR & Topic Discovery is active. Please hold tight...",
    resultShortTab: "Quick Summary",
    resultMedTab: "Explanation",
    resultDetailedTab: "Deep Dive",
    keyPointsTitle: "Key Learning Points",
    formulasTitle: "Formulas & Equations",
    definitionsTitle: "Core Terminology Glossary",
    arViewerTitle: "Interactive 3D AR Model",
    videoGuideTitle: "AI Animated Narration",
    refreshBtn: "Regenerate Content",
    downloadPdfBtn: "Download PDF",
    chatSpeechBtn: "Voice",
    webcamNotAvailable: "Real-time camera feed cannot be customized in your browser workspace. Use sample textbooks or browse/upload a real photo below to test the active AI OCR!",
    uploadScanLabel: "Click or Drag Photo to Analyze",
    selectManualSample: "Or Select a Standard Premium Page to Test Interactive Features:",
    topicSearchPlaceholder: "No textbook? Enter any topic (e.g., Photosynthesis, Trigonometry, Civil War, Shakespeare)...",
    topicSearchBtn: "Study Topic",
    topicSearchHint: "Type any academic topic (Science, Math, Social Studies, English/Grammar) to instantly learn with AI",
    easyDefinitionLabel: "Easy Definition 💡"
  },
  hi: {
    appName: "एआर स्टडी कम्पेनियन",
    splashSlogan: "अध्ययन साथी",
    continueBtn: "आगे बढ़ें",
    loginTitle: "लॉग इन करें",
    usernameField: "यूज़रनेम या ईमेल",
    passwordField: "पासवर्ड",
    loginBtn: "लॉग इन",
    signUpBtn: "पंजीकरण / साइन अप",
    rememberMe: "मुझे याद रखें",
    forgotPassword: "पासवर्ड भूल गए?",
    logoutBtn: "लॉग आउट",
    scanBtnLabel: "पाठ्यपुस्तक पृष्ठ स्कैन करें",
    historySearchPlaceholder: "स्कैन इतिहास खोजें...",
    noHistoryMessage: "कोई स्कैन या खोजा गया विषय नहीं मिला। अध्ययन शुरू करने के लिए ऊपर खोजें या स्कैन करें!",
    darkMode: "डार्क थीम",
    lightMode: "लाइट थीम",
    profileTitle: "छात्र प्रोफ़ाइल",
    scansStat: "कुल स्कैन",
    progressStat: "अध्ययन मार्ग",
    backToDashboard: "वापस जाएँ",
    chatbotPlaceholder: "इस विषय के बारे में कोई संदेह पूछें...",
    chatbotHeader: "एआई अध्ययन शिक्षक",
    quickQuizBtn: "त्वरित प्रश्नोत्तरी MCQ",
    scanProcessTitle: "दस्तावेज़ स्कैन हो रहा है",
    scanProcessSlogan: "एआई मल्टीमॉडल ओसीआर और अवधारणा खोज सक्रिय है। कृपया प्रतीक्षा करें...",
    resultShortTab: "संक्षिप्त सारांश",
    resultMedTab: "विस्तृत व्याख्या",
    resultDetailedTab: "गहन अध्ययन",
    keyPointsTitle: "मुख्य शिक्षण बिंदु",
    formulasTitle: "सूत्र और समीकरण",
    definitionsTitle: "प्रमुख शब्दावली",
    arViewerTitle: "इंटरैक्टिव 3D एआर मॉडल",
    videoGuideTitle: "एआई एनिमेटेड वर्णन",
    refreshBtn: "सामग्री पुनः उत्पन्न करें",
    downloadPdfBtn: "पीडीएफ डाउनलोड करें",
    chatSpeechBtn: "आवाज",
    webcamNotAvailable: "इस ब्राउज़र में रीयल-टाइम कैमरा कार्य नहीं कर रहा। कृपया एआई ओसीआर परीक्षण करने के लिए नीचे नमूना फ़ाइलें चुनें या एक फोटो अपलोड करें!",
    uploadScanLabel: "विश्लेषण के लिए फोटो खींचें या अपलोड करें",
    selectManualSample: "या संवादात्मक सुविधाओं का परीक्षण करने के लिए एक मानक पाठ्यपुस्तक पृष्ठ चुनें:",
    topicSearchPlaceholder: "कोई पुस्तक नहीं है? कोई भी विषय टाइप करें (जैसे त्रिकोणमितीय, सिंधु घाटी सभ्यता, प्रकाश संश्लेषण, शेक्सपियर)...",
    topicSearchBtn: "अध्ययन शुरू करें",
    topicSearchHint: "3D एआर और एआई मॉड्यूल तुरंत उत्पन्न करने के लिए कोई भी विषय (विज्ञान, गणित, इतिहास, व्याकरण) टाइप करें",
    easyDefinitionLabel: "सरल परिभाषा 💡"
  },
  te: {
    appName: "ఏఆర్ స్టడీ కంపానియన్",
    splashSlogan: "అధ్యయన సహాయకుడు",
    continueBtn: "కొనసాగించు",
    loginTitle: "లాగిన్",
    usernameField: "వినియోగదారు పేరు లేదా ఈమెయిల్",
    passwordField: "పాసవర్డ్",
    loginBtn: "లాగిన్",
    signUpBtn: "రిజిస్టర్ / సైన్ అప్",
    rememberMe: "గుర్తుంచుకో",
    forgotPassword: "పాసవర్డ్ మర్చిపోయారా?",
    logoutBtn: "లాగ్ అవుట్",
    scanBtnLabel: "పుస్తక పేజీని స్కాన్ చేయండి",
    historySearchPlaceholder: "స్కాన్ చరిత్రను శోధించండి...",
    noHistoryMessage: "స్కాన్ చేసిన లేదా శోధించిన పేజీలు ఏవీ లేవు. అధ్యయనం ప్రారంభించడానికి పైన శోధించండి లేదా స్కాన్ చేయండి!",
    darkMode: "డార్క్ థీమ్",
    lightMode: "లైట్ థీమ్",
    profileTitle: "విద్యార్థి ప్రొఫైల్",
    scansStat: "మొత్తం స్కాన్లు",
    progressStat: "అభ్యాస ప్రగతి",
    backToDashboard: "వెనుకకు వెళ్ళు",
    chatbotPlaceholder: "ఈ అంశంపై మీ సందేహాన్ని అడగండి...",
    chatbotHeader: "AI స్టడీ ట్యూటర్",
    quickQuizBtn: "త్వరిత క్విజ్ MCQ",
    scanProcessTitle: "పత్రాన్ని స్కాన్ చేస్తోంది",
    scanProcessSlogan: "AI మల్టీమోడల్ OCR & అంశ ఆవిష్కరణ సక్రియంగా ఉంది. దయచేసి వేచి ఉండండి...",
    resultShortTab: "శీఘ్ర సారాంశం",
    resultMedTab: "వివరణ",
    resultDetailedTab: "లోదైన విశ్లేషణ",
    keyPointsTitle: "ముఖ్యమైన అభ్యాస పాయింట్లు",
    formulasTitle: "సూత్రాలు & సమీకరణాలు",
    definitionsTitle: "కీలక పదకోశం",
    arViewerTitle: "ఇంటరాక్టివ్ 3D ఏఆర్ మోడల్",
    videoGuideTitle: "AI యానిమేటెడ్ కథనం",
    refreshBtn: "కంటెంట్‌ని పునరుద్ధరించు",
    downloadPdfBtn: "PDF డౌన్‌లోడ్",
    chatSpeechBtn: "వాయిస్",
    webcamNotAvailable: "ఈ బ్రౌజర్‌లో రియల్ టైమ్ కెమెరా సరిగా పని చేయదు. AI OCR ని పరీక్షించడానికి క్రింది నమూనా పుస్తకాలు లేదా ఫోటోను అప్‌లోడ్ చేయండి!",
    uploadScanLabel: "విశ్లేషణ కోసం ఫోటోను ఎంచుకోండి లేదా అప్‌లోడ్ చేయండి",
    selectManualSample: "లేదా ఇంటరాక్టివ్ ఫీచర్లను పరీక్షించడానికి ఒక ప్రామాణిక విద్య ప్రొఫైల్‌ని ఎంచుకోండి:",
    topicSearchPlaceholder: "టెక్స్ట్ బుక్ లేదా పుస్తకం లేదా? ఏదైనా అంశం టైప్ చేయండి (ఉదా. కిరణజన్య సంయోగక్రియ, త్రికోణమితి, శివాజీ చరిత్ర)...",
    topicSearchBtn: "టాపిక్ శోధించండి",
    topicSearchHint: "3D ఏఆర్ మరియు AI మోడల్ వివరణల కోసం ఏదైనా అధ్యయన అంశాన్ని (సైన్స్, మ్యాథ్స్, సోషల్, ఇంగ్లీష్) టైప్ చేయండి",
    easyDefinitionLabel: "సులభమైన నిర్వచనం 💡"
  }
};
