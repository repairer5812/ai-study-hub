# ai-study-grader

답안을 집 PC의 Bonsai(로컬 LLM)로 채점하는 Cloudflare Worker.

`POST /grade`(작업형, `js/work.js`)와 `POST /grade-text`(서술형, `js/exam.js`)를 받는다. Origin 허용 목록, IP당 분당 횟수, 본문 크기를 본 뒤, 같은 IP를 한국 시간 하루 20번까지 세고 터널의 Ollama `/api/chat`으로 Bonsai에 넘긴다. 모델이 만든 글은 A4 5장(한글 1,800자 × 5 = 9,000자)을 넘기면 뒤에서 잘라 돌려준다.

## 비밀값

값은 저장소에 적지 않는다. 배포 환경에는 아래 두 개만 넣는다.

```bash
wrangler secret put OLLAMA_URL
wrangler secret put LLM_PROXY_TOKEN
```

`OLLAMA_MODEL`, `DAILY_LIMIT`, `ALLOWED_ORIGINS`는 `wrangler.toml`의 `[vars]`에 있다. 하루 한도는 Durable Object `DailyQuota`가 한국 시간 0시 기준으로 센다.

## 확인

워커 시험 (인터넷에 나가지 않음):

```bash
node --test worker/test/
```

헬스체크는 `GET /health`이고 `{ "ok": true, "model": "bonsai-27b" }`를 돌려준다.

배포와 비밀값 주입은 이 저장소 작업 밖에서 한다.

## 주의

- `ALLOWED_ORIGINS`를 바꾸면 다시 배포한다.
- `.dev.vars`는 로컬 개발용이다. git에 커밋하지 않는다.
- 분당 제한과 하루 20번은 따로다. 분당 제한은 같은 IP가 짧게 몰아 보내는 요청을 먼저 막는다.
