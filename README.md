# NotebookLM Mind Map Extractor

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-brightgreen.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

A lightweight browser userscript that extracts mind map hierarchies from Google's NotebookLM and exports them to PlantUML format.

## Features

- 🧠 **Zero Dependencies**: Pure vanilla JavaScript, no build tools or package managers required
- 📥 **One-Click Export**: Injects an export button directly into NotebookLM pages
- 🔄 **Accurate Hierarchy Detection**: Uses sophisticated coordinate-based matching to reconstruct tree relationships from SVG connections
- 🛡️ **Resilient Design**: Automatically recovers orphaned nodes and handles DOM instability
- 📊 **PlantUML Output**: Generates valid PlantUML mindmap syntax, ready for visualization
- 🔒 **Client-Side Only**: All processing happens in your browser—no data sent to external servers
- 🌐 **Offline Compatible**: Works without internet connection (except initial page load)

## How It Works

1. **Injects UI**: Adds a green "🌿 Export PUML" button to the bottom-right corner of NotebookLM
2. **Extracts DOM**: Queries SVG node elements and their visual connections
3. **Rebuilds Hierarchy**: Matches SVG path endpoints to node edge coordinates to determine parent-child relationships
4. **Recovers Orphans**: Intelligently reattaches any disconnected nodes based on hierarchy level and spatial proximity
5. **Renders Output**: Generates valid PlantUML mindmap syntax with proper left/right branch formatting
6. **Downloads File**: Triggers browser download of the `.puml` file

## Installation

### Prerequisites
- A modern browser (Chrome, Firefox, Safari, Edge)
- [Tampermonkey](https://www.tampermonkey.net/) extension installed

### Steps

1. **Install Tampermonkey**:
   - Visit [tampermonkey.net](https://www.tampermonkey.net/)
   - Click "Install" for your browser
   - Confirm the installation

2. **Install the Script**:
   - Copy the contents of [`src/mind-map-extractor.js`](src/mind-map-extractor.js)
   - Open Tampermonkey Dashboard (extension icon → Dashboard)
   - Click "Create a new script"
   - Paste the entire script content
   - Press `Ctrl+S` (or `Cmd+S` on Mac) to save

3. **Verify Installation**:
   - Navigate to [NotebookLM](https://notebooklm.google.com)
   - Open or create a mind map
   - You should see a green button in the bottom-right corner
   - Click it to download your first exported mind map!

## Usage

1. Open any mind map in [NotebookLM](https://notebooklm.google.com)
2. Wait for the mind map to fully load and render
3. Click the green **"🌿 Export PUML"** button in the bottom-right corner
4. A file named `notebooklm_kusursuz_hiyerarsi.puml` will be downloaded
5. Open the `.puml` file in a PlantUML viewer:
   - [Plant Text Editor](https://www.plantuml.com/plantuml/uml/)
   - [PlantUML Online Editor](http://www.plantuml.com/plantuml/)
   - VS Code extension: [PlantUML](https://marketplace.visualstudio.com/items?itemName=jebbs.plantuml)

## Example Output

**Input Mind Map (NotebookLM):**
```
Mind Map Title
├── Branch A
│   ├── Sub-branch A1
│   └── Sub-branch A2
└── Branch B
    └── Sub-branch B1
```

**Output (PlantUML):**
```plaintext
@startmindmap
skinparam shadowing false
* Mind Map Title
** Branch A
*** Sub-branch A1
*** Sub-branch A2
** Branch B
*** Sub-branch B1
@endmindmap
```

## Architecture

This userscript uses a **functional pipeline architecture** with these phases:

1. **UI Injection**: Idempotent button creation with periodic re-injection
2. **DOM Extraction**: SVG element querying with multi-fallback text extraction
3. **Relationship Parsing**: Edge-coordinate matching for accurate parent-child detection
4. **Hierarchy Building**: Tree construction with orphan node recovery
5. **PlantUML Rendering**: Recursive tree traversal with proper branch notation
6. **Export**: Blob creation and browser download

For detailed architectural analysis, see [Project_Architecture_Blueprint.md](Project_Architecture_Blueprint.md).

## Development

### No Build Step Required
This is a zero-dependency userscript. Simply edit `src/mind-map-extractor.js` and reload the script in Tampermonkey.

### Testing Workflow

1. Edit the script in `src/mind-map-extractor.js`
2. Save your changes
3. Open Tampermonkey Dashboard and select the script
4. Click the "Save" button or use keyboard shortcut
5. Reload your NotebookLM page
6. Test the export functionality
7. Verify output in PlantUML viewer

### Code Conventions

- Keep the IIFE userscript structure intact
- All DOM queries must return `HTMLCollection` → convert with `Array.from()`
- All node text must pass through the `sanitizeText()` function
- All tree traversals must use a `visited` Set to prevent infinite loops
- Use meaningful variable names (avoid single letters except loop counters)
- Add comments for non-obvious coordinate geometry logic

See [AGENTS.md](AGENTS.md) for detailed conventions and development guidelines.

## Known Limitations

- **DOM Fragility**: NotebookLM's SVG structure may change; selectors could break
- **Coordinate Sensitivity**: Edge-coordinate matching is sensitive to layout shifts during DOM rendering
- **Single Root Assumption**: Assumes a single root node; forest-like structures may not parse correctly
- **Turkish Hardcoding**: Default filename and button text are in Turkish (future i18n planned)
- **Manual Updates**: No automatic update mechanism; users must manually re-import new versions

## Troubleshooting

### Button Doesn't Appear

- Ensure Tampermonkey is enabled for your browser
- Check that the script is active in Tampermonkey Dashboard
- Reload the NotebookLM page: `F5` or `Cmd+R`
- Open Tampermonkey Dashboard and verify the script is installed

### Download Doesn't Trigger

- Check browser console (`F12` → Console tab) for errors
- Verify NotebookLM has finished rendering the mind map
- Try creating a simple test mind map with fewer nodes

### PlantUML File Won't Open

- Ensure the file is saved with `.puml` extension
- Try opening it in the [Plant Text Editor](https://www.plantuml.com/plantuml/uml/) online
- Check that the file isn't corrupted; view it in a text editor

### Hierarchy Looks Wrong

- Wait a moment for NotebookLM's SVG rendering to stabilize before exporting
- Check if any nodes are visually disconnected in the mind map display
- The script has automatic orphan recovery, but complex layouts may need manual verification

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to:

- Report bugs
- Suggest features
- Submit pull requests
- Follow code conventions

## License

This project is licensed under the MIT License—see [LICENSE](LICENSE) file for details.

## Changelog

### v4.0 (Current)
- ✨ **Major**: Switched to edge-coordinate matching for more accurate parent-child relationship detection
- 🔧 Improved orphan node recovery algorithm
- 📚 Added comprehensive architecture blueprint documentation
- 🌍 Internationalization groundwork (currently Turkish)

### v3.0
- 🐛 Fixed centerpoint-based matching issues
- 📊 Improved PlantUML output formatting

### v2.0-v1.0
- Early versions with incremental feature development

## Future Roadmap

- [ ] Multi-language support (i18n)
- [ ] Additional output formats (JSON, Markdown, Org-mode)
- [ ] Customizable styling and configuration options
- [ ] Support for other mind mapping tools
- [ ] Automated test suite
- [ ] Desktop application version
- [ ] TypeScript rewrite for type safety

## Support

- 📖 **Documentation**: See [Project_Architecture_Blueprint.md](Project_Architecture_Blueprint.md) for deep technical details
- 🐛 **Issues**: Report bugs on GitHub Issues
- 💬 **Discussions**: Join GitHub Discussions for ideas and questions
- 📧 **Security**: Please email security concerns privately (do not open public issues)

## Credits

- Built with vanilla JavaScript, no external dependencies
- Inspired by the need to export and visualize NotebookLM mind maps
- Thanks to the NotebookLM team for the platform and Google for the tools

## Disclaimer

This is an unofficial tool. NotebookLM is a trademark of Google LLC. This project is not affiliated with, endorsed by, or sponsored by Google.

---

**Happy mind mapping! 🧠✨**
