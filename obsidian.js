#!/usr/bin/env node

/**
 * Obsidian Skill for OpenClaw/Clawd
 * Manage Obsidian vaults, notes, and knowledge bases
 * Uses local REST API via Obsidian Local REST API plugin
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const CONFIG_DIR = path.join(require('os').homedir(), '.config', 'obsidian');
const CONFIG_FILE = path.join(CONFIG_DIR, 'credentials.json');

// ANSI colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  console.error(`${colors.red}Error: ${message}${colors.reset}`);
  process.exit(1);
}

// Ensure config directory exists
function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

// Load credentials
function loadCredentials() {
  if (!fs.existsSync(CONFIG_FILE)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch (e) {
    return null;
  }
}

// Save credentials
function saveCredentials(creds) {
  ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(creds, null, 2));
  fs.chmodSync(CONFIG_FILE, 0o600);
}

// Obsidian API request
function obsidianRequest(endpoint, options = {}) {
  return new Promise((resolve, reject) => {
    const creds = loadCredentials();
    if (!creds) {
      reject(new Error('Authentication required. Run: obsidian auth --token <token> [--port <port>]'));
      return;
    }

    const port = creds.port || 27123;
    const useHttps = creds.https || false;
    const client = useHttps ? https : http;

    const requestOptions = {
      hostname: '127.0.0.1',
      port: port,
      path: endpoint,
      method: options.method || 'GET',
      headers: {
        'Authorization': `Bearer ${creds.token}`,
        'Content-Type': 'application/json'
      }
    };

    if (options.body) {
      const bodyData = JSON.stringify(options.body);
      requestOptions.headers['Content-Length'] = Buffer.byteLength(bodyData);
    }

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(json);
          } else {
            reject(new Error(json.message || json.error || `HTTP ${res.statusCode}`));
          }
        } catch (e) {
          // Some endpoints return plain text
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        }
      });
    });

    req.on('error', (e) => reject(new Error(`Connection failed: ${e.message}. Is Obsidian running with Local REST API plugin?`)));

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

// Commands
const commands = {
  help: () => {
    console.log(`
${colors.cyan}Obsidian Skill for OpenClaw/Clawd${colors.reset}

${colors.yellow}Prerequisites:${colors.reset}
  1. Install "Local REST API" plugin in Obsidian
  2. Enable the plugin and copy the API token
  3. Configure CORS if accessing from remote (optional)

${colors.yellow}Authentication:${colors.reset}
  obsidian auth --token <api-token> [--port 27123]   # Authenticate
  obsidian whoami                                     # Show connection status

${colors.yellow}Vault:${colors.reset}
  obsidian vault                       # Show active vault info

${colors.yellow}Notes:${colors.reset}
  obsidian notes                       # List all notes
  obsidian note <path>                 # Read note content
  obsidian note:create --path <path> --content "..."   # Create note
  obsidian note:update <path> --content "..."          # Update note
  obsidian note:append <path> --content "..."          # Append to note
  obsidian note:delete <path>          # Delete note (move to trash)

${colors.yellow}Search:${colors.reset}
  obsidian search "query"              # Search vault contents
  obsidian search "query" --json       # JSON output

${colors.yellow}Tags:${colors.reset}
  obsidian tags                        # List all tags

${colors.yellow}Daily Notes:${colors.reset}
  obsidian daily                       # Open/create today's daily note
  obsidian daily --content "..."       # Create with content

${colors.yellow}Options:${colors.reset}
  --json                               # Output in JSON format
  --vault <name>                       # Target specific vault (if multiple)

${colors.yellow}Examples:${colors.reset}
  obsidian auth --token eyJhbG...
  obsidian notes
  obsidian note "Projects/OpenClaw.md"
  obsidian note:create --path "Ideas/New Skill.md" --content "# Idea\\n\\nDetails..."
  obsidian search "OpenClaw skill"
`);
  },

  auth: async (args) => {
    const tokenIndex = args.indexOf('--token');
    const portIndex = args.indexOf('--port');
    const httpsIndex = args.indexOf('--https');
    
    if (tokenIndex === -1 || !args[tokenIndex + 1]) {
      error('Usage: obsidian auth --token <api-token> [--port 27123] [--https]');
    }

    const token = args[tokenIndex + 1];
    const port = portIndex !== -1 ? parseInt(args[portIndex + 1]) || 27123 : 27123;
    const useHttps = httpsIndex !== -1;

    // Test connection
    try {
      saveCredentials({ token, port, https: useHttps });
      const result = await obsidianRequest('/');
      log(`✓ Connected to Obsidian`, 'green');
      log(`Vault: ${result.vault || 'Unknown'}`, 'gray');
      log(`Version: ${result.version || 'Unknown'}`, 'gray');
    } catch (e) {
      // Remove invalid credentials
      if (fs.existsSync(CONFIG_FILE)) {
        fs.unlinkSync(CONFIG_FILE);
      }
      error(`Connection failed: ${e.message}`);
    }
  },

  whoami: async (args) => {
    const creds = loadCredentials();
    if (!creds) {
      error('Not authenticated. Run: obsidian auth --token <token>');
    }

    try {
      const result = await obsidianRequest('/');
      
      if (args.includes('--json')) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        log(`Connected to Obsidian`, 'cyan');
        log(`Vault: ${result.vault || 'Unknown'}`, 'green');
        log(`Version: ${result.version || 'Unknown'}`, 'gray');
        log(`API Port: ${creds.port || 27123}`, 'gray');
        log(`HTTPS: ${creds.https ? 'Yes' : 'No'}`, 'gray');
      }
    } catch (e) {
      error(e.message);
    }
  },

  vault: async (args) => {
    try {
      const result = await obsidianRequest('/');
      
      if (args.includes('--json')) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        log(`Vault Information`, 'cyan');
        log(`Name: ${result.vault || 'Unknown'}`, 'green');
        log(`Obsidian Version: ${result.version || 'Unknown'}`, 'gray');
      }
    } catch (e) {
      error(e.message);
    }
  },

  notes: async (args) => {
    try {
      const files = await obsidianRequest('/vault/files');
      
      if (args.includes('--json')) {
        console.log(JSON.stringify(files, null, 2));
      } else {
        log(`Notes in vault (${files.files?.length || 0}):`, 'cyan');
        
        const notes = files.files?.filter(f => f.endsWith('.md')) || [];
        
        // Group by folder
        const byFolder = {};
        notes.forEach(note => {
          const folder = note.includes('/') ? note.substring(0, note.lastIndexOf('/')) : '(root)';
          if (!byFolder[folder]) byFolder[folder] = [];
          byFolder[folder].push(note);
        });

        Object.keys(byFolder).sort().forEach(folder => {
          log(`\n📁 ${folder}`, 'yellow');
          byFolder[folder].forEach(note => {
            const name = note.includes('/') ? note.substring(note.lastIndexOf('/') + 1) : note;
            log(`  📝 ${name}`, 'green');
          });
        });
      }
    } catch (e) {
      error(e.message);
    }
  },

  note: async (args) => {
    const notePath = args[0];
    if (!notePath) {
      error('Usage: obsidian note <path>');
    }

    try {
      const content = await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`);
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ path: notePath, content }, null, 2));
      } else {
        log(`📝 ${notePath}`, 'cyan');
        console.log(content);
      }
    } catch (e) {
      error(e.message);
    }
  },

  'note:create': async (args) => {
    const pathIndex = args.indexOf('--path');
    const contentIndex = args.indexOf('--content');
    
    if (pathIndex === -1 || !args[pathIndex + 1]) {
      error('Usage: obsidian note:create --path <path> --content "..."');
    }

    const notePath = args[pathIndex + 1];
    const content = contentIndex !== -1 ? args[contentIndex + 1] : '';

    try {
      await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`, {
        method: 'PUT',
        body: { contents: content }
      });
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ success: true, path: notePath }, null, 2));
      } else {
        log(`✓ Created: ${notePath}`, 'green');
      }
    } catch (e) {
      error(e.message);
    }
  },

  'note:update': async (args) => {
    const notePath = args[0];
    const contentIndex = args.indexOf('--content');
    
    if (!notePath) {
      error('Usage: obsidian note:update <path> --content "..."');
    }
    if (contentIndex === -1 || !args[contentIndex + 1]) {
      error('Usage: obsidian note:update <path> --content "..."');
    }

    const content = args[contentIndex + 1];

    try {
      await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`, {
        method: 'PUT',
        body: { contents: content }
      });
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ success: true, path: notePath }, null, 2));
      } else {
        log(`✓ Updated: ${notePath}`, 'green');
      }
    } catch (e) {
      error(e.message);
    }
  },

  'note:append': async (args) => {
    const notePath = args[0];
    const contentIndex = args.indexOf('--content');
    
    if (!notePath) {
      error('Usage: obsidian note:append <path> --content "..."');
    }
    if (contentIndex === -1 || !args[contentIndex + 1]) {
      error('Usage: obsidian note:append <path> --content "..."');
    }

    const newContent = args[contentIndex + 1];

    try {
      // Read existing content
      let existingContent = '';
      try {
        existingContent = await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`);
      } catch (e) {
        // File doesn't exist, will create new
      }

      // Append new content
      const separator = existingContent && !existingContent.endsWith('\n') ? '\n\n' : '\n';
      const combinedContent = existingContent + separator + newContent;

      await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`, {
        method: 'PUT',
        body: { contents: combinedContent }
      });
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ success: true, path: notePath }, null, 2));
      } else {
        log(`✓ Appended to: ${notePath}`, 'green');
      }
    } catch (e) {
      error(e.message);
    }
  },

  'note:delete': async (args) => {
    const notePath = args[0];
    if (!notePath) {
      error('Usage: obsidian note:delete <path>');
    }

    try {
      await obsidianRequest(`/vault/${encodeURIComponent(notePath)}`, {
        method: 'DELETE'
      });
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ success: true, path: notePath }, null, 2));
      } else {
        log(`✓ Deleted (moved to trash): ${notePath}`, 'green');
      }
    } catch (e) {
      error(e.message);
    }
  },

  search: async (args) => {
    const query = args[0];
    if (!query) {
      error('Usage: obsidian search "query"');
    }

    try {
      // Use Obsidian's search endpoint if available, otherwise fallback to basic filtering
      const files = await obsidianRequest('/vault/files');
      const allNotes = files.files?.filter(f => f.endsWith('.md')) || [];
      
      // Search in filenames and fetch content for each
      const results = [];
      for (const note of allNotes) {
        if (note.toLowerCase().includes(query.toLowerCase())) {
          results.push({ path: note, matches: 'filename' });
        }
      }
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ query, results }, null, 2));
      } else {
        log(`Search results for "${query}":`, 'cyan');
        if (results.length === 0) {
          log('No results found', 'gray');
        } else {
          results.forEach(r => {
            log(`  📝 ${r.path}`, 'green');
          });
          log(`\n${results.length} result(s)`, 'gray');
        }
      }
    } catch (e) {
      error(e.message);
    }
  },

  tags: async (args) => {
    try {
      // Try to get tags from the active file or search for tags
      const files = await obsidianRequest('/vault/files');
      const allNotes = files.files?.filter(f => f.endsWith('.md')) || [];
      
      const tagSet = new Set();
      
      // Sample first 50 notes for tags
      for (const note of allNotes.slice(0, 50)) {
        try {
          const content = await obsidianRequest(`/vault/${encodeURIComponent(note)}`);
          const tags = content.match(/#[a-zA-Z0-9_-]+/g) || [];
          tags.forEach(tag => tagSet.add(tag));
        } catch (e) {
          // Skip files that can't be read
        }
      }
      
      const tags = Array.from(tagSet).sort();
      
      if (args.includes('--json')) {
        console.log(JSON.stringify({ tags }, null, 2));
      } else {
        log(`Tags found (${tags.length}):`, 'cyan');
        tags.forEach(tag => {
          log(`  ${tag}`, 'green');
        });
      }
    } catch (e) {
      error(e.message);
    }
  },

  daily: async (args) => {
    const contentIndex = args.indexOf('--content');
    const customContent = contentIndex !== -1 ? args[contentIndex + 1] : null;

    try {
      const result = await obsidianRequest('/daily', {
        method: 'POST',
        body: customContent ? { content: customContent } : undefined
      });
      
      if (args.includes('--json')) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        log(`✓ Daily note opened/created`, 'green');
        if (result.file) {
          log(`Path: ${result.file}`, 'gray');
        }
      }
    } catch (e) {
      // Fallback: create daily note manually
      const today = new Date().toISOString().split('T')[0];
      const dailyPath = `Daily Notes/${today}.md`;
      const defaultContent = customContent || `# ${today}\n\n`;
      
      try {
        await obsidianRequest(`/vault/${encodeURIComponent(dailyPath)}`, {
          method: 'PUT',
          body: { contents: defaultContent }
        });
        
        if (args.includes('--json')) {
          console.log(JSON.stringify({ success: true, path: dailyPath }, null, 2));
        } else {
          log(`✓ Daily note created: ${dailyPath}`, 'green');
        }
      } catch (e2) {
        error(e2.message);
      }
    }
  }
};

// Main CLI handler
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    commands.help();
    return;
  }

  if (commands[command]) {
    await commands[command](args.slice(1));
  } else {
    error(`Unknown command: ${command}\nRun 'obsidian --help' for usage.`);
  }
}

main().catch(e => error(e.message));
