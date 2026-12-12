import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";
import { EnquiryForm } from "@/components/property/EnquiryForm";
import { ContactButtons } from "@/components/property/ContactButtons";

export const metadata: Metadata = { title: "Contact", description: "Contact Jiwani Properties about a property in Pune or Yavatmal, or to arrange a site visit.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  return (
    <div className="container-x grid gap-14 py-20 lg:grid-cols-2">
      <div>
        <p className="eyebrow mb-3">{s.brand_name}</p>
        <h1 className="font-display text-5xl sm:text-7xl">{t.contact.title}</h1>
        <p className="mt-4 max-w-md text-lg text-slate">{t.contact.subtitle}</p>
        <ul className="mt-10 space-y-6">
          {s.phone && (
            <li className="flex gap-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-soft"><Phone className="h-5 w-5 text-accent" /></span>
              <div><p className="label mb-0.5">{t.contact.phone}</p><a className="text-lg font-medium" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></div>
            </li>
          )}
          {s.email && (
            <li className="flex gap-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-soft"><Mail className="h-5 w-5 text-accent" /></span>
              <div><p className="label mb-0.5">{t.contact.email}</p><a className="text-lg font-medium" href={`mailto:${s.email}`}>{s.email}</a></div>
            </li>
          )}
          {s.office_address && (
            <li className="flex gap-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-soft"><MapPin className="h-5 w-5 text-accent" /></span>
              <div><p className="label mb-0.5">{t.contact.office}</p><p className="text-lg font-medium">{s.office_address}</p></div>
            </li>
          )}
        </ul>
        <div className="mt-8 max-w-sm">
          <ContactButtons phone={s.phone} whatsapp={s.whatsapp} whatsappText={`Hi ${s.brand_name}, I would like to know about your properties.`} labels={{ whatsapp: t.enquiry.whatsapp, call: t.enquiry.call }} />
        </div>
      </div>
      <div className="card p-8">
        <h2 className="font-display mb-6 text-2xl">{t.enquiry.generalTitle}</h2>
        <EnquiryForm
          labels={{
            name: t.enquiry.name, phone: t.enquiry.phone, email: t.enquiry.email, message: t.enquiry.message,
            submit: t.enquiry.submit, sending: t.enquiry.sending, success: t.enquiry.success, error: t.enquiry.error, privacy: t.enquiry.privacy, broker: t.enquiry.broker,
          }}
        />
      </div>
    </div>
  );
}
