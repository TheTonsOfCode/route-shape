import { describe, expect, it, vi, beforeEach } from 'vitest';
import { analyzeRoutesTree } from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';

// Mock the file-matcher module
vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('route-analyzer', () => {
    const mockConfig: RouteShapeCLIConfig = {
        naming: {
            routeVariable: '$route',
        },
        routePointFiles: ['page.{jsx,tsx}', 'layout.{jsx,tsx}'],
        includes: ['app/**/(page|layout).{js,ts,jsx,tsx}'],
        excludes: ['node_modules'],
        outputRoutingFile: 'src/routing.ts',
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should analyze simple static routes correctly', async () => {
        // Arrange
        const mockFiles = [
            'app/portal/page.tsx',
            'app/portal/settings/page.tsx',
            'app/about/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.name).toBe('home'); // Default root name
        expect(result.type).toBe('directory');
        expect(result.routePath).toBe('/');
        expect(result.children).toHaveLength(2); // portal and about

        const portal = result.children![0];
        expect(portal.name).toBe('portal');
        expect(portal.type).toBe('directory');
        expect(portal.routePath).toBe('/portal');
        expect(portal.routePoint).toBeDefined();
        expect(portal.filePath).toBe('app/portal/page.tsx');
        expect(portal.depth).toBe(1);

        const settings = portal.children![0];
        expect(settings.name).toBe('settings');
        expect(settings.type).toBe('directory');
        expect(settings.routePath).toBe('/portal/settings');
        expect(settings.routePoint).toBeDefined();
        expect(settings.filePath).toBe('app/portal/settings/page.tsx');
        expect(settings.depth).toBe(2);

        const about = result.children![1];
        expect(about.name).toBe('about');
        expect(about.type).toBe('directory');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();
        expect(about.depth).toBe(1);
    });

    it('should handle dynamic routes with required parameters', async () => {
        // Arrange
        const mockFiles = [
            'app/users/page.tsx',
            'app/users/[id]/page.tsx',
            'app/posts/[postId]/comments/[commentId]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        const users = result.children![0];
        expect(users.name).toBe('users');
        expect(users.routePath).toBe('/users');
        expect(users.children).toHaveLength(1);

        const userId = users.children![0];
        expect(userId.name).toBe('id');
        expect(userId.type).toBe('variable');
        expect(userId.variableType).toBe('required');
        expect(userId.routePath).toBe('/users/[id]');
        expect(userId.routePoint).toBeDefined();

        const posts = result.children![1];
        const postId = posts.children![0];
        expect(postId.name).toBe('postId');
        expect(postId.type).toBe('variable'); // Not a route point, so stays as variable
        expect(postId.variableType).toBe('required');
        expect(postId.routePath).toBe('/posts/[postId]');

        const comments = postId.children![0];
        expect(comments.name).toBe('comments');
        expect(comments.routePath).toBe('/posts/[postId]/comments');

        const commentId = comments.children![0];
        expect(commentId.name).toBe('commentId');
        expect(commentId.type).toBe('variable');
        expect(commentId.variableType).toBe('required');
        expect(commentId.routePath).toBe('/posts/[postId]/comments/[commentId]');
        expect(commentId.routePoint).toBeDefined();
    });

    it('should handle container directories correctly (exclude from path)', async () => {
        // Arrange
        const mockFiles = [
            'app/(auth)/sign-in/page.tsx',
            'app/(auth)/sign-up/page.tsx',
            'app/(marketing)/about/page.tsx',
            'app/(marketing)/contact/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(2);

        const auth = result.children![0];
        expect(auth.name).toBe('auth');
        expect(auth.type).toBe('container-directory');
        expect(auth.children).toHaveLength(2);

        const signIn = auth.children![0];
        expect(signIn.name).toBe('sign-in');
        expect(signIn.type).toBe('directory');
        // Container directories should be excluded from the route path
        expect(signIn.routePath).toBe('/sign-in');
        expect(signIn.routePoint).toBeDefined();

        const signUp = auth.children![1];
        expect(signUp.name).toBe('sign-up');
        expect(signUp.type).toBe('directory');
        expect(signUp.routePath).toBe('/sign-up');
        expect(signUp.routePoint).toBeDefined();

        const marketing = result.children![1];
        expect(marketing.name).toBe('marketing');
        expect(marketing.type).toBe('container-directory');

        const about = marketing.children![0];
        expect(about.type).toBe('directory');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();

        const contact = marketing.children![1];
        expect(contact.type).toBe('directory');
        expect(contact.routePath).toBe('/contact');
        expect(contact.routePoint).toBeDefined();
    });

    it('should handle optional and catch-all parameters', async () => {
        // Arrange
        const mockFiles = [
            'app/shop/[[...slug]]/page.tsx',
            'app/docs/[[version]]/page.tsx',
            'app/blog/[year]/[month]/[[day]]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        const shop = result.children![0];
        const catchAll = shop.children![0];
        expect(catchAll.name).toBe('slug');
        expect(catchAll.type).toBe('variable');
        expect(catchAll.variableType).toBe('catch-all');
        expect(catchAll.routePath).toBe('/shop/[[...slug]]');
        expect(catchAll.routePoint).toBeDefined();

        const docs = result.children![1];
        const optional = docs.children![0];
        expect(optional.name).toBe('version');
        expect(optional.type).toBe('variable');
        expect(optional.variableType).toBe('optional');
        expect(optional.routePath).toBe('/docs/[[version]]');
        expect(optional.routePoint).toBeDefined();

        const blog = result.children![2];
        const year = blog.children![0];
        expect(year.name).toBe('year');
        expect(year.type).toBe('variable'); // Not a route point
        expect(year.variableType).toBe('required');

        const month = year.children![0];
        expect(month.name).toBe('month');
        expect(month.type).toBe('variable'); // Not a route point
        expect(month.variableType).toBe('required');

        const day = month.children![0];
        expect(day.name).toBe('day');
        expect(day.type).toBe('variable');
        expect(day.variableType).toBe('optional');
        expect(day.routePath).toBe('/blog/[year]/[month]/[[day]]');
        expect(day.routePoint).toBeDefined();
    });

    it('should build complex nested structure with mixed route types', async () => {
        // Arrange
        const mockFiles = [
            'app/portal/layout.tsx',
            'app/portal/page.tsx',
            'app/portal/(admin)/users/page.tsx',
            'app/portal/(admin)/settings/page.tsx',
            'app/api/[version]/users/[id]/page.tsx',
            'app/blog/[[...slug]]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        // Root
        expect(result.name).toBe('home'); // Default root name
        expect(result.type).toBe('directory');
        expect(result.routePath).toBe('/');
        expect(result.children).toHaveLength(3); // portal, api, blog

        // Portal with container directory
        const portal = result.children!.find(c => c.name === 'portal');
        expect(portal).toBeDefined();
        expect(portal!.type).toBe('directory');
        expect(portal!.routePoint).toBeDefined();
        expect(portal!.routePath).toBe('/portal');

        const admin = portal!.children![0];
        expect(admin.name).toBe('admin');
        expect(admin.type).toBe('container-directory');
        expect(admin.children).toHaveLength(2);

        const users = admin.children![0];
        expect(users.type).toBe('directory');
        expect(users.routePath).toBe('/portal/users');
        expect(users.routePoint).toBeDefined();

        const settings = admin.children![1];
        expect(settings.type).toBe('directory');
        expect(settings.routePath).toBe('/portal/settings');
        expect(settings.routePoint).toBeDefined();

        // API with dynamic segments
        const api = result.children!.find(c => c.name === 'api');
        expect(api).toBeDefined();
        expect(api!.name).toBe('api');
        const version = api!.children![0];
        expect(version.type).toBe('variable');
        expect(version.variableType).toBe('required');

        const apiUsers = version.children![0];
        const userId = apiUsers.children![0];
        expect(userId.name).toBe('id');
        expect(userId.type).toBe('variable');
        expect(userId.variableType).toBe('required');
        expect(userId.routePath).toBe('/api/[version]/users/[id]');
        expect(userId.routePoint).toBeDefined();

        // Blog with catch-all
        const blog = result.children!.find(c => c.name === 'blog');
        expect(blog).toBeDefined();
        const slug = blog!.children![0];
        expect(slug.type).toBe('variable');
        expect(slug.variableType).toBe('catch-all');
        expect(slug.routePath).toBe('/blog/[[...slug]]');
        expect(slug.routePoint).toBeDefined();
    });

    it('should preserve transparent: true in routeData without changing type or routePath', async () => {
        // Arrange - simulate modules/layout.tsx with $route = { transparent: true }
        const mockFiles = [
            'app/portal/page.tsx',
            'app/portal/modules/layout.tsx',
            'app/portal/modules/catalog/page.tsx',
            'app/portal/modules/advanced/project/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Mock extractRouteVariableData to return transparent: true for modules
        const routeVariableExtractor = await import('@/cli/core/generate/route-variable-extractor.ts');
        const extractSpy = vi.spyOn(routeVariableExtractor, 'extractRouteVariableData')
            .mockImplementation(async (filePath: string) => {
                if (filePath.includes('modules/layout.tsx')) {
                    return { transparent: true };
                }
                return null;
            });

        // Act
        const result = await analyzeRoutesTree(mockConfig);
        
        // Restore original implementation
        extractSpy.mockRestore();

        // Assert
        const portal = result.children![0];
        expect(portal.name).toBe('portal');
        expect(portal.routePoint).toBeDefined();

        // Modules should have transparent in routeData, but type stays 'directory'
        const modules = portal.children![0];
        expect(modules.name).toBe('modules');
        expect(modules.type).toBe('directory'); // NOT container-directory
        expect(modules.routePoint).toBeDefined();
        expect(modules.routeData?.transparent).toBe(true);

        // Children of transparent directory keep their full paths
        expect(modules.children).toHaveLength(2);
        
        const catalog = modules.children![0];
        expect(catalog.name).toBe('catalog');
        expect(catalog.type).toBe('directory');
        // Catalog's route path INCLUDES modules (transparent only affects generated routing file)
        expect(catalog.routePath).toBe('/portal/modules/catalog');
        expect(catalog.routePoint).toBeDefined();

        const advanced = modules.children![1];
        expect(advanced.name).toBe('advanced');
        const project = advanced.children![0];
        expect(project.routePath).toBe('/portal/modules/advanced/project');
    });
});

