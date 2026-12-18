#!/usr/bin/env python3
"""Python runner and input validator for aia-product-catalog-enrichment."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
