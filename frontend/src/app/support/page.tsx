import SupportHero from "@/components/support/SupportHero";
import Faq from "@/components/ui/Faq";

export default function SupportPage() {
    return (
        <main className="w-full min-h-screen pt-8 sm:pt-20">
            <SupportHero />
            <Faq page="support" />
        </main>
    );
}
