#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="472"
SKILL_SLUG="aia-product-catalog-enrichment"
REPO_URL="https://github.com/vbc-official/aia-product-catalog-enrichment.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Danh sách SKU thô" "File CSV/Excel gồm `sku_id`, tên gốc nhà cung cấp, thông số kỹ thuật thô, giá và link ảnh (nếu có)."
  printf '  - %s: %s\n' "Bộ danh mục & Thuộc tính chuẩn (Taxonomy)" "Cây danh mục sản phẩm và danh sách giá trị chuẩn cho từng thuộc tính (Màu sắc, Chất liệu, Kích cỡ, Thương hiệu)."
  printf '  - %s: %s\n' "Quy chuẩn SEO & Giọng văn thương hiệu" "Cấu trúc tiêu đề chuẩn, độ dài mô tả, từ khóa chính và danh sách từ ngữ bị cấm trên sàn TMĐT."
  printf '  - %s: %s\n' "Định dạng file Import đích" "Template CSV/Excel của Shopify, Haravan, Sapo, Shopee hoặc API PIM."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Bộ Taxonomy danh mục và danh sách Enum thuộc tính chuẩn hóa."
  printf '%s\n' "2. [ ] Pipeline Batch JSON trích xuất thuộc tính + sinh mô tả SEO có cấu trúc."
  printf '%s\n' "3. [ ] Bộ lọc tự động kiểm tra từ khóa cấm TMĐT và sai lệch thông số gốc."
  printf '%s\n' "4. [ ] File CSV/Excel hoàn chỉnh đúng chuẩn Import cho nền tảng đích kèm báo cáo Sampling QA."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
