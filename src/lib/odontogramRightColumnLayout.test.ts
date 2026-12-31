import test from "node:test";
import assert from "node:assert/strict";
import {
  ODONTOGRAM_DETAIL_MAIN_PADDING_CLASS,
  ODONTOGRAM_DETAIL_ROW_GAP_CLASS,
  ODONTOGRAM_RIGHT_COLUMN_CLASS,
  SPECIALTY_SECTION_DIVIDER_BAND_BASE_CLASS,
  getSpecialtyBigLabelSizeClass,
  getSpecialtySectionDividerBandClass,
} from "./odontogramRightColumnLayout";

test("right column layout matches the odontogram big tooth number space", () => {
  assert.equal(
    ODONTOGRAM_RIGHT_COLUMN_CLASS,
    "hidden md:flex md:w-[196px] lg:w-[228px] shrink-0"
  );
  assert.equal(ODONTOGRAM_DETAIL_ROW_GAP_CLASS, "gap-3 sm:gap-3 md:gap-3");
  assert.equal(ODONTOGRAM_DETAIL_MAIN_PADDING_CLASS, "p-3 sm:p-4 md:px-4 md:py-5");
});

test("specialty label typography scales within the 196px/228px column without overflow", () => {
  assert.equal(
    getSpecialtyBigLabelSizeClass("Prothèse totale"),
    "text-[26px] lg:text-[32px] xl:text-[34px]"
  );
  assert.equal(
    getSpecialtyBigLabelSizeClass("Prothèse partielle"),
    "text-[23px] lg:text-[28px] xl:text-[30px]"
  );
  assert.equal(
    getSpecialtyBigLabelSizeClass("Bridge"),
    "text-[30px] lg:text-[36px] xl:text-[40px]"
  );
  assert.equal(
    getSpecialtyBigLabelSizeClass(undefined, "Gingivoplastie"),
    "text-[17px] lg:text-[20px] xl:text-[21px]"
  );
});

test("specialty section separator renders a wide full-bleed themed band instead of a thin hairline", () => {
  const cls = getSpecialtySectionDividerBandClass("bg-[#0f766e]");
  assert.ok(cls.includes("h-4 sm:h-5"));
  assert.ok(!cls.includes("h-[2px]"));
  assert.ok(cls.includes("-mx-3 sm:-mx-4 md:-mx-4"));
  assert.ok(cls.includes("bg-[#0f766e]"));
  assert.equal(
    SPECIALTY_SECTION_DIVIDER_BAND_BASE_CLASS.includes("h-4 sm:h-5"),
    true
  );
});
