"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getOpenPositions } from "@/modules/career/api/careerApi";

export default function OpenPositions() {
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getOpenPositions();
        setPositions(data);
        if (data.length > 0) setOpenId(data[0]._id);
      } catch (err) {
        setError("Couldn't load open positions right now.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = (id) => setOpenId((prev) => (prev === id ? null : id));

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h2 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6"><LocalizedText>{"Open Positions"}</LocalizedText></h2>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      )}

      {error && <p className="text-red-500 text-sm">{error}</p>}

      {!loading && !error && positions.length === 0 && (
        <p className="text-gray-500 text-sm"><LocalizedText>{"No open positions right now. Check back soon."}</LocalizedText></p>
      )}

      <div className="space-y-3">
        {positions.map((pos) => {
          const isOpen = openId === pos._id;
          return (
            <div
              key={pos._id}
              className="border border-gray-200 rounded-xl overflow-hidden bg-white"
            >
              <button
                onClick={() => toggle(pos._id)}
                className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-4 text-start"
              >
                <span className="font-semibold text-gray-900 text-sm sm:text-base">
                  <LocalizedText>{pos.title}</LocalizedText>
                </span>
                <span
                  className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    isOpen ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-6 pb-4 border-t border-gray-100 pt-3">
                  <p className="text-gray-500 text-sm leading-relaxed"><LocalizedText>{pos.description}</LocalizedText></p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}