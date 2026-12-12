import { adminListRates } from "@/lib/data";
import { RatesManager } from "@/components/admin/RatesManager";

// Fetching a locality walks several pages of the official site.
export const maxDuration = 60;

export default async function RatesPage() {
  const { rates, missing } = await adminListRates();
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Market rates</h1>
      <p className="mb-6 text-sm leading-relaxed text-slate">
        Government Ready Reckoner rates shown in the rates panel on the home page. <b>Fetch Pune rates</b> reads them directly from the{" "}
        <a href="https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=Pune" target="_blank" rel="noopener noreferrer" className="underline">IGR Maharashtra e-ASR page</a>{" "}
        for the major Pune and Pimpri-Chinchwad localities. A locality has many official sub-zones, so the panel shows their median, with the lowest and highest zone alongside.
        <b>Fetch Yavatmal rates</b> loads the list of places under Yavatmal taluka from the same page for you to choose from. Other places can be added by hand or imported from a sheet. The panel stays hidden until at least one visible row exists.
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
