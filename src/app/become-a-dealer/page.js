import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/sections/HeroSection";
import ProblemsSection from "@/components/sections/ProblemsSection";
import DealerBenefitsSection from "@/components/sections/DealerBenefitsSection";
import SimpleProcessSection from "@/components/sections/SimpleProcessSection";
import SuccessStoriesSection from "@/components/sections/SuccessStoriesSection";
import FaqSection from "@/components/sections/FaqSection";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

export default function BecomeADealerPage() {
  return (
    // <ApprovedDealerRedirectGuard>
    <>
      <Navbar />

      <main>
        <HeroSection />
        <ProblemsSection />
        <DealerBenefitsSection />
        <SimpleProcessSection />
        <SuccessStoriesSection />
        <FaqSection />
      </main>

      <Footer />
      </>
    /* </ApprovedDealerRedirectGuard> */
  );
}
