export type AgendaDayTemporalState = "past" | "today" | "future";

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getAgendaDayTemporalState(
  dayDate: Date,
  referenceDate: Date = new Date()
): AgendaDayTemporalState {
  const targetKey = toLocalDateKey(dayDate);
  const todayKey = toLocalDateKey(referenceDate);
  if (targetKey < todayKey) return "past";
  if (targetKey === todayKey) return "today";
  return "future";
}

export function isAgendaDayPast(
  dayDate: Date,
  referenceDate: Date = new Date()
): boolean {
  return getAgendaDayTemporalState(dayDate, referenceDate) === "past";
}

export function getAgendaWeekHeaderBgClass(state: AgendaDayTemporalState): string {
  switch (state) {
    case "past":
      return "bg-slate-200/85";
    case "today":
      return "bg-blue-50/90 border-b-2 border-b-[#1a73e8]";
    case "future":
      return "bg-[#ede8e8]";
  }
}

export function getAgendaWeekColumnBgClass(
  state: AgendaDayTemporalState,
  holiday: "full" | "half" | "none" | undefined,
  isMoving: boolean
): string {
  if (isMoving) {
    return state === "past"
      ? "bg-[repeating-linear-gradient(-45deg,#f1f5f9,#f1f5f9_6px,#e6ebf1_6px,#e6ebf1_12px)] hover:bg-emerald-50/70"
      : "hover:bg-emerald-50/70";
  }
  if (state === "past") {
    return "bg-[repeating-linear-gradient(-45deg,#f4f6f8,#f4f6f8_6px,#e8edf3_6px,#e8edf3_12px)] hover:brightness-[0.985]";
  }
  if (state === "today") {
    return "bg-blue-50/25 hover:bg-blue-50/45";
  }
  if (holiday === "full") {
    return "bg-slate-50/90 hover:bg-blue-50/30";
  }
  if (holiday === "half") {
    return "bg-slate-50/40 hover:bg-blue-50/30";
  }
  return "bg-white hover:bg-blue-50/25";
}
