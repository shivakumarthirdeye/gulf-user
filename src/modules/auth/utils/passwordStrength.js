export const getPasswordStrength = (password = "") => {
  if (!password) {
    return { score: 0, label: "", color: "bg-slate-200" };
  }

  let score = 0;

  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return { score, label: "Weak", color: "bg-red-500" };
  }

  if (score <= 4) {
    return { score, label: "Medium", color: "bg-orange-500" };
  }

  return { score, label: "Strong", color: "bg-emerald-500" };
};