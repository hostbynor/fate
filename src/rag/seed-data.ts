import { FULL_TAROT_DECK } from '../engines/tarot-deck-data.ts';
import { ZODIAC_PROFILES } from '../engines/zodiac.ts';

export interface KnowledgeSeedUnit {
  slug: string;
  system: 'tu_vi' | 'bat_tu' | 'western' | 'zodiac' | 'tarot';
  school: string;
  entities: string[];
  sourceBook: string;
  chapter: string;
  titleVi: string;
  titleEn: string;
  contentVi: string;
  contentEn: string;
}

const TU_VI_SEEDS: KnowledgeSeedUnit[] = [
  {
    slug: 'tv-nam-tu-vi', system: 'tu_vi', school: 'nam_phai',
    entities: ['Tử Vi', 'Đế Tinh', 'Mệnh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang)', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Tử Vi — Đế Tinh chủ tôn quý và điều phối',
    titleEn: 'Zi Wei — Emperor Star of dignity and orchestration',
    contentVi: 'Tử Vi thuộc Âm Thổ, hóa khí là Tôn, chủ về khí chất lãnh đạo, lòng tự trọng và khả năng điều phối tổng thể. Trong Nam Phái, Tử Vi cần Tả Phù – Hữu Bật, Thiên Khôi – Thiên Việt hội chiếu để thành thế "Quân Thần Khánh Hội"; nếu đơn thủ không có cát tinh phò tá dễ mang tâm thế cô độc ("Cô Quân").',
    contentEn: 'Zi Wei (Yin Earth) signifies dignity, orchestration, and strategic stewardship. In the Southern School, it thrives when flanked by Zuo Fu, You Bi, Tian Kui, and Tian Yue; standing alone creates the "Solitary Sovereign" dynamic requiring deliberate collaboration.',
  },
  {
    slug: 'tv-nam-thien-co', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thiên Cơ', 'Mưu Sĩ', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thiên Cơ — Thiện tinh chủ trí tuệ mưu lược và biến chuyển',
    titleEn: 'Tian Ji — Strategist Star of intellect and adaptability',
    contentVi: 'Thiên Cơ thuộc Âm Mộc, là trục xoay mưu lược, tư duy hệ thống, nhạy bén đổi mới và thiện tâm. Điểm cần rèn của Thiên Cơ là tránh suy nghĩ quá nhiều dẫn đến do dự hoặc phân tâm.',
    contentEn: 'Tian Ji (Yin Wood) governs analytical strategy, adaptability, and ethical counsel. Its growth edge is turning agile mental movement into grounded follow-through.',
  },
  {
    slug: 'tv-nam-thai-duong', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thái Dương', 'Quan Lộc Chủ', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thái Dương — Nhật tinh chủ quang minh, bác ái và danh vọng',
    titleEn: 'Tai Yang — Sun Star of transparency and public service',
    contentVi: 'Thái Dương thuộc Dương Hỏa, chủ sự quang minh, hào phóng, thích cống hiến và bảo bọc người khác. Cư cung Dần – Mão – Thìn – Tỵ – Ngọ là Miếu Vượng phát huy rực rỡ; cư Tuất – Hợi – Tý là hãm địa, cần chú trọng cân bằng năng lượng tránh lao lực.',
    contentEn: 'Tai Yang (Yang Fire) radiates generosity, visibility, and civic responsibility. Brightest in daytime palaces (Tiger–Horse), while night placements invite sustainable pacing.',
  },
  {
    slug: 'tv-nam-vu-khuc', system: 'tu_vi', school: 'nam_phai',
    entities: ['Vũ Khúc', 'Tài Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Vũ Khúc — Tài tinh chủ quyết đoán và thực thi tài chính',
    titleEn: 'Wu Qu — Finance Star of decisive execution',
    contentVi: 'Vũ Khúc thuộc Âm Kim, là chính Tài tinh chủ về thực tiễn, kỷ luật tài chính, hành động dứt khoát và không ngại việc khó. Do mang khí Kim cứng cỏi nên cần mềm mại trong giao tiếp tình cảm.',
    contentEn: 'Wu Qu (Yin Metal) anchors material stewardship, crisp execution, and pragmatic courage, benefiting from deliberate warmth in close bonds.',
  },
  {
    slug: 'tv-nam-thien-dong', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thiên Đồng', 'Phúc Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thiên Đồng — Phúc tinh chủ hòa nhã, trẻ trung và hưởng phúc',
    titleEn: 'Tian Tong — Harmony Star of gentleness and renewal',
    contentVi: 'Thiên Đồng thuộc Dương Thủy, là Phúc tinh giàu lòng nhân hậu, dễ gần, có tâm hồn nghệ sĩ và khả năng hóa giải xung đột. Gặp chút thử thách kích phát lại giúp Thiên Đồng trưởng thành mạnh mẽ hơn.',
    contentEn: 'Tian Tong (Yang Water) brings warmth, peacemaking, and playful creativity; constructive challenges catalyze its full leadership potential.',
  },
  {
    slug: 'tv-nam-liem-trinh', system: 'tu_vi', school: 'nam_phai',
    entities: ['Liêm Trinh', 'Thứ Đào Hoa', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Liêm Trinh — Tù tinh kiêm Thứ Đào Hoa chủ nguyên tắc và sức hút',
    titleEn: 'Lian Zhen — Discipline and charismatic intensity',
    contentVi: 'Liêm Trinh thuộc Âm Hỏa, mang hai mặt: năng lực quản trị sắc sảo, tôn trọng trật tự – kỷ luật và sức hút giao tế nổi bật. Khi giữ tâm chính trực, Liêm Trinh tạo nên uy tín rất cao.',
    contentEn: 'Lian Zhen (Yin Fire) unites sharp institutional discipline with social magnetism, thriving on transparent integrity.',
  },
  {
    slug: 'tv-nam-thien-phu', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thiên Phủ', 'Nam Đẩu Đế Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thiên Phủ — Kho tàng chủ bảo toàn, vững chãi và bao dung',
    titleEn: 'Tian Fu — Treasury Star of stewardship and steadiness',
    contentVi: 'Thiên Phủ thuộc Dương Thổ, là Nam Đẩu Đế Tinh chủ kho lẫm, giữ gìn thành quả, phong thái khoan hòa và đáng tin cậy. Không ngại sát tinh nhẹ nhưng rất kỵ Không Kiếp làm rỗng kho.',
    contentEn: 'Tian Fu (Yang Earth) represents wise stewardship, preservation, and reassuring stability.',
  },
  {
    slug: 'tv-nam-thai-am', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thái Âm', 'Điền Tài Chủ', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thái Âm — Nguyệt tinh chủ tinh tế, thẩm mỹ và tích sản bền',
    titleEn: 'Tai Yin — Moon Star of refinement and steady wealth',
    contentVi: 'Thái Âm thuộc Âm Thủy, chủ về chiều sâu nội tâm, khiếu nghệ thuật, sự dịu dàng và tích lũy điền sản âm thầm. Sáng rực nhất khi đóng tại Dậu – Tuất – Hợi – Tý.',
    contentEn: 'Tai Yin (Yin Water) embodies aesthetic sensitivity, gentle empathy, and patient wealth accumulation, brightest in night palaces (Rooster–Rat).',
  },
  {
    slug: 'tv-nam-tham-lang', system: 'tu_vi', school: 'nam_phai',
    entities: ['Tham Lang', 'Chính Đào Hoa', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Tham Lang — Đa tài, giao tế rộng và khát vọng khám phá',
    titleEn: 'Tan Lang — Versatile desire, charm, and exploration',
    contentVi: 'Tham Lang thuộc Dương Mộc (thể Thủy), giàu sức hút xã giao, đa tài học nhanh và có duyên sâu với triết học – tâm linh về hậu vận. Cần định hướng khát vọng vào một mục tiêu tinh hoa thay vì dàn trải.',
    contentEn: 'Tan Lang blends magnetic versatility with deep curiosity; channeling broad desires into a clear craft unlocks extraordinary growth.',
  },
  {
    slug: 'tv-nam-cu-mon', system: 'tu_vi', school: 'nam_phai',
    entities: ['Cự Môn', 'Ám Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Cự Môn — Khẩu tài sắc bén, tư duy phản biện và nghiên cứu',
    titleEn: 'Ju Men — Eloquence, inquiry, and penetrating discernment',
    contentVi: 'Cự Môn thuộc Âm Thủy, chủ về năng lực ngôn ngữ, phản biện sâu, phân tích chi tiết và giảng dạy – tư vấn. Gặp Hóa Lộc, Hóa Quyền hoặc Thái Dương sáng sẽ chuyển "Ám" thành khẩu tài thuyết phục.',
    contentEn: 'Ju Men (Yin Water) sharpens analytical speech, teaching, and investigative depth; clarity and warmth dissolve misunderstandings.',
  },
  {
    slug: 'tv-nam-thien-tuong', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thiên Tướng', 'Ấn Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thiên Tướng — Ấn tinh chủ công bằng, trọng nghĩa và điều hòa',
    titleEn: 'Tian Xiang — Seal Star of fairness and diplomacy',
    contentVi: 'Thiên Tướng thuộc Dương Thủy, là Ấn tinh coi trọng chữ tín, công tâm, ngoại giao lịch thiệp và hỗ trợ đắc lực cho người đứng đầu. Luôn xét kỹ hai cung giáp biên (Tài Ấm giáp Ấn vs Hình Kỵ giáp Ấn).',
    contentEn: 'Tian Xiang (Yang Water) brings principled diplomacy, loyalty, and balanced advisory judgment.',
  },
  {
    slug: 'tv-nam-thien-luong', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thiên Lương', 'Ấm Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thiên Lương — Ấm tinh chủ che chở, y giáo và giải ách',
    titleEn: 'Tian Liang — Shelter Star of mentorship and protection',
    contentVi: 'Thiên Lương thuộc Dương Mộc (thể Thổ), mang khí chất trưởng thượng, thích nâng đỡ người yếu thế, hợp giáo dục, cố vấn, y tế và nghiên cứu. Cần giữ tinh thần cởi mở để tránh quá nguyên tắc.',
    contentEn: 'Tian Liang offers protective wisdom, ethical mentorship, and resilience through storms.',
  },
  {
    slug: 'tv-nam-that-sat', system: 'tu_vi', school: 'nam_phai',
    entities: ['Thất Sát', 'Tướng Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Thất Sát — Tướng tinh chủ dũng mãnh, độc lập và đột phá',
    titleEn: 'Qi Sha — Marshal Star of bold independence',
    contentVi: 'Thất Sát thuộc Dương Kim (đới Hỏa), tượng trưng cho ý chí thép, dám đi đường riêng, xử lý khủng hoảng nhanh và ghét sự rườm rà. Rất mạnh khi khai mở lĩnh vực mới.',
    contentEn: 'Qi Sha embodies decisive courage, pioneer independence, and fearless crisis resolution.',
  },
  {
    slug: 'tv-nam-pha-quan', system: 'tu_vi', school: 'nam_phai',
    entities: ['Phá Quân', 'Hao Tinh', 'Nam Phái'],
    sourceBook: 'Tử Vi Đẩu Số Tân Biên', chapter: 'Chương III · 14 Chính Tinh',
    titleVi: 'Phá Quân — Tiên phong cải cách, phá cũ lập mới',
    titleEn: 'Po Jun — Vanguard of reinvention and bold reform',
    contentVi: 'Phá Quân thuộc Âm Thủy, là ngôi sao tiên phong dám tháo dỡ khuôn mẫu cũ kỹ để kiến tạo cái mới. Gặp Hóa Lộc hoặc Lộc Tồn giúp quá trình cải cách chuyển hóa thành thành tựu thực chất.',
    contentEn: 'Po Jun breaks stagnant patterns to pioneer original breakthroughs; grounding reforms with clear resources yields lasting rewards.',
  },
  {
    slug: 'tv-bac-phai-phi-tinh', system: 'tu_vi', school: 'bac_phai',
    entities: ['Bắc Phái Phi Tinh', 'Lai Nhân Cung', 'Tứ Hóa', 'Tự Hóa'],
    sourceBook: 'Khâm Thiên Tứ Hóa Phi Tinh Bí Nghĩa', chapter: 'Nguyên lý Phi Cung & Lai Nhân Cung',
    titleVi: 'Nguyên lý Bắc Phái Phi Tinh: Lai Nhân Cung, Phi Tứ Hóa và Tự Hóa',
    titleEn: 'Northern Flying Star Principle: Lai Ren Palace & Self-Transformations',
    contentVi: 'Khác với Nam Phái trọng miếu hãm và cách cục phụ tinh, Bắc Phái Phi Tinh lấy 18 sao chính và Thiên Can từng cung làm trung tâm. Lai Nhân Cung (cung có Thiên Can trùng Can năm sinh) chỉ điểm xuất phát nhân duyên đời người; khi Can cung A hóa Lộc/Quyền/Khoa/Kỵ bay vào cung B sẽ tạo tuyến nhân quả trực tiếp, còn Tự Hóa báo hiệu năng lượng tự phát tán hoặc tự chuyển hóa ngay tại cung đó.',
    contentEn: 'Northern Flying Star Zi Wei centers on palace Heavenly Stems and the Lai Ren Palace (matching birth year stem). Flying Four Mutagens trace direct cause-and-effect vectors between palaces, while Self-Mutagens indicate internal transformation.',
  },
  {
    slug: 'tv-thien-luong-rule', system: 'tu_vi', school: 'thien_luong',
    entities: ['Phái Thiên Lương', 'Vòng Thái Tuế', 'Tuần', 'Triệt'],
    sourceBook: 'Tử Vi Nghiệm Lý (Cụ Thiên Lương)', chapter: 'Thế đứng Tam Hợp Thái Tuế & Âm Dương Nghịch Lý',
    titleVi: 'Đặc trưng Phái Thiên Lương: Vòng Thái Tuế, Tuần – Triệt và Ngũ Hành sinh khắc',
    titleEn: 'Thien Luong School: Tai Sui Triad & Tuan/Triet Balance',
    contentVi: 'Phái Thiên Lương đặt trọng tâm vào 4 thế đứng tam hợp (Thái Tuế – Thiếu Dương – Tang Môn – Thiếu Âm), ngũ hành bản mệnh tương sinh tương khắc với Cục và vai trò điều tiết của Tuần – Triệt án ngữ cung Mệnh/Thân.',
    contentEn: 'The Thien Luong lineage emphasizes the four Tai Sui triads, five-element harmony between Life Element and Bureau, and the moderating influence of Tuan and Triet.',
  },
  {
    slug: 'tv-trung-chau-rule', system: 'tu_vi', school: 'trung_chau',
    entities: ['Trung Châu Phái', 'Tinh Hệ', 'Song Tinh', 'Vương Đình Chi'],
    sourceBook: 'Trung Châu Tử Vi Đẩu Số (Vương Đình Chi)', chapter: '60 Tinh Hệ & Biến Hóa Tứ Hóa',
    titleVi: 'Đặc trưng Trung Châu Phái: Tinh Hệ cặp sao và chuyển hóa theo Đại Hạn',
    titleEn: 'Zhongzhou School: Star Pair Systems & Decade Dynamics',
    contentVi: 'Trung Châu Phái khảo sát 14 chính tinh theo từng cụm "Tinh Hệ" phối hợp cung đối diện (ví dụ Tử Phá, Cơ Nguyệt Đồng Lương, Nhật Cự), nhấn mạnh tính chất động khi gặp Tứ Hóa lưu niên và Đại Hạn.',
    contentEn: 'The Zhongzhou lineage interprets major stars as dynamic paired systems with their opposite palaces, tracking how decade and annual mutagens shift their expression.',
  },
];

const BA_ZI_SEEDS: KnowledgeSeedUnit[] = [
  {
    slug: 'bz-ty-kien-kiep-tai', system: 'bat_tu', school: 'tu_binh',
    entities: ['Tỷ Kiên', 'Kiếp Tài', 'Thập Thần'],
    sourceBook: 'Tử Bình Chân Thuyên (Thẩm Hiếu Chiêm)', chapter: 'Luận Thập Thần · Tỷ Kiếp',
    titleVi: 'Tỷ Kiên & Kiếp Tài — Tự chủ, đồng hành và cạnh tranh',
    titleEn: 'Friend (Bi Jian) & Rob Wealth (Jie Cai) — Autonomy & Peers',
    contentVi: 'Tỷ Kiên đại diện cho ý chí độc lập, sự tự tin và tình bằng hữu bình đẳng; Kiếp Tài mang tính quyết liệt, hành động nhanh và tinh thần cạnh tranh cao. Khi Thân Nhược, Tỷ Kiếp là trợ lực quý; khi Thân Vượng quá mức, cần Thực Thương tiết tú hoặc Quan Sát ước chế.',
    contentEn: 'Bi Jian fosters independence and equal alliance; Jie Cai brings bold drive and competitiveness. Helpful for a weak Day Master; channeled through Output or Officer when strong.',
  },
  {
    slug: 'bz-thuc-than-thuong-quan', system: 'bat_tu', school: 'tu_binh',
    entities: ['Thực Thần', 'Thương Quan', 'Thập Thần'],
    sourceBook: 'Tử Bình Chân Thuyên', chapter: 'Luận Thập Thần · Thực Thương',
    titleVi: 'Thực Thần & Thương Quan — Sáng tạo, biểu đạt và kỹ nghệ',
    titleEn: 'Eating God & Hurting Officer — Creative Output & Craft',
    contentVi: 'Thực Thần biểu hiện sự thong dong, tinh tế, hưởng thụ nghệ thuật và sáng tạo bền bỉ; Thương Quan sắc bén, phá cách, tài hoa nổi trội và dám chất vấn lối mòn. Thực Thương sinh Tài nên rất lợi cho chuyên môn sáng tạo và kinh doanh tri thức.',
    contentEn: 'Eating God brings calm craftsmanship and refined expression; Hurting Officer delivers daring innovation and eloquence, naturally generating Wealth through skill.',
  },
  {
    slug: 'bz-chinh-tai-thien-tai', system: 'bat_tu', school: 'tu_binh',
    entities: ['Chính Tài', 'Thiên Tài', 'Thập Thần'],
    sourceBook: 'Tử Bình Chân Thuyên', chapter: 'Luận Thập Thần · Tài Tinh',
    titleVi: 'Chính Tài & Thiên Tài — Quản trị nguồn lực và cơ hội thị trường',
    titleEn: 'Direct Wealth & Indirect Wealth — Stewardship & Opportunity',
    contentVi: 'Chính Tài tượng trưng cho thu nhập ổn định từ công sức tích lũy, tính thực tế và trách nhiệm; Thiên Tài phản ánh tầm nhìn rộng, hào phóng và khả năng nắm bắt cơ hội thương mại linh hoạt.',
    contentEn: 'Direct Wealth favors steady diligence and reliable stewardship; Indirect Wealth favors broad vision, generosity, and agile commercial opportunities.',
  },
  {
    slug: 'bz-chinh-quan-that-sat', system: 'bat_tu', school: 'tu_binh',
    entities: ['Chính Quan', 'Thất Sát', 'Thập Thần'],
    sourceBook: 'Tử Bình Chân Thuyên', chapter: 'Luận Thập Thần · Quan Sát',
    titleVi: 'Chính Quan & Thất Sát — Trách nhiệm, kỷ luật và bản lĩnh lãnh đạo',
    titleEn: 'Direct Officer & Seven Killings — Order & Strategic Courage',
    contentVi: 'Chính Quan đề cao uy tín, chuẩn mực, đạo đức công vụ và thăng tiến bài bản; Thất Sát là áp lực tôi luyện nên bản lĩnh phi thường, thích hợp xử lý dự án khó khi có Ấn hóa Sát hoặc Thực thần chế Sát.',
    contentEn: 'Direct Officer brings structured responsibility and honor; Seven Killings forges decisive leadership under pressure when balanced by Resource or Eating God.',
  },
  {
    slug: 'bz-chinh-an-thien-an', system: 'bat_tu', school: 'tu_binh',
    entities: ['Chính Ấn', 'Thiên Ấn', 'Thập Thần'],
    sourceBook: 'Tử Bình Chân Thuyên', chapter: 'Luận Thập Thần · Ấn Tinh',
    titleVi: 'Chính Ấn & Thiên Ấn — Tri thức, bảo hộ và trực giác độc đáo',
    titleEn: 'Direct Resource & Indirect Resource — Learning & Intuition',
    contentVi: 'Chính Ấn chủ về học vấn chính thống, lòng nhân ái, quý nhân nâng đỡ và sự điềm tĩnh; Thiên Ấn (Kiêu Thần) sắc sảo về tư duy phi tuyến tính, nghiên cứu chuyên sâu, tâm linh và giải pháp khác biệt.',
    contentEn: 'Direct Resource nurtures formal learning, kindness, and steady support; Indirect Resource awakens unconventional insight and specialized research.',
  },
  {
    slug: 'bz-ngu-dai-phap-dung-than', system: 'bat_tu', school: 'tu_binh',
    entities: ['Dụng Thần', 'Phù Ức', 'Điều Hậu', 'Thông Quan', 'Bệnh Dược', 'Tòng Cách'],
    sourceBook: 'Trích Thiên Tủy & Cùng Thông Bảo Giám', chapter: 'Ngũ Đại Pháp Thủ Dụng Thần',
    titleVi: 'Năm Đại Pháp Xác Định Dụng Thần trong Bát Tự Tứ Trụ',
    titleEn: 'The Five Grand Methods of Useful God Selection in BaZi',
    contentVi: 'Ngũ Đại Pháp gồm: (1) Phù Ức — Thân nhược cần Sinh/Trợ, Thân vượng cần Khắc/Tiết/Hao; (2) Điều Hậu — cân bằng hàn/nhiệt mùa Đông (cần Hỏa) và mùa Hạ (cần Thủy); (3) Thông Quan — dùng hành trung gian hòa giải hai hành đối xung; (4) Bệnh Dược — trị điểm mất cân bằng lớn nhất của cục; (5) Chuyên Vượng / Tòng Cách — thuận theo khí thế áp đảo khi Nhật chủ cực vượng hoặc cực nhược.',
    contentEn: 'The Five Grand Methods balance Support/Restraint, Seasonal Climate Regulation (Tiao Hou), Mediation, Remedy, and Following Dominant Momentum when the Day Master reaches extremes.',
  },
];

const WESTERN_SEEDS: KnowledgeSeedUnit[] = [
  {
    slug: 'ws-sun', system: 'western', school: 'tropical',
    entities: ['Sun', 'Mặt Trời', 'Vitality', 'Identity'],
    sourceBook: 'The Inner Sky (Steven Forrest) & Planetary Archetypes', chapter: 'Luminaries · The Sun',
    titleVi: 'Mặt Trời (Sun) — Bản sắc cốt lõi và hướng phát triển ý thức',
    titleEn: 'The Sun — Core Identity and Conscious Vitality',
    contentVi: 'Mặt Trời đại diện cho mục đích sống có ý thức, nguồn sinh lực sáng tạo và hành trình trở thành phiên bản chân thật nhất của chính mình. Nhà chứa Mặt Trời chỉ ra lĩnh vực đời sống nơi bạn tỏa sáng rõ rệt nhất.',
    contentEn: 'The Sun signifies conscious purpose, creative vitality, and the arena of life (by House) where your authentic voice radiates most clearly.',
  },
  {
    slug: 'ws-moon', system: 'western', school: 'tropical',
    entities: ['Moon', 'Mặt Trăng', 'Emotions', 'Instinct'],
    sourceBook: 'The Inner Sky & Hellenistic Astrology', chapter: 'Luminaries · The Moon',
    titleVi: 'Mặt Trăng (Moon) — Đời sống cảm xúc, nhu cầu an toàn và bản năng',
    titleEn: 'The Moon — Emotional Rhythm and Inner Sanctuary',
    contentVi: 'Mặt Trăng phản ánh thế giới nội tâm, cách bạn tìm cảm giác bình yên, ký ức gắn bó và phản xạ tự nhiên trước biến cố. Chăm sóc nhu cầu của Mặt Trăng là nền tảng cân bằng cảm xúc.',
    contentEn: 'The Moon governs emotional nourishment, instinctive memory, and what restores your inner sense of safety.',
  },
  {
    slug: 'ws-mercury-venus-mars', system: 'western', school: 'tropical',
    entities: ['Mercury', 'Venus', 'Mars', 'Sao Thủy', 'Sao Kim', 'Sao Hỏa'],
    sourceBook: 'Planets in Youth & Modern Psychological Astrology', chapter: 'Personal Planets',
    titleVi: 'Hành tinh cá nhân: Sao Thủy (Tư duy), Sao Kim (Giá trị), Sao Hỏa (Hành động)',
    titleEn: 'Personal Planets: Mercury (Mind), Venus (Values), Mars (Drive)',
    contentVi: 'Sao Thủy cho thấy cách bạn học hỏi, lập luận và đối thoại; Sao Kim thể hiện gu thẩm mỹ, cách yêu và điều bạn trân trọng; Sao Hỏa mô tả động lực hành động, ranh giới cá nhân và cách theo đuổi mục tiêu.',
    contentEn: 'Mercury shapes thought and dialogue; Venus reveals relational harmony and aesthetic values; Mars expresses initiative, courage, and boundary-setting.',
  },
  {
    slug: 'ws-jupiter-saturn', system: 'western', school: 'tropical',
    entities: ['Jupiter', 'Saturn', 'Sao Mộc', 'Sao Thổ'],
    sourceBook: 'Saturn: A New Look at an Old Devil (Liz Greene)', chapter: 'Social Planets',
    titleVi: 'Hành tinh xã hội: Sao Mộc (Mở rộng) & Sao Thổ (Cấu trúc trưởng thành)',
    titleEn: 'Social Planets: Jupiter (Expansion) & Saturn (Mastery)',
    contentVi: 'Sao Mộc mang đến tầm nhìn, cơ hội học hỏi và niềm tin mở rộng; Sao Thổ tượng trưng cho kỷ luật, trách nhiệm và sự trưởng thành vững chắc qua thử thách thời gian (đặc biệt chu kỳ Saturn Return ~29 tuổi).',
    contentEn: 'Jupiter expands horizons, wisdom, and opportunity; Saturn builds durable mastery, accountability, and long-term structure.',
  },
  {
    slug: 'ws-outer-nodes-chiron', system: 'western', school: 'tropical',
    entities: ['Uranus', 'Neptune', 'Pluto', 'North Node', 'Chiron'],
    sourceBook: 'Astrology for the Soul (Jan Spiller) & Chiron (Melanie Reinhart)', chapter: 'Transpersonal & Karmic Points',
    titleVi: 'Hành tinh thế hệ, Nút Bắc (North Node) và Chiron (Người chữa lành)',
    titleEn: 'Outer Planets, North Node & Chiron',
    contentVi: 'Thiên Vương tinh khơi dậy cách tân tự do; Hải Vương tinh nuôi dưỡng lòng từ bi và nghệ thuật; Diêm Vương tinh thúc đẩy chuyển hóa sâu. Nút Bắc chỉ hướng phát triển mới cần học trong đời này, còn Chiron gợi mở nơi vết thương cũ trở thành trí tuệ chữa lành.',
    contentEn: 'Uranus awakens originality, Neptune deepens imagination, Pluto catalyzes renewal, the North Node points toward unfamiliar growth, and Chiron turns vulnerability into wise mentorship.',
  },
  {
    slug: 'ws-houses-aspects', system: 'western', school: 'tropical',
    entities: ['Placidus', 'Whole Sign', 'Ascendant', 'Midheaven', 'Aspects'],
    sourceBook: 'Hellenistic Astrology (Chris Brennan)', chapter: 'House Systems & Ptolemaic Aspects',
    titleVi: 'Hệ thống Nhà Placidus vs Whole Sign và 5 Góc chiếu Ptolemaic',
    titleEn: 'Placidus vs Whole Sign Houses & Ptolemaic Aspects',
    contentVi: 'Placidus chia nhà theo thời gian sinh nhưng bị méo cung ở vĩ độ cao (>66.56°); Whole Sign gán trọn 30° mỗi cung cho 1 nhà, chống nhiễu giờ sinh tốt và là chuẩn cho Annual Profections. Năm góc chiếu chính gồm Trùng tụ (0°), Lục hợp (60°), Vuông góc (90°), Tam hợp (120°) và Đối đỉnh (180°).',
    contentEn: 'Placidus uses time-based quadrants but breaks down above 66.56° latitude; Whole Sign assigns one 30° sign per house for clean clarity. Major Ptolemaic aspects (0°, 60°, 90°, 120°, 180°) reveal dynamic planetary conversations.',
  },
];

export function buildAllKnowledgeSeeds(): KnowledgeSeedUnit[] {
  const zodiacSeeds: KnowledgeSeedUnit[] = ZODIAC_PROFILES.map((z) => ({
    slug: `zodiac-${z.id}`,
    system: 'zodiac',
    school: 'general',
    entities: [z.nameVi, z.nameEn, z.elementVi, z.elementEn, z.rulerVi],
    sourceBook: 'Bách Khoa Hoàng Đạo Nhiệt Đới (Minh Kính)',
    chapter: `Cung ${z.index + 1} · ${z.nameVi}`,
    titleVi: `${z.symbol} ${z.nameVi} (${z.dateRangeVi}) — Nguyên tố ${z.elementVi}`,
    titleEn: `${z.symbol} ${z.nameEn} (${z.dateRangeEn}) — ${z.elementEn} Element`,
    contentVi: `${z.nameVi} thuộc nguyên tố ${z.elementVi}, phẩm chất ${z.modalityVi}, do ${z.rulerVi} chủ quản. Đặc trưng nổi bật: ${z.traitsVi.join(', ')}. Chủ đề tuần: ${z.weeklyThemeVi}`,
    contentEn: `${z.nameEn} belongs to the ${z.elementEn} element (${z.modalityEn} modality), ruled by ${z.rulerEn}. Core traits: ${z.traitsEn.join(', ')}. Weekly theme: ${z.weeklyThemeEn}`,
  }));

  const tarotSeeds: KnowledgeSeedUnit[] = FULL_TAROT_DECK.map((c) => ({
    slug: `tarot-${c.id}`,
    system: 'tarot',
    school: 'rws',
    entities: [c.nameVi, c.nameEn, c.elementVi, c.astrologyCorrespVi, c.astrologyCorrespEn],
    sourceBook: 'Rider–Waite–Smith (1920) & Golden Dawn Book T',
    chapter: `${c.arcana} Arcana · ${c.nameEn}`,
    titleVi: `${c.nameVi} (${c.nameEn}) — ${c.astrologyCorrespVi}`,
    titleEn: `${c.nameEn} — ${c.astrologyCorrespEn}`,
    contentVi: `Xuôi: ${c.meaningUprightVi} Ngược: ${c.meaningReversedVi} Tương ứng Chiêm tinh Golden Dawn: ${c.astrologyCorrespVi}. ${c.loveVi} ${c.careerVi}`,
    contentEn: `Upright: ${c.meaningUprightEn} Reversed: ${c.meaningReversedEn} Golden Dawn correspondence: ${c.astrologyCorrespEn}. ${c.loveEn} ${c.careerEn}`,
  }));

  return [...TU_VI_SEEDS, ...BA_ZI_SEEDS, ...WESTERN_SEEDS, ...zodiacSeeds, ...tarotSeeds];
}
