# Contributing to NotebookLM Mind Map Extractor

First off, thank you for considering contributing to this project! 🎉

Whether you're reporting a bug, proposing a feature, or submitting code, your help is invaluable in making this tool better for everyone.

## Code of Conduct

This project and everyone participating in it is governed by our commitment to:
- Be respectful and inclusive
- Welcome all contributors regardless of background
- Focus on the quality and benefit to the community

## How to Report a Bug

### Before Submitting a Bug Report
- **Check the [troubleshooting guide](README.md#troubleshooting)** in the README
- **Check existing issues** to see if the problem has already been reported
- **Clear your browser cache** and reload NotebookLM (sometimes helps with DOM issues)

### Submitting a Bug Report
When creating a bug report, please include:

1. **Description**: Clear, concise explanation of what went wrong
2. **Steps to Reproduce**: 
   - Detailed steps to recreate the issue
   - What you expected vs. what actually happened
3. **Environment**:
   - Browser and version (e.g., "Chrome 124")
   - Operating system (Windows/Mac/Linux)
   - Tampermonkey version
4. **Screenshots/Logs**:
   - Browser console errors (`F12` → Console)
   - Screenshots of the mind map if helpful
5. **Mind Map Details**:
   - Number of nodes (approximate)
   - Depth of hierarchy
   - Any unusual characters or formatting in node names

**Example bug report:**
```
Title: Export button fails with Chinese characters in node names

Description:
When exporting a mind map containing Chinese characters, the resulting 
PlantUML file has syntax errors.

Steps to reproduce:
1. Create a mind map in NotebookLM with node named "概念" (concept in Chinese)
2. Click export button
3. Open .puml file in PlantUML viewer
4. Error: syntax invalid near character

Expected: Valid PlantUML output regardless of node text language

Actual: PlantUML parser error

Environment:
- Chrome 124
- macOS 14.3
- Tampermonkey 4.13
```

## How to Suggest a Feature

### Before Suggesting
- **Check existing issues/discussions** to avoid duplicates
- **Consider scope**: Is this a good fit for this tool? (See "Project Scope" below)

### Project Scope
This tool is intentionally focused on a single purpose:
> **Extract NotebookLM mind maps and convert them to PlantUML format**

**In scope:**
- Improving accuracy of hierarchy detection
- Additional output formats (JSON, Markdown, Org-mode)
- Better error handling and recovery
- Internationalization support
- Performance optimizations

**Out of scope:**
- Editing mind maps directly
- Integration with other mind-mapping tools
- UI overhauls requiring significant complexity
- Server-based features (this tool is client-side by design)

### Submitting a Feature Request
1. **Title**: Brief, clear description
2. **Problem**: What problem would this feature solve?
3. **Proposed Solution**: How do you envision this working?
4. **Alternatives Considered**: Other approaches you've thought of
5. **Additional Context**: Mockups, examples, or use cases

**Example feature request:**
```
Title: Export to Markdown outline format

Problem:
I often share mind maps with team members who prefer Markdown format 
over PlantUML, since not everyone has a PlantUML viewer set up.

Proposed Solution:
Add a format dropdown to the export button with options:
- PlantUML (current default)
- Markdown outline
- JSON

This would generate Markdown like:
# Root
## Branch A
### Sub-branch A1
### Sub-branch A2
```

## How to Submit a Pull Request

### Getting Started

1. **Fork the repository** (button in top-right on GitHub)
2. **Clone your fork**:
   ```bash
   git clone https://github.com/YOUR-USERNAME/notebooklm-mind-map.git
   cd notebooklm-mind-map
   ```
3. **Create a branch** for your feature/fix:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

### Making Changes

1. **Edit `src/mind-map-extractor.js`** (this is the only file you'll typically change)
2. **Follow code conventions** (see below)
3. **Test thoroughly** in NotebookLM with various mind map sizes and structures
4. **Keep changes focused**: One feature or bug fix per PR

### Code Conventions

When editing the script, please follow these rules:

**Structure:**
- Keep all code within the IIFE (don't create global variables)
- Extract functions for logic > 30 lines
- Use descriptive names: `extractHierarchy`, `sanitizeText`, not `x`, `parse`

**DOM Queries:**
- Always convert HTMLCollection with `Array.from()`
- Use consistent selectors: `g.node[role="treeitem"]`, `path.link`
- Add fallback selectors if NotebookLM DOM might vary

**Text Handling:**
- All text must pass through `sanitizeText()` function
- Removes markdown symbols: `[ ] * + _`
- Handles whitespace normalization

**Tree Traversal:**
- All traversals must use a `visited` Set to prevent infinite loops
- Example:
  ```javascript
  const visited = new Set();
  function traverse(node) {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      // ... rest of logic
  }
  ```

**Comments:**
- Add comments for non-obvious logic
- Especially for coordinate geometry and SVG calculations
- Use clear English

**Example:**
```javascript
// Bad: unclear purpose
const minD = Infinity;
const x = nodes.filter(n => {
    const dy = Math.abs(n.y - y1);
    const dx = Math.abs(n.x - x1);
    return Math.hypot(dx, dy) < 100;
});

// Good: clear intent and variables
const MAX_MATCH_DISTANCE = 100;
const closestNode = nodes.reduce((closest, candidate) => {
    // Calculate Euclidean distance from path endpoint to node center
    const verticalDistance = Math.abs(candidate.centerY - pathEndY);
    const horizontalDistance = Math.abs(candidate.centerX - pathEndX);
    const distance = Math.hypot(horizontalDistance, verticalDistance);
    
    if (distance < MAX_MATCH_DISTANCE && distance < closest.distance) {
        return { node: candidate, distance: distance };
    }
    return closest;
}, { node: null, distance: Infinity }).node;
```

### Before Submitting

1. **Test in Tampermonkey**:
   - Open Tampermonkey Dashboard
   - Edit your script
   - Reload NotebookLM page
   - Create a test mind map (or use your real one)
   - Verify export works correctly
   - Check PlantUML output is valid

2. **Test with various inputs**:
   - Simple mind map (5-10 nodes)
   - Large mind map (50+ nodes)
   - Deep hierarchy (5+ levels)
   - Special characters in node names
   - Empty nodes

3. **Verify no regressions**:
   - Download works
   - Button appears only once
   - PlantUML output is valid
   - Left/right branches are correct

### Creating a Pull Request

1. **Push to your fork**:
   ```bash
   git add src/mind-map-extractor.js
   git commit -m "feat: add feature description"
   git push origin feature/your-feature-name
   ```

2. **Open a PR** on GitHub:
   - **Title**: Clear, descriptive (e.g., "Add JSON export format")
   - **Description**:
     ```markdown
     ## Changes
     - Brief description of what changed
     
     ## Why
     - Why is this change needed?
     
     ## Testing
     - How did you test this?
     - Screenshots or examples if applicable
     
     ## Checklist
     - [ ] I tested this in Tampermonkey with NotebookLM
     - [ ] Code follows the project conventions
     - [ ] I verified PlantUML output is valid
     - [ ] No existing functionality was broken
     ```

3. **Respond to feedback**:
   - We may ask for changes or clarifications
   - Please engage constructively
   - Update your branch based on review comments

## Pull Request Review Process

- **Goal**: Ensure code quality, consistency, and correctness
- **Timeline**: Reviews typically happen within 3-5 days
- **Criteria**:
  - Does it solve the stated problem?
  - Does it follow code conventions?
  - Are there any edge cases that might break it?
  - Is the PlantUML output valid?
  - Does it introduce any regressions?

## Development Tips

### Setting Up Your Environment

You only need:
1. A modern browser (Chrome, Firefox, Safari, Edge)
2. Tampermonkey extension
3. A text editor (VS Code, Sublime, etc.)
4. NotebookLM access

No build tools, no npm install, no Node.js needed!

### Quick Edit-Test Cycle

1. Open Tampermonkey Editor with your script
2. Make changes
3. Hit `Ctrl+S` (or `Cmd+S`)
4. Reload NotebookLM tab (`F5`)
5. Test export

This is much faster than traditional development cycles.

### Debugging Tips

Add `console.log()` statements to debug:
```javascript
const nodes = Array.from(nodeElements).map((el, index) => {
    console.log(`Node ${index}:`, {
        text: text,
        level: level,
        x: tX,
        y: tY,
        children: []
    });
    // ... rest of logic
});
```

Then open browser console (`F12` → Console) to see the logs.

### Testing with Different Mind Maps

Create test mind maps in NotebookLM with different characteristics:
- **Simple**: 3-5 nodes, 2 levels
- **Branching**: Uneven branches (5 left, 2 right)
- **Deep**: Single branch going 5+ levels deep
- **Wide**: Many children under single parent
- **Special chars**: Names with `* [ ] + _` characters

## Documentation

We welcome improvements to documentation:

- **README.md**: User-facing documentation
- **AGENTS.md**: Development guidelines
- **Project_Architecture_Blueprint.md**: Deep technical architecture
- **Code comments**: Inline documentation of complex logic

Feel free to submit PRs improving clarity, fixing typos, or adding examples!

## Questions?

- **GitHub Issues**: For bugs and feature requests
- **GitHub Discussions**: For questions and ideas
- **Code comments**: Ask in PR reviews if something is unclear

## Recognition

Contributors will be:
- Added to the [Contributors list](README.md) in the README
- Mentioned in release notes for significant changes
- Credited in the code commit history

Thank you for contributing! 🙏
