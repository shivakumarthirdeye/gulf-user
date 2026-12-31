"use client";

import { ArrowDownLeft, ArrowUpRight, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { getMyWalletTransactionsApi } from "@/modules/wallet/api/walletApi";
import Link from "next/link";

const formatCurrency = (value, currency = "BHD") =>
  `${currency} ${(Number(value) || 0).toFixed(3)}`;

const formatDateTime = (value) => {
  if (!value) return { date: "-", time: "" };

  const date = new Date(value);

  return {
    date: new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date),
  };
};

const formatType = (value = "") =>
  value
    .toLowerCase()
    .split("_")
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");

const getDescriptionCategory = (transaction) => {
  if (transaction.type?.includes("ADVERTISEMENT")) return "Advertisements";
  if (transaction.type?.includes("WITHDRAWAL")) return "Withdrawals";
  if (transaction.referenceModel === "VehicleListing") return "Listings";
  return "Wallet";
};

const exportTransactionsCsv = (transactions) => {
  const rows = [
    ["Date", "Type", "Direction", "Amount", "Description", "Status"],
    ...transactions.map((transaction) => [
      transaction.createdAt || "",
      transaction.type || "",
      transaction.direction || "",
      transaction.amount || 0,
      transaction.description || "",
      transaction.status || "",
    ]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "wallet-transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const TransactionRow = ({ transaction }) => {
  const isCredit = transaction.direction === "CREDIT";
  const date = formatDateTime(transaction.createdAt);

  return (
    <tr className="border-b border-slate-100 last:border-b-0">
      <td className="px-5 py-4">
        <p className="font-black text-slate-950">{date.date}</p>
        <p className="mt-1 text-xs font-medium text-slate-400">{date.time}</p>
      </td>
      <td className="px-5 py-4">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black ${
            isCredit ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-500"
          }`}
        >
          {isCredit ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
          {isCredit ? "Credit" : "Debit"}
        </span>
      </td>
      <td
        className={`px-5 py-4 text-base font-black ${
          isCredit ? "text-emerald-500" : "text-red-500"
        }`}
      >
        {isCredit ? "+" : "-"}
        {formatCurrency(transaction.amount, transaction.currency)}
      </td>
      <td className="px-5 py-4">
        <p className="font-black text-slate-950">
          {transaction.description || formatType(transaction.type)}
        </p>
        <p className="mt-1 text-sm font-medium text-slate-400">
          {getDescriptionCategory(transaction)}
        </p>
      </td>
    </tr>
  );
};

const WalletTransactionsContent = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const transactionData = await getMyWalletTransactionsApi({ page, limit: 8 });

        if (!isActive) return;

        setTransactions(transactionData?.items || []);
        setPagination(transactionData?.pagination || null);
      } catch (error) {
        if (!isActive) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to load wallet transactions",
        );
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadData();

    return () => {
      isActive = false;
    };
  }, [page]);

  const pageNumbers = useMemo(() => {
    const totalPages = pagination?.totalPages || 1;
    return Array.from({ length: Math.min(totalPages, 3) }, (_, index) => index + 1);
  }, [pagination]);

  return (
    <>
          <div className="mb-6 sm:mb-10">
            <h1 className="text-2xl font-semibold text-slate-950">My Wallet</h1>
            <p className="mt-1 text-base font-medium text-slate-500">
              <Link href="/profile/wallet">My Wallet</Link>&nbsp; &gt; Transactions
            </p>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-5 sm:px-6">
              <div>
                <h2 className="text-xl font-black text-slate-950">
                  Wallet Transaction History
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-400">
                  Showing {transactions.length} transactions
                </p>
              </div>
              <button
                type="button"
                onClick={() => exportTransactionsCsv(transactions)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-500 sm:w-auto"
                disabled={!transactions.length}
              >
                <Download size={16} />
                Export
              </button>
            </div>

            {isLoading ? (
              <div className="py-20 text-center font-semibold text-slate-400">
                Loading transactions...
              </div>
            ) : errorMessage ? (
              <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
                {errorMessage}
              </div>
            ) : transactions.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead>
                      <tr className="bg-slate-50 text-xs font-black uppercase tracking-wide text-slate-400">
                        <th className="px-5 py-4">Date & Time</th>
                        <th className="px-5 py-4">Type</th>
                        <th className="px-5 py-4">Amount</th>
                        <th className="px-5 py-4">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <TransactionRow key={transaction._id} transaction={transaction} />
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="text-sm font-medium text-slate-400">
                    Showing {transactions.length} of {pagination?.totalItems || transactions.length} transactions
                  </p>
                  <div className="flex gap-2">
                    {pageNumbers.map((pageNumber) => (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => setPage(pageNumber)}
                        className={`h-9 w-9 rounded-xl text-sm font-black ${
                          page === pageNumber
                            ? "bg-blue-600 text-white"
                            : "border border-slate-200 text-slate-500"
                        }`}
                      >
                        {pageNumber}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-20 text-center">
                <p className="text-lg font-black text-slate-950">No transactions yet</p>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Wallet credits and withdrawals will appear here.
                </p>
              </div>
            )}
          </section>
    </>
  );
};

export default function WalletTransactionsPage() {
  return <WalletTransactionsContent />;
}
