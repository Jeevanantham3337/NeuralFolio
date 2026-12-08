import "dotenv/config";
import { count } from "drizzle-orm";
import { createDb, schema as s } from "../src/client";

/**
 * Placeholder content. Safe to re-run: each block only inserts when its table is
 * empty, so it never overwrites anything edited through the admin dashboard.
 */
const { db, client } = createDb(undefined, { max: 1 });

try {
  await db.transaction(async (tx) => {
    const empty = async (table: any) => ((await tx.select({ n: count() }).from(table))[0]?.n ?? 0) === 0;

    if (await empty(s.profile)) {
      await tx.insert(s.profile).values({
        id: 1,
        fullName: "Your Name",
        title: "Full-Stack & AI Engineer",
        description: "Engineer focused on turning complex problems into simple, reliable software.",
        heroHeadline: "Building intelligent products with code and curiosity.",
        heroSubtitle: "I design and ship web platforms, ML-powered features and cloud backends.",
        email: "you@example.com",
        linkedinUrl: "https://linkedin.com/in/your-handle",
        githubUrl: "https://github.com/your-handle",
        aboutIntro: "Engineer focused on turning complex problems into simple, reliable software.",
        aboutBio:
          "Placeholder biography. Replace this from the admin dashboard. Describe your background, what drives you and the kind of work you enjoy.",
        interests: ["Machine Learning", "Distributed Systems", "Developer Tools", "3D on the Web"],
      });
    }

    if (await empty(s.skillCategories)) {
      const data: Record<string, string[]> = {
        "Programming Languages": ["Python", "TypeScript", "Java", "SQL"],
        "AI / Machine Learning": ["PyTorch", "scikit-learn", "LLMs", "RAG"],
        "Backend Development": ["FastAPI", "Node.js", "REST", "Auth"],
        "Databases and Cloud": ["PostgreSQL", "Supabase", "GCP", "Docker"],
        "Frontend Development": ["React", "Next.js", "Tailwind CSS", "Three.js"],
        "Engineering Fundamentals": ["Data Structures", "System Design", "Testing", "Git"],
      };
      let ci = 0;
      for (const [name, list] of Object.entries(data)) {
        const [cat] = await tx.insert(s.skillCategories).values({ name, sortOrder: ci++ }).returning();
        await tx.insert(s.skills).values(list.map((n, i) => ({ categoryId: cat!.id, name: n, sortOrder: i })));
      }
    }

    if (await empty(s.experiences)) {
      const rows = [
        {
          company: "Example Corp",
          jobTitle: "Software Engineer",
          employmentType: "full_time" as const,
          location: "Remote",
          startDate: "2024-01-01",
          endDate: null,
          isCurrent: true,
          shortDescription: "Built and maintained customer-facing platform features.",
          resp: ["Designed REST APIs and data models", "Owned CI/CD and release quality"],
          ach: ["Cut page load time by 40%", "Led migration to typed API layer"],
          tech: ["TypeScript", "PostgreSQL", "Docker"],
        },
        {
          company: "Sample Labs",
          jobTitle: "ML Intern",
          employmentType: "internship" as const,
          location: "Bengaluru, IN",
          startDate: "2023-06-01",
          endDate: "2023-12-01",
          isCurrent: false,
          shortDescription: "Prototyped ML pipelines for document understanding.",
          resp: ["Trained and evaluated classification models"],
          ach: ["Improved F1 score by 12 points"],
          tech: ["Python", "PyTorch"],
        },
      ];
      for (const [i, { resp, ach, tech, ...e }] of rows.entries()) {
        const [exp] = await tx.insert(s.experiences).values({ ...e, sortOrder: i, status: "published" }).returning();
        const id = exp!.id;
        await tx.insert(s.experienceResponsibilities).values(resp.map((text, j) => ({ experienceId: id, text, sortOrder: j })));
        await tx.insert(s.experienceAchievements).values(ach.map((text, j) => ({ experienceId: id, text, sortOrder: j })));
        await tx.insert(s.experienceTechnologies).values(tech.map((name, j) => ({ experienceId: id, name, sortOrder: j })));
      }
    }

    if (await empty(s.projects)) {
      const rows = [
        { slug: "example-project-one", title: "Example Project One", category: "Web", featured: true, tech: ["Next.js", "PostgreSQL", "Tailwind"], status: "published" as const, short: "A short description of what this project does and why it matters." },
        { slug: "example-project-two", title: "Example Project Two", category: "AI", featured: true, tech: ["Python", "FastAPI", "LLM"], status: "published" as const, short: "Another placeholder project showcasing an AI-powered workflow." },
        { slug: "example-project-three", title: "Example Project Three", category: "Tools", featured: false, tech: ["TypeScript", "Node.js"], status: "published" as const, short: "A placeholder tooling project with a focus on developer experience." },
        { slug: "example-draft-project", title: "Example Draft (not public)", category: "Web", featured: false, tech: ["React"], status: "draft" as const, short: "Drafts never appear on the public site." },
      ];
      for (const [i, r] of rows.entries()) {
        const [p] = await tx
          .insert(s.projects)
          .values({
            slug: r.slug,
            title: r.title,
            category: r.category,
            isFeatured: r.featured,
            status: r.status,
            sortOrder: i,
            shortDescription: r.short,
            detailedDescription: "Placeholder detailed description.",
            problemStatement: "Placeholder problem statement.",
            solution: "Placeholder solution.",
            technicalImplementation: "Placeholder technical implementation.",
            publishedAt: r.status === "published" ? new Date() : null,
          })
          .returning();
        await tx.insert(s.projectTechnologies).values(r.tech.map((name, j) => ({ projectId: p!.id, name, sortOrder: j })));
      }
    }

    if (await empty(s.achievements)) {
      await tx.insert(s.achievements).values([
        { title: "Hackathon Finalist", organization: "Example Hack", awardedOn: "2024-03-01", description: "Top 10 out of 400 teams.", sortOrder: 0, status: "published" },
        { title: "Dean's List", organization: "Example University", awardedOn: "2023-05-01", description: "Awarded for academic excellence.", sortOrder: 1, status: "published" },
      ]);
    }

    if (await empty(s.certifications)) {
      await tx.insert(s.certifications).values([
        { title: "Cloud Practitioner", organization: "Example Cloud", issuedOn: "2024-02-01", sortOrder: 0, status: "published" },
        { title: "Deep Learning Specialization", organization: "Example Academy", issuedOn: "2023-08-01", sortOrder: 1, status: "published" },
      ]);
    }

    if (await empty(s.education)) {
      await tx.insert(s.education).values({
        institution: "Example University",
        degree: "B.Tech",
        specialization: "Computer Science",
        score: "CGPA 8.5 / 10",
        startYear: 2020,
        endYear: 2024,
        description: "Focus on algorithms, databases and machine learning.",
        sortOrder: 0,
        status: "published",
      });
    }
  });
  console.log("Seed complete.");
} finally {
  await client.end();
}
