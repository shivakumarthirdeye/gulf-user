"use client";

import { Suspense } from "react";

import { BulkVehicleWizardProvider } from "@/modules/vehicleListing/context/BulkVehicleWizardContext";
import { BulkSinglePageListingForm } from "@/modules/vehicleListing/components/SinglePageListingForm";
import ProtectedRoute from "@/routes/ProtectedRoute";

const AddBulkVehiclePage = () => {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <BulkVehicleWizardProvider singlePage>
          <BulkSinglePageListingForm />
        </BulkVehicleWizardProvider>
      </Suspense>
    </ProtectedRoute>
  );
};

export default AddBulkVehiclePage;
