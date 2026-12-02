import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, type PostKind } from '@prisma/client';

const db = new PrismaClient();
const passwordHash = await bcrypt.hash('OpenLunkDemo2026!', 12);

const applicant = await db.user.upsert({
  where: { email: 'maya@example.test' },
  update: { role: 'APPLICANT', displayName: 'Maya Lin', username: 'maya_lin', passwordHash },
  create: {
    email: 'maya@example.test', username: 'maya_lin', passwordHash, displayName: 'Maya Lin', role: 'APPLICANT',
    applicantProfile: {
      create: {
        bio: 'Product designer and front-end builder. I share the decisions behind my work, from rough sketches to shipped interfaces.',
        skillsJson: JSON.stringify(['Design Systems', 'React', 'Figma', 'Accessibility']),
        experienceLevel: 'Senior',
      },
    },
  },
});
const company = await db.user.upsert({
  where: { email: 'team@linearity.example.test' },
  update: { role: 'COMPANY', displayName: 'Linearity Cloud', username: 'linearity_cloud', passwordHash },
  create: {
    email: 'team@linearity.example.test', username: 'linearity_cloud', passwordHash, displayName: 'Linearity Cloud', role: 'COMPANY',
    companyProfile: {
      create: {
        overview: 'A product team building calm software for complex finance workflows.',
        industry: 'Software', size: '51–200',
      },
    },
  },
});
await db.applicantProfile.upsert({ where: { userId: applicant.id }, update: {}, create: { userId: applicant.id } });
await db.companyProfile.upsert({ where: { userId: company.id }, update: {}, create: { userId: company.id } });
for (const user of await db.user.findMany({ where: { username: null } })) {
  const base = user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20).padEnd(3, '_');
  let username = base;
  let suffix = 1;
  while (await db.user.findUnique({ where: { username } })) username = `${base.slice(0, 20)}${suffix++}`;
  await db.user.update({ where: { id: user.id }, data: { username } });
}

const samplePosts: Array<{ authorId: string; kind: PostKind; formatLabel: string; title: string; body: string; tags: string[]; location?: string; remote?: boolean; compensationMin?: number; compensationMax?: number; currency?: string }> = [
  {
    authorId: applicant.id, kind: 'PORTFOLIO', formatLabel: 'Case study',
    title: 'Design Token Pipeline & Multi-Brand Theme Engine',
    body: 'I built a token compiler that keeps three product themes in sync. The interesting part was catching contrast regressions before release; we now run those checks in CI and review fewer one-off visual fixes.',
    tags: ['Design Systems', 'React', 'Figma'],
  },
  {
    authorId: applicant.id, kind: 'PORTFOLIO', formatLabel: 'Work update',
    title: 'What changed after five usability sessions',
    body: 'Our first onboarding flow asked too many questions at once. I watched five new users work through it, then split setup into smaller steps with clear progress. Completion improved in our next test round. Here are the choices that made the difference.',
    tags: ['Research', 'Product Design', 'Accessibility'],
  },
  {
    authorId: applicant.id, kind: 'PORTFOLIO', formatLabel: 'Project note',
    title: 'A keyboard-first review queue',
    body: 'This week I shipped a review queue designed around shortcuts and visible focus states. The goal was simple: help teams process routine requests without losing context or accessibility.',
    tags: ['UX', 'Accessibility', 'React'],
  },
  {
    authorId: company.id, kind: 'JOB', formatLabel: 'Job opening',
    title: 'Staff Product Designer',
    body: 'We are looking for a designer who enjoys making complex workflows feel clear. You will partner with engineering and research, share work early, and help shape a consistent product language.',
    tags: ['Product Design', 'Design Systems'], location: 'Remote', remote: true,
    compensationMin: 160000, compensationMax: 190000, currency: 'USD',
  },
  {
    authorId: company.id, kind: 'CULTURE', formatLabel: 'Team spotlight',
    title: 'Meet the people behind our design system',
    body: 'Our designers and engineers meet every Friday to review patterns that teams actually use. This month we simplified empty states, documented data tables, and removed two duplicate components.',
    tags: ['Team', 'Design Systems'],
  },
  {
    authorId: company.id, kind: 'UPDATE', formatLabel: 'Product update',
    title: 'A clearer way to review cash forecasts',
    body: 'We shipped a new forecast review view after learning that teams needed fewer context switches. Next we are testing how to make approvals easier to trace across departments.',
    tags: ['Product', 'Finance'],
  },
];
for (const sample of samplePosts) {
  const existing = await db.post.findFirst({ where: { authorId: sample.authorId, title: sample.title } });
  if (!existing) {
    const { tags, ...post } = sample;
    await db.post.create({ data: { ...post, tagsJson: JSON.stringify(tags) } });
  } else if (!existing.formatLabel) {
    await db.post.update({ where: { id: existing.id }, data: { formatLabel: sample.formatLabel } });
  }
}
await db.$disconnect();
console.log('Demo accounts: maya@example.test (Applicant), team@linearity.example.test (Company); password OpenLunkDemo2026!');
