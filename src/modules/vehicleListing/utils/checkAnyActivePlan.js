import { checkActiveSubscriptionApi } from "@/modules/subscription/api/userSubscriptionApi";

const VEHICLE_CATEGORIES = ["CARS_BIKES", "COMMERCIAL_VEHICLES", "HEAVY_EQUIPMENT"];

export const checkAnyActivePlan = async () => {
  const results = await Promise.allSettled(
    VEHICLE_CATEGORIES.map((category) => checkActiveSubscriptionApi(category))
  );

  return results.some(
    (result) => result.status === "fulfilled" && result.value?.hasActivePlan
  );
};

export const getActiveBulkSubscriptionId = async () => {
  try {
    const result = await checkActiveSubscriptionApi("BULK_LISTING");
    return result?.hasActivePlan ? result.subscription?._id : null;
  } catch {
    return null;
  }
};