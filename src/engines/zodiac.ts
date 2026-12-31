export interface ZodiacSignProfile {
  id: string;
  index: number;
  nameVi: string;
  nameEn: string;
  symbol: string;
  dateRangeVi: string;
  dateRangeEn: string;
  elementVi: 'Lửa' | 'Đất' | 'Khí' | 'Nước';
  elementEn: 'Fire' | 'Earth' | 'Air' | 'Water';
  modalityVi: 'Tiên phong' | 'Cố định' | 'Biến đổi';
  modalityEn: 'Cardinal' | 'Fixed' | 'Mutable';
  rulerVi: string;
  rulerEn: string;
  traitsVi: string[];
  traitsEn: string[];
  dailyGuidanceVi: string[];
  dailyGuidanceEn: string[];
  weeklyThemeVi: string;
  weeklyThemeEn: string;
}

export const ZODIAC_PROFILES: ZodiacSignProfile[] = [
  {
    id: 'aries', index: 0, nameVi: 'Bạch Dương', nameEn: 'Aries', symbol: 'ARI',
    dateRangeVi: '21/03 – 19/04', dateRangeEn: 'Mar 21 – Apr 19',
    elementVi: 'Lửa', elementEn: 'Fire', modalityVi: 'Tiên phong', modalityEn: 'Cardinal',
    rulerVi: 'Sao Hỏa', rulerEn: 'Mars',
    traitsVi: ['Khởi xướng', 'Trực diện', 'Can đảm', 'Nhiệt huyết'],
    traitsEn: ['Pioneering', 'Direct', 'Courageous', 'Energetic'],
    dailyGuidanceVi: [
      'Hãy tập trung vào một mục tiêu rõ ràng nhất hôm nay thay vì phân tán năng lượng cho nhiều hướng cùng lúc.',
      'Một khoảng dừng ngắn trước khi phản hồi sẽ giúp sự thẳng thắn của bạn trở thành sức mạnh thuyết phục.',
      'Thời điểm thuận lợi để khởi động việc bạn đã ấp ủ từ lâu bằng bước đi đầu tiên thật gọn nhẹ.',
    ],
    dailyGuidanceEn: [
      'Channel your momentum into one clear priority today rather than splitting focus across competing tasks.',
      'A deliberate pause before responding turns your directness into genuine leadership.',
      'Ideal conditions to launch a project you have delayed—start with a clean, decisive first step.',
    ],
    weeklyThemeVi: 'Tái định hướng động lực cá nhân và rèn tính bền bỉ sau giai đoạn tăng tốc.',
    weeklyThemeEn: 'Recalibrating personal drive and cultivating steady follow-through after a sprint.',
  },
  {
    id: 'taurus', index: 1, nameVi: 'Kim Ngưu', nameEn: 'Taurus', symbol: 'TAU',
    dateRangeVi: '20/04 – 20/05', dateRangeEn: 'Apr 20 – May 20',
    elementVi: 'Đất', elementEn: 'Earth', modalityVi: 'Cố định', modalityEn: 'Fixed',
    rulerVi: 'Sao Kim', rulerEn: 'Venus',
    traitsVi: ['Kiên định', 'Thẩm mỹ', 'Thực tế', 'Đáng tin cậy'],
    traitsEn: ['Steadfast', 'Aesthetic', 'Grounded', 'Reliable'],
    dailyGuidanceVi: [
      'Sự bền bỉ âm thầm mang lại kết quả chắc chắn hơn bất kỳ giải pháp đường tắt nào trong hôm nay.',
      'Dành thời gian chăm sóc không gian sống và nhịp sinh học giúp tư duy bạn sáng rõ trở lại.',
      'Lắng nghe một góc nhìn mới không làm lung lay giá trị cốt lõi của bạn mà còn mở rộng lựa chọn.',
    ],
    dailyGuidanceEn: [
      'Quiet consistency outperforms shortcuts today; trust the craftsmanship of steady progress.',
      'Tending to physical comfort and sensory calm restores your sharpest strategic judgment.',
      'Staying open to an unfamiliar perspective expands your options without compromising your values.',
    ],
    weeklyThemeVi: 'Củng cố nền tảng vật chất, thói quen bền vững và cảm thụ vẻ đẹp giản dị.',
    weeklyThemeEn: 'Strengthening practical foundations, sustainable habits, and quiet aesthetic balance.',
  },
  {
    id: 'gemini', index: 2, nameVi: 'Song Tử', nameEn: 'Gemini', symbol: 'GEM',
    dateRangeVi: '21/05 – 20/06', dateRangeEn: 'May 21 – Jun 20',
    elementVi: 'Khí', elementEn: 'Air', modalityVi: 'Biến đổi', modalityEn: 'Mutable',
    rulerVi: 'Sao Thủy', rulerEn: 'Mercury',
    traitsVi: ['Linh hoạt', 'Hiếu học', 'Kết nối', 'Nhạy bén'],
    traitsEn: ['Adaptable', 'Curious', 'Articulate', 'Quick-witted'],
    dailyGuidanceVi: [
      'Ghi chép lại những ý tưởng thoáng qua hôm nay — một chi tiết nhỏ có thể mở ra hướng giải quyết lớn.',
      'Giảm bớt nhiễu thông tin và chọn hai cuộc trò chuyện thật sự chất lượng sẽ giúp bạn tỉnh táo.',
      'Sự linh hoạt là lợi thế, miễn bạn hoàn tất trọn vẹn một đầu việc trước khi chuyển sang việc mới.',
    ],
    dailyGuidanceEn: [
      'Capture passing ideas in writing today—a brief observation may unlock a larger breakthrough.',
      'Trim background noise and invest in two deeply attentive conversations.',
      'Versatility shines brightest when paired with finishing one commitment before opening the next.',
    ],
    weeklyThemeVi: 'Chắt lọc tri thức, làm rõ thông điệp và kết nối những mạch ý tưởng rời rạc.',
    weeklyThemeEn: 'Distilling information, clarifying your voice, and linking scattered insights.',
  },
  {
    id: 'cancer', index: 3, nameVi: 'Cự Giải', nameEn: 'Cancer', symbol: 'CAN',
    dateRangeVi: '21/06 – 22/07', dateRangeEn: 'Jun 21 – Jul 22',
    elementVi: 'Nước', elementEn: 'Water', modalityVi: 'Tiên phong', modalityEn: 'Cardinal',
    rulerVi: 'Mặt Trăng', rulerEn: 'Moon',
    traitsVi: ['Thấu cảm', 'Bảo bọc', 'Trực giác', 'Thủy chung'],
    traitsEn: ['Empathetic', 'Protective', 'Intuitive', 'Devoted'],
    dailyGuidanceVi: [
      'Hãy phân biệt giữa cảm xúc của chính bạn và áp lực bạn vô thức gánh hộ người xung quanh.',
      'Chăm sóc ranh giới bình yên cho bản thân là cách bền vững nhất để bạn chăm lo cho người thân.',
      'Trực giác hôm nay rất tinh tế — hãy kiểm chứng bằng một cuộc đối thoại nhẹ nhàng thay vì suy đoán.',
    ],
    dailyGuidanceEn: [
      'Distinguish your own feelings from tensions you absorbed from those around you.',
      'Protecting your emotional sanctuary allows you to care for others without burnout.',
      'Intuition runs deep today—pair it with gentle, transparent dialogue instead of silent assumptions.',
    ],
    weeklyThemeVi: 'Nuôi dưỡng cảm giác an toàn nội tại và làm ấm những gắn kết thân thiết.',
    weeklyThemeEn: 'Nurturing emotional grounding and restoring warmth to close bonds.',
  },
  {
    id: 'leo', index: 4, nameVi: 'Sư Tử', nameEn: 'Leo', symbol: 'LEO',
    dateRangeVi: '23/07 – 22/08', dateRangeEn: 'Jul 23 – Aug 22',
    elementVi: 'Lửa', elementEn: 'Fire', modalityVi: 'Cố định', modalityEn: 'Fixed',
    rulerVi: 'Mặt Trời', rulerEn: 'Sun',
    traitsVi: ['Quảng đại', 'Sáng tạo', 'Tự tin', 'Ấm áp'],
    traitsEn: ['Generous', 'Creative', 'Radiant', 'Warm-hearted'],
    dailyGuidanceVi: [
      'Sự hào phóng chân thành và lời ghi nhận đúng lúc sẽ truyền cảm hứng mạnh mẽ cho tập thể quanh bạn.',
      'Hãy để chất lượng công việc tự lên tiếng thay vì tìm kiếm sự xác nhận tức thời từ bên ngoài.',
      'Dành ít nhất 30 phút cho niềm vui sáng tạo thuần túy để nạp lại ngọn lửa bên trong.',
    ],
    dailyGuidanceEn: [
      'Generous recognition of others amplifies your natural warmth and leadership today.',
      'Let the integrity of your craft speak rather than seeking immediate external applause.',
      'Protect thirty minutes for pure creative play to replenish your inner vitality.',
    ],
    weeklyThemeVi: 'Thể hiện bản sắc chân thực bằng sự điềm tĩnh, sáng tạo và lòng hào hiệp.',
    weeklyThemeEn: 'Expressing authentic vitality through calm confidence and creative generosity.',
  },
  {
    id: 'virgo', index: 5, nameVi: 'Xử Nữ', nameEn: 'Virgo', symbol: 'VIR',
    dateRangeVi: '23/08 – 22/09', dateRangeEn: 'Aug 23 – Sep 22',
    elementVi: 'Đất', elementEn: 'Earth', modalityVi: 'Biến đổi', modalityEn: 'Mutable',
    rulerVi: 'Sao Thủy', rulerEn: 'Mercury',
    traitsVi: ['Tỉ mỉ', 'Phân tích', 'Tận tâm', 'Thanh lọc'],
    traitsEn: ['Discerning', 'Analytical', 'Dedicated', 'Refining'],
    dailyGuidanceVi: [
      'Đạt 90% chỉn chu và hoàn thành đúng nhịp sẽ tốt hơn mắc kẹt trong chủ nghĩa hoàn hảo.',
      'Sắp xếp lại bàn làm việc hoặc danh sách ưu tiên hôm nay sẽ giải phóng lượng lớn năng lượng tinh thần.',
      'Hãy dành cho chính mình sự bao dung giống như cách bạn luôn hỗ trợ người khác.',
    ],
    dailyGuidanceEn: [
      'Clean completion at 90% beats stalling in endless perfectionism today.',
      'Tidying one workflow or priority list frees surprising mental clarity.',
      'Extend to yourself the same patient kindness you readily offer everyone else.',
    ],
    weeklyThemeVi: 'Tinh giản quy trình, tối ưu nhịp sống và buông bớt những lo toan vụn vặt.',
    weeklyThemeEn: 'Refining daily rhythms, streamlining systems, and releasing unnecessary self-critique.',
  },
  {
    id: 'libra', index: 6, nameVi: 'Thiên Bình', nameEn: 'Libra', symbol: 'LIB',
    dateRangeVi: '23/09 – 22/10', dateRangeEn: 'Sep 23 – Oct 22',
    elementVi: 'Khí', elementEn: 'Air', modalityVi: 'Tiên phong', modalityEn: 'Cardinal',
    rulerVi: 'Sao Kim', rulerEn: 'Venus',
    traitsVi: ['Cân bằng', 'Hòa nhã', 'Công tâm', 'Tinh tế'],
    traitsEn: ['Balanced', 'Diplomatic', 'Fair-minded', 'Refined'],
    dailyGuidanceVi: [
      'Sự hòa hợp thực sự bắt đầu khi bạn bày tỏ rõ nhu cầu của mình một cách nhã nhặn thay vì im lặng chiều lòng.',
      'Đưa ra một quyết định dứt khoát hôm nay sẽ nhẹ nhõm hơn nhiều so với tiếp tục cân đo mãi.',
      'Cái đẹp, âm nhạc hoặc một không gian cân đối sẽ giúp bạn lấy lại nhịp sáng suốt.',
    ],
    dailyGuidanceEn: [
      'True harmony begins when you state your own needs gracefully rather than silently accommodating.',
      'Choosing one clear path brings deeper relief than weighing every option endlessly.',
      'Surrounding yourself with beauty, music, or visual order restores your inner equilibrium.',
    ],
    weeklyThemeVi: 'Tái lập sự công bằng trong các mối quan hệ và đưa ra lựa chọn sáng rõ.',
    weeklyThemeEn: 'Restoring reciprocity in partnerships and committing to clear decisions.',
  },
  {
    id: 'scorpio', index: 7, nameVi: 'Bọ Cạp', nameEn: 'Scorpio', symbol: 'SCO',
    dateRangeVi: '23/10 – 21/11', dateRangeEn: 'Oct 23 – Nov 21',
    elementVi: 'Nước', elementEn: 'Water', modalityVi: 'Cố định', modalityEn: 'Fixed',
    rulerVi: 'Sao Diêm Vương / Sao Hỏa', rulerEn: 'Pluto / Mars',
    traitsVi: ['Chiều sâu', 'Bản lĩnh', 'Chuyển hóa', 'Tập trung'],
    traitsEn: ['Perceptive', 'Resilient', 'Transformative', 'Focused'],
    dailyGuidanceVi: [
      'Khả năng nhìn thấu bản chất của bạn rất sắc bén hôm nay — hãy dùng nó để chữa lành và xây dựng niềm tin.',
      'Buông bỏ một điều đã hoàn thành sứ mệnh sẽ mở chỗ cho bước chuyển hóa mạnh mẽ hơn.',
      'Chia sẻ một phần suy nghĩ thật với người đáng tin cậy giúp bạn vơi bớt gánh nặng tự giữ một mình.',
    ],
    dailyGuidanceEn: [
      'Your perception cuts straight to the essence today—use that depth to build trust and clarity.',
      'Releasing one outgrown attachment creates room for meaningful renewal.',
      'Sharing an honest thought with a trusted confidant lightens the weight of carrying it alone.',
    ],
    weeklyThemeVi: 'Chuyển hóa nội lực, cắt bỏ điều dư thừa và đào sâu giá trị cốt lõi.',
    weeklyThemeEn: 'Deep inner renewal, pruning distractions, and investing in what truly endures.',
  },
  {
    id: 'sagittarius', index: 8, nameVi: 'Nhân Mã', nameEn: 'Sagittarius', symbol: 'SAG',
    dateRangeVi: '22/11 – 21/12', dateRangeEn: 'Nov 22 – Dec 21',
    elementVi: 'Lửa', elementEn: 'Fire', modalityVi: 'Biến đổi', modalityEn: 'Mutable',
    rulerVi: 'Sao Mộc', rulerEn: 'Jupiter',
    traitsVi: ['Tầm nhìn', 'Lạc quan', 'Tự do', 'Triết lý'],
    traitsEn: ['Visionary', 'Optimistic', 'Expansive', 'Philosophical'],
    dailyGuidanceVi: [
      'Tầm nhìn lớn của bạn cần thêm một bước thực thi cụ thể ngay hôm nay để thực sự chạm đất.',
      'Học một điều mới hoặc đổi lộ trình quen thuộc sẽ khơi dậy nguồn hứng khởi tự nhiên.',
      'Sự chân thành đi kèm tinh tế giúp lời góp ý của bạn được đón nhận trọn vẹn.',
    ],
    dailyGuidanceEn: [
      'Anchor your big-picture vision in one tangible milestone today.',
      'Exploring a fresh topic or changing your routine reignites natural curiosity.',
      'Pairing candor with warmth ensures your insights land with grace.',
    ],
    weeklyThemeVi: 'Mở rộng chân trời học hỏi đồng thời biến lý tưởng thành bước đi thực tế.',
    weeklyThemeEn: 'Expanding intellectual horizons while grounding ideals in real-world follow-through.',
  },
  {
    id: 'capricorn', index: 9, nameVi: 'Ma Kết', nameEn: 'Capricorn', symbol: 'CAP',
    dateRangeVi: '22/12 – 19/01', dateRangeEn: 'Dec 22 – Jan 19',
    elementVi: 'Đất', elementEn: 'Earth', modalityVi: 'Tiên phong', modalityEn: 'Cardinal',
    rulerVi: 'Sao Thổ', rulerEn: 'Saturn',
    traitsVi: ['Kỷ luật', 'Chiến lược', 'Trách nhiệm', 'Bền bỉ'],
    traitsEn: ['Disciplined', 'Strategic', 'Responsible', 'Enduring'],
    dailyGuidanceVi: [
      'Hãy công nhận chặng đường bạn đã vượt qua thay vì chỉ nhìn vào đỉnh núi kế tiếp.',
      'Ủy thác bớt một phần việc không thiết yếu giúp bạn tập trung cho chiến lược dài hạn.',
      'Một khoảng nghỉ có chủ đích cũng là một phần của kỷ luật bền vững.',
    ],
    dailyGuidanceEn: [
      'Acknowledge how far you have already climbed before setting the next benchmark.',
      'Delegating non-essential tasks preserves energy for long-horizon strategy.',
      'Intentional rest is not a detour—it is part of sustainable mastery.',
    ],
    weeklyThemeVi: 'Xây dựng cấu trúc bền vững và cân bằng giữa thành tựu với sức khỏe tinh thần.',
    weeklyThemeEn: 'Building durable structures while balancing ambition with restorative pacing.',
  },
  {
    id: 'aquarius', index: 10, nameVi: 'Bảo Bình', nameEn: 'Aquarius', symbol: 'AQU',
    dateRangeVi: '20/01 – 18/02', dateRangeEn: 'Jan 20 – Feb 18',
    elementVi: 'Khí', elementEn: 'Air', modalityVi: 'Cố định', modalityEn: 'Fixed',
    rulerVi: 'Sao Thiên Vương / Sao Thổ', rulerEn: 'Uranus / Saturn',
    traitsVi: ['Độc bản', 'Cách tân', 'Nhân văn', 'Khách quan'],
    traitsEn: ['Original', 'Inventive', 'Humanitarian', 'Objective'],
    dailyGuidanceVi: [
      'Ý tưởng khác biệt của bạn sẽ dễ lan tỏa hơn khi bạn gắn nó với lợi ích cụ thể của cộng đồng.',
      'Đừng quên kết nối cảm xúc ấm áp bên cạnh góc nhìn lý trí khách quan.',
      'Một giải pháp phi truyền thống hôm nay có thể tháo gỡ nút thắt tồn đọng bấy lâu.',
    ],
    dailyGuidanceEn: [
      'Your unconventional ideas gain traction fastest when tied to tangible human benefit.',
      'Pair your clear objectivity with a moment of warm personal connection today.',
      'An inventive workaround can untangle a problem traditional methods could not.',
    ],
    weeklyThemeVi: 'Đổi mới tư duy hệ thống và đồng hành cùng những cộng đồng chung lý tưởng.',
    weeklyThemeEn: 'Innovating systems thoughtfully while strengthening purposeful community ties.',
  },
  {
    id: 'pisces', index: 11, nameVi: 'Song Ngư', nameEn: 'Pisces', symbol: 'PIS',
    dateRangeVi: '19/02 – 20/03', dateRangeEn: 'Feb 19 – Mar 20',
    elementVi: 'Nước', elementEn: 'Water', modalityVi: 'Biến đổi', modalityEn: 'Mutable',
    rulerVi: 'Sao Hải Vương / Sao Mộc', rulerEn: 'Neptune / Jupiter',
    traitsVi: ['Trí tưởng tượng', 'Từ bi', 'Nghệ thuật', 'Linh cảm'],
    traitsEn: ['Imaginative', 'Compassionate', 'Artistic', 'Intuitive'],
    dailyGuidanceVi: [
      'Chuyển hóa cảm hứng mơ hồ thành một sản phẩm nhỏ cụ thể (trang viết, phác thảo, giai điệu) ngay hôm nay.',
      'Giữ ranh giới lành mạnh giúp lòng trắc ẩn của bạn luôn trong trẻo và bền sức.',
      'Giấc ngủ đủ và không gian yên tĩnh sẽ làm sắc nét trực giác tự nhiên của bạn.',
    ],
    dailyGuidanceEn: [
      'Give subtle inspiration a tangible vessel today—a page, sketch, or clear next step.',
      'Gentle boundaries keep your compassion luminous rather than depleted.',
      'Quiet rest and unhurried breathing sharpen your natural intuition.',
    ],
    weeklyThemeVi: 'Kết nối chiều sâu sáng tạo với kỷ luật dịu dàng trong đời sống hằng ngày.',
    weeklyThemeEn: 'Bridging poetic intuition with gentle, grounded daily rhythms.',
  },
];

export function getZodiacSignFromBirthDate(birthDate: string): ZodiacSignProfile {
  const parts = birthDate.split('-');
  const m = Number(parts[1]) || 1;
  const d = Number(parts[2]) || 1;
  const md = m * 100 + d;

  if (md >= 321 && md <= 419) return ZODIAC_PROFILES[0];
  if (md >= 420 && md <= 520) return ZODIAC_PROFILES[1];
  if (md >= 521 && md <= 620) return ZODIAC_PROFILES[2];
  if (md >= 621 && md <= 722) return ZODIAC_PROFILES[3];
  if (md >= 723 && md <= 822) return ZODIAC_PROFILES[4];
  if (md >= 823 && md <= 922) return ZODIAC_PROFILES[5];
  if (md >= 923 && md <= 1022) return ZODIAC_PROFILES[6];
  if (md >= 1023 && md <= 1121) return ZODIAC_PROFILES[7];
  if (md >= 1122 && md <= 1221) return ZODIAC_PROFILES[8];
  if (md >= 1222 || md <= 119) return ZODIAC_PROFILES[9];
  if (md >= 120 && md <= 218) return ZODIAC_PROFILES[10];
  return ZODIAC_PROFILES[11];
}

export function getDailyGuidanceForSign(sign: ZodiacSignProfile, date = new Date()) {
  const daySeed = Math.floor(date.getTime() / 86400_000) + sign.index;
  const idx = ((daySeed % sign.dailyGuidanceVi.length) + sign.dailyGuidanceVi.length) % sign.dailyGuidanceVi.length;
  return {
    dailyVi: sign.dailyGuidanceVi[idx],
    dailyEn: sign.dailyGuidanceEn[idx],
    weeklyVi: sign.weeklyThemeVi,
    weeklyEn: sign.weeklyThemeEn,
  };
}

export interface ZodiacCompatibilityResult {
  signA: ZodiacSignProfile;
  signB: ZodiacSignProfile;
  aspectVi: string;
  aspectEn: string;
  harmonyLevelVi: string;
  harmonyLevelEn: string;
  overallScore: number;
  subScores: {
    love: number;
    communication: number;
    values: number;
    trust: number;
  };
  summaryVi: string;
  summaryEn: string;
  adviceVi: string;
  adviceEn: string;
}

function clampScore(n: number): number {
  return Math.max(40, Math.min(98, Math.round(n)));
}

function computeSubScores(signA: ZodiacSignProfile, signB: ZodiacSignProfile, diff: number) {
  const baseByDiff: Record<number, { love: number; comm: number; val: number; trust: number }> = {
    0: { love: 86, comm: 84, val: 90, trust: 85 },
    4: { love: 92, comm: 88, val: 91, trust: 90 },
    2: { love: 84, comm: 90, val: 82, trust: 83 },
    6: { love: 88, comm: 76, val: 74, trust: 78 },
    3: { love: 72, comm: 66, val: 68, trust: 71 },
    1: { love: 68, comm: 70, val: 66, trust: 72 },
    5: { love: 66, comm: 64, val: 65, trust: 69 },
  };
  const base = baseByDiff[diff] ?? baseByDiff[5];
  const pairOffset = ((signA.index * 3 + signB.index * 5) % 7) - 3; // deterministic -3..+3 subtle nuance
  const sameElementBonus = signA.elementEn === signB.elementEn ? 3 : 0;
  const fixedTrustBonus =
    signA.modalityEn === 'Fixed' && signB.modalityEn === 'Fixed'
      ? 4
      : signA.modalityEn === 'Mutable' || signB.modalityEn === 'Mutable'
        ? 2
        : 0;

  const love = clampScore(base.love + pairOffset);
  const communication = clampScore(base.comm - Math.floor(pairOffset / 2) + (signA.elementEn === 'Air' || signB.elementEn === 'Air' ? 4 : 0));
  const values = clampScore(base.val + sameElementBonus);
  const trust = clampScore(base.trust + fixedTrustBonus);
  const overallScore = Math.round((love + communication + values + trust) / 4);
  return { overallScore, subScores: { love, communication, values, trust } };
}

export function computeZodiacCompatibility(
  signAId: string,
  signBId: string,
): ZodiacCompatibilityResult {
  const signA = ZODIAC_PROFILES.find((s) => s.id === signAId) ?? ZODIAC_PROFILES[0];
  const signB = ZODIAC_PROFILES.find((s) => s.id === signBId) ?? ZODIAC_PROFILES[4];

  let diff = Math.abs(signA.index - signB.index);
  if (diff > 6) diff = 12 - diff;
  const scores = computeSubScores(signA, signB, diff);

  if (diff === 0) {
    return {
      signA,
      signB,
      ...scores,
      aspectVi: 'Trùng cung (0° · Đồng nguyên tố)',
      aspectEn: 'Conjunction (0° · Same Sign)',
      harmonyLevelVi: 'Đồng điệu sâu sắc',
      harmonyLevelEn: 'Deep Resonance',
      summaryVi: `${signA.nameVi} và ${signB.nameVi} thấu hiểu nhịp điệu và giá trị cốt lõi của nhau nhanh chóng nhờ cùng nguyên tố ${signA.elementVi}.`,
      summaryEn: `${signA.nameEn} and ${signB.nameEn} share the same ${signA.elementEn} temperament, understanding each other’s instincts effortlessly.`,
      adviceVi: 'Cần lưu ý tránh nhân đôi điểm mù chung; chủ động tìm thêm góc nhìn bổ trợ từ bên ngoài.',
      adviceEn: 'Watch out for amplifying shared blind spots; invite complementary perspectives consciously.',
    };
  }
  if (diff === 4) {
    return {
      signA,
      signB,
      ...scores,
      aspectVi: 'Tam hợp (120° · Cùng nguyên tố)',
      aspectEn: 'Trine (120° · Same Element)',
      harmonyLevelVi: 'Hòa hợp tự nhiên',
      harmonyLevelEn: 'Natural Harmony',
      summaryVi: `Cặp cung ${signA.nameVi} – ${signB.nameVi} cùng thuộc nhóm ${signA.elementVi}, tạo dòng chảy tin cậy, dễ nâng đỡ nhau trong cả tình cảm lẫn công việc.`,
      summaryEn: `${signA.nameEn} and ${signB.nameEn} share the ${signA.elementEn} element in a trine, fostering effortless trust and mutual support.`,
      adviceVi: 'Giữ sự chủ động đổi mới để mối quan hệ không rơi vào vùng an toàn quá êm ả.',
      adviceEn: 'Keep introducing fresh challenges so comfort never turns into complacency.',
    };
  }
  if (diff === 2) {
    return {
      signA,
      signB,
      ...scores,
      aspectVi: 'Lục hợp (60° · Nguyên tố tương sinh)',
      aspectEn: 'Sextile (60° · Complementary Elements)',
      harmonyLevelVi: 'Tương hỗ sáng tạo',
      harmonyLevelEn: 'Creative Synergy',
      summaryVi: `${signA.elementVi} và ${signB.elementVi} bổ trợ rất đẹp: ${signA.nameVi} truyền cảm hứng còn ${signB.nameVi} mang đến nhịp cân bằng linh hoạt.`,
      summaryEn: `${signA.elementEn} and ${signB.elementEn} stimulate one another cleanly, balancing inspiration with practical perspective.`,
      adviceVi: 'Chủ động dành thời gian trò chuyện đều đặn sẽ kích hoạt tiềm năng hợp tác bền chặt.',
      adviceEn: 'Consistent dialogue unlocks long-term creative collaboration between you.',
    };
  }
  if (diff === 6) {
    return {
      signA,
      signB,
      ...scores,
      aspectVi: 'Đối cung (180° · Trục bù trừ)',
      aspectEn: 'Opposition (180° · Mirror Axis)',
      harmonyLevelVi: 'Hút nhau & Bù khuyết',
      harmonyLevelEn: 'Magnetic Complement',
      summaryVi: `${signA.nameVi} và ${signB.nameVi} nằm trên cùng một trục đối xứng của vòng tròn Hoàng đạo: điểm mạnh của người này chính là bài học trưởng thành của người kia.`,
      summaryEn: `${signA.nameEn} and ${signB.nameEn} anchor opposite poles of the same axis, mirroring what each other seeks to integrate.`,
      adviceVi: 'Nhìn sự khác biệt như hai nửa bổ khuyết thay vì tranh phần đúng tuyệt đối.',
      adviceEn: 'Treat contrast as complementary balance rather than a tug-of-war.',
    };
  }
  if (diff === 3) {
    return {
      signA,
      signB,
      ...scores,
      aspectVi: 'Vuông góc (90° · Ma sát trưởng thành)',
      aspectEn: 'Square (90° · Dynamic Friction)',
      harmonyLevelVi: 'Thử thách thúc đẩy',
      harmonyLevelEn: 'Catalytic Growth',
      summaryVi: `Cả ${signA.nameVi} và ${signB.nameVi} đều mang tính ${signA.modalityVi} nhưng tiếp cận bằng hai nguyên tố khác nhau (${signA.elementVi} vs ${signB.elementVi}), dễ tạo động lực bứt phá nếu tôn trọng nhịp của nhau.`,
      summaryEn: `${signA.nameEn} and ${signB.nameEn} share the ${signA.modalityEn} modality through different elements (${signA.elementEn} vs ${signB.elementEn}), sparking strong momentum when pacing is respected.`,
      adviceVi: 'Thống nhất nguyên tắc giao tiếp rõ ràng ngay từ đầu sẽ biến ma sát thành sức mạnh chung.',
      adviceEn: 'Agree on communication norms early to turn friction into shared achievement.',
    };
  }
  return {
    signA,
    signB,
    ...scores,
    aspectVi: diff === 1 ? 'Bán lục hợp (30° · Kế cận)' : 'Ngũ cung (150° · Điều chỉnh tinh tế)',
    aspectEn: diff === 1 ? 'Semi-sextile (30° · Adjacent)' : 'Quincunx (150° · Subtle Adjustment)',
    harmonyLevelVi: 'Cần tinh tế thích nghi',
    harmonyLevelEn: 'Mindful Adaptation',
    summaryVi: `${signA.nameVi} (${signA.elementVi}) và ${signB.nameVi} (${signB.elementVi}) vận hành theo hai logic rất khác nhau, đòi hỏi sự tò mò cởi mở và lắng nghe không phán xét.`,
    summaryEn: `${signA.nameEn} (${signA.elementEn}) and ${signB.nameEn} (${signB.elementEn}) operate on distinct rhythms, inviting curiosity and patient adjustment.`,
    adviceVi: 'Đặt câu hỏi tìm hiểu thay vì suy diễn sẽ giúp hai người học được nhiều góc nhìn quý giá từ nhau.',
    adviceEn: 'Lead with curiosity rather than assumption to appreciate each other’s distinct lens.',
  };
}
