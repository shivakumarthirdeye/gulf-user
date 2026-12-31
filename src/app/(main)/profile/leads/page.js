"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import LeadResponseActions from "@/modules/leads/components/LeadResponseActions";
import { getReceivedLeadsApi } from "@/modules/leads/api/leadsApi";

const initials = (name = "") =>
  name
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value))
    : "-";

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-black uppercase ${
      status === "new"
        ? "bg-emerald-50 text-emerald-600"
        : "bg-slate-100 text-slate-500"
    }`}
  >
    {status || "new"}
  </span>
);

const LeadSourceBadges = ({ lead }) => (
  <>
    {lead.inquiryType === "seller_profile" ? (
      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-black uppercase text-blue-600">
        Seller Profile
      </span>
    ) : null}
    {lead.inquiryType === "advertisement" ? (
      <>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-black uppercase text-amber-600">
          Advertisement
        </span>
        {lead.contactMethod ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-black uppercase text-slate-600">
            {lead.contactMethod === "WHATSAPP" ? "WhatsApp" : "Call"}
          </span>
        ) : null}
      </>
    ) : null}
  </>
);

const ReceivedLeadsContent = () => {
  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState({ totalCount: 0, newTodayCount: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    getReceivedLeadsApi({ limit: 100 })
      .then((result) => {
        if (!isActive) return;
        setLeads(result.leads || []);
        setMeta({
          totalCount: result.totalCount || 0,
          newTodayCount: result.newTodayCount || 0,
        });
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Received Leads</h1>
          <p className="mt-2 text-base font-medium text-slate-500">
            {meta.totalCount} total leads - {meta.newTodayCount} new today
          </p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="animate-spin text-slate-400" />
              </div>
            ) : leads.length ? (
              <>
              <div className="divide-y divide-slate-100 xl:hidden">
                {leads.map((lead) => (
                  <article key={lead._id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        {initials(lead.customerName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="break-words font-bold text-slate-900">{lead.customerName}</p>
                            <p className="mt-1 text-xs font-medium text-slate-400">
                              {formatDateTime(lead.createdAt)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:justify-end">
                            <StatusBadge status={lead.status} />
                            <LeadSourceBadges lead={lead} />
                          </div>
                        </div>

                        <p className="mt-3 break-words text-sm font-semibold text-slate-700">
                          {lead.vehicleTitle || "-"}
                        </p>
                        {lead.businessName ? (
                          <p className="mt-1 break-words text-xs font-semibold text-slate-400">
                            {lead.businessName}
                          </p>
                        ) : null}
                        {lead.message ? (
                          <p className="mt-3 break-words text-sm leading-6 text-slate-500">
                            {lead.message}
                          </p>
                        ) : null}

                        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase text-slate-400">Mobile Number</p>
                            <p className="mt-1 whitespace-nowrap font-semibold text-slate-700">
                              {lead.mobileNumber || lead.customerPhone || "-"}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase text-slate-400">Email Address</p>
                            <p className="mt-1 break-all font-semibold text-slate-700">
                              {lead.email || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <LeadResponseActions lead={lead} />
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[17%]" />
                  <col className="w-[18%]" />
                  <col className="w-[18%]" />
                  <col className="w-[13%]" />
                  <col className="w-[17%]" />
                  <col className="w-[9%]" />
                  <col className="w-[8%]" />
                </colgroup>
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-4 font-semibold">Customer</th>
                    <th className="px-4 py-4 font-semibold">Enquiry</th>
                    <th className="px-4 py-4 font-semibold">Message</th>
                    <th className="px-4 py-4 font-semibold">Mobile Number</th>
                    <th className="px-4 py-4 font-semibold">Email Address</th>
                    <th className="px-4 py-4 font-semibold">Actions</th>
                    <th className="px-4 py-4 font-semibold">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((lead) => (
                    <tr key={lead._id}>
                      <td className="px-4 py-4 align-top">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                            {initials(lead.customerName)}
                          </span>
                          <div className="min-w-0">
                            <p className="break-words font-bold text-slate-900">{lead.customerName}</p>
                            <p className="whitespace-nowrap text-xs font-medium text-slate-400">{lead.customerPhone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="break-words font-medium text-slate-600">{lead.vehicleTitle}</p>
                        {lead.businessName ? (
                          <p className="mt-1 break-words text-xs font-semibold text-slate-400">
                            {lead.businessName}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap gap-2">
                          <StatusBadge status={lead.status} />
                          <LeadSourceBadges lead={lead} />
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top text-slate-400">
                        <p className="break-words leading-6">{lead.message}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 align-top font-medium text-slate-600">
                        {lead.mobileNumber}
                      </td>
                      <td className="break-all px-4 py-4 align-top font-medium text-slate-600">{lead.email}</td>
                      <td className="px-4 py-4 align-top">
                        <LeadResponseActions lead={lead} />
                      </td>
                      <td className="px-4 py-4 align-top font-medium text-slate-500">
                        {formatDateTime(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              </>
            ) : (
              <p className="py-16 text-center text-sm font-semibold text-slate-400">
                No leads received yet.
              </p>
            )}
          </div>
    </>
  );
};

export default function ReceivedLeadsPage() {
  return <ReceivedLeadsContent />;
}
