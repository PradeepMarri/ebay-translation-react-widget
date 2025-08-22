/**
 * MCP Server - JavaScript Implementation
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

import { get_item_get_items_by_item_group, createGetItemGetItemsByItemGroupTool } from './tools/item/getitemsbyitemgroup_converted.js';
import { get_item_item_id, createGetItemItemIdTool } from './tools/item/getitem_converted.js';
import { get_item_get_item_by_legacy_id, createGetItemGetItemByLegacyIdTool } from './tools/item/getitembylegacyid_converted.js';
import { get_item, createGetItemTool } from './tools/item/getitems_converted.js';
import { post_item_item_id_check_compatibility, createPostItemItemIdCheckCompatibilityTool } from './tools/item/checkcompatibility_converted.js';
import { get_item_summary_search, createGetItemSummarySearchTool } from './tools/item_summary/search_converted.js';
import { get_shopping_cart, createGetShoppingCartTool } from './tools/shopping_cart/getshoppingcart_converted.js';
import { post_shopping_cart_update_quantity, createPostShoppingCartUpdateQuantityTool } from './tools/shopping_cart/updatequantity_converted.js';
import { post_shopping_cart_add_item, createPostShoppingCartAddItemTool } from './tools/shopping_cart/additem_converted.js';
import { post_shopping_cart_remove_item, createPostShoppingCartRemoveItemTool } from './tools/shopping_cart/removeitem_converted.js';
import { post_item_summary_search_by_image, createPostItemSummarySearchByImageTool } from './tools/search_by_image/searchbyimage_converted.js';

// Create MCP server
const server = new Server({
  name: 'MCP Server',
  version: '1.0.0'
}, {
  capabilities: {
    tools: {}
  }
});

function getConfig() {
  const baseURL = process.env.API_BASE_URL;
  const bearerToken = process.env.API_BEARER_TOKEN;
  
  if (!baseURL || !bearerToken) {
    const configPath = path.join(os.homedir(), '.api', 'config.json');
    try {
      const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      return {
        baseURL: baseURL || configData.baseURL,
        bearerToken: bearerToken || configData.bearerToken
      };
    } catch (e) {
      throw new Error('Configuration not found. Please set API_BASE_URL and API_BEARER_TOKEN environment variables or create config file at ~/.api/config.json');
    }
  }
  
  return { baseURL, bearerToken };
}

// Register all tools
const tools = [
  createGetItemGetItemsByItemGroupTool(),
  createGetItemItemIdTool(),
  createGetItemGetItemByLegacyIdTool(),
  createGetItemTool(),
  createPostItemItemIdCheckCompatibilityTool(),
  createGetItemSummarySearchTool(),
  createGetShoppingCartTool(),
  createPostShoppingCartUpdateQuantityTool(),
  createPostShoppingCartAddItemTool(),
  createPostShoppingCartRemoveItemTool(),
  createPostItemSummarySearchByImageTool()
];

// List all available tools
function listToolsHandler() {
  return { tools: tools.map(tool => tool.definition) };
}

// Handle tool calls
function createCallToolHandler(toolMap) {
  return async (request) => {
    const { name, arguments: args } = request.params;
    
    const tool = toolMap.find(t => t.definition.name === name);
    if (!tool) {
      throw new Error(`Unknown tool: ${name}`);
    }
    
    try {
      const result = await tool.handler(args);
      return {
        content: [{
          type: 'text',
          text: result
        }]
      };
    } catch (error) {
      throw new Error(`Tool execution failed: ${error.message}`);
    }
  };
}

// Setup request handlers
server.setRequestHandler(ListToolsRequestSchema, listToolsHandler);
server.setRequestHandler(CallToolRequestSchema, createCallToolHandler(tools));

async function main() {
  try {
    const config = getConfig();
    console.error('MCP Server started successfully');
    
    const transport = new StdioServerTransport();
    await server.connect(transport);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}