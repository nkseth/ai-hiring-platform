import { redirect } from "next/navigation";

type Props = {
    params: { locale: string };
};

export default function Page({ params }: Props) {
    const locale = params?.locale ?? "en";
    // Redirect to the organization details page while preserving locale
    redirect(`/${locale}/dashboard/organization/details`);
}