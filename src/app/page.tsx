import Backdrop from "@/components/Backdrop";
import Hero from "@/components/Hero";
import Works from "@/components/Works";
import Testimonials from "@/components/Testimonials";
import TasteNotes from "@/components/TasteNotes";
import Footer from "@/components/Footer";
import ReelPlayer from "@/components/ReelPlayer";
import { reelOrder, reelsEnabled } from "@/content/reels";

export default function Home() {
  return (
    <>
      {/* Content layers — each sticky so they stack and slide over the footer below */}
      <div data-reel-bounds className="relative z-10 bg-background">
        {/* Dashed guide lines behind the sections */}
        <Backdrop />
        <Hero />
        <Works />
        <Testimonials />
        <TasteNotes />
      </div>
      <Footer />
      {reelsEnabled && <ReelPlayer reels={reelOrder} browse startAt="#works" />}
    </>
  );
}
