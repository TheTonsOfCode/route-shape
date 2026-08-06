import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analyzeRoutesTree } from '@/cli/core/generate/route-analyzer.ts';
import {
	flattenIncludePatterns,
	normalizeIncludeGroups,
	resolveFileRoutingPrefix,
} from '@/cli/core/generate/include-groups.ts';
import { generateRoutingObjectLiteral } from '@/cli/core/generate/generators/routing-object-generator.ts';
import { generateNavigationTreeLiteral } from '@/cli/core/generate/generators/navigation-tree-generator.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';
import { Project } from 'ts-morph';

vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
	findMatchingFiles: vi.fn(),
}));

function writerToString(writerFn: (writer: any) => void): string {
	const project = new Project({ skipAddingFilesFromTsConfig: true });
	const sf = project.createSourceFile('tmp.ts', 'export const X = {};', { overwrite: true });
	const decl = sf.getVariableDeclarationOrThrow('X');
	decl.setInitializer(writerFn as any);
	return decl.getInitializerOrThrow().getText();
}

describe('include groups helpers', () => {
	it('normalizes string and prefixed object entries', () => {
		const groups = normalizeIncludeGroups([
			'app/**/page.tsx',
			{ prefix: 'Pages', includes: ['pages/**/index.tsx'] },
		]);
		expect(groups).toEqual([
			{ prefix: null, patterns: ['app/**/page.tsx'] },
			{ prefix: 'Pages', patterns: ['pages/**/index.tsx'] },
		]);
		expect(flattenIncludePatterns([
			'app/**/page.tsx',
			{ prefix: 'Pages', includes: ['pages/**/index.tsx', 'pages/**/page.tsx'] },
		])).toEqual(['app/**/page.tsx', 'pages/**/index.tsx', 'pages/**/page.tsx']);
	});

	it('resolves file prefix from the first matching group', () => {
		const groups = normalizeIncludeGroups([
			'app/**/page.tsx',
			{ prefix: 'Pages', includes: ['pages/**/index.tsx'] },
		]);
		expect(resolveFileRoutingPrefix('app/posts/page.tsx', groups)).toBeNull();
		expect(resolveFileRoutingPrefix('pages/posts/[id]/index.tsx', groups)).toBe('Pages');
	});

	it('rejects invalid include groups', () => {
		expect(() => normalizeIncludeGroups([{ prefix: '', includes: ['pages/**'] } as any])).toThrow(/prefix/);
		expect(() => normalizeIncludeGroups([{ prefix: 'Pages', includes: [] } as any])).toThrow(/includes/);
	});
});

describe('prefixed includes → ROUTING.Pages.*', () => {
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
		routePointFiles: ['page.{js,jsx,ts,tsx}', 'index.{js,jsx,ts,tsx}'],
		includes: [
			'app/**/(page|layout).{js,jsx,ts,tsx}',
			{ prefix: 'Pages', includes: ['pages/**/index.{js,jsx,ts,tsx}'] },
		],
		excludes: ['node_modules'],
		outputRoutingFile: 'routing.ts',
		containerizeDirectories: true,
		routeParametersType: 'string',
	};

	it('nests pages routes under ROUTING.Pages while keeping URL values', async () => {
		vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
			'app/page.tsx',
			'app/posts/page.tsx',
			'app/posts/drafts/page.tsx',
			'pages/reports/index.tsx',
			'pages/posts/[postId]/index.tsx',
			'pages/posts/[postId]/edit/index.tsx',
			'pages/posts/[postId]/replies/[replyId]/preview/index.tsx',
			'pages/posts/[postId]/replies/[replyId]/archive/index.tsx',
		]);

		const tree = await analyzeRoutesTree(config);

		const pagesNs = tree.children!.find((c) => c.type === 'routing-namespace' && c.name === 'Pages');
		expect(pagesNs).toBeDefined();

		const appPosts = tree.children!.find((c) => c.name === 'posts' && c.type === 'directory');
		expect(appPosts?.routePoint?.href.path).toBe('Posts.Home');
		expect(appPosts?.routePoint?.href.value).toBe('/posts');

		const pagesPosts = pagesNs!.children!.find((c) => c.name === 'posts');
		const postId = pagesPosts!.children!.find((c) => c.type === 'variable')!;
		expect(postId.routePoint?.href.path).toBe('Pages.Posts.View.Home');
		expect(postId.routePoint?.href.value).toBe('/posts/${postId}');

		const routingSource = writerToString(generateRoutingObjectLiteral(tree, config));
		expect(routingSource).toContain('Pages:');
		expect(routingSource).toContain('Home: (postId: string) => `/posts/${postId}`');
		expect(routingSource).toMatch(/Posts:\s*\{[^]*Home:\s*'\/posts'/);

		// NAVIGATION_TREE stays URL-shaped (namespace hoisted) so breadcrumbs still work
		const navSource = writerToString(generateNavigationTreeLiteral(tree));
		expect(navSource).not.toContain('Pages:');
		expect(navSource).toContain('posts:');
		expect(navSource).toContain("_: 'PagesPostsView'");
	});

	it('still supports plain string includes without prefix', async () => {
		const flatConfig: RouteShapeCLIConfig = {
			...config,
			includes: [
				'app/**/page.tsx',
				'pages/**/index.tsx',
			],
		};

		vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
			'app/posts/page.tsx',
			'pages/posts/[postId]/index.tsx',
		]);

		const tree = await analyzeRoutesTree(flatConfig);
		expect(tree.children!.some((c) => c.type === 'routing-namespace')).toBe(false);

		const posts = tree.children!.find((c) => c.name === 'posts')!;
		const postId = posts.children!.find((c) => c.type === 'variable')!;
		expect(postId.routePoint?.href.path).toBe('Posts.View');
		expect(postId.routePoint?.href.value).toBe('/posts/${postId}');
	});
});
