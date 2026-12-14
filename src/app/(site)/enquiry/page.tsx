import { redirect } from "next/navigation";
// "Other enquiries" now goes through the Contact form.
export default function EnquiryPage() {
  redirect("/contact");
}
