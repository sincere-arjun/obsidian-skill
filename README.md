# Obsidian Skill for OpenClaw/Clawd

Manage Obsidian vaults, notes, and knowledge bases from your AI agent.

## Features

- ✅ Create, read, update, delete notes
- ✅ Search notes
- ✅ Manage tags
- ✅ Daily notes support
- ✅ JSON output for agent integration
- ✅ 100% local - no cloud
- ✅ Zero dependencies

## Quick Start

```bash
# Install
git clone https://github.com/sincere-arjun/obsidian-skill.git
cd obsidian-skill
npm link

# Install Obsidian Local REST API plugin first, then:
obsidian auth --token YOUR_API_TOKEN

# List notes
obsidian notes

# Create a note
obsidian note:create --path "Ideas/New Project.md" --content "# Idea\n\nDetails..."
```

## Documentation

See [SKILL.md](SKILL.md) for full documentation.

## Trust Score

**8.8/10** - Verified by SecureSkills

See [AUDIT_REPORT.md](AUDIT_REPORT.md) for details.

## License

MIT
