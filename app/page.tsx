import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import StackStrip from "@/components/StackStrip";
import Problem from "@/components/Problem";
import WhyNow from "@/components/WhyNow";
import HowItWorks from "@/components/HowItWorks";
import TokenEfficiency from "@/components/TokenEfficiency";
import WedgeMoat from "@/components/WedgeMoat";
import Features from "@/components/Features";
import Metrics from "@/components/Metrics";
import WaitlistCta from "@/components/WaitlistCta";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <StackStrip />
        <Problem />
        <WhyNow />
        <HowItWorks />
        <TokenEfficiency />
        <WedgeMoat />
        <Features />
        <Metrics />
        <WaitlistCta />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
