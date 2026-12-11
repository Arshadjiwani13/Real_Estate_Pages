import { adminListRates } from "@/lib/data";
import { RatesManager } from "@/components/admin/RatesManager";

export default async function RatesPage() {
  const { rates, missing } = await adminListRates();
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Market rates</h1>
      <p className="mb-6 text-sm text-slate">
        Government Ready Reckoner rates shown in the price ticker on the home page. Enter figures from the official{" "}
        <a href="https://igrmaharashtra.gov.in" target="_blank" rel="noopener noreferrer" className="underline">IGR Maharashtra</a>{" "}
        Annual Statement of Rates (e-ASR). The ticker stays hidden until at least one visible row exists.
      </p>
      {missing ? (
        <div className="card p-6 text-sm">
          <p className="font-semibold">One-time setup needed</p>
          <p className="mt-1 text-slate">
            The rates table does not exist yet. In Supabase, open <b>SQL Editor</b>, paste the contents of{" "}
            <code className="rounded bg-mist px-1">supabase/migrations/0002_market_rates.sql</code> and click <b>Run</b>. Then reload this page.
          </p>
        </div>
      ) : (
        <RatesManager rates={rates} />
      )}
    </div>
  );
}
