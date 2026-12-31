import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import CompareTray from "@/modules/compare/components/CompareTray";
import { SearchNavigationMain, SearchNavigationProvider } from "@/modules/search/SearchNavigation";

const MainLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-white">
      <SearchNavigationProvider>
        <Navbar />
        <SearchNavigationMain>{children}</SearchNavigationMain>
        <Footer />
        <CompareTray />
      </SearchNavigationProvider>
    </div>
  );
};

export default MainLayout;
