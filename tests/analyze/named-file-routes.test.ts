import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    analyzeRoutesTree,
    routePathFromFile,
    shouldAppendFileNameAsSegment,
} from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';

vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('named file route helpers', () => {
    it('appends basename only for Pages-style named files', () => {
        expect(shouldAppendFileNameAsSegment('page.tsx')).toBe(false);
        expect(shouldAppendFileNameAsSegment('index.tsx')).toBe(false);
        expect(shouldAppendFileNameAsSegment('layout.ts')).toBe(false);
        expect(shouldAppendFileNameAsSegment('route-point.ts')).toBe(false);
        expect(shouldAppendFileNameAsSegment('endpoint.ts')).toBe(false);
        expect(shouldAppendFileNameAsSegment('[postId].tsx')).toBe(true);
        expect(shouldAppendFileNameAsSegment('new.tsx')).toBe(true);
        expect(shouldAppendFileNameAsSegment('history.jsx')).toBe(true);
    });

    it('appends basename segment for named route files', () => {
        const bases = ['pages', 'app'];
        expect(routePathFromFile('pages/posts/[postId].tsx', bases, true)).toBe('posts/[postId]');
        expect(routePathFromFile('pages/posts/new.tsx', bases, true)).toBe('posts/new');
        expect(routePathFromFile('pages/posts/[postId]/index.tsx', bases, true)).toBe('posts/[postId]');
        expect(routePathFromFile('app/posts/page.tsx', bases, true)).toBe('posts');
        expect(routePathFromFile('pages/profile.tsx', bases, true)).toBe('profile');
        expect(routePathFromFile('app/api/users/endpoint.ts', bases, true)).toBe('api/users');
    });
});

describe('Pages Router named files in analyzeRoutesTree', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const config: RouteShapeCLIConfig = {
        naming: {
            routeVariable: '$route',
            routingVariableName: 'ROUTING',
            variableRouteKey: 'View',
            rootName: 'home',
            routingKeysCase: 'pascal',
        },
        routePointFiles: [
            'page.{js,jsx,ts,tsx}',
            'index.{js,jsx,ts,tsx}',
            '*.{js,jsx,ts,tsx}',
        ],
        includes: [
            'app/**/page.{js,jsx,ts,tsx}',
            { prefix: 'Pages', includes: ['pages/**/*.{js,jsx,ts,tsx}'] },
        ],
        excludes: ['node_modules', 'pages/api/**'],
        outputRoutingFile: 'routing.ts',
        containerizeDirectories: true,
        routeParametersType: 'string',
    };

    it('maps [param].tsx and sibling named files into the route tree', async () => {
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            'app/posts/page.tsx',
            'pages/posts/[postId].tsx',
            'pages/posts/new.tsx',
            'pages/posts/[postId]/history.tsx',
            'pages/workflows/[workflowId].tsx',
            'pages/workflows/templates/[templateId].tsx',
        ]);

        const tree = await analyzeRoutesTree(config);

        const appPosts = tree.children!.find((c) => c.name === 'posts' && c.type === 'directory');
        expect(appPosts?.routePoint?.href.value).toBe('/posts');

        const pagesNs = tree.children!.find((c) => c.type === 'routing-namespace' && c.name === 'Pages');
        expect(pagesNs).toBeDefined();

        const pagesPosts = pagesNs!.children!.find((c) => c.name === 'posts')!;
        expect(pagesPosts.children!.some((c) => c.name === 'new' && c.routePoint)).toBe(true);

		const postId = pagesPosts.children!.find((c) => c.type === 'variable' && c.name === 'postId')!;
		expect(postId.routePoint?.href.value).toBe('/posts/${postId}');
		// one child (history) → View without .Home
		expect(postId.routePoint?.href.path).toBe('Pages.Posts.View');

		const history = postId.children!.find((c) => c.name === 'history')!;
		expect(history.routePoint?.href.value).toBe('/posts/${postId}/history');

        const workflows = pagesNs!.children!.find((c) => c.name === 'workflows')!;
        const workflowId = workflows.children!.find((c) => c.type === 'variable')!;
        expect(workflowId.routePoint?.href.value).toBe('/workflows/${workflowId}');

        const templates = workflows.children!.find((c) => c.name === 'templates')!;
        const templateId = templates.children!.find((c) => c.type === 'variable')!;
        expect(templateId.routePoint?.href.value).toBe('/workflows/templates/${templateId}');
    });

    it('keeps App Router page.tsx dirname-only behavior', async () => {
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            'app/users/[userId]/page.tsx',
            'app/users/[userId]/settings/page.tsx',
        ]);

        const tree = await analyzeRoutesTree(config);
        const users = tree.children!.find((c) => c.name === 'users')!;
        const userId = users.children!.find((c) => c.type === 'variable')!;
        expect(userId.routePoint?.href.value).toBe('/users/${userId}');
        expect(userId.children!.find((c) => c.name === 'settings')?.routePoint?.href.value).toBe(
            '/users/${userId}/settings'
        );
    });
});
