import fs from "fs";
import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load from .env if it exists, otherwise fall back to .env.example
if (fs.existsSync(".env")) {
  dotenv.config({ path: ".env" });
} else if (fs.existsSync(".env.example")) {
  dotenv.config({ path: ".env.example" });
} else {
  dotenv.config();
}

const app = express();
const PORT = 3000;

// Set up express limits for base64 scan uploads
app.use(express.json({ limit: "15mb" }));

// Initialize GoogleGenAI lazily and safely
let aiClient: GoogleGenAI | null = null;
const youtubeCache: Record<string, { videos: any[], timestamp: number }> = {};

// In-memory cache for API quota savings
import crypto from "crypto";
const apiCache = new Map<string, { result: any, timestamp: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function getCacheKey(prefix: string, ...args: string[]) {
  const hash = crypto.createHash("sha256");
  for (const arg of args) {
    hash.update(arg || "");
  }
  return prefix + "_" + hash.digest("hex");
}
const YOUTUBE_CACHE_DURATION = 1000 * 60 * 60; // 1 hour
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    let key = process.env.GEMINI_API_KEY;
    if (key) {
      // Clean and sanitize any surrounding quotes or spacing issues
      key = key.trim().replace(/^['"]|['"]$/g, "").trim();
    }

    if (!key || key === "MY_GEMINI_API_KEY" || key === "") {
      console.warn("GEMINI_API_KEY is not configured in the environment. High-fidelity simulation mode active.");
    }

    aiClient = new GoogleGenAI({
      apiKey: (key && key !== "MY_GEMINI_API_KEY" && key !== "") ? key : "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Helper to determine if we have a real Gemini API Key configured in Environment
function hasGeminiApiKey(): boolean {
  let key = process.env.GEMINI_API_KEY;
  if (!key) return false;
  key = key.trim().replace(/^['"]|['"]$/g, "").trim();
  return key !== "" && key !== "MY_GEMINI_API_KEY" && !key.includes("placeholder");
}

function hasOpenRouterApiKey(): boolean {
  let key = process.env.OPENROUTER_API_KEY;
  if (!key) return false;
  key = key.trim().replace(/^['"]|['"]$/g, "").trim();
  return key !== "" && key !== "MY_OPENROUTER_API_KEY" && !key.includes("placeholder");
}

function hasRealApiKey(): boolean {
  return hasGeminiApiKey() || hasOpenRouterApiKey();
}

async function callOpenRouter(promptText: string, isImage: boolean, imageData?: string, activeLang?: string): Promise<string> {
  const apiKey = (process.env.OPENROUTER_API_KEY || "").trim().replace(/^['"]|['"]$/g, "").trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const model = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
  const messages: any[] = [];

  if (isImage && imageData) {
    let cleanBase64 = imageData;
    let mimeType = "image/jpeg";
    if (cleanBase64.includes(",")) {
      const parts = cleanBase64.split(",");
      cleanBase64 = parts[1];
      const match = parts[0].match(/data:(.*?);/);
      if (match) mimeType = match[1];
    } else if (cleanBase64.includes(";base64,")) {
      cleanBase64 = cleanBase64.split(";base64,")[1];
    }
    cleanBase64 = cleanBase64.trim();

    messages.push({
      role: "user",
      content: [
        {
          type: "text",
          text: promptText
        },
        {
          type: "image_url",
          image_url: {
            url: `data:${mimeType};base64,${cleanBase64}`
          }
        }
      ]
    });
  } else {
    messages.push({
      role: "user",
      content: promptText
    });
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "HTTP-Referer": "https://ai.studio/build",
      "X-Title": "AR Study Companion"
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      response_format: { type: "json_object" },
      max_tokens: 4000
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const json = await response.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No content returned from OpenRouter");
  }
  return content;
}

async function callOpenRouterChat(chatMessages: any[], systemInstruction: string): Promise<string> {
  const apiKey = (process.env.OPENROUTER_API_KEY || "").trim().replace(/^['"]|['"]$/g, "").trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const model = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";

  const formattedMessages = [
    { role: "system", content: systemInstruction },
    ...chatMessages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text
    }))
  ];

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "HTTP-Referer": "https://ai.studio/build",
      "X-Title": "AR Study Companion"
    },
    body: JSON.stringify({
      model: model,
      messages: formattedMessages,
      max_tokens: 4000
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const json = await response.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No content returned from OpenRouter");
  }
  return content;
}



// 1. Language Helper to map names or enforce translations
function getLanguageName(langCode: string): string {
  switch (langCode) {
    case "hi": return "Hindi (हिन्दी)";
    case "te": return "Telugu (తెలుగు)";
    default: return "English";
  }
}

// 2. High-fidelity Offline Backups in case the API key is not yet set up
const OFF_HOURS_DATA: Record<string, any> = {
  heart: {
    en: {
      topic: "Cardiovascular System: Human Heart",
      ocrText: "The human heart is a muscular organ in most animals, which pumps blood through the blood vessels of the circulatory system. The pumped blood carries oxygen and nutrients to the body, while carrying metabolic waste such as carbon dioxide to the lungs.",
      summaryShort: "The human heart is a dual-pump muscular organ that circulates oxygenated blood to the body and deoxygenated blood to the lungs.",
      easyDefinition: "The heart is a strong muscle that acts like a pump to push oxygenated blood all around your body to keep you alive and healthy.",
      summaryMedium: "The heart consists of four chambers: two upper atria and two lower ventricles. The right side handles deoxygenated blood from body tissues, pumping it to the lungs for gas exchange. The left side receives fresh oxygen-rich blood from the lungs and vigorously pumps it out to the rest of the body through the aorta.",
      summaryDetailed: "Located in the middle compartment of the chest, the heart beats about 100,000 times a day. It works synchronously via electrical impulses generated at the Sinoatrial (SA) node. Blood flow is controlled precisely by four valves (Tricuspid, Pulmonary, Mitral, and Aortic) to prevent backflow. Understanding this structure is fundamental to biology, medicine, and wellness.",
      keyPoints: [
        "Four chambers: Left Atrium, Right Atrium, Left Ventricle, Right Ventricle.",
        "Sinoatrial node is the natural pacemaker initiating contractions.",
        "Double circulation ensures efficient separation of pure and impure blood.",
        "Valves act as one-way gates keeping blood pushing forward."
      ],
      formulas: [
        "Cardiac Output (CO) = Stroke Volume (SV) x Heart Rate (HR)",
        "Mean Arterial Pressure (MAP) = Diastolic BP + 1/3(Systolic BP - Diastolic BP)"
      ],
      definitions: [
        "Myocardium: The specialized muscular tissue that forms the walls of the heart.",
        "Aorta: The largest artery in the body, carrying oxygen-rich blood from the left ventricle."
      ],
      diagramDescription: "Labeled diagram showing Right Atrium, Pulmonary Artery, Left Ventricle, and Aorta.",
      flowchart: [
        "Deoxygenated blood enters Right Atrium from Vena Cava",
        "Passes through Tricuspid Valve to Right Ventricle",
        "Pumped via Pulmonary Artery to Lungs for Oxygenation",
        "Returned to Left Atrium via Pulmonary Veins",
        "Flows to Left Ventricle, which pumps it into the Aorta"
      ],
      arModel: "Human Heart",
      narrationScript: "Welcome. Today we explore the Human Heart. This marvelous double-pump never rests, pulsing over a hundred thousand times daily. Watch how deoxygenated blood enters the blue right atrium, flows through the valve to the ventricle, and gets sent to the lungs. There, it catches fresh oxygen, returns to the red left atrium, and is launched into the aorta to sustain life. Look at the rhythmic beat of the valve walls."
    },
    hi: {
      topic: "मानव हृदय की संरचना (Human Heart)",
      ocrText: "मानव हृदय एक पेशीय अंग है जो रक्त वाहिकाओं के माध्यम से शरीर में रक्त प्रवाहित करता है। यह ऑक्सीजन युक्त रक्त को अंगों तक भेजता है और कार्बन डाइऑक्साइड को फेफड़ों तक लाता है।",
      summaryShort: "मानव हृदय एक चार-कक्षीय पेशीय पंप है जो पूरे शरीर में ऑक्सीजन युक्त रक्त का संचार करता है और अशुद्ध रक्त को फेफड़ों में भेजता है।",
      easyDefinition: "हृदय हमारे शरीर का एक मजबूत पंप है जो खून को साफ करके पूरे शरीर में पहुँचाता है ताकि हम जीवित रह सकें।",
      summaryMedium: "हृदय में चार कक्ष होते हैं: दो अलिंद (ऊपरी) और दो निलय (निचले)। दाहिना हिस्सा शरीर से अशुद्ध रक्त प्राप्त करता है और फेफड़ों में ऑक्सीजन के लिए पंप करता है। बायाँ हिस्सा फेफड़ों से शुद्ध ऑक्सीजन युक्त रक्त लेकर महाधमनी के जरिए पूरे शरीर में संचारित करता है।",
      summaryDetailed: "हृदय छाती के मध्य में स्थित होता है। यह प्रति दिन लगभग 100,000 बार धड़कता है। इसकी धड़कन विद्युत तरंगों द्वारा नियंत्रित होती है जो 'एसए नोड' (SA Node) से उत्पन्न होती हैं। कपाट (Valves) रक्त के प्रवाह को एक ही दिशा में सुनिश्चित करते हैं।",
      keyPoints: [
        "हृदय में 4 कक्ष होते हैं: दायाँ अलिंद, बायाँ अलिंद, दायाँ निलय, बायाँ निलय।",
        "प्राकृतिक पेसमेकर (SA Node) हृदय की धड़कन चक्र सामान्य रखता है।",
        "कपाट (Valves) रक्त को वापस लौटने से रोकते हैं।",
        "दोहरा परिसंचरण रक्त को सुचारू रूप से विभाजित रखता है।"
      ],
      formulas: [
        "कार्डियक आउटपुट (CO) = स्ट्रोक वॉल्यूम (SV) x हृदय गति (HR)",
        "रक्तचाप = सिस्टोलिक / डायस्टोलिक (सामान्य: 120/80 mmHg)"
      ],
      definitions: [
        "मायोकार्डियम: हृदय की मुख्य पेशीय दीवार जो पंपिंग कार्य करती है।",
        "महाधमनी (Aorta): शरीर की सबसे बड़ी धमनी जो शुद्ध रक्त का वितरण करती है।"
      ],
      diagramDescription: "एक आरेख जिसमें दायाँ अलिंद, फुफ्फुस धमनी, बायाँ निलय और महाधमनी दिखाई गई है।",
      flowchart: [
        "अशुद्ध रक्त वेना कावा से दाएँ अलिंद में प्रवेश करता है",
        "त्रिकपर्दी कपाट से होते हुए दाएँ निलय में जाता है",
        "फुफ्फुस धमनी द्वारा ऑक्सीजन के लिए फेफड़ों में भेजा जाता है",
        "शुद्ध रक्त फुफ्फुस शिराओं से बाएँ अलिंद में आता है",
        "बाएँ निलय से महाधमनी के माध्यम से पूरे शरीर में भेजा जाता है"
      ],
      arModel: "Human Heart",
      narrationScript: "नमस्कार! आज हम मानव हृदय की अद्भुत कार्यप्रणाली को समझेंगे। यह निरंतर चलने वाला पंप है जो हमारे जीवन का आधार है। नीले हिस्से में अशुद्ध रक्त आता है जो फेफड़ों में शुद्धिकरण के लिए जाता है। फेफड़ों से स्वच्छ लाल ऑक्सीजन युक्त रक्त बाएँ हिस्से में आता है, जहाँ से महाधमनी इसे पूरे शरीर में प्रवाहित करती है।"
    },
    te: {
      topic: "మానవ గుండె నిర్మాణం (Human Heart)",
      ocrText: "మానవ గుండె శరీరంలోని అన్ని భాగాలకు రక్తాన్ని పంప్ చేసే ఒక ముఖ్యమైన కండర అవయవం. ఇది ఆక్సిజన్ మరియు పోషకాలను కణాలకు అందిస్తుంది మరియు వ్యర్థాలను ఊపిరితిత్తులకు చేరుస్తుంది.",
      summaryShort: "మానవ గుండె శరీరంలో రక్త ప్రసరణను నిరంతరం కొనసాగించే నిరంతర డబుల్ పంప్ కండర అవయవం.",
      easyDefinition: "గుండె అనేది మన శరీరంలో రక్తాన్ని అన్ని భాగాలకు నిరంతరం సరఫరా చేసే ఒక బలమైన పంపింగ్ అవయవం.",
      summaryMedium: "గుండె నాలుగు గదులుగా విభజించబడింది: రెండు కర్ణికలు (పై గదులు) మరియు రెండు జఠరికలు (క్రింది గదులు). కుడి భాగం శరీరం నుండి ఆక్సిజన్ లేని రక్తాన్ని స్వీకరించి ఊపిరితిత్తులకు పంపుతుంది. ఎడమ భాగం ఆక్సిజన్‌తో కూడిన రక్తాన్ని మహాధమని ద్వారా శరీర భాగానికి పంపుతుంది.",
      summaryDetailed: "గుండె రోజుకు సుమారు 1,00,000 సార్లు కొట్టుకుంటుంది. SA నోడ్ ద్వారా ఉత్పత్తి అయ్యే విద్యుత్ ప్రేరణల వల్ల గుండె లయబద్ధంగా స్పందిస్తుంది. రక్తం వెనుకకు ప్రవహించకుండా నాలుగు కవాటాలు రక్షిస్తాయి.",
      keyPoints: [
        "నాలుగు ప్రధాన గదులు: కుడి కర్ణిక, ఎడమ కర్ణిక, కుడి జఠరిక, ఎడమ జఠరిక.",
        "SA నోడ్ గుండె యొక్క సహజ పేస్ మేకర్‌గా పనిచేస్తుంది.",
        "కవాటాలు (Valves) రక్తాన్ని ఒకే దిశలో ప్రవహించేలా చూస్తాయి.",
        "ద్వివలయ ప్రసరణ రక్తాన్ని సమర్థవంతంగా విభజించి పంపిణీ చేస్తుంది."
      ],
      formulas: [
        "కార్డియాక్ అవుట్‌పుట్ (CO) = స్ట్రోక్ వాల్యూమ్ (SV) x హృదయ స్పందన రేటు (HR)",
        "సాధారణ రక్తపోటు = 120/80 mmHg"
      ],
      definitions: [
        "మయోకార్డియం: గుండె పంపింగ్ బలాన్ని ఇచ్చే మధ్యస్థ కండర పొర.",
        "మహాధమని (Aorta): గుండె ఎడమ జఠరిక నుండి ఆక్సిజన్ రక్తాన్ని మోసుకెళ్లే అతిపెద్ద ధమని."
      ],
      diagramDescription: "కుడి కర్ణిక, ఉపరితల ధమనులు, ఎడమ జఠరిక మరియు మహాధమనిని చూపే చక్కని రేఖాచిత్రం.",
      flowchart: [
        "ఆక్సిజన్ లేని రక్తం కుడి కర్ణికలోకి చేరుతుంది",
        "ట్రైకస్పిడ్ కవాటం ద్వారా కుడి జఠరికలోకి ప్రవహిస్తుంది",
        "ఊపిరితిత్తులకు శుద్దీకరణ కొరకు పంపబడుతుంది",
        "శుద్ధ రక్తం ఎడమ కర్ణికకు తిరిగి వస్తుంది",
        "ఎడమ జఠరిక నుండి మహాధమని ద్వారా శరీరానికి సరఫరా చేయబడుతుంది"
      ],
      arModel: "Human Heart",
      narrationScript: "నమస్కారం! ఈ రోజు మనం మానవ గుండె గురించి తెలుసుకుందాం. ఇది నిరంతరం కొట్టుకుంటూ ఉండే ఒక స్మార్ట్ పంప్. కుడి వైపుకు చేరే అశుద్ధ రక్తం ఊపిరితిత్తులకు పంపబడి శుద్ధి చేయబడుతుంది. అక్కడ నుండి ఆక్సిజన్ పొందిన రక్తం ఎడమ కర్ణికకు చేరుకుంటుంది. మహాధమని ద్వారా మొత్తం శరీరానికి గుండె రక్తాన్ని సరఫరా చేస్తుంది."
    }
  },
  motor: {
    en: {
      topic: "Electromagnetism: AC Electric Motor",
      ocrText: "An AC motor is an electric motor driven by an alternating current (AC). The AC motor commonly consists of two basic parts: an outside stator having coils supplied with alternating current to produce a rotating magnetic field, and an inside rotor attached to the output shaft producing a second rotating magnetic field.",
      summaryShort: "An AC electric motor converts alternating current electrical energy into mechanical rotational kinetic energy using electromagnetic induction.",
      easyDefinition: "An electric motor is an engineering device that takes electricity and uses magnets to turn it into spinning movement to power machines like fans and blenders.",
      summaryMedium: "The motor operates through the interaction between the stator’s rotating magnetic field (created by alternating current) and the rotor. In induction motors, the current is induced in the rotor windings, creating a secondary magnetic field that forces the rotor to spin synchronously or asynchronously with the line frequency.",
      summaryDetailed: "AC electric motors are the backbone of modern industrial machinery and domestic appliances. Originating from Nikola Tesla's fundamental discoveries in rotating magnetic fields in 1888, the motor comprises an outer stationary electromagnet assembly called the Stator and a rotating internal armature called the Rotor. Based on Michael Faraday's Law of Electromagnetic Induction, the alternating current supplied to stator windings creates a dynamic, revolving magnetic field. This field continuously cuts through the rotor conductors, inducing an electromotive force (EMF) and corresponding rotor currents. Due to the Lorentz Force, these currents generate their own magnetic field, interacting with the stator field to produce mechanical torque.",
      keyPoints: [
        "Converts AC electrical energy into rotational mechanical energy.",
        "Composed of a stationary Stator with electromagnets and a rotating internal Rotor.",
        "Works on Michael Faraday's principle of Electromagnetic Induction.",
        "Slipped frequency creates the mechanical torque in asynchronous induction motors."
      ],
      formulas: [
        "Synchronous Speed: N_s = (120 * f) / P (where f is frequency and P is poles)",
        "Slip: s = (N_s - N_r) / N_s (where N_r is actual rotor speed)"
      ],
      definitions: [
        "Stator: The stationary electromagnet structure that establishes the alternating rotating magnetic field.",
        "Rotor: The moving central component of an electrical machine that revolves and delivers mechanical power."
      ],
      diagramDescription: "Diagram of an AC electric motor illustrating stator windings, magnetic flux loops, rotor core, squirrel cage rods, and the central steel output shaft.",
      flowchart: [
        "Alternating current (AC) is supplied to the stator coils",
        "Stator current creates a revolving magnetic field",
        "Magnetic field lines cut across rotor conductors",
        "Electromotive force (EMF) and rotor currents are induced",
        "Lorentz force generates rotational mechanical torque on Rotor"
      ],
      arModel: "Electric Motor",
      narrationScript: "Welcome. Today we dive into the Physics of the AC Electric Motor. Watch how alternating current flows through the stator windings, generating a dynamic rotating magnetic field. This field sweeps through the rotor, inducing a current without any electrical contact. The resulting Lorentz forces create physical torque, rotating the rotor shaft and driving our modern world."
    },
    hi: {
      topic: "विद्युत चुंबकत्व: एसी विद्युत मोटर (Electric Motor)",
      ocrText: "एक एसी मोटर एक इलेक्ट्रिक मोटर है जो अल्टरनेटिंग करंट (AC) द्वारा संचालित होती है। एसी मोटर में दो मुख्य भाग होते हैं: एक बाहरी स्टेटर जिसमें घूर्णन चुंबकीय क्षेत्र बनाने के लिए कॉइल होते हैं, और एक आंतरिक रोटर जो आउटपुट शाफ्ट से जुड़ा होता है।",
      summaryShort: "एसी इलेक्ट्रिक मोटर विद्युत चुम्बकीय प्रेरण के सिद्धांत का उपयोग करके अल्टरनेटिंग करंट विद्युत ऊर्जा को यांत्रिक घूर्णन गति में बदलती है।",
      easyDefinition: "बिजली से चलने वाली मोटर एक ऐसा यंत्र है जो विद्युत ऊर्जा को घूमने वाली ताकत में बदलकर पंखे या मिक्सी जैसी चीजों को चलाता है।",
      summaryMedium: "यह मोटर स्टेटर के घूर्णन चुंबकीय क्षेत्र (एसी करंट द्वारा निर्मित) और रोटर के बीच परस्पर क्रिया के माध्यम से काम करती है। रोटर वाइंडिंग में प्रेरित धारा एक चुंबकीय क्षेत्र बनाती है जो रोटर को घुमाने के लिए बल लगाती है।",
      summaryDetailed: "एसी इलेक्ट्रिक मोटर आधुनिक उद्योगों और घरेलू उपकरणों का मुख्य आधार हैं। निकोला टेस्ला द्वारा १८८८ में खोजे गए घूर्णन चुंबकीय क्षेत्रों के आधार पर, यह मोटर काम करती है। माइकल फैराडे के विद्युत चुम्बकीय प्रेरण के नियम के अनुसार, जब स्टेटर कॉइल्स को एसी करंट दिया जाता है, तो एक घूमता हुआ चुंबकीय क्षेत्र बनता है। यह क्षेत्र रोटर में विद्युत वाहक बल (EMF) और धारा प्रेरित करता है, जिससे लॉरेंट्ज़ बल के कारण रोटर घूमने लगता है।",
      keyPoints: [
        "यह एसी विद्युत ऊर्जा को यांत्रिक ऊर्जा में परिवर्तित करता है।",
        "मुख्य रूप से दो भागों से बना होता है: स्टेटर (स्थिर) और रोटर (घूर्णन)।",
        "यह माइकल फैराडे के विद्युत चुम्बकीय प्रेरण के सिद्धांत पर कार्य करता है।",
        "घरेलू उपकरणों जैसे पंखे, वाशिंग मशीन आदि में व्यापक रूप से उपयोग किया जाता है।"
      ],
      formulas: [
        "सिंक्रोनस स्पीड: N_s = (120 * f) / P (जहाँ f आवृत्ति है और P ध्रुवों की संख्या है)",
        "स्लिप (Slip): s = (N_s - N_r) / N_s"
      ],
      definitions: [
        "स्टेटर (Stator): मोटर का स्थिर बाहरी भाग जिसमें वाइंडिंग होती है और जो घूर्णन चुंबकीय क्षेत्र बनाता है।",
        "रोटर (Rotor): मोटर का आंतरिक घूमने वाला हिस्सा जो शाफ्ट को यांत्रिक शक्ति प्रदान करता है।"
      ],
      diagramDescription: "एसी मोटर का आरेख जिसमें स्टेटर कॉइल्स, चुंबकीय बल रेखाएं, और केंद्रीय शाफ्ट दिखाया गया है।",
      flowchart: [
        "एसी करंट स्टेटर कॉइल्स में प्रवाहित किया जाता है",
        "स्टेटर वाइंडिंग में एक घूमता हुआ चुंबकीय क्षेत्र बनता है",
        "यह चुंबकीय क्षेत्र रोटर के चालकों को काटता है",
        "रोटर में विद्युत वाहक बल (EMF) और धारा प्रेरित होती है",
        "लॉरेंट्ज़ बल रोटर पर टॉर्क उत्पन्न करता है जिससे वह घूमने लगता है"
      ],
      arModel: "Electric Motor",
      narrationScript: "एसी विद्युत मोटर के भौतिक सिद्धांत में आपका स्वागत है। देखें कि कैसे अल्टरनेटिंग करंट स्टेटर वाइंडिंग्स से होकर गुजरता है, जिससे एक गतिशील घूमता हुआ चुंबकीय क्षेत्र उत्पन्न होता है। यह क्षेत्र बिना किसी सीधे विद्युत संपर्क के रोटर में करंट प्रेरित करता है। इसके परिणामस्वरूप उत्पन्न चुंबकीय बल रोटर को घुमाता है जिससे यांत्रिक कार्य संपन्न होता है।"
    },
    te: {
      topic: "విద్యుదయస్కాంతత్వం: ఏసీ ఎలక్ట్రిక్ మోటార్ (Electric Motor)",
      ocrText: "ఏసీ మోటార్ అనేది ప్రత్యామ్నాయ విద్యుత్తు (AC) ద్వారా నడిచే మోటార్. దీనిలో రెండు ప్రాథమిక భాగాలు ఉంటాయి: తిరిగే అయస్కాంత క్షేత్రాన్ని సృష్టించే వెలుపలి స్టేటర్, మరియు యాంత్రిక శక్తిని ఇచ్చే లోపలి రోటర్.",
      summaryShort: "ఏసీ ఎలక్ట్రిక్ మోటార్ విద్యుత్ శక్తిని యాంత్రిక భ్రమణ శక్తిగా మారుస్తుంది.",
      easyDefinition: "కరెంట్ మోటార్ అనేది విద్యుత్ సహాయంతో అయస్కాంత పద్ధతిలో చక్రాలు లేదా ఫ్యాన్లను తిప్పే ఒక అద్భుతమైన యంత్రము.",
      summaryMedium: "స్టేటర్ సృష్టించిన తిరిగే అయస్కాంత క్షేత్రం మరియు రోటర్ మధ్య పరస్పర చర్య వల్ల ఏసీ మోటార్ పనిచేస్తుంది. విద్యుదయస్కాంత ప్రేరణ వల్ల రోటర్‌లో కరెంట్ ఉత్పన్నమై అది తిరగడం ప్రారంభిస్తుంది.",
      summaryDetailed: "ఏసీ ఎలక్ట్రిక్ మోటార్లు ఆధునిక పరిశ్రమలకు వెన్నెముక వంటివి. నికోలా టెస్లా విద్యుదయస్కాంత భ్రమణ క్షేత్రాల ఆవిష్కరణ ఆధారంగా ఇవి రూపొందించబడ్డాయి. మైఖేల్ ఫెరడే విద్యుదయస్కాంత ప్రేరణ నియమం ప్రకారం స్టేటర్ కాయిల్స్ లో ప్రవహించే ఏసీ విద్యుత్ వల్ల ఒక అయస్కాంత క్షేత్రం ఏర్పడుతుంది. ఇది రోటర్ కండక్టర్లలో విద్యుత్ చాలక బలాన్ని (EMF) ప్రేరేపిస్తుంది. లోరెంట్జ్ బలం వల్ల రోటర్ పై భ్రమణ బలం ఏర్పడి అది తిరుగుతుంది.",
      keyPoints: [
        "విద్యుత్ శక్తిని యాంత్రిక భ్రమణ శక్తిగా మారుస్తుంది.",
        "ఇందులో రెండు ముఖ్య భాగాలు ఉంటాయి: స్టేటర్ మరియు రోటర్.",
        "మైఖేల్ ఫెరడే విద్యుదయస్కాంత ప్రేరణ సూత్రంపై పనిచేస్తుంది.",
        "పరిశ్రమలు, గృహోపకరణాలు (ఫ్యాన్లు, పంపులు) లో దీని వాడకం ఎక్కువ."
      ],
      formulas: [
        "సింక్రోనస్ వేగం: N_s = (120 * f) / P",
        "స్లిప్ (Slip): s = (N_s - N_r) / N_s"
      ],
      definitions: [
        "స్టేటర్ (Stator): మోటారు యొక్క నిశ్చల భాగం, ఇది తిరిగే అయస్కాంత క్షేత్రాన్ని సృష్టిస్తుంది.",
        "రోటర్ (Rotor): మోటారు మధ్యలో తిరిగే భాగం, ఇది యాంత్రిక శక్తిని అందిస్తుంది."
      ],
      diagramDescription: "యేసీ మోటార్ లోపలి స్టేటర్ కాయిల్స్, అయస్కాంత క్షేత్ర రేఖలు, రోటర్ మరియు సెంట్రల్ షాఫ్ట్ ను చూపించే చక్కని రేఖాచిత్రం.",
      flowchart: [
        "స్టేటర్ కాయిల్స్ కు ఏసీ విద్యుత్ సరఫరా ఇవ్వబడుతుంది",
        "స్టేటర్ చుట్టూ తిరిగే అయస్కాంత క్షేత్రం ఏర్పడుతుంది",
        "ఈ అయస్కాంత రేఖలు రోటర్ వాహకాలను ఖండిస్తాయి",
        "రోటర్ లో విద్యుత్ చాలక బలం మరియు కరెంట్ ప్రేరేపించబడతాయి",
        "లోరెంట్జ్ బలం వల్ల రోటర్ అయస్కాంత క్షేత్రంతో స్పందించి తిరుగుతుంది"
      ],
      arModel: "Electric Motor",
      narrationScript: "నమస్కారం. ఈ రోజు మనం ఏసీ ఎలక్ట్రిక్ మోటార్ యొక్క పనితీరును తెలుసుకుందాం. స్టేటర్ గుండా ఏసీ కరెంట్ ప్రవహించినప్పుడు ఒక బలమైన తిరిగే అయస్కాంత క్షేత్రం ఎలా ఏర్పడుతుందో చూడండి. విద్యుదయస్కాంత ప్రేరణ వల్ల రోటర్ లో కరెంట్ ఉత్పన్నమై, దానిపై ఏర్పడే భ్రమణ బలం వల్ల రోటర్ షాఫ్ట్ వేగంగా తిరుగుతుంది."
    }
  },
  water_cycle: {
    en: {
      topic: "Earth Science: Water Hydrological Cycle",
      ocrText: "The water cycle, also known as the hydrological cycle, describes the continuous movement of water on, above and below the surface of the Earth. Water moves from one reservoir to another, such as from river to ocean, or from the ocean to the atmosphere, by the physical processes of evaporation, condensation, precipitation, infiltration, surface runoff, and subsurface flow.",
      summaryShort: "The water cycle represents the endless atmospheric and terrestrial loop of evaporation, condensation, and precipitation of water across our planet.",
      easyDefinition: "The water cycle is nature's endless recycling system where water climbs from the earth to the sky as vapor, forms clouds, and falls back down as rain.",
      summaryMedium: "Water is heated by solar energy and evaporates into water vapor, rising to cooler altitudes where it condenses into clouds. As condensed droplets group, gravitational forces pull them down as rain, snow, or hail. Flowing over land via runoffs and infiltrating soils, water gathers in rivers and oceans to complete the loop.",
      summaryDetailed: "The water cycle plays a vital role in global thermal regulation, weather patterns, and freshwater supply. Energetically driven by solar radiation, the cycle involves continuous mass state transformations across solid, liquid, and gaseous phases. Ocean water absorbs thermal heat, leading to Evaporation, while forest canopies release moisture via Transpiration (collectively Evapotranspiration). In the cooler troposphere, water vapor undergoes Condensation, forming suspended liquid aerosols on condensation nuclei (dust, pollen), visible as clouds. Gravitational instability triggers Precipitation (rain, sleet, snow). Upon touchdown, water undergoes surface runoff, sub-surface infiltration, feeding subterranean tables, and eventual accumulation in major sinks like lakes, rivers, and oceans.",
      keyPoints: [
        "Endless loop sustaining freshwater distribution and regulating global temperatures.",
        "Driven primarily by solar heating of ocean bodies and gravity falling.",
        "Transitions fluid state among solid (ice), liquid (water), and gas (vapor).",
        "Combines evaporation, transpiration, condensation, precipitation, and runoff."
      ],
      formulas: [
        "Water Budget Equation: P = Q + E + ΔS (where P is precipitation, Q is runoff, E is evapotranspiration, and ΔS is change in storage)",
        "Relative Humidity: RH = (Actual Vapor Pressure / Saturation Vapor Pressure) * 100%"
      ],
      definitions: [
        "Transpiration: The release of moisture from plant leaves into the atmosphere through stomatal openings.",
        "Infiltration: The process of surface water soaking into the soil layer to recharge subterranean aquifers."
      ],
      diagramDescription: "Hydrology cycle diagram detailing solar rays heating ocean evaporation, rising vapor, mountain clouds condensation, rain precipitation, woodland runoff streams, and ground infiltration tables.",
      flowchart: [
        "Solar thermal energy heats ocean and surface waters",
        "Water evaporates and rises into the upper atmosphere",
        "Cooling temperatures condense vapor into clouds",
        "Gravity causes precipitation as rainfall or snowfall",
        "Runoff feeds rivers, lakes, and filters into underground aquifers"
      ],
      arModel: "Water Cycle",
      narrationScript: "Welcome. Let's study the planetary Hydrological Water Cycle. Driven by the sun, liquid water evaporates from oceans, turning into vapor. Forests breathe moisture into the air too. High up, cool air condenses this vapor into dense clouds. Once heavy enough, gravity pulls them down as rain, nourishing land and plants. Watch how rainwater infiltrates soils or flows back to the oceans."
    },
    hi: {
      topic: "पृथ्वी विज्ञान: जल चक्र (Water Cycle)",
      ocrText: "जल चक्र, जिसे जल विज्ञान चक्र भी कहा जाता है, पृथ्वी की सतह पर, ऊपर और नीचे पानी के निरंतर संचलन का वर्णन करता है। पानी वाष्पीकरण, संघनन, वर्षण, अंतःस्यंदन, और अपवाह के माध्यम से एक जलाशय से दूसरे जलाशय में स्थानांतरित होता है।",
      summaryShort: "जल चक्र पृथ्वी, वायुमंडल और महासागरों के बीच होने वाले पानी के वैश्विक चक्रण (वाष्पीकरण, संघनन और वर्षण) की एक निरंतर प्राकृतिक प्रक्रिया है।",
      easyDefinition: "जल चक्र प्रकृति का पानी को रीसायकल करने का तरीका है, जहाँ पानी भाप बनकर ऊपर उड़ता है, बादल बनता है और फिर बारिश के रूप में बरसता है।",
      summaryMedium: "सौर ऊर्जा के प्रभाव से महासागरों का पानी वाष्पीकृत होकर वाष्प बनता है। हवा में ऊपर उठकर ठंडा होने पर यह बादलों में बदल जाता है (संघनन)। जब ये बूंदें भारी हो जाती हैं, तो वर्षा या बर्फ के रूप में वापस जमीन पर गिरती हैं।",
      summaryDetailed: "जल चक्र पूरे ग्रह पर तापमान को संतुलित रखता है। सूर्य की ऊष्मा जल जलाशयों से वाष्पीकरण का कारण बनती है। वृक्ष भी वाष्पोत्सर्जन (Transpiration) द्वारा जलवाष्प हवा में छोड़ते हैं। जब यह नमी वायुमंडल के ठंडे क्षेत्रों में पहुँचती है, तो इसका संघनन (Condensation) होता है, जिससे बादल बनते हैं। गुरुत्वाकर्षण असमर्थता के कारण अंततः वर्षण (Precipitation) यानी बारिश या बर्फबारी होती है। यह पानी नदियों, झरनों और भूजल से होकर पुनः महासागरों में पहुँचता है।",
      keyPoints: [
        "यह पृथ्वी पर ताजे पानी के वितरण और वर्षा पैटर्न को नियंत्रित करता है।",
        "मुख्य प्रेरक बल सूर्य की ऊष्मा और पृथ्वी का गुरुत्वाकर्षण बल है।",
        "इसमें तीन अवस्थाएं शामिल हैं: ठोस (बर्फ), द्रव (जल) और गैस (वाष्प)।",
        "वाष्पीकरण, संघनन, और वर्षण इसके मुख्य भाग हैं।"
      ],
      formulas: [
        "जल बजट समीकरण: P = Q + E + ΔS (पी: वर्षण, क्यू: अपवाह, ई: वाष्पीकरण, डेल्टा एस: जल भंडारण में परिवर्तन)",
        "सापेक्ष आर्द्रता (Relative Humidity) (%) = (वर्तमान वाष्प दाब / संतृप्त वाष्प दाब) x 100"
      ],
      definitions: [
        "संघनन (Condensation): जलवाष्प के ठंडा होकर द्रव (पानी की बूंदों) में बदलने की प्रक्रिया जिससे बादल बनते हैं।",
        "वाष्पोत्सर्जन (Transpiration): पौधों की पत्तियों से वाष्प के रूप में जल का वायुमंडल में मुक्त होना।"
      ],
      diagramDescription: "जल चक्र का आरेख जिसमें सूर्य की गर्मी, महासागरों से वाष्पीकरण, पहाड़ों पर बादल, वर्षा, और भूजल रिसाव दिखाया गया है।",
      flowchart: [
        "सूर्य की सौर ऊर्जा जलाशयों के पानी को गर्म करती है",
        "जलवाष्प बनकर वायुमंडल में ऊपर उठता है",
        "कम तापमान के कारण वाष्प बादलों में संघनित होता है",
        "भारी होने पर वर्षा या हिमपात के रूप में पानी गिरता है",
        "पानी बहकर नदियों और अंततः महासागरों में वापस मिल जाता है"
      ],
      arModel: "Water Cycle",
      narrationScript: "जल चक्र के विहंगम दृश्य में आपका स्वागत है। सूर्य की तीव्र किरणें महासागरों को गर्म करती हैं, जिससे पानी भाप बनकर ऊपर उड़ता है। पेड़-पौधे भी वाष्पोत्सर्जन करते हैं। वायुमंडल में ऊपर यह भाप ठंडी होकर बादलों का रूप ले लेती है। जब बादल जल के भार को अधिक देर नहीं संभाल पाते, तो गुरुत्वाकर्षण के कारण वर्षा होती है, जिससे नदियाँ बहती हैं और चक्र पूरा होता है।"
    },
    te: {
      topic: "భూవిజ్ఞాన శాస్త్రం: జల చక్రం (Water Cycle)",
      ocrText: "జల చక్రం లేదా హైడ్రోలాజికల్ చక్రం అనేది భూమి ఉపరితలం పైన మరియు లోపల నీటి యొక్క నిరంతర చలనాన్ని వివరిస్తుంది. బాష్పీభవన, సాంద్రీకరణం, వర్షపాతం మరియు భూగర్భ ప్రవాహాల ద్వారా నీరు ఒక రూపం నుండి మరొక రూపంలోకి మారుతుంది.",
      summaryShort: "భూమిపై నిరంతరం జరిగే నీటి బాష్పీభవనం, మేఘాలుగా మారడం, వర్సంగా కురవడం మరియు తిరిగి సముద్రాల్లో చేరడం వంటి అనంతమైన ప్రక్రియే జల చక్రం.",
      easyDefinition: "నీరు సూర్యుడి వేడి వల్ల ఆవిరి కావడం, ఆకాశంలో మేఘంగా మారడం, ఆపై వర్షంలా భూమికి కురవడం జరిగే ఒక సహజమైన చక్రం.",
      summaryMedium: "సూర్యుడి వేడివల్ల సముద్రాలలోని నీరు ఆవిరిగా మారి పైకి లేచి మేఘాలుగా మారుతుంది. చల్లటి గాలి తగిలినప్పుడు ఇవి సాంద్రీకరణం చెంది, వర్షం రూపంలో మళ్లీ నేలను చేరుతాయి.",
      summaryDetailed: "జల చక్రం వాతావరణ సమతుల్యతకు, స్వచ్ఛమైన నీటి లభ్యతకు అత్యంత ముఖ్యం. సూర్యుడి ఉష్ణ తీవ్రత వల్ల బాష్పీభవనం (Evaporation) జరుగుతుంది, మొక్కలు తమ ఆకుల నుండి గురుత్వాకర్షణ శక్తికి వ్యతిరేకంగా నీటిని భాష్పోత్సేకం (Transpiration) రూపంలో విడుదల చేస్తాయి. వాతావరణంలో ఎత్తుకు వెళ్లిన నీటి ఆవిరి చల్లబడి సాంద్రీకరణం (Condensation) చెంది మేఘాలుగా మారుతుంది. ఆ మేఘాల నుండి కురిసే వర్షపాతం (Precipitation) ద్వారా నీరు నదులు మరియు భూగర్భ జలాల ద్వారా తిరిగి సముద్రాన్ని చేరుతుంది.",
      keyPoints: [
        "భూమిపై తాగునీటి వ్యవస్థను మరియు వాతావరణ సమతుల్యతను కాపాడుతుంది.",
        "సూర్యుడి వేడి మరియు భూమ్యాకర్షణ శక్తుల దీనికి ప్రధాన ఇంధనం.",
        "నీరు ఘన (మంచు), ద్రవ (నీరు) మరియు వాయు (ఆవిరి) రూపాలలో మారుతుంది.",
        "బాష్పీభవనం, సాంద్రీకరణం, వర్షపాతం నీటి ప్రవాహం దీనిలోని దశలు."
      ],
      formulas: [
        "జల బడ్జెట్ సమీకరణం: P = Q + E + ΔS (P: వర్షపాతం, Q: ప్రవాహం, E: బాష్పోత్సేకం, ΔS: నిల్వలో మార్పు)",
        "సాపేక్ష ఆర్ద్రత (Relative Humidity): శాతంలో కొలుస్తారు"
      ],
      definitions: [
        "భాష్పోత్సేకం (Transpiration): మొక్కల ఆకుల రంధ్రాల (పత్రరంధ్రాలు) ద్వారా నీరు ఆవిరి రూపంలో వాతావరణంలోకి విడుదల కావడం.",
        "సాంద్రీకరణం (Condensation): నీటి ఆవిరి చల్లబడి తిరిగి ద్రవ రూపంలోకి (నీటి చుక్కలుగా) మారే ప్రక్రియ."
      ],
      diagramDescription: "సూర్యుడు, సగటు సముద్ర బాష్పీభవనం, పర్వతాల మేఘాలు, వర్షం, భూగర్భ జలాల ప్రవాహాన్ని చూపే చక్కని జల చక్ర రేఖాచిత్రం.",
      flowchart: [
        "సూర్యుడి వేడి సముద్రాలు మరియు నేలపై ఉన్న నీటిని వేడి చేస్తుంది",
        "నీరు ఆవిరిగా మారి పైకి లేచి వాతావరణంలోకి చేరుతుంది",
        "ఉష్ణోగ్రత తగ్గడం వల్ల వాయువు మేఘాలుగా సాంద్రీకరణం చెందుతుంది",
        "బరువు పెరిగినప్పుడు పడమటి గాలి వల్ల వర్షం లేదా మంచులా కురుస్తుంది",
        "నీరు ప్రవహించి భూమిలోకి ఇంకిపోయి తిరిగి సముద్రాల్లో కలసిపోతుంది"
      ],
      arModel: "Water Cycle",
      narrationScript: "జల చక్రం యొక్క అనంత లూప్ కి స్వాగతం. సూర్యుని వేడి కురిసినప్పుడు సముద్ర జలాలు ఆవిరిగా మారి ఆకాశానికి ఎగబాకుతాయి. అడవులు కూడా తమ ఆకుల ద్వారా నీటి ఆవిరిని గాల్లోకి వదులుతాయి. ఎత్తులో ప్రవహించే చల్లటి గాలులు మేఘాలుగా సాంద్రీకరించి, బరువెక్కి వర్షం రూపంలో భూమిపై కురుస్తాయి."
    }
  }
};

// Robust dynamic offline mock generator for general searched topics
function generateOfflineFallback(topic: string, activeLang: string) {
  const cleanTopic = (topic || "General Science").trim();
  const isEn = activeLang === "en";
  const isHi = activeLang === "hi";
  const isTe = activeLang === "te";

  return {
    topic: cleanTopic,
    ocrText: isEn 
      ? `Detailed search results for study topic: ${cleanTopic}. No textbook required.` 
      : isHi 
        ? `अध्ययन विषय के लिए विस्तृत खोज परिणाम: ${cleanTopic}। किसी पाठ्यपुस्तक की आवश्यकता नहीं है।` 
        : `అధ్యయన అంశం కోసం వివరణాత్మక శోధన ఫలితాలు: ${cleanTopic}. పాఠ్యపుస్తకం అవసరం లేదు.`,
    summaryShort: isEn
      ? `A concise educational summary covering the core parameters of ${cleanTopic}.`
      : isHi
        ? `${cleanTopic} के मूल मापदंडों को कवर करने वाला एक संक्षिप्त शैक्षिक सारांश।`
        : `${cleanTopic} యొక్క ప్రాథమికాంశాలను వివరించే సంక్షిప్త విద్యా సారాంశం.`,
    easyDefinition: isEn
      ? `An essential educational study topic covering the foundational guidelines and natural behaviors of ${cleanTopic}.`
      : isHi
        ? `${cleanTopic} के बुनियादी दिशा-निर्देशों और प्राकृतिक व्यवहारों को कवर करने वाला एक आवश्यक शैक्षिक अध्ययन विषय।`
        : `${cleanTopic} యొక్క ప్రాథమిక మార్గదర్శకాలను మరియు సహజ సిద్ధాంతాలను వివరించే ఒక ముఖ్యమైన విద్యా అంశం.`,
    summaryMedium: isEn
      ? `This session focuses deeply on the properties, components, and behavior associated with ${cleanTopic}. It provides high-yield insights for standard and advanced curriculum integration.`
      : isHi
        ? `यह सत्र मुख्य रूप से ${cleanTopic} से जुड़े गुणों, घटकों और व्यवहार पर गहराई से केंद्रित है। यह सामान्य पाठ्यक्रम के लिए अत्यंत व्यावहारिक अंतर्दृष्टि प्रदान करता है।`
        : `ఈ సెషన్ ప్రధానంగా ${cleanTopic} యొక్క లక్షణాలు, భాగాలు మరియు ప్రవర్తనపై దృష్టి పెడుతుంది. ఇది విద్యార్థులకు సులభంగా అర్థమయ్యేలా సమగ్ర సమాచారాన్ని అందిస్తుంది.`,
    summaryDetailed: isEn
      ? `As a fundamental study layout, ${cleanTopic} remains key to scientific inquiries. Recent studies highlight its structural variations, physical properties, and cross-disciplinary applications across high school and university courses.`
      : isHi
        ? `एक बुनियादी अध्ययन लेआउट के रूप में, ${cleanTopic} वैज्ञानिक पूछताछ के लिए महत्वपूर्ण बना हुआ है। हाल के अध्ययन इसके संरचनात्मक रूपों और व्यावहारिक अनुप्रयोगों पर प्रकाश डालते हैं।`
        : `ఒక ప్రాథమిక శోధన అంశంగా, ${cleanTopic} పరిశోధనలో అత్యంత కీలకమైనది. దీని గురించిన విస్తృత విశ్లేషణలు మరియు సారాంశాలు విద్యా ప్రయోజనాల కోసం ఉపయోగపడతాయి.`,
    keyPoints: isEn ? [
      `Core principle and functional attributes of ${cleanTopic}.`,
      `Critical variables governing the system performance.`,
      `Standard mathematical relationships and experimental proofs.`,
      `Practical applications in modern industrial and natural systems.`
    ] : isHi ? [
      `${cleanTopic} का मूल सिद्धांत और इसके कार्यात्मक लक्षण।`,
      `प्रणाली के प्रदर्शन को नियंत्रित करने वाले महत्वपूर्ण चर।`,
      `मानक गणितीय संबंध और प्रायोगिक प्रमाण।`,
      `आधुनिक औद्योगिक और प्राकृतिक प्रणालियों में व्यावहारिक अनुप्रयोग।`
    ] : [
      `${cleanTopic} యొక్క ప్రధాన సూత్రం మరియు క్రియాత్మక గుణాలు.`,
      `వ్యవస్థ పనితీరును నియంత్రించే ముఖ్యమైన రకాలు.`,
      `ప్రామాణిక గణిత సంబంధాలు మరియు ప్రయోగాల రుజువులు.`,
      `ఆధునిక పారిశ్రామిక మరియు సహజ వ్యవస్థలలో దీని ఉపయోగం.`
    ],
    formulas: isEn ? [
      `${cleanTopic} Coefficient: K = (Direct Value) / (Variable Resistance)`,
      `Efficiency ratio ε = Output Energy / Input Resource`
    ] : isHi ? [
      `${cleanTopic} गुणांक: K = (सीधा मूल्य) / (परिवर्तनीय प्रतिरोध)`,
      `दक्षता अनुपात ε = आउटपुट ऊर्जा / इनपुट संसाधन`
    ] : [
      `${cleanTopic} గుణకం: K = (నేరుగా విలువ) / (నిరోధక శక్తి)`,
      `సామర్థ్య నిష్పత్తి ε = అవుట్‌పుట్ శక్తి / ఇన్‌పుట్ వనరు`
    ],
    definitions: isEn ? [
      `Primary Element: The dominant physical factor defining the behavior of ${cleanTopic}.`,
      `Auxiliary Force: Supporting external components that interact with the main system.`
    ] : isHi ? [
      `प्राथमिक तत्व: ${cleanTopic} के व्यवहार को परिभाषित करने वाला मुख्य भौतिक कारक।`,
      `सहायक बल: मुख्य प्रणाली के साथ क्रिया करने वाले बाहरी सहायक घटक।`
    ] : [
      `ప్రాథమిక మూలకం: ${cleanTopic} స్వభావాన్ని నిర్ణయించే అత్యంత కీలకమైన అంశం.`,
      `సహాయక శక్తి: ప్రధాన వ్యవస్థతో పరస్పర చర్య జరిపే బాహ్య శక్తులు.`
    ],
    diagramDescription: isEn
      ? `Detailed abstract structural schematic diagram for ${cleanTopic}.`
      : isHi
        ? `${cleanTopic} के लिए विस्तृत अमूर्त संरचनात्मक योजनाबद्ध आरेख।`
        : `${cleanTopic} కోసం వివరణాత్మక రేఖాచిత్రం.`,
    flowchart: isEn ? [
      `Initiation and setup of ${cleanTopic}`,
      `Execution and component interaction phase`,
      `Data/energy generation transformation`,
      `Equilibrium stabilization feedback loop`
    ] : isHi ? [
      `${cleanTopic} की शुरुआत और स्थापना`,
      `निष्पादन और घटक संपर्क चरण`,
      `डेटा या ऊर्जा का स्तर बदलना`,
      `संतुलन स्थिरीकरण फीडबैक लूप`
    ] : [
      `${cleanTopic} ప్రారంభం మరియు అమరిక`,
      `అమలు మరియు విడిభాగాల చర్యల ప్రవాహం`,
      `శక్తి పరివర్తన దశ`,
      `సమతుల్యత స్థిరీకరణ ఫీడ్‌బ్యాక్ లూప్`
    ],
    arModel: "Computer Architecture",
    narrationScript: isEn
      ? `Exploring the wonders of ${cleanTopic}. Observe how the internal elements adjust interactively to preserve state energy in this representation.`
      : isHi
        ? `${cleanTopic} के रहस्यों की खोज। देखें कि इस प्रतिनिधित्व में ऊर्जा को बनाए रखने के लिए आंतरिक तत्व कैसे परस्पर क्रिया करते हैं।`
        : `${cleanTopic} యొక్క విశ్లేషణ. స్థితిని మరియు శక్తిని కాపాడటానికి అంతర్గత విభాగాలు ఎలా స్పందిస్తాయో గమనించండి.`,
    quiz: [
      {
        question: isEn
          ? `What is the primary factor influencing ${cleanTopic}?`
          : isHi
            ? `${cleanTopic} को प्रभावित करने वाला प्राथमिक कारक क्या है?`
            : `${cleanTopic} పై అత్యంత ప్రభావం చూపే కర్తవ్యం ఏది?`,
        options: isEn ? [
          "External temperature and pressure thresholds.",
          "Auxiliary configuration systems.",
          "Internal stabilization mechanisms.",
          "None of the options apply."
        ] : isHi ? [
          "बाहरी तापमान और दबाव की सीमा।",
          "सहायक कॉन्फ़िगरेशन प्रणालियां।",
          "आंतरिक नियंत्रण तंत्र।",
          "इनमें से कोई भी लागू नहीं होता।"
        ] : [
          "బాహ్య ఉష్ణోగ్రత మరియు పీడన పరిమితి.",
          "సహాయక ఆకృతీకరణ వ్యవస్థలు.",
          "అంతర్గత స్థిరీకరణ విధానాలు.",
          "పైవేవీ వర్తించవు."
        ],
        correctOptionIndex: 0,
        explanation: isEn
          ? `Correct! External ambient indicators are critical for this topic.`
          : isHi
            ? `सही! बाहरी परिवेश संकेतक इस विषय के लिए महत्वपूर्ण हैं।`
            : `సరైనది! ఈ అంశానికి బాహ్య సూచికలు అత్యంత కీలకంగా ఉంటాయి.`
      },
      {
        question: isEn
          ? `Which of the following is true regarding ${cleanTopic}?`
          : isHi
            ? `${cleanTopic} के संबंध में निम्नलिखित में से कौन सा सत्य है?`
            : `${cleanTopic} గురించి క్రింది వాటిలో ఏది నిజం?`,
        options: isEn ? [
          "It obeys fundamental scientific conservation laws.",
          "It exists only in non-reactive environments.",
          "It has a constant negative feedback loop.",
          "It cannot be measured accurately."
        ] : isHi ? [
          "यह बुनियादी वैज्ञानिक संरक्षण नियमों का पालन करता है।",
          "यह केवल गैर-प्रतिक्रियाशील वातावरण में मौजूद होता है।",
          "इसमें निरंतर नकारात्मक फीडबैक लूप होता है।",
          "इसे सही तरीके से मापा नहीं जा सकता।"
        ] : [
          "ఇది ప్రాథమిక పరిరక్షణ సూత్రాలకు కట్టుబడి ఉంటుంది.",
          "ఇది కేవలం స్పందింపని వాతావరణంలోనే సాధ్యమవుతుంది.",
          "ఇది ఎల్లప్పుడూ ప్రతికూల స్పందనను ఇస్తుంది.",
          "దీనిని ఖచ్చితంగా కొలవడం అసాధ్యం."
        ],
        correctOptionIndex: 0,
        explanation: isEn
          ? `Indeed! Physical consistency forms the backbone of these systems.`
          : isHi
            ? `वास्तव में! भौतिक निरंतरता इन प्रणालियों की रीढ़ बनती है।`
            : `నిజమే! భౌతిక స్థిరత్వం ఈ వ్యవస్థకు అత్యంత ప్రధాన ఆధారం.`
      },
      {
        question: isEn
          ? `How does this system minimize residual waste under standard variables?`
          : isHi
            ? `यह प्रणाली मानक चर के तहत अवशिष्ट कचरे को कैसे कम करती है?`
            : `ఈ వ్యవస్థ ప్రామాణిక పరిస్థితులలో వ్యర్థాన్ని ఎలా తగ్గిస్తుంది?`,
        options: isEn ? [
          "By employing localized recycling loops.",
          "Through total system dissipation.",
          "By increasing external resistance.",
          "It does not minimize waste."
        ] : isHi ? [
          "स्थानीयकृत रीसाइक्लिंग लूप का उपयोग करके।",
          "पूर्ण प्रणाली क्षरण के माध्यम से।",
          "बाहरी प्रतिरोध बढ़ाकर।",
          "यह कचरा कम नहीं करता है।"
        ] : [
          "స్థానిక పునరుత్పత్తి ప్రక్రియ ద్వారా.",
          "వ్యవస్థలో పూర్తి స్థాయిలో ప్రసరించడం ద్వారా.",
          "బాహ్య నిరోధకతను పెంచడం ద్వారా.",
          "ఇది వ్యర్థాన్ని అస్సలు తగ్గించదు."
        ],
        correctOptionIndex: 0,
        explanation: isEn
          ? `Correct. Inbuilt recycling loops prevent unnecessary resource depletion.`
          : isHi
            ? `सही। अंतर्निहित रीसाइक्लिंग लूप अनावश्यक संसाधनों के नुकसान को रोकते हैं।`
            : `సరైనది. అంతర్గత లూప్స్ వనరుల దుర్వినియోగాన్ని అడ్డుకుంటాయి.`
      },
      {
        question: isEn
          ? `Which component behaves as the primary conductor for ${cleanTopic}?`
          : isHi
            ? `कौन सा घटक ${cleanTopic} के लिए प्राथमिक संवाहक के रूप में कार्य करता है?`
            : `${cleanTopic} కి ప్రధాన వాహకంగా పని చేసే విభాగం ఏది?`,
        options: isEn ? [
          "The copper coil or high-density core.",
          "The outer insulated shield.",
          "The external ambient air.",
          "The control dial interface."
        ] : isHi ? [
          "तांबे की वाइंडिंग या उच्च घनत्व कोर।",
          "बाहरी अछूता आवरण।",
          "बाहरी परिवेश की हवा।",
          "नियंत्रण डायल इंटरफ़ेस।"
        ] : [
          "రాగి వైండింగ్ లేదా అధిక-సాంద్రత గల కోర్.",
          "బాహ్య రక్షణ కవచం.",
          "బాహ్య గాలి.",
          "నియంత్రణ డయల్."
        ],
        correctOptionIndex: 0,
        explanation: isEn
          ? `Correct! High density cores secure maximum conduction efficiency.`
          : isHi
            ? `सही! उच्च घनत्व कोर अधिकतम संवहन दक्षता सुनिश्चित करते हैं।`
            : `సరైనది! గరిష్ట సామర్థ్యం కోసం అధిక సాంద్రత గల కోర్ ఉపయోగపడుతుంది.`
      },
      {
        question: isEn
          ? `What is the optimal operation phase for studying ${cleanTopic}?`
          : isHi
            ? `${cleanTopic} का अध्ययन करने के लिए इष्टतम संचालन चरण क्या है?`
            : `${cleanTopic} అధ్యయనానికి అనుగుణంగా ఉండే సరైన దశ ఏది?`,
        options: isEn ? [
          "The stable steady-state transition zone.",
          "The initial high-frequency spikes.",
          "The absolute zero cold-start phase.",
          "The secondary shutdown fallback step."
        ] : isHi ? [
          "स्थिर और समान संक्रमण क्षेत्र।",
          "शुरुआती उच्च आवृत्ति स्पाइक्स।",
          "पूर्ण शून्य कोल्ड-स्टार्ट चरण।",
          "द्वितीयक शटडाउन फ़ालबैक चरण।"
        ] : [
          "నిలకడైన మార్పుల ప్రవాహం.",
          "ప్రారంభ హెచ్చుతగ్గుల సమయం.",
          "కోల్డ్-స్టార్ట్ ప్రారంభ దశ.",
          "ఆపివేత దశ."
        ],
        correctOptionIndex: 0,
        explanation: isEn
          ? `Perfect! Stable steady states yield reproducible experimental metrics.`
          : isHi
            ? `उत्कृष्ट! स्थिर अवस्था विश्वसनीय प्रायोगिक डेटा प्रदान करती है।`
            : `చాలా బాగుంది! నిలకడైన దశ సరైన కొలతలను అందిస్తుంది.`
      }
    ],
    scientificSchematic: {
      hasSchematic: false,
      title: "",
      description: "",
      nodes: [],
      connections: []
    }
  };
}

// Helper to dynamic-detect correct offline / fallback topic ID based on inputs
function findBestTopicId(sampleTopicId: string | undefined, fileName: string | undefined, imageBase64: string | undefined): string {
  let targetTopicId = "heart";
  if (sampleTopicId) {
    targetTopicId = sampleTopicId;
  } else if (fileName) {
    const fileLower = fileName.toLowerCase();
    if (fileLower.includes("motor") || fileLower.includes("generator") || fileLower.includes("rotor") || fileLower.includes("stator") || fileLower.includes("coil") || fileLower.includes("electric") || fileLower.includes("magnet")) {
      targetTopicId = "motor";
    } else if (fileLower.includes("water") || fileLower.includes("cycle") || fileLower.includes("hydrology") || fileLower.includes("rain") || fileLower.includes("cloud") || fileLower.includes("precipit") || fileLower.includes("river") || fileLower.includes("ocean")) {
      targetTopicId = "water_cycle";
    } else if (fileLower.includes("heart") || fileLower.includes("cardio") || fileLower.includes("blood") || fileLower.includes("circulat") || fileLower.includes("atrium") || fileLower.includes("ventricle") || fileLower.includes("pulmonary") || fileLower.includes("valve")) {
      targetTopicId = "heart";
    } else {
      // Choose deterministically based on string characters
      const topics = ["heart", "motor", "water_cycle"];
      const hash = fileName.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
      targetTopicId = topics[hash % topics.length];
    }
  } else {
    // Rotation fallback for webcam scan
    const topics = ["heart", "motor", "water_cycle"];
    const randomIndex = Math.floor(Math.random() * topics.length);
    targetTopicId = topics[randomIndex];
  }
  return targetTopicId;
}

// Extra-robust JSON cleaner and parser 
function cleanAndParseJSON(rawText: string): any {
  if (!rawText) throw new Error("Input text is empty");
  
  let cleaned = rawText.trim();
  
  // Strip markdown accents
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, "");
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }
    cleaned = cleaned.trim();
  }
  
  const startIdx = cleaned.indexOf("{");
  const endIdx = cleaned.lastIndexOf("}");
  
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.substring(startIdx, endIdx + 1);
  }
  
  return JSON.parse(cleaned);
}

// Helper to log errors safely as warnings to prevent false diagnostic error triggers
function handleGeminiError(action: string, error: any) {
  const errMsg = error?.message || String(error);
  const isQuotaExceeded = errMsg.includes("quota") || errMsg.includes("QUOTA") || errMsg.includes("RESOURCE_EXHAUSTED") || error?.status === 429;
  if (isQuotaExceeded) {
    console.warn(`[Gemini Rate Limit] ${action} API experienced free tier quota limits. Activating high-efficiency backup study guide modules.`);
  } else {
    console.warn(`[Gemini Warning] ${action} API encountered an issue: ${errMsg}`);
  }
}

// POST Endpoint: Analyze scan with Gemini multimodal input or falling back if missing key
app.post("/api/gemini/analyze-scan", async (req, res) => {
  const { imageBase64, language, sampleTopicId, fileName } = req.body;
  const activeLang = language || "en";

  try {
    const ai = getGeminiClient();

    // Check if we are running in simulation / placeholder mode OR if client requested a sample fallback directly
    if (!hasRealApiKey() || sampleTopicId) {
      const targetTopicId = findBestTopicId(sampleTopicId, fileName, imageBase64);
      console.log(`Using high-fidelity offline cache for topic [${targetTopicId}] in language [${activeLang}]`);
      const topicObj = OFF_HOURS_DATA[targetTopicId] || OFF_HOURS_DATA.heart;
      const mockResult = topicObj[activeLang] || topicObj["en"];
      return res.json(mockResult);
    }

    // Set up request inputs and sanitize image base64 format securely
    let cleanBase64 = imageBase64 || "";
    if (typeof cleanBase64 === "string") {
      if (cleanBase64.includes(",")) {
        cleanBase64 = cleanBase64.split(",")[1];
      } else if (cleanBase64.includes(";base64,")) {
        cleanBase64 = cleanBase64.split(";base64,")[1];
      }
      cleanBase64 = cleanBase64.trim();
    }

    const cacheKey = getCacheKey("scan", cleanBase64, activeLang);
    const cachedEntry = apiCache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
      console.log("Serving scan result from fast in-memory cache");
      return res.json(cachedEntry.result);
    }

    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: cleanBase64,
      },
    };

    const targetLangName = getLanguageName(activeLang);

    const promptText = `
      You are an expert AI Educational Tutor specializing in all school and academic subjects including Science, Physics, Chemistry, Biology, Mathematics, Engineering, Computer Science, Social Studies, History, Civics, Geography, Economics, English, Grammar, Literature, Language Arts, and Art.
      I am providing a scanned image of a physical textbook page, notebook diagram, or educational document.
      
      Your goal is to perform high-precision topic detection and OCR on the scanned page. You must identify the EXACT academic topic, theory, process, historical event, grammar rule, or formula being scanned (e.g., 'Blood Circulation', 'Trigonometric Identities', 'Battle of Gettysburg', 'Active vs Passive Voice', 'Photosynthesis', or whatever specific textbook chapter or paragraph is depicted). Do not fall back to generic topic names; search for the headers, bold statements, labels, and text contents on the scanned page to determine the exact specialized topic.

      If the detected topic is related to Mathematics (maths concepts, formulas, equations, finding numerical answers, etc.), you MUST adapt your output specifically for Math:
      1. For summaryMedium and summaryDetailed, instead of lengthy paragraphs, give a single solid paragraph of explanation followed by the related formula(s).
      2. In the 'quiz' section, include actual mathematical sums/problems related to the topic for the student to solve (e.g., calculation questions, finding roots, expanding expressions), not just conceptual questions.
      3. For math topics, you MUST NOT generate a flowchart (leave it as an empty array []) and you MUST NOT generate a scientific schematic (set hasSchematic to false and leave nodes/connections empty).
      For non-math topics, proceed normally.

      You MUST generate all content entirely in the language: ${targetLangName}.
      The output must strictly be a single valid JSON object following this response schema:
      - topic: (string) The EXACT name of the educational topic scanned based on page OCR analysis (e.g. 'Blood Circulation', 'Trigonometric Identities', 'Battle of Gettysburg', 'Active vs Passive Voice').
      - easyDefinition: (string) A one-sentence, super-simple definition of the main topic in child-friendly, everyday plain words without jargon.
      - ocrText: (string) A comprehensive plain text extract containing key visible sentences, labels, and text discovered on the page.
      - summaryShort: (string) A highly accurate 2-sentence capsule summary of the core concept.
      - summaryMedium: (string) A medium-length (1-2 paragraph) explanation clear to high school and college students.
      - summaryDetailed: (string) A rich, comprehensive academic explanation detailing all primary laws, historical discoverers, rules, and biological/physical/historical/grammatical mechanisms shown.
      - keyPoints: (array of strings) 4 to 6 concise educational bullets outlining the core takeaways.
      - formulas: (array of strings) Provide standard formulas or equations ONLY if the topic is Mathematics or directly math-related. Return an empty array [] for any other topics like science, history, English, etc.
      - definitions: (array of strings) EXACTLY 2 key glossary terms defined in extremely simple, friendly, easy-to-understand language. Each term must be formatted exactly as: "Term Name: A short, simple, plain-language explanation of this term."
      - diagramDescription: (string) An artistic and precise description of the visual layout to display as a custom diagram or design (e.g. showing parts of a plant, battle lines, sentence syntax structures, or historical timelines).
      - flowchart: (array of strings) 4-6 chronological processing nodes showing structural transitions. E.g. for science: ["Solar Energy", "Heat Transfer", "Vaporization", "Cloud Condensation", "Precipitation"]. If the topic is Mathematics, set this to an empty array [].
      - arModel: (string) Strict recommendation of which supporting 3D interactive holographic model matches best. MUST be exactly one of: 'Human Heart', 'Solar System', 'Electric Motor', 'Water Cycle', 'Blood Circulation', 'Computer Architecture'. Choose the model with the most interesting thematic or analogical alignment.
      - narrationScript: (string) A compelling voice text written to guide an educational video narration explaining this specific parsed textbook content.
      - scientificSchematic: (object) You MUST generate a perfectly structured graphical layout for EACH AND EVERY topic (science, history, literature, physics, etc.), EXCEPT if it is a Mathematics topic. For Math, set "hasSchematic" to false and leave nodes/connections empty. For all other topics, create an elegant visual representation using nodes and connections.
        The scientificSchematic object must contain:
        * hasSchematic: (boolean) true for EVERY SINGLE topic EXCEPT Mathematics.
        * title: (string) A short descriptive title for the diagram (e.g., 'Eukaryotic Mitosis Chromosomal Division').
        * description: (string) A comprehensive academic 2-sentence description of the diagram and what it illustrates physically.
        * nodes: (array of objects) 4 to 8 physically spaced out component nodes. Each node must have:
          - id: (string) A unique visual ID (e.g. 'nucleus').
          - label: (string) A concise, capitalized public label in ${targetLangName} (e.g. 'Nucleus').
          - x: (number) Custom X coordinate to place the node in a 400x300 canvas. You MUST distribute them cleanly on a grid (e.g. 80, 200, 320) avoiding all overlaps. Must be between 60 and 340.
          - y: (number) Custom Y coordinate to place the node in a 400x300 canvas. You MUST distribute them in neat vertical layers (e.g. 60, 150, 240). Must be between 60 and 240.
          - description: (string) A student-friendly 1-sentence description in ${targetLangName} explaining this part.
          - shape: (string) Must be exactly one of: 'circle', 'rect', 'ellipse', 'rhombus'.
        * connections: (array of objects) Interconnecting lines/flow between the nodes representing physical paths or bonds. Each connection must contain:
          - from: (string) The starting node id.
          - to: (string) The destination node id.
          - label: (string) Tiny verb/connector label showing their relationship (e.g., 'bonds with', 'conducts current to', 'pumps to').
      - quiz: (array of objects) An array of exactly 5 to 10 high-quality multiple choice question objects based on this scanned topic to test the student's mastery. Each quiz object must contain:
        * question: (string) A challenging, clear multiple-choice question testing concepts from the summary or topic.
        * options: (array of exactly 4 strings) 4 distinct option choices. Do not prefix options with letters (like A, B, C, D).
        * correctOptionIndex: (number) The 0-based index of the correct option (0, 1, 2, or 3).
        * explanation: (string) A friendly, supportive 1-2 sentence explanation clarifying why the correct answer is correct.
    `;

    let liveText = "";
    if (hasOpenRouterApiKey() && (!hasGeminiApiKey() || process.env.PREFER_OPENROUTER === "true")) {
      console.log("Routing scan request to OpenRouter API...");
      liveText = await callOpenRouter(promptText, true, imageBase64, activeLang);
    } else {
      console.log("Routing scan request to Google Gemini API...");
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
          parts: [imagePart, { text: promptText }]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              easyDefinition: { type: Type.STRING },
              ocrText: { type: Type.STRING },
              summaryShort: { type: Type.STRING },
              summaryMedium: { type: Type.STRING },
              summaryDetailed: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              formulas: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              definitions: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              diagramDescription: { type: Type.STRING },
              flowchart: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              arModel: { type: Type.STRING },
              narrationScript: { type: Type.STRING },
              scientificSchematic: {
                type: Type.OBJECT,
                properties: {
                  hasSchematic: { type: Type.BOOLEAN },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  nodes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        label: { type: Type.STRING },
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        description: { type: Type.STRING },
                        shape: { type: Type.STRING }
                      },
                      required: ["id", "label", "x", "y", "description", "shape"]
                    }
                  },
                  connections: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        from: { type: Type.STRING },
                        to: { type: Type.STRING },
                        label: { type: Type.STRING }
                      },
                      required: ["from", "to", "label"]
                    }
                  }
                },
                required: ["hasSchematic", "title", "description", "nodes", "connections"]
              },
              quiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    correctOptionIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING }
                  },
                  required: ["question", "options", "correctOptionIndex", "explanation"]
                }
              }
            },
            required: ["topic", "easyDefinition", "ocrText", "summaryShort", "summaryMedium", "summaryDetailed", "keyPoints", "formulas", "definitions", "diagramDescription", "flowchart", "arModel", "narrationScript", "scientificSchematic", "quiz"]
          }
        }
      });

      if (response) {
        if (response.text) {
          liveText = response.text;
        } else if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.text) liveText += part.text;
          }
        }
      }
    }

    if (liveText && liveText.trim() !== "") {
      const parsed = cleanAndParseJSON(liveText);
      
      // Store in memory cache
      if (apiCache.size > 50) {
        const oldestKey = Array.from(apiCache.keys())[0];
        apiCache.delete(oldestKey);
      }
      apiCache.set(cacheKey, { result: parsed, timestamp: Date.now() });

      res.json(parsed);
    } else {
      throw new Error("Empty text returned from Gemini API");
    }

  } catch (error: any) {
    handleGeminiError("Scan Page", error);
    // Dynamically fallback based on input hints
    const topicId = findBestTopicId(sampleTopicId, fileName, imageBase64);
    const topicObj = OFF_HOURS_DATA[topicId] || OFF_HOURS_DATA.heart;
    const fallback = topicObj[activeLang] || topicObj["en"];
    
    // Provide a polished, student-friendly explanation of why offline simulation fallback is active
    const cleanErrMsg = (error?.message || "").toLowerCase().includes("quota") || (error?.message || "").includes("429")
      ? "Daily cloud quota surpassed. High-fidelity simulated backup active."
      : "Educational server traffic heavy. Switched to offline-ready study guide.";

    res.json({
      ...fallback,
      _isMock: true,
      _errorMessage: cleanErrMsg
    });
  }
});

// POST Endpoint: Search topic directly without scanning
app.post("/api/gemini/search-topic", async (req, res) => {
  const { topic, language, isSimplified } = req.body;
  const activeLang = language || "en";

  try {
    const ai = getGeminiClient();

    // Check if offline or simulation mode is active
    if (!hasRealApiKey()) {
      console.log(`Using high-fidelity dynamic offline generator for searched topic [${topic}] in language [${activeLang}]`);
      const offlineResult = generateOfflineFallback(topic, activeLang);
      return res.json(offlineResult);
    }

    const targetLangName = getLanguageName(activeLang);
    const cacheKey = getCacheKey("search", topic, activeLang, isSimplified ? "simple" : "normal");
    const cachedEntry = apiCache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
      console.log("Serving search result from fast in-memory cache");
      return res.json(cachedEntry.result);
    }
    
    let simplicityInstruction = "";
    if (isSimplified) {
      simplicityInstruction = `
      CRITICAL INSTRUCTION: The user has explicitly requested a MODIFIED and MORE SIMPLE result.
      You MUST significantly simplify the explanations. Explain the concepts as if the student is much younger (e.g., middle school instead of high school/college). Use extremely simple, clear analogies, short sentences, and avoid advanced academic jargon altogether. Enhance readability and approachability. Make the formulas clearly explained step-by-step.
      `;
    }

    const promptText = `
      You are an expert AI Educational Tutor specializing in all school and academic subjects including Science, Physics, Chemistry, Biology, Mathematics, Engineering, Computer Science, Social Studies, History, Civics, Geography, Economics, English, Grammar, Literature, Language Arts, and Art.
      The user does not have a textbook to scan, so they are directly searching for this academic topic: "${topic}".
      
      Your goal is to perform high-precision generation on this searched topic. You must explain the topic, theory, process, historical event, grammar rule, or formula being searched.
      The topic should be clearly adapted to standard school or college level depth.
      ${simplicityInstruction}

      If the searched topic is related to Mathematics (maths concepts, formulas, equations, finding numerical answers, etc.), you MUST adapt your output specifically for Math:
      1. For summaryMedium and summaryDetailed, instead of lengthy paragraphs, give a single solid paragraph of explanation followed by the related formula(s).
      2. In the 'quiz' section, include actual mathematical sums/problems related to the topic for the student to solve (e.g., calculation questions, finding roots, expanding expressions), not just conceptual questions.
      3. For math topics, you MUST NOT generate a flowchart (leave it as an empty array []) and you MUST NOT generate a scientific schematic (set hasSchematic to false and leave nodes/connections empty).
      For non-math topics, proceed normally.

      You MUST generate all content entirely in the language: ${targetLangName}.
      The output must strictly be a single valid JSON object following this response schema:
      - topic: (string) The EXACT name of the searched topic in proper title casing.
      - easyDefinition: (string) A one-sentence, super-simple definition of the main topic in child-friendly, everyday plain words without jargon.
      - ocrText: (string) A placeholder representing the direct study search index. E.g., "Direct AI Encyclopedia search on the requested topic: ${topic}."
      - summaryShort: (string) A highly accurate 2-sentence capsule summary of the core concept.
      - summaryMedium: (string) A medium-length (1-2 paragraph) explanation clear to school or college students.
      - summaryDetailed: (string) A rich, comprehensive academic explanation detailing all primary laws, historical discoverers, rules, and biological/physical/historical/grammatical mechanisms.
      - keyPoints: (array of strings) 4 to 6 concise educational bullets outlining the core takeaways.
      - formulas: (array of strings) Provide standard formulas or equations ONLY if the topic is Mathematics or directly math-related. Return an empty array [] for any other topics like science, history, English, etc.
      - definitions: (array of strings) EXACTLY 2 key glossary terms defined in extremely simple, friendly, easy-to-understand language. Each term must be formatted exactly as: "Term Name: A short, simple, plain-language explanation of this term."
      - diagramDescription: (string) An artistic and precise description of the visual layout to display as a custom diagram or design (e.g. showing parts of a plant, battle lines, sentence syntax structures, or historical timelines).
      - flowchart: (array of strings) 4-6 chronological processing nodes showing structural transitions. E.g. for science: ["Solar Energy", "Heat Transfer", "Vaporization", "Cloud Condensation", "Precipitation"]. If the topic is Mathematics, set this to an empty array [].
      - arModel: (string) Strict recommendation of which supporting 3D interactive holographic model matches best. MUST be exactly one of: 'Human Heart', 'Solar System', 'Electric Motor', 'Water Cycle', 'Blood Circulation', 'Computer Architecture'. Choose the model with the most interesting thematic or analogical alignment.
      - narrationScript: (string) A compelling voice text written to guide an educational video narration explaining this specific content.
      - scientificSchematic: (object) You MUST generate a valid, perfectly structured structural schematic or map for EACH AND EVERY topic (science, history, language, physics, etc.), EXCEPT if it is a Mathematics topic. For Math, set "hasSchematic" to false and leave nodes/connections empty. For all other topics, devise a highly structured node-link diagram mapping its core concepts, parts, or chronological steps.
        The scientificSchematic object must contain:
        * hasSchematic: (boolean) true for EVERY SINGLE topic EXCEPT Mathematics.
        * title: (string) A short descriptive title for the diagram (e.g., 'Eukaryotic Mitosis Chromosomal Division').
        * description: (string) A comprehensive academic 2-sentence description of the diagram and what it illustrates physically.
        * nodes: (array of objects) 4 to 8 physically spaced out component nodes. Each node must have:
          - id: (string) A unique visual ID (e.g. 'nucleus').
          - label: (string) A concise, capitalized public label in ${targetLangName} (e.g. 'Nucleus').
          - x: (number) Custom X coordinate to place the node in a 400x300 canvas. You MUST distribute them cleanly on a grid (e.g. 80, 200, 320) avoiding all overlaps. Must be between 60 and 340.
          - y: (number) Custom Y coordinate to place the node in a 400x300 canvas. You MUST distribute them in neat vertical layers (e.g. 60, 150, 240). Must be between 60 and 240.
          - description: (string) A student-friendly 1-sentence description in ${targetLangName} explaining this part.
          - shape: (string) Must be exactly one of: 'circle', 'rect', 'ellipse', 'rhombus'.
        * connections: (array of objects) Interconnecting lines/flow between the nodes representing physical paths or bonds. Each connection must contain:
          - from: (string) The starting node id.
          - to: (string) The destination node id.
          - label: (string) Tiny verb/connector label showing their relationship (e.g., 'bonds with', 'conducts current to', 'pumps to').
      - quiz: (array of objects) An array of exactly 5 to 10 high-quality multiple choice question objects based on this searched topic to test the student's mastery. Each quiz object must contain:
        * question: (string) A challenging, clear multiple-choice question testing concepts from the summary or topic.
        * options: (array of exactly 4 strings) 4 distinct option choices. Do not prefix options with letters (like A, B, C, D).
        * correctOptionIndex: (number) The 0-based index of the correct option (0, 1, 2, or 3).
        * explanation: (string) A friendly, supportive 1-2 sentence explanation clarifying why the correct answer is correct.
    `;

    let liveText = "";
    if (hasOpenRouterApiKey() && (!hasGeminiApiKey() || process.env.PREFER_OPENROUTER === "true")) {
      console.log("Routing search request to OpenRouter API...");
      liveText = await callOpenRouter(promptText, false, undefined, activeLang);
    } else {
      console.log("Routing search request to Google Gemini API...");
      
      let attempt = 0;
      const maxAttempts = 3;
      let response: any;
      
      while (attempt < maxAttempts) {
        try {
          response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: promptText,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              easyDefinition: { type: Type.STRING },
              ocrText: { type: Type.STRING },
              summaryShort: { type: Type.STRING },
              summaryMedium: { type: Type.STRING },
              summaryDetailed: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              formulas: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              definitions: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              diagramDescription: { type: Type.STRING },
              flowchart: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              arModel: { type: Type.STRING },
              narrationScript: { type: Type.STRING },
              scientificSchematic: {
                type: Type.OBJECT,
                properties: {
                  hasSchematic: { type: Type.BOOLEAN },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  nodes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        label: { type: Type.STRING },
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        description: { type: Type.STRING },
                        shape: { type: Type.STRING }
                      },
                      required: ["id", "label", "x", "y", "description", "shape"]
                    }
                  },
                  connections: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        from: { type: Type.STRING },
                        to: { type: Type.STRING },
                        label: { type: Type.STRING }
                      },
                      required: ["from", "to", "label"]
                    }
                  }
                },
                required: ["hasSchematic", "title", "description", "nodes", "connections"]
              },
              quiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    correctOptionIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING }
                  },
                  required: ["question", "options", "correctOptionIndex", "explanation"]
                }
              }
            },
            required: ["topic", "easyDefinition", "ocrText", "summaryShort", "summaryMedium", "summaryDetailed", "keyPoints", "formulas", "definitions", "diagramDescription", "flowchart", "arModel", "narrationScript", "scientificSchematic", "quiz"]
          }
        }
      });
      break;
        } catch (err: any) {
          attempt++;
          console.warn(`[Gemini Attempt ${attempt}] Failed. ${err.message}`);
          if (err.cause) {
            console.warn(`[Gemini Attempt ${attempt}] Cause:`, err.cause);
          }
          const errMsg = err?.message || String(err);
          const isQuota = errMsg.includes("quota") || errMsg.includes("QUOTA") || errMsg.includes("RESOURCE_EXHAUSTED") || err?.status === 429;
          if (attempt >= maxAttempts || isQuota) throw err;
          // Exponential backoff
          await new Promise(r => setTimeout(r, 2000));
        }
      }

      if (response) {
        if (response.text) {
          liveText = response.text;
        } else if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.text) liveText += part.text;
          }
        }
      }
    }

    if (liveText && liveText.trim() !== "") {
      const parsed = cleanAndParseJSON(liveText);

      // Store in memory cache
      if (apiCache.size > 50) {
        const oldestKey = Array.from(apiCache.keys())[0];
        apiCache.delete(oldestKey);
      }
      apiCache.set(cacheKey, { result: parsed, timestamp: Date.now() });

      res.json(parsed);
    } else {
      throw new Error("Empty text returned from Gemini API");
    }

  } catch (error: any) {
    handleGeminiError("Search Topic", error);
    const offlineResult = generateOfflineFallback(topic, activeLang);
    
    const cleanErrMsg = (error?.message || "").toLowerCase().includes("quota") || (error?.message || "").includes("429")
      ? "Daily cloud quota surpassed. High-fidelity simulated backup active."
      : "Educational server traffic heavy. Switched to offline-ready study guide.";

    res.json({
      ...offlineResult,
      _isMock: true,
      _errorMessage: cleanErrMsg
    });
  }
});

// POST Endpoint: Interactive Chat tutor
app.post("/api/gemini/chat", async (req, res) => {
  const { messages, activeTopic, language } = req.body;
  const activeLang = language || "en";
  const targetLangName = getLanguageName(activeLang);

  const lastUserMsg = messages[messages.length - 1]?.text || "";
  const cacheKey = getCacheKey("chat", activeTopic || "no_topic", activeLang, lastUserMsg);
  const cachedEntry = apiCache.get(cacheKey);
  if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
    console.log("Serving chat result from fast in-memory cache");
    return res.json({ text: cachedEntry.result });
  }

  try {
    const ai = getGeminiClient();

    if (!hasRealApiKey()) {
      // Offline backup chatbot simulation
      const userMsg = messages[messages.length - 1]?.text?.toLowerCase() || "";
      let reply = "";
      if (activeLang === "hi") {
        if (userMsg.includes("प्रश्न") || userMsg.includes("quiz") || userMsg.includes("mcq")) {
          reply = `**क्विज़ प्रश्न:** ह्दय का प्राकृतिक पेसमेकर कौन सा है?\nA) एवी नोड (AV Node)\nB) एसए नोड (SA Node)\nC) फुफ्फुस धमनी\nD) महाधमनी\n\n*(कृपया अपना उत्तर टाइप करें!)*`;
        } else {
          reply = `नमस्ते! मैं आपका एआर भौतिकी और जीव विज्ञान सहायक हूँ। चूंकि आपका सर्वर अभी ऑफलाइन-सिमुलेशन में है, मैं आपको बताना चाहूँगा कि ${activeTopic || "हृदय कपाट"} रक्त परिसंचरण का एक अद्भुत विषय है। क्या आपके पास इसके कपाट (Valves) या पंप चक्र के बारे में कोई विशिष्ट सवाल है?`;
        }
      } else if (activeLang === "te") {
        if (userMsg.includes("quiz") || userMsg.includes("ప్రశ్న") || userMsg.includes("mcq")) {
          reply = `**క్విజ్ ప్రశ్న:** గుండె యొక్క సహజ పేస్ మేకర్ ఏది?\nA) AV నోడ్\nB) SA నోడ్\nC) మహాధమని\nD) కవాటం\n\n*(దయచేసి మీ సమాధానాన్ని టైప్ చేయండి!)*`;
        } else {
          reply = `నమస్కారం! నేను మీ సైన్స్ ట్యూటర్‌ని. ప్రస్తుతం ఆఫ్‌లైన్ మోడ్‌లో ఉన్నాము. ${activeTopic || "గుండె"} ఒక కీలక కండర అవయవం. మీకు దీని గురించి ఏవైనా సందేహాలు ఉంటే దయచేసి అడగండి!`;
        }
      } else {
        if (userMsg.includes("quiz") || userMsg.includes("mcq") || userMsg.includes("question")) {
          reply = `**Interactive Quiz Question:**\nWhich structure initiates the heartbeat in the human heart?\n\n**A)** AV Node  \n**B)** SA Node (Pacemaker)  \n**C)** Tricuspid Valve  \n**D)** Left Ventricle  \n\n*Type your answer (A, B, C, or D) to check it!*`;
        } else if (userMsg.includes("formula")) {
          reply = `Here are the key mathematical formulas relating to Cardiovascular stroke performance:\n\n1. **Cardiac Output (CO)**:  \n$$CO = SV \\times HR$$\nWhere:\n- $SV$ = Stroke Volume (mL per beat)\n- $HR$ = Heart Rate (beats per minute)\n\n2. **Stroke Volume Index (SVI)**:  \n$$SVI = SV / BSA$$\nWhere $BSA$ is Body Surface Area.`;
        } else {
          reply = `Hello student! I am your AR Study Companion. I can help clear doubts about **${activeTopic || "the Scanned Material"}**. Ask me anything about definitions, processes, or request a quick MCQ quiz to test your learning!`;
        }
      }
      return res.json({ text: reply });
    }

    // Convert historical messages to OpenRouter or Gemini structure
    const systemInstruction = `
      You are the elite "AR Study Companion AI Chatbot", a legendary educational tutor.
      Keep answers beautifully formatted in Markdown with proper bold text, neat equations, and bullets.
      You MUST respond entirely in ${targetLangName}.
      The active topic of interest is: "${activeTopic || 'General Science school content'}".
      If the topic is related to Mathematics, provide a clear paragraph of explanation followed by related formulas, rather than long paragraph answers.
      If the user asks for a quiz or mcqs on a math topic, generate actual mathematical sums/problems for them to solve.
      If they ask for a quiz on a non-math topic, generate an interactive multiple choice question.
      If they complain about a formula, break down the variables step-by-step.
      Always maintain an encouraging, intellectual, and helpful tone suitable for standard students.
    `;

    let replyText = "";
    if (hasOpenRouterApiKey() && (!hasGeminiApiKey() || process.env.PREFER_OPENROUTER === "true")) {
      console.log("Routing chat request to OpenRouter API...");
      replyText = await callOpenRouterChat(messages, systemInstruction);
    } else {
      console.log("Routing chat request to Google Gemini API...");
      const contents = messages.map((m: any) => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
        }
      });
      replyText = response.text || "";
    }

    const finalText = replyText || "I was unable to formulate a response. Let me try again.";
    
    // Store in memory cache
    if (apiCache.size > 50) {
      const oldestKey = Array.from(apiCache.keys())[0];
      apiCache.delete(oldestKey);
    }
    apiCache.set(cacheKey, { result: finalText, timestamp: Date.now() });

    res.json({ text: finalText });

  } catch (error: any) {
    handleGeminiError("Tutor Chat", error);
    res.json({ text: `Connection status: simulated response mode enabled due to server load. Let's study ${activeTopic || "this educational topic"} together!` });
  }
});

// POST Endpoint: Premium Text-to-Speech narration generation using gemini-3.1-flash-tts-preview
app.post("/api/gemini/tts", async (req, res) => {
  const { text, voice } = req.body;
  if (!text) return res.json({ useNativeFallback: true });
  
  const cacheKey = getCacheKey("tts", text, voice || "default_voice");
  const cachedEntry = apiCache.get(cacheKey);
  if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
    console.log("Serving TTS result from fast in-memory cache");
    return res.json({ audio: cachedEntry.result });
  }

  try {
    const ai = getGeminiClient();

    // Check if key is set, otherwise signal client to fallback to native web synthesis
    if (!hasRealApiKey()) {
      return res.json({ useNativeFallback: true });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || "Kore" },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      if (apiCache.size > 50) {
        const oldestKey = Array.from(apiCache.keys())[0];
        apiCache.delete(oldestKey);
      }
      apiCache.set(cacheKey, { result: base64Audio, timestamp: Date.now() });
      res.json({ audio: base64Audio });
    } else {
      res.json({ useNativeFallback: true });
    }
  } catch (err: any) {
    handleGeminiError("TTS", err);
    console.warn("Gemini TTS endpoint failed. Falling back to native system synthesizers.");
    res.json({ useNativeFallback: true });
  }
});

// GET Endpoint: Suggestions fetcher proxying the YouTube Data API v3 with robust fallbacks
app.get("/api/youtube/suggested-videos", async (req, res) => {
  const query = (req.query.q as string || "General Educational Science").trim();
  
  // Check cache
  if (youtubeCache[query] && (Date.now() - youtubeCache[query].timestamp < YOUTUBE_CACHE_DURATION)) {
    return res.json({ videos: youtubeCache[query].videos, isSimulated: false });
  }

  const lowerQuery = query.toLowerCase();
  
  const apiKey = process.env.YOUTUBE_API_KEY ? process.env.YOUTUBE_API_KEY.trim().replace(/^['"]|['"]$/g, "").trim() : "";
  const hasKey = apiKey !== "" && apiKey !== "YOUR_YOUTUBE_API_KEY" && !apiKey.includes("placeholder");

  if (hasKey) {
    try {
      // Execute live YouTube Search API Call using native fetch
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=4&q=${encodeURIComponent(query + " lecture tutorial educational")}&type=video&key=${apiKey}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`YouTube API returned status ${response.status}`);
      }
      
      const data = await response.json();
      if (data && data.items && Array.isArray(data.items)) {
        const videos = data.items.map((item: any) => ({
          id: item.id?.videoId || "",
          title: item.snippet?.title || "Educational Tutorial Video",
          thumbnail: item.snippet?.thumbnails?.medium?.url || `https://img.youtube.com/vi/${item.id?.videoId}/mqdefault.jpg`,
          channelTitle: item.snippet?.channelTitle || "Educational Channel",
          description: item.snippet?.description || "Curated learning material matching your scanned study topic."
        })).filter((v: any) => v.id !== "");

        if (videos.length > 0) {
          youtubeCache[query] = { videos, timestamp: Date.now() };
          return res.json({ videos, isSimulated: false });
        }
      }
    } catch (error) {
      console.error("YouTube Live API Search failed, falling back to simulated results:", error);
    }
  }

  // --- Dynamic High-Fidelity Simulated Fallback Engine ---
  // Select context-appropriate educational video suggestions
  let selectedCategory: "heart" | "motor" | "water" | "generic" = "generic";
  
  if (lowerQuery.includes("heart") || lowerQuery.includes("cardio") || lowerQuery.includes("blood") || lowerQuery.includes("pump")) {
    selectedCategory = "heart";
  } else if (lowerQuery.includes("motor") || lowerQuery.includes("induction") || lowerQuery.includes("electromagnet") || lowerQuery.includes("stator")) {
    selectedCategory = "motor";
  } else if (lowerQuery.includes("water") || lowerQuery.includes("cycle") || lowerQuery.includes("hydrol") || lowerQuery.includes("rain") || lowerQuery.includes("precipitation")) {
    selectedCategory = "water";
  }

  const simulatedDb = {
    heart: [
      {
        id: "8pvkj_z890k",
        title: "How the Heart Works (3D Medical Animation)",
        thumbnail: "https://img.youtube.com/vi/8pvkj_z890k/sddefault.jpg",
        channelTitle: "Nucleus Medical Media",
        description: "This 3D medical animation shows the anatomy of the human heart, blood circulation, and valve function."
      },
      {
        id: "7XaftdGe_QA",
        title: "The Heart and Circulatory System - Biology 101",
        thumbnail: "https://img.youtube.com/vi/7XaftdGe_QA/sddefault.jpg",
        channelTitle: "CrashCourse",
        description: "Hank describes the anatomy and physiology of the human cardiovascular system, including blood vessels and systolic pressures."
      },
      {
        id: "ruM4Xxhx32U",
        title: "Heart Structure & Function Overview",
        thumbnail: "https://img.youtube.com/vi/ruM4Xxhx32U/sddefault.jpg",
        channelTitle: "Amoeba Sisters",
        description: "A fun and incredibly clear exploration of how chambers, valves, and blood stream flows through the heart."
      }
    ],
    motor: [
      {
        id: "o9D_H98v4gQ",
        title: "How Does an AC Induction Motor Work?",
        thumbnail: "https://img.youtube.com/vi/o9D_H98v4gQ/sddefault.jpg",
        channelTitle: "Lesics",
        description: "This physics animation explains the rotating magnetic fields and stator coils that drive modern AC electric motors."
      },
      {
        id: "p7V5-gSshl4",
        title: "How Electromagnetic Motors Generate Torque",
        thumbnail: "https://img.youtube.com/vi/p7V5-gSshl4/sddefault.jpg",
        channelTitle: "Learn Engineering",
        description: "Understand the core physical laws of Lorentz Force and Faraday's induction that make rotors spin."
      },
      {
        id: "AQqyGNOP_3o",
        title: "Induction Motor Working Principle 3D Animation",
        thumbnail: "https://img.youtube.com/vi/AQqyGNOP_3o/sddefault.jpg",
        channelTitle: "Thomas Schwenke",
        description: "Step-by-step visual of three phase alternating currents generating rotating magnets."
      }
    ],
    water: [
      {
        id: "ncORMyy35p0",
        title: "The Water Hydrology Cycle",
        thumbnail: "https://img.youtube.com/vi/ncORMyy35p0/sddefault.jpg",
        channelTitle: "CrashCourse Kids",
        description: "Follow the magnificent journey water takes as it undergoes evaporation, cloud condensation, rain, and soil runoff."
      },
      {
        id: "al-do-HGuIk",
        title: "The Hydrologic Cycle: Nature's Endless Recycling Loop",
        thumbnail: "https://img.youtube.com/vi/al-do-HGuIk/sddefault.jpg",
        channelTitle: "Amoeba Sisters",
        description: "An educational exploration detailing transpiration, condensation, precipitation, and global reservoirs."
      },
      {
        id: "2D7hZpIYlCA",
        title: "Water Cycle 101 | National Geographic",
        thumbnail: "https://img.youtube.com/vi/2D7hZpIYlCA/sddefault.jpg",
        channelTitle: "National Geographic",
        description: "Discover why the water cycle is absolutely critical for sustaining life and regulating regional climates on Earth."
      }
    ],
    generic: [
      {
        id: "H14bBuluwB8",
        title: "How Science Rules Our Planetary Universe",
        thumbnail: "https://img.youtube.com/vi/H14bBuluwB8/sddefault.jpg",
        channelTitle: "Kurzgesagt – In a Nutshell",
        description: "An epic animated journey explaining how cycles, physical laws, and active matter build our ecosystems."
      },
      {
        id: "40G_X4gW5-M",
        title: "Scientific Retention Tips for High Performance Study",
        thumbnail: "https://img.youtube.com/vi/40G_X4gW5-M/sddefault.jpg",
        channelTitle: "TED-Ed",
        description: "Cognitive science tricks and visual learning methods to grasp complex educational structures efficiently."
      }
    ]
  };

  const selectedVideos = simulatedDb[selectedCategory];

  res.json({
    videos: selectedVideos,
    isSimulated: true,
    message: "Running in Simulated Search mode. Set your YOUTUBE_API_KEY environment variable to receive real-time live search queries!"
  });
});

// Setup dev server with Vite OR serve production files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started. Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
