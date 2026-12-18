# Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm

> **Nhóm chuyên môn:** AI Agent, Tự động hóa & BI Dữ liệu | **Kho độc lập:** `vbc-official/aia-product-catalog-enrichment` | **Giấy phép:** MIT

Xây dựng pipeline AI xử lý hàng loạt (Batch) giúp làm sạch tên sản phẩm, trích xuất và chuẩn hóa thuộc tính (màu sắc, kích thước, chất liệu, công dụng), phân loại đúng danh mục sàn TMĐT và viết mô tả chuẩn SEO nhất quán cho hàng nghìn SKU.

---

## 1. Chức năng cốt lõi của Skill

Skill này giúp AI Agent và người dùng thực hiện trọn vẹn nghiệp vụ **Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm** theo quy trình chuẩn hóa:
1. **Kiểm tra & thu thập đủ đầu vào bắt buộc:** Tự động rà soát 4 trường dữ liệu đầu vào trước khi xử lý.
2. **Thực thi theo quy trình 5 bước chuẩn:** Dẫn dắt từng bước từ phân tích điều kiện, áp dụng căn cứ pháp lý đến hoàn thiện hồ sơ/kết quả đầu ra.
3. **Kiểm soát rủi ro & nghiệm thu:** Áp dụng các quy tắc kiểm soát bắt buộc, cảnh báo lỗi thường gặp và xuất checklist nghiệm thu 4 điểm.

## 2. Khi nào kích hoạt & Câu lệnh gọi mẫu

- Doanh nghiệp bán lẻ/TMĐT nhập file sản phẩm từ nhiều nhà cung cấp với tên gọi lộn xộn, thiếu thuộc tính lọc (filter) và mô tả sơ sài.
- Cần đưa hàng nghìn SKU lên Website, Shopee, Lazada, TikTok Shop nhưng đội ngũ Content phải mất hàng tháng để viết mô tả và gắn thẻ thuộc tính thủ công.
- Thuộc tính sản phẩm trên web không đồng nhất (cùng màu đỏ nhưng chỗ ghi 'Đỏ', chỗ ghi 'Red', chỗ ghi 'Đỏ đô') làm hỏng bộ lọc tìm kiếm của khách hàng.

**Ví dụ câu lệnh gọi AI Agent (Prompt mẫu):**
- *"Áp dụng skill `aia-product-catalog-enrichment` để thực hiện: Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm."*
- *"Kiểm tra dữ liệu đầu vào và lập checklist nghiệm thu cho nghiệp vụ Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm."*
- *"Hướng dẫn chi tiết từng bước và cảnh báo lỗi thường gặp khi làm Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm."*

## 3. Căn cứ pháp lý & Chuẩn nghiệp vụ

- Quy định quảng cáo và thương mại điện tử: không tự ý bịa đặt công dụng chữa bệnh, thông số kỹ thuật hoặc chứng nhận chất lượng không có trong dữ liệu gốc từ nhà sản xuất.
- Chuẩn hóa dữ liệu danh mục (Controlled Vocabulary / Taxonomy): mọi thuộc tính trích xuất phải ánh xạ về danh sách giá trị chuẩn (Enum) của website/sàn.
- Tối ưu xử lý hàng loạt bằng Batch API và kiểm tra mẫu ngẫu nhiên (Sampling QA) trước khi đẩy lên hệ thống live.

## 4. Dữ liệu đầu vào cần chuẩn bị

| Trường dữ liệu | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Danh sách SKU thô** | File CSV/Excel gồm `sku_id`, tên gốc nhà cung cấp, thông số kỹ thuật thô, giá và link ảnh (nếu có). |
| **Bộ danh mục & Thuộc tính chuẩn (Taxonomy)** | Cây danh mục sản phẩm và danh sách giá trị chuẩn cho từng thuộc tính (Màu sắc, Chất liệu, Kích cỡ, Thương hiệu). |
| **Quy chuẩn SEO & Giọng văn thương hiệu** | Cấu trúc tiêu đề chuẩn, độ dài mô tả, từ khóa chính và danh sách từ ngữ bị cấm trên sàn TMĐT. |
| **Định dạng file Import đích** | Template CSV/Excel của Shopify, Haravan, Sapo, Shopee hoặc API PIM. |

**Mẫu JSON đầu vào (`input.json`):**
```json
{
  "Danh sách SKU thô": "<File CSV/Excel gồm `sku_id`, tên gốc nhà cung cấ>",
  "Bộ danh mục & Thuộc tính chuẩn (Taxonomy)": "<Cây danh mục sản phẩm và danh sách giá trị chuẩn>",
  "Quy chuẩn SEO & Giọng văn thương hiệu": "<Cấu trúc tiêu đề chuẩn, độ dài mô tả, từ khóa ch>",
  "Định dạng file Import đích": "<Template CSV/Excel của Shopify, Haravan, Sapo, S>"
}
```

## 5. Quy trình thực hiện chi tiết từng bước

### Bước 1: Làm sạch dữ liệu thô và khóa thông số kỹ thuật gốc
  - Loại bỏ ký tự rác HTML, mã nội bộ thừa và chuẩn hóa đơn vị đo (cm, ml, gram) trong dữ liệu đầu vào.
  - Tách riêng các thông số cứng (kích thước, thành phần, xuất xứ) làm nguồn sự thật duy nhất để AI không được phép thay đổi hoặc bịa thêm.

### Bước 2: Chuẩn hóa tên sản phẩm, phân loại danh mục và trích xuất thuộc tính
  - Dùng LLM với Structured JSON Output để gán `category_id` từ cây danh mục chuẩn và trích xuất các thuộc tính theo danh sách Enum cho phép.
  - Nếu thông tin thuộc tính không có trong dữ liệu gốc, trả về `null` hoặc đánh dấu 'Thiếu thông tin' để bộ phận ngành hàng bổ sung.

### Bước 3: Viết nội dung mô tả chuẩn SEO và lọc từ khóa cấm
  - Sinh tiêu đề theo công thức chuẩn (ví dụ: `[Loại SP] + [Thương hiệu] + [Đặc điểm nổi bật] + [Quy cách]`) và mô tả gồm: Lợi ích chính, Thông số kỹ thuật, Hướng dẫn sử dụng/bảo quản.
  - Chạy bộ lọc tự động rà soát các từ khóa vi phạm chính sách sàn TMĐT hoặc Luật Quảng cáo (như 'trị dứt điểm', 'cam kết 100%', tên thương hiệu đối thủ).

### Bước 4: Chạy Batch Processing và Kiểm định chất lượng theo mẫu (Sampling QA)
  - Chạy thử trên 50 SKU đại diện cho nhiều ngành hàng khác nhau để tinh chỉnh prompt và kiểm tra tỷ lệ khớp thuộc tính.
  - Khi chạy toàn bộ hàng nghìn SKU qua Batch API, lấy mẫu ngẫu nhiên 5-10% (hoặc 100% các SKU có cờ thiếu thông số) cho nhân sự duyệt trước khi import.

### Bước 5: Xuất file Import chuẩn và cập nhật hệ thống PIM/Website
  - Xuất file đúng định dạng cột của nền tảng đích kèm cột `qa_status`.
  - Giữ bản sao dữ liệu gốc trước khi cập nhật để có thể khôi phục nếu cần.

## 6. Công thức, Định mức & Quy tắc kiểm soát

- Quy tắc Grounded Copywriting: Mọi thông số kỹ thuật (chất liệu, kích thước, công suất, xuất xứ) trong bài SEO phải khớp 100% với dữ liệu gốc; thông số nào không có thì bỏ qua, cấm bịa.
- Controlled Vocabulary Rule: Giá trị thuộc tính bộ lọc phải thuộc tập Enum định nghĩa trước (không sinh ra biến thể tự do như 'Xanh dương nhạt hơi ngả xám').
- Policy Filter Gate: 100% nội dung sau sinh phải đi qua bước quét danh sách từ khóa cấm của sàn TMĐT/Pháp luật trước khi xuất file.

## 7. Lỗi thường gặp & Checklist nghiệm thu

### Lỗi thực tế cần tránh
- [!] Để AI tự bịa thêm chất liệu '100% Cotton' hoặc 'Chống nước IP68' khi file gốc không hề ghi, dẫn đến khách hàng khiếu nại hàng không đúng mô tả.
- [!] Không chuẩn hóa danh sách giá trị thuộc tính trước khiến bộ lọc trên website bị phình ra hàng trăm nhãn trùng lặp.
- [!] Import đè thẳng lên website 5.000 SKU mà không chạy thử 50 mẫu và lọc từ khóa cấm, làm shop bị sàn TMĐT khóa sản phẩm hàng loạt.

### Checklist đầu ra bắt buộc
- [ ] Bộ Taxonomy danh mục và danh sách Enum thuộc tính chuẩn hóa.
- [ ] Pipeline Batch JSON trích xuất thuộc tính + sinh mô tả SEO có cấu trúc.
- [ ] Bộ lọc tự động kiểm tra từ khóa cấm TMĐT và sai lệch thông số gốc.
- [ ] File CSV/Excel hoàn chỉnh đúng chuẩn Import cho nền tảng đích kèm báo cáo Sampling QA.

## 8. Hướng dẫn Cài đặt & Cấu trúc Kho

### Cài đặt trực tiếp vào dự án / công cụ AI
```bash
git clone https://github.com/vbc-official/aia-product-catalog-enrichment.git
```

- **Antigravity Plugin:** chép thư mục này vào `%USERPROFILE%\.gemini\config\plugins\aia-product-catalog-enrichment` (Windows) hoặc `~/.gemini/config/plugins/aia-product-catalog-enrichment` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** chép `skills/aia-product-catalog-enrichment/` vào `.agents/skills/aia-product-catalog-enrichment` hoặc `.claude/skills/aia-product-catalog-enrichment`.

### Cấu trúc tệp trong Repository
```text
aia-product-catalog-enrichment/
├── SKILL.md                              # Hướng dẫn chuẩn cho AI Agent (YAML + 6 mục)
├── skills/aia-product-catalog-enrichment/SKILL.md         # Bản tương thích Plugin/Agents
├── plugin.json                           # Metadata Antigravity Plugin
├── README.md                             # Tài liệu hướng dẫn đầy đủ
└── assets/icon.svg
```

## Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
