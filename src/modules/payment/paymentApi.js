import apiClient from "@/services/apiClient";

export const getPaymentStatusApi = async (paymentId) => {
  console.log("========== PAYMENT STATUS API ==========");
  console.log("Payment ID:", paymentId);
  console.log(
    "Request URL:",
    `${apiClient.defaults.baseURL}/payments/${paymentId}/status`
  );
  console.log("========================================");

  if (!paymentId) {
    throw new Error("Payment ID is missing");
  }

  const response = await apiClient.get(
    `/payments/${paymentId}/status`
  );

  console.log("Payment Status Response:", response.data);

  return response.data.data;
};