import {GenerationRouteNode} from '../type.ts';
import {WriterFunction} from 'ts-morph';

interface RouteNode {
    _?: string;
    _transparent?: boolean;
    $?: RouteNode;
    $$$?: RouteNode;
    [key: string]: RouteNode | string | boolean | undefined;
}

interface RouteNodesTree {
    _?: string;
    [key: string]: RouteNode | string | undefined;
}

function sortNavigationKeys(keys: string[]): string[] {
    return keys.sort((a, b) => {
        const aIsSpecial = a === '_' || a === '$' || a === '$$$';
        const bIsSpecial = b === '_' || b === '$' || b === '$$$';
        
        if (aIsSpecial && bIsSpecial) {
            const specialOrder = { '_': 0, '$': 1, '$$$': 2 };
            return specialOrder[a as keyof typeof specialOrder] - specialOrder[b as keyof typeof specialOrder];
        }
        
        if (aIsSpecial && !bIsSpecial) {
            if (a === '_') return 1;
            return 1;
        }
        if (!aIsSpecial && bIsSpecial) {
            if (b === '_') return -1;
            return -1;
        }
        
        const aStartsWithUnderscore = a.startsWith('_');
        const bStartsWithUnderscore = b.startsWith('_');
        
        if (aStartsWithUnderscore && !bStartsWithUnderscore) return -1;
        if (!aStartsWithUnderscore && bStartsWithUnderscore) return 1;
        
        return a.localeCompare(b);
    });
}

export function generateNavigationTreeLiteral(routeTree: GenerationRouteNode): WriterFunction {
    // 1. Convert tree to nodes structure
    const nodes: RouteNodesTree = {};
    
    if (routeTree.routePoint?.key) {
        nodes._ = routeTree.routePoint.key;
    }
    
    if (routeTree.children && routeTree.children.length > 0) {
        (function processChildren(children: GenerationRouteNode[], parentNode: RouteNode | RouteNodesTree): void {
            for (const child of children) {
                // Hoist route-group folders and ROUTING namespaces so NAVIGATION_TREE stays URL-shaped
                if (child.type === 'container-directory' || child.type === 'routing-namespace') {
                    if (child.children) processChildren(child.children, parentNode);
                    continue;
                }
                
                const childName = child.name;
                const isTransparent = child.routeData?.transparent === true;
                
                const targetKey = child.type === 'variable' 
                    ? (child.variableType === 'catch-all' || childName.startsWith('...') ? '$$$' : '$')
                    : childName;
                
                if (!parentNode[targetKey]) parentNode[targetKey] = {};
                const targetNode = parentNode[targetKey] as RouteNode;
                
                if (child.routePoint?.key) targetNode._ = child.routePoint.key;
                if (child.type !== 'variable' && isTransparent) targetNode._transparent = true;
                if (child.children?.length) processChildren(child.children, targetNode);
            }
        })(routeTree.children, nodes);
    }
    
    // 2. Generate WriterFunction
    return (writer) => {
        // Helper functions for writing nodes
        const writeNodeProperty = (key: string, node: RouteNode, needsComma: boolean = false): void => {
            const needsQuotes = !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) && key !== '$' && key !== '$$$';
            writer.write(needsQuotes ? `'${key}': ` : `${key}: `);
            writeNodeValue(node, needsComma);
        };
        
        const writeNodeValue = (node: RouteNode, needsComma: boolean = false): void => {
            const hasRoutePoint = typeof node._ === 'string';
            const isTransparent = node._transparent === true;
            const hasSingleParam = !!node.$;
            const hasCatchAll = !!node.$$$;
            const namedKeys = sortNavigationKeys(Object.keys(node).filter(k => k !== '_' && k !== '_transparent' && k !== '$' && k !== '$$$'));
            const hasNamedSegments = namedKeys.length > 0;
            
            // Simple case: only route point, no children, not transparent
            if (hasRoutePoint && !isTransparent && !hasSingleParam && !hasCatchAll && !hasNamedSegments) {
                writer.write(`{ _: '${node._}' }`);
                if (needsComma) writer.write(',');
                return;
            }
            
            // Complex case
            writer.write('{').newLine();
            writer.indent(() => {
                const properties: Array<() => void> = [];
                
                if (hasRoutePoint) properties.push(() => writer.write(`_: '${node._}'`));
                if (isTransparent) properties.push(() => writer.write('_transparent: true'));
                
                namedKeys.forEach((namedKey) => {
                    const childNode = node[namedKey];
                    if (typeof childNode === 'object') {
                        properties.push(() => writeNodeProperty(namedKey, childNode, false));
                    }
                });
                
                if (hasSingleParam) {
                    properties.push(() => {
                        writer.write('$: ');
                        writeNodeValue(node.$!, false);
                    });
                }
                
                if (hasCatchAll) {
                    properties.push(() => {
                        writer.write('$$$: ');
                        writeNodeValue(node.$$$!, false);
                    });
                }
                
                properties.forEach((prop, index) => {
                    prop();
                    if (index < properties.length - 1) writer.write(',').newLine();
                });
            });
            writer.newLine().write('}');
            if (needsComma) writer.write(',');
        };
        
        // Write main structure
        writer.write('{').newLine();
        writer.indent(() => {
            const keys = sortNavigationKeys(Object.keys(nodes));
            const hasRootRoutePoint = nodes._ !== undefined;
            let propertyIndex = 0;
            const totalProperties = keys.length;
            
            if (hasRootRoutePoint) {
                writer.write(`_: '${nodes._}'`);
                if (keys.length > 1) writer.write(',').newLine();
                propertyIndex++;
            }
            
            keys.forEach((key) => {
                if (key === '_') return;
                
                const value = nodes[key];
                if (typeof value === 'object') {
                    writeNodeProperty(key, value, propertyIndex < totalProperties - 1);
                    if (propertyIndex < totalProperties - 1) writer.newLine();
                    propertyIndex++;
                }
            });
        });
        writer.newLine().write('}');
    };
}
