import { adminListRates } from "@/lib/data";
import { RatesManager } from "@/components/admin/RatesManager";

export default async function RatesPage() {
  const { rates, missing } = await adminListRates();
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Market rates</h1>
      <p className="mb-6 text-sm leading-relaxed text-slate">
        Government Ready Reckoner rates shown in the price ticker on the home page. The official figures are published by{" "}
        <a href="https://igrmaharashtra.gov.in" target="_blank" rel="noopener noreferrer" className="underline">IGR Maharashtra</a>{" "}
        (Annual Statement of Rates, e-ASR) once a year, zone by zone, with no downloadable file — so the quickest route is to note them in a sheet once and import the whole sheet here.
        A locality usually has several zones; enter the zone that best represents it and keep its number in the Zone column. The ticker stays hidden until at least one visible row exists.
      </p>
      {missing ? (
        <div className="card p-6 text-sm">
          <p className="font-semibold">One-time setup needed</p>
          <p className="mt-1 text-slate">
            The rates table does not exist yet. In Supabase, open <b>SQL Editor</b>, paste the contents of{" "}
            <code className="rounded bg-mist px-1">supabase/migrations/0003_rates_linkonly_broker.sql</code> and click <b>Run</b>. Then reload this page.
          </p>
        </div>
      ) : (
        <RatesManager rates={rates} />
      )}
    </div>
  );
}
