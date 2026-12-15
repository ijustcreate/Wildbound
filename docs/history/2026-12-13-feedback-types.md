# Feedback types and shared AI workflow

BUG-00036 through BUG-00038. The old form stored type as a tag and treated every entry as a defect in details and exports. The site and CLI now use kind with legacy tag fallback and stable BUG- references. The local catalogue was backed up and 38 records classified without other field changes. The desktop shortcut targets the report button directly.

Read feedback/AI-GUIDE.txt. Rebuild feedback/index.html when editing it so the site and exports stay current. AGENTS.md and the CLI point to the guide.

Verified four feedback tests, isolated CLI writes, live browser labels and guide, muted Electron desktop smoke and four-size navigation including editing and filtering. Export downloads were not manually inspected. Local feedback build from modified 2d01cb2e. No packaged desktop build, launcher or player profile changes.
