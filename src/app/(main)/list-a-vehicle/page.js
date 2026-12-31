"use client";

import { Suspense } from "react";

import { ListingWizardProvider } from "@/modules/vehicleListing/context/ListingWizardContext";
import { IndividualSinglePageListingForm } from "@/modules/vehicleListing/components/SinglePageListingForm";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

const ListAVehiclePage = () => {
  return (
    <ApprovedDealerRedirectGuard
      allowDealerIndividualFallback
      dealerPath="/listings/add-vehicle"
    >
      <Suspense fallback={null}>
        <ListingWizardProvider singlePage>
          <IndividualSinglePageListingForm />
        </ListingWizardProvider>
      </Suspense>
    </ApprovedDealerRedirectGuard>
  );
};

export default ListAVehiclePage;
