"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("./generated/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seeding...');
    if (process.env.NODE_ENV === 'development') {
        console.log('🧹 Cleaning existing data...');
        await prisma.blogAnalytics.deleteMany();
        await prisma.blogView.deleteMany();
        await prisma.blogLike.deleteMany();
        await prisma.blogComment.deleteMany();
        await prisma.blogMedia.deleteMany();
        await prisma.blogTag.deleteMany();
        await prisma.blogVersion.deleteMany();
        await prisma.blogSchedule.deleteMany();
        await prisma.blog.deleteMany();
        await prisma.tag.deleteMany();
        await prisma.category.deleteMany();
        await prisma.blogSettings.deleteMany();
    }
    console.log('📂 Creating categories...');
    const categories = await Promise.all([
        prisma.category.create({
            data: {
                name: 'Technology',
                slug: 'technology',
                description: 'Technology related articles and tutorials',
                organizationId: null,
                color: '#3B82F6',
                icon: 'tech',
                isActive: true,
                sortOrder: 1,
                createdBy: 'system',
                metaTitle: 'Technology Articles',
                metaDescription: 'Latest technology articles, tutorials and news'
            }
        }),
        prisma.category.create({
            data: {
                name: 'Business',
                slug: 'business',
                description: 'Business strategy, entrepreneurship and leadership',
                organizationId: null,
                color: '#10B981',
                icon: 'business',
                isActive: true,
                sortOrder: 2,
                createdBy: 'system',
                metaTitle: 'Business Articles',
                metaDescription: 'Business insights, strategies and entrepreneurship guides'
            }
        }),
        prisma.category.create({
            data: {
                name: 'Lifestyle',
                slug: 'lifestyle',
                description: 'Lifestyle, health and personal development',
                organizationId: null,
                color: '#F59E0B',
                icon: 'lifestyle',
                isActive: true,
                sortOrder: 3,
                createdBy: 'system',
                metaTitle: 'Lifestyle Articles',
                metaDescription: 'Lifestyle tips, health advice and personal development'
            }
        }),
        prisma.category.create({
            data: {
                name: 'Education',
                slug: 'education',
                description: 'Educational content, tutorials and learning resources',
                organizationId: null,
                color: '#8B5CF6',
                icon: 'education',
                isActive: true,
                sortOrder: 4,
                createdBy: 'system',
                metaTitle: 'Educational Content',
                metaDescription: 'Educational articles, tutorials and learning resources'
            }
        })
    ]);
    const subcategories = await Promise.all([
        prisma.category.create({
            data: {
                name: 'Web Development',
                slug: 'web-development',
                description: 'Frontend and backend web development',
                organizationId: null,
                parentId: categories[0]?.id,
                level: 1,
                path: '/technology/web-development/',
                color: '#3B82F6',
                isActive: true,
                sortOrder: 1,
                createdBy: 'system'
            }
        }),
        prisma.category.create({
            data: {
                name: 'Mobile Development',
                slug: 'mobile-development',
                description: 'iOS and Android mobile app development',
                organizationId: null,
                parentId: categories[0]?.id,
                level: 1,
                path: '/technology/mobile-development/',
                color: '#3B82F6',
                isActive: true,
                sortOrder: 2,
                createdBy: 'system'
            }
        })
    ]);
    console.log('🏷️ Creating tags...');
    const tags = await Promise.all([
        prisma.tag.create({
            data: {
                name: 'Tutorial',
                slug: 'tutorial',
                description: 'Step-by-step tutorials and guides',
                organizationId: null,
                color: '#EF4444',
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'Guide',
                slug: 'guide',
                description: 'Comprehensive guides and documentation',
                organizationId: null,
                color: '#F59E0B',
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'News',
                slug: 'news',
                description: 'Latest news and updates',
                organizationId: null,
                color: '#10B981',
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'Review',
                slug: 'review',
                description: 'Product and service reviews',
                organizationId: null,
                color: '#8B5CF6',
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'Tips',
                slug: 'tips',
                description: 'Quick tips and tricks',
                organizationId: null,
                color: '#06B6D4',
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'JavaScript',
                slug: 'javascript',
                description: 'JavaScript programming language',
                organizationId: null,
                color: '#F7DF1E',
                isTrending: true,
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'React',
                slug: 'react',
                description: 'React.js library and ecosystem',
                organizationId: null,
                color: '#61DAFB',
                isTrending: true,
                createdBy: 'system'
            }
        }),
        prisma.tag.create({
            data: {
                name: 'Node.js',
                slug: 'nodejs',
                description: 'Node.js runtime environment',
                organizationId: null,
                color: '#339933',
                isTrending: true,
                createdBy: 'system'
            }
        })
    ]);
    console.log('📝 Creating sample blogs...');
    const blogs = await Promise.all([
        prisma.blog.create({
            data: {
                title: 'Getting Started with Microservices Architecture',
                slug: 'getting-started-with-microservices-architecture',
                content: `
          <h1>Introduction to Microservices</h1>
          <p>Microservices architecture has become increasingly popular in modern software development. This comprehensive guide will walk you through the fundamentals of building scalable microservices.</p>
          
          <h2>What are Microservices?</h2>
          <p>Microservices are a software development technique where applications are built as a suite of small, independent services that communicate over well-defined APIs.</p>
          
          <h2>Benefits of Microservices</h2>
          <ul>
            <li>Scalability</li>
            <li>Flexibility</li>
            <li>Technology diversity</li>
            <li>Fault isolation</li>
          </ul>
          
          <h2>Getting Started</h2>
          <p>To begin with microservices, you'll need to understand service decomposition, API design, and deployment strategies...</p>
        `,
                excerpt: 'Learn the fundamentals of microservices architecture and how to build scalable, maintainable applications using this modern approach.',
                authorId: 'system-author-1',
                organizationId: null,
                categoryId: categories[0]?.id,
                status: 'PUBLISHED',
                visibility: 'PUBLIC',
                metaTitle: 'Getting Started with Microservices Architecture - Complete Guide',
                metaDescription: 'Comprehensive guide to microservices architecture. Learn benefits, implementation strategies, and best practices for building scalable applications.',
                metaKeywords: ['microservices', 'architecture', 'scalability', 'software design'],
                readingTime: 8,
                viewCount: 245,
                likeCount: 18,
                commentCount: 7,
                isFeatured: true,
                publishedAt: new Date('2024-01-15T10:00:00Z')
            }
        }),
        prisma.blog.create({
            data: {
                title: 'Modern React Development Best Practices',
                slug: 'modern-react-development-best-practices',
                content: `
          <h1>React Best Practices for 2024</h1>
          <p>React continues to evolve, and with it, the best practices for building efficient, maintainable applications. Here are the latest recommendations.</p>
          
          <h2>Component Design Patterns</h2>
          <p>Modern React development emphasizes component composition, custom hooks, and performance optimization.</p>
          
          <h2>State Management</h2>
          <p>Choose the right state management solution based on your application's complexity and requirements.</p>
          
          <h2>Performance Optimization</h2>
          <p>Learn about React.memo, useMemo, useCallback, and other performance optimization techniques.</p>
        `,
                excerpt: 'Discover the latest React development best practices, from component design patterns to performance optimization techniques.',
                authorId: 'system-author-2',
                organizationId: null,
                categoryId: subcategories[0]?.id,
                status: 'PUBLISHED',
                visibility: 'PUBLIC',
                metaTitle: 'Modern React Development Best Practices 2024',
                metaDescription: 'Latest React best practices for building efficient, maintainable applications. Component patterns, state management, and performance tips.',
                metaKeywords: ['react', 'javascript', 'frontend', 'best practices', 'performance'],
                readingTime: 12,
                viewCount: 432,
                likeCount: 35,
                commentCount: 14,
                isFeatured: true,
                publishedAt: new Date('2024-01-20T14:30:00Z')
            }
        }),
        prisma.blog.create({
            data: {
                title: 'Building Scalable APIs with Node.js and Express',
                slug: 'building-scalable-apis-nodejs-express',
                content: `
          <h1>Scalable API Development</h1>
          <p>Learn how to build robust, scalable APIs using Node.js and Express with proper architecture and best practices.</p>
          
          <h2>API Design Principles</h2>
          <p>RESTful design, proper HTTP status codes, and consistent response formats are crucial for good API design.</p>
          
          <h2>Security Considerations</h2>
          <p>Implement authentication, authorization, rate limiting, and input validation to secure your APIs.</p>
          
          <h2>Performance and Monitoring</h2>
          <p>Database optimization, caching strategies, and monitoring tools for production APIs.</p>
        `,
                excerpt: 'Complete guide to building scalable, secure APIs using Node.js and Express. Learn architecture patterns, security, and performance optimization.',
                authorId: 'system-author-1',
                organizationId: null,
                categoryId: subcategories[0]?.id,
                status: 'PUBLISHED',
                visibility: 'PUBLIC',
                metaTitle: 'Building Scalable APIs with Node.js and Express - Complete Guide',
                metaDescription: 'Learn to build scalable, secure APIs with Node.js and Express. Architecture patterns, security, performance optimization, and best practices.',
                metaKeywords: ['nodejs', 'express', 'api', 'backend', 'scalability', 'javascript'],
                readingTime: 15,
                viewCount: 156,
                likeCount: 22,
                commentCount: 9,
                publishedAt: new Date('2024-01-25T09:15:00Z')
            }
        }),
        prisma.blog.create({
            data: {
                title: 'The Future of Mobile App Development',
                slug: 'future-of-mobile-app-development',
                content: `
          <h1>Mobile Development Trends</h1>
          <p>Explore the latest trends and technologies shaping the future of mobile app development.</p>
          
          <h2>Cross-Platform Solutions</h2>
          <p>React Native, Flutter, and other cross-platform frameworks are changing how we build mobile apps.</p>
          
          <h2>AI and Machine Learning</h2>
          <p>Integration of AI capabilities directly into mobile applications is becoming more accessible.</p>
          
          <h2>5G and Edge Computing</h2>
          <p>How 5G networks and edge computing will enable new mobile experiences.</p>
        `,
                excerpt: 'Explore the future of mobile app development, including cross-platform solutions, AI integration, and the impact of 5G technology.',
                authorId: 'system-author-3',
                organizationId: null,
                categoryId: subcategories[1]?.id,
                status: 'DRAFT',
                visibility: 'PRIVATE',
                metaTitle: 'The Future of Mobile App Development - Trends and Technologies',
                metaDescription: 'Discover upcoming trends in mobile development: cross-platform solutions, AI integration, 5G impact, and emerging technologies.',
                metaKeywords: ['mobile development', 'react native', 'flutter', 'ai', '5g', 'trends'],
                readingTime: 10,
                viewCount: 0,
                likeCount: 0,
                commentCount: 0
            }
        })
    ]);
    console.log('🔗 Creating blog-tag relationships...');
    await Promise.all([
        prisma.blogTag.create({
            data: { blogId: blogs[0].id, tagId: tags[1].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[0].id, tagId: tags[4].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[1].id, tagId: tags[0].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[1].id, tagId: tags[5].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[1].id, tagId: tags[6].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[2].id, tagId: tags[1].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[2].id, tagId: tags[5].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[2].id, tagId: tags[7].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[3].id, tagId: tags[2].id }
        }),
        prisma.blogTag.create({
            data: { blogId: blogs[3].id, tagId: tags[4].id }
        })
    ]);
    await Promise.all([
        prisma.tag.update({
            where: { id: tags[0].id },
            data: { usageCount: 1 }
        }),
        prisma.tag.update({
            where: { id: tags[1].id },
            data: { usageCount: 2 }
        }),
        prisma.tag.update({
            where: { id: tags[2].id },
            data: { usageCount: 1 }
        }),
        prisma.tag.update({
            where: { id: tags[4].id },
            data: { usageCount: 2 }
        }),
        prisma.tag.update({
            where: { id: tags[5].id },
            data: { usageCount: 2 }
        }),
        prisma.tag.update({
            where: { id: tags[6].id },
            data: { usageCount: 1 }
        }),
        prisma.tag.update({
            where: { id: tags[7].id },
            data: { usageCount: 1 }
        })
    ]);
    await Promise.all([
        prisma.category.update({
            where: { id: categories[0].id },
            data: { blogCount: 1 }
        }),
        prisma.category.update({
            where: { id: subcategories[0].id },
            data: { blogCount: 2 }
        }),
        prisma.category.update({
            where: { id: subcategories[1].id },
            data: { blogCount: 1 }
        })
    ]);
    console.log('⚙️ Creating default settings...');
    await Promise.all([
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'comments_enabled',
                settingValue: true,
                settingType: 'boolean',
                description: 'Enable comments on blog posts',
                isPublic: true,
                createdBy: 'system',
                updatedBy: 'system'
            }
        }),
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'moderation_required',
                settingValue: true,
                settingType: 'boolean',
                description: 'Require moderation for comments',
                isPublic: false,
                createdBy: 'system',
                updatedBy: 'system'
            }
        }),
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'max_upload_size',
                settingValue: 10485760,
                settingType: 'number',
                description: 'Maximum file upload size in bytes',
                isPublic: false,
                createdBy: 'system',
                updatedBy: 'system'
            }
        }),
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'allowed_file_types',
                settingValue: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'pdf'],
                settingType: 'array',
                description: 'Allowed file types for uploads',
                isPublic: true,
                createdBy: 'system',
                updatedBy: 'system'
            }
        }),
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'seo_enabled',
                settingValue: true,
                settingType: 'boolean',
                description: 'Enable SEO optimization features',
                isPublic: true,
                createdBy: 'system',
                updatedBy: 'system'
            }
        }),
        prisma.blogSettings.create({
            data: {
                organizationId: null,
                settingKey: 'analytics_enabled',
                settingValue: true,
                settingType: 'boolean',
                description: 'Enable analytics tracking',
                isPublic: true,
                createdBy: 'system',
                updatedBy: 'system'
            }
        })
    ]);
    console.log('📊 Creating sample analytics...');
    const publishedBlogs = blogs.filter(blog => blog.status === 'PUBLISHED');
    for (const blog of publishedBlogs) {
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const views = Math.floor(Math.random() * 50) + 10;
            const uniqueViews = Math.floor(views * 0.8);
            await prisma.blogAnalytics.create({
                data: {
                    blogId: blog.id,
                    date,
                    views,
                    uniqueViews,
                    anonymousViews: Math.floor(uniqueViews * 0.6),
                    likes: Math.floor(Math.random() * 5),
                    comments: Math.floor(Math.random() * 3),
                    shares: Math.floor(Math.random() * 2),
                    avgReadingTime: blog.readingTime ? blog.readingTime * 60 + Math.floor(Math.random() * 120) : null,
                    avgScrollDepth: Math.floor(Math.random() * 30) + 70,
                    bounceRate: Math.random() * 0.3 + 0.2,
                    directTraffic: Math.floor(views * 0.4),
                    socialTraffic: Math.floor(views * 0.2),
                    searchTraffic: Math.floor(views * 0.3),
                    referrerTraffic: Math.floor(views * 0.1),
                    topCountries: {
                        'US': Math.floor(views * 0.4),
                        'VN': Math.floor(views * 0.3),
                        'GB': Math.floor(views * 0.2),
                        'DE': Math.floor(views * 0.1)
                    }
                }
            });
        }
    }
    console.log('✅ Database seeding completed successfully!');
    console.log(`📊 Created:`);
    console.log(`  - ${categories.length + subcategories.length} categories`);
    console.log(`  - ${tags.length} tags`);
    console.log(`  - ${blogs.length} blogs`);
    console.log(`  - 6 default settings`);
    console.log(`  - ${publishedBlogs.length * 7} analytics records`);
}
main()
    .catch((e) => {
    console.error('❌ Database seeding failed:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
