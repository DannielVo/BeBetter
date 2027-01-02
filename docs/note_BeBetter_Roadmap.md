# BeBetter — Development Roadmap

> AI-Powered English Learning Platform

## 1. Document Information

| Thuộc tính               | Giá trị                                     |
| ------------------------ | ------------------------------------------- |
| Project                  | BeBetter                                    |
| Document                 | note_BeBetter_Roadmap.md                    |
| Document Version         | v1.0                                        |
| Status                   | Draft — chờ phê duyệt                       |
| Tài liệu tham chiếu      | `note_BeBetter_Overview.md` — Document v1.0 |
| Initial Product Version  | v1.0                                        |
| Minimum CV-ready Release | v1.1                                        |
| Target CV-ready Release  | v1.2                                        |
| Thời gian MVP            | 3–5 ngày dự kiến                            |

Roadmap quản lý thứ tự triển khai, milestone, feature branch, checklist và nghiệm thu. Phạm vi sản phẩm và Tech Stack lấy từ Overview; quy định làm việc chi tiết của Codex thuộc `AGENTS.md`. UI/UX tham chiếu `../../../UI/DESIGN.md` v1.1; giữ font Inter, logo BeBetter hiện có và semantic tokens trong `frontend/app/globals.css`, light theme cho MVP, responsive desktop/tablet/mobile và mục tiêu WCAG 2.2 AA.

## 2. Development Strategy

- Spec-first: xác định scope, API contract và tiêu chí nghiệm thu trước khi triển khai milestone.
- Phát triển theo từng feature, kiểm thử ngay trong milestone; không đợi đến cuối project.
- Ưu tiên luồng Discover → Understand → Collect → Review → Retain chạy với dữ liệu thật.
- Giữ nguyên Next.js/TypeScript/Tailwind CSS, FastAPI/Python, Clerk, Supabase/PostgreSQL/SQLAlchemy/Alembic, Gemini API, SM-2, Web Speech API, Pytest/Vitest, Netlify/Render và kiến trúc Decoupled Frontend–Backend + Modular Monolith.
- Chỉ mở rộng scope sau khi chức năng bắt buộc ổn định. Nếu thiếu thời gian, chuyển sang release v1.1 và vẫn thực hiện Phase 6.

## 3. Version Roadmap

| Product Version | Release                           | Phase | Mục tiêu                                     |
| --------------- | --------------------------------- | ----- | -------------------------------------------- |
| v1.0            | AI Vocabulary Collector           | 1–3   | Landing, Google OAuth modal, scan ảnh/text, xác nhận và quản lý từ  |
| v1.1            | Smart Learning System             | 4     | Flashcards, SM-2, review history, dashboard  |
| v1.2            | Interactive Reader                | 5–6   | Reader, TTS, public CV-ready demo            |
| v1.3            | Multi-source Learning             | 7     | URL/PDF, NLP và quản lý học tập nâng cao     |
| v2.0            | Personalized AI Learning Platform | 8     | Cá nhân hóa, speech, analytics, gamification |

Các version kế thừa chức năng trước đó. Phase 6 là release gate chung cho v1.1 hoặc v1.2; không bắt buộc phải hoàn thành Phase 5 nếu chọn release v1.1.

MVP v1.2 có đúng sáu trang chính và một Authentication Modal; phân bổ vào milestone hiện có:

| ID | Trang / thành phần | Route | Access | Milestone |
| --- | --- | --- | --- | --- |
| P01 | Landing Page | `/` | Public | 1.2 (v1.0) |
| P02 | Dashboard | `/dashboard` | Protected | 4.2 (v1.1) |
| P03 | AI Scanner | `/scan` | Protected | 3.2–3.3 (v1.0) |
| P04 | Vocabulary | `/vocabulary` | Protected | 3.1 (v1.0) |
| P05 | Daily Review | `/review` | Protected | 4.2 (v1.1) |
| P06 | Interactive Reader | `/reader` | Protected | 5.1–5.2 (v1.2) |
| M01 | Authentication Modal | Không có route riêng | Public | 2.2 (v1.0), dùng layout/CTA từ 1.2 |

M01 không phải trang. Không có trang Sign In/Sign Up riêng; technical routes, OAuth callbacks cần cho Clerk, framework error pages và infrastructure endpoints không tính vào sáu trang chính. v1.1 tối thiểu giữ P01–P05 và M01; P06 chỉ bắt buộc khi release v1.2.

## 4. Development Phases

### Phase 1 — Planning & Project Foundation (v1.0)

**Thời gian:** Ngày 1.  
**Dependency:** Không.  
**Branch:** `main`.

Phase 1 được thực hiện trực tiếp trên `main` nhằm thiết lập Stable Project Foundation trước khi bắt đầu feature development.

#### 1.1 — Specification & Technical Decisions

**Branch:** `main`.

- [ ] Review và đồng bộ `note_BeBetter_Overview.md`, `note_BeBetter_Roadmap.md` và `AGENTS.md`.
- [ ] Xác nhận Monorepo, Project Structure và Git Branch Strategy đã được phê duyệt.
- [ ] Chốt Pydantic, REST `/api/v1/`, OpenAPI/Swagger.
- [ ] Đối chiếu UI với `../../../UI/DESIGN.md` v1.1: sáu trang P01–P06, M01, hai shared layouts và header-only navigation; phác thảo database schema.
- [ ] Xác định ownership, vocabulary uniqueness và migration strategy trước Phase 2.
- [ ] Ghi nhận các Technical Decisions còn Proposed/TBD và thời điểm cần xác nhận.
- [ ] Chốt image persistence, Gemini model, input limits và scan limits trước Phase 3.
- [ ] Chốt CI/CD strategy trước Phase 6.

**Acceptance:** Documentation nhất quán; các quyết định ảnh hưởng đến milestone tiếp theo được xác nhận; các TBD còn lại có thời điểm giải quyết rõ ràng.

#### 1.2 — Project Initialization

**Branch:** `main`.  
**Dependency:** 1.1.

- [ ] Khởi tạo Next.js, TypeScript và Tailwind CSS trong `frontend/`.
- [ ] Khởi tạo FastAPI và Python environment trong `backend/`.
- [ ] Thiết lập Project Structure theo cấu trúc đã phê duyệt.
- [ ] Thiết lập environment variables, `.env.example`, `.gitignore`, development configuration và CORS.
- [ ] Tạo đúng hai shared layouts: Public Layout (Landing Page, Public Header, Footer, Authentication Modal) và Application Layout (năm trang protected, Application Header, Main Content, Account Dropdown); không tạo Authentication Layout riêng.
- [ ] Tạo sticky header-only navigation, không có persistent navigation sidebar: desktop horizontal navigation, tablet/mobile hamburger dropdown khi cần.
- [ ] Public Header: logo, Home, Features, How It Works, Sign In, Get Started; Features/How It Works là anchor trong Landing Page. Application Header: logo, Dashboard, AI Scanner, Vocabulary, Review, Reader và Clerk account dropdown (tích hợp tại 2.2).
- [ ] Triển khai Landing Page P01 (`/`): hero/Start Learning CTA, features, workflow, CTA cuối và footer; Sign In/Get Started/Start Learning dùng chung điểm mở M01, tích hợp authentication tại 2.2.
- [ ] Giữ Inter, logo và semantic tokens hiện có; kiểm tra responsive, keyboard/focus, menu Escape/focus restoration và mục tiêu WCAG 2.2 AA theo DESIGN.md.
- [ ] Tạo API health endpoint và frontend API client.
- [ ] Cấu hình Pytest và Vitest.
- [ ] Chạy initial tests, smoke tests và frontend build.
- [ ] Tạo README.md với hướng dẫn setup và local development.
- [ ] Review repository và xác nhận không chứa secrets hoặc generated files không cần thiết.

**Acceptance:** Frontend và Backend chạy local; frontend gọi được health endpoint; test setup hoạt động; frontend build thành công; documentation và configuration nhất quán. P01 và hai shared layouts có foundation responsive đúng DESIGN.md; header-only navigation và public CTA sẵn sàng tích hợp M01 tại 2.2. Nội dung trang protected được triển khai ở các milestone tương ứng.

**Phase 1 Completion Gate:**

- [ ] Milestone 1.1 và 1.2 được nghiệm thu.
- [ ] Toàn bộ Project Foundation được commit và push lên `main`.
- [ ] Working tree sạch.
- [ ] Tạo branch `development` từ `main`.
- [ ] Push `development` lên GitHub.

Sau Phase 1, tất cả feature branches được tạo từ `development` theo Git Branch Strategy đã phê duyệt.

### Phase 2 — Authentication & Database (v1.0)

**Thời gian:** Phần còn lại ngày 1. **Dependency:** Phase 1.

#### 2.1 — Database Foundation

Branch: `feat-database-foundation`. Feature hỗ trợ: AUTH-02, VOC-01–03, AI-05–06.

- [ ] Tạo Supabase project, kết nối PostgreSQL từ FastAPI qua SQLAlchemy.
- [ ] Thiết kế schema tối thiểu cho user identity, collection, vocabulary, Known Words và nội dung scan cần dùng lại; chốt uniqueness trước migration.
- [ ] Tạo Alembic migration, constraints và index cần thiết; kiểm tra connection pooling.
- [ ] Kiểm thử migration và truy vấn trên database test riêng (`BeBetter-Test`), gồm kiểm tra grants/RLS.

**Acceptance:** Migration chạy được trên database mới; dữ liệu có ownership rõ ràng; constraint chống trùng theo quy tắc đã duyệt; credentials chỉ ở backend; thu hồi quyền thừa của `anon`/`authenticated` trên Application DB (`a8e714b05899`).

#### 2.2 — Clerk Authentication

Branch: `feat-authentication`. Feature IDs: AUTH-01, AUTH-02, AUTH-03. Dependency: 2.1.

- [ ] Tích hợp Clerk chỉ bật Google OAuth cho cả user mới và user quay lại; không có email/password, đăng ký email riêng hoặc reset/recovery password; giữ profile cơ bản bằng Clerk.
- [ ] Triển khai M01 dùng chung từ Sign In/Get Started/Start Learning trên Landing Page, chỉ có “Continue with Google”; không tạo trang Sign In/Sign Up hoặc Authentication Layout riêng.
- [ ] Cho phép đóng modal trước authentication; quản lý focus/Escape/focus restoration; xử lý loading, cancellation, provider error/retry và ngăn yêu cầu lặp.
- [ ] Thành công redirect tới `/dashboard`; giữ technical OAuth callbacks cần cho Clerk, session persistence, Clerk account dropdown và sign out. Dashboard được triển khai đầy đủ tại 4.2; kiểm tra lại redirect end-to-end khi P02 sẵn sàng.
- [ ] Bảo vệ `/dashboard`, `/scan`, `/vocabulary`, `/review`, `/reader`; user chưa đăng nhập có lối vào an toàn qua Landing Page/M01; gửi Bearer JWT từ frontend đến FastAPI.
- [ ] Verify JWT (signature, issuer, expiry và claims phù hợp cấu hình Clerk); lấy user identity từ token.
- [ ] Khởi tạo collection mặc định khi cần; kiểm tra ownership cho API dữ liệu cá nhân.
- [ ] Test Google OAuth lần đầu/user quay lại, đóng modal/hủy OAuth, lỗi/retry, redirect, session persistence và sign out; test JWT thiếu/sai/hết hạn và truy cập chéo giữa hai user; kiểm tra lại protected routes khi từng trang được triển khai.

**Acceptance:** User mới và user quay lại dùng chung Google OAuth modal thành công; đóng/hủy/lỗi không tạo trạng thái đăng nhập giả và có thể thử lại; redirect `/dashboard`, session persistence, sign out và protected-route access control hoạt động. API xác minh JWT, từ chối token không hợp lệ; hai user không thể đọc/ghi dữ liệu của nhau. Kiểm tra redirect với P02 hoàn chỉnh tại 4.2 và regression tại 6.1. Không dùng Supabase Auth.

### Phase 3 — AI Vocabulary Collector (v1.0)

**Thời gian:** Ngày 2. **Dependency:** Phase 2.

#### 3.1 — Vocabulary & Known Words

Branch: `feat-vocabulary-management`. Feature IDs: VOC-01, VOC-02, VOC-03.

- [ ] API và UI Vocabulary P04 (`/vocabulary`) trong Application Layout: collection mặc định, thêm từ thủ công, xem/tìm kiếm/lọc/sửa/xóa.
- [ ] Quản lý Known Words; chuẩn hóa khóa từ và xử lý duplicate theo quy tắc đã chốt.
- [ ] Kiểm tra ownership, dữ liệu không hợp lệ và lưu trùng đồng thời.

**Acceptance:** CRUD và Known Words hoạt động với database thật; từ của user khác không xuất hiện; duplicate bị xử lý nhất quán.

#### 3.2 — AI Extraction Pipeline

Branch: `feat-ai-extraction`. Feature IDs: AI-01, AI-02, AI-03, AI-04, AI-05. Dependency: 3.1.

- [ ] Xác nhận model Gemini, chính sách lưu ảnh, input limits và rate limit trước khi tích hợp.
- [ ] AI Scanner P03 (`/scan`) trong Application Layout: upload ảnh/nhập text; kiểm tra loại, nội dung, kích thước; thông báo dữ liệu gửi dịch vụ AI ngoài.
- [ ] Gọi Gemini từ backend; nhận extracted_text và vocabulary (word, lemma, part_of_speech, meaning_vi, example_sentence).
- [ ] Validate structured output; chuẩn hóa, lọc trùng với vocabulary/Known Words của user mà không gửi toàn bộ collection lên Gemini.
- [ ] Xử lý timeout, quota, output lỗi, kết quả rỗng và retry có giới hạn; UI loading/error.
- [ ] Pytest mock Gemini và kiểm tra một lần scan thật trong smoke test.

**Acceptance:** Scan ảnh và text thật trả về ứng viên hợp lệ; từ đã lưu/đã biết được lọc; lỗi được hiển thị rõ; chưa tự động lưu ứng viên.

#### 3.3 — Human-in-the-loop Confirmation

Branch: `feat-vocabulary-confirmation`. Feature ID: AI-06. Dependency: 3.2.

- [ ] UI chọn, sửa, bỏ qua hoặc đánh dấu đã biết trong P03 (`/scan`), không tạo trang riêng cho từng bước; Vitest cho candidate selection.
- [ ] Backend validate lại dữ liệu, ownership và duplicate trước khi lưu từ đã xác nhận; lưu Known Words đúng hành động.
- [ ] Giữ nội dung scan cần cho Reader; chuẩn bị dữ liệu khởi tạo review khi Phase 4 bổ sung SRS.
- [ ] Test confirm/save, request lặp, lỗi database và trường hợp bỏ qua không đồng nghĩa đã biết.

**Acceptance:** Luồng login → scan → confirm → collection chạy end-to-end; reload vẫn thấy dữ liệu; không lưu từ bị bỏ qua hoặc chưa xác nhận.

**Gate v1.0:** AUTH-01–03, AI-01–06, VOC-01–03, Landing Page P01 và M01 đạt nghiệm thu; tests liên quan pass. Đây là milestone chức năng, chưa phải CV-ready release.

### Phase 4 — Smart Learning System (v1.1)

**Thời gian:** Ngày 3. **Dependency:** Gate v1.0.

#### 4.1 — SM-2 & Review Backend

Branch: `feat-spaced-repetition`. Feature IDs: SRS-02, SRS-03, SRS-04.

- [ ] Chốt rating mapping Again/Hard/Good/Easy sang SM-2, timezone, trạng thái học, lịch ôn lại và cách triển khai SM-2 bằng Python.
- [ ] Migration cho review state/history; khởi tạo trạng thái cho từ cũ và mới, kể cả từ thêm thủ công.
- [ ] Implement SM-2, due queue, review history; cập nhật repetition count, ease factor, interval và next review trong cùng transaction với history.
- [ ] Test rating, ngày đến hạn, timezone, review lặp/đồng thời và rollback; không cần background job cho due queue.

**Acceptance:** Kết quả SM-2 khớp test cases theo quy tắc đã duyệt; due queue đúng; không tạo lịch/history sai khi request lặp; user isolation được giữ.

#### 4.2 — Flashcards & Learning Dashboard

Branch: `feat-learning-dashboard`. Feature IDs: SRS-01, ANA-01; tích hợp SRS-03–04. Dependency: 4.1.

- [ ] Daily Review P05 (`/review`) trong Application Layout: flashcard front/back, reveal answer, bốn mức đánh giá, daily review và empty state.
- [ ] Dashboard P02 (`/dashboard`) trong Application Layout: review history, trạng thái học và tổng số từ/từ đến hạn; kiểm tra redirect sau Google OAuth từ M01 tới P02.
- [ ] Cập nhật UI từ kết quả backend; xử lý loading/error và tránh gửi rating nhiều lần.
- [ ] Vitest cho flashcard rating và trạng thái UI; smoke test toàn bộ vòng lặp học.

**Acceptance:** Review thật cập nhật lịch, history và dashboard; dữ liệu còn sau reload; không dùng dữ liệu giả cho thống kê.

**Gate v1.1:** SRS-01–04, ANA-01 và toàn bộ v1.0 đạt nghiệm thu. Nếu không đủ thời gian cho Reader, chuyển trực tiếp Phase 6 để release v1.1.

### Phase 5 — Interactive Reader (v1.2)

**Thời gian:** Ngày 4. **Dependency:** Gate v1.1.

#### 5.1 — Reading View & Quick Save

Branch: `feat-interactive-reader`. Feature IDs: READ-01, READ-02.

- [ ] Interactive Reader P06 (`/reader`) trong Application Layout: hiển thị nội dung scan, highlight từ được đề xuất; click xem nghĩa đã trích xuất.
- [ ] Quick save có xác nhận, dùng lại API vocabulary, ownership và deduplication.
- [ ] Kiểm thử từ lặp, từ đã lưu, nội dung rỗng và lỗi lưu.

**Acceptance:** Đọc được văn bản scan thật; tra nghĩa ứng viên và lưu nhanh hoạt động, không tạo duplicate. Tra mọi từ ngoài danh sách chưa bắt buộc.

#### 5.2 — Text-to-Speech

Branch: `feat-text-to-speech`. Feature ID: READ-03. Dependency: 5.1.

- [ ] Web Speech API đọc từ và đoạn văn; play/pause/resume, điều chỉnh tốc độ.
- [ ] Xử lý browser không hỗ trợ, thiếu voice, lỗi phát và dừng audio khi rời trang.
- [ ] Manual smoke test trên trình duyệt mục tiêu; test UI controls khi có thể.

**Acceptance:** TTS hoạt động trên trình duyệt hỗ trợ; có thông báo/fallback UI khi không hỗ trợ. Highlight câu đang đọc thuộc v1.3.

**Gate v1.2 chức năng:** READ-01–03 và toàn bộ v1.1 đạt nghiệm thu; đủ P01–P06 và M01 theo mục 3, đúng hai shared layouts và header-only navigation; chuyển Phase 6. URL extraction chỉ là stretch goal sau khi release gate chính ổn định, không đổi phạm vi chính thức v1.3.

### Phase 6 — Final Testing, Deployment & Release

**Thời gian:** Ngày 5 hoặc sớm hơn khi chọn v1.1. **Dependency:** Gate v1.1 (tối thiểu) hoặc Gate v1.2 chức năng.

#### 6.1 — Regression & Security Review

Branch: `fix-release-hardening`.

- [ ] Chạy toàn bộ Pytest, Vitest và frontend production build; sửa lỗi blocking.
- [ ] Kiểm tra auth, ownership, duplicate, AI errors, review transaction, input/rate limits, secrets, CORS và privacy.
- [ ] Regression auth: Google OAuth lần đầu/user quay lại, đóng modal, hủy/lỗi/retry, redirect Dashboard, session persistence, sign out; protected routes, backend JWT verification và cross-user isolation.
- [ ] Smoke test P01–P05 và M01 (thêm P06/Reader/TTS nếu release v1.2): responsive desktop/tablet/mobile, loading/error/empty states, header-only navigation và đúng hai shared layouts; không có trang authentication riêng.
- [ ] Kiểm tra mục tiêu WCAG 2.2 AA: keyboard/focus, modal/menu Escape và focus restoration, contrast và reflow; ghi rõ kết quả thực tế và giới hạn kiểm tra.

**Acceptance:** Tests và build pass; không còn lỗi blocking, lỗ hổng ownership hoặc secret exposure đã biết.

#### 6.2 — Public Deployment & Documentation

Branch: `deploy-production`. Dependency: 6.1.

- [ ] Kiểm tra quota/điều khoản free tier; cấu hình Clerk production, Supabase, Gemini, Render và Vercel.
- [ ] Chạy Alembic migration trên môi trường deploy; cấu hình HTTPS, allowed origins và environment variables.
- [ ] Deploy FastAPI lên Render, Next.js lên Vercel; kiểm tra Landing → M01 → Google OAuth → Dashboard và luồng học thật trên URL public; kiểm tra user mới/user quay lại, hủy/lỗi, session, sign out và protected routes.
- [ ] README: giới thiệu, features đã làm, stack, architecture, setup, env names, test commands, demo link và limitations.
- [ ] Chuẩn bị ảnh/video demo nếu có thời gian; ghi nhận kết quả test thực tế; cập nhật tiến độ và tag đúng version release.

**Acceptance:** Public demo hoạt động với tài khoản mới; README đủ để chạy project; release checklist mục 8 đạt. Nếu deployment lỗi thì chưa đánh dấu CV-ready.

### Phase 7 — Multi-source Learning (v1.3)

**Thời gian:** Sau MVP, chưa ước lượng. **Dependency:** Release v1.2; nếu đã release v1.1 thì hoàn thành Reader trước.

| Milestone           | Branch đề xuất              | Feature IDs               | Checklist / Acceptance                                                                                                    |
| ------------------- | --------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 7.1 — URL & PDF     | `feat-multi-source`         | SRC-01, SRC-02            | [ ] Trích xuất URL/PDF, lịch sử bài đọc; kiểm soát SSRF, redirects, timeout, kích thước; tái sử dụng pipeline xác nhận từ |
| 7.2 — Advanced NLP  | `feat-advanced-nlp`         | AI-07                     | [ ] NLP, OCR fallback, CEFR, idioms, collocations, phrasal verbs; kiểm thử kết quả theo bộ mẫu                            |
| 7.3 — Collections   | `feat-advanced-collections` | VOC-04                    | [ ] Nhiều collections, tags, CSV import/export; giữ ownership và chống trùng                                              |
| 7.4 — Reader & Auth | `feat-reader-enhancements`  | READ-04, READ-05, AUTH-04 | [ ] Highlight câu nếu browser hỗ trợ, dịch câu/đoạn, social login bổ sung; kiểm thử fallback                              |

**Gate v1.3:** Tất cả Feature IDs của version đạt nghiệm thu; regression và deployment pass. Chi tiết kỹ thuật cần xác định trước từng milestone.

### Phase 8 — Personalized AI Learning Platform (v2.0)

**Thời gian:** Dài hạn, chưa ước lượng. **Dependency:** Release v1.3.

| Milestone                      | Branch đề xuất            | Feature IDs     | Checklist / Acceptance                                                                                       |
| ------------------------------ | ------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------ |
| 8.1 — Adaptive Learning        | `feat-adaptive-learning`  | SRS-05, AI-08   | [ ] FSRS, adaptive learning, nhắc ôn, đề xuất và AI quizzes; xác định migration từ SM-2, không mất lịch sử   |
| 8.2 — Speech Learning          | `feat-speech-learning`    | SPEECH-01       | [ ] Shadowing, STT, đánh giá phát âm; kiểm thử độ phù hợp và giới hạn thiết bị                               |
| 8.3 — Analytics & Gamification | `feat-learning-analytics` | ANA-02, GAME-01 | [ ] Heatmap, streak, goals, retention analytics, XP, level, achievements; số liệu có nguồn từ hoạt động thật |
| 8.4 — Offline Learning         | `feat-offline-learning`   | APP-01          | [ ] PWA, offline learning; xác định sync/conflict và bảo vệ dữ liệu cá nhân                                  |

**Gate v2.0:** Scope chi tiết và tiêu chí đo lường được duyệt trước implementation; toàn bộ feature và regression đạt nghiệm thu. Không đưa vào timeline MVP.

## 5. Git Branch Strategy

Đề xuất dùng `main` làm nhánh ổn định; mỗi milestone có branch riêng như mục 4. Tạo branch từ `main` đã cập nhật, triển khai đúng scope, test, review diff rồi merge sau khi nghiệm thu. Không cần thêm `develop` cho demo ngắn hạn. Dùng commit có ý nghĩa (`feat:`, `fix:`, `test:`, `docs:`, `chore:`); tag release `v1.0`, `v1.1`, `v1.2`, `v1.3`, `v2.0` khi thực sự đạt gate tương ứng. Tag CV-ready chỉ sau Phase 6. Quyền commit/merge và quy trình Codex chi tiết sẽ quy định trong `AGENTS.md`.

## 6. Progress Tracking

Status: `Not Started` → `In Progress` → `In Review` → `Done`; `Blocked` nếu có phụ thuộc chưa giải quyết. Chỉ tick task khi đã thực hiện; chỉ đánh dấu Done khi acceptance pass. Không suy diễn tiến độ từ việc đã viết tài liệu.

| Milestone | Status      | Evidence / Blocker |
| --------- | ----------- | ------------------ |
| 1.1       | Not Started | —                  |
| 1.2       | Not Started | —                  |
| 2.1       | In Review   | Schema, migrations (`c31f07a4d2b8` + `a8e714b05899` trên `BeBetter-Test`), pooling và Test DB integration pass; đang chờ owner chạy `a8e714b05899` trên `BeBetter` Application DB |
| 2.2       | In Review   | Clerk Google OAuth, JWT verification (`POST`/`GET /api/v1/auth/me`), `UserSyncGate` và E2E pass; dữ liệu học tập `localStorage` chưa tách theo user (hoãn sang Phase 3–4); chờ nghiệm thu cuối sau khi chạy migration `a8e714b05899` trên App DB |
| 3.1       | Not Started | —                  |
| 3.2       | Not Started | —                  |
| 3.3       | Not Started | —                  |
| 4.1       | Not Started | —                  |
| 4.2       | Not Started | —                  |
| 5.1       | Not Started | —                  |
| 5.2       | Not Started | —                  |
| 6.1       | Not Started | —                  |
| 6.2       | Not Started | —                  |
| 7.1–7.4   | Not Started | Sau MVP            |
| 8.1–8.4   | Not Started | Sau MVP            |

**MVP progress:** 0/13 milestone Done theo kế hoạch v1.2; chưa có evidence implementation. Nếu chọn v1.1, mẫu số là 11 milestone (bỏ Phase 5). Tiến độ theo số milestone, không phải tỷ lệ thời gian hay effort.

Sau mỗi milestone, cập nhật status, commit/PR, test command và kết quả, lỗi còn tồn tại, milestone tiếp theo. Nếu scope thay đổi, cập nhật cả Overview và Roadmap trước khi triển khai.

## 7. Acceptance Criteria chung

- Đúng Feature IDs, version và scope; không tự ý thêm công nghệ hoặc feature.
- API contract, migration và UI liên quan nhất quán; business logic nằm ở FastAPI.
- Unit/integration tests phù hợp và smoke test luồng thật; ghi rõ test chưa chạy hoặc thất bại. Với UI/auth, kiểm tra trang thuộc milestone theo mục 3, M01 dùng chung, hai shared layouts, header-only navigation, responsive/accessibility và bộ authentication acceptance tại 2.2/6.1 khi áp dụng.
- Auth, ownership, validation và error handling không bị bỏ qua để chạy theo timeline.
- Review diff và tài liệu liên quan; không còn blocker trước merge/release. Không công bố số liệu CV chưa đo.

## 8. CV-ready Release Checklist

### Bắt buộc — v1.1 hoặc v1.2

- [ ] Gate v1.0 và v1.1 đạt nghiệm thu.
- [ ] Chỉ Google OAuth qua Clerk: user mới/user quay lại dùng chung M01; đóng/hủy/lỗi/retry, redirect Dashboard, session persistence và sign out được kiểm tra.
- [ ] Protected routes, backend JWT verification và dữ liệu riêng từng user được kiểm tra, gồm cross-user read/write denial.
- [ ] Landing Page P01, Dashboard P02, AI Scanner P03, Vocabulary P04, Daily Review P05 và M01 hoạt động; Sign In/Get Started/Start Learning mở cùng modal, không có trang Sign In/Sign Up riêng.
- [ ] Đúng hai shared layouts Public/Application, sticky header-only navigation, desktop horizontal/tablet-mobile hamburger khi cần và Clerk account dropdown; responsive và mục tiêu WCAG 2.2 AA có kết quả kiểm tra thực tế.
- [ ] Scan ảnh/text thật, lọc trùng, xác nhận, lưu và CRUD vocabulary.
- [ ] Flashcards, SM-2, due queue, history và dashboard hoạt động với dữ liệu thật.
- [ ] Pytest/Vitest, production build và smoke test public pass.
- [ ] Vercel/Render public URL hoạt động, HTTPS, secrets và CORS đúng cấu hình.
- [ ] README, demo link, limitations và release tag đúng phiên bản.

### Bổ sung nếu release v1.2

- [ ] Đủ đúng sáu trang P01–P06 và một M01 theo mục 3; technical callbacks/error/infrastructure routes không tính vào số trang.
- [ ] Reading View P06 (`/reader`), highlight ứng viên, tra nghĩa và quick save.
- [ ] TTS từ/đoạn, play/pause/resume/speed và unsupported-browser handling.

### Stretch goal (không chặn release)

- [ ] URL extraction nếu còn thời gian và đáp ứng kiểm soát SSRF; chỉ công bố khi đã triển khai/test thật.
- [ ] Video demo ngắn hoặc screenshots cho portfolio/CV.

## 9. Dependencies & Risks

| Vấn đề                                                          | Xử lý / thời điểm xác nhận                                                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Monorepo, Pydantic, REST/OpenAPI                                | Proposed; chốt tại 1.1                                                                                        |
| Vocabulary uniqueness, schema                                   | TBD; chốt trước 2.1                                                                                           |
| Gemini model, lưu ảnh, scan limit 10/user/ngày, ảnh tối đa 5 MB | Model TBD; các giới hạn và không lưu ảnh gốc là Proposed, chốt trước 3.2                                      |
| SM-2 implementation, rating mapping, timezone                   | Chốt trước 4.1; không tự chọn mapping chưa duyệt                                                              |
| GitHub Actions                                                  | Proposed; chốt trước 6.2, manual test/build vẫn bắt buộc                                                      |
| Free-tier quota, cold start, database connection                | Kiểm tra trước deploy; giới hạn request, pooling và loading/error states; $0/tháng là mục tiêu, không đảm bảo |
| AI/OCR sai, output lỗi                                          | Schema validation, retry giới hạn, human confirmation                                                         |
| Browser TTS khác nhau                                           | Kiểm tra khả năng hỗ trợ, fallback UI                                                                         |
| Timeline 3–5 ngày                                               | Ưu tiên v1.1 ổn định, giữ Phase 6; hoãn Reader/URL/PDF nếu cần                                                |

**Ghi chú:** Phase, milestone, branch và phân bổ ngày là kế hoạch đề xuất; không phải tiến độ thực tế. Các quyết định Proposed/TBD từ Overview vẫn cần xác nhận trước phần triển khai tương ứng.
