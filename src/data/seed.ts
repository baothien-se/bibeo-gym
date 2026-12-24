import type { CustomFood, Exercise, Routine } from '../domain/types';

const SEED_TS = '2026-01-01T00:00:00.000Z';

function makeEx(
  id: string,
  nameVi: string,
  nameEn: string,
  primaryMuscle: Exercise['primaryMuscle'],
  secondaryMuscles: Exercise['secondaryMuscles'],
  equipment: Exercise['equipment'],
  isCompound: boolean,
  instructions: [string, string, string]
): Exercise {
  return {
    id,
    nameVi,
    nameEn,
    primaryMuscle,
    secondaryMuscles,
    equipment,
    isCompound,
    instructions,
    isCustom: false,
    updatedAt: SEED_TS,
  };
}

export const SEED_EXERCISES: Exercise[] = [
  // CHEST (7)
  makeEx('ex-barbell-bench-press', 'Đẩy ngực ngang thanh đòn', 'Barbell Bench Press', 'chest', ['triceps', 'shoulders'], 'barbell', true, [
    'Nằm ngửa trên ghế phẳng, ép chặt hai bả vai xuống ghế và giữ lưng dưới cong nhẹ tự nhiên.',
    'Hạ thanh đòn có kiểm soát xuống ngang giữa ngực, khuỷu tay tạo góc khoảng 45–60 độ so với thân.',
    'Đạp chắc chân xuống sàn, đẩy thanh đòn dứt khoát lên vị trí ban đầu và thở ra ở đỉnh.',
  ]),
  makeEx('ex-incline-dumbbell-press', 'Đẩy ngực trên tạ đơn', 'Incline Dumbbell Press', 'chest', ['shoulders', 'triceps'], 'dumbbell', true, [
    'Chỉnh ghế nghiêng 30 độ, đặt tạ đơn ngang vai với khuỷu tay hơi khép về phía thân.',
    'Hạ tạ sâu cảm nhận căng cơ ngực trên trong 2–3 giây.',
    'Đẩy tạ lên hội tụ nhẹ phía trên ngực trên, không va chạm mạnh hai quả tạ.',
  ]),
  makeEx('ex-incline-barbell-press', 'Đẩy ngực trên thanh đòn', 'Incline Barbell Press', 'chest', ['shoulders', 'triceps'], 'barbell', true, [
    'Chỉnh ghế nghiêng 30 độ, nắm thanh đòn rộng hơn vai một chút.',
    'Hạ thanh đòn chậm xuống vùng ngực trên dưới xương đòn.',
    'Đẩy thẳng lên theo đường hơi chéo về phía trên vai, siết cơ ngực trên.',
  ]),
  makeEx('ex-dumbbell-bench-press', 'Đẩy ngực ngang tạ đơn', 'Dumbbell Bench Press', 'chest', ['triceps', 'shoulders'], 'dumbbell', true, [
    'Nằm ghế phẳng, giữ bả vai ép sát ghế và hai bàn chân đặt vững trên sàn.',
    'Hạ hai quả tạ sâu xuống hai bên ngực với khuỷu tay kiểm soát.',
    'Đẩy mạnh lên và siết ngực ở đỉnh chuyển động.',
  ]),
  makeEx('ex-cable-chest-fly', 'Ép ngực dây cáp', 'Cable Chest Fly', 'chest', ['shoulders'], 'cable', false, [
    'Đứng giữa khung cáp, bước một chân lên trước giữ thăng bằng, khuỷu tay hơi cong cố định.',
    'Ép hai tay về phía trước ngực theo hình vòng cung rộng.',
    'Giữ 1 giây siết ngực rồi mở tay chậm rãi trở về vị trí căng ngực.',
  ]),
  makeEx('ex-pec-deck-fly', 'Ép ngực máy', 'Pec Deck Machine Fly', 'chest', ['shoulders'], 'machine', false, [
    'Chỉnh yên ghế sao cho tay cầm ngang giữa ngực, lưng áp sát tựa.',
    'Kéo hai cánh tay khép lại trước ngực bằng lực cơ ngực, không nhún vai.',
    'Trả tay về chậm rãi có kiểm soát đến khi ngực căng hết biên độ.',
  ]),
  makeEx('ex-chest-dips', 'Chống xà kép tập ngực', 'Weighted Chest Dips', 'chest', ['triceps', 'shoulders'], 'bodyweight', true, [
    'Nắm chắc hai thanh xà kép, hơi đổ thân người về phía trước khoảng 20–30 độ.',
    'Hạ người xuống chậm cho tới khi vai ngang hoặc thấp hơn khuỷu tay một chút.',
    'Đẩy người lên bằng lực ngực và tay sau, giữ kiểm soát vai.',
  ]),
  makeEx('ex-push-up', 'Hít đất tiêu chuẩn', 'Standard Push-Up', 'chest', ['triceps', 'shoulders', 'core'], 'bodyweight', true, [
    'Đặt hai tay rộng hơn vai một chút, siết chặt bụng và mông tạo đường thẳng từ vai tới gót chân.',
    'Hạ ngực gần chạm sàn với khuỷu tay khép góc khoảng 45 độ so với thân.',
    'Đẩy mạnh lên hết tầm và thở ra đều.',
  ]),

  // BACK (8)
  makeEx('ex-conventional-deadlift', 'Kéo tạ chết truyền thống', 'Conventional Deadlift', 'back', ['hamstrings', 'glutes', 'quads', 'core'], 'barbell', true, [
    'Đứng giữa thanh đòn (thanh nằm giữa bàn chân), gập hông nắm thanh rộng hơn vai, giữ lưng thẳng.',
    'Hít sâu gồng chặt bụng, kéo nhẹ thanh đòn lấy lực căng rồi đạp sàn đứng lên.',
    'Khóa hông gọn ở đỉnh (không ngửa lưng quá mức), hạ thanh sát đùi và ống đồng có kiểm soát.',
  ]),
  makeEx('ex-barbell-row', 'Kéo xô gập người thanh đòn', 'Barbell Row', 'back', ['biceps', 'core'], 'barbell', true, [
    'Đứng rộng bằng vai, gập hông 45 độ giữ lưng thẳng trung tính và siết core.',
    'Kéo thanh đòn về phía bụng dưới, ép chặt hai bả vai vào nhau.',
    'Hạ thanh chậm xuống cho xô giãn hết biên độ mà không đung đưa lưng.',
  ]),
  makeEx('ex-pull-up', 'Kéo xà đơn', 'Pull-Up', 'back', ['biceps', 'core'], 'bodyweight', true, [
    'Nắm xà rộng hơn vai, lòng bàn tay hướng ra trước, thả lỏng vai rồi kéo hạ bả vai xuống.',
    'Kéo thân người lên cho đến khi cằm vượt qua thanh xà, tập trung kéo bằng khuỷu tay.',
    'Hạ người xuống chậm rãi trong 2–3 giây để kích thích cơ xô tối đa.',
  ]),
  makeEx('ex-lat-pulldown', 'Kéo xô máy cáp trên', 'Lat Pulldown', 'back', ['biceps'], 'cable', true, [
    'Ngồi chắc dưới đệm đùi, nắm thanh kéo rộng hơn vai, hơi ngả thân 10–15 độ.',
    'Kéo thanh xuống ngang ngực trên bằng cách kéo khuỷu tay hướng xuống hông.',
    'Thả thanh lên chậm có kiểm soát, không thả rơi tạ.',
  ]),
  makeEx('ex-seated-cable-row', 'Ngồi kéo cáp giữa lưng', 'Seated Cable Row', 'back', ['biceps'], 'cable', true, [
    'Ngồi thẳng lưng, đầu gối hơi chùng, giữ ngực mở.',
    'Kéo tay cầm về phía rốn, siết chặt giữa lưng và bả vai 1 giây.',
    'Đưa tay về trước chậm rãi giữ lưng ổn định, không gù cột sống.',
  ]),
  makeEx('ex-one-arm-dumbbell-row', 'Kéo xô tạ đơn 1 tay', 'One-Arm Dumbbell Row', 'back', ['biceps'], 'dumbbell', true, [
    'Chống một tay và đầu gối lên ghế phẳng, giữ lưng song song mặt sàn.',
    'Kéo tạ đơn theo đường cong nhẹ về phía hông thay vì kéo thẳng lên vai.',
    'Hạ tạ xuống hết tầm để cơ xô duỗi căng hoàn toàn.',
  ]),
  makeEx('ex-chest-supported-row', 'Kéo lưng máy tựa ngực', 'Chest-Supported Machine Row', 'back', ['biceps'], 'machine', true, [
    'Áp sát ngực vào đệm tựa để cố định hoàn toàn cột sống.',
    'Kéo tay cầm về sau bằng lưng giữa và xô, dừng 1 giây siết chặt.',
    'Trả tạ chậm về vị trí duỗi vai ban đầu.',
  ]),
  makeEx('ex-straight-arm-pulldown', 'Kéo cáp thẳng tay cô lập xô', 'Straight-Arm Cable Pulldown', 'back', ['triceps', 'core'], 'cable', false, [
    'Đứng hơi gập hông, nắm thanh ngang ở ròng rọc cao với cánh tay hơi cong cố định.',
    'Dùng cơ xô ép thanh cáp xuống sát đùi trước.',
    'Đưa tay lên lại ngang trán chậm rãi cảm nhận căng dọc cánh xô.',
  ]),

  // SHOULDERS (6)
  makeEx('ex-overhead-press', 'Đẩy vai đứng thanh đòn', 'Overhead Press', 'shoulders', ['triceps', 'core'], 'barbell', true, [
    'Đứng rộng bằng hông, đặt thanh đòn trước xương đòn, siết chặt mông và bụng.',
    'Đẩy thanh thẳng lên qua đầu, hơi thu cằm để thanh đi theo đường thẳng đứng.',
    'Khóa tay trên đỉnh đầu rồi hạ thanh chậm về ngực trên.',
  ]),
  makeEx('ex-seated-dumbbell-shoulder-press', 'Đẩy vai ngồi tạ đơn', 'Seated Dumbbell Shoulder Press', 'shoulders', ['triceps'], 'dumbbell', true, [
    'Ngồi ghế dựng 80–85 độ, giữ tạ đơn ngang tai với khuỷu tay hơi hướng trước.',
    'Đẩy hai quả tạ lên gần chạm nhau trên đỉnh đầu.',
    'Hạ xuống có kiểm soát ngang tầm cằm/tai.',
  ]),
  makeEx('ex-lateral-raise', 'Dang vai ngang tạ đơn', 'Dumbbell Lateral Raise', 'shoulders', ['core'], 'dumbbell', false, [
    'Đứng thẳng hơi nghiêng người trước 10 độ, khuỷu tay hơi cong mềm.',
    'Nâng tạ sang hai bên lên ngang tầm vai, không nhún cầu vai.',
    'Hạ xuống chậm rãi giữ lực căng liên tục ở vai giữa.',
  ]),
  makeEx('ex-cable-lateral-raise', 'Dang vai ngang dây cáp', 'Cable Lateral Raise', 'shoulders', [], 'cable', false, [
    'Đặt ròng rọc ở mức thấp ngang cổ tay, đứng nghiêng bên khung cáp.',
    'Kéo tay ngang lên tới độ cao ngang vai theo đường vòng cung mượt.',
    'Hạ tay chậm về trước đùi mà không để chồng tạ chạm đáy.',
  ]),
  makeEx('ex-face-pull', 'Kéo dây thừng vai sau', 'Cable Face Pull', 'shoulders', ['back'], 'cable', false, [
    'Gắn dây thừng ở ròng rọc ngang mặt, nắm hai đầu dây với ngón cái hướng về mình.',
    'Kéo dây về phía trán đồng thời tách hai tay sang hai bên và xoay ngoài vai.',
    'Giữ 1 giây siết vai sau và lưng trên rồi thả chậm.',
  ]),
  makeEx('ex-rear-delt-fly', 'Bay vai sau máy/tạ đơn', 'Rear Delt Reverse Fly', 'shoulders', ['back'], 'machine', false, [
    'Ngồi úp ngực vào đệm máy Pec Deck, nắm tay cầm ngang vai.',
    'Mở rộng hai tay ra sau bằng cơ vai sau, hạn chế ép bả vai quá sớm.',
    'Trả tay về trước chậm rãi giữ kiểm soát.',
  ]),

  // BICEPS (5)
  makeEx('ex-barbell-bicep-curl', 'Cuốn tay trước thanh đòn', 'Barbell Bicep Curl', 'biceps', [], 'barbell', false, [
    'Đứng thẳng, nắm thanh đòn ngang vai, ép khuỷu tay cố định sát hai bên sườn.',
    'Cuốn thanh lên ngang vai bằng lực bắp tay trước, không đánh võng lưng.',
    'Hạ thanh xuống chậm 2–3 giây cho đến khi tay duỗi gần thẳng.',
  ]),
  makeEx('ex-incline-dumbbell-curl', 'Cuốn tay trước ghế nghiêng', 'Incline Dumbbell Curl', 'biceps', [], 'dumbbell', false, [
    'Nằm tựa trên ghế nghiêng 45 độ, thả hai tay cầm tạ buông thẳng phía sau thân.',
    'Giữ khuỷu tay cố định, cuốn tạ lên và xoay cổ tay ngửa lên trên.',
    'Hạ chậm hết biên độ để căng tối đa đầu dài tay trước.',
  ]),
  makeEx('ex-hammer-curl', 'Cuốn tay trước kiểu búa', 'Dumbbell Hammer Curl', 'biceps', [], 'dumbbell', false, [
    'Đứng thẳng, giữ hai quả tạ với lòng bàn tay hướng vào thân (neutral grip).',
    'Cuốn tạ lên giữ cố định cổ tay và khuỷu tay sát sườn.',
    'Hạ tạ xuống chậm rãi có kiểm soát.',
  ]),
  makeEx('ex-preacher-curl', 'Cuốn tay trước ghế dốc', 'Preacher Curl', 'biceps', [], 'machine', false, [
    'Tựa sát nách và mặt sau cánh tay lên đệm ghế Preacher.',
    'Cuốn tạ lên siết chặt đỉnh bắp tay trước.',
    'Hạ chậm rãi xuống gần thẳng tay mà không thả rơi tạ.',
  ]),
  makeEx('ex-cable-bicep-curl', 'Cuốn tay trước dây cáp', 'Cable Bicep Curl', 'biceps', [], 'cable', false, [
    'Gắn thanh thẳng/EZ vào ròng rọc thấp, đứng lùi nhẹ tạo lực căng ngay từ đáy.',
    'Cuốn thanh lên cao siết chặt tay trước trong 1 giây.',
    'Hạ tay chậm về vị trí duỗi thẳng.',
  ]),

  // TRICEPS (5)
  makeEx('ex-tricep-rope-pushdown', 'Đẩy cáp dây thừng tay sau', 'Tricep Rope Pushdown', 'triceps', [], 'cable', false, [
    'Đứng thẳng hơi đổ người nhẹ, ép chặt khuỷu tay sát hông.',
    'Đẩy dây thừng xuống hết tầm và tách nhẹ hai đầu dây ở đáy để siết tay sau.',
    'Đưa tay lên chậm tới ngang ngực mà không xê dịch khuỷu tay.',
  ]),
  makeEx('ex-overhead-cable-tricep-ext', 'Duỗi tay sau qua đầu dây cáp', 'Overhead Cable Tricep Extension', 'triceps', [], 'cable', false, [
    'Quay lưng về khung cáp, nắm dây thừng đưa qua đầu với khuỷu tay hướng lên trước.',
    'Duỗi thẳng cánh tay về phía trước và lên trên bằng lực tay sau.',
    'Gập khuỷu tay chậm sâu ra sau đầu để căng tối đa đầu dài tay sau.',
  ]),
  makeEx('ex-skull-crusher', 'Nằm duỗi tay sau thanh EZ', 'EZ-Bar Skull Crusher', 'triceps', [], 'barbell', false, [
    'Nằm ghế phẳng, giữ thanh EZ thẳng phía trên vai với góc cánh tay hơi ngả nhẹ ra sau.',
    'Gập khuỷu tay hạ thanh chậm xuống phía sau đỉnh đầu.',
    'Duỗi mạnh cánh tay về vị trí ban đầu và siết tay sau.',
  ]),
  makeEx('ex-close-grip-bench-press', 'Đẩy ngực cầm hẹp tập tay sau', 'Close-Grip Bench Press', 'triceps', ['chest', 'shoulders'], 'barbell', true, [
    'Nằm ghế phẳng, nắm thanh đòn hẹp bằng độ rộng vai.',
    'Hạ thanh đòn xuống phần ngực dưới với khuỷu tay khép sát thân.',
    'Đẩy thẳng lên bằng lực cơ tay sau và ngực.',
  ]),
  makeEx('ex-dumbbell-overhead-ext', 'Duỗi tay sau qua đầu tạ đơn', 'Dumbbell Overhead Tricep Extension', 'triceps', [], 'dumbbell', false, [
    'Ngồi thẳng lưng, hai tay ôm giữ một đầu tạ đơn đưa thẳng qua đầu.',
    'Hạ tạ sâu ra sau gáy giữ hai khuỷu tay hướng gọn về phía trước.',
    'Đẩy tạ thẳng lên đỉnh và siết chặt cơ tay sau.',
  ]),

  // QUADS (7)
  makeEx('ex-barbell-back-squat', 'Gánh đùi thanh đòn', 'Barbell Back Squat', 'quads', ['glutes', 'hamstrings', 'core'], 'barbell', true, [
    'Đặt thanh đòn chắc trên cầu vai, đứng rộng hơn vai nhẹ, mũi chân xoay ngoài 15–20 độ.',
    'Hít sâu gồng bụng, hạ hông và đầu gối xuống ít nhất song song mặt sàn.',
    'Đạp mạnh qua cả bàn chân đứng thẳng lên, giữ đầu gối mở theo hướng mũi chân.',
  ]),
  makeEx('ex-front-squat', 'Gánh đùi trước thanh đòn', 'Barbell Front Squat', 'quads', ['glutes', 'core'], 'barbell', true, [
    'Đặt thanh đòn lên phần vai trước, nâng cao khuỷu tay giữ thân người thẳng đứng.',
    'Hạ sâu hết biên độ giữ ngực mở cao.',
    'Đẩy thẳng người lên tập trung lực vào cơ đùi trước.',
  ]),
  makeEx('ex-leg-press', 'Đạp đùi máy nghiêng', 'Leg Press', 'quads', ['glutes', 'hamstrings'], 'machine', true, [
    'Đặt hai bàn chân ngang vai ở phần giữa/thấp bàn đạp, lưng dưới dán chặt vào ghế.',
    'Hạ bàn đạp sâu có kiểm soát mà không nhấc mông khỏi ghế.',
    'Đạp lên mạnh mẽ nhưng không khóa khớp gối cứng đơ ở đỉnh.',
  ]),
  makeEx('ex-hack-squat', 'Gánh đùi máy Hack Squat', 'Hack Squat', 'quads', ['glutes'], 'machine', true, [
    'Tựa sát lưng và vai vào đệm máy, đặt chân hơi thấp để tối ưu đùi trước.',
    'Hạ người xuống sâu đến khi đùi sau chạm gần bắp chân.',
    'Đạp mạnh lên đều lực, giữ gối ổn định.',
  ]),
  makeEx('ex-bulgarian-split-squat', 'Chùng chân 1 chân trên ghế', 'Bulgarian Split Squat', 'quads', ['glutes', 'hamstrings'], 'dumbbell', true, [
    'Đặt mu bàn chân sau lên ghế, chân trước bước đủ xa để gối không trượt quá sâu.',
    'Hạ hông thẳng xuống chậm rãi, giữ trọng tâm trên chân trước.',
    'Đạp mạnh gót chân trước đứng lên.',
  ]),
  makeEx('ex-walking-lunge', 'Bước chùng chân tạ đơn', 'Dumbbell Walking Lunge', 'quads', ['glutes', 'hamstrings'], 'dumbbell', true, [
    'Cầm hai quả tạ đơn hai bên, bước một chân dài về phía trước.',
    'Hạ gối sau gần chạm sàn sao cho cả hai gối tạo góc gần 90 độ.',
    'Đạp chân trước bước tiếp sang chân còn lại giữ thân ổn định.',
  ]),
  makeEx('ex-leg-extension', 'Đá đùi trước máy', 'Leg Extension', 'quads', [], 'machine', false, [
    'Chỉnh tựa lưng sao cho khớp gối trùng trục xoay của máy, đệm tạ đặt trên cổ chân.',
    'Đá thẳng chân lên và giữ siết cơ đùi trước 1 giây ở đỉnh.',
    'Hạ chân xuống chậm 2–3 giây có kiểm soát.',
  ]),

  // HAMSTRINGS (5)
  makeEx('ex-romanian-deadlift', 'Kéo đùi sau thanh đòn (RDL)', 'Romanian Deadlift', 'hamstrings', ['glutes', 'back'], 'barbell', true, [
    'Đứng thẳng cầm thanh đòn trước đùi, đầu gối chỉ hơi chùng cố định suốt bài.',
    'Đẩy hông thẳng ra sau, trượt thanh sát đùi xuống ngang giữa ống đồng đến khi căng hết đùi sau.',
    'Siết mông và đùi sau đẩy hông về trước đứng thẳng lên.',
  ]),
  makeEx('ex-dumbbell-rdl', 'Kéo đùi sau tạ đơn', 'Dumbbell Romanian Deadlift', 'hamstrings', ['glutes', 'back'], 'dumbbell', true, [
    'Cầm tạ đơn sát trước đùi, giữ lưng thẳng và vai kéo gọn ra sau.',
    'Đẩy mông ra sau hạ tạ dọc theo ống chân đến khi căng tối đa đùi sau.',
    'Siết mông kéo thân đứng thẳng trở lại.',
  ]),
  makeEx('ex-lying-leg-curl', 'Nằm sấp móc đùi sau', 'Lying Leg Curl', 'hamstrings', ['calves'], 'machine', false, [
    'Nằm sấp áp chặt hông xuống đệm máy, đệm tròn nằm phía sau cổ chân.',
    'Móc gót chân về sát mông mà không nhấc hông lên khỏi ghế.',
    'Duỗi chân ra chậm rãi trong 2–3 giây.',
  ]),
  makeEx('ex-seated-leg-curl', 'Ngồi móc đùi sau máy', 'Seated Leg Curl', 'hamstrings', ['calves'], 'machine', false, [
    'Ép chặt đệm đùi xuống giữ cố định gối, đặt đệm gót ngay trên cổ chân.',
    'Kéo gót chân gập sâu xuống dưới ghế siết chặt đùi sau.',
    'Trả chân lên chậm để cơ đùi sau giãn căng hoàn toàn.',
  ]),
  makeEx('ex-kettlebell-swing', 'Vung tạ ấm (Kettlebell Swing)', 'Kettlebell Swing', 'hamstrings', ['glutes', 'core', 'back'], 'kettlebell', true, [
    'Đứng rộng hơn vai, gập hông đẩy mông ra sau và đưa tạ ấm qua giữa hai đùi.',
    'Bật hông mạnh về trước, siết chặt mông để vung tạ lên ngang ngực (không dùng vai nhấc).',
    'Để tạ rơi tự nhiên theo quán tính rồi đón vào nhịp gập hông tiếp theo.',
  ]),

  // GLUTES (5)
  makeEx('ex-barbell-hip-thrust', 'Đẩy hông thanh đòn', 'Barbell Hip Thrust', 'glutes', ['hamstrings', 'quads'], 'barbell', true, [
    'Tựa phần dưới bả vai lên ghế, đặt thanh đòn (có đệm) ngang nếp gấp hông.',
    'Đạp gót chân đẩy hông lên cao cho đến khi thân song song mặt sàn, cằm hơi thu về ngực.',
    'Giữ siết mông mạnh 1 giây ở đỉnh rồi hạ hông chậm rãi.',
  ]),
  makeEx('ex-cable-glute-kickback', 'Đá mông dây cáp', 'Cable Glute Kickback', 'glutes', ['hamstrings'], 'cable', false, [
    'Đeo dây cổ chân vào ròng rọc thấp, tay vịn khung máy và hơi đổ người về trước.',
    'Đá chân ra sau và hơi chéo ngoài nhẹ bằng lực mông, giữ lưng dưới không võng.',
    'Thu chân về chậm giữ căng cơ mông.',
  ]),
  makeEx('ex-hip-abduction', 'Tách đùi máy tập mông ngoài', 'Hip Abduction Machine', 'glutes', [], 'machine', false, [
    'Ngồi gọn trên máy, có thể hơi nghiêng thân về trước để tăng biên độ mông nhỡ.',
    'Mở rộng hai đùi sang hai bên, dừng 1 giây ở điểm mở tối đa.',
    'Khép đùi lại chậm có kiểm soát.',
  ]),
  makeEx('ex-goblet-squat', 'Squat ôm tạ trước ngực', 'Goblet Squat', 'glutes', ['quads', 'core'], 'kettlebell', true, [
    'Hai tay ôm chặt tạ ấm/tạ đơn sát trước ngực, mở mũi chân nhẹ.',
    'Hạ mông ngồi sâu xuống giữa hai chân, giữ lưng thẳng đứng.',
    'Đạp gót chân đứng dậy và siết mông.',
  ]),
  makeEx('ex-step-up', 'Bước lên bục cao tạ đơn', 'Dumbbell Step-Up', 'glutes', ['quads', 'hamstrings'], 'dumbbell', true, [
    'Đặt trọn bàn chân lên bục cao ngang đầu gối, hơi nghiêng thân về trước.',
    'Đạp hoàn toàn bằng chân trên bục để nâng người lên (không bật nhảy bằng chân dưới).',
    'Hạ chân sau chạm sàn thật chậm.',
  ]),

  // CALVES (4)
  makeEx('ex-standing-calf-raise', 'Đứng nhón bắp chân', 'Standing Calf Raise', 'calves', [], 'machine', false, [
    'Đặt phần mũi bàn chân lên bục, thả gót chân xuống hết tầm để kéo giãn bắp chân 1–2 giây.',
    'Nhón cao hết mức lên mũi chân và giữ siết 1 giây ở đỉnh.',
    'Hạ chậm có kiểm soát, không nhún nảy theo quán tính.',
  ]),
  makeEx('ex-seated-calf-raise', 'Ngồi nhón bắp chân', 'Seated Calf Raise', 'calves', [], 'machine', false, [
    'Ngồi đặt đệm đùi chắc chắn phía trên gối, mũi chân đặt lên thanh bục.',
    'Hạ gót sâu hết cỡ rồi đẩy cao tối đa siết chặt bắp chân.',
    'Thực hiện chậm rãi đủ biên độ từng rep.',
  ]),
  makeEx('ex-leg-press-calf-raise', 'Nhón bắp chân trên máy đạp đùi', 'Leg Press Calf Raise', 'calves', [], 'machine', false, [
    'Đặt mũi bàn chân ở mép dưới bàn đạp máy Leg Press, giữ đầu gối hơi mềm.',
    'Đẩy bàn đạp bằng lực mũi chân và giữ siết bắp chân 1 giây.',
    'Gập cổ chân trả về sâu tối đa để giãn cơ.',
  ]),
  makeEx('ex-single-leg-calf-raise', 'Nhón bắp chân 1 chân tạ đơn', 'Single-Leg Dumbbell Calf Raise', 'calves', [], 'dumbbell', false, [
    'Đứng 1 chân trên bậc cao, một tay cầm tạ đơn, tay kia vịn nhẹ giữ thăng bằng.',
    'Hạ gót chân sâu dưới bậc rồi nhón cao hết biên độ.',
    'Đổi bên đều nhau cho cả hai chân.',
  ]),

  // CORE (7)
  makeEx('ex-hanging-leg-raise', 'Treo xà nâng chân tập bụng', 'Hanging Leg Raise', 'core', [], 'bodyweight', false, [
    'Treo người chắc trên thanh xà, ổn định vai và không đánh đu thân.',
    'Cuộn xương chậu hướng lên ngực và nâng chân (hoặc gối) lên cao bằng lực bụng dưới.',
    'Hạ chân xuống chậm giữ căng cơ bụng suốt nhịp.',
  ]),
  makeEx('ex-cable-crunch', 'Gập bụng quỳ dây cáp', 'Cable Crunch', 'core', [], 'cable', false, [
    'Quỳ trước ròng rọc cao, giữ hai đầu dây thừng sát hai bên thái dương.',
    'Cuộn tròn cột sống đưa khuỷu tay hướng về đầu gối bằng lực cơ bụng (không gập hông).',
    'Từ từ duỗi thân lên lại nhưng vẫn giữ bụng gồng.',
  ]),
  makeEx('ex-plank', 'Plank tĩnh gồng bụng', 'Forearm Plank', 'core', ['shoulders'], 'bodyweight', false, [
    'Chống hai cẳng tay vuông góc dưới vai, thân tạo thành một đường thẳng từ đầu đến gót.',
    'Siết chặt bụng, mông và hơi cuộn xương chậu xuống để tránh võng lưng dưới.',
    'Hít thở đều, ghi số giây giữ được vào ô Reps.',
  ]),
  makeEx('ex-ab-wheel-rollout', 'Lăn con lăn tập bụng', 'Ab Wheel Rollout', 'core', ['back', 'shoulders'], 'bodyweight', true, [
    'Quỳ trên thảm, hai tay nắm con lăn, cuộn nhẹ hông và gồng cứng bụng.',
    'Lăn bánh xe ra trước xa nhất có thể mà lưng dưới vẫn phẳng không võng.',
    'Kéo người về bằng cơ bụng và xô.',
  ]),
  makeEx('ex-russian-twist', 'Xoay eo tập bụng chéo', 'Russian Twist', 'core', [], 'kettlebell', false, [
    'Ngồi hơi ngả lưng 45 độ, giữ ngực mở, có thể nhấc nhẹ gót chân khỏi sàn.',
    'Xoay cả thân trên (không chỉ xoay tay) đưa tạ chạm nhẹ luân phiên hai bên hông.',
    'Giữ nhịp thở đều và kiểm soát tốc độ.',
  ]),
  makeEx('ex-dead-bug', 'Dead Bug ổn định lõi', 'Dead Bug', 'core', [], 'bodyweight', false, [
    'Nằm ngửa dán chặt lưng dưới xuống sàn, giơ hai tay thẳng trần và co gối 90 độ.',
    'Duỗi đồng thời tay phải và chân trái sát sàn nhưng giữ lưng dưới không hở.',
    'Thu về và đổi bên đều đặn.',
  ]),
  makeEx('ex-woodchopper', 'Chém cáp xoay eo', 'Cable Woodchopper', 'core', ['shoulders'], 'cable', false, [
    'Đặt ròng rọc ở mức cao hoặc ngang vai, đứng vuông góc khung cáp.',
    'Kéo chéo tay cầm qua thân bằng sức xoay của cơ bụng chéo và hông.',
    'Trả tay về chậm theo đúng quỹ đạo ban đầu.',
  ]),
];

export const SEED_ROUTINES: Routine[] = [
  {
    id: 'rt-ppl-push',
    name: 'Push — Ngực, Vai & Tay sau',
    description: 'Giáo án đẩy chuẩn trong chu kỳ Push/Pull/Legs, ưu tiên tăng tiến tạ ở bài compound.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-bench-press', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-incline-dumbbell-press', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 120 },
      { exerciseId: 'ex-seated-dumbbell-shoulder-press', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 120 },
      { exerciseId: 'ex-cable-chest-fly', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 75 },
      { exerciseId: 'ex-lateral-raise', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
      { exerciseId: 'ex-tricep-rope-pushdown', targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSeconds: 75 },
    ],
  },
  {
    id: 'rt-ppl-pull',
    name: 'Pull — Lưng xô, Vai sau & Tay trước',
    description: 'Giáo án kéo giúp phát triển độ dày và độ rộng lưng xô cùng bắp tay trước.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-row', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-lat-pulldown', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 120 },
      { exerciseId: 'ex-seated-cable-row', targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSeconds: 90 },
      { exerciseId: 'ex-face-pull', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
      { exerciseId: 'ex-incline-dumbbell-curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSeconds: 75 },
      { exerciseId: 'ex-hammer-curl', targetSets: 2, repRangeMin: 10, repRangeMax: 14, restSeconds: 60 },
    ],
  },
  {
    id: 'rt-ppl-legs',
    name: 'Legs — Đùi, Mông, Bắp chân & Core',
    description: 'Giáo án chân toàn diện cân bằng đùi trước, đùi sau, mông và bắp chân.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-back-squat', targetSets: 4, repRangeMin: 5, repRangeMax: 8, restSeconds: 180 },
      { exerciseId: 'ex-romanian-deadlift', targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-leg-press', targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSeconds: 120 },
      { exerciseId: 'ex-seated-leg-curl', targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSeconds: 75 },
      { exerciseId: 'ex-standing-calf-raise', targetSets: 4, repRangeMin: 12, repRangeMax: 16, restSeconds: 60 },
      { exerciseId: 'ex-cable-crunch', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'rt-upper-a',
    name: 'Upper Body — Thân trên toàn diện',
    description: 'Phù hợp lịch Upper / Lower 4 buổi mỗi tuần, cân bằng đẩy và kéo.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-bench-press', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-barbell-row', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-overhead-press', targetSets: 3, repRangeMin: 6, repRangeMax: 10, restSeconds: 120 },
      { exerciseId: 'ex-lat-pulldown', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 90 },
      { exerciseId: 'ex-barbell-bicep-curl', targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSeconds: 75 },
      { exerciseId: 'ex-tricep-rope-pushdown', targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSeconds: 75 },
    ],
  },
  {
    id: 'rt-lower-a',
    name: 'Lower Body — Thân dưới toàn diện',
    description: 'Phù hợp lịch Upper / Lower 4 buổi, tập trung Squat, RDL, Mông và Core.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-back-squat', targetSets: 4, repRangeMin: 6, repRangeMax: 8, restSeconds: 180 },
      { exerciseId: 'ex-romanian-deadlift', targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSeconds: 150 },
      { exerciseId: 'ex-bulgarian-split-squat', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 90 },
      { exerciseId: 'ex-leg-extension', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 75 },
      { exerciseId: 'ex-standing-calf-raise', targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSeconds: 60 },
      { exerciseId: 'ex-hanging-leg-raise', targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'rt-full-body',
    name: 'Full Body — Toàn thân 3 buổi/tuần',
    description: 'Lịch tối ưu cho người bận rộn, mỗi buổi kích thích đầy đủ các nhóm cơ lớn.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-barbell-back-squat', targetSets: 3, repRangeMin: 6, repRangeMax: 8, restSeconds: 150 },
      { exerciseId: 'ex-barbell-bench-press', targetSets: 3, repRangeMin: 6, repRangeMax: 10, restSeconds: 120 },
      { exerciseId: 'ex-barbell-row', targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSeconds: 120 },
      { exerciseId: 'ex-overhead-press', targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSeconds: 120 },
      { exerciseId: 'ex-romanian-deadlift', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 120 },
      { exerciseId: 'ex-cable-crunch', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'rt-bro-arms',
    name: 'Arms & Shoulders — Vai & Tay bơm máu',
    description: 'Buổi chuyên sâu cho Vai, Tay trước và Tay sau trong lịch Bro Split 5 ngày.',
    isTemplate: true,
    updatedAt: SEED_TS,
    exercises: [
      { exerciseId: 'ex-overhead-press', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 120 },
      { exerciseId: 'ex-lateral-raise', targetSets: 4, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
      { exerciseId: 'ex-face-pull', targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSeconds: 60 },
      { exerciseId: 'ex-barbell-bicep-curl', targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSeconds: 75 },
      { exerciseId: 'ex-overhead-cable-tricep-ext', targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSeconds: 75 },
      { exerciseId: 'ex-hammer-curl', targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSeconds: 60 },
    ],
  },
];

export const SEED_WEEKLY_PRESETS: {
  id: string;
  name: string;
  description: string;
  days: Record<number, string | null>;
}[] = [
  {
    id: 'preset-ppl-5',
    name: 'Push / Pull / Legs + Upper / Lower (5 buổi)',
    description: 'Tối ưu tăng cơ, có 2 ngày nghỉ T5 & CN để phục hồi hoặc bù khi bận.',
    days: {
      0: 'rt-ppl-push',
      1: 'rt-ppl-pull',
      2: 'rt-ppl-legs',
      3: null,
      4: 'rt-upper-a',
      5: 'rt-lower-a',
      6: null,
    },
  },
  {
    id: 'preset-ppl-6',
    name: 'Push / Pull / Legs (6 buổi)',
    description: 'Tần suất cao 2 lần/tuần cho mỗi nhóm cơ, nghỉ Chủ Nhật.',
    days: {
      0: 'rt-ppl-push',
      1: 'rt-ppl-pull',
      2: 'rt-ppl-legs',
      3: 'rt-ppl-push',
      4: 'rt-ppl-pull',
      5: 'rt-ppl-legs',
      6: null,
    },
  },
  {
    id: 'preset-ul-4',
    name: 'Upper / Lower (4 buổi)',
    description: 'Cân bằng giữa thời gian và hiệu quả tăng cơ, nghỉ T4, T7, CN.',
    days: {
      0: 'rt-upper-a',
      1: 'rt-lower-a',
      2: null,
      3: 'rt-upper-a',
      4: 'rt-lower-a',
      5: null,
      6: null,
    },
  },
  {
    id: 'preset-fb-3',
    name: 'Full Body (3 buổi)',
    description: 'Lý tưởng cho người mới hoặc bận rộn (T2 - T4 - T6).',
    days: {
      0: 'rt-full-body',
      1: null,
      2: 'rt-full-body',
      3: null,
      4: 'rt-full-body',
      5: null,
      6: null,
    },
  },
];

export interface BuiltInFood {
  id: string;
  name: string;
  category: 'protein' | 'carb' | 'fat' | 'meal' | 'supplement';
  servingLabel: string;
  servingGrams: number;
  calories: number; // per servingGrams
  protein: number;
  carbs: number;
  fat: number;
}

export const VIETNAMESE_GYM_FOODS: BuiltInFood[] = [
  { id: 'f-uc-ga', name: 'Ức gà luộc / áp chảo', category: 'protein', servingLabel: '100g chín', servingGrams: 100, calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: 'f-thit-bo', name: 'Thịt thăn bò nạc', category: 'protein', servingLabel: '100g chín', servingGrams: 100, calories: 210, protein: 28, carbs: 0, fat: 10 },
  { id: 'f-thit-heo-nac', name: 'Thịt thăn heo nạc', category: 'protein', servingLabel: '100g chín', servingGrams: 100, calories: 143, protein: 26, carbs: 0, fat: 3.5 },
  { id: 'f-ca-hoi', name: 'Cá hồi áp chảo', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 208, protein: 20, carbs: 0, fat: 13 },
  { id: 'f-ca-ro-phi', name: 'Cá rô phi / Cá basa nạc', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 128, protein: 26, carbs: 0, fat: 2.7 },
  { id: 'f-tom-su', name: 'Tôm sú luộc', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 99, protein: 24, carbs: 0.2, fat: 0.3 },
  { id: 'f-trung-ga', name: 'Trứng gà nguyên quả (1 quả lớn)', category: 'protein', servingLabel: '1 quả (~55g)', servingGrams: 55, calories: 78, protein: 6.5, carbs: 0.6, fat: 5.3 },
  { id: 'f-long-trang', name: 'Lòng trắng trứng gà', category: 'protein', servingLabel: '100g (~3 quả)', servingGrams: 100, calories: 52, protein: 11, carbs: 0.7, fat: 0.2 },
  { id: 'f-dau-phu', name: 'Đậu phụ trắng', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 76, protein: 8, carbs: 1.9, fat: 4.8 },
  { id: 'f-ca-ngu', name: 'Cá ngừ ngâm nước (đóng hộp)', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 116, protein: 25.5, carbs: 0, fat: 0.8 },
  { id: 'f-whey', name: 'Whey Protein Isolate (1 muỗng)', category: 'supplement', servingLabel: '1 muỗng (30g)', servingGrams: 30, calories: 120, protein: 25, carbs: 2, fat: 1 },
  { id: 'f-sua-chua-hl', name: 'Sữa chua Hy Lạp không đường', category: 'protein', servingLabel: '100g', servingGrams: 100, calories: 59, protein: 10, carbs: 3.6, fat: 0.4 },
  { id: 'f-sua-tuoi-kd', name: 'Sữa tươi không đường (1 hộp)', category: 'protein', servingLabel: '180ml', servingGrams: 180, calories: 110, protein: 5.5, carbs: 8.5, fat: 6 },
  { id: 'f-sua-dau-nanh', name: 'Sữa đậu nành ít đường', category: 'protein', servingLabel: '200ml', servingGrams: 200, calories: 95, protein: 7, carbs: 9, fat: 3.5 },
  { id: 'f-com-trang', name: 'Cơm trắng (1 chén vừa)', category: 'carb', servingLabel: '150g chín', servingGrams: 150, calories: 195, protein: 4, carbs: 42, fat: 0.4 },
  { id: 'f-com-gao-lut', name: 'Cơm gạo lứt', category: 'carb', servingLabel: '150g chín', servingGrams: 150, calories: 168, protein: 3.9, carbs: 35, fat: 1.4 },
  { id: 'f-khoai-lang', name: 'Khoai lang luộc / nướng', category: 'carb', servingLabel: '100g', servingGrams: 100, calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  { id: 'f-yen-mach', name: 'Yến mạch cán dẹt (khô)', category: 'carb', servingLabel: '50g khô', servingGrams: 50, calories: 190, protein: 6.5, carbs: 33, fat: 3.5 },
  { id: 'f-banh-mi-nguyen-cam', name: 'Bánh mì nguyên cám (1 lát)', category: 'carb', servingLabel: '1 lát (35g)', servingGrams: 35, calories: 85, protein: 3.8, carbs: 14.5, fat: 1.2 },
  { id: 'f-chuoi', name: 'Chuối tiêu / chuối già (1 quả)', category: 'carb', servingLabel: '1 quả (110g)', servingGrams: 110, calories: 98, protein: 1.2, carbs: 25, fat: 0.3 },
  { id: 'f-tao', name: 'Táo tươi (1 quả vừa)', category: 'carb', servingLabel: '150g', servingGrams: 150, calories: 78, protein: 0.4, carbs: 21, fat: 0.2 },
  { id: 'f-bun-tuoi', name: 'Bún tươi', category: 'carb', servingLabel: '150g', servingGrams: 150, calories: 165, protein: 2.5, carbs: 38, fat: 0.2 },
  { id: 'f-mi-y', name: 'Mì Ý luộc chín', category: 'carb', servingLabel: '150g chín', servingGrams: 150, calories: 235, protein: 8.5, carbs: 46, fat: 1.4 },
  { id: 'f-khoai-tay', name: 'Khoai tây luộc', category: 'carb', servingLabel: '100g', servingGrams: 100, calories: 87, protein: 1.9, carbs: 20, fat: 0.1 },
  { id: 'f-bo-qua', name: 'Quả bơ tươi', category: 'fat', servingLabel: '100g', servingGrams: 100, calories: 160, protein: 2, carbs: 8.5, fat: 14.7 },
  { id: 'f-bo-dau-phong', name: 'Bơ đậu phộng tự nhiên (1 thìa)', category: 'fat', servingLabel: '15g', servingGrams: 15, calories: 94, protein: 3.8, carbs: 3.1, fat: 8 },
  { id: 'f-hanh-nhan', name: 'Hạnh nhân rang', category: 'fat', servingLabel: '30g', servingGrams: 30, calories: 174, protein: 6.3, carbs: 6.5, fat: 15 },
  { id: 'f-dau-oliu', name: 'Dầu ô liu (1 thìa canh)', category: 'fat', servingLabel: '10ml', servingGrams: 10, calories: 88, protein: 0, carbs: 0, fat: 10 },
  { id: 'f-bong-cai-xanh', name: 'Bông cải xanh luộc', category: 'carb', servingLabel: '100g', servingGrams: 100, calories: 35, protein: 2.4, carbs: 7.2, fat: 0.4 },
  { id: 'f-pho-bo', name: 'Phở bò tái chín (1 tô vừa)', category: 'meal', servingLabel: '1 tô (500g)', servingGrams: 500, calories: 450, protein: 28, carbs: 58, fat: 11 },
  { id: 'f-com-tam-suon', name: 'Cơm tấm sườn trứng (1 đĩa)', category: 'meal', servingLabel: '1 đĩa (420g)', servingGrams: 420, calories: 680, protein: 34, carbs: 78, fat: 25 },
  { id: 'f-bun-bo-hue', name: 'Bún bò Huế (1 tô)', category: 'meal', servingLabel: '1 tô (520g)', servingGrams: 520, calories: 520, protein: 30, carbs: 62, fat: 16 },
  { id: 'f-banh-mi-op-la', name: 'Bánh mì ốp la 2 trứng', category: 'meal', servingLabel: '1 ổ (220g)', servingGrams: 220, calories: 420, protein: 19, carbs: 46, fat: 17 },
  { id: 'f-com-ga-xe', name: 'Cơm gà xé ít da (1 phần)', category: 'meal', servingLabel: '1 phần (380g)', servingGrams: 380, calories: 540, protein: 38, carbs: 64, fat: 13 },
  { id: 'f-bun-thit-nuong', name: 'Bún thịt nướng (1 tô)', category: 'meal', servingLabel: '1 tô (400g)', servingGrams: 400, calories: 510, protein: 28, carbs: 65, fat: 15 },
  { id: 'f-banh-cuon', name: 'Bánh cuốn chả lụa (1 phần)', category: 'meal', servingLabel: '1 phần (300g)', servingGrams: 300, calories: 390, protein: 16, carbs: 54, fat: 12 },
];

export function builtInFoodToCustomShape(f: BuiltInFood): Omit<CustomFood, 'updatedAt'> {
  return {
    id: f.id,
    name: f.name,
    servingLabel: f.servingLabel,
    servingGrams: f.servingGrams,
    calories: f.calories,
    protein: f.protein,
    carbs: f.carbs,
    fat: f.fat,
  };
}
