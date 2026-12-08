import { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { AboutBento } from "@/components/sections/AboutBento";
import { ProjectShowcase } from "@/components/sections/ProjectShowcase";
import {
  Achievements,
  Certifications,
  Education,
  Experience,
  Skills,
} from "@/components/sections/Sections";
import {
  getAchievements,
  getCertifications,
  getEducation,
  getExperiences,
  getProfile,
  getProjects,
  getSkillGraph,
  getStats,
} from "@/server/content";

async function Home() {
  const [profile, skills, experiences, projects, achievements, education, certifications, stats] =
    await Promise.all([
      getProfile(),
      getSkillGraph(),
      getExperiences(),
      getProjects(),
      getAchievements(),
      getEducation(),
      getCertifications(),
      getStats(),
    ]);

  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 text-center text-muted">
        <p>This portfolio is being set up. Please check back soon.</p>
      </main>
    );
  }

  const sections = [
    (profile.intro || profile.bio || profile.interests.length > 0 || stats.projects + stats.skills + stats.roles > 0) && "about",
    skills.groups.length > 0 && "skills",
    experiences.length > 0 && "experience",
    projects.length > 0 && "projects",
    achievements.length > 0 && "achievements",
    education.length > 0 && "education",
    "contact",
  ].filter((s): s is string => typeof s === "string");

  return (
    <>
      <Navbar name={profile.fullName} sections={sections} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero profile={profile} />
        <AboutBento profile={profile} stats={stats} />
        <Skills graph={skills} />
        <Experience items={experiences} />
        <ProjectShowcase items={projects} />
        <Achievements items={achievements} />
        <Education items={education} />
        <Certifications items={certifications} />
        <Contact email={profile.email} />
      </main>
      <footer className="border-t border-white/5 py-8 text-center text-xs text-muted">
        © {profile.fullName}
      </footer>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  );
}
