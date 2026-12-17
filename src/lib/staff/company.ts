/** Atheo's own billing entity — fixed, not editable from the UI. */
export const ATHEO_COMPANY = {
  name: "ATHEO AGENCY LTD",
  companyNumber: "17496528",
  sic: "78200",
  addressLines: ["10 Constance Street", "London, England", "E16 2DQ"],
} as const;

/**
 * Stamp images live at these fixed paths under public/brand — drop in
 * stamp-1.png / stamp-2.png / signature.png and every invoice picks them up
 * automatically (see hasStampAsset in the invoice detail page, which checks
 * each file exists before rendering it, so a missing file never shows as a
 * broken image).
 */
export const STAMP_ASSET_PATHS = {
  stamp_1: "/brand/stamp-1.png",
  stamp_2: "/brand/stamp-2.png",
} as const;

export const SIGNATURE_ASSET_PATH = "/brand/signature.png";
