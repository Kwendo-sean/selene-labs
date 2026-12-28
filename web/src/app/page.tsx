import { SmoothScroll } from "@/components/SmoothScroll";
import { Masthead } from "@/components/Masthead";
import { Opening } from "@/components/Opening";
import { Statement } from "@/components/Statement";
import { Index } from "@/components/Index";
import { Chapter } from "@/components/Chapter";
import { Studio } from "@/components/Studio";
import { Engage } from "@/components/Engage";
import { Colophon } from "@/components/Colophon";
import { projects } from "@/content/site";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Masthead total={projects.length} />

      <main>
        <Opening />
        <Statement />
        <Index projects={projects} />

        {projects.map((project, i) => (
          <Chapter key={project.index} project={project} n={i + 1} />
        ))}

        <Studio />
        <Engage />
      </main>

      <Colophon />
    </>
  );
}
