// 🏠 우리 집 · 일상 3D — 우리 집 데이터 (6개 공간 · 생활 행동 45종 · 양방향 미션 24개 · 스티커 문장)
// · 리얼 라이프 3D 시리즈 2탄 — 말문클릭(한국어 학습) · 영고(English 학습) 전용 실전 생활 시뮬레이션
// · 모든 것이 0원: 데이터·3D·음성 모두 브라우저에서 동작합니다.
// · 미션 규칙: 총 24개 (단일 12 + 2단계 11 + 3단계 1) · 24개를 다 깰 때까지 이미 완료한 미션은 절대 다시 출제하지 않습니다.

// ================= 집 평면도 좌표 =================
// 열린 우리 집(오픈 플랜) — X: 좌(-)↔우(+), Z: 북(-)↔남(+)
export const HOUSE = { minX: -10.25, maxX: 10.25, minZ: -5.75, maxZ: 5.75, w: 22, d: 13 };
export const SPAWN = { x: -0.2, z: 1.1 };

// ================= 6개 공간 =================
// spot: 아바타가 서는 곳(목표 링·[👆 클릭하세요]) · face: 그 공간의 가구가 있는 쪽(바라보는 점)
export const ROOMS = [
  {
    id: 'living', emoji: '🛋️', accent: '#e0733a', floor: '#c98a55', rug: '#f3c7a4',
    center: { x: -6.6, z: -3.2 }, spot: { x: -7.1, z: -2.05 }, face: { x: -7.6, z: -4.8 },
    ko: { name: '거실', short: '거실', desc: '소파·TV·테이블·전등 스위치가 있어요', line: '거실이에요. 무엇을 할까요?', verb: '하기' },
    en: { name: 'living room', short: 'Living', desc: 'Sofa, TV, table and a light switch', line: 'This is the living room. What shall we do?', verb: 'do' },
    keywords: ['거실', '응접실', 'livingroom', 'living', 'lounge', 'familyroom'],
    actions: ['light_off', 'tv_on', 'tv_off', 'sit_sofa', 'open_curtain', 'read_book', 'clean_living'],
  },
  {
    id: 'kitchen', emoji: '🍳', accent: '#e59a18', floor: '#f2e3c4', rug: '#ffe2a8',
    center: { x: 1.0, z: -3.2 }, spot: { x: 0.9, z: -1.35 }, face: { x: 0.9, z: -4.6 },
    ko: { name: '주방', short: '주방', desc: '냉장고·식탁·싱크대·냄비가 있어요', line: '주방이에요. 무엇을 할까요?', verb: '하기' },
    en: { name: 'kitchen', short: 'Kitchen', desc: 'Fridge, table, sink and a pot', line: 'This is the kitchen. What shall we do?', verb: 'do' },
    keywords: ['주방', '부엌', '키친', 'kitchen'],
    actions: ['drink_water', 'pour_water', 'put_cup_table', 'open_fridge', 'cook_ramen', 'wash_dishes', 'eat_apple', 'set_table'],
  },
  {
    id: 'bathroom', emoji: '🚿', accent: '#3a9fd4', floor: '#cfe8f2', rug: '#bfe4f4',
    center: { x: 7.5, z: -3.2 }, spot: { x: 7.4, z: -2.7 }, face: { x: 9.4, z: -3.7 },
    ko: { name: '욕실', short: '욕실', desc: '세면대·거울·수건·칫솔·비누가 있어요', line: '욕실이에요. 무엇을 할까요?', verb: '하기' },
    en: { name: 'bathroom', short: 'Bath', desc: 'Sink, mirror, towel, toothbrush and soap', line: 'This is the bathroom. What shall we do?', verb: 'do' },
    keywords: ['욕실', '화장실', '세면실', '변소', 'bathroom', 'restroom', 'washroom', 'toilet', 'bath'],
    actions: ['wash_hands', 'brush_teeth', 'wash_face', 'take_towel', 'take_shower', 'flush', 'comb_hair'],
  },
  {
    id: 'bedroom', emoji: '🛏️', accent: '#7d68cc', floor: '#d8b184', rug: '#e3d6f7',
    center: { x: -7.2, z: 3.2 }, spot: { x: -6.9, z: 2.35 }, face: { x: -8.6, z: 4.55 },
    ko: { name: '침실', short: '침실', desc: '침대·책상·스탠드·옷장이 있어요', line: '침실이에요. 무엇을 할까요?', verb: '하기' },
    en: { name: 'bedroom', short: 'Bedroom', desc: 'Bed, desk, lamp and closet', line: 'This is the bedroom. What shall we do?', verb: 'do' },
    keywords: ['침실', '안방', '침대방', '자기방', 'bedroom'],
    actions: ['make_bed', 'lamp_on', 'lamp_off', 'lie_bed', 'open_closet', 'hang_clothes', 'set_alarm'],
  },
  {
    id: 'entrance', emoji: '🚪', accent: '#c2703d', floor: '#e6dccb', rug: '#f0d9b8',
    center: { x: -0.2, z: 3.2 }, spot: { x: -0.2, z: 4.05 }, face: { x: -0.2, z: 5.8 },
    ko: { name: '현관', short: '현관', desc: '신발장·우산·열쇠·가방이 있어요', line: '현관이에요. 외출 준비를 해 볼까요?', verb: '하기' },
    en: { name: 'entrance', short: 'Entrance', desc: 'Shoe rack, umbrella, keys and bag', line: 'This is the entrance. Shall we get ready to go out?', verb: 'do' },
    keywords: ['현관', '입구', '출입구', '앞문', 'entrance', 'hallway', 'entry', 'foyer', 'frontdoor'],
    actions: ['put_shoes', 'take_off_shoes', 'take_umbrella', 'take_keys', 'go_out', 'open_door', 'put_jacket', 'take_bag'],
  },
  {
    id: 'laundry', emoji: '🧺', accent: '#3f9d76', floor: '#e8c9a8', rug: '#c8ebd4',
    center: { x: 7.0, z: 3.2 }, spot: { x: 6.8, z: 3.3 }, face: { x: 8.6, z: 4.8 },
    ko: { name: '세탁실 · 베란다', short: '베란다', desc: '세탁기·빨래바구니·창문·화분이 있어요', line: '세탁실이자 베란다예요. 무엇을 할까요?', verb: '하기' },
    en: { name: 'laundry room · balcony', short: 'Balcony', desc: 'Washing machine, laundry basket, window and plants', line: 'This is the laundry room and balcony. What shall we do?', verb: 'do' },
    keywords: ['세탁실', '베란다', '다용도실', '빨래방', 'laundryroom', 'laundry', 'balcony', 'veranda', 'utilityroom'],
    actions: ['do_laundry', 'hang_laundry', 'fold_laundry', 'water_plant', 'open_window', 'close_window', 'sweep_balcony'],
  },
];

export const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
export function roomSpot(r) { return { x: r.spot.x, z: r.spot.z }; }
export function roomFace(r) { return { x: r.face.x, z: r.face.z }; }

// ================= 생활 행동 45종 =================
// kws: 모드 B "말로 시키기" 명령에서 찾는 키워드(공백 제거된 형태로 비교 · 한/영 모두)
export const ACTIONS = {
  // ---------- 🛋️ 거실 (7) ----------
  light_off: {
    id: 'light_off', room: 'living', emoji: '💡', ko: '불 끄기', en: 'turn off the light',
    koDone: '거실에서 불을 껐어요.', enDone: 'I turned off the light in the living room.',
    cmdKo: '불 꺼', cmdEn: 'turn off the light',
    kws: ['불꺼', '불을꺼', '불끄', '불을끄', '전등꺼', '전등을꺼', '전등끄', '전기꺼', 'turnoffthelight', 'turnoffthelights', 'turnofflight', 'lightsoff', 'lightoff', 'switchoffthelight', 'switchofflight'],
  },
  tv_on: {
    id: 'tv_on', room: 'living', emoji: '📺', ko: 'TV 켜기', en: 'turn on the TV',
    koDone: '거실에서 TV를 켰어요.', enDone: 'I turned on the TV in the living room.',
    cmdKo: 'TV 켜', cmdEn: 'turn on the TV',
    kws: ['tv켜', 'tv를켜', '티비켜', '티비를켜', '텔레비전켜', 'turnonthetv', 'turnontv', 'tvon', 'turnonthetelevision', 'turnontelevision'],
  },
  tv_off: {
    id: 'tv_off', room: 'living', emoji: '📴', ko: 'TV 끄기', en: 'turn off the TV',
    koDone: '거실에서 TV를 껐어요.', enDone: 'I turned off the TV in the living room.',
    cmdKo: 'TV 꺼', cmdEn: 'turn off the TV',
    kws: ['tv꺼', 'tv를꺼', '티비꺼', '티비를꺼', '텔레비전꺼', 'turnoffthetv', 'turnofftv', 'tvoff', 'turnoffthetelevision'],
  },
  sit_sofa: {
    id: 'sit_sofa', room: 'living', emoji: '🛋️', ko: '소파에 앉기', en: 'sit on the sofa',
    koDone: '거실 소파에 앉았어요.', enDone: 'I sat on the sofa in the living room.',
    cmdKo: '소파에 앉아', cmdEn: 'sit on the sofa',
    kws: ['소파에앉', '소파앉', '소파', 'sitonthesofa', 'sitsofa', 'sitonasofa', 'sitdownonthesofa', 'sit'],
  },
  open_curtain: {
    id: 'open_curtain', room: 'living', emoji: '🪟', ko: '커튼 열기', en: 'open the curtains',
    koDone: '거실에서 커튼을 열었어요.', enDone: 'I opened the curtains in the living room.',
    cmdKo: '커튼 열어', cmdEn: 'open the curtains',
    kws: ['커튼열', '커튼을열', '커튼', 'opencurtain', 'openthecurtains', 'openthecurtain', 'opendcurtains', 'curtainsopen'],
  },
  read_book: {
    id: 'read_book', room: 'living', emoji: '📖', ko: '책 읽기', en: 'read a book',
    koDone: '거실에서 책을 읽었어요.', enDone: 'I read a book in the living room.',
    cmdKo: '책 읽어', cmdEn: 'read a book',
    kws: ['책읽', '책을읽', '독서', 'readabook', 'readbook', 'read'],
  },
  clean_living: {
    id: 'clean_living', room: 'living', emoji: '🧹', ko: '거실 청소하기', en: 'clean the living room',
    koDone: '거실을 깨끗이 청소했어요.', enDone: 'I cleaned the living room.',
    cmdKo: '거실 청소해', cmdEn: 'clean the living room',
    kws: ['거실청소', '청소기', '청소', 'vacuum', 'cleanthelivingroom', 'cleanlivingroom', 'clean'],
  },

  // ---------- 🍳 주방 (8) ----------
  drink_water: {
    id: 'drink_water', room: 'kitchen', emoji: '💧', ko: '물 마시기', en: 'drink water',
    koDone: '주방에서 물을 마셨어요.', enDone: 'I drank some water in the kitchen.',
    cmdKo: '물 마셔', cmdEn: 'drink water',
    kws: ['물마셔', '물마시', '물을마셔', '물을마시', '물한잔', 'drinkwater', 'drinksomewater', 'drinkaglassofwater', 'havewater', 'drink'],
  },
  pour_water: {
    id: 'pour_water', room: 'kitchen', emoji: '🥛', ko: '컵에 물 따르기', en: 'pour water into a cup',
    koDone: '주방에서 컵에 물을 따랐어요.', enDone: 'I poured water into a cup in the kitchen.',
    cmdKo: '컵에 물 따라', cmdEn: 'pour water into a cup',
    kws: ['컵에물', '물따라', '물을따라', 'pourwater', 'pourwaterintothecup', 'pour'],
  },
  put_cup_table: {
    id: 'put_cup_table', room: 'kitchen', emoji: '🥤', ko: '컵을 식탁에 놓기', en: 'put the cup on the table',
    koDone: '주방 식탁에 컵을 놓았어요.', enDone: 'I put the cup on the kitchen table.',
    cmdKo: '컵을 식탁에 놓아', cmdEn: 'put the cup on the table',
    kws: ['컵을식탁', '컵식탁', '컵놓', '컵을놓', '식탁에컵', '컵내려', 'putthecup', 'putcup', 'putthecuponthetable', 'putcuponthetable', 'cuponthetable', 'cuponthetable'],
  },
  open_fridge: {
    id: 'open_fridge', room: 'kitchen', emoji: '🧊', ko: '냉장고 열기', en: 'open the fridge',
    koDone: '주방에서 냉장고를 열었어요.', enDone: 'I opened the fridge in the kitchen.',
    cmdKo: '냉장고 열어', cmdEn: 'open the fridge',
    kws: ['냉장고열', '냉장고를열', '냉장고', 'openfridge', 'openthefridge', 'fridgeopen', 'opentherefrigerator', 'refrigerator'],
  },
  cook_ramen: {
    id: 'cook_ramen', room: 'kitchen', emoji: '🍜', ko: '라면 끓이기', en: 'cook ramen',
    koDone: '주방에서 라면을 끓였어요.', enDone: 'I cooked ramen in the kitchen.',
    cmdKo: '라면 끓여', cmdEn: 'cook ramen',
    kws: ['라면끓', '라면을끓', '라면해', '라면', 'cookramen', 'makeramen', 'ramen', 'cooknoodles', 'noodles'],
  },
  wash_dishes: {
    id: 'wash_dishes', room: 'kitchen', emoji: '🧽', ko: '설거지하기', en: 'wash the dishes',
    koDone: '주방에서 설거지를 했어요.', enDone: 'I washed the dishes in the kitchen.',
    cmdKo: '설거지해', cmdEn: 'wash the dishes',
    kws: ['설거지', '그릇닦', '그릇을닦', 'washthedishes', 'washdishes', 'dodishes', 'dishes', 'washplates'],
  },
  eat_apple: {
    id: 'eat_apple', room: 'kitchen', emoji: '🍎', ko: '사과 먹기', en: 'eat an apple',
    koDone: '주방에서 사과를 먹었어요.', enDone: 'I ate an apple in the kitchen.',
    cmdKo: '사과 먹어', cmdEn: 'eat an apple',
    kws: ['사과먹', '사과', '과일먹', 'eatanapple', 'eatapple', 'apple', 'haveanapple', 'eatfruit'],
  },
  set_table: {
    id: 'set_table', room: 'kitchen', emoji: '🍽️', ko: '식탁 차리기', en: 'set the table',
    koDone: '주방에서 식탁을 차렸어요.', enDone: 'I set the table in the kitchen.',
    cmdKo: '식탁 차려', cmdEn: 'set the table',
    kws: ['식탁차리', '식탁을차리', '상차리', 'setthetable', 'settable'],
  },

  // ---------- 🛏️ 침실 (7) ----------
  make_bed: {
    id: 'make_bed', room: 'bedroom', emoji: '🛏️', ko: '이불 개기', en: 'make the bed',
    koDone: '침실에서 이불을 갰어요.', enDone: 'I made the bed in the bedroom.',
    cmdKo: '이불 개', cmdEn: 'make the bed',
    kws: ['이불개', '이불을개', '이불정리', '이불을정리', '침대정리', '침대를정리', 'makethebed', 'makebed', 'fixthebed', 'foldtheblanket'],
  },
  lamp_on: {
    id: 'lamp_on', room: 'bedroom', emoji: '💡', ko: '스탠드 켜기', en: 'turn on the lamp',
    koDone: '침실에서 스탠드를 켰어요.', enDone: 'I turned on the lamp in the bedroom.',
    cmdKo: '스탠드 켜', cmdEn: 'turn on the lamp',
    kws: ['스탠드켜', '스탠드를켜', '스탠드', '무드등켜', '무드등', 'turnonthelamp', 'turnonlamp', 'lampon', 'turnonthebedroomlamp', 'nightlampon'],
  },
  lamp_off: {
    id: 'lamp_off', room: 'bedroom', emoji: '🌙', ko: '스탠드 끄기', en: 'turn off the lamp',
    koDone: '침실에서 스탠드를 껐어요.', enDone: 'I turned off the lamp in the bedroom.',
    cmdKo: '스탠드 꺼', cmdEn: 'turn off the lamp',
    kws: ['스탠드꺼', '스탠드를꺼', '스탠드끄', '스탠드를끄', '무드등꺼', 'turnoffthelamp', 'turnofflamp', 'lampoff', 'turnoffthebedroomlamp'],
  },
  lie_bed: {
    id: 'lie_bed', room: 'bedroom', emoji: '😴', ko: '침대에 눕기', en: 'lie on the bed',
    koDone: '침실 침대에 누웠어요.', enDone: 'I lay on the bed in the bedroom.',
    cmdKo: '침대에 누워', cmdEn: 'lie on the bed',
    kws: ['침대에누', '침대로가', '침대누워', '침대눕', '침대가', '침대', '눈감', '잠자', '잘래', 'gotobed', 'gotosleep', 'lieonthebed', 'lieonbed', 'liedown', 'sleep', 'nap'],
  },
  open_closet: {
    id: 'open_closet', room: 'bedroom', emoji: '🚪', ko: '옷장 열기', en: 'open the closet',
    koDone: '침실에서 옷장을 열었어요.', enDone: 'I opened the closet in the bedroom.',
    cmdKo: '옷장 열어', cmdEn: 'open the closet',
    kws: ['옷장열', '옷장을열', '옷장', 'opencloset', 'openthecloset', 'closet'],
  },
  hang_clothes: {
    id: 'hang_clothes', room: 'bedroom', emoji: '👕', ko: '옷 걸기', en: 'hang up clothes',
    koDone: '침실에서 옷을 걸었어요.', enDone: 'I hung up clothes in the bedroom.',
    cmdKo: '옷 걸어', cmdEn: 'hang up clothes',
    kws: ['옷걸', '옷을걸', '옷정리', '옷을정리', 'hangclothes', 'hangupclothes', 'hanguptheclothes', 'hanguptheclothes'],
  },
  set_alarm: {
    id: 'set_alarm', room: 'bedroom', emoji: '⏰', ko: '알람 맞추기', en: 'set the alarm',
    koDone: '침실에서 알람을 맞췄어요.', enDone: 'I set the alarm in the bedroom.',
    cmdKo: '알람 맞춰', cmdEn: 'set the alarm',
    kws: ['알람맞', '알람을맞', '알람', 'setalarm', 'setthealarm', 'alarm'],
  },

  // ---------- 🚿 욕실 (7) ----------
  wash_hands: {
    id: 'wash_hands', room: 'bathroom', emoji: '🧼', ko: '손 씻기', en: 'wash your hands',
    koDone: '욕실에서 손을 씻었어요.', enDone: 'I washed my hands in the bathroom.',
    cmdKo: '손 씻어', cmdEn: 'wash your hands',
    kws: ['손씻', '손을씻', '손닦', '손을닦', 'washhands', 'washyourhands', 'washmyhands', 'washhand', 'cleanhands'],
  },
  brush_teeth: {
    id: 'brush_teeth', room: 'bathroom', emoji: '🪥', ko: '양치하기', en: 'brush your teeth',
    koDone: '욕실에서 양치를 했어요.', enDone: 'I brushed my teeth in the bathroom.',
    cmdKo: '양치해', cmdEn: 'brush your teeth',
    kws: ['양치', '이닦', '이를닦', '칫솔', 'brushteeth', 'brushyourteeth', 'brushmyteeth', 'toothbrush'],
  },
  wash_face: {
    id: 'wash_face', room: 'bathroom', emoji: '💦', ko: '세수하기', en: 'wash your face',
    koDone: '욕실에서 세수했어요.', enDone: 'I washed my face in the bathroom.',
    cmdKo: '세수해', cmdEn: 'wash your face',
    kws: ['세수', '얼굴씻', '얼굴을씻', 'washface', 'washyourface', 'washmyface'],
  },
  take_towel: {
    id: 'take_towel', room: 'bathroom', emoji: '🧻', ko: '수건 챙기기', en: 'take a towel',
    koDone: '욕실에서 수건을 챙겼어요.', enDone: 'I took a towel in the bathroom.',
    cmdKo: '수건 챙겨', cmdEn: 'take a towel',
    kws: ['수건챙', '수건', 'takeatowel', 'taketowel', 'takeyourtowel', 'gettowel', 'towel'],
  },
  take_shower: {
    id: 'take_shower', room: 'bathroom', emoji: '🚿', ko: '샤워하기', en: 'take a shower',
    koDone: '욕실에서 샤워했어요.', enDone: 'I took a shower in the bathroom.',
    cmdKo: '샤워해', cmdEn: 'take a shower',
    kws: ['샤워', '목욕', 'takeashower', 'takeshower', 'takeabath', 'shower', 'bathe'],
  },
  flush: {
    id: 'flush', room: 'bathroom', emoji: '🚽', ko: '변기 물 내리기', en: 'flush the toilet',
    koDone: '욕실에서 변기 물을 내렸어요.', enDone: 'I flushed the toilet in the bathroom.',
    cmdKo: '변기 물 내려', cmdEn: 'flush the toilet',
    kws: ['변기물', '물내려', '변기', 'flushtoilet', 'flushtoilet', 'flush'],
  },
  comb_hair: {
    id: 'comb_hair', room: 'bathroom', emoji: '💇', ko: '머리 빗기', en: 'comb your hair',
    koDone: '욕실에서 머리를 빗었어요.', enDone: 'I combed my hair in the bathroom.',
    cmdKo: '머리 빗어', cmdEn: 'comb your hair',
    kws: ['머리빗', '머리를빗', '빗질', 'combhair', 'combyourhair', 'combmyhair', 'comb'],
  },

  // ---------- 🧺 세탁실 · 베란다 (7) ----------
  do_laundry: {
    id: 'do_laundry', room: 'laundry', emoji: '🌀', ko: '세탁기 돌리기', en: 'run the washing machine',
    koDone: '세탁실에서 세탁기를 돌렸어요.', enDone: 'I ran the washing machine in the laundry room.',
    cmdKo: '세탁기 돌려', cmdEn: 'run the washing machine',
    kws: ['세탁기돌', '세탁기', '빨래돌', '빨래를돌', '세탁', 'dolaundry', 'dothewashing', 'runwashingmachine', 'runthewashingmachine', 'usewashingmachine', 'washingmachine', 'laundry'],
  },
  hang_laundry: {
    id: 'hang_laundry', room: 'laundry', emoji: '🧺', ko: '빨래 널기', en: 'hang the laundry',
    koDone: '베란다에서 빨래를 널었어요.', enDone: 'I hung the laundry on the balcony.',
    cmdKo: '빨래 널어', cmdEn: 'hang the laundry',
    kws: ['빨래널', '빨래를널', '빨래말', '빨래를말', '널어', 'hanglaundry', 'hangthelaundry', 'hangupthelaundry', 'dryclothes', 'drythelaundry'],
  },
  fold_laundry: {
    id: 'fold_laundry', room: 'laundry', emoji: '👚', ko: '빨래 개기', en: 'fold the laundry',
    koDone: '베란다에서 빨래를 갰어요.', enDone: 'I folded the laundry on the balcony.',
    cmdKo: '빨래 개', cmdEn: 'fold the laundry',
    kws: ['빨래개', '빨래를개', '빨래정리', '옷개', 'foldlaundry', 'foldthelaundry', 'foldclothes'],
  },
  water_plant: {
    id: 'water_plant', room: 'laundry', emoji: '🪴', ko: '화분에 물 주기', en: 'water the plant',
    koDone: '베란다에서 화분에 물을 줬어요.', enDone: 'I watered the plant on the balcony.',
    cmdKo: '화분에 물 줘', cmdEn: 'water the plant',
    kws: ['화분에물', '화분물', '화분', '꽃에물', '물줘', '물을줘', 'watertheplant', 'waterplant', 'watertheplants', 'watertheflowers', 'waterflowers', 'plantwater'],
  },
  open_window: {
    id: 'open_window', room: 'laundry', emoji: '🪟', ko: '창문 열기', en: 'open the window',
    koDone: '베란다에서 창문을 열었어요.', enDone: 'I opened the window on the balcony.',
    cmdKo: '창문 열어', cmdEn: 'open the window',
    kws: ['창문열', '창문을열', '창열', 'openwindow', 'openthewindow', 'windowopen'],
  },
  close_window: {
    id: 'close_window', room: 'laundry', emoji: '🌬️', ko: '창문 닫기', en: 'close the window',
    koDone: '베란다에서 창문을 닫았어요.', enDone: 'I closed the window on the balcony.',
    cmdKo: '창문 닫아', cmdEn: 'close the window',
    kws: ['창문닫', '창문을닫', '창닫', 'closewindow', 'closethewindow', 'windowclose'],
  },
  sweep_balcony: {
    id: 'sweep_balcony', room: 'laundry', emoji: '🧹', ko: '베란다 쓸기', en: 'sweep the balcony',
    koDone: '베란다를 쓸었어요.', enDone: 'I swept the balcony.',
    cmdKo: '베란다 쓸어', cmdEn: 'sweep the balcony',
    kws: ['베란다쓸', '쓸어', '빗자루', 'sweepthebalcony', 'sweepbalcony', 'sweep'],
  },

  // ---------- 🚪 현관 (8) ----------
  put_shoes: {
    id: 'put_shoes', room: 'entrance', emoji: '👟', ko: '신발 신기', en: 'put on your shoes',
    koDone: '현관에서 신발을 신었어요.', enDone: 'I put on my shoes at the entrance.',
    cmdKo: '신발 신어', cmdEn: 'put on your shoes',
    kws: ['신발신', '신발을신', '신발', '운동화신', 'putonshoes', 'putonyourshoes', 'putonmyshoes', 'putshoes', 'wearshoes', 'shoeson', 'sneakers'],
  },
  take_off_shoes: {
    id: 'take_off_shoes', room: 'entrance', emoji: '🩴', ko: '신발 벗기', en: 'take off your shoes',
    koDone: '현관에서 신발을 벗었어요.', enDone: 'I took off my shoes at the entrance.',
    cmdKo: '신발 벗어', cmdEn: 'take off your shoes',
    kws: ['신발벗', '신발을벗', '벗어', 'takeoffshoes', 'takeoffyourshoes', 'takeoffmyshoes', 'shoesoff'],
  },
  take_umbrella: {
    id: 'take_umbrella', room: 'entrance', emoji: '☂️', ko: '우산 챙기기', en: 'take an umbrella',
    koDone: '현관에서 우산을 챙겼어요.', enDone: 'I took an umbrella at the entrance.',
    cmdKo: '우산 챙겨', cmdEn: 'take an umbrella',
    kws: ['우산챙', '우산을챙', '우산들', '우산', 'takeumbrella', 'taketheumbrella', 'takeanumbrella', 'umbrella', 'grabumbrella'],
  },
  take_keys: {
    id: 'take_keys', room: 'entrance', emoji: '🔑', ko: '열쇠 챙기기', en: 'take your keys',
    koDone: '현관에서 열쇠를 챙겼어요.', enDone: 'I took my keys at the entrance.',
    cmdKo: '열쇠 챙겨', cmdEn: 'take your keys',
    kws: ['열쇠챙', '열쇠를챙', '열쇠', 'takekeys', 'takethekeys', 'takemykeys', 'grabkeys', 'keys'],
  },
  go_out: {
    id: 'go_out', room: 'entrance', emoji: '👋', ko: '외출하기', en: 'head out',
    koDone: '현관에서 외출했어요. 잘 다녀올게요!', enDone: 'I headed out at the entrance. See you soon!',
    cmdKo: '외출해', cmdEn: 'head out',
    kws: ['외출', '밖으로나가', '나갈래', 'goout', 'headout', 'leavehome', 'gooutside', 'outside', 'leave'],
  },
  open_door: {
    id: 'open_door', room: 'entrance', emoji: '🚪', ko: '문 열기', en: 'open the door',
    koDone: '현관문을 열었어요.', enDone: 'I opened the front door.',
    cmdKo: '문 열어', cmdEn: 'open the door',
    kws: ['현관문열', '문열', '문을열', 'openthedoor', 'opendoor', 'doortheopen', 'frontdooropen', 'openthefrontdoor'],
  },
  put_jacket: {
    id: 'put_jacket', room: 'entrance', emoji: '🧥', ko: '외투 입기', en: 'put on your coat',
    koDone: '현관에서 외투를 입었어요.', enDone: 'I put on my coat at the entrance.',
    cmdKo: '외투 입어', cmdEn: 'put on your coat',
    kws: ['외투입', '외투', '재킷', '자켓', '코트', '옷입', '입어', 'putonjacket', 'putonyourcoat', 'putonacoat', 'jacket', 'coat'],
  },
  take_bag: {
    id: 'take_bag', room: 'entrance', emoji: '🎒', ko: '가방 챙기기', en: 'take your bag',
    koDone: '현관에서 가방을 챙겼어요.', enDone: 'I took my bag at the entrance.',
    cmdKo: '가방 챙겨', cmdEn: 'take your bag',
    kws: ['가방챙', '가방을챙', '가방', '백팩', 'takeabag', 'takebag', 'takeyourbag', 'grababag', 'bag', 'backpack'],
  },
};

for (const a of Object.values(ACTIONS)) { a.roomId = a.room; }

export const ACTION_MAP = ACTIONS;

// ================= 미션 24개 (단일 12 + 2단계 11 + 3단계 1) =================
// step: { room, action }
export const MISSIONS = [
  // ---------- 단일 미션 12 ----------
  {
    id: 'm01', level: 1,
    ko: { title: '거실에서 불 끄기', say: '거실에 가서 불을 꺼 줘!', hint: '💡 거실 전등 스위치를 꺼요' },
    en: { title: 'Turn off the light in the living room', say: 'Go to the living room and turn off the light!', hint: '💡 Turn off the living room light' },
    steps: [{ room: 'living', action: 'light_off' }],
  },
  {
    id: 'm02', level: 1,
    ko: { title: '거실 소파에 앉기', say: '거실에 가서 소파에 앉아 봐!', hint: '🛋️ 소파에 앉아요' },
    en: { title: 'Sit on the sofa in the living room', say: 'Go to the living room and sit on the sofa!', hint: '🛋️ Sit on the sofa' },
    steps: [{ room: 'living', action: 'sit_sofa' }],
  },
  {
    id: 'm03', level: 1,
    ko: { title: '주방에서 물 마시기', say: '주방에 가서 물 마셔!', hint: '💧 물 한 잔 마셔요' },
    en: { title: 'Drink water in the kitchen', say: 'Go to the kitchen and drink some water!', hint: '💧 Drink a glass of water' },
    steps: [{ room: 'kitchen', action: 'drink_water' }],
  },
  {
    id: 'm04', level: 1,
    ko: { title: '주방에서 라면 끓이기', say: '주방에 가서 라면 끓여 줘!', hint: '🍜 냄비에 라면을 끓여요' },
    en: { title: 'Cook ramen in the kitchen', say: 'Go to the kitchen and cook some ramen!', hint: '🍜 Cook ramen in the pot' },
    steps: [{ room: 'kitchen', action: 'cook_ramen' }],
  },
  {
    id: 'm05', level: 1,
    ko: { title: '침실에서 이불 개기', say: '침실에 가서 이불을 개!', hint: '🛏️ 이불을 반듯하게 정리해요' },
    en: { title: 'Make the bed in the bedroom', say: 'Go to the bedroom and make the bed!', hint: '🛏️ Fold the blanket neatly' },
    steps: [{ room: 'bedroom', action: 'make_bed' }],
  },
  {
    id: 'm06', level: 1,
    ko: { title: '욕실에서 손 씻기', say: '욕실에 가서 손 씻어!', hint: '🧼 비누로 손을 씻어요' },
    en: { title: 'Wash your hands in the bathroom', say: 'Go to the bathroom and wash your hands!', hint: '🧼 Wash your hands with soap' },
    steps: [{ room: 'bathroom', action: 'wash_hands' }],
  },
  {
    id: 'm07', level: 1,
    ko: { title: '욕실에서 양치하기', say: '욕실에 가서 양치해!', hint: '🪥 칫솔로 이를 닦아요' },
    en: { title: 'Brush your teeth in the bathroom', say: 'Go to the bathroom and brush your teeth!', hint: '🪥 Brush your teeth with a toothbrush' },
    steps: [{ room: 'bathroom', action: 'brush_teeth' }],
  },
  {
    id: 'm08', level: 1,
    ko: { title: '베란다에서 화분에 물 주기', say: '베란다에 가서 화분에 물 줘!', hint: '🪴 물뿌리개로 화분에 물을 줘요' },
    en: { title: 'Water the plant on the balcony', say: 'Go to the balcony and water the plant!', hint: '🪴 Water the plant with a watering can' },
    steps: [{ room: 'laundry', action: 'water_plant' }],
  },
  {
    id: 'm09', level: 1,
    ko: { title: '세탁실에서 세탁기 돌리기', say: '세탁실에 가서 세탁기 돌려!', hint: '🌀 세탁기 문을 닫고 돌려요' },
    en: { title: 'Run the washing machine in the laundry room', say: 'Go to the laundry room and run the washing machine!', hint: '🌀 Close the door and start the washer' },
    steps: [{ room: 'laundry', action: 'do_laundry' }],
  },
  {
    id: 'm10', level: 1,
    ko: { title: '현관에서 신발 신기', say: '현관에 가서 신발 신어!', hint: '👟 운동화를 신어요' },
    en: { title: 'Put on your shoes at the entrance', say: 'Go to the entrance and put on your shoes!', hint: '👟 Put on your sneakers' },
    steps: [{ room: 'entrance', action: 'put_shoes' }],
  },
  {
    id: 'm11', level: 1,
    ko: { title: '현관에서 우산 챙기기', say: '현관에 가서 우산 챙겨!', hint: '☂️ 우산을 챙겨요' },
    en: { title: 'Take an umbrella at the entrance', say: 'Go to the entrance and take an umbrella!', hint: '☂️ Grab your umbrella' },
    steps: [{ room: 'entrance', action: 'take_umbrella' }],
  },
  {
    id: 'm12', level: 1,
    ko: { title: '침실에서 스탠드 켜기', say: '침실에 가서 스탠드 켜!', hint: '💡 책상 옆 스탠드를 켜요' },
    en: { title: 'Turn on the lamp in the bedroom', say: 'Go to the bedroom and turn on the lamp!', hint: '💡 Turn on the lamp by the desk' },
    steps: [{ room: 'bedroom', action: 'lamp_on' }],
  },

  // ---------- 2단계 연속 미션 11 ----------
  {
    id: 'm13', level: 2,
    ko: { title: '거실 불 끄고 침실 침대로 가기', say: '거실 불 끄고 침실 침대로 가!', hint: '1) 💡 거실 불 끄기  2) 😴 침대에 눕기' },
    en: { title: 'Turn off the living room light and go to bed', say: 'Turn off the light in the living room and go to bed in the bedroom!', hint: '1) 💡 Turn off the light  2) 😴 Lie on the bed' },
    steps: [{ room: 'living', action: 'light_off' }, { room: 'bedroom', action: 'lie_bed' }],
  },
  {
    id: 'm14', level: 2,
    ko: { title: '컵을 식탁에 놓고 손 씻기', say: '주방 식탁에 컵 놓고 욕실에서 손 씻어!', hint: '1) 🥤 컵을 식탁에 놓기  2) 🧼 손 씻기' },
    en: { title: 'Put the cup on the kitchen table and wash your hands', say: 'Put the cup on the kitchen table and wash your hands in the bathroom!', hint: '1) 🥤 Put the cup on the table  2) 🧼 Wash your hands' },
    steps: [{ room: 'kitchen', action: 'put_cup_table' }, { room: 'bathroom', action: 'wash_hands' }],
  },
  {
    id: 'm15', level: 2,
    ko: { title: '물 마시고 소파에 앉기', say: '주방에서 물 마시고 거실 소파에 앉아!', hint: '1) 💧 물 마시기  2) 🛋️ 소파에 앉기' },
    en: { title: 'Drink water and sit on the sofa', say: 'Drink some water in the kitchen and sit on the sofa in the living room!', hint: '1) 💧 Drink water  2) 🛋️ Sit on the sofa' },
    steps: [{ room: 'kitchen', action: 'drink_water' }, { room: 'living', action: 'sit_sofa' }],
  },
  {
    id: 'm16', level: 2,
    ko: { title: '이불 개고 양치하기', say: '침실에서 이불 개고 욕실에서 양치해!', hint: '1) 🛏️ 이불 개기  2) 🪥 양치하기' },
    en: { title: 'Make the bed and brush your teeth', say: 'Make the bed in the bedroom and brush your teeth in the bathroom!', hint: '1) 🛏️ Make the bed  2) 🪥 Brush your teeth' },
    steps: [{ room: 'bedroom', action: 'make_bed' }, { room: 'bathroom', action: 'brush_teeth' }],
  },
  {
    id: 'm17', level: 2,
    ko: { title: '빨래 널고 거실 불 끄기', say: '베란다에서 빨래 널고 거실 불 꺼!', hint: '1) 🧺 빨래 널기  2) 💡 거실 불 끄기' },
    en: { title: 'Hang the laundry and turn off the living room light', say: 'Hang the laundry on the balcony and turn off the light in the living room!', hint: '1) 🧺 Hang the laundry  2) 💡 Turn off the light' },
    steps: [{ room: 'laundry', action: 'hang_laundry' }, { room: 'living', action: 'light_off' }],
  },
  {
    id: 'm18', level: 2,
    ko: { title: '열쇠 챙기고 우산 챙기기', say: '현관에서 열쇠 챙기고 우산도 챙겨!', hint: '1) 🔑 열쇠 챙기기  2) ☂️ 우산 챙기기' },
    en: { title: 'Take your keys and your umbrella', say: 'Take your keys and your umbrella at the entrance!', hint: '1) 🔑 Take your keys  2) ☂️ Take your umbrella' },
    steps: [{ room: 'entrance', action: 'take_keys' }, { room: 'entrance', action: 'take_umbrella' }],
  },
  {
    id: 'm19', level: 2,
    ko: { title: '냉장고 열고 물 마시기', say: '주방에서 냉장고 열고 물 마셔!', hint: '1) 🧊 냉장고 열기  2) 💧 물 마시기' },
    en: { title: 'Open the fridge and drink some water', say: 'Open the fridge in the kitchen and drink some water!', hint: '1) 🧊 Open the fridge  2) 💧 Drink water' },
    steps: [{ room: 'kitchen', action: 'open_fridge' }, { room: 'kitchen', action: 'drink_water' }],
  },
  {
    id: 'm20', level: 2,
    ko: { title: '세수하고 스탠드 끄기', say: '욕실에서 세수하고 침실 스탠드 꺼!', hint: '1) 💦 세수하기  2) 🌙 스탠드 끄기' },
    en: { title: 'Wash your face and turn off the lamp', say: 'Wash your face in the bathroom and turn off the lamp in the bedroom!', hint: '1) 💦 Wash your face  2) 🌙 Turn off the lamp' },
    steps: [{ room: 'bathroom', action: 'wash_face' }, { room: 'bedroom', action: 'lamp_off' }],
  },
  {
    id: 'm21', level: 2,
    ko: { title: 'TV 켜고 라면 끓이기', say: '거실에서 TV 켜고 주방에서 라면 끓여!', hint: '1) 📺 TV 켜기  2) 🍜 라면 끓이기' },
    en: { title: 'Turn on the TV and cook ramen', say: 'Turn on the TV in the living room and cook ramen in the kitchen!', hint: '1) 📺 Turn on the TV  2) 🍜 Cook ramen' },
    steps: [{ room: 'living', action: 'tv_on' }, { room: 'kitchen', action: 'cook_ramen' }],
  },
  {
    id: 'm22', level: 2,
    ko: { title: '창문 닫고 신발 신기', say: '베란다 창문 닫고 현관에서 신발 신어!', hint: '1) 🌬️ 창문 닫기  2) 👟 신발 신기' },
    en: { title: 'Close the window and put on your shoes', say: 'Close the balcony window and put on your shoes at the entrance!', hint: '1) 🌬️ Close the window  2) 👟 Put on your shoes' },
    steps: [{ room: 'laundry', action: 'close_window' }, { room: 'entrance', action: 'put_shoes' }],
  },
  {
    id: 'm23', level: 2,
    ko: { title: '설거지하고 수건 챙기기', say: '주방에서 설거지하고 욕실에서 수건 챙겨!', hint: '1) 🧽 설거지하기  2) 🧻 수건 챙기기' },
    en: { title: 'Wash the dishes and take a towel', say: 'Wash the dishes in the kitchen and take a towel in the bathroom!', hint: '1) 🧽 Wash the dishes  2) 🧻 Take a towel' },
    steps: [{ room: 'kitchen', action: 'wash_dishes' }, { room: 'bathroom', action: 'take_towel' }],
  },

  // ---------- 3단계 연속 미션 1 ----------
  {
    id: 'm24', level: 3,
    ko: { title: '이불 개고 손 씻고 외출하기', say: '침실에서 이불 개고, 욕실에서 손 씻고, 현관에서 외출해!', hint: '1) 🛏️ 이불 개기  2) 🧼 손 씻기  3) 👋 외출하기' },
    en: { title: 'Make the bed, wash your hands, and head out', say: 'Make the bed in the bedroom, wash your hands in the bathroom, and head out at the entrance!', hint: '1) 🛏️ Make the bed  2) 🧼 Wash your hands  3) 👋 Head out' },
    steps: [{ room: 'bedroom', action: 'make_bed' }, { room: 'bathroom', action: 'wash_hands' }, { room: 'entrance', action: 'go_out' }],
  },
];

export const MISSION_MAP = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
export const TOTAL_MISSIONS = MISSIONS.length; // 24

// ================= 미션 고르기 — 0% 중복 출제 엔진 =================
// · 아직 깨지 않은 미션(!done) 중에서만 고릅니다. 24개를 다 깰 때까지 완료한 미션은 다시 나오지 않아요.
// · 24개를 모두 깼으면 null → 플레이 화면이 완주 축하 팝업을 띄웁니다.
export function pickMission(missions = MISSIONS, doneMap = {}, lastId = null, rng = Math.random) {
  const pool = missions.filter((m) => !doneMap || !doneMap[m.id]);
  if (!pool.length) return null;
  let best = null; let bestScore = -Infinity;
  for (const m of pool) {
    let sc = rng() * 100;
    if (m.id === lastId) sc -= 500;   // 같은 미션 연속 출제 금지
    if (sc > bestScore) { bestScore = sc; best = m; }
  }
  return best;
}

// 미션 순서 감사: 새 판에서 24번 뽑으면 정확히 24개가 모두 1번씩 나오고, 25번째는 null 인지 확인
export function auditMissionOrder(missions = MISSIONS, rng = Math.random) {
  const done = {};
  const order = [];
  for (let i = 0; i < missions.length; i++) {
    const m = pickMission(missions, done, order[order.length - 1] || null, rng);
    if (!m) return { ok: false, reason: `null at ${i}`, order };
    if (done[m.id]) return { ok: false, reason: `duplicate ${m.id} at ${i}`, order };
    done[m.id] = true;
    order.push(m.id);
  }
  const extra = pickMission(missions, done, order[order.length - 1] || null, rng);
  if (extra) return { ok: false, reason: `extra after done: ${extra.id}`, order };
  return { ok: order.length === missions.length && new Set(order).size === missions.length, order };
}

// ================= 미션 표시 도우미 =================
export function missionStepCount(m) { return (m && m.steps && m.steps.length) || 0; }
export function stepAction(step) { return ACTIONS[step.action]; }
export function stepRoom(step) { return ROOM_MAP[step.room]; }

// 팝업·내비 배지에 쓰는 "이번 단계에서 할 일" 짧은 문장
export function stepRequirement(step, lang = 'ko') {
  const a = ACTIONS[step.action];
  if (!a) return '';
  return `${a.emoji} ${a[lang] || a.ko}`;
}
export function missionSay(m, lang = 'ko') { return m[lang] ? m[lang].say : m.ko.say; }
export function missionTitle(m, lang = 'ko') { return m[lang] ? m[lang].title : m.ko.title; }

export function actionTitle(a, lang = 'ko') {
  const txt = a[lang] || a.ko;
  return `${a.emoji} ${lang === 'en' ? txt.charAt(0).toUpperCase() + txt.slice(1) : txt}`;
}

// ================= 스티커 만들기 =================
/** 완료한 단계 하나 → 생활 스티커 객체 */
export function buildSticker({ missionId = null, step, mode = 'click', no = 'ST-0001', ts = new Date().toISOString() }) {
  const room = ROOM_MAP[step.room];
  const a = ACTIONS[step.action];
  return {
    id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 999),
    no, ts, roomId: room.id, actionId: a.id, emoji: a.emoji, missionId, mode,
    labelKo: a.ko, labelEn: a.en, titleKo: `${a.emoji} ${a.ko}`, titleEn: `${a.emoji} ${a.en}`,
    roomNameKo: room.ko.name, roomNameEn: room.en.name,
    ko: a.koDone, en: a.enDone,
  };
}
