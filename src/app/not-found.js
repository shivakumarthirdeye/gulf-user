
import LocalizedText from "@/components/i18n/LocalizedText";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <section className="text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
          404
        </p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950"><LocalizedText>{"Page not found"}</LocalizedText></h1>
        <p className="mt-4 text-sm text-slate-500"><LocalizedText>{"The page you are looking for does not exist."}</LocalizedText></p>
        <Link
          href={ROUTES.HOME}
          className="mt-7 inline-flex rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        ><LocalizedText>{"Back to home"}</LocalizedText></Link>
      </section>
    </main>
  );
}
