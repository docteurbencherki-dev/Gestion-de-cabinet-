export const ODONTOGRAM_DETAIL_MAIN_PADDING_CLASS = "p-3 sm:p-4 md:px-4 md:py-5";
export const ODONTOGRAM_DETAIL_ROW_GAP_CLASS = "gap-3 sm:gap-3 md:gap-3";
export const ODONTOGRAM_RIGHT_COLUMN_CLASS =
  "hidden md:flex md:w-[196px] lg:w-[228px] shrink-0";
export const SPECIALTY_SECTION_DIVIDER_BAND_BASE_CLASS =
  "-mx-3 sm:-mx-4 md:-mx-4 my-5 sm:my-6 h-4 sm:h-5 w-auto border-y border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(15,23,42,0.14)]";

export function getSpecialtySectionDividerBandClass(headerBgClass: string): string {
  return `${SPECIALTY_SECTION_DIVIDER_BAND_BASE_CLASS} ${headerBgClass}`.trim();
}

export function getSpecialtyBigLabelSizeClass(
  protheseSubType?: string,
  esthetiqueSubType?: string,
  sectionTitle?: string
): string {
  if (
    protheseSubType === "Implant" ||
    protheseSubType === "Bridge" ||
    esthetiqueSubType === "Facette"
  ) {
    return "text-[30px] lg:text-[36px] xl:text-[40px]";
  }

  if (protheseSubType === "Prothèse totale") {
    return "text-[26px] lg:text-[32px] xl:text-[34px]";
  }

  if (protheseSubType === "Prothèse partielle") {
    return "text-[23px] lg:text-[28px] xl:text-[30px]";
  }

  if (esthetiqueSubType === "Bijou dentaire") {
    return "text-[24px] lg:text-[30px] xl:text-[32px]";
  }

  if (
    esthetiqueSubType === "Blanchiment" ||
    esthetiqueSubType === "Composite esthétique"
  ) {
    return "text-[21px] lg:text-[25px] xl:text-[26px]";
  }

  if (esthetiqueSubType === "Gingivoplastie") {
    return "text-[17px] lg:text-[20px] xl:text-[21px]";
  }

  if (sectionTitle && sectionTitle.toLowerCase().includes("parodont")) {
    return "text-[17px] lg:text-[20px] xl:text-[21px]";
  }

  return "text-[23px] lg:text-[28px] xl:text-[30px]";
}
