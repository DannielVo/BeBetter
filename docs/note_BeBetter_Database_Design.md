# BeBetter — Database Design v1.0

**Status:** Approved  
**Database:** PostgreSQL  
**Database Hosting:** Supabase  
**Authentication:** Clerk — Google OAuth Only  
**ORM:** SQLAlchemy  
**Migration:** Alembic  
**Total Tables:** 7

## 1. users

**Description:** Quản lý danh tính nội bộ của người dùng và liên kết với Clerk.

**Attributes:**
- `id`: UUID — PK
- `clerk_user_id`: VARCHAR(255) — UNIQUE, NOT NULL
- `created_at`: TIMESTAMPTZ — NOT NULL
- `updated_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- UNIQUE (clerk_user_id)

**Business Rules:**
- Mỗi Clerk User ID tương ứng với một user trong PostgreSQL.
- Clerk là Source of Truth cho User Identity.
- Không lưu password, access token, refresh token.
- Không lưu trùng thông tin profile nếu chưa có nhu cầu nghiệp vụ.

## 2. collections

**Description:** Quản lý bộ sưu tập từ vựng của người dùng.

**Attributes:**
- `id`: UUID — PK
- `user_id`: UUID — FK, NOT NULL
- `name`: VARCHAR(100) — NOT NULL
- `description`: TEXT — NULLABLE
- `is_default`: BOOLEAN — NOT NULL, DEFAULT FALSE
- `created_at`: TIMESTAMPTZ — NOT NULL
- `updated_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- UNIQUE (user_id, id)
- PARTIAL UNIQUE INDEX (user_id) WHERE is_default = TRUE

**Business Rules:**
- Mỗi user có một default collection sau khi provisioning thành công.
- Default collection được khởi tạo tự động.
- MVP chỉ sử dụng default collection.
- Hỗ trợ mở rộng nhiều collections trong tương lai.

## 3. vocabularies

**Description:** Quản lý từ vựng đã được người dùng xác nhận và lưu vào collection.

**Attributes:**
- `id`: UUID — PK
- `user_id`: UUID — FK, NOT NULL
- `collection_id`: UUID — FK, NOT NULL
- `source_scan_id`: UUID — FK, NULLABLE
- `word`: TEXT — NOT NULL
- `lemma`: TEXT — NOT NULL
- `normalized_lemma`: TEXT — NOT NULL
- `part_of_speech`: VARCHAR(30) — NOT NULL
- `meaning_vi`: TEXT — NOT NULL
- `example_sentence`: TEXT — NULLABLE
- `source_type`: VARCHAR(20) — NOT NULL
- `created_at`: TIMESTAMPTZ — NOT NULL
- `updated_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- FOREIGN KEY (user_id, collection_id) REFERENCES collections(user_id, id)
- FOREIGN KEY (user_id, source_scan_id) REFERENCES scan_sessions(user_id, id)
- UNIQUE (user_id, normalized_lemma, part_of_speech)
- CHECK (source_type IN ('manual', 'image', 'text'))

**Business Rules:**
- Chỉ lưu từ vựng đã được người dùng xác nhận hoặc thêm thủ công.
- Chống trùng theo User + Normalized Lemma + Part of Speech.
- Cho phép cùng lemma nhưng khác part of speech.
- Vocabulary và collection phải thuộc cùng một user.
- Vocabulary và source scan phải thuộc cùng một user.
- Xóa source scan không làm mất vocabulary đã lưu.

## 4. known_words

**Description:** Quản lý những từ người dùng đã biết để loại bỏ khỏi danh sách đề xuất của AI Scanner.

**Attributes:**
- `id`: UUID — PK
- `user_id`: UUID — FK, NOT NULL
- `lemma`: TEXT — NOT NULL
- `normalized_lemma`: TEXT — NOT NULL
- `part_of_speech`: VARCHAR(30) — NOT NULL
- `created_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- UNIQUE (user_id, normalized_lemma, part_of_speech)

**Business Rules:**
- Chỉ lưu khi người dùng chủ động đánh dấu từ đã biết.
- Bỏ qua AI candidate không đồng nghĩa với đánh dấu đã biết.
- AI Scanner kiểm tra cả vocabularies và known_words khi lọc từ trùng.
- Không tự động xóa vocabulary hoặc review history khi đánh dấu từ đã biết.
- Backend kiểm soát tính nhất quán giữa vocabularies và known_words.

## 5. scan_sessions

**Description:** Lưu nội dung được trích xuất và danh sách từ vựng do AI đề xuất, phục vụ AI Scanner và Interactive Reader.

**Attributes:**
- `id`: UUID — PK
- `user_id`: UUID — FK, NOT NULL
- `source_type`: VARCHAR(20) — NOT NULL
- `extracted_text`: TEXT — NOT NULL
- `candidates`: JSONB — NOT NULL
- `created_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- UNIQUE (user_id, id)
- CHECK (source_type IN ('image', 'text'))

**Candidate JSON Structure:**
- `word`: string
- `lemma`: string
- `part_of_speech`: string
- `meaning_vi`: string
- `example_sentence`: string

**Business Rules:**
- Không lưu ảnh gốc trong MVP.
- Chỉ lưu extracted text và AI candidates đã được backend validate.
- AI candidates không tự động trở thành vocabulary.
- Interactive Reader tái sử dụng extracted text và candidates.

## 6. review_states

**Description:** Quản lý trạng thái học hiện tại và lịch ôn tập của từng từ vựng theo thuật toán SM-2.

**Attributes:**
- `vocabulary_id`: UUID — PK, FK
- `repetition_count`: INTEGER — NOT NULL, DEFAULT 0
- `ease_factor`: NUMERIC — NOT NULL, DEFAULT 2.5
- `interval_days`: INTEGER — NOT NULL, DEFAULT 0
- `next_review_at`: TIMESTAMPTZ — NOT NULL
- `last_reviewed_at`: TIMESTAMPTZ — NULLABLE
- `updated_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (vocabulary_id)
- FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE
- CHECK (repetition_count >= 0)
- CHECK (interval_days >= 0)

**Business Rules:**
- Mỗi vocabulary có tối đa một review state.
- Review state được khởi tạo khi từ vựng tham gia hệ thống ôn tập.
- Backend cập nhật review state sau mỗi lần đánh giá flashcard.
- Daily Review Queue được truy vấn từ next_review_at.
- Review state và review history được cập nhật trong cùng một transaction.

## 7. review_histories

**Description:** Lưu lịch sử các lần ôn tập và kết quả cập nhật thuật toán SM-2.

**Attributes:**
- `id`: UUID — PK
- `vocabulary_id`: UUID — FK, NOT NULL
- `rating`: VARCHAR(10) — NOT NULL
- `previous_interval_days`: INTEGER — NOT NULL
- `new_interval_days`: INTEGER — NOT NULL
- `previous_ease_factor`: NUMERIC — NOT NULL
- `new_ease_factor`: NUMERIC — NOT NULL
- `reviewed_at`: TIMESTAMPTZ — NOT NULL

**Constraints:**
- PRIMARY KEY (id)
- FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE
- CHECK (rating IN ('again', 'hard', 'good', 'easy'))
- CHECK (previous_interval_days >= 0)
- CHECK (new_interval_days >= 0)

**Business Rules:**
- Mỗi vocabulary có thể có nhiều review histories.
- Mỗi lần ôn tập thành công tạo một review history.
- Review history lưu trạng thái trước và sau khi áp dụng SM-2.
- Không chỉnh sửa tùy ý lịch sử ôn tập đã ghi nhận.
- Backend kiểm soát request lặp và concurrent review requests.

---

## Entity Relationships

- users (1) — (N) collections
- users (1) — (N) vocabularies
- users (1) — (N) known_words
- users (1) — (N) scan_sessions
- collections (1) — (N) vocabularies
- scan_sessions (1) — (N) vocabularies [Optional]
- vocabularies (1) — (0..1) review_states
- vocabularies (1) — (N) review_histories

## Database Design Decisions

1. Sử dụng 7 bảng cho toàn bộ MVP v1.2.
2. Sử dụng UUID làm Primary Key nội bộ.
3. Clerk là Source of Truth cho User Identity.
4. Không lưu trùng thông tin profile nếu chưa cần.
5. Mỗi user có một Default Collection trong MVP.
6. Chống trùng theo User + Normalized Lemma + POS.
7. Tách riêng vocabularies và known_words.
8. Lưu AI Candidates bằng JSONB trong scan_sessions.
9. Tách review_states và review_histories khỏi vocabularies.
10. Sử dụng Hard Delete với Foreign Key Policies phù hợp.
11. Sử dụng Composite Foreign Keys để tăng cường User Ownership.
12. Tạo 5 bảng ở Phase 2 và bổ sung 2 bảng ở Phase 4.

## Database Conventions

- Table Naming: plural, snake_case.
- Column Naming: snake_case.
- Primary Key: UUID.
- Timestamp: TIMESTAMPTZ.
- Timezone: UTC.
- Authorization: FastAPI JWT Verification + Ownership Checks.
- Data Integrity: Foreign Keys, Unique Constraints, Check Constraints.
- Schema Management: Alembic Migration.
- Database Access: FastAPI + SQLAlchemy.
- Frontend không truy cập trực tiếp database.
- Không sử dụng Supabase Auth.
- Environments: Tách riêng `BeBetter` Application DB và `BeBetter-Test` Test DB.
- Database Security: RLS bật trên các bảng ứng dụng; revision `a8e714b05899` thu hồi toàn bộ quyền trên 5 bảng Phase 2 và default table privileges của `postgres` đối với `anon` và `authenticated` (đã xác minh trên `BeBetter-Test`, chờ owner chạy trên Application DB).

## Implementation Roadmap

**Phase 2 — Authentication & Database**
- users
- collections
- vocabularies
- known_words
- scan_sessions

**Phase 3 — AI Vocabulary Collector**
- Tái sử dụng 5 bảng đã tạo.
- Bổ sung migration nếu nghiệp vụ yêu cầu.

**Phase 4 — Smart Learning System**
- review_states
- review_histories

**Phase 5 — Interactive Reader**
- Tái sử dụng scan_sessions và vocabularies.

**Total: 7 tables.**