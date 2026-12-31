import LanguageSelector from "@/components/layout/LanguageSelector";

export default function AuthLayout({ children }) {
  return (
    <>
      <div className="fixed end-3 top-3 z-[60] sm:end-6 sm:top-5">
        <LanguageSelector />
      </div>
      {children}
    </>
  );
}
