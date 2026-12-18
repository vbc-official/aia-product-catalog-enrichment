#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "472",
  "slug": "aia-product-catalog-enrichment",
  "title": "Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm",
  "description": "Xây dựng pipeline AI xử lý hàng loạt (Batch) giúp làm sạch tên sản phẩm, trích xuất và chuẩn hóa thuộc tính (màu sắc, kích thước, chất liệu, công dụng), phân loại đúng danh mục sàn TMĐT và viết mô tả chuẩn SEO nhất quán cho hàng nghìn SKU.",
  "category": "AI Agent, Tự động hóa & BI Dữ liệu",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Danh sách SKU thô",
      "detail": "File CSV/Excel gồm `sku_id`, tên gốc nhà cung cấp, thông số kỹ thuật thô, giá và link ảnh (nếu có)."
    },
    {
      "field": "Bộ danh mục & Thuộc tính chuẩn (Taxonomy)",
      "detail": "Cây danh mục sản phẩm và danh sách giá trị chuẩn cho từng thuộc tính (Màu sắc, Chất liệu, Kích cỡ, Thương hiệu)."
    },
    {
      "field": "Quy chuẩn SEO & Giọng văn thương hiệu",
      "detail": "Cấu trúc tiêu đề chuẩn, độ dài mô tả, từ khóa chính và danh sách từ ngữ bị cấm trên sàn TMĐT."
    },
    {
      "field": "Định dạng file Import đích",
      "detail": "Template CSV/Excel của Shopify, Haravan, Sapo, Shopee hoặc API PIM."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Làm sạch dữ liệu thô và khóa thông số kỹ thuật gốc",
      "actions": [
        "Loại bỏ ký tự rác HTML, mã nội bộ thừa và chuẩn hóa đơn vị đo (cm, ml, gram) trong dữ liệu đầu vào.",
        "Tách riêng các thông số cứng (kích thước, thành phần, xuất xứ) làm nguồn sự thật duy nhất để AI không được phép thay đổi hoặc bịa thêm."
      ]
    },
    {
      "stepTitle": "Chuẩn hóa tên sản phẩm, phân loại danh mục và trích xuất thuộc tính",
      "actions": [
        "Dùng LLM với Structured JSON Output để gán `category_id` từ cây danh mục chuẩn và trích xuất các thuộc tính theo danh sách Enum cho phép.",
        "Nếu thông tin thuộc tính không có trong dữ liệu gốc, trả về `null` hoặc đánh dấu 'Thiếu thông tin' để bộ phận ngành hàng bổ sung."
      ]
    },
    {
      "stepTitle": "Viết nội dung mô tả chuẩn SEO và lọc từ khóa cấm",
      "actions": [
        "Sinh tiêu đề theo công thức chuẩn (ví dụ: `[Loại SP] + [Thương hiệu] + [Đặc điểm nổi bật] + [Quy cách]`) và mô tả gồm: Lợi ích chính, Thông số kỹ thuật, Hướng dẫn sử dụng/bảo quản.",
        "Chạy bộ lọc tự động rà soát các từ khóa vi phạm chính sách sàn TMĐT hoặc Luật Quảng cáo (như 'trị dứt điểm', 'cam kết 100%', tên thương hiệu đối thủ)."
      ]
    },
    {
      "stepTitle": "Chạy Batch Processing và Kiểm định chất lượng theo mẫu (Sampling QA)",
      "actions": [
        "Chạy thử trên 50 SKU đại diện cho nhiều ngành hàng khác nhau để tinh chỉnh prompt và kiểm tra tỷ lệ khớp thuộc tính.",
        "Khi chạy toàn bộ hàng nghìn SKU qua Batch API, lấy mẫu ngẫu nhiên 5-10% (hoặc 100% các SKU có cờ thiếu thông số) cho nhân sự duyệt trước khi import."
      ]
    },
    {
      "stepTitle": "Xuất file Import chuẩn và cập nhật hệ thống PIM/Website",
      "actions": [
        "Xuất file đúng định dạng cột của nền tảng đích kèm cột `qa_status`.",
        "Giữ bản sao dữ liệu gốc trước khi cập nhật để có thể khôi phục nếu cần."
      ]
    }
  ],
  "rules": [
    "Quy tắc Grounded Copywriting: Mọi thông số kỹ thuật (chất liệu, kích thước, công suất, xuất xứ) trong bài SEO phải khớp 100% với dữ liệu gốc; thông số nào không có thì bỏ qua, cấm bịa.",
    "Controlled Vocabulary Rule: Giá trị thuộc tính bộ lọc phải thuộc tập Enum định nghĩa trước (không sinh ra biến thể tự do như 'Xanh dương nhạt hơi ngả xám').",
    "Policy Filter Gate: 100% nội dung sau sinh phải đi qua bước quét danh sách từ khóa cấm của sàn TMĐT/Pháp luật trước khi xuất file."
  ],
  "pitfalls": [
    "Để AI tự bịa thêm chất liệu '100% Cotton' hoặc 'Chống nước IP68' khi file gốc không hề ghi, dẫn đến khách hàng khiếu nại hàng không đúng mô tả.",
    "Không chuẩn hóa danh sách giá trị thuộc tính trước khiến bộ lọc trên website bị phình ra hàng trăm nhãn trùng lặp.",
    "Import đè thẳng lên website 5.000 SKU mà không chạy thử 50 mẫu và lọc từ khóa cấm, làm shop bị sàn TMĐT khóa sản phẩm hàng loạt."
  ],
  "checklist": [
    "Bộ Taxonomy danh mục và danh sách Enum thuộc tính chuẩn hóa.",
    "Pipeline Batch JSON trích xuất thuộc tính + sinh mô tả SEO có cấu trúc.",
    "Bộ lọc tự động kiểm tra từ khóa cấm TMĐT và sai lệch thông số gốc.",
    "File CSV/Excel hoàn chỉnh đúng chuẩn Import cho nền tảng đích kèm báo cáo Sampling QA."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
