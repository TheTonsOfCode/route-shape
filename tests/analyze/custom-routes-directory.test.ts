import {beforeEach, describe, expect, it, vi} from 'vitest';
import {analyzeRoutesTree} from '@/cli/core/generate/route-analyzer.ts';
import {RouteShapeCLIConfig} from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';

// Mock the file-matcher module
vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('custom-routes-directory - using routes/ instead of app/', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should work with routes/ directory instead of app/', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['routes/**/*.{ts,tsx,js}'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/home/page.tsx',
            'routes/about/page.tsx',
            'routes/portal/settings/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(3);

        const home = result.children![0];
        expect(home.name).toBe('home');
        expect(home.routePath).toBe('/home');
        expect(home.routePoint).toBeDefined();
        expect(home.filePath).toBe('routes/home/page.tsx');

        const about = result.children![1];
        expect(about.name).toBe('about');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();

        const portal = result.children![2];
        expect(portal.name).toBe('portal');
        expect(portal.routePath).toBe('/portal');

        const settings = portal.children![0];
        expect(settings.name).toBe('settings');
        expect(settings.routePath).toBe('/portal/settings');
        expect(settings.routePoint).toBeDefined();
    });

    it('should handle root route point in routes/ directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['index.tsx'],
            includes: ['routes/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/index.tsx',
            'routes/about/index.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.routePoint).toBeDefined();
        expect(result.filePath).toBe('routes/index.tsx');
        expect(result.routePath).toBe('/');

        const about = result.children![0];
        expect(about.name).toBe('about');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();
    });

    it('should work with dynamic routes in routes/ directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['route.ts'],
            includes: ['routes/**/*.ts'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/users/[id]/route.ts',
            'routes/posts/[postId]/comments/[commentId]/route.ts',
            'routes/blog/[[...slug]]/route.ts',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        const users = result.children![0];
        expect(users.name).toBe('users');

        const userId = users.children![0];
        expect(userId.name).toBe('id');
        expect(userId.type).toBe('variable');
        expect(userId.variableType).toBe('required');
        expect(userId.routePath).toBe('/users/[id]');
        expect(userId.routePoint).toBeDefined();

        const posts = result.children![1];
        const postId = posts.children![0];
        expect(postId.name).toBe('postId');
        expect(postId.type).toBe('variable');

        const comments = postId.children![0];
        const commentId = comments.children![0];
        expect(commentId.name).toBe('commentId');
        expect(commentId.routePath).toBe('/posts/[postId]/comments/[commentId]');
        expect(commentId.routePoint).toBeDefined();

        const blog = result.children![2];
        const slug = blog.children![0];
        expect(slug.type).toBe('variable');
        expect(slug.variableType).toBe('catch-all');
        expect(slug.routePath).toBe('/blog/[[...slug]]');
    });

    it('should work with container directories in routes/', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['routes/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/(auth)/login/page.tsx',
            'routes/(auth)/register/page.tsx',
            'routes/(admin)/portal/page.tsx',
            'routes/(admin)/users/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(2); // (auth) and (admin)

        const auth = result.children![0];
        expect(auth.name).toBe('auth');
        expect(auth.type).toBe('container-directory');
        expect(auth.children).toHaveLength(2);

        const login = auth.children![0];
        expect(login.name).toBe('login');
        expect(login.routePath).toBe('/login'); // Container directories excluded from path
        expect(login.routePoint).toBeDefined();

        const register = auth.children![1];
        expect(register.name).toBe('register');
        expect(register.routePath).toBe('/register');
        expect(register.routePoint).toBeDefined();

        const admin = result.children![1];
        expect(admin.name).toBe('admin');
        expect(admin.type).toBe('container-directory');

        const portal = admin.children![0];
        expect(portal.routePath).toBe('/portal');
        expect(portal.routePoint).toBeDefined();
    });

    it('should work with pages/ directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['index.js'],
            includes: ['pages/**/*.js'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'pages/index.js',
            'pages/about/index.js',
            'pages/blog/[slug]/index.js',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.routePoint).toBeDefined();
        expect(result.filePath).toBe('pages/index.js');

        expect(result.children).toHaveLength(2); // about and blog/

        const about = result.children![0];
        expect(about.name).toBe('about');
        expect(about.type).toBe('directory');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();

        const blog = result.children![1];
        expect(blog.name).toBe('blog');
        expect(blog.routePath).toBe('/blog');

        const slug = blog.children![0];
        expect(slug.name).toBe('slug');
        expect(slug.type).toBe('variable');
        expect(slug.variableType).toBe('required');
        expect(slug.routePath).toBe('/blog/[slug]');
        expect(slug.routePoint).toBeDefined();
    });

    it('should work with src/routes/ nested directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['route.tsx'],
            includes: ['src/routes/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'src/routes/home/route.tsx',
            'src/routes/api/users/route.tsx',
            'src/routes/(public)/about/route.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(3);

        const home = result.children![0];
        expect(home.name).toBe('home');
        expect(home.routePath).toBe('/home');
        expect(home.routePoint).toBeDefined();

        const api = result.children![1];
        expect(api.name).toBe('api');
        const users = api.children![0];
        expect(users.name).toBe('users');
        expect(users.routePath).toBe('/api/users');

        const publicDir = result.children![2];
        expect(publicDir.name).toBe('public');
        expect(publicDir.type).toBe('container-directory');
        const about = publicDir.children![0];
        expect(about.routePath).toBe('/about');
    });

    it('should handle mixed route structures from custom directory', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.{ts,tsx,js}'],
            includes: ['routes/**/*.{ts,tsx,js}'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/page.tsx',
            'routes/portal/(admin)/users/[id]/page.ts',
            'routes/api/[[...path]]/page.js',
            'routes/(marketing)/blog/[slug]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.routePoint).toBeDefined();
        expect(result.filePath).toBe('routes/page.tsx');
        expect(result.children).toHaveLength(3); // portal, api, (marketing)

        const portal = result.children![0];
        expect(portal.name).toBe('portal');
        const admin = portal.children![0];
        expect(admin.type).toBe('container-directory');
        const users = admin.children![0];
        const userId = users.children![0];
        expect(userId.variableType).toBe('required');
        expect(userId.routePath).toBe('/portal/users/[id]');
        expect(userId.routePoint).toBeDefined();

        const api = result.children![1];
        const catchAll = api.children![0];
        expect(catchAll.variableType).toBe('catch-all');
        expect(catchAll.routePath).toBe('/api/[[...path]]');
        expect(catchAll.routePoint).toBeDefined();

        const marketing = result.children![2];
        expect(marketing.type).toBe('container-directory');
        const blog = marketing.children![0];
        const slug = blog.children![0];
        expect(slug.routePath).toBe('/blog/[slug]');
        expect(slug.routePoint).toBeDefined();
    });

    it('should work with src/routes/[locale] as initial directory (treatIncludeVariablesAsDirectories: true)', async () => {
        // Arrange - [locale] in the include path is treated as a regular directory
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['src/routes/[locale]/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
            treatIncludeVariablesAsDirectories: true, // [locale] is treated as directory, not a variable
        };

        const mockFiles = [
            'src/routes/[locale]/page.tsx',
            'src/routes/[locale]/about/page.tsx',
            'src/routes/[locale]/portal/settings/page.tsx',
            'src/routes/[locale]/products/[id]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert - [locale] is excluded from route tree because it's part of base path
        // Routes start from root directly
        expect(result.routePoint).toBeDefined();
        expect(result.filePath).toBe('src/routes/[locale]/page.tsx');
        expect(result.routePath).toBe('/');

        expect(result.children).toHaveLength(3); // about, portal, products

        const about = result.children![0];
        expect(about.name).toBe('about');
        expect(about.routePath).toBe('/about');
        expect(about.routePoint).toBeDefined();
        expect(about.filePath).toBe('src/routes/[locale]/about/page.tsx');

        const portal = result.children![1];
        expect(portal.name).toBe('portal');
        expect(portal.routePath).toBe('/portal');

        const settings = portal.children![0];
        expect(settings.name).toBe('settings');
        expect(settings.routePath).toBe('/portal/settings');
        expect(settings.routePoint).toBeDefined();

        const products = result.children![2];
        expect(products.name).toBe('products');
        expect(products.routePath).toBe('/products');

        const productId = products.children![0];
        expect(productId.name).toBe('id');
        expect(productId.type).toBe('variable');
        expect(productId.variableType).toBe('required');
        expect(productId.routePath).toBe('/products/[id]');
        expect(productId.routePoint).toBeDefined();
    });

    it('should work with src/routes/[locale] as dynamic route variable (treatIncludeVariablesAsDirectories: false)', async () => {
        // Arrange - [locale] in the include path is treated as a route variable
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['src/routes/[locale]/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
            treatIncludeVariablesAsDirectories: false, // [locale] is treated as a variable
        };

        const mockFiles = [
            'src/routes/[locale]/page.tsx',
            'src/routes/[locale]/about/page.tsx',
            'src/routes/[locale]/portal/settings/page.tsx',
            'src/routes/[locale]/products/[id]/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1); // Only [locale] at root

        const locale = result.children![0];
        expect(locale.name).toBe('locale');
        expect(locale.type).toBe('variable');
        expect(locale.variableType).toBe('required');
        expect(locale.routePath).toBe('/[locale]');
        expect(locale.routePoint).toBeDefined();
        expect(locale.filePath).toBe('src/routes/[locale]/page.tsx');

        // Check children of [locale]
        expect(locale.children).toHaveLength(3); // about, portal, products

        const about = locale.children![0];
        expect(about.name).toBe('about');
        expect(about.routePath).toBe('/[locale]/about');
        expect(about.routePoint).toBeDefined();
        expect(about.filePath).toBe('src/routes/[locale]/about/page.tsx');

        const portal = locale.children![1];
        expect(portal.name).toBe('portal');
        expect(portal.routePath).toBe('/[locale]/portal');

        const settings = portal.children![0];
        expect(settings.name).toBe('settings');
        expect(settings.routePath).toBe('/[locale]/portal/settings');
        expect(settings.routePoint).toBeDefined();

        const products = locale.children![2];
        expect(products.name).toBe('products');
        expect(products.routePath).toBe('/[locale]/products');

        const productId = products.children![0];
        expect(productId.name).toBe('id');
        expect(productId.type).toBe('variable');
        expect(productId.variableType).toBe('required');
        expect(productId.routePath).toBe('/[locale]/products/[id]');
        expect(productId.routePoint).toBeDefined();
    });

    it('should use custom rootName for the root node', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
                rootName: 'myapp', // Custom root name instead of default 'home'
            },
            routePointFiles: ['page.tsx'],
            includes: ['routes/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
        };

        const mockFiles = [
            'routes/page.tsx',
            'routes/about/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.name).toBe('myapp'); // Custom root name is used
        expect(result.type).toBe('directory');
        expect(result.routePath).toBe('/');
        expect(result.routePoint).toBeDefined();
    });

    it('should use default rootName "home" when not specified', async () => {
        // Arrange
        const mockConfig: RouteShapeCLIConfig = {
            naming: {
                routeVariable: '$route',
            },
            routePointFiles: ['page.tsx'],
            includes: ['routes/**/*.tsx'],
            excludes: ['node_modules'],
            outputRoutingFile: 'src/routing.ts',
            // rootName not specified, should use default 'home'
        };

        const mockFiles = [
            'routes/page.tsx',
        ];
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue(mockFiles);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.name).toBe('home'); // Default root name is used
        expect(result.type).toBe('directory');
        expect(result.routePath).toBe('/');
        expect(result.routePoint).toBeDefined();
    });
});

