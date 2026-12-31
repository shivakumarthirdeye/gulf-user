"use client";

import { downloadInvoicePdf } from "@/utils/downloadInvoice";
import { ArrowLeft, Pencil, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ROUTES } from "@/constants/routes";
import AdCreationWizard from "@/modules/advertisement/components/AdCreationWizard";
import { getMyAdvertisementByIdApi } from "@/modules/advertisement/api/advertisementApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import {
  DetailView,
  categoryConfig,
} from "../page";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

const AdvertisementDetailContent = () => {
  const params = useParams();
  const advertisementId = params?.advertisementId;
  const { user } = useAuth();
  const [advertisement, setAdvertisement] = useState(null);
  const [device, setDevice] = useState("desktop");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const detail = await getMyAdvertisementByIdApi(advertisementId);

        if (!isActive) return;

        setAdvertisement(detail);
      } catch (error) {
        if (!isActive) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to load advertisement",
        );
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    if (advertisementId) {
      loadData();
    }

    return () => {
      isActive = false;
    };
  }, [advertisementId]);

  const handleDownloadInvoice = async () => {
    try {
      await downloadInvoicePdf(`/payments/advertisements/${advertisement?._id}/invoice/download`, advertisement?.advertisementId || "invoice");
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                href={ROUTES.MY_ADVERTISEMENTS}
                className="mb-4 inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:text-blue-600"
              >
                <ArrowLeft size={16} />
                Back
              </Link>
              <h1 className="text-2xl font-semibold text-slate-950">
                Advertisement Management
              </h1>
              <p className="mt-1 text-base font-medium text-slate-500">
                {advertisement
                  ? categoryConfig[advertisement.category]?.detailTitle || "Advertisement Preview"
                  : "Advertisement Preview"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className="inline-flex h-12 items-center gap-3 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
            >
              {advertisement?.status === "EXPIRED" ? (
                <RotateCcw size={20} />
              ) : advertisement?.status === "REJECTED" ? (
                <Pencil size={20} />
              ) : (
                <Plus size={20} />
              )}
              {advertisement?.status === "EXPIRED"
                ? "Renew Advertisement"
                : advertisement?.status === "REJECTED"
                ? "Edit & Resubmit"
                : "Create Ad"}
            </button>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center font-semibold text-slate-400">
              Loading advertisement...
            </div>
          ) : errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-600">
              {errorMessage}
            </div>
          ) : advertisement ? (
            <DetailView
              ad={advertisement}
              device={device}
              onDeviceChange={setDevice}
              onDownloadInvoice={handleDownloadInvoice}
            />
          ) : null}
      {isWizardOpen ? (
        <AdCreationWizard
          draftAdvertisement={advertisement?.status === "REJECTED" ? advertisement : null}
          renewalAdvertisement={advertisement?.status === "EXPIRED" ? advertisement : null}
          initialStep={advertisement?.status === "REJECTED" ? 1 : null}
          user={user}
          onClose={() => {
            setIsWizardOpen(false);
            if (advertisementId) {
              getMyAdvertisementByIdApi(advertisementId)
                .then(setAdvertisement)
                .catch(() => {});
            }
          }}
        />
      ) : null}
    </>
  );
};

export default function MyAdvertisementDetailPage() {
  return (
    <ApprovedDealerRedirectGuard allowExpiredDealerAccess dealerPath="/advertisements">
      <AdvertisementDetailContent />
    </ApprovedDealerRedirectGuard>
  );
}
