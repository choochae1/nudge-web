# Nudge 웹앱 (Vercel)

금융 초보자용 실시간 뉴스 앱. Claude 앱 없이 브라우저/홈 화면 앱으로 동작해요.

🔗 **https://nudge-web-henna.vercel.app**

## 구조

```
public/            화면 (index.html, app.js, manifest, 아이콘, 서비스워커)
api/news.js        Google 뉴스 RSS → Claude 요약·분류 → 관련 종목 등락률(Yahoo)
api/market.js      시장 지표 9개 (Yahoo Finance) + 공포탐욕지수(CNN, 막히면 Claude 웹검색)
api/explain.js     용어 쉬운 설명 (입력 40자 제한)
api/impact.js      뉴스 호재·악재 해석 (입력 길이 제한)
lib/               공용 코드 (Claude 호출, RSS, Yahoo)
dev.mjs            로컬 확인용 서버 (키 없으면 Claude 응답을 가짜로)
```

뉴스는 10분, 지표는 5분 동안 Vercel CDN 에 캐시돼요. 그 시간 안에 여러 명이 열어도 Claude 는 한 번만 불려요.

## 배포 (처음 한 번)

1. **(선택) Anthropic API 키** — 없으면 AI 요약 없이 무료 모드로 돌아가요: <https://platform.claude.com> → API Keys 에서 만들기 (결제 수단 등록 필요)
2. **GitHub**: 새 저장소를 만들고 이 `nudge-web` 폴더를 올리기
3. **Vercel**: <https://vercel.com> → Add New → Project → 그 저장소 Import
   - Framework Preset: **Other**, Root Directory: 저장소 루트(= nudge-web)
   - Environment Variables 에 `ANTHROPIC_API_KEY` = 1번의 키
   - (선택) `NUDGE_MODEL` = 쓸 모델. 기본값 `claude-haiku-5-5` (저렴)
4. Deploy → 나온 주소(`https://xxx.vercel.app`)를 휴대폰에서 열기

## 홈 화면에 추가

- **iPhone (Safari)**: 공유 버튼 → "홈 화면에 추가"
- **Android (Chrome)**: ⋮ 메뉴 → "홈 화면에 추가" 또는 "앱 설치"

아이콘을 누르면 주소창 없이 전체 화면 앱처럼 열려요.

## 로컬에서 보기

```bash
npm install
npm run dev          # http://localhost:3000
```

`ANTHROPIC_API_KEY` 를 환경변수로 주면 실제 Claude 로, 없으면 가짜 요약으로 떠요.

## 참고

- Google 뉴스 RSS 는 개인적·비상업적 용도로만 쓸 수 있어요.
- 등락률은 Yahoo Finance 비공식 데이터라 가끔 막히거나 늦을 수 있어요.
- API 주소는 누구나 부를 수 있으니, 주소를 널리 공개하면 Claude 비용이 늘 수 있어요.
