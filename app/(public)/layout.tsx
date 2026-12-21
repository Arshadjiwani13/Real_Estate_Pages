import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DemoBanner } from "@/components/site/DemoBanner";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { SourceCapture } from "@/components/site/SourceCapture";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  return (
    <>
      <SourceCapture />
      <DemoBanner text={t.demo} />
      <Header />
      <main>{children}</main>
      <Footer />
      <WhatsAppFloat whatsapp={s.whatsapp} text={t.wa.greeting(s.brand_name)} label={t.wa.float} />
    </>
  );
}
