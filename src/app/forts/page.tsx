import type { Metadata } from "next";
import FortArchive from "@/components/fort-archive";
import Reveal from "@/components/reveal";
import { SectionHeading } from "@/components/ui";
import { getForts } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Fort Archive",
  description:
    "Every fort in My Fort Diaries — royal capitals, sea forts, land forts and trekking summits across Maharashtra.",
};

export default async function FortsPage() {
  const forts = await getForts();

  return (
    <div className="relative">
      <section className="relative border-b border-gold/20 bg-[#1a110d] pb-14 pt-20">
        <div className="grain absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-[1400px] px-6 lg:px-10">
          <Reveal>
            <SectionHeading
              eyebrow="The complete atlas"
              title="The Fort Archive"
              intro="Every fort charted in this diary, whether or not it has been climbed. Each chapter carries its history, its ground and its gallery; visited forts also carry a personal memory."
            />
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10">
        <FortArchive forts={forts} />
      </section>
    </div>
  );
}
