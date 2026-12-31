import type { ZiWeiPalace, ZiWeiPattern } from './types.ts';

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function hasStar(palace: ZiWeiPalace, name: string): boolean {
  return palace.stars.some((s) => s.nameVi === name);
}

function hasAnyStar(palace: ZiWeiPalace, names: string[]): boolean {
  return names.some((n) => hasStar(palace, n));
}

function getStar(palace: ZiWeiPalace, name: string) {
  return palace.stars.find((s) => s.nameVi === name);
}

export function detectZiWeiPatterns(palaces: ZiWeiPalace[], lifeBranch: number): ZiWeiPattern[] {
  const byBranch = new Map<number, ZiWeiPalace>();
  for (const p of palaces) byBranch.set(p.branchIndex, p);

  const life = byBranch.get(lifeBranch);
  if (!life) return [];

  const sanFang = life.sanFangSiZheng
    .map((b) => byBranch.get(b))
    .filter((p): p is ZiWeiPalace => Boolean(p));

  const prevPalace = byBranch.get(mod12(lifeBranch - 1));
  const nextPalace = byBranch.get(mod12(lifeBranch + 1));

  const sanFangHas = (name: string) => sanFang.some((p) => hasStar(p, name));
  const sanFangBranches = [...life.sanFangSiZheng];
  const patterns: ZiWeiPattern[] = [];

  const pushPattern = (p: ZiWeiPattern) => {
    if (!patterns.some((existing) => existing.id === p.id)) {
      patterns.push(p);
    }
  };

  // 1. Tử Phủ Đồng Cung
  if (hasStar(life, 'Tử Vi') && hasStar(life, 'Thiên Phủ')) {
    pushPattern({
      id: 'tu-phu-dong-cung',
      nameVi: 'Tử Phủ Đồng Cung',
      nameEn: 'Emperor & Treasury Conjoined',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Tử Vi và Thiên Phủ đồng tọa cung Mệnh (tại Dần hoặc Thân), khí chất chững chạc, khả năng quy tụ và quản trị tài nguyên vững vàng.',
      summaryEn: 'Zi Wei and Tian Fu sit together in the Life Palace, signifying steadiness, leadership poise, and strong stewardship of resources.',
      involvedBranches: [lifeBranch],
    });
  }

  // 2. Tử Phủ Triều Viên
  if (
    (hasStar(life, 'Tử Vi') || hasStar(life, 'Thiên Phủ')) &&
    sanFangHas('Tử Vi') &&
    sanFangHas('Thiên Phủ') &&
    !(hasStar(life, 'Tử Vi') && hasStar(life, 'Thiên Phủ'))
  ) {
    pushPattern({
      id: 'tu-phu-trieu-vien',
      nameVi: 'Tử Phủ Triều Viên',
      nameEn: 'Emperor & Treasury Facing Court',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Tử Vi và Thiên Phủ hội chiếu trong Tam Phương Tứ Chính của Mệnh, chủ nền tảng sự nghiệp dày dặn và có quý nhân tương trợ.',
      summaryEn: 'Zi Wei and Tian Fu converge across the Life trine/opposition, indicating resilient institutional backing and long-term prestige.',
      involvedBranches: sanFangBranches,
    });
  }

  // 3. Cơ Nguyệt Đồng Lương
  const cndlCount = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'].filter((s) =>
    sanFangHas(s),
  ).length;
  if (cndlCount >= 3) {
    pushPattern({
      id: 'co-nguyet-dong-luong',
      nameVi: 'Cơ Nguyệt Đồng Lương',
      nameEn: 'Advisor–Moon–Harmony–Shelter',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Tam phương Mệnh quy tụ nhóm Thiên Cơ – Thái Âm – Thiên Đồng – Thiên Lương, thích hợp công việc tham mưu, chuyên môn sâu, tổ chức ổn định.',
      summaryEn: 'Life trine gathers Tian Ji, Tai Yin, Tian Tong, and Tian Liang—classic formation for strategy, advisory expertise, and steady administration.',
      involvedBranches: sanFangBranches,
    });
  }

  // 4. Sát Phá Lang
  if (sanFangHas('Thất Sát') && sanFangHas('Phá Quân') && sanFangHas('Tham Lang')) {
    pushPattern({
      id: 'sat-pha-lang',
      nameVi: 'Sát Phá Lang',
      nameEn: 'General–Pioneer–Desire Triad',
      category: 'transformative',
      badgeVi: 'Biến Cách',
      badgeEn: 'Transformative',
      summaryVi: 'Tam phương Mệnh hợp Thất Sát – Phá Quân – Tham Lang: trúc cơ mạnh về tiên phong, xoay chuyển hoàn cảnh, ưa bứt phá và hành động.',
      summaryEn: 'Qi Sha, Po Jun, and Tan Lang unite in the Life triad, signaling bold initiative, reinvention, and high tolerance for strategic change.',
      involvedBranches: sanFangBranches,
    });
  }

  // 5. Phủ Tướng Triều Viên
  if (sanFangHas('Thiên Phủ') && sanFangHas('Thiên Tướng')) {
    pushPattern({
      id: 'phu-tuong-trieu-vien',
      nameVi: 'Phủ Tướng Triều Viên',
      nameEn: 'Treasury & Seal Facing Court',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Thiên Phủ và Thiên Tướng hội chiếu tại Tam phương Mệnh, chủ trọng chữ tín, giữ kỷ cương, tài vận và nhân hòa bền bỉ.',
      summaryEn: 'Tian Fu and Tian Xiang support the Life trine, bringing integrity, diplomatic balance, and steady material accumulation.',
      involvedBranches: sanFangBranches,
    });
  }

  // 6. Nhật Nguyệt Tịnh Minh
  const sunPalace = palaces.find((p) => hasStar(p, 'Thái Dương'));
  const moonPalace = palaces.find((p) => hasStar(p, 'Thái Âm'));
  if (sunPalace && moonPalace) {
    const sunB = getStar(sunPalace, 'Thái Dương')?.brightness;
    const moonB = getStar(moonPalace, 'Thái Âm')?.brightness;
    if (
      (sunB === 'Miếu' || sunB === 'Vượng') &&
      (moonB === 'Miếu' || moonB === 'Vượng') &&
      (sanFangHas('Thái Dương') || sanFangHas('Thái Âm'))
    ) {
      pushPattern({
        id: 'nhat-nguyet-tinh-minh',
        nameVi: 'Nhật Nguyệt Tịnh Minh',
        nameEn: 'Sun & Moon Radiant Together',
        category: 'auspicious',
        badgeVi: 'Cát Cách',
        badgeEn: 'Auspicious',
        summaryVi: 'Thái Dương và Thái Âm đều đắc Miếu/Vượng chiếu về Mệnh, tư duy sáng rõ, kết hợp hài hòa giữa lý trí hành động và trực giác sâu sắc.',
        summaryEn: 'Both Sun and Moon shine in exalted brightness illuminating Life, uniting clear outward vision with subtle inward intuition.',
        involvedBranches: [lifeBranch, sunPalace.branchIndex, moonPalace.branchIndex],
      });
    }
  }

  // 7. Cự Nhật Đồng Cung
  if (hasStar(life, 'Cự Môn') && hasStar(life, 'Thái Dương')) {
    pushPattern({
      id: 'cu-nhat-dong-cung',
      nameVi: 'Cự Nhật Đồng Cung',
      nameEn: 'Eloquence & Sun Conjoined',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Cự Môn đồng cung Thái Dương tại Mệnh: Thái Dương hóa giải ám khí của Cự Môn, mạnh về biện luận, giảng dạy, truyền thông và pháp lý.',
      summaryEn: 'Ju Men paired with Tai Yang dispels shadow and sharpens persuasive speech, scholarship, and public visibility.',
      involvedBranches: [lifeBranch],
    });
  }

  // 8. Cự Cơ Đồng Lâm
  if (hasStar(life, 'Cự Môn') && hasStar(life, 'Thiên Cơ')) {
    pushPattern({
      id: 'cu-co-dong-lam',
      nameVi: 'Cự Cơ Đồng Lâm',
      nameEn: 'Eloquence & Advisor Conjoined',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Cự Môn đồng cung Thiên Cơ tại Mão/Dậu: tư duy phân tích sắc bén, ứng biến ngôn từ nhanh nhạy, hợp nghiên cứu và chiến lược.',
      summaryEn: 'Ju Men and Tian Ji conjoined bring incisive analytical thinking, agile rhetoric, and high intellectual adaptability.',
      involvedBranches: [lifeBranch],
    });
  }

  // 9. Minh Châu Xuất Hải
  if (
    lifeBranch === 7 &&
    life.stars.filter((s) => s.category === 'major').length === 0 &&
    sanFangHas('Thái Dương') &&
    sanFangHas('Thái Âm')
  ) {
    pushPattern({
      id: 'minh-chau-xuat-hai',
      nameVi: 'Minh Châu Xuất Hải',
      nameEn: 'Bright Pearl Rising from the Sea',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Mệnh vô chính diệu tại Mùi được Nhật tại Mão và Nguyệt tại Hợi vượng chiếu, càng trưởng thành càng bộc lộ khí độ thanh quang.',
      summaryEn: 'Empty Life Palace in Wei illuminated by bright Sun and Moon in trine, symbolizing luminous unfolding over time.',
      involvedBranches: sanFangBranches,
    });
  }

  // 10. Thạch Trung Ẩn Ngọc
  if ((lifeBranch === 0 || lifeBranch === 6) && hasStar(life, 'Cự Môn')) {
    pushPattern({
      id: 'thach-trung-an-ngoc',
      nameVi: 'Thạch Trung Ẩn Ngọc',
      nameEn: 'Jade Hidden Inside Stone',
      category: 'transformative',
      badgeVi: 'Biến Cách',
      badgeEn: 'Transformative',
      summaryVi: 'Cự Môn tọa Mệnh tại Tý/Ngọ: tài năng sâu sắc thường trải qua rèn giũa trước khi tỏa sáng; cần giữ sự điềm tĩnh và tránh tranh cãi vụn vặt.',
      summaryEn: 'Ju Men in Zi/Wu represents refined talent forged through patience and discipline before achieving lasting recognition.',
      involvedBranches: [lifeBranch],
    });
  }

  // 11. Mã Đầu Đới Kiếm
  if (lifeBranch === 6 && hasStar(life, 'Kình Dương')) {
    pushPattern({
      id: 'ma-dau-doi-kiem',
      nameVi: 'Mã Đầu Đới Kiếm',
      nameEn: 'Horse Head Bearing the Sword',
      category: 'transformative',
      badgeVi: 'Biến Cách',
      badgeEn: 'Transformative',
      summaryVi: 'Kình Dương cư Ngọ tại Mệnh: ý chí quyết liệt, hợp lập thân nơi xa hoặc lĩnh vực đòi hỏi kỷ luật cao, cần rèn kiềm chế nóng nảy.',
      summaryEn: 'Qing Yang at Wu in Life signals fierce resolve and breakthroughs forged in demanding arenas; balance speed with composure.',
      involvedBranches: [lifeBranch],
    });
  }

  // 12. Song Lộc Triều Viên
  const hasLocTon = sanFangHas('Lộc Tồn');
  const hasHoaLoc = sanFang.some((p) => p.stars.some((s) => s.mutagen === 'Hóa Lộc'));
  if (hasLocTon && hasHoaLoc) {
    pushPattern({
      id: 'song-loc-trieu-vien',
      nameVi: 'Song Lộc Triều Viên',
      nameEn: 'Twin Prosperities Converging',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Lộc Tồn và Hóa Lộc Năm Sinh cùng hội về Tam phương Mệnh, dòng chảy tài nguyên và cơ hội hanh thông.',
      summaryEn: 'Lu Cun and Natal Hua Lu meet in the Life trine, strengthening resource flow and fortunate timing.',
      involvedBranches: sanFangBranches,
    });
  }

  // 13. Tam Kỳ Gia Hội
  const natalMutagensInSanFang = new Set(
    sanFang.flatMap((p) => p.stars.map((s) => s.mutagen).filter(Boolean)),
  );
  if (
    natalMutagensInSanFang.has('Hóa Lộc') &&
    natalMutagensInSanFang.has('Hóa Quyền') &&
    natalMutagensInSanFang.has('Hóa Khoa')
  ) {
    pushPattern({
      id: 'tam-ky-gia-hoi',
      nameVi: 'Tam Kỳ Gia Hội',
      nameEn: 'Three Auspicious Mutagens Gathering',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Hóa Lộc – Hóa Quyền – Hóa Khoa hội tụ trong Tam phương Mệnh: kết hợp đủ tài lộc, thực quyền và danh tiếng học thuật.',
      summaryEn: 'Hua Lu, Hua Quan, and Hua Ke all converge in the Life trine—balancing prosperity, agency, and reputation.',
      involvedBranches: sanFangBranches,
    });
  }

  // 14. Quân Thần Khánh Hội
  if (
    hasStar(life, 'Tử Vi') &&
    sanFangHas('Tả Phù') &&
    sanFangHas('Hữu Bật')
  ) {
    pushPattern({
      id: 'quan-than-khanh-hoi',
      nameVi: 'Quân Thần Khánh Hội',
      nameEn: 'Sovereign & Ministers in Assembly',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Tử Vi tọa Mệnh có Tả Phù – Hữu Bật phò tá trong Tam phương, chủ khả năng lãnh đạo và tập hợp đội ngũ đồng lòng.',
      summaryEn: 'Zi Wei in Life supported by Zuo Fu and You Bi signifies strong leadership backed by capable allies.',
      involvedBranches: sanFangBranches,
    });
  }

  // 15. Văn Xương – Văn Khúc Giáp hoặc Hội Mệnh
  const xuongKhucFlank =
    prevPalace &&
    nextPalace &&
    ((hasStar(prevPalace, 'Văn Xương') && hasStar(nextPalace, 'Văn Khúc')) ||
      (hasStar(prevPalace, 'Văn Khúc') && hasStar(nextPalace, 'Văn Xương')));
  if (xuongKhucFlank || (sanFangHas('Văn Xương') && sanFangHas('Văn Khúc'))) {
    pushPattern({
      id: 'xuong-khuc-giap-hoi',
      nameVi: xuongKhucFlank ? 'Xương Khúc Giáp Mệnh' : 'Văn Quế Văn Hoa',
      nameEn: xuongKhucFlank ? 'Wen Chang & Wen Qu Flanking Life' : 'Literary & Artistic Convergence',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Văn Xương và Văn Khúc giáp hoặc hội chiếu cung Mệnh: khiếu thẩm mỹ, ngôn ngữ, học vấn và cảm thụ tinh tế.',
      summaryEn: 'Wen Chang and Wen Qu flank or illuminate Life, nurturing eloquence, scholarship, and artistic sensibility.',
      involvedBranches: xuongKhucFlank
        ? [mod12(lifeBranch - 1), lifeBranch, mod12(lifeBranch + 1)]
        : sanFangBranches,
    });
  }

  // 16. Tả Hữu Đồng Cung / Hội Chiếu
  if (hasStar(life, 'Tả Phù') && hasStar(life, 'Hữu Bật')) {
    pushPattern({
      id: 'ta-huu-dong-cung',
      nameVi: 'Tả Hữu Đồng Cung',
      nameEn: 'Left & Right Aids Conjoined',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Tả Phù – Hữu Bật đồng tọa cung Mệnh, dễ nhận được sự nâng đỡ của đồng sự và mạng lưới cộng tác tin cậy.',
      summaryEn: 'Zuo Fu and You Bi sit together in Life, indicating generous collaborators and strong social support.',
      involvedBranches: [lifeBranch],
    });
  }

  // 17. Khôi Việt Hội Chiếu (Tọa Quý Hướng Quý)
  if (sanFangHas('Thiên Khôi') && sanFangHas('Thiên Việt')) {
    pushPattern({
      id: 'khoi-viet-hoi-chieu',
      nameVi: 'Tọa Quý Hướng Quý (Khôi Việt)',
      nameEn: 'Dual Noble Stars Illuminating',
      category: 'auspicious',
      badgeVi: 'Cát Cách',
      badgeEn: 'Auspicious',
      summaryVi: 'Thiên Khôi – Thiên Việt đồng hội Tam phương Mệnh, thường gặp thầy giỏi, tiền bối nâng đỡ đúng thời điểm then chốt.',
      summaryEn: 'Tian Kui and Tian Yue illuminate Life, reflecting timely mentorship and open doors at pivotal moments.',
      involvedBranches: sanFangBranches,
    });
  }

  // 18. Mệnh Vô Chính Diệu
  const lifeMajors = life.stars.filter((s) => s.category === 'major');
  if (lifeMajors.length === 0) {
    pushPattern({
      id: 'menh-vo-chinh-dieu',
      nameVi: 'Mệnh Vô Chính Diệu',
      nameEn: 'Empty Life Palace (Mirrored Stars)',
      category: 'transformative',
      badgeVi: 'Biến Cách',
      badgeEn: 'Transformative',
      summaryVi: 'Cung Mệnh không có Chính tinh, mượn sao cung Thiên Di đối chiếu; người có độ linh hoạt cao, dễ thích nghi môi trường nhưng cần định hướng rõ ràng.',
      summaryEn: 'Life Palace borrows major stars from Travel opposite—highly adaptable and observant, thriving when anchored by clear principles.',
      involvedBranches: [lifeBranch, mod12(lifeBranch + 6)],
    });
  }

  // 19. Không Kiếp Giáp hoặc Thủ Mệnh
  const kongJieFlank =
    prevPalace &&
    nextPalace &&
    ((hasStar(prevPalace, 'Địa Không') && hasStar(nextPalace, 'Địa Kiếp')) ||
      (hasStar(prevPalace, 'Địa Kiếp') && hasStar(nextPalace, 'Địa Không')));
  if (kongJieFlank || (hasStar(life, 'Địa Không') && hasStar(life, 'Địa Kiếp'))) {
    pushPattern({
      id: 'khong-kiep-giap-thu',
      nameVi: kongJieFlank ? 'Không Kiếp Giáp Mệnh' : 'Mệnh Lý Phùng Không Kiếp',
      nameEn: kongJieFlank ? 'Void & Loss Flanking Life' : 'Void & Loss in Life',
      category: 'cautionary',
      badgeVi: 'Cần Lưu Tâm',
      badgeEn: 'Mindful Focus',
      summaryVi: 'Địa Không – Địa Kiếp giáp hoặc đồng thủ Mệnh: tư duy phi truyền thống, trực giác mạnh về sáng tạo/triết học nhưng cần quản trị rủi ro tài chính chặt chẽ.',
      summaryEn: 'Di Kong and Di Jie flank or occupy Life—unconventional imagination and philosophical depth paired with a need for prudent risk buffers.',
      involvedBranches: kongJieFlank
        ? [mod12(lifeBranch - 1), lifeBranch, mod12(lifeBranch + 1)]
        : [lifeBranch],
    });
  }

  // 20. Linh Xương Đà Vũ / Hình Kỵ Giáp
  if (
    sanFangHas('Linh Tinh') &&
    sanFangHas('Văn Xương') &&
    sanFangHas('Đà La') &&
    sanFangHas('Vũ Khúc')
  ) {
    pushPattern({
      id: 'linh-xuong-da-vu',
      nameVi: 'Linh Xương Đà Vũ',
      nameEn: 'Bell–Letters–Hinder–Finance',
      category: 'cautionary',
      badgeVi: 'Cần Lưu Tâm',
      badgeEn: 'Mindful Focus',
      summaryVi: 'Hội đủ Linh Tinh – Văn Xương – Đà La – Vũ Khúc trong Tam phương: tránh quyết định bốc đồng về giấy tờ, hợp đồng và tài sản trong các năm xung chiếu.',
      summaryEn: 'Ling Xing, Wen Chang, Tuo Luo, and Wu Qu converge—calls for double-checking contracts, commitments, and financial pacing.',
      involvedBranches: sanFangBranches,
    });
  } else if (hasAnyStar(life, ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh']) && life.stars.some((s) => s.mutagen === 'Hóa Kỵ')) {
    pushPattern({
      id: 'sat-ky-dong-cung',
      nameVi: 'Sát Tinh Hội Hóa Kỵ',
      nameEn: 'Malefic & Hua Ji Convergence',
      category: 'cautionary',
      badgeVi: 'Cần Lưu Tâm',
      badgeEn: 'Mindful Focus',
      summaryVi: 'Cung Mệnh vừa có Sát tinh vừa có Hóa Kỵ: nội lực chịu áp lực cao, nên chuyển hóa sự cầu toàn thành kỷ luật chuyên môn thay vì tự tạo căng thẳng.',
      summaryEn: 'A malefic star shares Life with Hua Ji—channel intensity into disciplined craftsmanship rather than perfectionistic stress.',
      involvedBranches: [lifeBranch],
    });
  }

  return patterns;
}
