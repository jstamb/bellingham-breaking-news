import { MetadataRoute } from 'next';
import { unstable_cache } from 'next/cache';
import prisma from '@/lib/prisma';

// Keep dynamic so Docker builds without DATABASE_URL never bake an empty sitemap;
// DB reads are cached for 1h via unstable_cache and invalidated via revalidateTag('posts').
export const dynamic = 'force-dynamic';

const fetchSitemapPosts = unstable_cache(
  async () => {
    return prisma.post.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: 'desc' },
      select: {
        slug: true,
        updatedAt: true,
        category: true,
      },
    });
  },
  ['sitemap-posts'],
  { revalidate: 3600, tags: ['posts'] }
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bellinghambreakingnews.com';

  // Static pages (always included)
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/news`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // Try to get posts from database
  let posts: { slug: string; updatedAt: Date | string; category: string }[] = [];
  try {
    posts = await fetchSitemapPosts();
  } catch {
    // Database not available during build, return only static pages
    return staticPages;
  }

  // Category pages
  const categories = [...new Set(posts.map((p) => p.category.toLowerCase()))];
  const categoryPages: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${siteUrl}/category/${category}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  // Post pages
  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/news/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticPages, ...categoryPages, ...postPages];
}
