# BeBetter — Project Overview

> AI-Powered English Learning Platform

## 1. Document Information

| Thuộc tính        | Giá trị                          |
| ----------------- | -------------------------------- |
| Project           | BeBetter                         |
| Document          | note_BeBetter_Overview.md        |
| Document Version  | v1.0 (Phiên bản của tài liệu này) |
| Status            | Draft — chờ phê duyệt            |
| Mục tiêu release  | MVP v1.2 (CV-ready demo)         |
| Thời gian dự kiến | 3–5 ngày                         |

Tài liệu này mô tả sản phẩm, phạm vi chức năng và kiến trúc tổng thể. Kế hoạch triển khai và tiến độ được quản lý riêng trong `note_BeBetter_Roadmap.md`; quy định làm việc của Codex nằm trong `AGENTS.md`. Các quyết định UI/UX đã duyệt tham chiếu `../../../UI/DESIGN.md` v1.1; semantic color tokens và font tokens lấy từ `frontend/app/globals.css`.

## 2. Project Overview

BeBetter là ứng dụng web học tiếng Anh cá nhân hóa, giúp người dùng biến nội dung tiếng Anh gặp trong cuộc sống thành tài liệu học tập.

Thay vì nhập thủ công từng từ, người dùng có thể upload hình ảnh hoặc nhập văn bản. Gemini API trích xuất nội dung, đề xuất từ vựng theo ngữ cảnh, nghĩa tiếng Việt, từ loại và câu ví dụ. Backend so sánh với dữ liệu cá nhân để loại bỏ từ đã lưu hoặc đã đánh dấu là biết. Người dùng xác nhận, chỉnh sửa hoặc bỏ qua các đề xuất trước khi lưu vào collection.

Hệ thống sử dụng Spaced Repetition (SM-2) để lên lịch ôn tập và theo dõi tiến độ ghi nhớ. Interactive Reader, lấy cảm hứng từ TapListen, hỗ trợ đọc, tra nghĩa và nghe nội dung. Nguồn URL và PDF được bổ sung ở phiên bản sau.

## 3. Project Objectives

- Giảm thao tác thủ công khi thu thập và quản lý từ vựng.
- Học từ trong ngữ cảnh thực tế, kết hợp đọc, nghe và ôn tập.
- Cá nhân hóa lịch ôn tập dựa trên kết quả ghi nhớ của từng người dùng.
- Xây dựng một ứng dụng full-stack có AI pipeline, REST API, authentication, database và automated tests.
- Hoàn thành bản demo public có thể trải nghiệm và đưa vào CV trong 3–5 ngày, ưu tiên chức năng cốt lõi thay vì số lượng tính năng.

## 4. Core Learning Workflow

**Discover → Understand → Collect → Review → Retain**

```mermaid
flowchart TD
    A[Discover: Image / Text / URL] --> B[Understand: Extract and explain vocabulary]
    B --> C[Compare with personal vocabulary]
    C --> D[Collect: User confirms or edits]
    D --> E[Review: Flashcards and SM-2]
    E --> F[Retain: Track progress]
    F --> E
```

URL thuộc phạm vi v1.3. Từ chưa có trong collection chỉ là ứng viên từ mới, không đồng nghĩa người dùng chưa biết từ đó.

## 5. Functional Requirements

Các Feature ID dưới đây là định danh ổn định để tham chiếu trong Roadmap và quá trình triển khai. Đây là danh sách dự kiến, không phải chức năng đã hoàn thành.

| ID        | Chức năng                                                             | Version |
| --------- | --------------------------------------------------------------------- | ------- |
| AUTH-01   | Đăng ký/đăng nhập chỉ bằng Google OAuth qua Clerk, dùng chung Authentication Modal                  | v1.0    |
| AUTH-02   | Session, JWT verification, protected routes và user isolation         | v1.0    |
| AUTH-03   | Quản lý hồ sơ cơ bản bằng Clerk                                       | v1.0    |
| AUTH-04   | Social login bổ sung                                                  | v1.3    |
| AI-01     | Upload ảnh và nhập văn bản                                            | v1.0    |
| AI-02     | Trích xuất văn bản và đề xuất từ vựng bằng Gemini                     | v1.0    |
| AI-03     | Nghĩa tiếng Việt, từ loại, lemma và câu ví dụ theo ngữ cảnh           | v1.0    |
| AI-04     | Structured output và schema validation                                | v1.0    |
| AI-05     | Chuẩn hóa, so sánh dữ liệu cá nhân và loại bỏ trùng lặp               | v1.0    |
| AI-06     | Xác nhận, chỉnh sửa, bỏ qua hoặc đánh dấu đã biết trước khi lưu       | v1.0    |
| VOC-01    | Collection mặc định và thêm từ thủ công                               | v1.0    |
| VOC-02    | Xem, tìm kiếm, lọc, chỉnh sửa và xóa từ                               | v1.0    |
| VOC-03    | Quản lý danh sách Known Words                                         | v1.0    |
| SRS-01    | Flashcards và đánh giá Again / Hard / Good / Easy                     | v1.1    |
| SRS-02    | SM-2 và tính thời điểm ôn tập tiếp theo                               | v1.1    |
| SRS-03    | Daily Review Queue và review history                                  | v1.1    |
| SRS-04    | Trạng thái học của từng từ                                            | v1.1    |
| ANA-01    | Dashboard: tổng số từ, từ đến hạn, trạng thái học                     | v1.1    |
| READ-01   | Reading View từ nội dung đã trích xuất                                | v1.2    |
| READ-02   | Highlight từ đề xuất, click xem nghĩa và lưu nhanh                    | v1.2    |
| READ-03   | TTS cho từ và đoạn văn; play, pause, resume, tốc độ đọc               | v1.2    |
| READ-04   | Highlight câu đang đọc (nếu trình duyệt hỗ trợ)                       | v1.3    |
| SRC-01    | Trích xuất nội dung từ URL bài viết                                   | v1.3    |
| SRC-02    | Trích xuất nội dung PDF và lịch sử bài đọc                            | v1.3    |
| AI-07     | NLP nâng cao, OCR fallback, CEFR, idioms, collocations, phrasal verbs | v1.3    |
| VOC-04    | Nhiều collections, tags, import/export CSV                            | v1.3    |
| READ-05   | Dịch câu hoặc đoạn văn                                                | v1.3    |
| SRS-05    | FSRS, adaptive learning và nhắc ôn tập                                | v2.0    |
| AI-08     | Đề xuất học cá nhân hóa và AI-generated quizzes                       | v2.0    |
| SPEECH-01 | Shadowing, Speech-to-Text và đánh giá phát âm                         | v2.0    |
| ANA-02    | Heatmap, streak, learning goals, retention analytics                  | v2.0    |
| GAME-01   | XP, level và achievements                                             | v2.0    |
| APP-01    | PWA và offline learning                                               | v2.0    |

## 6. Product Version Specification

| Version                                  | Mục tiêu                         | Phạm vi                                           |
| ---------------------------------------- | -------------------------------- | ------------------------------------------------- |
| v1.0 — AI Vocabulary Collector           | Thu thập từ vựng tự động         | AUTH-01–03, AI-01–06, VOC-01–03; Landing Page và Authentication Modal |
| v1.1 — Smart Learning System             | Hoàn thiện vòng lặp học tập      | SRS-01–04, ANA-01                                 |
| v1.2 — Interactive Reader                | Đọc, nghe và hoàn thiện demo     | READ-01–03, kiểm thử, deployment, README          |
| v1.3 — Multi-source Learning             | Mở rộng nguồn và quản lý học tập | AUTH-04, READ-04–05, SRC-01–02, AI-07, VOC-04     |
| v2.0 — Personalized AI Learning Platform | Cá nhân hóa nâng cao             | SRS-05, AI-08, SPEECH-01, ANA-02, GAME-01, APP-01 |

Mỗi version kế thừa chức năng của các version trước. v1.1 là phương án release tối thiểu nếu không đủ thời gian hoàn thành v1.2.

## 7. CV-ready MVP Scope

**Must-have:** Landing Page, Authentication Modal dùng chung chỉ có Google OAuth qua Clerk, dữ liệu riêng từng user; scan ảnh/text bằng Gemini; validate và lọc từ trùng; xác nhận và lưu từ; quản lý vocabulary; flashcards, SM-2, daily review và dashboard cơ bản; kiểm thử các luồng quan trọng; public deployment và README.

**Target v1.2:** Interactive Reader, tra nghĩa từ đề xuất, lưu nhanh và TTS. Nếu còn thời gian, có thể xem xét URL extraction như stretch goal sau khi các chức năng chính ổn định.

**Out of scope:** PDF, NLP nâng cao, FSRS, đánh giá phát âm, gamification, microservices, vector database và RAG.

MVP v1.2 có đúng sáu trang chính và một Authentication Modal dùng chung; các route dưới đây đã được phê duyệt:

| ID  | Trang / thành phần   | Route         | Access    |
| --- | -------------------- | ------------- | --------- |
| P01 | Landing Page         | `/`           | Public    |
| P02 | Dashboard            | `/dashboard`  | Protected |
| P03 | AI Scanner           | `/scan`       | Protected |
| P04 | Vocabulary           | `/vocabulary` | Protected |
| P05 | Daily Review         | `/review`     | Protected |
| P06 | Interactive Reader   | `/reader`     | Protected |
| M01 | Authentication Modal | Không có route riêng | Public |

M01 là overlay, không phải trang. Không tạo trang Sign In/Sign Up riêng. Technical routes, OAuth callbacks cần cho Clerk, framework error pages và infrastructure endpoints không tính vào sáu trang chính. Landing Page và M01 thuộc v1.0; Dashboard và Daily Review thuộc v1.1; Interactive Reader thuộc v1.2.

Navigation chỉ dùng sticky header, không có persistent navigation sidebar. Desktop dùng horizontal navigation; tablet/mobile dùng hamburger dropdown khi cần. Public Header gồm logo BeBetter, Home, Features, How It Works, Sign In và Get Started; Features và How It Works là anchor trong Landing Page. Application Header gồm logo, Dashboard, AI Scanner, Vocabulary, Review, Reader và account dropdown của Clerk.

Có đúng hai shared layouts: **Public Layout** gồm Landing Page, Public Header, Footer và Authentication Modal; **Application Layout** gồm năm trang protected, Application Header, Main Content và Account Dropdown. Không có Authentication Layout riêng.

Giữ định hướng Modern Learning Platform, light theme cho MVP, font Inter, logo BeBetter hiện có và semantic color tokens trong `frontend/app/globals.css`. Hỗ trợ desktop/tablet/mobile và đặt mục tiêu WCAG 2.2 AA; chi tiết visual và interaction tham chiếu `../../../UI/DESIGN.md` v1.1.

Nghiệm thu UI MVP v1.2 phải bao phủ đủ P01–P06 và M01, hai shared layouts, header-only navigation responsive, cùng các trạng thái authentication và kiểm soát truy cập tại mục 10.1, 12 và 13.

Bản demo cần chứng minh được luồng thực tế từ Landing Page → Authentication Modal → Google OAuth → Dashboard → scan → xác nhận → lưu → ôn tập → cập nhật lịch và tiến độ. Không sử dụng dữ liệu giả để thay thế chức năng cốt lõi; số liệu ghi CV chỉ được công bố sau khi đo thực tế.

## 8. Technology Stack

| Layer           | Technology                                   | Trách nhiệm                                 |
| --------------- | -------------------------------------------- | ------------------------------------------- |
| Frontend        | Next.js, TypeScript, Tailwind CSS            | UI, routing, client state, API consumption  |
| Backend         | FastAPI, Python                              | REST API, business logic, AI orchestration  |
| Authentication  | Clerk, Google OAuth, JWT                     | Identity và session                         |
| Database        | Supabase, PostgreSQL                         | Lưu dữ liệu người dùng và học tập           |
| ORM / Migration | SQLAlchemy, Alembic                          | Truy cập database và quản lý schema         |
| AI              | Gemini API                                   | Multimodal extraction và phân tích ngữ cảnh |
| Learning        | Spaced Repetition, SM-2                      | Lịch ôn tập                                 |
| Speech          | Web Speech API                               | Text-to-Speech phía trình duyệt             |
| Testing         | Pytest, Vitest                               | Backend và frontend tests                   |
| Deployment      | Vercel, Render                               | Frontend và backend hosting (mục tiêu)      |
| Architecture    | Decoupled Frontend–Backend, Modular Monolith | Phân tách FE/BE và tổ chức backend          |

## 9. System Architecture

```mermaid
flowchart TD
    U[User / Browser] --> FE[Next.js Frontend - Vercel]
    FE <--> C[Clerk Authentication]
    FE -->|REST API + Bearer JWT| BE[FastAPI Backend - Render]
    BE -->|JWT verification / JWKS| C
    BE -->|SQLAlchemy| DB[(Supabase PostgreSQL)]
    BE --> AI[Gemini API]
    FE --> TTS[Browser Web Speech API]
```

Next.js App Router tổ chức sáu trang theo Public Layout và Application Layout tại mục 7; M01 là thành phần dùng chung trong Public Layout, không có route hoặc Authentication Layout riêng. Next.js chỉ đảm nhận frontend, không chứa business logic backend. FastAPI là một Modular Monolith: các module có trách nhiệm riêng nhưng được triển khai cùng một application.

| Module      | Trách nhiệm                                 |
| ----------- | ------------------------------------------- |
| Auth        | Xác minh JWT và xác định user hiện tại      |
| Extraction  | Validate input, gọi Gemini, xử lý kết quả   |
| Vocabulary  | Chuẩn hóa, deduplication, CRUD, Known Words |
| Collections | Quản lý collection cá nhân                  |
| Review      | SM-2, due queue, review history             |
| Reader      | Cung cấp nội dung và dữ liệu tra nghĩa      |
| Analytics   | Tổng hợp tiến độ học tập                    |

Backend chịu trách nhiệm authorization và truy cập database. Frontend không gọi Gemini trực tiếp hoặc sử dụng database credentials. Supabase Auth không được sử dụng vì Clerk đã đảm nhận authentication.

## 10. Core Business Workflows

### 10.1. Authentication

Người dùng vào Landing Page → Sign In, Get Started hoặc Start Learning mở cùng Authentication Modal → chọn duy nhất “Continue with Google” → Clerk xử lý Google OAuth cho cả user mới và user quay lại → thành công chuyển đến Dashboard. Modal cho phép đóng trước khi bắt đầu authentication; hỗ trợ loading, cancellation, provider error và retry, ngăn gửi yêu cầu lặp. Dialog quản lý focus, hỗ trợ Escape và khôi phục focus về nút mở.

MVP chỉ bật Google OAuth qua Clerk; không có đăng nhập email/password, đăng ký email riêng hoặc reset/recovery password. Giữ technical OAuth callback routes cần cho Clerk. User chưa đăng nhập truy cập protected route phải có lối vào authentication an toàn qua Landing Page và M01.

Frontend lấy session token qua `useAuth().getToken()` → gửi Bearer JWT tới FastAPI (`POST /api/v1/auth/me` khi cần đồng bộ session hoặc `GET /api/v1/auth/me` chỉ đọc) → backend xác minh chữ ký qua JWKS (`RS256`, `iss`, `azp`, `exp`, `sts`) → đồng bộ JIT Local User và Default Collection `My Vocabulary` trong một transaction nguyên tử → xác định user qua `get_current_user()` trước mỗi thao tác dữ liệu cá nhân. Protected Layout dùng `UserSyncGate` để hiển thị loading/error/retry trước khi render nội dung protected. Duy trì session, hỗ trợ sign out và quản lý hồ sơ cơ bản bằng Clerk account dropdown.

*Lưu ý phạm vi hiện tại:* Local User đã được đồng bộ với PostgreSQL theo từng tài khoản Clerk, nhưng dữ liệu từ vựng/lịch sử ôn tập hiện vẫn lưu trong `localStorage` của trình duyệt và chưa tách biệt theo tài khoản; việc chuyển sang lưu trữ PostgreSQL theo từng user thuộc Phase 3–4 (bắt buộc trước khi vận hành multi-user thực tế).

### 10.2. AI Vocabulary Extraction

Upload ảnh hoặc nhập text → validate input → Gemini trích xuất nội dung và danh sách ứng viên → validate structured output → chuẩn hóa và lọc trùng với vocabulary/Known Words của user → hiển thị kết quả để xác nhận.

### 10.3. Vocabulary Collection

Người dùng chọn, chỉnh sửa, bỏ qua hoặc đánh dấu từ đã biết → backend kiểm tra lại dữ liệu và trùng lặp → lưu các từ được xác nhận vào collection → khởi tạo trạng thái ôn tập. Bỏ qua không mặc định đồng nghĩa đã biết.

### 10.4. Spaced Repetition

Backend lấy các từ đến hạn → frontend hiển thị flashcard → người dùng xem đáp án và chọn mức ghi nhớ → backend chuyển rating sang thang điểm SM-2, cập nhật repetition count, ease factor và interval → lưu lịch ôn tiếp theo và review history trong cùng transaction → cập nhật dashboard.

Quy tắc ánh xạ rating, khoảng thời gian ôn lại và xử lý timezone sẽ được xác định trước khi triển khai SRS. Không cần background job chỉ để tính danh sách từ đến hạn.

### 10.5. Interactive Reader

Hiển thị văn bản đã scan → highlight từ được đề xuất → người dùng click xem nghĩa và lưu nhanh → Web Speech API đọc từ hoặc đoạn văn. MVP tái sử dụng nghĩa đã trích xuất; tra cứu mọi từ ngoài danh sách là mở rộng tùy thời gian.

## 11. AI Integration Strategy

BeBetter sử dụng Hybrid AI Architecture: AI xử lý ngôn ngữ và ngữ cảnh, backend xử lý các quy tắc cần tính nhất quán.

| AI-driven                            | Deterministic logic                    |
| ------------------------------------ | -------------------------------------- |
| Trích xuất văn bản từ ảnh            | Kiểm tra input và schema               |
| Đề xuất từ vựng theo ngữ cảnh        | Chuẩn hóa khóa so sánh và lọc trùng    |
| Đề xuất lemma, từ loại, nghĩa, ví dụ | Ownership checks, database constraints |
| Phân tích nội dung                   | SM-2, thống kê và lưu dữ liệu          |

Structured output dự kiến gồm `extracted_text` và danh sách `vocabulary`, mỗi ứng viên có `word`, `lemma`, `part_of_speech`, `meaning_vi`, `example_sentence`.

Backend kiểm tra schema, giới hạn dữ liệu và loại bỏ ứng viên không phù hợp. Không gửi toàn bộ collection lên Gemini chỉ để kiểm tra trùng lặp. Kiểm tra trùng ở backend và database, theo user và khóa từ chuẩn hóa; cách phân biệt nhiều nghĩa/từ loại sẽ được chốt khi thiết kế schema.

Kết quả AI không được tự động lưu. Human-in-the-loop cho phép người dùng sửa hoặc từ chối. Schema hợp lệ không đảm bảo nghĩa hoặc OCR chính xác. Khi AI timeout, vượt quota hoặc trả kết quả lỗi, hệ thống thông báo rõ ràng và chỉ retry có giới hạn.

## 12. Security & Privacy

- Chỉ bật Google OAuth qua Clerk trong MVP; modal dùng chung không thay thế session management, protected routes hoặc backend authorization. Giữ technical callbacks cần thiết, sign out và profile cơ bản qua Clerk.
- Xác minh JWT phía backend (chữ ký, issuer, expiry và audience/authorized party phù hợp cấu hình Clerk); không tin user ID do client tự cung cấp.
- Kiểm tra quyền sở hữu trên mọi API đọc/ghi dữ liệu cá nhân; không dựa riêng vào protected routes phía frontend.
- Giữ Gemini API key và database credentials ở backend environment variables; không commit secrets.
- Kiểm tra loại file, nội dung và kích thước ảnh; giới hạn input text và số lần scan để tránh abuse.
- Cấu hình CORS cho frontend origin được phép; sử dụng HTTPS khi deploy.
- Xem nội dung ảnh/text là dữ liệu không đáng tin cậy, không cho nội dung đó thay đổi chỉ dẫn hệ thống hoặc thực thi hành động.
- Thông báo ảnh/text được gửi tới dịch vụ AI bên ngoài; tránh upload nội dung nhạy cảm. Hạn chế lưu ảnh gốc và không ghi token hoặc nội dung riêng tư vào logs.
- URL extraction ở v1.3 cần kiểm soát SSRF, redirects, kích thước response và timeout.

## 13. Testing Strategy

| Loại                               | Phạm vi ưu tiên                                                          |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Backend unit tests — Pytest        | Normalization, deduplication, schema validation, SM-2, due-date logic    |
| Backend integration tests — Pytest | JWT/ownership, confirm/save, CRUD, review transaction, AI error handling |
| Frontend tests — Vitest            | Authentication Modal, responsive navigation, candidate selection, flashcard rating, loading/error states              |
| Manual smoke tests                 | Landing → Google OAuth → Dashboard, scan ảnh, lưu từ, review, TTS và public deployment         |

Authentication acceptance phải kiểm tra Google OAuth lần đầu và user quay lại, đóng modal trước authentication, hủy OAuth, lỗi provider/retry, redirect thành công tới `/dashboard`, session persistence và sign out. Kiểm tra user chưa đăng nhập không truy cập được năm protected routes, backend từ chối JWT thiếu/sai/hết hạn và user không đọc/ghi dữ liệu của nhau. Kiểm tra Sign In/Get Started/Start Learning mở cùng M01; keyboard/focus/Escape, responsive header và mục tiêu WCAG 2.2 AA trên các trang thuộc version release. Đây là tiêu chí cần xác minh, chưa phải bằng chứng đã pass.

Mock Gemini và các dịch vụ ngoài trong automated tests để tránh tiêu tốn quota. Kiểm tra riêng trường hợp hai user không thể truy cập dữ liệu của nhau, scan trùng, output lỗi và review lặp. Không yêu cầu số lượng test cố định; ưu tiên luồng nghiệp vụ và lỗi quan trọng.

## 14. Deployment Architecture

| Service    | Vai trò                   |
| ---------- | ------------------------- |
| Vercel     | Deploy Next.js frontend   |
| Render     | Deploy FastAPI backend    |
| Clerk      | Authentication và session |
| Supabase   | Managed PostgreSQL (App DB và Test DB tách biệt; truy cập chỉ qua Backend) |
| Gemini API | AI inference              |

Frontend cấu hình backend base URL và Clerk public key. Backend cấu hình database connection, Gemini key, Clerk verification settings và allowed origins. Alembic quản lý migration trước khi release; không đưa credentials vào repository.

Mục tiêu chi phí là $0/tháng nếu nằm trong free tier. Cần kiểm tra quota và điều khoản thực tế trước khi deploy; không coi free tier là không giới hạn.

## 15. Constraints & Limitations

- Timeline 3–5 ngày là ước lượng; ưu tiên release v1.1 ổn định nếu v1.2 không kịp.
- Gemini có thể nhận diện sai văn bản hoặc nghĩa từ; người dùng cần xác nhận.
- So sánh lemma đơn giản có thể gộp nhầm từ đồng âm hoặc nhiều nghĩa.
- Free hosting có thể có cold start, quota và giới hạn kết nối database.
- Web Speech API phụ thuộc trình duyệt, thiết bị và giọng đọc có sẵn; không đảm bảo đồng bộ highlight chính xác.
- SM-2 hỗ trợ lập lịch dựa trên phản hồi người dùng, không đo trực tiếp khả năng ghi nhớ thực tế.
- URL/PDF extraction và các tính năng nâng cao không phải điều kiện release MVP.

## 16. Technical Decisions

Toàn bộ Tech Stack tại mục 8 đã được phê duyệt. Workflow và định hướng version tại mục 4 và 6 là cơ sở sản phẩm đã thống nhất. Các chi tiết sau chưa được coi là quyết định chính thức:

| Decision                  | Giá trị đề xuất                                             | Status   |
| ------------------------- | ----------------------------------------------------------- | -------- |
| Repository                | Monorepo: `frontend/`, `backend/`                           | Proposed |
| Validation                | Pydantic                                                    | Proposed |
| API                       | REST, `/api/v1/`, OpenAPI/Swagger                           | Proposed |
| Image persistence         | Không lưu ảnh gốc trong MVP                                 | Proposed |
| SRS implementation        | Tự triển khai SM-2 bằng Python                              | Proposed |
| Rating mapping / timezone | Xác định trước v1.1                                         | TBD      |
| Gemini model              | Chọn model hỗ trợ multimodal và structured output           | TBD      |
| Scan limit                | 10 lần/user/ngày                                            | Proposed |
| Image size limit          | 5 MB/ảnh                                                    | Proposed |
| Vocabulary uniqueness     | Khóa theo user và dạng từ chuẩn hóa; cân nhắc từ loại/nghĩa | TBD      |
| CI/CD                     | GitHub Actions                                              | Proposed |

Các quyết định Proposed/TBD cần được xác nhận trước khi triển khai phần liên quan. Tài liệu này không quy định task, branch, commit hay tiến độ chi tiết; các nội dung đó thuộc Roadmap và AGENTS.md.
