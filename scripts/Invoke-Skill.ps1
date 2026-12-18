<#
.SYNOPSIS
PowerShell runner for standalone skill repository aia-product-catalog-enrichment.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/aia-product-catalog-enrichment'
)

$ErrorActionPreference = 'Stop'
$SkillId = '472'
$SkillSlug = 'aia-product-catalog-enrichment'
$RepoUrl = 'https://github.com/vbc-official/aia-product-catalog-enrichment.git'

$RequiredInputs = @(
    @{ Field = 'Danh sách SKU thô'; Detail = 'File CSV/Excel gồm `sku_id`, tên gốc nhà cung cấp, thông số kỹ thuật thô, giá và link ảnh (nếu có).' },
    @{ Field = 'Bộ danh mục & Thuộc tính chuẩn (Taxonomy)'; Detail = 'Cây danh mục sản phẩm và danh sách giá trị chuẩn cho từng thuộc tính (Màu sắc, Chất liệu, Kích cỡ, Thương hiệu).' },
    @{ Field = 'Quy chuẩn SEO & Giọng văn thương hiệu'; Detail = 'Cấu trúc tiêu đề chuẩn, độ dài mô tả, từ khóa chính và danh sách từ ngữ bị cấm trên sàn TMĐT.' },
    @{ Field = 'Định dạng file Import đích'; Detail = 'Template CSV/Excel của Shopify, Haravan, Sapo, Shopee hoặc API PIM.' }
)
$Checklist = @(
    'Bộ Taxonomy danh mục và danh sách Enum thuộc tính chuẩn hóa.',
    'Pipeline Batch JSON trích xuất thuộc tính + sinh mô tả SEO có cấu trúc.',
    'Bộ lọc tự động kiểm tra từ khóa cấm TMĐT và sai lệch thông số gốc.',
    'File CSV/Excel hoàn chỉnh đúng chuẩn Import cho nền tảng đích kèm báo cáo Sampling QA.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Chuẩn hóa mô tả, phân loại thuộc tính và SEO hàng nghìn SKU sản phẩm'
            Category = 'AI Agent, Tự động hóa & BI Dữ liệu'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
