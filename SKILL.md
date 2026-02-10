# obsidian 📝

Manage Obsidian vaults, notes, and knowledge bases from OpenClaw/Clawd.

## Install

```bash
# From this directory
npm link

# Or use directly
node /path/to/obsidian-skill/obsidian.js <command>
```

## Prerequisites

1. Install Obsidian: https://obsidian.md/
2. Install "Local REST API" community plugin:
   - Open Obsidian → Settings → Community Plugins
   - Enable Community Plugins
   - Browse → Search "Local REST API" → Install → Enable
3. Get your API token from the plugin settings
4. Ensure Obsidian is running when using this skill

## Setup

```bash
obsidian auth --token <api-token>
```

Optional: specify custom port (default: 27123):
```bash
obsidian auth --token <api-token> --port 27124
```

Credentials are stored in `~/.config/obsidian/credentials.json`.

## Commands

### Authentication
```bash
obsidian auth --token <api-token> [--port 27123]   # Authenticate
obsidian whoami                                     # Show connection status
```

### Vault
```bash
obsidian vault                       # Show active vault info
```

### Notes
```bash
# List all notes
obsidian notes
obsidian notes --json

# Read a note
obsidian note "Projects/OpenClaw.md"
obsidian note "Projects/OpenClaw.md" --json

# Create a new note
obsidian note:create --path "Ideas/New Skill.md" --content "# Idea\n\nDescription here"

# Update (overwrite) a note
obsidian note:update "Projects/OpenClaw.md" --content "# Updated\n\nNew content"

# Append to existing note
obsidian note:append "Projects/OpenClaw.md" --content "\\n## New section"

# Delete a note (moves to trash)
obsidian note:delete "Old Note.md"
```

### Search
```bash
# Search note titles
obsidian search "OpenClaw"
obsidian search "skill" --json
```

### Tags
```bash
# List all tags found in vault
obsidian tags
obsidian tags --json
```

### Daily Notes
```bash
# Open/create today's daily note
obsidian daily

# Create with initial content
obsidian daily --content "# Morning\n\n- Task 1\n- Task 2"
```

## JSON Output

All commands support `--json` for structured output:

```bash
obsidian notes --json | jq '.files[]'
obsidian tags --json | jq '.tags[]'
```

## Security

- Credentials stored with 600 permissions (user-only)
- API token is unique to your Obsidian vault
- Connection is local (127.0.0.1) by default
- No data leaves your machine

## Examples

### Agent Memory Storage
```bash
# Store agent learnings
obsidian note:create --path "Agent Memory/Preferences.md" --content "# User Preferences\n\n- Prefers JSON output\n- Likes concise responses"

# Append new learnings
obsidian note:append "Agent Memory/Preferences.md" --content "\n- Morning person (CET timezone)"
```

### Knowledge Base Update
```bash
# Create project documentation
obsidian note:create --path "Projects/Discord Skill.md" --content "# Discord Skill\n\n## Features\n- Send messages\n- Read channels\n\n## TODO\n- [ ] Add webhook support"

# Mark task complete
obsidian note:update "Projects/Discord Skill.md" --content "# Discord Skill\n\n## Features\n- Send messages ✓\n- Read channels ✓\n- Webhooks ✓"
```

### Daily Journal
```bash
# Daily standup entry
obsidian daily --content "## Standup\n\n**Yesterday:** Completed auth flow\n**Today:** Working on message commands\n**Blockers:** None"
```

### Research Notes
```bash
# Search for existing notes
obsidian search "skill"

# Read relevant note
obsidian note "Research/Skill Patterns.md"
```

## API Reference

This skill uses the Obsidian Local REST API:
https://github.com/coddingtonbear/obsidian-local-rest-api

## Troubleshooting

**"Connection failed" error**
- Ensure Obsidian is running
- Check that Local REST API plugin is enabled
- Verify the port matches (default: 27123)

**"Authentication required" error**
- Run `obsidian auth --token <token>` with your API token
- Find token in: Obsidian → Settings → Local REST API → API Key

**"File not found" error**
- Check the path is correct (case-sensitive)
- Use `obsidian notes` to list available files

**Cannot create notes in new folders**
- Create folder structure in Obsidian first
- Or use `folder/note.md` path format

**Special characters in paths**
- Quote paths with spaces: `"My Notes/File.md"`
- Escape backslashes in Windows paths

## Use Cases for Agents

### Context Management
```bash
# Store conversation context
obsidian note:create --path "Context/Session-$(date +%Y%m%d).md" --content "# Session Context\n\nKey decisions..."

# Reference previous context
obsidian note "Context/Session-20260210.md"
```

### Long-term Memory
```bash
# Append to persistent memory file
obsidian note:append "Agent/Memory.md" --content "\n- User prefers morning updates (learned 2026-02-10)"

# Recall specific information
obsidian search "prefers"
```

### Project Documentation
```bash
# Create skill documentation
obsidian note:create --path "Skills/$(date +%Y%m%d)-Discord.md" --content "# Discord Skill\n\nBuilt: $(date)\n\nFeatures:..."
```

## Limitations

- Requires Obsidian to be running
- Local REST API plugin must be installed
- No real-time sync (file-based operations)
- Search is filename-only (full-text via Obsidian search not exposed via API)

## Tips

- Use consistent folder structures for agent notes
- Tag agent-generated notes: `#agent-generated`
- Create an "Agent" folder for all agent-related content
- Link related notes with `[[WikiLinks]]`
