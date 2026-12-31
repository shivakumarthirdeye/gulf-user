import LocalizedText from "@/components/i18n/LocalizedText";

const PageLoader = ({ label = "Loading..." }) => {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
        <LocalizedText>{label}</LocalizedText>
      </div>
    </div>
  );
};

export default PageLoader;
