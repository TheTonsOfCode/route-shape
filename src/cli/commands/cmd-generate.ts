import {ReadConfig} from "@/cli/core/read-config.ts";
import process from "node:process";
import {CreateDefaultLogger} from "@/cli/core/default-logger.ts";
import {RouteShapeCLILogger} from "@/cli/type.ts";
import {analyzeRoutesTree} from "@/cli/core/generate/route-analyzer.ts";
import {generateRoutingFile} from "@/cli/core/generate/routing-file-writer.ts";

export async function CMD_Generate() {

    const config = await ReadConfig(process.cwd());
    const logger: RouteShapeCLILogger = CreateDefaultLogger(config.debug);

    try {
        logger.info('Analyzing routes...');
        const routeTree = await analyzeRoutesTree(config);

        if (config.debug) {
            logger.debug('Route tree generated');
            console.log(JSON.stringify(routeTree, undefined, 2));
        }

        logger.info('Generating routing file: {outputFile}', { outputFile: config.outputRoutingFile });
        await generateRoutingFile(routeTree, config);
        
        logger.success('Routing file generated successfully: {outputFile}', { outputFile: config.outputRoutingFile });
    } catch (error) {
        logger.error('Failed to generate routing file');
        console.error(error);
        throw error;
    }
}
