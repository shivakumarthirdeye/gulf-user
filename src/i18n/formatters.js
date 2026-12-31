export const formatDaysAgo = (value, language = "en") => {
  const days = Math.max(0, Math.floor(Number(value) || 0));
  if (language !== "ar") return days === 0 ? "Today" : `${days} Day${days === 1 ? "" : "s"} ago`;
  if (days === 0) return "اليوم";
  if (days === 1) return "منذ يوم واحد";
  if (days === 2) return "منذ يومين";
  const plural = new Intl.PluralRules("ar").select(days);
  return `منذ ${days} ${plural === "few" ? "أيام" : plural === "many" ? "يومًا" : "يوم"}`;
};
