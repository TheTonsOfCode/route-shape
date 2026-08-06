import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    analyzeRoutesTree,
    extractBaseDirectories,
    stripBaseDirectories,
} from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';

vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('extractBaseDirectories / stripBaseDirectories', () => {
    it('collects base dirs from every include pattern', () => {
        const bases = extractBaseDirectories(
            ['app/**/(page|layout).{js,jsx,ts,tsx}', 'pages/**/index.{js,jsx,ts,tsx}'],
            true
        );
        expect(bases).toEqual(['pages', 'app'].sort((a, b) => b.length - a.length));
        expect(bases).toContain('app');
        expect(bases).toContain('pages');
    });

    it('prefers longer matching prefixes when stripping', () => {
        const bases = extractBaseDirectories(['src/app/**/*.tsx', 'app/**/*.tsx'], true);
        expect(stripBaseDirectories('src/app/posts', bases)).toBe('posts');
        expect(stripBaseDirectories('app/posts', bases)).toBe('posts');
    });

    it('leaves paths untouched when no base matches', () => {
        expect(stripBaseDirectories('other/posts', ['app', 'pages'])).toBe('other/posts');
    });
});

describe('hybrid Next.js app/ + pages/ includes', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const hybridConfig: RouteShapeCLIConfig = {
        naming: {
            routeVariable: '$route',
            routingVariableName: 'routes',
            variableRouteKey: 'View',
            rootName: 'home',
        },
        routePointFiles: ['page.{js,jsx,ts,tsx}', 'index.{js,jsx,ts,tsx}'],
        includes: [
            'app/**/(page|layout).{js,jsx,ts,tsx}',
            'pages/**/index.{js,jsx,ts,tsx}',
        ],
        excludes: ['node_modules', 'pages/api/**'],
        outputRoutingFile: 'routing.ts',
        containerizeDirectories: true,
        routeParametersType: 'string',
    };

    it('strips both app/ and pages/ roots so routes share the same URL space', async () => {
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            'app/page.tsx',
            'app/posts/page.tsx',
            'app/posts/drafts/page.tsx',
            'pages/posts/[postId]/index.tsx',
            'pages/posts/[postId]/replies/[replyId]/preview/index.tsx',
            'pages/reports/index.tsx',
        ]);

        const result = await analyzeRoutesTree(hybridConfig);

        expect(result.routePoint?.href.value).toBe('/');

        const posts = result.children!.find((c) => c.name === 'posts');
        expect(posts).toBeDefined();
        expect(posts!.routePath).toBe('/posts');
        expect(posts!.routePoint?.href.value).toBe('/posts');

        // Must NOT keep a top-level `pages` or `app` segment
        expect(result.children!.some((c) => c.name === 'pages' || c.name === 'app')).toBe(false);

        const reports = result.children!.find((c) => c.name === 'reports');
        expect(reports?.routePath).toBe('/reports');
        expect(reports?.routePoint?.href.value).toBe('/reports');

        const postId = posts!.children!.find((c) => c.type === 'variable');
        expect(postId?.routePath).toBe('/posts/[postId]');
        expect(postId?.routePoint?.href.value).toBe('/posts/${postId}');
    });

    it('uses View.Home when a dynamic segment has an index page and 2+ child routes', async () => {
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            'app/posts/page.tsx',
            'pages/posts/[postId]/index.tsx',
            'pages/posts/[postId]/edit/index.tsx',
            'pages/posts/[postId]/replies/[replyId]/preview/index.tsx',
            'pages/posts/[postId]/replies/[replyId]/archive/index.tsx',
        ]);

        const result = await analyzeRoutesTree(hybridConfig);
        const posts = result.children!.find((c) => c.name === 'posts')!;
        const postId = posts.children!.find((c) => c.type === 'variable')!;

        // edit + replies => >= 2 children → View.Home (avoids object overwrite)
        expect(postId.children).toHaveLength(2);
        expect(postId.routePoint?.href.path).toBe('Posts.View.Home');
        expect(postId.routePoint?.href.value).toBe('/posts/${postId}');
        expect(postId.routePoint?.href.parameters).toEqual(['postId']);

        const edit = postId.children!.find((c) => c.name === 'edit')!;
        expect(edit.routePoint?.href.path).toBe('Posts.View.Edit');

        const replies = postId.children!.find((c) => c.name === 'replies')!;
        const replyId = replies.children!.find((c) => c.type === 'variable')!;
        // replyId has preview + archive children but is NOT itself a route point
        expect(replyId.routePoint).toBeUndefined();
        expect(replyId.children).toHaveLength(2);

        const replyPreview = replyId.children!.find((c) => c.name === 'preview')!;
        const replyArchive = replyId.children!.find((c) => c.name === 'archive')!;
        expect(replyPreview.routePoint?.href.value).toBe('/posts/${postId}/replies/${replyId}/preview');
        expect(replyArchive.routePoint?.href.value).toBe('/posts/${postId}/replies/${replyId}/archive');
        // replyId has no page → omitted from ROUTING nesting
        expect(replyPreview.routePoint?.href.path).toBe('Posts.View.Replies.Preview');
        expect(replyArchive.routePoint?.href.path).toBe('Posts.View.Replies.Archive');
    });

    it('keeps View (without Home) when a dynamic segment has fewer than 2 children', async () => {
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            'app/users/page.tsx',
            'app/users/[userId]/page.tsx',
            'app/users/[userId]/settings/page.tsx',
        ]);

        const result = await analyzeRoutesTree(hybridConfig);
        const users = result.children!.find((c) => c.name === 'users')!;
        const userId = users.children!.find((c) => c.type === 'variable')!;

        expect(userId.children).toHaveLength(1);
        expect(userId.routePoint?.href.path).toBe('Users.View');
        expect(userId.routePoint?.href.value).toBe('/users/${userId}');
    });
});
