import { PricingSection } from "@/components/pricing-section"

export const metadata = {
  title: "Hinnoittelu",
  description:
    "Yrityslisenssi 149 € kertamaksu tai kuukausipaketit. 7 päivän maksuton kokeilu ilman korttia.",
}

export default function PricingPage() {
  return (
    <main>
      <PricingSection titleAs="h1" />
    </main>
  )
}
