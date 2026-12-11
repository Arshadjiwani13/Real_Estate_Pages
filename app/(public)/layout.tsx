import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DemoBanner } from "@/components/site/DemoBanner";
import { getDictionary } from "@/lib/i18n/server";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getDictionary();
  return (
    <>
      <DemoBanner text={t.demo} />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
