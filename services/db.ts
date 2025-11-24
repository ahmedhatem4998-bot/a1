import { KBItem, ChatLog, Feedback } from '../types';

// Initial Seed Data (e-stock Technical Support Context)
const INITIAL_KB: KBItem[] = [
  {
    id: '1',
    question: 'نسيت كلمة السر',
    answer: 'ولا يهمك، تقدر تعمل استعادة لكلمة السر من شاشة الدخول. اضغط على "نسيت كلمة السر" وهيبعتلك كود على موبايلك.',
    tags: ['password', 'login', 'access']
  },
  {
    id: '2',
    question: 'ازاي اربط الـ API',
    answer: 'لربط الـ API، ادخل على لوحة التحكم > الإعدادات > مفاتيح الربط (API Keys). انسخ المفتاح وحطه في إعدادات متجرك الإلكتروني.',
    tags: ['api', 'integration', 'setup']
  },
  {
    id: '3',
    question: 'النظام تقيل او معلق',
    answer: 'جرب تعمل تحديث للصفحة (Refresh). لو لسه المشكلة موجودة، امسح الكاش (Cache) بتاع المتصفح. لو استمرت، بلغنا فوراً.',
    tags: ['performance', 'slow', 'bug']
  },
  {
    id: '4',
    question: 'اسعار الباقات',
    answer: 'عندنا باقة "ستارتر" مجانية، وباقة "بيزنس" بـ ٥٠٠ جنيه شهرياً بتديك مخازن غير محدودة وتقارير متقدمة.',
    tags: ['pricing', 'subscription', 'plans']
  },
  {
    id: '5',
    question: 'طرق الدفع المتاحة',
    answer: 'متاح الدفع بفيزا، ماستركارد، فودافون كاش، أو تحويل بنكي مباشر لحساب الشركة.',
    tags: ['payment', 'visa', 'billing']
  }
];

const KEYS = {
  KB: 'masri_agent_kb',
  LOGS: 'masri_agent_logs',
  FEEDBACK: 'masri_agent_feedback'
};

export const db = {
  getKB: (): KBItem[] => {
    const data = localStorage.getItem(KEYS.KB);
    return data ? JSON.parse(data) : INITIAL_KB;
  },

  saveKB: (items: KBItem[]) => {
    localStorage.setItem(KEYS.KB, JSON.stringify(items));
  },

  searchKB: (query: string): string | null => {
    const items = db.getKB();
    const q = query.toLowerCase();
    // Simple fuzzy match simulation
    const match = items.find(item => 
      item.question.includes(q) || 
      q.includes(item.question) ||
      item.tags.some(t => q.includes(t))
    );
    return match ? match.answer : null;
  },

  getLogs: (): ChatLog[] => {
    const data = localStorage.getItem(KEYS.LOGS);
    return data ? JSON.parse(data) : [];
  },

  addLog: (log: ChatLog) => {
    const logs = db.getLogs();
    logs.unshift(log); // Newest first
    localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
  },

  getFeedback: (): Feedback[] => {
    const data = localStorage.getItem(KEYS.FEEDBACK);
    return data ? JSON.parse(data) : [];
  },

  addFeedback: (feedback: Feedback) => {
    const items = db.getFeedback();
    items.unshift(feedback);
    localStorage.setItem(KEYS.FEEDBACK, JSON.stringify(items));
  }
};