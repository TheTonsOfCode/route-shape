import {readFile, writeFile} from 'fs/promises';
import {CONFIG_FILE_NAME} from "../core/constants";
import {existsSync} from "fs";
import {join} from 'path';
import {RouteShapeCLILogger} from "@/cli/type.ts";
import {CreateDefaultLogger} from "@/cli/core/default-logger.ts";

async function detectModuleSystem(): Promise<'esm' | 'cjs'> {
    const packageJsonPath = join(process.cwd(), 'package.json');
    
    if (!existsSync(packageJsonPath)) {
        return 'cjs';
    }
    
    try {
        const content = await readFile(packageJsonPath, 'utf-8');
        const packageJson = JSON.parse(content);
        
        if (packageJson.type === 'module') {
            return 'esm';
        }
        
        // Maybe check for .mjs files or other ESM indicators
        // For now, default to CommonJS if not explicitly set to module
        return 'cjs';
    } catch (error) {
        // Default to CommonJS on error
        return 'cjs';
    }
}

function getExportStatement(moduleSystem: 'esm' | 'cjs'): string {
    return moduleSystem === 'esm' ? 'export default config;' : 'module.exports = config;';
}

async function generateDefaultConfig(): Promise<string> {
    const moduleSystem = await detectModuleSystem();
    const exportStatement = getExportStatement(moduleSystem);
    
    return `/** @type {import('route-shape/cli/type').RouteShapeCLIConfig} */
const config = {
    routePointFiles: ['page.{jsx,tsx}'],
    includes: ['app/\\[locale\\]/**/(page|layout|_r).{js,ts,jsx,tsx}'],
    excludes: ['node_modules', 'dist', 'build'],
    outputRoutingFile: 'src/routing.ts',
    routeParametersType: 'string',
    naming: {
        routeVariable: '$route',
        routingVariableName: 'ROUTING',
        routingPointsVariableName: 'ROUTING_POINTS',
        routeNodesVariableName: 'NAVIGATION_TREE',
    },
    containerizeDirectories: true,
    generateRoutingPoints: true,
};

${exportStatement}`;
}

export async function CMD_InitConfig() {
    const logger: RouteShapeCLILogger = CreateDefaultLogger();

    if (existsSync(CONFIG_FILE_NAME)) {
        logger.success('Configuration file already exists. Please remove the existing configuration file before creating a new default one');
        return;
    }

    try {
        const configContent = await generateDefaultConfig();
        await writeFile(CONFIG_FILE_NAME, configContent, 'utf-8');
        logger.success('Configuration file created successfully');
    } catch (error: any) {
        logger.error(error?.message);
    }
}