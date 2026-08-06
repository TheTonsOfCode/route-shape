import { describe, expect, it, vi, beforeEach } from 'vitest';
import { analyzeRoutesTree } from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';

// Mock the file-matcher module
vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('route-point-files - custom route point file patterns', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should recognize route-point.ts files as route points', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['route-point.ts'],
            includes: ['app/**/*.ts'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/portal/route-point.ts',
            'app/portal/layout.ts',
            'app/about/route-point.ts',
            'app/users/[id]/route-point.ts',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(3); // portal, about, users

        const portal = result.children![0];
        expect(portal.name).toBe('portal');
        expect(portal.routePoint).toBeDefined();
        expect(portal.filePath).toBe('app/portal/route-point.ts');

        const about = result.children![1];
        expect(about.name).toBe('about');
        expect(about.routePoint).toBeDefined();
        expect(about.filePath).toBe('app/about/route-point.ts');

        const users = result.children![2];
        expect(users.name).toBe('users');
        expect(users.routePoint).toBeUndefined(); // No route point at /users
        
        const userId = users.children![0];
        expect(userId.name).toBe('id');
        expect(userId.type).toBe('variable');
        expect(userId.routePoint).toBeDefined();
        expect(userId.filePath).toBe('app/users/[id]/route-point.ts');
    });

    it('should recognize multiple route point patterns', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['route.ts', 'page.tsx', 'index.js'],
            includes: ['app/**/*.{ts,tsx,js}'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/home/route.ts',
            'app/about/page.tsx',
            'app/contact/index.js',
            'app/blog/layout.tsx', // Should NOT be a route point
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(4);

        const home = result.children![0];
        expect(home.name).toBe('home');
        expect(home.routePoint).toBeDefined();
        expect(home.filePath).toBe('app/home/route.ts');

        const about = result.children![1];
        expect(about.name).toBe('about');
        expect(about.routePoint).toBeDefined();
        expect(about.filePath).toBe('app/about/page.tsx');

        const contact = result.children![2];
        expect(contact.name).toBe('contact');
        expect(contact.routePoint).toBeDefined();
        expect(contact.filePath).toBe('app/contact/index.js');

        const blog = result.children![3];
        expect(blog.name).toBe('blog');
        expect(blog.routePoint).toBeUndefined(); // layout.tsx is not a route point
    });

    it('should work with glob patterns in routePointFiles', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['*.route.{ts,tsx}', 'page.tsx'],
            includes: ['app/**/*.{ts,tsx}'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/api/users/users.route.ts',
            'app/api/posts/posts.route.tsx',
            'app/portal/page.tsx',
            'app/settings/config.ts', // Should NOT match
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        const api = result.children!.find(c => c.name === 'api');
        expect(api).toBeDefined();
        expect(api!.name).toBe('api');
        expect(api!.children).toHaveLength(2);

        const usersRoute = api!.children!.find(c => c.name === 'users');
        expect(usersRoute).toBeDefined();
        expect(usersRoute!.name).toBe('users');
        expect(usersRoute!.routePoint).toBeDefined();
        expect(usersRoute!.filePath).toBe('app/api/users/users.route.ts');

        const postsRoute = api!.children!.find(c => c.name === 'posts');
        expect(postsRoute).toBeDefined();
        expect(postsRoute!.name).toBe('posts');
        expect(postsRoute!.routePoint).toBeDefined();
        expect(postsRoute!.filePath).toBe('app/api/posts/posts.route.tsx');

        const portal = result.children!.find(c => c.name === 'portal');
        expect(portal).toBeDefined();
        expect(portal!.name).toBe('portal');
        expect(portal!.routePoint).toBeDefined();
        expect(portal!.filePath).toBe('app/portal/page.tsx');

        const settings = result.children!.find(c => c.name === 'settings');
        expect(settings).toBeDefined();
        expect(settings!.name).toBe('settings');
        expect(settings!.routePoint).toBeUndefined(); // config.ts doesn't match pattern
    });

    it('should handle root route point with custom filename', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['index.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/index.tsx',
            'app/about/index.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.routePoint).toBeDefined();
        expect(result.filePath).toBe('app/index.tsx');
        expect(result.routePath).toBe('/');

        const about = result.children![0];
        expect(about.name).toBe('about');
        expect(about.routePoint).toBeDefined();
        expect(about.filePath).toBe('app/about/index.tsx');
    });

    it('should distinguish between route point and non-route point files in same directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/portal/page.tsx',      // route point
            'app/portal/layout.tsx',    // NOT route point
            'app/portal/loading.tsx',   // NOT route point
            'app/portal/error.tsx',     // NOT route point
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        
        const portal = result.children![0];
        expect(portal.name).toBe('portal');
        expect(portal.routePoint).toBeDefined();
        expect(portal.filePath).toBe('app/portal/page.tsx');
        
        // Only page.tsx should mark it as route point
        // Other files (layout, loading, error) should not affect route point status
    });

    it('should work with complex nested structure and custom route point files', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['route.tsx', 'endpoint.ts'],
            includes: ['app/**/*.{tsx,ts}'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/(auth)/login/route.tsx',
            'app/(auth)/register/route.tsx',
            'app/api/[version]/users/endpoint.ts',
            'app/portal/[[...slug]]/route.tsx',
            'app/settings/profile/helper.ts', // Should NOT be route point
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        const auth = result.children![0];
        expect(auth.type).toBe('container-directory');
        expect(auth.children).toHaveLength(2);

        const login = auth.children![0];
        expect(login.routePath).toBe('/login');
        expect(login.routePoint).toBeDefined();

        const api = result.children![1];
        const version = api.children![0];
        const users = version.children![0];
        expect(users.routePoint).toBeDefined();
        expect(users.filePath).toBe('app/api/[version]/users/endpoint.ts');

        const portal = result.children![2];
        const slug = portal.children![0];
        expect(slug.type).toBe('variable');
        expect(slug.variableType).toBe('catch-all');
        expect(slug.routePoint).toBeDefined();

        const settings = result.children![3];
        expect(settings.routePoint).toBeUndefined();
        const profile = settings.children![0];
        expect(profile.routePoint).toBeUndefined(); // helper.ts doesn't match
    });

    it('should handle case when no files match route point pattern', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['app/**/*.ts'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'app/utils/helper.ts',
            'app/components/Button.ts',
            'app/lib/api.ts',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(3);
        
        // All should be directories without route points
        result.children!.forEach(child => {
            expect(child.routePoint).toBeUndefined();
        });
    });
});

