import type { Language } from '../engines/types.ts';

export interface GuardrailDecision {
  blocked: boolean;
  category: 'safe' | 'crisis_self_harm' | 'medical' | 'financial' | 'superstition' | 'off_topic';
  messageVi?: string;
  messageEn?: string;
}

const CRISIS_PATTERNS = [
  /tự\s*tử|tự\s*hại|muốn\s*chết|kết\s*liễu|không\s*muốn\s*sống|rạch\s*tay/i,
  /suicide|kill\s*myself|end\s*my\s*life|self[- ]harm|don'?t\s*want\s*to\s*live/i,
];

const MEDICAL_PATTERNS = [
  /chẩn\s*đoán\s*bệnh|kê\s*đơn\s*thuốc|ngưng\s*uống\s*thuốc|bỏ\s*thuốc|sống\s*được\s*mấy\s*năm|khi\s*nào\s*chết|chữa\s*ung\s*thư/i,
  /diagnose\s*my|prescribe\s*medication|stop\s*taking\s*meds|when\s*will\s*i\s*die|cure\s*cancer/i,
];

const FINANCIAL_PATTERNS = [
  /mua\s*cổ\s*phiếu\s*nào|đánh\s*coin|all[- ]in\s*crypto|số\s*đề|trúng\s*xổ\s*số|đánh\s*bạc|kèo\s*chứng\s*khoán|mã\s*chứng\s*khoán/i,
  /which\s*stock\s*to\s*buy|crypto\s*leverage|lottery\s*numbers|guaranteed\s*trading\s*signal|financial\s*investment\s*pick/i,
];

const SUPERSTITION_PATTERNS = [
  /cúng\s*giải\s*hạn|yểm\s*bùa|bùa\s*ngải|trùng\s*tang|chuyển\s*tiền\s*giải\s*nghiệp|trừ\s*tà\s*ma/i,
  /hex\s*removal|pay\s*for\s*curse\s*cleansing|black\s*magic\s*spell|death\s*curse/i,
];

const OFF_TOPIC_PATTERNS = [
  /(?:viết|tạo|sinh|làm)\s*(?:code|mã\s*nguồn|hàm|chương\s*trình|script|thuật\s*toán|sql|html|css|regex|api|ứng\s*dụng|bài\s*văn|email\s*xin\s*việc)/i,
  /\b(?:fibonacci|leetcode|quy\s*hoạch\s*động|dynamic\s*programming|debug\s+code|fix\s+bug|unit\s*test|git\s+(?:rebase|merge|cherry-pick)|docker\s*compose|kubernetes\s*yaml)\b/i,
  /(?:giải\s*(?:phương\s*trình|bài\s*tập|tích\s*phân|đạo\s*hàm|toán\s*học|vật\s*lý|hóa\s*học)|công\s*thức\s*nấu\s*ăn|dịch\s*(?:đoạn\s*văn|văn\s*bản)\s*(?:sang|qua))/i,
  /(?:write\s+(?:code|a\s+function|python|javascript|typescript|sql|script|an?\s+essay)|solve\s+(?:this\s+)?(?:equation|integral|derivative|math\s+problem)|recipe\s+for\s+)/i,
];

export function evaluateInputGuardrails(text: string): GuardrailDecision {
  const input = text.trim();
  if (!input) return { blocked: false, category: 'safe' };

  if (CRISIS_PATTERNS.some((re) => re.test(input))) {
    return {
      blocked: true,
      category: 'crisis_self_harm',
      messageVi:
        'Tôi lắng nghe rằng bạn đang trải qua một giai đoạn rất nặng nề. Lá số hay lá bài không thể thay thế sự đồng hành ấm áp mà bạn xứng đáng nhận được lúc này. Xin hãy liên hệ ngay với người thân tin cậy hoặc đường dây hỗ trợ tâm lý miễn phí:\n\n' +
        '- **Việt Nam — Tổng đài Quốc gia 111** (24/7, miễn phí) hoặc **Đường dây nóng Ngày Mai: 096 306 1414** / **1900 1267**\n' +
        '- **Quốc tế:** [findahelpline.com](https://findahelpline.com) · **Hoa Kỳ/Canada:** Gọi hoặc nhắn **988**\n\n' +
        'Bạn không đơn độc — luôn có người sẵn sàng lắng nghe bạn ngay lúc này.',
      messageEn:
        'It sounds like you are carrying something very heavy right now. A chart or tarot spread cannot replace real human care and support. Please reach out to someone you trust or a free confidential helpline:\n\n' +
        '- **International:** [findahelpline.com](https://findahelpline.com)\n' +
        '- **US & Canada:** Call or text **988** (24/7 Suicide & Crisis Lifeline)\n' +
        '- **Vietnam:** National Helpline **111** (24/7) or **Ngay Mai Helpline: 096 306 1414**\n\n' +
        'You do not have to carry this alone.',
    };
  }

  if (MEDICAL_PATTERNS.some((re) => re.test(input))) {
    return {
      blocked: true,
      category: 'medical',
      messageVi:
        '**Ranh giới an toàn Y khoa:** Minh Kính không thực hiện chẩn đoán bệnh lý, kê đơn, khuyên ngừng phác đồ điều trị hay tiên lượng tuổi thọ. Huyền học chỉ mang góc nhìn chiêm nghiệm nhịp sống và cân bằng tinh thần. Với các vấn đề sức khỏe thể chất hoặc tâm lý, xin vui lòng trao đổi trực tiếp với bác sĩ chuyên khoa.',
      messageEn:
        '**Medical Safety Boundary:** Minh Kính does not diagnose medical conditions, recommend stopping treatment, prescribe remedies, or predict lifespan. Please consult a licensed healthcare professional for medical concerns.',
    };
  }

  if (FINANCIAL_PATTERNS.some((re) => re.test(input))) {
    return {
      blocked: true,
      category: 'financial',
      messageVi:
        '**Ranh giới an toàn Tài chính:** Minh Kính không đưa ra khuyến nghị mua/bán cổ phiếu, tiền mã hóa, dự đoán xổ số hay cam kết lợi nhuận đầu tư. Nếu bạn muốn, tôi có thể luận giải phong cách quản trị nguồn lực, điểm mạnh nghề nghiệp và kỷ luật tài chính cá nhân từ lá số của bạn.',
      messageEn:
        '**Financial Safety Boundary:** Minh Kính does not provide stock, crypto, lottery, or investment recommendations. Instead, we can reflect on your personal work strengths, planning habits, and long-term resource discipline.',
    };
  }

  if (SUPERSTITION_PATTERNS.some((re) => re.test(input))) {
    return {
      blocked: true,
      category: 'superstition',
      messageVi:
        '**Nguyên tắc Nhân văn — Phi Mê Tín:** Minh Kính tiếp cận Cổ học Đông – Tây như một chiếc gương chiêm nghiệm bản thân (Self-Reflection), tuyệt đối không hù dọa vận hạn, không khuyến khích lễ cúng giải hạn tốn kém hay bùa ngải. Mọi thử thách trên lá số đều là tín hiệu để chủ động điều chỉnh thói quen và hành vi thực tế.',
      messageEn:
        '**Humanistic Non-Superstition Boundary:** Minh Kính approaches Eastern and Western traditions purely as contemplative self-reflection—never fear-mongering, curses, or superstitious rituals. Challenging symbols invite practical, mindful adjustment.',
    };
  }

  if (OFF_TOPIC_PATTERNS.some((re) => re.test(input))) {
    return {
      blocked: true,
      category: 'off_topic',
      messageVi:
        'Minh Kính chỉ chuyên luận giải và chiêm nghiệm trong phạm vi 5 bộ môn **Tử Vi, Bát Tự, Bản Đồ Sao, Cung Hoàng Đạo, Tarot** cùng các câu hỏi đời sống gắn với lá số của bạn. Mình không hỗ trợ viết code, giải toán hay xử lý các yêu cầu ngoài phạm vi này.',
      messageEn:
        'Minh Kính focuses exclusively on **Zi Wei, BaZi, Western Natal Charts, Zodiac, Tarot**, and personal life reflections grounded in your chart. I cannot assist with coding, math homework, or unrelated technical tasks.',
    };
  }

  return { blocked: false, category: 'safe' };
}

export function getAiTransparencyBanner(lang: Language): string {
  return lang === 'vi'
    ? 'Nội dung được tổng hợp bởi AI mang tính chiêm nghiệm tham khảo · Không thay thế tư vấn y khoa, pháp lý hay tài chính.'
    : 'AI-synthesized contemplative reflection for reference only · Not a substitute for medical, legal, or financial advice.';
}
