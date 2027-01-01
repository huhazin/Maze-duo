// 동료 없애기 + 퀘스트 줄이기 (시나리오팀 → 개발1·4팀, 기획팀). 마스터 2027-01-01 23:22 「동료기능 없애자」, 23:26 「쓸데없는 퀘스트 다 없애자 뭐 물약보상 돈 얼마주기 이런거」.
// 쓰는 법: 이야기 자료(STORY)를 다 모은 뒤, 게임이 그것을 읽기 전에 STORY_CUT.apply(STORY) 한 번. 층 초안도 STORY에 합친 뒤라면 같이 고쳐진다. 두 번 불러도 같다.
//   STORY 밖의 자료(11층 천막 TENTS, 숨은 곳 ROOMS, -extra.js)는 STORY_CUT.fix(자료)로 조건만 고친다. 부탁 글은 STORY_CUT.townq(STORY_TOWNQ).
// 규칙 넷
//   1. CUT의 퀘스트는 사라진다. 이미 끝낸 저장은 그대로 끝낸 것. 하던 것은 목표 줄에서 조용히 지운다.
//   2. {quest: 빠진 것} 이라는 조건은 {boss: 그 층} 이 된다. 보스가 쉬게 되면 그 층 사람들의 일도 저절로 풀린다는 이야기다. {doing: 빠진 것}은 사라진다.
//   3. FREE의 사물은 퀘스트 없이 처음부터 읽힌다. 복선이 걸려 있던 것들이다.
//   4. 친구는 싸우지도 따라다니지도 않는다. 구해 주면 마을에 산다. 조건 {ally: X}는 「X를 구했다」({flag: 'friend_X'})로 바뀐다. 표시는 퀘스트 보상의 ally 자리와 마렌을 구했을 때 세운다. 예전 저장은 P.allies에 있으면 세운다.
//   길에서 만나는 장면은 층마다 하나(MEET)만 남긴다. 저마다 제 볼일로 잠깐 와 있는 것이고, 장면이 끝나면 그 자리에 서 있다가 다음에 들어오면 없다.
//   21층의 그림자(표시 shadowfriend)와 7층의 병아리는 동료가 아니다. 그림자는 장면 글에만 나오고 뒤를 따라 걷는 모습은 만들지 않아도 된다.
(() => {
const CUT = {
  q1_up: 1, q1_slime: 1, q1_scare: 1, q2_echo: 2, q2_quiet: 2, q2_swear: 2, q3_heart: 3, q3_fake: 3, q3_honey: 3, q4_mail: 4, q4_stare: 4, q4_clam: 4, q5_soup: 5, q6_king: 6, q6_shadow: 6, q6_whale: 6,
  q7_chase: 7, q8_hire: 8, q8_noname: 8, q9_bella: 9, q9_dark: 9, q10_nine: 10, q11_mio: 11, q11_load: 11, q11_sheep: 11, q11_bread: 11, q12_six: 12, q12_tea: 12, q12_letter: 12, q12_umb: 12,
  q13_lull: 13, q13_jar: 13, q13_wave: 13, q14_mail: 14, q14_cake: 14, q14_pony: 14, q15_flag: 15, q15_moth: 15, q15_soup: 15, q16_king: 16, q16_long: 16, q17_ship: 17, q17_exam: 17, q18_dog: 18, q18_letter: 18, q19_taste: 19, q19_dish: 19, q20_star: 20, q20_paper: 20,
  q21_rota: 21, q21_rice: 21, q21_line: 21, q22_work: 22, q22_pot: 22, q23_shoe: 23, q23_rain: 23
};
// 퀘스트 없이 읽히는 사물. 값은 새 when(null이면 늘)
const FREE = {
  t1_scare: null, t2_e1: null, t2_e2: null, t2_e3: null, t2_e4: { flag: ['echo1', 'echo2', 'echo3'] }, t6_n1: null, t6_n2: null, t6_n3: null, t6_n4: { flag: ['king1', 'king2', 'king3'] },
  t10_g1: null, t10_g2: null, t10_g3: null, t10_g4: null, t10_g5: null, t10_g6: null, t10_g7: null, t10_g8: null, t10_g9: null,
  t13_sh1: null, t13_sh2: null, t13_sh3: null, t13_wall: { flag: ['song1', 'song2', 'song3'] }, t20_p1: null, t21_rota: null, t21_sign: null
};
// 사라질 사람과 줄. 안개 속의 하쿤과 빈 몸 셋은 퀘스트 없이도 그대로 있다
const NPC = { fogshaman: { no: { boss: 3 } }, body1: null, body2: null, body3: { no: { quest: 'q9_noah' } }, dark: { no: { boss: 9 } } };
// 내가 해 준 일을 말하는 줄이라, 퀘스트가 없어지면 맞지 않는다. 앞 글자로 찾아 지운다. 예전에 끝낸 저장에서도 안 나와도 된다
const DROP = ['“그 수정은 치웠어.', '“내 우산이 지붕이 됐다고?', '“안개 속에서는 헛것을', '“이 항아리는 네가 만든 거지', '“항아리를 물어 주고', '“시험지에 답을 썼어', '“슬라임이 퇴근을 한다고?', '“소금을 깜빡했더라고'];
// 남는 퀘스트의 바뀌는 곳. 적힌 칸만 덮어쓴다
const PATCH = {
  q2_cart: { need: { quest: 'q2_tobi' }, end: ['문틈으로 폐광이 보인다. 코볼트 하나가 곡괭이를 내리치다 이쪽을 본다.', '“형! 나야, 토비!” 코볼트가 이를 드러내며 으르렁거린다. 토비가 조용히 문을 닫는다.', '“…형은 나를 잃어버린 게 지난주래. 나는 벽에 금을 서른 개 넘게 그었는데.”', '“너무 잘 숨어서 내 얼굴을 까먹은 거야. 그렇지?”', '“나, 너네 마을에서 기다릴래. 이번에는 안 숨고. 형이 찾으러 오면 바로 보이게.”'] },
  q5_roll: { end: ['“카이라. 방패 분대. 보다시피 살아 있어.”', '“불이 덮칠 때 앞줄이 방패를 겹쳤어. 내가 제일 뒤였고. 정신 차려 보니까 나만 안 탔더라.”', '“점호 때마다 대답했어. 스무 명이 안 되면 저 나팔수가 밤새 이름을 부르거든.”', '나팔수가 경례한다. “스무 명, 이상 없음! 해산!” 병사들이 하나씩, 편안하게 무너져 내린다.', '카이라가 재 묻은 방패를 든다. “…해산이래. 마을에 문이 있다며. 문에는 서 있는 사람이 있어야지. 이번엔 앞줄에 설래.”'] },
  q7_iren: { end: ['주머니를 풀자 백 년 만의 바람이 섬을 지나간다. 이렌의 머리카락이 날린다.', '“숙여.” 화살이 귀를 스친다. 등 뒤에서 검은 것이 비명도 없이 떨어진다.', '이렌은 백 년 전부터 거기를 겨누고 있었다.', '“네가 올 줄 알았던 건 아니야. 저게 누군가의 뒤로 올 줄은 알았지.” 이렌이 팔을 주무른다.', '“이제 어디 좀 앉고 싶어. 지붕 있는 마을 알아? 거기 지붕 위면 더 좋고.”'] },
  q9_noah: { need: { quest: 'q9_lamps' }, end: ['사장이 된 빈 몸이 계단을 올라온다. 안경을 쓰고, 장부를 끼고 있다.', '“별 일곱 개에 사람 하나? 인건비가 엉망이군.” 그러고는 등불을 받아 든다.', '“올라가는 건 너 하나로 충분하잖아. 남아서 불 켜 두는 나도 하나쯤 있어야지.”', '노아가 빈손을 내려다본다. 백 년 만에 가벼운 손이다. “저, 저 밑의 작은 불빛에 가 봐도 돼요? 백 년 동안 내려다보기만 했거든요.”', '저 작은 불빛은 마을이다.'] },
  q8_rosa: { need: { top: 8 }, start: ['벨라가 물에 젖은 봉투를 들고 있다. 물고기가 물어다 놓고 갔다고 한다. 언니 로사의 글씨다.', '「벨라에게. 죽은 사람들의 도시에 여관을 하나 열었어. 여기 온 지 여든 해야. 너한테는 며칠이나 지났을까.」', '언니가 떠난 것은 열흘 전이다. 벨라가 답장을 내민다.', '“언니가 어떤 모습이든 괜찮다고 써 놨어. 그러니까 너는 놀란 얼굴 하지 마.”'] }
};
// 보스의 문이 이제 늘 열려 있어서 맞지 않는 줄. [퀘스트, 칸, 옛 글, 새 글]
const REPL = [
  ['q4_mural', 'end', '멀리서 제단의 문이 물을 토하며 열린다.', '멀리서 제단의 종이 물속에서 한 번 울린다. 누가 나를 기다리는 소리다.'],
  ['q10_watch', 'end', '멀리서 옥좌의 문이 열린다.', '멀리서 누군가 옥좌에서 일어서는 소리가 난다.']
];
// 8층 봉인된 서고. 이름을 파는 퀘스트(q8_noname)가 없어져, 기사단장의 마지막 명으로 열린다(보스 8 뒤, 개발4팀과 맞춤). 문지기의 평소 말, 숨은 곳의 소문, 열린 뒤 대성당에 처음 들어갈 때의 장면
const ARCHIVE = {
  gatekeep: '“{이름}. 명부에 있는 이름이다. 명부에 있는 자는 명부를 볼 수 없다. 단장님의 명이 없다면.”',
  rumor: '“단장님은 명을 바꾸신 적이 없다. 목이 없으시니 누가 여쭐 수도 없고. 단장님이 쉬게 되신다면, 그때는 모르지.”',
  scene: { id: 's8_archive', on: 'enter', f: 8, z: '무너진 대성당', h: '마지막 명', when: { boss: 8 }, text: ['문지기가 칼을 거두고 옆으로 비켜선다. 등 뒤에 작은 문이 있다.', '“단장님의 마지막 명이다. 두 번째 손님에게는 명부를 보여 드리라고.”', '“목도 없이 어떻게 말씀하셨느냐고? …손으로 쓰셨다. 글씨가 아주 반듯하더군.”'] }
};
// 친구. role: 마을에서 하는 일(효과가 있다면 기획팀). at: 서 있는 곳. join: 구했을 때의 한 줄. gift: 받은 선물(기획팀의 안). say: 마을에서 하는 말, 위에서부터 맞는 것
const FRIEND = {
  maren: { n: '사제 마렌', q: null, role: '마을에서 다친 사람을 돌본다', at: '모닥불 옆의 작은 천막', join: '마렌이 마을로 간다. 모닥불 옆에 천막을 치겠다고 한다.',
    gift: { n: '마렌의 손수건', say: '“피 나면 이걸로 눌러요. 피 안 나도 가지고 있고요. 제가 옆에 못 있으니까요.”' },
    say: [{ when: { boss: 20 }, say: '“밤마다 이름을 적던 종이가 비었어요. 그래서 요즘은 메뉴를 적어요.”' }, { when: { boss: 10 }, say: '“약속한 수프, 두 그릇씩이에요. 한 그릇은 식었지만 괜찮아요. 오늘이 많이 있으니까요.”' }, { when: { flag: 'marenheal' }, say: '“그날 이후로 기도가 짧아졌어요. 들린다는 걸 아니까, 길게 안 해도 되더라고요.”' }, { when: { boss: 5 }, say: '“오늘 다친 사람은 셋이에요. 하나는 넘어졌고, 하나는 데었고, 하나는 꾀병이에요. 토비요.”' }, { when: { boss: 1 }, say: '“올라가다 힘들면 내려와요. 내려오는 것도 오르는 일의 반이래요. 제가 지어낸 말이에요.”' }, '“천막은 늘 열어 둘게요. 결계는 이제 안 쳐요. 갇혀 본 걸로 충분해서요.”'] },
  tobi: { n: '꼬마 코볼트 토비', q: 'q2_cart', role: '숨은 길의 소문을 모은다', at: '우물 뒤', join: '토비가 마을로 간다. 이번에는 숨지 않겠다고 한다.',
    gift: { n: '토비의 도토리', say: '“이거 굴리면 숨은 구멍으로 쏙 들어가. 내가 해 봐서 알아. 돌려 달라고 안 할게. 아마도.”' },
    say: [{ when: { boss: 16 }, say: '“시장에서 별명 하나 주웠어. 「형」. 동생 생기면 쓸 거야. 그때까지 아껴 둘래.”' }, { when: { boss: 10 }, say: '“그 사람, 삼백 년 숨어 있었다며. 나는 서른 날도 무서웠는데. 네가 찾아 줘서 다행이다.”' }, { when: { boss: 7 }, say: '“형한테 연 날렸어. 「찾아도 돼」라고 써서. 삐뚤어서 형이 내 글씨인 줄 알 거야.”' }, { when: { boss: 4 }, say: '“석상 형들이랑 ‘그대로 멈춰라’ 했다며! 셋째 형이 맨날 져. 웃어서.”' }, '“여기 우물 뒤가 제일 잘 숨는 데야. 근데 안 숨어. 그냥 거기 서 있는 거야. 다 보이지?”'] },
  kaira: { n: '방패병 카이라', q: 'q5_roll', role: '마을 문을 지킨다', at: '북쪽 문 앞', join: '카이라가 마을로 간다. 문 앞에 서겠다고 한다.',
    gift: { n: '카이라의 방패 끈', say: '“방패는 하나뿐이라 못 줘. 끈은 여벌이 있어. 팔에 감아 둬. 밀릴 때 생각날 거야.”' },
    say: [{ when: { boss: 15 }, say: '“문을 등으로 막던 사람 이야기 들었어. 교대해 주러 한번 올라갈 거야. 어깨가 제일 먼저 저리거든.”' }, { when: { boss: 11 }, say: '“문은 미는 쪽도 막는 쪽도 손바닥이 닳아. 이 문은 잘 열리게 기름칠해 놨어.”' }, { when: { boss: 8 }, say: '“행렬에 방패 열아홉 개가 서 있더라며. …한 자리 비워 놨지? 나중에 간다고 해. 아주 나중에.”' }, { when: { boss: 6 }, say: '“시켜서 선 줄은 금방 무너져. 여기 사람들은 안 시켜도 밥때마다 줄을 서더라. 튼튼해.”' }, '“오늘도 이상 없음. 벨라가 밥을 두 그릇 주는 것만 빼고. 그건 좋은 이상이야.”'] },
  iren: { n: '궁수 이렌', q: 'q7_iren', role: '지붕 위에서 계단 쪽을 본다', at: '여관 지붕', join: '이렌이 마을로 간다. 지붕 위에 앉아 보겠다고 한다.',
    gift: { n: '바람 한 줌', say: '“네가 가져온 바람, 조금 남겼어. 급할 때 풀어. 백 년 묵은 거라 세.”' },
    say: [{ when: { boss: 14 }, say: '“기다리는 사람은 시간이 멈춘 줄 알지. 과녁은 한 번도 안 멈췄어. 나도 이제 안 멈춰. 봐, 앉았다 일어났다.”' }, { when: { boss: 10 }, say: '“활시위를 풀어 놨어. 백 년 만이야. 활이 펴지면서 하품 같은 소리를 내더라.”' }, { when: { boss: 9 }, say: '“벽에 눈이 가득했다고? 눈싸움은 걸지 마. 그건 나나 하는 거야.”' }, '“여기서는 계단이 다 보여. 네 뒤는 볼 수 없지만, 네가 내려오는 건 제일 먼저 봐.”'] },
  noah: { n: '등지기 노아', q: 'q9_noah', role: '마을의 등을 켠다', at: '귀환석 옆', join: '노아가 마을로 간다. 저녁마다 등을 켜 두겠다고 한다.',
    gift: { n: '노아의 심지', say: '“제 등불에서 잘라 낸 거예요. 불은 나누어도 안 줄어들어요. 그러니까 미안해하지 말고 받아요.”' },
    say: [{ when: { boss: 20 }, say: '“하늘이 돌아왔으니 제 일이 없어질 줄 알았는데요. 별은 멀고 등은 가까워서, 둘 다 있어야 한대요.”' }, { when: { boss: 13 }, say: '“지켜 주려고 끄는 불도 있다는 걸 배웠어요. 그래서 아기가 자는 집 앞은 늦게 켜요.”' }, { when: { boss: 10 }, say: '“올려다보면 등지기의 다리가 별로 보여요. 저기 일곱 번째가 조금 기울었네. 사장님, 그거 오른쪽으로요.”' }, '“내려오는 길이 제일 어둡거든요. 귀환석 옆 등은 안 꺼요.”'] }
};
// 층마다 길에서 한 사람. 나머지 동료 장면은 나오지 않는다
const MEET = { 2: 's2_maren', 3: 's3_camp', 4: 's4_god', 5: 's5_tobi', 6: 's6_kaira', 7: 's7_maren', 8: 's8_maren', 9: 's9_iren', 10: 's10_tobi', 11: 's11_kaira', 12: 's12_maren', 13: 's13_noah', 14: 's14_iren', 15: 's15_kaira', 16: 's16_tobi', 17: 's17_iren', 18: 's18_noah', 19: 's19_kaira', 20: 's20_maren', 21: 's21_iren', 22: 's22_noah', 23: 's23_tobi' };
// 함께 걷던 것이 드러나는 장면만 다시 쓴 것
const SCENE = {
  s2_maren: ['마렌이 호숫가에서 물을 긷고 있다. 마을의 다친 사람에게 쓸 물이라고 한다.', '마렌이 수정에 대고 작게 말해 본다. “거기 누구 있어요?”', '대답이 네 번 돌아온다. 모두 마렌의 목소리인데, 조금씩 다르다.', '“…한 번만 말했는데.” 마렌이 웃으려다 만다.'],
  s3_camp: ['모닥불 자리 앞에 마렌이 서 있다. 나를 보고 얼른 앞을 막아선다.', '“여기는… 그냥 지나가요. 볼 것도 없어요.”', '모닥불 자리 옆에 사람 하나가 누웠던 자국이 있다. 작은 들꽃이 한 송이 놓여 있다. 방금 놓은 것이다.'],
  s4_god: ['마렌이 무릎을 꿇고 있다. 대답을 기다리지 않는 사람의 기도다.', '“…들었다.”', '마렌이 고개를 든다. 신은 여전히 눈을 감고 있다.', '“한 번도 대답한 적 없었잖아요. 한 번도.” 마렌이 웃으며 운다.'],
  s7_maren: ['암자 앞에서 마렌을 만난다. 마렌이 내 손의 연을 본다. 오래 숨기던 것을 들킨 얼굴이다.', '“…읽었어요?”', '“나중에 전부 말할게요. 지금 말하면 저를 걱정하느라 못 올라갈 거잖아요.”'],
  s5_tobi: ['토비가 길가에 서 있다. “숨은 사람이 있나 보러 왔어.” 그러고는 걸음을 멈춘다. 재로 된 엄마의 치마 뒤에 재로 된 아이가 숨어 있다.', '“찾았…” 토비가 제 입을 막는다. 그리고 못 본 척 고개를 돌린다.', '“…잘 숨었네. 저기는 안전한 데니까.”']
};
// 빠진 퀘스트의 이야기를 이어받는 마을의 말. 맨 위에 더한다
const LINES = {
  shop: [
    { when: { boss: 11, no: { boss: 12 } }, say: '“천막촌에 빵을 한 바구니 보냈는데, 도착할 때까지 따뜻했대. 따뜻한 걸 받아 본 게 오랜만이라고, 한참 안고만 있더래.”' },
    { when: { boss: 1, no: { boss: 2 } }, say: '“골렘이 마지막에 너를 안 봤다며. …우리를 못 올라가게 막은 걸까, 아니면 뭐가 못 내려오게 막은 걸까.”' }
  ],
  smith: [{ when: { boss: 7, no: { boss: 8 } }, say: '“그리핀이 쫓아다닌 게 먹이가 아니었다며. 하늘에서 떨어지는 까만 걸 하나하나 받아 냈다고. 그것도 문지기였군.”' }],
  shaman: [
    { when: { boss: 6, no: { boss: 7 } }, say: '“그 왕의 이름이 하르메트였느니라. 살아서 무덤에 들어간 이의 이름은, 부르는 사람이 있을 때까지 모래도 못 덮는다.”' },
    { when: { boss: 3, no: { boss: 4 } }, say: '“숲의 맥박이 네 심장과 같은 빠르기더냐. 병이 아니다. 숲이 너를 따라 하며 배우고 있는 게야.”' },
    { when: { flag: ['echo1', 'echo2', 'echo3', 'echo4'], no: { boss: 3 } }, say: '“아직 하지 않은 말이 먼저 들렸다고? 그럼 언젠가 그 말을 할 날이 오겠구나. 누구의 등을 보고 할 말인지는, 그때 알게 될 게다.”' }
  ]
};
// 글이 조금 바뀌는 사물
const THING = { t2_e4: { scene: ['“먼저 보지 않지?”', '네 조각이 이어진다. 「등을 보이고 있다. 왜 나를 먼저 보지 않지?」', '이제 알겠다. 내 목소리다. 하지만 나는 이 굴에서 한마디도 한 적이 없다.'] },
  t6_n4: { set: 'kingname', scene: ['“임금님은 「메」 소리를 자꾸 흘리셨다. 염소 같다고 내가 놀렸다. 화내지 않으셨다.”', '“왕께서는 산 채로 무덤에 들어가셨다. 위에서 내려오는 것을 누군가는 받쳐야 한다시며.”', '글자 넷이 이어진다. 「하르메트」.'] },
  t11_bell: { text: ['새 방울이 달린 종이다. 두나가 달아 놓았다고 한다. 줄이 언덕 너머로 이어져 있다.'] } };
// 고르는 창의 글(기획팀의 보상 안). 창 위에 두 줄
const PICK = {
  soul: { h: '빼앗은 혼', text: ['이 층에서 쓰러진 것들의 혼이 세 빛으로 떠 있다.', '하나만 손을 내민다. 나머지는 집으로 돌아간다.'] },
  gear: { h: '고든의 상자', text: ['고든이 상자를 열어 놓고 등을 돌린다. “고르는 동안 안 볼게.”', '필요한 자리를 말하면 그 자리에 맞는 것이 나온다.'] },
  ore: { h: '우는 돌 셋', text: ['돌마다 떨리는 소리가 다르다. 하나는 칼을, 하나는 갑옷을, 하나는 반지를 부른다.', '하나만 고르면 나머지 둘은 조용해진다.'] }
};
// 제련(기획팀 planning/refine-넘기기.md). 고든이 두드릴 때의 말. 하나를 고르되 바로 앞에 한 말은 다시 고르지 않는다
const REFINE = {
  ten: ['“열 번을 버텼어. 이제부터는 쇠가 아니라 너를 두드리는 거야.”'],
  fifteen: ['고든이 망치를 내려놓는다. “…내가 더 해 줄 게 없어. 평생 처음 해 보는 말이야.”'],
  fail: ['“쇠가 싫다는군. 다시 물어보지.”', '“안 먹혔어. 그래도 자리는 잡혔다. 다음은 더 쉬워.”', '“내 탓 반, 쇠 탓 반. 밥 먹고 다시 하자.”'],
  down: ['“한 발 물러섰어. 부러진 게 아니야. 물러선 쇠가 더 세게 나가.”', '“…미안하다. 벨라한테는 말하지 마.”', '“쇠가 겁을 먹었군. 달래서 다시 가자.”']
};
// 등불의 맹세: 「동료 없이」를 뺀다. 조건은 둘, 모두 스물
const OATH = { drop: 'alone', allSay: '스무 번의 맹세를 모두 지켰다. 이제 등불은 바람이 불어도 흔들리지 않는다.' };
// 유물의 규칙 글에서 「물약을 쓸 수 없고, 동료도 지켜보기만 한다.」는 이것으로
const RELICRULE = '물약을 쓸 수 없다.';
// 첫 만남의 마렌. 단추는 「함께 가기」 대신 button
const MAREN1 = { text: ['“살았다… 저도 접속했다가 갇혔어요. 직업이 사제라 혼자서는 허수아비 하나 못 잡거든요.”', '“마을까지는 혼자 갈 수 있어요. 가서 천막을 칠게요. 다친 사람이 저한테 올 수 있게요.”'], button: '마을로 가는 길을 알려 준다' };

const isCut = q => CUT[q] !== undefined, arr = x => [].concat(x == null ? [] : x);
// 조건 하나를 고친다
function cond(c) {
  if (!c || typeof c !== 'object') return c;
  const o = Object.assign({}, c);
  if (c.ally) { o.flag = arr(c.flag).concat(arr(c.ally).map(a => 'friend_' + a)); delete o.ally; }
  if (c.quest) { const a = arr(c.quest), k = a.filter(q => !isCut(q)), b = a.filter(isCut).map(q => CUT[q]); if (b.length) { if (k.length) o.quest = k; else delete o.quest; o.boss = [...new Set(arr(c.boss).concat(b))]; if (o.boss.length === 1) o.boss = o.boss[0]; } }
  if (c.doing && arr(c.doing).some(isCut)) { delete o.doing; o.flag = arr(o.flag).concat('__never'); }
  if (c.any) o.any = c.any.map(cond);
  if (c.no) o.no = cond(c.no);
  return o;
}
function fix(x) { // 자료 어디에 있든 when과 need를 고치고, 지울 줄을 지운다
  if (Array.isArray(x)) { for (let i = x.length - 1; i >= 0; i--) { const s = typeof x[i] === 'string' ? x[i] : x[i] && x[i].say; if (typeof s === 'string' && DROP.some(d => s.startsWith(d))) x.splice(i, 1); else fix(x[i]); } return x; }
  if (x && typeof x === 'object') for (const k of Object.keys(x)) if ((k === 'when' || k === 'need') && x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) x[k] = cond(x[k]); else fix(x[k]);
  return x;
}
function apply(S) {
  if (S.__cut) return S; S.__cut = 1;
  S.quests = S.quests.filter(q => !isCut(q.id));
  for (const q of S.quests) { const p = PATCH[q.id]; if (p) Object.assign(q, p); const r = q.reward; if (r) { delete r.gold; delete r.potion; delete r.mats; if (r.ally) { r.flag = arr(r.flag).concat('friend_' + r.ally); delete r.ally; } } }
  for (const [id, k, a, b] of REPL) { const q = S.quests.find(x => x.id === id); if (q) q[k] = q[k].map(t => t.replace(a, b)); }
  const rosa = S.quests.find(q => q.id === 'q8_rosa'); if (rosa) rosa.reward.flag = 'shopdeal';
  for (const t of S.things) { if (t.id in FREE) { if (FREE[t.id]) t.when = FREE[t.id]; else delete t.when; } if (THING[t.id]) Object.assign(t, THING[t.id]); }
  for (const n of S.npcs) if (n.id in NPC) { if (NPC[n.id]) n.when = NPC[n.id]; else delete n.when; }
  S.scenes = S.scenes.filter(s => { const w = s.when && s.when.ally; return !w || MEET[s.f] === s.id; });
  for (const s of S.scenes) if (SCENE[s.id]) s.text = SCENE[s.id];
  const gk = S.npcs.find(n => n.id === 'gatekeep'); if (gk) { gk.say = [ARCHIVE.gatekeep]; gk.when = { no: { boss: 8 } }; S.scenes.push(ARCHIVE.scene); }
  fix(S);
  const dead = o => o.when && arr(o.when.flag).includes('__never');
  S.things = S.things.filter(o => !dead(o)); S.npcs = S.npcs.filter(o => !dead(o)); if (S.named) S.named = S.named.filter(o => !dead(o)); S.scenes = S.scenes.filter(o => !dead(o));
  if (S.lines) for (const k in LINES) S.lines[k] = LINES[k].concat(S.lines[k] || []);
  return S;
}
function townq(T) {
  for (const q in CUT) delete T.Q[q];
  T.Q.q2_cart = { chain: 'q2_tobi' };
  T.Q.q8_rosa = Object.assign({}, T.Q.q8_rosa, { at: 1, by: 'shop' });
  return T;
}
window.STORY_CUT = { CUT, FREE, NPC, PATCH, REPL, FRIEND, MEET, LINES, PICK, REFINE, ARCHIVE, OATH, RELICRULE, MAREN1, cond, fix, apply, townq };
})();
