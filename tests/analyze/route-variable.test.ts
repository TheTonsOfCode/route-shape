import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { analyzeRoutesTree } from '@/cli/core/generate/route-analyzer.ts';
import { RouteShapeCLIConfig } from '@/cli/type.ts';
import * as fileMatcher from '@/cli/core/generate/file-matcher.ts';
import { writeFile, mkdir, rm } from 'fs/promises';
import { join } from 'pathe';

// Mock the file-matcher module
vi.mock('@/cli/core/generate/file-matcher.ts', () => ({
    findMatchingFiles: vi.fn(),
}));

describe('route-variable extraction', () => {
    const mockConfig: RouteShapeCLIConfig = {
        naming: {
            routeVariable: '$route',
        },
        routePointFiles: ['page.{jsx,tsx}'],
        includes: ['app/**/(page|layout).{js,ts,jsx,tsx}'],
        excludes: ['node_modules'],
        outputRoutingFile: 'src/routing.ts',
    };

    beforeEach(async () => {
        vi.clearAllMocks();
    });

    afterEach(async () => {
        // Clean up test directory
        try {
            await rm('app', { recursive: true, force: true });
        } catch (error) {
            // Ignore cleanup errors
        }
    });

    it('should override variable node name with routeVariable data', async () => {
        // Create test files
        const pageFile = 'app/[id]/page.tsx';
        await mkdir('app/[id]', { recursive: true });
        await writeFile(pageFile, `
export const $route = { name: 'userId' };

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const idNode = result.children![0];
        
        // The variable node should have been renamed from 'id' to 'userId'
        expect(idNode.name).toBe('userId');
        expect(idNode.type).toBe('variable');
        expect(idNode.variableType).toBe('required');
        expect(idNode.routePoint).toBeDefined();
        expect(idNode.routeData).toEqual({ name: 'userId' });
    });

    it('should handle multiple files in same directory with route variable', async () => {
        // Create test files
        const layoutFile = 'app/[id]/layout.tsx';
        const pageFile = 'app/[id]/page.tsx';
        
        await mkdir('app/[id]', { recursive: true });
        await writeFile(layoutFile, `
export const $route = { name: 'userId' };

export default function Layout({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
}
`);

        await writeFile(pageFile, `
export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test files
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            layoutFile,
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const idNode = result.children![0];
        
        // The variable node should have been renamed from 'id' to 'userId'
        expect(idNode.name).toBe('userId');
        expect(idNode.type).toBe('variable');
        expect(idNode.routePoint).toBeDefined(); // page.tsx makes it a route point
        expect(idNode.routeData).toEqual({ name: 'userId' });
    });

    it('should override static directory nodes with routeVariable data', async () => {
        // Create test files
        const pageFile = 'app/portal/page.tsx';
        await mkdir('app/portal', { recursive: true });
        await writeFile(pageFile, `
export const $route = { name: 'adminPanel' };

export default function Page() {
    return <div>Portal</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const portalNode = result.children![0];
        
        // The static directory name SHOULD be overridden
        expect(portalNode.name).toBe('adminPanel');
        expect(portalNode.type).toBe('directory');
        expect(portalNode.routeData).toEqual({ name: 'adminPanel' });
    });

    it('should handle nested route variables', async () => {
        // Create test files
        const pageFile = 'app/[projectId]/[userId]/page.tsx';
        await mkdir('app/[projectId]/[userId]', { recursive: true });
        await writeFile(pageFile, `
export const $route = { name: 'memberId' };

export default function Page() {
    return <div>Member Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const projectNode = result.children![0];
        
        // projectId should not be overridden (not the immediate parent)
        expect(projectNode.name).toBe('projectId');
        expect(projectNode.type).toBe('variable');
        
        const userNode = projectNode.children![0];
        // userId SHOULD be overridden to memberId (immediate parent)
        expect(userNode.name).toBe('memberId');
        expect(userNode.type).toBe('variable');
        expect(userNode.routePoint).toBeDefined();
        expect(userNode.routeData).toEqual({ name: 'memberId' });
    });

    it('should throw error if route variable is not an object', async () => {
        // Create test files
        const pageFile = 'app/[id]/page.tsx';
        await mkdir('app/[id]', { recursive: true });
        await writeFile(pageFile, `
export const $route = "not an object";

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act & Assert
        await expect(analyzeRoutesTree(mockConfig)).rejects.toThrow(
            /must be an object literal/
        );
    });

    it('should support custom routeVariable name from config', async () => {
        // Create test files with custom variable name
        const pageFile = 'app/[id]/page.tsx';
        await mkdir('app/[id]', { recursive: true });
        await writeFile(pageFile, `
export const $customRoute = { name: 'customUserId' };

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act with custom config
        const customConfig = {
            ...mockConfig,
            naming: {
                ...mockConfig.naming,
                routeVariable: '$customRoute',
            }
        };
        const result = await analyzeRoutesTree(customConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const idNode = result.children![0];
        
        expect(idNode.name).toBe('customUserId');
        expect(idNode.routeData).toEqual({ name: 'customUserId' });
    });

    it('should handle route variable with collection property', async () => {
        // Create test files
        const pageFile = 'app/[id]/page.tsx';
        await mkdir('app/[id]', { recursive: true });
        await writeFile(pageFile, `
export const $route = { name: 'userId', collection: true };

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const idNode = result.children![0];
        
        expect(idNode.name).toBe('userId');
        expect(idNode.routeData).toEqual({ 
            name: 'userId', 
            collection: true 
        });
    });

    it('should throw error if route variable contains unparseable values like template strings', async () => {
        // Create test files with template string
        const pageFile = 'app/[id]/page.tsx';
        await mkdir('app/[id]', { recursive: true });
        await writeFile(pageFile, `
const dynamicName = 'user';
export const $route = { name: \`\${dynamicName}Id\` };

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test file
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            pageFile,
        ]);

        // Act & Assert
        await expect(analyzeRoutesTree(mockConfig)).rejects.toThrow(
            /is not parseable/
        );
    });

    it('should handle multiple files overriding different levels in hierarchy', async () => {
        // Create test structure: /app/admin/user/[id]/page.tsx
        // - /app/admin/layout.tsx overrides 'admin' -> 'management'
        // - /app/admin/user/[id]/page.tsx overrides '[id]' -> 'userId'
        
        const layoutFile = 'app/admin/layout.tsx';
        const pageFile = 'app/admin/user/[id]/page.tsx';
        
        await mkdir('app/admin/user/[id]', { recursive: true });
        
        await writeFile(layoutFile, `
export const $route = { name: 'management' };

export default function Layout({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
}
`);

        await writeFile(pageFile, `
export const $route = { name: 'userId' };

export default function Page() {
    return <div>User Page</div>;
}
`);

        // Mock the file matcher to return our test files
        vi.mocked(fileMatcher.findMatchingFiles).mockResolvedValue([
            layoutFile,
            pageFile,
        ]);

        // Act
        const result = await analyzeRoutesTree(mockConfig);

        // Assert
        expect(result.children).toHaveLength(1);
        const adminNode = result.children![0];
        
        // 'admin' should be overridden to 'management' by layout.tsx
        expect(adminNode.name).toBe('management');
        expect(adminNode.type).toBe('directory');
        expect(adminNode.routeData).toEqual({ name: 'management' });
        
        const userNode = adminNode.children![0];
        expect(userNode.name).toBe('user');
        expect(userNode.type).toBe('directory');
        
        const idNode = userNode.children![0];
        // '[id]' should be overridden to 'userId' by page.tsx
        expect(idNode.name).toBe('userId');
        expect(idNode.type).toBe('variable');
        expect(idNode.variableType).toBe('required');
        expect(idNode.routePoint).toBeDefined();
        expect(idNode.routeData).toEqual({ name: 'userId' });
    });
});
