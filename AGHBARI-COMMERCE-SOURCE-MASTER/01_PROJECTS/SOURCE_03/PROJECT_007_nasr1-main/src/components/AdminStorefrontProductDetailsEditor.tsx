import { useEffect, useState } from "react";
import { fetchAdminProductOptionById, fetchAdminProductOptions, type AdminProductOption } from "@/lib/api";
import { fetchProductUnitOptions, type ProductAlternateUnit } from "@/lib/product-unit-conversions";
import type { AdminStorefrontProductDetails, ProductSpecification } from "@/lib/storefront-product-details";

type AdminStorefrontProductDetailsEditorProps = {
  productId: string | null;
  baseUnit: string;
  value: AdminStorefrontProductDetails;
  disabled?: boolean;
  onChange: (patch: Partial<AdminStorefrontProductDetails>) => void;
};

function optionLabel(option: AdminProductOption | undefined, id: string): string {
  return option ? option.name + " · " + option.item_code : "منتج مرتبط · " + id.slice(0, 8);
}

export function AdminStorefrontProductDetailsEditor({
  productId,
  baseUnit,
  value,
  disabled = false,
  onChange,
}: AdminStorefrontProductDetailsEditorProps) {
  const [units, setUnits] = useState<ProductAlternateUnit[]>([]);
  const [unitsLoading, setUnitsLoading] = useState(Boolean(productId));
  const [unitsError, setUnitsError] = useState("");
  const [search, setSearch] = useState("");
  const [candidateRows, setCandidateRows] = useState<AdminProductOption[]>([]);
  const [candidateId, setCandidateId] = useState("");
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateError, setCandidateError] = useState("");
  const [relatedLabels, setRelatedLabels] = useState<Record<string, AdminProductOption>>({});

  useEffect(() => {
    let active = true;
    if (!productId) {
      setUnits([]);
      setUnitsLoading(false);
      setUnitsError("");
      return () => { active = false; };
    }
    setUnitsLoading(true);
    setUnitsError("");
    void fetchProductUnitOptions(productId).then((result) => {
      if (active) setUnits(result.units);
    }).catch((cause) => {
      if (active) setUnitsError(cause instanceof Error ? cause.message : "تعذر تحميل تحويلات وحدات المنتج.");
    }).finally(() => {
      if (active) setUnitsLoading(false);
    });
    return () => { active = false; };
  }, [productId]);

  useEffect(() => {
    let active = true;
    const ids = [...new Set([...value.alternatives, ...value.complements])];
    const missing = ids.filter((id) => !relatedLabels[id]);
    if (missing.length === 0) return () => { active = false; };
    void Promise.all(missing.map(async (id) => {
      try {
        const option = await fetchAdminProductOptionById(id);
        return option ? [id, option] as const : null;
      } catch {
        return null;
      }
    })).then((results) => {
      if (!active) return;
      const found: Record<string, AdminProductOption> = {};
      for (const result of results) if (result) found[result[0]] = result[1];
      if (Object.keys(found).length) setRelatedLabels((current) => ({ ...current, ...found }));
    });
    return () => { active = false; };
  }, [value.alternatives, value.complements, relatedLabels]);

  function updateSpecification(index: number, patch: Partial<ProductSpecification>) {
    onChange({
      specifications: value.specifications.map((item, current) => current === index ? { ...item, ...patch } : item),
    });
  }

  function searchProducts() {
    if (disabled || candidateLoading) return;
    if (search.trim().length > 100) {
      setCandidateError("عبارة البحث لا تتجاوز 100 حرف.");
      return;
    }
    setCandidateLoading(true);
    setCandidateError("");
    setCandidateId("");
    void fetchAdminProductOptions({ page: 1, pageSize: 50, search: search.trim(), activeOnly: true })
      .then((page) => {
        setCandidateRows(page.rows);
        setRelatedLabels((current) => ({
          ...current,
          ...Object.fromEntries(page.rows.map((row) => [row.id, row])),
        }));
        if (page.hasNextPage) {
          setCandidateError("توجد نتائج إضافية؛ دقّق البحث لعرض المنتج المطلوب.");
        }
      })
      .catch((cause) => setCandidateError(cause instanceof Error ? cause.message : "تعذر البحث عن المنتجات النشطة."))
      .finally(() => setCandidateLoading(false));
  }

  function addRelation(kind: "alternative" | "complementary") {
    if (!candidateId || disabled) return;
    const current = kind === "alternative" ? value.alternatives : value.complements;
    const other = kind === "alternative" ? value.complements : value.alternatives;
    if (candidateId === productId || current.includes(candidateId) || other.includes(candidateId)) {
      setCandidateError("لا يمكن ربط المنتج بنفسه أو تكرار العلاقة.");
      return;
    }
    if (value.alternatives.length + value.complements.length >= 40) {
      setCandidateError("الحد الأقصى 40 علاقة بين البدائل والمنتجات المكملة.");
      return;
    }
    setCandidateError("");
    onChange(kind === "alternative"
      ? { alternatives: [...value.alternatives, candidateId] }
      : { complements: [...value.complements, candidateId] });
    setCandidateId("");
  }

  function removeRelation(kind: "alternative" | "complementary", id: string) {
    if (disabled) return;
    onChange(kind === "alternative"
      ? { alternatives: value.alternatives.filter((item) => item !== id) }
      : { complements: value.complements.filter((item) => item !== id) });
  }

  function renderRelations(kind: "alternative" | "complementary", ids: string[]) {
    return ids.length === 0 ? <p className="text-muted">لا توجد منتجات مرتبطة.</p> : (
      <ul style={{ display: "grid", gap: 6, paddingInlineStart: 20 }}>
        {ids.map((id) => (
          <li key={id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <span>{optionLabel(relatedLabels[id], id)}</span>
            <button type="button" className="btn btn-ghost btn-sm" aria-label={"إزالة العلاقة " + id} disabled={disabled}
              onClick={() => removeRelation(kind, id)}>إزالة</button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="panel" aria-label="بيانات صفحة المتجر" style={{ display: "grid", gap: 14 }}>
      <div>
        <h3 style={{ margin: "0 0 4px" }}>بيانات صفحة المتجر</h3>
        <p className="text-muted" style={{ margin: 0 }}>هذه البيانات تظهر للعميل بعد حفظها واعتماد الحقول التي تم التحقق منها. لا يتم إنشاء علامة تجارية أو علاقة أو مواصفة افتراضية.</p>
      </div>

      <div className="form-grid">
        <label style={{ display: "grid", gap: 6 }}>
          <span>العلامة التجارية</span>
          <input value={value.brandName} maxLength={120} disabled={disabled}
            onChange={(event) => onChange({ brandName: event.target.value })} />
        </label>
        <label style={{ display: "grid", gap: 6 }}>
          <span>اسم العلامة بالإنجليزية</span>
          <input value={value.brandNameEn} maxLength={120} dir="ltr" disabled={disabled}
            onChange={(event) => onChange({ brandNameEn: event.target.value })} />
        </label>
        <label style={{ display: "grid", gap: 6 }}>
          <span>بلد المنشأ — رمز ISO من حرفين</span>
          <input value={value.countryOfOriginCode} maxLength={2} placeholder="YE" dir="ltr" disabled={disabled}
            onChange={(event) => onChange({ countryOfOriginCode: event.target.value.toUpperCase() })} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={value.originVerified} disabled={disabled}
            onChange={(event) => onChange({ originVerified: event.target.checked })} />
          اعتماد بلد المنشأ بعد التحقق
        </label>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <strong>المواصفات المنظمة ({value.specifications.length}/50)</strong>
          <button type="button" className="btn btn-secondary btn-sm" disabled={disabled || value.specifications.length >= 50}
            onClick={() => onChange({ specifications: [...value.specifications, { name: "", value: "", unit: null }] })}>
            إضافة مواصفة
          </button>
        </div>
        {value.specifications.map((specification, index) => (
          <div key={index} className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", alignItems: "end" }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span>اسم المواصفة</span>
              <input aria-label={"اسم المواصفة " + (index + 1)} value={specification.name} maxLength={60} disabled={disabled}
                onChange={(event) => updateSpecification(index, { name: event.target.value })} />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span>القيمة</span>
              <input aria-label={"قيمة المواصفة " + (index + 1)} value={specification.value} maxLength={200} disabled={disabled}
                onChange={(event) => updateSpecification(index, { value: event.target.value })} />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span>الوحدة (اختياري)</span>
              <input aria-label={"وحدة المواصفة " + (index + 1)} value={specification.unit ?? ""} maxLength={40} disabled={disabled}
                onChange={(event) => updateSpecification(index, { unit: event.target.value || null })} />
            </label>
            <button type="button" className="btn btn-ghost btn-sm" disabled={disabled}
              aria-label={"حذف المواصفة " + (index + 1)}
              onClick={() => onChange({ specifications: value.specifications.filter((_, current) => current !== index) })}>حذف</button>
          </div>
        ))}
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={value.specificationsVerified} disabled={disabled}
            onChange={(event) => onChange({ specificationsVerified: event.target.checked })} />
          اعتماد المواصفات بعد التحقق منها
        </label>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <strong>التغليف والعبوة</strong>
        <div className="form-grid">
          <label style={{ display: "grid", gap: 6 }}>
            <span>حجم العبوة</span>
            <input type="number" min="0.001" max="1000000" step="0.001" disabled={disabled}
              value={value.packageSizeValue ?? ""}
              onChange={(event) => onChange({ packageSizeValue: event.target.value === "" ? null : Number(event.target.value) })} />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span>وحدة حجم العبوة</span>
            <input value={value.packageSizeUnit} maxLength={40} disabled={disabled}
              onChange={(event) => onChange({ packageSizeUnit: event.target.value })} />
          </label>
          {productId ? (
            <label style={{ display: "grid", gap: 6 }}>
              <span>وحدة الكرتون المحفوظة</span>
              <select value={value.cartonUnitName} disabled={disabled || unitsLoading || Boolean(unitsError)}
                onChange={(event) => onChange({ cartonUnitName: event.target.value })}>
                <option value="">بدون تعريف كرتون</option>
                {units.map((unit) => <option key={unit.unit_name} value={unit.unit_name}>
                  {unit.unit_name} = {unit.base_units_per_unit} {baseUnit}
                </option>)}
                {value.cartonUnitName && !units.some((unit) => unit.unit_name === value.cartonUnitName)
                  ? <option value={value.cartonUnitName}>{value.cartonUnitName} · قيمة محفوظة</option>
                  : null}
              </select>
              {unitsLoading ? <small role="status">جار تحميل تحويلات الوحدات…</small> : null}
              {unitsError ? <small role="alert">{unitsError} لا يمكن تغيير وحدة الكرتون قبل استعادة التحويلات.</small> : null}
            </label>
          ) : <p className="text-muted">احفظ المنتج أولاً، ثم أضف تحويلات الوحدات لاختيار وحدة الكرتون.</p>}
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={value.packagingVerified} disabled={disabled}
            onChange={(event) => onChange({ packagingVerified: event.target.checked })} />
          اعتماد بيانات التغليف بعد التحقق
        </label>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <strong>البدائل والمنتجات المكملة</strong>
        <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px,1fr) auto" }}>
          <input value={search} maxLength={100} placeholder="ابحث باسم المنتج أو رمزه" disabled={disabled}
            aria-label="البحث عن منتج مرتبط" onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="btn btn-secondary" disabled={disabled || candidateLoading}
            onClick={searchProducts}>{candidateLoading ? "جار البحث…" : "بحث"}</button>
        </div>
        {candidateError ? <p role="alert" className="form-note">{candidateError}</p> : null}
        {candidateRows.length ? (
          <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px,1fr) auto auto" }}>
            <select aria-label="اختيار منتج مرتبط" value={candidateId} disabled={disabled}
              onChange={(event) => setCandidateId(event.target.value)}>
              <option value="">اختر منتجاً نشطاً</option>
              {candidateRows.filter((row) => row.id !== productId).map((row) => (
                <option key={row.id} value={row.id}>{row.name} · {row.item_code}</option>
              ))}
            </select>
            <button type="button" className="btn btn-secondary btn-sm" disabled={disabled || !candidateId}
              onClick={() => addRelation("alternative")}>إضافة كبديل</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={disabled || !candidateId}
              onClick={() => addRelation("complementary")}>إضافة كمكمل</button>
          </div>
        ) : null}
        <div className="form-grid">
          <div>
            <strong>المنتجات البديلة ({value.alternatives.length})</strong>
            {renderRelations("alternative", value.alternatives)}
          </div>
          <div>
            <strong>المنتجات المكملة ({value.complements.length})</strong>
            {renderRelations("complementary", value.complements)}
          </div>
        </div>
        <small className="text-muted">اختر المنتجات النشطة التابعة للمؤسسة الحالية فقط. الحد الأقصى 40 علاقة إجمالاً، ولا يمكن ربط المنتج بنفسه.</small>
      </div>
    </section>
  );
}
