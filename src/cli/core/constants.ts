import {RouteShapeCLIConfig, RouteShapeCLIConfigNaming} from "@/cli/type.ts";

export const CONFIG_FILE_NAME = '.route-shape.config.js';

export function ConfigNaming(config?: RouteShapeCLIConfig): RouteShapeCLIConfigNaming {
    const naming = config?.naming;
    return {
        routingKeysCase: naming?.routingKeysCase || 'pascal',
        routeParametersCase: naming?.routeParametersCase || 'camel',
        rootName: naming?.rootName || 'home',
        variableRouteKey: naming?.variableRouteKey || 'View',

        routeVariable: naming?.routeVariable || '$route',
        routingVariableName: naming?.routingVariableName || 'routes',
        routeNodesVariableName: naming?.routeNodesVariableName || 'navigationTree',
        routingPointsVariableName: naming?.routingPointsVariableName || 'routingPoints',
    }
}