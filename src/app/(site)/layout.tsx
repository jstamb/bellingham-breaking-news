import { unstable_cache } from 'next/cache';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BreakingNewsBanner from '@/components/news/BreakingNewsBanner';
import prisma from '@/lib/prisma';

export const revalidate = 3600;

const fetchBreakingNews = unstable_cache(
  async () => {
    return prisma.post.findFirst({
      where: {
        isPublished: true,
        isBreaking: true,
      },
      orderBy: { publishedAt: 'desc' },
      select: {
        slug: true,
        title: true,
      },
    });
  },
  ['breaking-news'],
  { revalidate: 3600, tags: ['posts'] }
);

async function getBreakingNews() {
  try {
    return await fetchBreakingNews();
  } catch {
    // Database not available during build
    return null;
  }
}

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const breakingNews = await getBreakingNews();

  return (
    <div className="min-h-screen flex flex-col">
      {breakingNews && <BreakingNewsBanner post={breakingNews} />}
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
