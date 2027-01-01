# 미노키 (MinoKey)

취향대로 꾸미고, 마음껏 두드려요.

기계식 키보드 8대를 골라 타건하고, 키캡을 바꾼 뒤 나만의 조합을 보관하는 웹앱입니다.

## 개발 환경
Node 22.12 이상에서 `npm ci` 후 `npm run dev`로 시작한다. `npm run build`는 타입 검사 후 정적 배포용 dist를 만든다. 브라우저 저장소에만 조합을 저장한다. 실제 제품의 외형을 참고한 시뮬레이션이며 소리는 전부 Web Audio 합성음이다. 키캡 트레이는 기획 단계에서 제작한 시안을 사용한다.

## 점검
`python3 -m http.server 3000 --directory dist` 실행 후 Python Playwright와 /usr/bin/chromium이 있는 환경에서 아래 명령을 사용한다.

- `python tests/smoke.py`는 화면과 저장 흐름을 점검한다. 캡처는 /tmp에 둔다.
- `python tests/smoke.py gpu`는 소프트웨어 WebGL에서도 Three.js 경로를 요청한다.
- `python tests/keyboard.py`는 숫자 키로 모델을 연 뒤 동시 입력, 메뉴 이동, 글 입력과 키캡 교체를 확인한다.
- `python tests/mobile.py`는 모바일 확대 영역 이동, 터치 입력, 키캡 교체와 확대 설정 유지를 확인한다.
- `python tests/desks.py`는 세 배경과 선택 유지, 키캡 교체 및 3D 보기 연동을 확인한다.
- `python tests/orbit.py`는 3D 보기에서 마우스·터치·방향키 회전과 닫은 후 타건을 확인한다. 3D 보기는 WebGL 2를 사용하며 밑면과 포트는 공통 디자인이다.
- `python tests/aula.py`는 독거미 F75 노브와 F99 숫자패드, 모바일 확대 및 키 배치를 확인한다.
- `python tests/models.py`는 소프트웨어 렌더링 모드에서 모델별 터치와 동시 입력을 확인한다.
- `python tests/frames.py`는 1400×900 창에서 100프레임씩 requestAnimationFrame 간격, 합성 이벤트 처리 시간과 다음 콜백까지의 시간을 측정한다. normal은 매 3프레임, stress는 매 프레임 A·S·D를 함께 누르거나 뗀다. 소리 출력 지연이나 실제 화면 표시 시각 측정은 포함하지 않는다.

첫 화면은 정적 캔버스 미리보기를 쓰고 상세 화면에서 하드웨어 가속 가능 시 Three.js를 불러온다. 소프트웨어 환경에서는 키별 캔버스로 그린다. 해시 경로 #/keyboard/5는 독거미 F87 Pro, #/keyboard/6과 #/keyboard/7은 각각 F75와 F99다.
