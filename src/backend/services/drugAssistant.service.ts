import { GoogleGenAI } from '@google/genai';
import {
  ASSISTANT_SYSTEM_PROMPT,
  MANDATORY_DISCLAIMER,
} from '@/server/assistantSystemPrompt';
import { AssistantQueryInput, AssistantQuerySchema } from '../validators/assistant.validators';

// Curated knowledge base fallback (when offline or API limit reached)
const FALLBACK_KNOWLEDGE_BASE = [
  {
    keywords: ['ميتفورمين', 'metformin', 'كلى', 'renal', 'egfr', 'lactic'],
    reply: {
      ar: 'الميتفورمين (Biguanide) يقلل استحداث الجلوكوز في الكبد ويحسّن حساسية الخلايا الطرفية للأنسولين. يُطرح الدواء دون تغيير عبر الكلى؛ لذا فإن انخفاض معدل الترشيح الكبيبي (eGFR < 30 mL/min/1.73m²) يُعد مانع استعمال لتجنب خطر الحماض اللاكتيكي.',
      en: 'Metformin (a biguanide) reduces hepatic gluconeogenesis and improves peripheral insulin sensitivity. Because it is cleared unchanged renally, severe renal impairment (eGFR < 30 mL/min/1.73m²) is a contraindication due to lactic acidosis risk.',
    },
    references: [
      { title: 'DailyMed — Metformin Official Label', url: 'https://dailymed.nlm.nih.gov/dailymed/' },
      { title: 'JFDA — المؤسسة العامة للغذاء والدواء', url: 'https://www.jfda.jo/' },
    ],
  },
  {
    keywords: ['سيبروفلوكساسين', 'ciprofloxacin', 'كالسيوم', 'حديد', 'calcium', 'iron', 'كينولون'],
    reply: {
      ar: 'تتفاعل المضادات الحيوية من فئة الفلوروكينولون (مثل السيبروفلوكساسين) في الجهاز الهضمي مع الأيونات ثنائية وثلاثية التكافؤ (الكالسيوم، الحديد، المغنيسيوم) مكوّنة مركبات مخلبية غير قابلة للامتصاص. يُنصح تعليمياً بتناول الدواء قبل ساعتين أو بعد 6 ساعات من هذه المكملات.',
      en: 'Fluoroquinolones (such as ciprofloxacin) form insoluble chelation complexes in the GI tract with divalent and trivalent cations (calcium, iron, magnesium), markedly reducing absorption. Separate dosing by 2 hours before or 6 hours after supplements.',
    },
    references: [
      { title: 'MedlinePlus — Drug Information', url: 'https://medlineplus.gov/druginformation.html' },
      { title: 'DailyMed — Ciprofloxacin Labeling', url: 'https://dailymed.nlm.nih.gov/dailymed/' },
    ],
  },
  {
    keywords: ['وارفارين', 'warfarin', 'تداخل', 'interaction', 'inr', 'cyp'],
    reply: {
      ar: 'الوارفارين مضاد تخثر يعمل عبر تثبيط اختزال فيتامين K (VKORC1). يمتلك نافذة علاجية ضيقة ويُستقلب أساساً عبر إنزيم الكبد CYP2C9؛ لذلك ترفع مثبطات هذا الإنزيم (مثل الميترونيدازول) قيمة INR وخطر النزيف، بينما تقلل المحفزات (مثل الريفامبيسين) فعاليته.',
      en: 'Warfarin inhibits vitamin K epoxide reductase (VKORC1). It has a narrow therapeutic index and undergoes hepatic metabolism primarily via CYP2C9. Enzyme inhibitors elevate INR and bleeding risk, whereas inducers reduce anticoagulant effect.',
    },
    references: [
      { title: 'DailyMed — Warfarin Prescribing Info', url: 'https://dailymed.nlm.nih.gov/dailymed/' },
      { title: 'MedlinePlus — Drug Interactions', url: 'https://medlineplus.gov/druginformation.html' },
    ],
  },
  {
    keywords: ['مضاد', 'antibiotic', 'اموكسيسيلين', 'amoxicillin', 'بيتالاكتام', 'lactam'],
    reply: {
      ar: 'مضادات البيتالاكتام (مثل الأموكسيسيلين والسيفالوسبورينات) تثبط تصنيع جدار الخلية البكتيرية عبر الارتباط ببروتينات PBP. يعتمد نشاطها القاتل للبكتيريا على الزمن الذي يبقى فيه تركيز الدواء الحر فوق التركيز المثبط الأدنى (fT > MIC).',
      en: 'Beta-lactam antibiotics (such as amoxicillin and cephalosporins) inhibit bacterial cell-wall synthesis by binding penicillin-binding proteins (PBPs). Their bactericidal activity is time-dependent (fT > MIC).',
    },
    references: [
      { title: 'WHO Essential Medicines List (eEML)', url: 'https://list.essentialmeds.org/' },
      { title: 'PubMed — Clinical Literature', url: 'https://pubmed.ncbi.nlm.nih.gov/' },
    ],
  },
];

export interface AssistantResponseDTO {
  reply: { ar: string; en: string } | string;
  references: Array<{ title: string; url: string }>;
  disclaimer: { ar: string; en: string };
  engine: 'gemini-ai' | 'knowledge-base-fallback';
}

export class DrugAssistantService {
  private aiClient: GoogleGenAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim().length > 10) {
      try {
        this.aiClient = new GoogleGenAI({ apiKey });
      } catch (err) {
        console.warn('Failed to initialize GoogleGenAI client, will use knowledge base fallback:', err);
      }
    }
  }

  async ask(rawInput: unknown): Promise<AssistantResponseDTO> {
    const input: AssistantQueryInput = AssistantQuerySchema.parse(rawInput);
    const lang = input.language || 'ar';

    // 1. Try Gemini Live AI if client is configured
    if (this.aiClient) {
      try {
        const response = await this.aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [{ text: `${ASSISTANT_SYSTEM_PROMPT}\n\nStudent question in ${lang}: ${input.prompt}` }],
            },
          ],
        });

        const replyText = response.text || '';
        if (replyText.trim().length > 0) {
          return {
            reply: replyText,
            references: [
              { title: 'DailyMed (NLM/NIH)', url: 'https://dailymed.nlm.nih.gov' },
              { title: 'JFDA Drug Information', url: 'https://www.jfda.jo' },
              { title: 'WHO Essential Medicines List', url: 'https://list.essentialmeds.org' },
            ],
            disclaimer: MANDATORY_DISCLAIMER,
            engine: 'gemini-ai',
          };
        }
      } catch (err) {
        console.warn('Gemini AI call failed, falling back to knowledge base:', err);
      }
    }

    // 2. Fallback to curated pharmacological knowledge base
    const normalizedPrompt = input.prompt.toLowerCase();
    const match = FALLBACK_KNOWLEDGE_BASE.find((entry) =>
      entry.keywords.some((kw) => normalizedPrompt.includes(kw.toLowerCase()))
    );

    if (match) {
      return {
        reply: match.reply[lang] || match.reply.ar,
        references: match.references,
        disclaimer: MANDATORY_DISCLAIMER,
        engine: 'knowledge-base-fallback',
      };
    }

    // Generic educational guidance fallback
    const defaultReply =
      lang === 'en'
        ? 'Pharmacology concepts cover pharmacokinetics (ADME), pharmacodynamics (receptors & signaling), and drug interactions. For specific clinical monographs, please consult verified references such as DailyMed, JFDA, or WHO eEML.'
        : 'تشمل مبادئ علم الأدوية الحركية الدوائية (الامتصاص والتوزيع والأيض والإطراح) والتأثيرات الدوائية والتداخلات. للاطلاع على النشرات الدوائية المعتمدة، يرجى مراجعة المصادر الرسمية مثل المؤسسة العامة للغذاء والدواء (JFDA) أو DailyMed.';

    return {
      reply: defaultReply,
      references: [
        { title: 'Jordan Food and Drug Administration (JFDA)', url: 'https://www.jfda.jo' },
        { title: 'DailyMed (NIH / NLM)', url: 'https://dailymed.nlm.nih.gov' },
        { title: 'WHO Essential Medicines List', url: 'https://list.essentialmeds.org' },
      ],
      disclaimer: MANDATORY_DISCLAIMER,
      engine: 'knowledge-base-fallback',
    };
  }
}

export const drugAssistantService = new DrugAssistantService();
