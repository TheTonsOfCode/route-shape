import {resolve} from "pathe";
import {CONFIG_FILE_NAME} from "./constants.ts";
import {existsSync} from "fs";
import {pathToFileURL} from "url";
import {ROUTE_SHAPE_DEFAULT_CONFIG, RouteShapeCLIConfig} from "@/cli/type.ts";

export async function ReadConfig(projectPath: string): Promise<RouteShapeCLIConfig> {
    const configPath = resolve(projectPath, CONFIG_FILE_NAME);

    if (!existsSync(configPath)) {
        throw new Error(`No "${CONFIG_FILE_NAME}" detected`)
    }

    try {
        const configModule = await import(pathToFileURL(configPath).href);

        if (!configModule.default || Object.keys(configModule.default).length === 0) {
            throw new Error(`Config found, but default export is undefined`)
        }

        const userConfig: Partial<RouteShapeCLIConfig> = configModule.default || {};

        return {
            ...ROUTE_SHAPE_DEFAULT_CONFIG,
            ...userConfig,
            naming: {
                ...ROUTE_SHAPE_DEFAULT_CONFIG.naming,
                ...userConfig.naming,
            },
        };
    } catch (error) {
        throw error;
    }
}