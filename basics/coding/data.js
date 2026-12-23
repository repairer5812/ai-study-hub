// 코딩 기초 다시 쌓기: 내용 정본. 시안과 사이트가 같이 쓴다.
window.ROADMAP = {
  title: '코딩 기초 다시 쌓기',
  sub: '에이전트에게 맡기던 코딩을 내 손으로 다시 읽고, 고치고, 설계하는 8주 계획',
  made: '2026-11-14',
  order: [
    { e: '🔧', t: '리팩토링', d: '지금 있는 내 코드를 바로 고치며 배운다. 손 감각이 가장 빨리 돌아온다.' },
    { e: '🧩', t: '디자인 패턴', d: '리팩토링하다 "이렇게 묶으면 되겠다" 싶을 때 배워야 붙는다.' },
    { e: '🏗️', t: '시스템 설계', d: '여러 프로그램이 데이터를 주고받는 구조. 앞의 두 가지가 있어야 판단할 수 있다.' }
  ],
  why: [
    '버클리 CS 169도 리팩토링(9장)을 패턴과 SOLID(11장)보다 먼저 가르친다.',
    'CMU 17-313은 남의 코드 읽기("소프트웨어 고고학")로 시작한다.',
    'MIT는 명세, 테스트, 불변식을 먼저 하고 설계로 넘어간다.',
    'Anthropic 실험(52명): AI에게 코드를 맡긴 쪽이 방금 쓴 개념 퀴즈에서 17% 낮았다. AI에게 개념을 물으며 직접 짠 사람은 덜 떨어졌다.'
  ],
  weeks: [
    {
      id: 'w0', n: '0주차', e: '🚦', t: 'AI 쓰는 방식을 둘로 나누기',
      goal: '공부할 때와 일할 때 AI를 다르게 쓴다.',
      tasks: [
        '공부 시간: 편집기 자동완성 끄기 (VS Code는 설정에서 "github.copilot.enable"을 false로)',
        '공부 시간: Claude는 "코드는 쓰지 말고 질문과 지적만 해 줘"로 시작하기',
        '업무 시간: 지금처럼 에이전트 사용',
        '공부할 요일과 시간을 정해 달력에 넣기 (주 3회, 1시간씩 권장)'
      ],
      output: '나만의 AI 사용 규칙 한 쪽',
      ai: '이 주는 규칙만 정한다.',
      ev: [
        { t: 'MIT 6.102 2026 봄: 자동 코드 생성 금지', u: 'https://web.mit.edu/6.102/www/sp26/general/collaboration.html' },
        { t: '스탠퍼드 CS 190: AI 도우미 사용 불가', u: 'https://web.stanford.edu/~ouster/cs190-winter24/info/' },
        { t: 'GitHub: 배우는 동안 자동완성 끄기', u: 'https://github.blog/ai-and-ml/generative-ai/junior-developers-arent-obsolete-heres-how-to-thrive-in-the-age-of-ai/' }
      ]
    },
    {
      id: 'w1', n: '1~2주', e: '📖', t: '읽는 힘 되찾기',
      goal: '고치지 않고 읽기만 해서 코드가 무엇을 하는지 내 말로 설명한다.',
      tasks: [
        'thesis-research의 tools/build_profmap.py를 처음부터 끝까지 읽기 (144줄, 그중 main이 113줄)',
        '함수마다 받는 것과 내놓는 것을 종이에 적기',
        '실행 전에 출력("노선 16개, 역 141개…")을 먼저 맞혀 보고 실행해서 확인',
        '남의 저장소 하나를 골라 구조를 한 쪽으로 정리 (추천: pallets/click, 명령줄 도구라 kc-tools와 비교하기 좋다)',
        'daangn-watch/daangn_watch.py와 비교: 계산 함수(km, won)와 바깥과 통신하는 함수(search, send)가 나뉜 모습 보기'
      ],
      output: '내 코드 설명 노트 한 쪽, 남의 저장소 구조 정리 한 쪽',
      ai: '내가 쓴 설명이 맞는지 확인만 시킨다.',
      ev: [
        { t: 'CMU 17-313 2026 봄: 소프트웨어 고고학으로 시작', u: 'https://cmu-313.github.io/_old/S26/' },
        { t: '스탠퍼드 CS146S 4주차: 낯선 저장소 탐색과 문서화', u: 'https://raw.githubusercontent.com/mihail911/modern-software-dev-assignments/master/week4/assignment.md' }
      ]
    },
    {
      id: 'w3', n: '3~4주', e: '🔧', t: '리팩토링 기초',
      goal: '출력이 바뀌지 않는다는 안전장치를 먼저 만들고 긴 함수를 쪼갠다.',
      tasks: [
        '안전장치: 지금 출력 저장 (cp assets/profmap.js /tmp/before.js)',
        '고칠 때마다 확인: python3 tools/build_profmap.py && cmp assets/profmap.js /tmp/before.js',
        '나눌 함수마다 명세 한 줄 먼저 쓰기 (입력, 출력, 지켜야 할 조건)',
        'main을 load_inputs, build_lines, build_transfers, build_profs 넷으로 나누기',
        '숫자에 이름 붙이기: keep[:14]의 14를 MAX_TRANSFERS 같은 상수로',
        '1차본 → Claude에게 "칭찬 말고 고칠 것만" 리뷰 → 2차본 다시 쓰기'
      ],
      output: '쪼갠 build_profmap.py (출력은 바이트 하나 다르지 않음), 1차본과 2차본 차이 메모',
      ai: '리뷰만 시키고 코드는 내가 쓴다.',
      ev: [
        { t: 'MIT 6.031: 명세, 테스트 다음에 설계, 1차본과 2차본 제출', u: 'https://web.mit.edu/6.031/www/fa21/general/' },
        { t: '버클리 CS 169A 2026 가을: 레거시 코드와 리팩토링', u: 'https://cs169.org/fa26/modules/' }
      ]
    },
    {
      id: 'w5', n: '5~6주', e: '🧩', t: '설계 원칙, 그다음 패턴',
      goal: '좋은 설계의 기준을 먼저 익히고, 내 코드에 쓸 곳이 있는 패턴 셋만 배운다.',
      tasks: [
        'A Philosophy of Software Design 2판: 정보 은닉, 깊은 모듈 장 읽기',
        '어댑터: OpenAlex, Semantic Scholar, 고려대 연구자 DB를 같은 모양으로 감싸 보기 (한도가 차면 다른 곳으로 바꾸기 쉬워진다)',
        '커맨드: kc-tools/kc_work/commands/ 구조가 왜 편한지 내 말로 설명하기',
        '전략: 논문을 역에 배정하는 규칙을 바꿔 끼울 수 있게 만들어 보기',
        '나머지 패턴은 refactoring.guru에서 이름과 쓰임만 훑기'
      ],
      output: '어댑터를 적용한 수집 코드, 패턴 셋 설명 노트',
      ai: '내 설계안의 약점을 묻게 한다.',
      check: 'Dropbox IC3 기준으로 스스로 점검: 테스트와 디버깅이 쉬운가, API를 잘못 쓰기 어려운가, 큰 리팩토링을 할 때와 그냥 둘 때를 아는가',
      ev: [
        { t: '스탠퍼드 CS 190 교재: A Philosophy of Software Design', u: 'https://web.stanford.edu/~ouster/cs190-winter24/info/' },
        { t: 'CMU 17-214 2026 봄: 패턴, 리팩토링, 테스트 가능성', u: 'https://cmu-17-214.github.io/s2026/' },
        { t: 'Dropbox 직급표 IC3', u: 'https://dropbox.github.io/dbx-career-framework/ic3_software_engineer.html' }
      ]
    },
    {
      id: 'w7', n: '7~8주', e: '🏗️', t: '설계 문서부터 쓰는 새 기능',
      goal: '기존 구조에 AI 기능 하나를 넣되, 코드보다 설계 문서를 먼저 쓴다.',
      tasks: [
        'thesis-research 전체 흐름 그리기: 수집 스크립트, JSON 파일, 빌드, 정적 사이트, GitHub Pages',
        '질문에 답하기: API 한도가 차면 어디서 멈추고 어디서 다시 시작하나',
        '질문에 답하기: 교수님이 77명에서 300명이 되면 무엇이 먼저 느려지나, 캐시는 어디에',
        '설계 문서 쓰기: 목표, 선택지와 장단점, 실패하는 경우, 테스트 계획 (소재: EXAONE 해석 기능)',
        '문서대로 구현하고, 문서와 달라진 점을 문서에 고쳐 적기'
      ],
      output: '흐름 그림 한 장, 설계 문서 한 편, 기능 구현',
      ai: '코드 작성에 써도 된다. 대신 인터페이스와 장단점 판단은 내가 한다.',
      ev: [
        { t: 'CMU 17-313 과제 4A: 기존 구조에 LLM 기능 넣기와 설계 문서', u: 'https://cmu-313.github.io/_old/S26/projects/P4/1_checkpoint/' },
        { t: 'Software Engineering at Google 9장: 코드 전 설계 문서', u: 'https://abseil.io/resources/swe-book/html/ch09.html' }
      ]
    },
    {
      id: 'w9', n: '8주 뒤', e: '🚀', t: '에이전트 작업으로 돌아가기',
      goal: '에이전트를 다시 쓰되 판단은 내가 한다.',
      tasks: [
        '에이전트가 만든 코드의 인터페이스를 내 말로 설명할 수 있을 때만 받아들이기',
        '테스트를 직접 돌려 확인하기',
        '주 1회 30분은 AI 없이 작은 기능 고치기 (예: daangn-watch에 가격 상한 옵션)'
      ],
      output: '내 작업 규칙 갱신',
      ai: '평소처럼. 설명 못 하는 코드는 직접 다시 쓴다.',
      ev: [
        { t: '스탠퍼드 CS146S: 에이전트 쓰는 과제, 책임은 사람', u: 'https://themodernsoftware.dev/' }
      ]
    }
  ],
  weekly: [
    'AI 없이 이번 주에 바꾼 코드를 처음부터 설명해 보기',
    '작업 시간 예측과 실제를 적고 비교하기 (빨라졌다는 느낌이 틀릴 수 있다)',
    '막혔던 곳 하나와 어떻게 풀었는지 적기'
  ],
  books: [
    { e: '📘', t: 'A Philosophy of Software Design 2판', a: 'John Ousterhout', d: '주교재. 스탠퍼드 CS 190 교재' },
    { e: '📗', t: '리팩터링 2판', a: '마틴 파울러', d: '1장 예제와 6장 기본 기법부터' },
    { e: '📙', t: 'Software Engineering at Google', a: 'Winters 외', d: '웹에서 무료. 설계 문서, 코드 리뷰 장', u: 'https://abseil.io/resources/swe-book' },
    { e: '📒', t: '가상 면접 사례로 배우는 대규모 시스템 설계 기초', a: 'Alex Xu', d: '보조. 7~8주에 1~4장' }
  ],
  univ: [
    { c: 'MIT 6.102 (2026 봄)', ai: '금지', q: '자동 코드 생성 금지', order: '정적 검사, 테스트, 명세, 불변식, 그다음 설계', u: 'https://web.mit.edu/6.102/www/sp26/general/collaboration.html' },
    { c: '스탠퍼드 CS 190 (2024 겨울)', ai: '금지', q: 'ChatGPT 등 AI 도우미 사용 불가', order: '설계 연습, 코드 리뷰, 다시 짜기 반복', u: 'https://web.stanford.edu/~ouster/cs190-winter24/info/' },
    { c: '하버드 CS50 (2026 가을)', ai: '강의 전용만', q: 'CS50 전용 AI 외 금지', order: '기초 과목', u: 'https://cs50.harvard.edu/college/2026/fall/syllabus/' },
    { c: 'CMU 17-214 (2026 봄)', ai: '허용', q: 'Copilot, ChatGPT 허용', order: '객체지향, 패턴, 리팩토링, 테스트 가능성', u: 'https://cmu-17-214.github.io/s2026/' },
    { c: 'CMU 17-313 (2026 봄)', ai: '허용', q: '코드 작성에 생성 AI 허용, 글쓰기는 강하게 말림', order: '코드 고고학, 아키텍처, 설계 문서', u: 'https://cmu-313.github.io/_old/S26/syllabus/' },
    { c: 'MIT 6.1040 (2025 가을)', ai: '권장', q: '쓰되 어떻게 썼는지 적기', order: '문제 정의, 개념 설계, 팀 프로젝트', u: 'https://61040-fa25.github.io/guide' },
    { c: '스탠퍼드 CS146S (2026 가을)', ai: '필수', q: '과제 자체가 에이전트 사용', order: '에이전트 기록 분석, 낯선 저장소 탐색', u: 'https://themodernsoftware.dev/' },
    { c: '버클리 CS 169A (2026 가을)', ai: '미공개', q: '규정은 추후 게시', order: '9장 리팩토링, 11장 패턴과 SOLID', u: 'https://cs169.org/fa26/modules/' }
  ],
  research: [
    { s: 'Anthropic (Shen, Tamkin) 2026', n: '52명 무작위 실험', f: 'AI에 맡긴 쪽 퀴즈 17% 낮음, 디버깅이 가장 약함. 개념을 물으며 직접 짜면 덜 떨어짐', u: 'https://www.anthropic.com/research/AI-assistance-coding-skills' },
    { s: 'METR 2025', n: '숙련 개발자 16명, 과제 246개', f: 'AI를 쓰면 19% 느렸는데 본인들은 빨라졌다고 느낌', u: 'https://arxiv.org/abs/2507.09089' },
    { s: 'Prather 외 ICER 2024', n: '초보 21명', f: '잘하는 학생은 더 빨라지고, 헤매는 학생은 "할 줄 안다는 착각"이 커짐', u: 'https://arxiv.org/abs/2405.17739' },
    { s: 'Shihab 외 2025', n: '학생 10명', f: 'Copilot으로 35% 빨라졌지만 코드가 왜 돌아가는지 설명하지 못함', u: 'https://arxiv.org/abs/2506.10051' },
    { s: 'Kazemitabaar 외 CHI 2023', n: '초보 69명 (10~17세)', f: '생성 도구가 작성 점수를 올리고 수정 능력은 해치지 않음. 기초가 있는 학생이 더 오래 기억함', u: 'https://arxiv.org/abs/2302.07427' }
  ],
  company: [
    { c: '구글', d: '가독성 인증 코드 리뷰, 코드 전 설계 문서', u: 'https://abseil.io/resources/swe-book/html/ch03.html' },
    { c: '마이크로소프트', d: '단계별 설계 리뷰로 큰 결정을 앞당김', u: 'https://microsoft.github.io/code-with-engineering-playbook/design/design-reviews/' },
    { c: '아마존', d: '출시 전 운영 준비 리뷰로 실패 경우 점검', u: 'https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/wa-operational-readiness-reviews.html' },
    { c: 'Dropbox', d: '신입은 정해진 일과 읽기 쉬운 코드, IC3부터 설계와 리팩토링 판단', u: 'https://dropbox.github.io/dbx-career-framework/ic3_software_engineer.html' },
    { c: 'GitHub', d: '배우는 동안 자동완성 끄고, AI는 풀이 대신 질문하게', u: 'https://github.blog/ai-and-ml/generative-ai/junior-developers-arent-obsolete-heres-how-to-thrive-in-the-age-of-ai/' },
    { c: 'Stripe', d: '사람이 추상화를 판단하고 AI는 시제품을 빨리 만드는 데 씀', u: 'https://stripe.dev/blog/ai-didnt-write-our-sdk-it-changed-how-we-built-it' }
  ]
};
