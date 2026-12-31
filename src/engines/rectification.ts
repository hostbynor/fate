export interface RectificationQuestion {
  id: string;
  categoryVi: string;
  categoryEn: string;
  questionVi: string;
  questionEn: string;
  options: Array<{
    id: string;
    labelVi: string;
    labelEn: string;
    hourWeights: Partial<Record<number, number>>;
  }>;
}

export interface RectificationCandidate {
  branchIndex: number;
  branchName: string;
  timeRange: string;
  representativeTime: string;
  score: number;
  confidencePct: number;
  traitsVi: string;
  traitsEn: string;
}

const HOUR_DESCRIPTORS: Array<{
  branch: string;
  range: string;
  rep: string;
  vi: string;
  en: string;
}> = [
  { branch: 'Tý', range: '23:00 – 00:59', rep: '00:00', vi: 'Nhạy bén, thích suy tư sâu về đêm, nội tâm kín đáo nhưng sáng trí.', en: 'Perceptive, contemplative at night, quietly sharp and strategic.' },
  { branch: 'Sửu', range: '01:00 – 02:59', rep: '02:00', vi: 'Bền bỉ, chậm chắc, coi trọng gia đình và tích lũy dài hạn.', en: 'Patient, grounded, steady builder valuing family and endurance.' },
  { branch: 'Dần', range: '03:00 – 04:59', rep: '04:00', vi: 'Khí chất tiên phong, tự lập sớm, có thiên hướng dẫn dắt.', en: 'Pioneering spirit, early independence, natural initiative.' },
  { branch: 'Mão', range: '05:00 – 06:59', rep: '06:00', vi: 'Tinh tế, khéo léo ngoại giao, giàu cảm thụ thẩm mỹ.', en: 'Refined, diplomatic, attuned to aesthetics and harmony.' },
  { branch: 'Thìn', range: '07:00 – 08:59', rep: '08:00', vi: 'Tầm nhìn rộng, thích đổi mới, năng lượng hướng ra cộng đồng.', en: 'Broad vision, inventive, outward-facing social drive.' },
  { branch: 'Tỵ', range: '09:00 – 10:59', rep: '09:30', vi: 'Sắc sảo, tư duy phân tích tinh tường, giao tiếp thuyết phục.', en: 'Analytical, articulate, incisive problem solver.' },
  { branch: 'Ngọ', range: '11:00 – 12:59', rep: '12:00', vi: 'Rạng rỡ, thẳng thắn, ưa hành động và rõ ràng minh bạch.', en: 'Radiant, forthright, action-oriented and transparent.' },
  { branch: 'Mùi', range: '13:00 – 14:59', rep: '14:00', vi: 'Ôn hòa, giàu lòng trắc ẩn, kiên nhẫn nuôi dưỡng giá trị bền.', en: 'Gentle, empathetic, patient nurturer of lasting craft.' },
  { branch: 'Thân', range: '15:00 – 16:59', rep: '16:00', vi: 'Linh hoạt, ứng biến nhanh, thích dịch chuyển và học cái mới.', en: 'Agile, adaptable, quick learner drawn to movement.' },
  { branch: 'Dậu', range: '17:00 – 18:59', rep: '18:00', vi: 'Chuẩn mực, tỉ mỉ, có gu thẩm mỹ sắc nét và ý thức trách nhiệm.', en: 'Precise, discerning, high standards and aesthetic clarity.' },
  { branch: 'Tuất', range: '19:00 – 20:59', rep: '20:00', vi: 'Trung thành, giữ chữ tín, tư duy chiều sâu và bảo vệ nguyên tắc.', en: 'Loyal, principled, thoughtful guardian of commitments.' },
  { branch: 'Hợi', range: '21:00 – 22:59', rep: '22:00', vi: 'Khoan dung, trực giác mạnh, dễ cảm thông và sống giàu nội tâm.', en: 'Compassionate, deeply intuitive, rich inner imaginative life.' },
];

export const RECTIFICATION_QUESTIONS: RectificationQuestion[] = [
  {
    id: 'q1', categoryVi: 'Ấn tượng đầu & Dáng vẻ', categoryEn: 'First Impression',
    questionVi: 'Người mới gặp lần đầu thường nhận xét phong thái của bạn thế nào?',
    questionEn: 'How do people usually describe your demeanor on first meeting?',
    options: [
      { id: 'a', labelVi: 'Điềm đạm, kín đáo, quan sát trước khi nói', labelEn: 'Reserved, observant before speaking', hourWeights: { 0: 3, 1: 3, 10: 2, 11: 2 } },
      { id: 'b', labelVi: 'Ấm áp, dễ gần, nói chuyện tự nhiên', labelEn: 'Warm, approachable, natural conversationalist', hourWeights: { 3: 3, 7: 3, 11: 2 } },
      { id: 'c', labelVi: 'Năng lượng rõ rệt, thẳng thắn, nhanh nhẹn', labelEn: 'Direct, lively, visibly energetic', hourWeights: { 2: 3, 4: 2, 6: 3, 8: 2 } },
      { id: 'd', labelVi: 'Sắc sảo, chỉn chu, phong thái chuyên nghiệp', labelEn: 'Sharp, polished, composed', hourWeights: { 5: 3, 9: 3, 10: 2 } },
    ],
  },
  {
    id: 'q2', categoryVi: 'Nhịp sinh học', categoryEn: 'Daily Rhythm',
    questionVi: 'Khung giờ bạn cảm thấy đầu óc minh mẫn và tập trung sâu nhất?',
    questionEn: 'When does your mind feel sharpest and most focused?',
    options: [
      { id: 'a', labelVi: 'Sáng sớm bình minh (5h – 8h)', labelEn: 'Early morning (5–8 AM)', hourWeights: { 2: 3, 3: 3, 4: 2 } },
      { id: 'b', labelVi: 'Giữa buổi sáng đến trưa (9h – 13h)', labelEn: 'Mid-morning to midday (9 AM–1 PM)', hourWeights: { 5: 3, 6: 3, 7: 2 } },
      { id: 'c', labelVi: 'Chiều muộn đến chập tối (15h – 19h)', labelEn: 'Late afternoon to dusk (3–7 PM)', hourWeights: { 8: 3, 9: 3, 10: 2 } },
      { id: 'd', labelVi: 'Đêm yên tĩnh (21h trở đi)', labelEn: 'Quiet late night (9 PM onward)', hourWeights: { 11: 3, 0: 3, 1: 2 } },
    ],
  },
  {
    id: 'q3', categoryVi: 'Phản ứng trước áp lực', categoryEn: 'Stress Response',
    questionVi: 'Khi gặp biến cố bất ngờ, phản xạ tự nhiên đầu tiên của bạn là gì?',
    questionEn: 'What is your first natural reflex during an unexpected challenge?',
    options: [
      { id: 'a', labelVi: 'Hành động ngay lập tức để kiểm soát tình hình', labelEn: 'Act immediately to take charge', hourWeights: { 2: 3, 6: 3, 8: 2 } },
      { id: 'b', labelVi: 'Phân tích dữ kiện, lập phương án từng bước', labelEn: 'Analyze facts and build a structured plan', hourWeights: { 5: 3, 9: 3, 1: 2 } },
      { id: 'c', labelVi: 'Tìm khoảng lặng lắng nghe trực giác trước', labelEn: 'Step back quietly to sense the whole picture', hourWeights: { 0: 3, 7: 2, 11: 3 } },
      { id: 'd', labelVi: 'Trao đổi với người tin cậy để kết nối giải pháp', labelEn: 'Consult trusted allies to align a solution', hourWeights: { 3: 3, 4: 3, 10: 2 } },
    ],
  },
  {
    id: 'q4', categoryVi: 'Tuổi thơ & Gia đình', categoryEn: 'Childhood & Family',
    questionVi: 'Bầu không khí tuổi thơ của bạn gần với mô tả nào nhất?',
    questionEn: 'Which best reflects your childhood atmosphere?',
    options: [
      { id: 'a', labelVi: 'Tự lập sớm, ít dựa dẫm, hay tự quyết định', labelEn: 'Independent early, self-reliant', hourWeights: { 2: 3, 8: 3, 6: 2 } },
      { id: 'b', labelVi: 'Gắn bó truyền thống gia đình, có kỷ luật rõ', labelEn: 'Structured, traditional family expectations', hourWeights: { 1: 3, 9: 2, 10: 3 } },
      { id: 'c', labelVi: 'Nhiều thay đổi chỗ ở, trường học hoặc môi trường', labelEn: 'Frequent moves or shifting environments', hourWeights: { 4: 3, 8: 3, 0: 2 } },
      { id: 'd', labelVi: 'Êm đềm, thiên về tình cảm và nghệ thuật/học thuật', labelEn: 'Gentle, affectionate, arts or study oriented', hourWeights: { 3: 3, 7: 3, 11: 3 } },
    ],
  },
  {
    id: 'q5', categoryVi: 'Phong cách ra quyết định', categoryEn: 'Decision Style',
    questionVi: 'Khi đứng trước ngã rẽ lớn, yếu tố nào quyết định cuối cùng?',
    questionEn: 'At major crossroads, what usually casts the deciding vote?',
    options: [
      { id: 'a', labelVi: 'Lý lẽ logic và hiệu quả đo lường được', labelEn: 'Logic and measurable outcomes', hourWeights: { 5: 3, 9: 3, 8: 2 } },
      { id: 'b', labelVi: 'Linh cảm sâu và cảm giác bình an nội tâm', labelEn: 'Deep intuition and inner peace', hourWeights: { 0: 3, 11: 3, 7: 2 } },
      { id: 'c', labelVi: 'Khát vọng phát triển và trải nghiệm mới', labelEn: 'Growth ambition and bold experience', hourWeights: { 2: 3, 4: 3, 6: 2 } },
      { id: 'd', labelVi: 'Trách nhiệm, chữ tín và sự bền vững dài hạn', labelEn: 'Duty, loyalty, and long-term durability', hourWeights: { 1: 3, 10: 3, 3: 2 } },
    ],
  },
  {
    id: 'q6', categoryVi: 'Thiên hướng nghề nghiệp', categoryEn: 'Career Inclination',
    questionVi: 'Môi trường công việc nào giúp bạn phát huy tốt nhất?',
    questionEn: 'Which work setting brings out your strongest work?',
    options: [
      { id: 'a', labelVi: 'Nghiên cứu, kỹ thuật, phân tích chuyên sâu', labelEn: 'Research, engineering, deep analysis', hourWeights: { 0: 3, 5: 3, 1: 2 } },
      { id: 'b', labelVi: 'Lãnh đạo, khởi nghiệp, phát triển chiến lược', labelEn: 'Leadership, entrepreneurship, strategy', hourWeights: { 2: 3, 4: 3, 6: 3 } },
      { id: 'c', labelVi: 'Sáng tạo, thiết kế, truyền thông, giáo dục', labelEn: 'Creative arts, design, media, teaching', hourWeights: { 3: 3, 7: 3, 9: 2 } },
      { id: 'd', labelVi: 'Tư vấn, kết nối cộng đồng, chăm sóc hoặc di chuyển nhiều', labelEn: 'Advisory, community, care, or dynamic travel', hourWeights: { 8: 3, 10: 2, 11: 3 } },
    ],
  },
  {
    id: 'q7', categoryVi: 'Tài chính & Tích lũy', categoryEn: 'Resources & Finance',
    questionVi: 'Thói quen quản lý nguồn lực của bạn nghiêng về hướng nào?',
    questionEn: 'How do you naturally steward money and resources?',
    options: [
      { id: 'a', labelVi: 'Tích lũy chắc chắn, ưu tiên an toàn dài hạn', labelEn: 'Steady saving, prioritizing long-term safety', hourWeights: { 1: 3, 7: 2, 10: 3 } },
      { id: 'b', labelVi: 'Đầu tư cho trải nghiệm, học hỏi và cơ hội tăng trưởng', labelEn: 'Investing in growth, learning, and new ventures', hourWeights: { 2: 2, 4: 3, 6: 3 } },
      { id: 'c', labelVi: 'Tính toán tối ưu, cân đối ngân sách rành mạch', labelEn: 'Structured budgeting and careful optimization', hourWeights: { 5: 3, 9: 3, 8: 2 } },
      { id: 'd', labelVi: 'Rộng rãi với người thân, ít câu nệ chi li', labelEn: 'Generous with loved ones, fluid approach', hourWeights: { 3: 2, 11: 3, 0: 2 } },
    ],
  },
  {
    id: 'q8', categoryVi: 'Cách giao tiếp', categoryEn: 'Communication',
    questionVi: 'Trong cuộc tranh luận quan trọng, bạn thường thể hiện thế nào?',
    questionEn: 'How do you engage during an important debate?',
    options: [
      { id: 'a', labelVi: 'Đi thẳng vào trọng tâm, lập luận dứt khoát', labelEn: 'Go straight to the core with decisive arguments', hourWeights: { 2: 3, 6: 3, 5: 2 } },
      { id: 'b', labelVi: 'Lắng nghe hết rồi tóm lược điểm chung khéo léo', labelEn: 'Listen fully then bridge common ground', hourWeights: { 3: 3, 7: 3, 11: 2 } },
      { id: 'c', labelVi: 'Đặt câu hỏi sắc bén chỉ ra lỗ hổng logic', labelEn: 'Ask sharp questions exposing hidden gaps', hourWeights: { 0: 3, 8: 3, 9: 2 } },
      { id: 'd', labelVi: 'Kiên định giữ nguyên tắc, ít bị lung lay bởi số đông', labelEn: 'Hold principled ground calmly despite crowd pressure', hourWeights: { 1: 3, 4: 2, 10: 3 } },
    ],
  },
  {
    id: 'q9', categoryVi: 'Quan hệ tình cảm', categoryEn: 'Relationships',
    questionVi: 'Điều bạn coi trọng nhất trong một mối quan hệ gắn bó lâu dài?',
    questionEn: 'What matters most to you in a long-term partnership?',
    options: [
      { id: 'a', labelVi: 'Sự đồng điệu trí tuệ và cùng nhau phát triển', labelEn: 'Intellectual resonance and mutual growth', hourWeights: { 4: 3, 5: 3, 8: 2 } },
      { id: 'b', labelVi: 'Lòng thủy chung, bình yên và đáng tin cậy', labelEn: 'Loyalty, peace, and rock-solid reliability', hourWeights: { 1: 3, 7: 3, 10: 3 } },
      { id: 'c', labelVi: 'Sự chân thành nồng nhiệt và tôn trọng tự do cá nhân', labelEn: 'Warm passion paired with personal freedom', hourWeights: { 2: 3, 6: 3, 3: 2 } },
      { id: 'd', labelVi: 'Sự thấu cảm sâu sắc không cần nói nhiều lời', labelEn: 'Deep unspoken empathy and emotional depth', hourWeights: { 0: 3, 9: 2, 11: 3 } },
    ],
  },
  {
    id: 'q10', categoryVi: 'Thể trạng & Giấc ngủ', categoryEn: 'Constitution & Sleep',
    questionVi: 'Nhịp năng lượng cơ thể bạn có đặc điểm nào nổi bật?',
    questionEn: 'Which pattern best describes your physical energy?',
    options: [
      { id: 'a', labelVi: 'Sức bền tốt, ít ốm vặt nhưng mệt thì cần ngủ sâu', labelEn: 'High stamina, recovers best with deep sleep', hourWeights: { 1: 3, 4: 2, 10: 3 } },
      { id: 'b', labelVi: 'Bùng nổ nhanh theo đợt, dễ nóng trong hoặc căng thẳng', labelEn: 'Bursts of high energy, runs warm under stress', hourWeights: { 2: 3, 5: 2, 6: 3 } },
      { id: 'c', labelVi: 'Nhạy cảm với thời tiết, ánh sáng hoặc giấc ngủ dễ chập chờn', labelEn: 'Sensitive to light, weather, or light sleeper', hourWeights: { 0: 3, 3: 3, 11: 2 } },
      { id: 'd', labelVi: 'Nhịp ổn định, để ý kỹ chế độ ăn uống và sinh hoạt', labelEn: 'Steady rhythm, attentive to diet and habits', hourWeights: { 7: 3, 8: 2, 9: 3 } },
    ],
  },
  {
    id: 'q11', categoryVi: 'Bước ngoặt 18–25 tuổi', categoryEn: 'Ages 18–25 Turning Point',
    questionVi: 'Giai đoạn đầu trưởng thành (18–25 tuổi) của bạn mang sắc thái nào?',
    questionEn: 'What characterized your early adulthood (ages 18–25)?',
    options: [
      { id: 'a', labelVi: 'Đi xa quê học tập/làm việc hoặc đổi ngành bất ngờ', labelEn: 'Moved far from home or pivoted fields unexpectedly', hourWeights: { 4: 3, 8: 3, 2: 2 } },
      { id: 'b', labelVi: 'Tập trung tích lũy học vấn/chuyên môn bài bản', labelEn: 'Focused steadily on formal study or craft', hourWeights: { 1: 3, 5: 3, 9: 3 } },
      { id: 'c', labelVi: 'Trải nghiệm nhiều mối quan hệ và thay đổi nội tâm sâu', labelEn: 'Deep relational and inner emotional growth', hourWeights: { 0: 2, 3: 3, 7: 3, 11: 3 } },
      { id: 'd', labelVi: 'Sớm đảm nhận trách nhiệm lớn với gia đình hoặc công việc', labelEn: 'Took on major responsibility early', hourWeights: { 6: 3, 10: 3, 1: 2 } },
    ],
  },
  {
    id: 'q12', categoryVi: 'Vòng tròn xã hội', categoryEn: 'Social Circle',
    questionVi: 'Vòng bạn bè thân thiết của bạn thường có đặc điểm gì?',
    questionEn: 'How would you describe your close social circle?',
    options: [
      { id: 'a', labelVi: 'Ít nhưng cực kỳ bền chặt, chọn lọc kỹ', labelEn: 'Small, selective, and fiercely loyal', hourWeights: { 0: 3, 1: 3, 9: 2, 10: 3 } },
      { id: 'b', labelVi: 'Đa dạng ngành nghề, dễ kết nối bạn mới ở nhiều nơi', labelEn: 'Diverse across fields, easy to make friends anywhere', hourWeights: { 4: 3, 6: 2, 8: 3 } },
      { id: 'c', labelVi: 'Thiên về nghệ thuật, triết lý, chữa lành hoặc tâm lý', labelEn: 'Drawn to arts, philosophy, or contemplative themes', hourWeights: { 3: 3, 7: 3, 11: 3 } },
      { id: 'd', labelVi: 'Cùng chí hướng sự nghiệp, học hỏi lẫn nhau', labelEn: 'Career-minded peers pushing mutual excellence', hourWeights: { 2: 3, 5: 3, 6: 2 } },
    ],
  },
  {
    id: 'q13', categoryVi: 'Không gian sống yêu thích', categoryEn: 'Preferred Environment',
    questionVi: 'Không gian nào khiến bạn thấy thư giãn và là chính mình nhất?',
    questionEn: 'Which environment feels most restorative to you?',
    options: [
      { id: 'a', labelVi: 'Gần biển, sông hồ hoặc tiếng mưa yên tĩnh', labelEn: 'Near water, rain, or tranquil quiet', hourWeights: { 0: 3, 11: 3, 3: 2 } },
      { id: 'b', labelVi: 'Núi cao, rừng xanh, không khí thoáng rộng', labelEn: 'Mountains, open skies, or green trails', hourWeights: { 2: 3, 4: 3, 8: 2 } },
      { id: 'c', labelVi: 'Đô thị năng động, ánh sáng rực rỡ, tiện nghi', labelEn: 'Vibrant city energy, bright sunlit spaces', hourWeights: { 5: 2, 6: 3, 9: 3 } },
      { id: 'd', labelVi: 'Ngôi nhà ấm cúng, gọn gàng, nhiều cây và sách', labelEn: 'Warm, orderly home filled with books and plants', hourWeights: { 1: 3, 7: 3, 10: 3 } },
    ],
  },
  {
    id: 'q14', categoryVi: 'Ký ức gia đình về lúc sinh', categoryEn: 'Family Memory of Birth',
    questionVi: 'Người thân có từng nhắc khoảng buổi trong ngày lúc bạn chào đời không?',
    questionEn: 'Has family ever mentioned the rough time of day you were born?',
    options: [
      { id: 'a', labelVi: 'Khoảng sáng sớm đến gần trưa (03:00 – 11:00)', labelEn: 'Morning (3 AM – 11 AM)', hourWeights: { 2: 4, 3: 4, 4: 4, 5: 4 } },
      { id: 'b', labelVi: 'Khoảng trưa đến chiều (11:00 – 17:00)', labelEn: 'Midday to afternoon (11 AM – 5 PM)', hourWeights: { 6: 4, 7: 4, 8: 4 } },
      { id: 'c', labelVi: 'Khoảng chiều tối đến khuya (17:00 – 23:00)', labelEn: 'Evening (5 PM – 11 PM)', hourWeights: { 9: 4, 10: 4, 11: 4 } },
      { id: 'd', labelVi: 'Nửa đêm rạng sáng (23:00 – 03:00) hoặc hoàn toàn không nhớ', labelEn: 'Late night (11 PM – 3 AM) or completely unknown', hourWeights: { 0: 3, 1: 3 } },
    ],
  },
  {
    id: 'q15', categoryVi: 'Phong cách học tập', categoryEn: 'Learning Style',
    questionVi: 'Bạn tiếp thu một lĩnh vực hoàn toàn mới nhanh nhất qua cách nào?',
    questionEn: 'How do you master a brand-new subject fastest?',
    options: [
      { id: 'a', labelVi: 'Bắt tay làm thử nghiệm ngay và rút kinh nghiệm', labelEn: 'Hands-on trial and rapid iteration', hourWeights: { 2: 3, 6: 3, 8: 3 } },
      { id: 'b', labelVi: 'Đọc hệ thống tài liệu gốc và sơ đồ hóa kiến thức', labelEn: 'Systematic reading and structured diagrams', hourWeights: { 1: 2, 5: 3, 9: 3 } },
      { id: 'c', labelVi: 'Nắm nguyên lý cốt lõi rồi tự liên hệ sáng tạo', labelEn: 'Grasping core principles then synthesizing creatively', hourWeights: { 0: 3, 4: 3, 11: 2 } },
      { id: 'd', labelVi: 'Học cùng người hướng dẫn tận tâm và thực hành đều đặn', labelEn: 'Steady guided mentorship and daily practice', hourWeights: { 3: 3, 7: 3, 10: 3 } },
    ],
  },
  {
    id: 'q16', categoryVi: 'Cách xử lý cảm xúc', categoryEn: 'Emotional Processing',
    questionVi: 'Khi buồn bực hoặc thất vọng, bạn thường hồi phục bằng cách nào?',
    questionEn: 'How do you usually recover from disappointment?',
    options: [
      { id: 'a', labelVi: 'Ở một mình viết nhật ký, nghe nhạc hoặc đi dạo', labelEn: 'Quiet solitude, journaling, music, or walking', hourWeights: { 0: 3, 7: 3, 11: 3 } },
      { id: 'b', labelVi: 'Vận động thể chất hoặc lao vào hoàn thành một mục tiêu mới', labelEn: 'Physical movement or channeling into a fresh goal', hourWeights: { 2: 3, 6: 3, 8: 2 } },
      { id: 'c', labelVi: 'Phân tích nguyên nhân gốc để lần sau làm tốt hơn', labelEn: 'Dissecting root causes so next time improves', hourWeights: { 5: 3, 9: 3, 1: 2 } },
      { id: 'd', labelVi: 'Tâm sự với một hai người thực sự hiểu mình', labelEn: 'Confiding in one or two deeply trusted people', hourWeights: { 3: 3, 4: 2, 10: 3 } },
    ],
  },
];

export function scoreRectificationAnswers(
  answers: Record<string, string>,
): RectificationCandidate[] {
  const scores: number[] = Array(12).fill(1);

  for (const q of RECTIFICATION_QUESTIONS) {
    const chosenId = answers[q.id];
    if (!chosenId) continue;
    const opt = q.options.find((o) => o.id === chosenId);
    if (!opt) continue;
    for (const [branchStr, weight] of Object.entries(opt.hourWeights)) {
      const idx = Number(branchStr);
      if (idx >= 0 && idx < 12 && typeof weight === 'number') {
        scores[idx] += weight;
      }
    }
  }

  const maxScore = Math.max(...scores, 1);
  const candidates: RectificationCandidate[] = scores.map((score, branchIndex) => {
    const desc = HOUR_DESCRIPTORS[branchIndex];
    return {
      branchIndex,
      branchName: desc.branch,
      timeRange: desc.range,
      representativeTime: desc.rep,
      score,
      confidencePct: Math.min(96, Math.round((score / maxScore) * 92)),
      traitsVi: desc.vi,
      traitsEn: desc.en,
    };
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}
