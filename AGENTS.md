# Vaidya LIMS Frontend (`lims-web`) — Agent Instructions

> Inherits root rules from [`../../AGENTS.md`](file:///../../AGENTS.md).

## 1. Stack & Structure
- **Tech:** React, TypeScript, Vite, Tailwind CSS, `lucide-react`, React Router (`HashRouter`).
- **Key Directories:**
  - `pages/`: Thin route orchestrators (`PatientList`, `MasterSettings`, `ViewObservations`, `TestEntry`, `BillList`, etc.).
  - `components/actions/`: Unified cross-page action components (`UnifiedPrintModal`, `PrintableInvoice`, `PaymentRecordModal`, `ReportActionDropdown`).
  - `components/master-settings/`: Modular tabs for `MasterSettings` (`BranchesSettingsTab`, `UsersSettingsTab`, `BrandingSettingsTab`, `CatalogSettingsTab`, `AnalytesSettingsTab`, `PackagesSettingsTab`, `ReferringDoctorsSettingsTab`).
  - `services/api.ts`: Single typed API client — never call raw `fetch()` inside UI components.

## 2. UI, Printing & Modularity Mandates
- **Unified Printing:** ALL print actions (A4 invoice, 80mm thermal receipt, specimen barcodes, Regular/Smart PDF reports) MUST open `UnifiedPrintModal` (`createPortal(..., document.body)`) for preview first. Never create separate inline print HTML or bypass preview with `window.open`.
- **Report Actions:** Present direct **Regular Report** and **Smart Report** triggers; keep **With Header / Pre-printed Pad** switching inside `UnifiedPrintModal`.
- **Master Settings:** All admin configuration (Branches, Staff, Branding, Tests, Analytes, Reference Ranges, Interpretation Rules, Packages, Referring Doctors, Patient Export) lives in `MasterSettings` tabs. Keep each tab modular (`<= 300 lines` where practical, extracting modals/drawers into focused files).
- **Icons:** Use `lucide-react` consistently.

## 3. Nginx & Docker Deployment
- `nginx.conf.template` MUST use `resolver 127.0.0.11 valid=30s ipv6=off;` (never mix public DNS `8.8.8.8` with internal Docker service names, as nginx round-robins DNS and causes intermittent `502 Bad Gateway`).
- Verify build with `npm --prefix lims/lims-web run build` after every change.
