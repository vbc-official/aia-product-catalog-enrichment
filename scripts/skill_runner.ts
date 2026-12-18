import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
