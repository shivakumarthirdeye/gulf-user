import { useLanguage } from "@/context/LanguageContext";

const ToggleGroupField = ({ value, onChange, options, error, showDivider = false }) => {
  const { st } = useLanguage();
  return (
    <div className={`relative grid grid-cols-2 gap-1 rounded-xl border bg-slate-100 p-1 ${showDivider ? "" : "min-[420px]:flex min-[420px]:flex-wrap"} ${error ? "border-red-400 ring-2 ring-red-400 ring-offset-1" : "border-slate-200"}`}>
      {showDivider && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-slate-300" />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`min-h-10 min-w-0 flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition-colors duration-150 ${showDivider ? "" : "min-[420px]:min-w-[92px]"} sm:min-h-0 ${
            value === option.value ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-white"
          }`}
        >
          {st(option.label)}
        </button>
      ))}
    </div>
  );
};

export default ToggleGroupField;
