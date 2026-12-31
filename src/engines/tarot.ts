import { FULL_TAROT_DECK } from './tarot-deck-data.ts';
import type { DrawnTarotCard, TarotCardData, TarotSpreadType, WesternChart } from './types.ts';

export interface SpreadPositionDef {
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
}

export interface SpreadConfig {
  id: TarotSpreadType;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  positions: SpreadPositionDef[];
}

export const TAROT_SPREADS: Record<TarotSpreadType, SpreadConfig> = {
  one_card: {
    id: 'one_card',
    nameVi: '1 Lá — Thông Điệp Hôm Nay',
    nameEn: '1 Card — Daily Reflection',
    subtitleVi: 'Tín hiệu cốt lõi và trọng tâm chiêm nghiệm trong ngày.',
    subtitleEn: 'One focused archetype to anchor mindfulness today.',
    positions: [
      {
        nameVi: 'Thông điệp cốt lõi',
        nameEn: 'Core Archetype',
        descVi: 'Năng lượng chủ đạo và lời nhắc thực tế cho câu hỏi của bạn.',
        descEn: 'Dominant theme and grounded insight for your question.',
      },
    ],
  },
  three_card: {
    id: 'three_card',
    nameVi: '3 Lá — Quá Khứ · Hiện Tại · Tương Lai',
    nameEn: '3 Cards — Past · Present · Future',
    subtitleVi: 'Dòng chảy nhân quả từ nền tảng cũ đến hướng mở phía trước.',
    subtitleEn: 'How prior momentum shapes the present and opens what comes next.',
    positions: [
      { nameVi: 'Quá khứ', nameEn: 'Past', descVi: 'Cội nguồn và trải nghiệm đã dẫn tới tình huống này.', descEn: 'Roots and prior momentum shaping today.' },
      { nameVi: 'Hiện tại', nameEn: 'Present', descVi: 'Trọng tâm năng lượng và cơ hội ngay lúc này.', descEn: 'Current focal point and active choice.' },
      { nameVi: 'Hướng mở tương lai', nameEn: 'Emerging Path', descVi: 'Xu hướng tự nhiên nếu bạn giữ nhịp hiện tại.', descEn: 'Likely direction along your present trajectory.' },
    ],
  },
  love: {
    id: 'love',
    nameVi: '5 Lá — Soi Chiếu Tình Cảm',
    nameEn: '5 Cards — Relationship Mirror',
    subtitleVi: 'Khám phá nhịp điệu hai phía, điểm giao thoa và lời khuyên gắn kết.',
    subtitleEn: 'Clarifying both perspectives, shared dynamics, and constructive guidance.',
    positions: [
      { nameVi: 'Năng lượng của bạn', nameEn: 'Your Energy', descVi: 'Tâm thế và mong muốn thật sự của bạn.', descEn: 'Your authentic emotional stance.' },
      { nameVi: 'Năng lượng đối phương', nameEn: 'Their Energy', descVi: 'Cách đối phương cảm nhận và phản hồi.', descEn: 'How the other person experiences this bond.' },
      { nameVi: 'Sợi dây kết nối', nameEn: 'Shared Bridge', descVi: 'Điểm chung nuôi dưỡng mối quan hệ.', descEn: 'Common ground sustaining the connection.' },
      { nameVi: 'Thử thách cần thấu hiểu', nameEn: 'Key Tension', descVi: 'Điều cần đối thoại minh bạch để gỡ nút.', descEn: 'Friction inviting honest dialogue.' },
      { nameVi: 'Lời khuyên hài hòa', nameEn: 'Harmonizing Guidance', descVi: 'Bước đi thực tế giúp mối quan hệ trưởng thành.', descEn: 'Practical way to nurture healthy growth.' },
    ],
  },
  career: {
    id: 'career',
    nameVi: '5 Lá — Định Hướng Sự Nghiệp',
    nameEn: '5 Cards — Career & Craft',
    subtitleVi: 'Đánh giá nội lực, cơ hội thị trường, rào cản và chiến lược bước tiếp.',
    subtitleEn: 'Assessing strengths, external climate, blocks, and strategic next steps.',
    positions: [
      { nameVi: 'Vị thế hiện tại', nameEn: 'Current Standing', descVi: 'Năng lực và bối cảnh nghề nghiệp hiện nay.', descEn: 'Present professional footing.' },
      { nameVi: 'Thế mạnh cốt lõi', nameEn: 'Core Strength', descVi: 'Lợi thế nổi bật bạn nên phát huy.', descEn: 'Key asset to leverage right now.' },
      { nameVi: 'Rào cản cần tháo gỡ', nameEn: 'Hidden Obstacle', descVi: 'Điểm nghẽn tư duy hoặc môi trường.', descEn: 'Bottleneck asking for clarity.' },
      { nameVi: 'Hành động chiến lược', nameEn: 'Strategic Action', descVi: 'Bước đi cụ thể mang lại hiệu quả nhất.', descEn: 'Highest-leverage practical action.' },
      { nameVi: 'Triển vọng 3–6 tháng', nameEn: '3–6 Month Outlook', descVi: 'Thành quả và hướng phát triển sắp tới.', descEn: 'Emerging momentum over coming months.' },
    ],
  },
  celtic_cross: {
    id: 'celtic_cross',
    nameVi: '10 Lá — Celtic Cross Chuyên Sâu',
    nameEn: '10 Cards — Celtic Cross',
    subtitleVi: 'Trải bài cổ điển toàn diện 10 vị trí từ cốt lõi nội tâm tới kết quả dài hạn.',
    subtitleEn: 'The classic 10-card architectural spread mapping inner roots to long-term synthesis.',
    positions: [
      { nameVi: '1. Hiện tại (Tâm điểm)', nameEn: '1. Present Heart', descVi: 'Bản chất cốt lõi của vấn đề ngay lúc này.', descEn: 'Core essence of the present situation.' },
      { nameVi: '2. Thách thức giao cắt', nameEn: '2. Crossing Challenge', descVi: 'Lực tác động trực tiếp hoặc bài kiểm tra cần vượt qua.', descEn: 'Immediate challenge or catalyst crossing you.' },
      { nameVi: '3. Nền tảng tiềm thức', nameEn: '3. Subconscious Root', descVi: 'Động lực sâu xa nằm dưới bề mặt.', descEn: 'Deep underlying root or unspoken motive.' },
      { nameVi: '4. Quá khứ gần', nameEn: '4. Recent Past', descVi: 'Sự kiện vừa qua đang dần lùi lại.', descEn: 'Recent influence now receding.' },
      { nameVi: '5. Mục tiêu ý thức (Vương miện)', nameEn: '5. Crown / Aspiration', descVi: 'Điều cao nhất bạn đang hướng tới.', descEn: 'Conscious aspiration and best potential.' },
      { nameVi: '6. Tương lai gần', nameEn: '6. Near Future', descVi: 'Diễn biến kế tiếp trong vài tuần tới.', descEn: 'Next step unfolding soon.' },
      { nameVi: '7. Thái độ của bạn', nameEn: '7. Your Stance', descVi: 'Cách bạn đang nhìn nhận chính mình.', descEn: 'Your attitude and inner posture.' },
      { nameVi: '8. Môi trường xung quanh', nameEn: '8. External Environment', descVi: 'Con người và hoàn cảnh tác động từ bên ngoài.', descEn: 'People and external currents around you.' },
      { nameVi: '9. Hy vọng & Nỗi lo', nameEn: '9. Hopes & Fears', descVi: 'Kỳ vọng thầm kín đi kèm sự e ngại.', descEn: 'Inner hopes mirrored by quiet concerns.' },
      { nameVi: '10. Kết quả tổng hợp', nameEn: '10. Synthesis Outcome', descVi: 'Tổng kết hướng mở dài hạn từ toàn bộ 9 lá trên.', descEn: 'Integrated culmination of the entire spread.' },
    ],
  },
};

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawTarotSpread(
  spreadType: TarotSpreadType,
  allowReversed = true,
): DrawnTarotCard[] {
  const config = TAROT_SPREADS[spreadType];
  const shuffled = fisherYatesShuffle(FULL_TAROT_DECK);

  return config.positions.map((pos, idx) => ({
    positionIndex: idx,
    positionNameVi: pos.nameVi,
    positionNameEn: pos.nameEn,
    positionDescVi: pos.descVi,
    positionDescEn: pos.descEn,
    card: shuffled[idx],
    isReversed: allowReversed ? Math.random() < 0.35 : false,
    isFlipped: false,
  }));
}

export function drawTarotSpreadDeterministic(
  spreadType: TarotSpreadType,
): DrawnTarotCard[] {
  const config = TAROT_SPREADS[spreadType];
  const fixedIndices = [17, 1, 21, 9, 10, 14, 19, 0, 2, 18];

  return config.positions.map((pos, idx) => ({
    positionIndex: idx,
    positionNameVi: pos.nameVi,
    positionNameEn: pos.nameEn,
    positionDescVi: pos.descVi,
    positionDescEn: pos.descEn,
    card: FULL_TAROT_DECK[fixedIndices[idx % fixedIndices.length]],
    isReversed: false,
    isFlipped: false,
  }));
}

export interface TarotAstrologyLink {
  cardId: string;
  cardNameVi: string;
  cardNameEn: string;
  correspVi: string;
  correspEn: string;
  matchedPlanetVi?: string;
  matchedPlanetEn?: string;
  matchedSignVi?: string;
  matchedHouse?: number | null;
  bridgeNoteVi: string;
  bridgeNoteEn: string;
}

export function linkTarotToNatalChart(
  drawnCards: DrawnTarotCard[],
  chart: WesternChart,
): TarotAstrologyLink[] {
  return drawnCards.map(({ card }) => {
    const matchedPlanet = card.astrologyPlanetEn
      ? chart.planets.find((p) => p.nameEn.toLowerCase() === card.astrologyPlanetEn?.toLowerCase())
      : undefined;

    const matchedSignPlanets = card.astrologySignEn
      ? chart.planets.filter((p) => p.signEn.toLowerCase() === card.astrologySignEn?.toLowerCase())
      : [];

    const houseSystem = chart.effectiveHouseSystem;

    if (matchedPlanet) {
      const h = houseSystem === 'whole_sign' ? matchedPlanet.houseWholeSign : matchedPlanet.housePlacidus;
      return {
        cardId: card.id,
        cardNameVi: card.nameVi,
        cardNameEn: card.nameEn,
        correspVi: card.astrologyCorrespVi,
        correspEn: card.astrologyCorrespEn,
        matchedPlanetVi: matchedPlanet.nameVi,
        matchedPlanetEn: matchedPlanet.nameEn,
        matchedSignVi: matchedPlanet.signVi,
        matchedHouse: h,
        bridgeNoteVi: `Lá ${card.nameVi} kích hoạt trực tiếp ${matchedPlanet.nameVi} gốc tại ${matchedPlanet.signVi} (${matchedPlanet.formattedDegree})${h ? ` · Nhà ${h}` : ''}.`,
        bridgeNoteEn: `${card.nameEn} resonates directly with your natal ${matchedPlanet.nameEn} in ${matchedPlanet.signEn} (${matchedPlanet.formattedDegree})${h ? ` · House ${h}` : ''}.`,
      };
    }

    if (matchedSignPlanets.length > 0) {
      const first = matchedSignPlanets[0];
      const h = houseSystem === 'whole_sign' ? first.houseWholeSign : first.housePlacidus;
      return {
        cardId: card.id,
        cardNameVi: card.nameVi,
        cardNameEn: card.nameEn,
        correspVi: card.astrologyCorrespVi,
        correspEn: card.astrologyCorrespEn,
        matchedPlanetVi: first.nameVi,
        matchedPlanetEn: first.nameEn,
        matchedSignVi: first.signVi,
        matchedHouse: h,
        bridgeNoteVi: `Lá ${card.nameVi} (${card.astrologyCorrespVi}) chạm vào ${matchedSignPlanets.map((p) => p.nameVi).join(', ')} gốc trên Bản đồ sao của bạn${h ? ` (Nhà ${h})` : ''}.`,
        bridgeNoteEn: `${card.nameEn} (${card.astrologyCorrespEn}) activates your natal ${matchedSignPlanets.map((p) => p.nameEn).join(', ')}${h ? ` (House ${h})` : ''}.`,
      };
    }

    return {
      cardId: card.id,
      cardNameVi: card.nameVi,
      cardNameEn: card.nameEn,
      correspVi: card.astrologyCorrespVi,
      correspEn: card.astrologyCorrespEn,
      bridgeNoteVi: `Lá ${card.nameVi} tương ứng ${card.astrologyCorrespVi} theo hệ Golden Dawn, gợi mở bài học cân bằng nguyên tố ${card.elementVi}.`,
      bridgeNoteEn: `${card.nameEn} corresponds to ${card.astrologyCorrespEn} in the Golden Dawn system, inviting ${card.elementEn} elemental balance.`,
    };
  });
}

export function getTarotCardById(id: string): TarotCardData | undefined {
  return FULL_TAROT_DECK.find((c) => c.id === id);
}
