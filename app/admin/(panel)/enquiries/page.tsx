import { adminListEnquiries } from "@/lib/data";
import { EnquiryList } from "@/components/admin/EnquiryList";

export default async function EnquiriesPage() {
  const enquiries = await adminListEnquiries();
  return (
    <div>
      <h1 className="font-display text-3xl">Enquiries</h1>
      <p className="mb-6 text-sm text-slate">Messages from the website. Reply by WhatsApp or phone, then mark as contacted.</p>
      <EnquiryList enquiries={enquiries} />
    </div>
  );
}
