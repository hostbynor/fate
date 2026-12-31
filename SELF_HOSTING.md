# Hướng Dẫn Self-Hosting Minh Kính (Docker Compose)

Minh Kính là nền tảng huyền học Đông – Tây cá nhân (phi thương mại, mở khóa 100% tính năng), sử dụng duy nhất **Google AI Studio Free API** (`@google/genai`) và lưu trữ **PostgreSQL + `pgvector`** trong cùng một container.

## 1. Yêu cầu hệ thống
- Docker Engine 24+ & Docker Compose v2
- Khóa API miễn phí từ [Google AI Studio](https://aistudio.google.com/apikey)

## 2. Cấu hình biến môi trường (`.env`)
Sao chép `.env.example` sang `.env` và điền các giá trị thực tế:

```bash
cp .env.example .env
```

Các biến quan trọng:
- `GEMINI_API_KEY`: Khóa API Google AI Studio (chỉ dùng phía server, không lộ ra trình duyệt).
- `GEMINI_MODEL_FAST`: Model nhẹ cho câu hỏi ngắn (mặc định `gemini-3.5-flash-lite`).
- `GEMINI_MODEL_MAIN`: Model chuyên sâu cho luận giải lá số (mặc định `gemini-helium`).
- `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`: Thông tin PostgreSQL trong container.
- `AUTH_SECRET`: Chuỗi bí mật ngẫu nhiên (tối thiểu 32 ký tự) dùng để băm HMAC-SHA256 phiên đăng nhập HTTP-only Cookie trong bảng `sessions`.
- `ADMIN_EMAIL`: Email được tự động cấp quyền Admin khi đăng ký tài khoản (hoặc tài khoản đầu tiên đăng ký trên hệ thống sẽ tự động là Admin — hoàn toàn độc lập, không cần Firebase).

## 3. Khởi chạy toàn bộ hệ thống

```bash
docker compose up -d --build
```

Sau khi container `postgres` ở trạng thái `healthy`, đẩy schema Drizzle và nạp sẵn kho tri thức mẫu (78 lá Tarot, 14 chính tinh Tử Vi, 10 Thập Thần Bát Tự, 12 Cung Hoàng Đạo, 10 Hành tinh Tây phương):

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
npx tsx scripts/seed-knowledge.ts
```

Truy cập ứng dụng tại: `http://localhost:3000`.

## 4. Tự nạp thêm cổ thư / dataset RAG sau này
Tạo file JSON dạng mảng `KnowledgeSeedUnit[]` (gồm `slug`, `system`, `school`, `entities`, `sourceBook`, `chapter`, `titleVi`, `titleEn`, `contentVi`, `contentEn`) rồi chạy:

```bash
npx tsx scripts/seed-knowledge.ts --file ./my-classical-texts.json
```

Hệ thống tự động tạo vector nhúng, lưu vào `knowledge_chunks` và thực hiện **Metadata Pre-Filtering** theo đúng trường phái (`nam_phai`, `thien_luong`, `trung_chau`, `bac_phai`, `tu_binh_truyen_thong`, `placidus`, `whole_sign`, `rws_golden_dawn`) trước khi truy vấn Hybrid RRF.
