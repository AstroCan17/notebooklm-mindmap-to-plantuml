# NotebookLM Mind Map Extractor - Project Architecture Blueprint

**Generated:** April 25, 2026  
**Version:** 4.0  
**Project Type:** Browser Userscript (Vanilla JavaScript)  
**Architectural Pattern:** Functional/Procedural with IIFE Encapsulation

---

## 1. Executive Summary

The NotebookLM Mind Map Extractor is a lightweight browser userscript (Tampermonkey) that extracts mind map hierarchies from Google's NotebookLM interface and converts them to PlantUML format. The architecture is a single-file, procedural design that prioritizes reliability and DOM resilience.

**Key Characteristics:**
- **Zero dependencies**: Pure vanilla JavaScript, no build tools or package managers
- **Client-side only**: All processing in browser, no backend required
- **DOM-resilient**: Designed to handle NotebookLM's dynamic DOM structure
- **Coordinate-based matching**: Sophisticated edge-coordinate analysis for accurate parent-child relationship detection
- **Orphan recovery**: Intelligent fallback for disconnected tree nodes

---

## 2. Architecture Overview

### 2.1 Architectural Principles

1. **Functional Encapsulation**: All code wrapped in a single IIFE to prevent namespace pollution
2. **Separation of Concerns**: Distinct phases for extraction, parsing, hierarchy building, and rendering
3. **Resilience First**: Multiple fallback strategies for DOM instability and missing data
4. **Incremental Enhancement**: Graceful degradation if certain DOM elements are unavailable
5. **Output Correctness**: Prioritizes valid PlantUML output over feature completeness

### 2.2 Core Design Pattern

The userscript follows a **declarative data extraction pipeline**:

```
┌─────────────────────────────────────────────────────────────┐
│                   Browser Userscript (IIFE)                │
└────────────┬────────────────────────────────────────────────┘
             │
      ┌──────▼──────┐
      │   Button UI │ ◄─── Injected into NotebookLM page
      │  Injection  │
      └──────┬──────┘
             │
      ┌──────▼─────────────────────────────────┐
      │  extractHierarchy() - Main Orchestrator │
      └──────┬──────────────────────────────────┘
             │
      ┌──────▼────────────────────────┐
      │ Phase 1: DOM Extraction       │
      │ • Query SVG node elements     │
      │ • Extract coordinates & text  │
      │ • Parse transform attributes  │
      │ • Build node objects          │
      └──────┬────────────────────────┘
             │
      ┌──────▼────────────────────────┐
      │ Phase 2: Relationship Parsing │
      │ • Query SVG path elements     │
      │ • Extract path endpoints      │
      │ • Match to node edges         │
      │ • Build parent-child links    │
      └──────┬────────────────────────┘
             │
      ┌──────▼────────────────────────┐
      │ Phase 3: Orphan Recovery      │
      │ • Identify unvisited nodes    │
      │ • Find suitable parents       │
      │ • Reattach disconnected nodes │
      └──────┬────────────────────────┘
             │
      ┌──────▼────────────────────────┐
      │ Phase 4: PlantUML Rendering   │
      │ • Traverse tree recursively   │
      │ • Generate * notation         │
      │ • Handle left branches        │
      │ • Format output               │
      └──────┬────────────────────────┘
             │
      ┌──────▼────────────────────────┐
      │ Phase 5: Download & Export    │
      │ • Create Blob                 │
      │ • Trigger browser download    │
      │ • Clean up object URLs        │
      └──────────────────────────────┘
```

---

## 3. Component Architecture

### 3.1 Core Functional Components

#### **A. UI Injection Component** (`addExportButton()`)

**Responsibility**: Inject and maintain the export button in the NotebookLM interface.

**Implementation Pattern:**
```javascript
function addExportButton() {
    // Idempotent: Check existence before creating
    if (document.getElementById('export-puml-btn')) return;
    
    // Create button element with fixed positioning
    const btn = document.createElement('button');
    btn.id = 'export-puml-btn';
    
    // Styling for visibility and user interaction
    btn.style.cssText = '...'; // Fixed positioning, z-index: 9999
    
    // Event handlers for interactivity
    btn.onmouseover = () => { /* visual feedback */ };
    btn.onmouseout = () => { /* visual feedback */ };
    btn.onclick = extractHierarchy; // Main entry point
    
    document.body.appendChild(btn);
}
```

**Design Decisions:**
- **Idempotent injection**: Checks for existing button to prevent duplicates
- **Fixed positioning**: z-index 9999 ensures visibility above NotebookLM UI
- **Polling mechanism**: `setInterval(addExportButton, 2000)` handles page navigation and DOM resets
- **Direct callback**: `btn.onclick = extractHierarchy` creates tight coupling but avoids event listeners

**Known Limitations:**
- Relies on NotebookLM DOM structure remaining stable
- May conflict with other scripts using fixed bottom-right positioning

#### **B. DOM Extraction Component**

**Responsibility**: Query SVG elements and extract raw node data from the DOM.

**Key selectors:**
- `g.node[role="treeitem"]` - SVG node groups
- `path.link` - Connection lines
- `rect` - Node bounding boxes
- `.node-name` - Text content
- `circle` - Visual indicators (magnify/add buttons)

**Data Extraction Pattern:**
```javascript
const nodes = Array.from(nodeElements).map((el, index) => {
    // Extract bounding box (fallback: circle position)
    const rect = el.querySelector('rect');
    const rectX = rect ? parseFloat(rect.getAttribute('x')) : 0;
    const rectW = rect ? parseFloat(rect.getAttribute('width')) : 0;

    // Extract text (prefer .node-name, fallback to aria-label)
    const textEl = el.querySelector('.node-name');
    const text = textEl ? textEl.textContent.trim() : el.getAttribute('aria-label');

    // Extract hierarchy level (aria-level attribute)
    const level = parseInt(el.getAttribute('aria-level')) || 1;

    // Parse transform attribute: translate(x, y)
    const transform = el.getAttribute('transform') || "";
    const m = transform.match(/translate\(([^, ]+)[, ]+([^)]+)\)/);
    const tX = m ? parseFloat(m[1]) : 0;
    const tY = m ? parseFloat(m[2]) : 0;

    // Calculate edge coordinates for connection matching
    const circle = el.querySelector('circle');
    const cm = circle ? (circle.getAttribute('transform') || '').match(...) : null;
    const rightEdgeX = circle ? (tX + cX) : (tX + rectX + rectW);
    const leftEdgeX = tX + rectX;

    return {
        id: index,
        text: sanitize(text),
        level: level,
        tX: tX,      // Transform X (used for parent-child matching)
        tY: tY,      // Transform Y
        rightEdgeX: rightEdgeX,  // Right edge for connection endpoints
        leftEdgeX: leftEdgeX,    // Left edge for connection endpoints
        children: [],
        isRoot: level === 1
    };
});
```

**Architectural Decisions:**
- **Coordinate-based matching (v4.0)**: Uses edge coordinates instead of centerpoint matching (v3.0) for higher accuracy
- **Dual edge tracking**: Both left and right edges to handle SVG paths in either direction
- **Text sanitization**: Removes markdown symbols `[ ] * + _` to prevent PlantUML syntax conflicts
- **Multi-level fallback**: For text extraction (prefer .node-name > aria-label); for coordinates (prefer transform > defaults)

#### **C. Path Analysis Component**

**Responsibility**: Parse SVG path elements to determine parent-child relationships.

**SVG Path Parsing:**
```javascript
pathElements.forEach(path => {
    const d = path.getAttribute('d');  // SVG path data
    
    // Extract all numeric coordinates from path string
    // SVG paths like "M 100 200 L 300 400" → [100, 200, 300, 400]
    const coords = d.match(/[-+]?[0-9]*\.?[0-9]+/g)?.map(Number);
    
    if (coords && coords.length >= 4) {
        // Path endpoints
        const xStart = coords[0];
        const yStart = coords[1];
        const xEnd = coords[coords.length - 2];
        const yEnd = coords[coords.length - 1];
        
        // Match endpoints to closest nodes using distance heuristic
        // ...
    }
});
```

**Distance Calculation Strategy:**
```javascript
// For each node, calculate distance to path endpoint
const dyS = Math.abs(n.tY - yStart);  // Vertical distance
const dxS = Math.min(
    Math.abs(n.rightEdgeX - xStart),   // Distance to right edge
    Math.abs(n.leftEdgeX - xStart)     // Distance to left edge
);
const distS = Math.hypot(dxS, dyS);  // Euclidean distance
```

**Design Rationale:**
- **Edge-based matching**: Uses rightEdgeX/leftEdgeX instead of centers for accurate endpoint detection
- **Hypot calculation**: Combines horizontal and vertical distances for true spatial proximity
- **Bidirectional matching**: Finds closest parent (source) and child (target) nodes simultaneously
- **Levelorder validation**: Only links parent to child if `source.level < target.level`

#### **D. Hierarchy Building Component**

**Responsibility**: Construct the tree structure from parent-child relationships and recover orphaned nodes.

**Phase 1 - Direct linking:**
```javascript
pathElements.forEach(path => {
    // ... extract path ...
    
    if (source && target && source !== target) {
        if (source.level < target.level) {
            if (!source.children.includes(target)) {
                source.children.push(target);
            }
        } else if (target.level < source.level) {
            if (!target.children.includes(source)) {
                target.children.push(source);
            }
        }
    }
});
```

**Phase 2 - Orphan recovery:**
```javascript
// Mark all nodes reachable from root
const visitedInTree = new Set();
function markVisited(node) {
    if (visitedInTree.has(node.id)) return;
    visitedInTree.add(node.id);
    node.children.forEach(child => markVisited(child));
}
markVisited(root);

// Reattach orphaned nodes to nearest parent
nodes.forEach(orphan => {
    if (!visitedInTree.has(orphan.id)) {
        // Find candidates one level up
        const potentialParents = nodes.filter(n => n.level === orphan.level - 1);
        
        if (potentialParents.length > 0) {
            // Sort by Y proximity
            potentialParents.sort((a, b) => 
                Math.abs(a.tY - orphan.tY) - Math.abs(b.tY - orphan.tY)
            );
            
            // Attach to nearest parent
            potentialParents[0].children.push(orphan);
            markVisited(orphan);
        }
    }
});
```

**Orphan Recovery Logic:**
- **Failure detection**: Uses depth-first traversal to identify unreachable nodes
- **Level-based matching**: Only considers parents one level up (enforces hierarchy)
- **Spatial proximity**: Sorts by Y-coordinate distance to find most likely parent
- **Progressive walk**: Marks nodes visited to avoid duplicate processing

**Why This Approach:**
- DOM changes or SVG rendering glitches can leave nodes disconnected
- Coordinate-based matching is imperfect; some paths miss their targets
- Level-aware recovery maintains proper tree depth

#### **E. PlantUML Rendering Component**

**Responsibility**: Generate valid PlantUML mindmap syntax from the tree structure.

**Rendering Pattern:**
```javascript
let puml = "@startmindmap\n";
puml += "skinparam shadowing false\n";
const visitedPuml = new Set();

function render(node, depth, isLeft) {
    if (visitedPuml.has(node.id)) return;  // Prevent cycles
    visitedPuml.add(node.id);

    // Generate asterisk notation: * = level 1, ** = level 2, etc.
    let stars = "*".repeat(depth + 1);
    
    // Special handling for left branches in mindmaps
    if (depth === 1 && isLeft) {
        stars = "**_";  // PlantUML underscore notation for left-side branches
    }

    puml += `${stars} ${node.text}\n`;
    
    // Recursive rendering of children
    node.children.forEach(child => {
        // Determine if child is on left side (for mindmap branch assignment)
        const childIsLeft = depth === 0 ? (child.tX < node.tX) : isLeft;
        render(child, depth + 1, childIsLeft);
    });
}

render(root, 0, false);
puml += "@endmindmap\n";
```

**PlantUML Syntax Rules:**
- `@startmindmap` ... `@endmindmap`: Wrapping directives
- `*` (single): Root node
- `**` (double): Level 2 (right branch)
- `**_` (double + underscore): Level 2 (left branch)
- `***`: Level 3, continues indentation

**Architectural Details:**
- **Cycle prevention**: `visitedPuml` Set prevents infinite loops from cycles
- **Bidirectional branching**: Tracks `isLeft` flag to apply correct PlantUML syntax
- **Root-level detection**: Special case for depth-1 left branches
- **Depth-driven asterisks**: Maps tree depth to PlantUML indentation level

#### **F. Export Component**

**Responsibility**: Generate file Blob and trigger browser download.

**Download Mechanism:**
```javascript
const blob = new Blob([puml], { type: 'text/plain' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = 'notebooklm_kusursuz_hiyerarsi.puml';
a.click();
URL.revokeObjectURL(a.href);
```

**Why This Approach:**
- **Blob creation**: Allows in-memory file generation without backend
- **URL.createObjectURL**: Creates downloadable reference without embedding base64
- **Cleanup**: `revokeObjectURL` prevents memory leaks
- **Filename encoding**: Turkish filename indicates current localization

### 3.2 Data Flow and State Management

**Node Object Structure:**
```javascript
{
    id: 0,                  // Array index (unique identifier)
    text: "Node Label",     // Sanitized text content
    level: 1,              // Hierarchy level (1-based from aria-level)
    tX: 150.5,             // Transform X coordinate
    tY: 200.0,             // Transform Y coordinate
    rightEdgeX: 180.5,     // Right edge position (for path matching)
    leftEdgeX: 120.5,      // Left edge position (for path matching)
    children: [],          // Array of child nodes (references)
    isRoot: true           // Indicator: level === 1
}
```

**Data Transformation Pipeline:**
```
DOM Elements (HTMLCollection)
        ↓
Array.from() + map()
        ↓
Raw Node Objects (with extracted coordinates)
        ↓
[Path Analysis: matching endpoints to nodes]
        ↓
Linked Nodes (parent-child references established)
        ↓
[Orphan Recovery: markVisited() + reattachment]
        ↓
Complete Tree (all nodes connected)
        ↓
[PlantUML Rendering: recursive traversal]
        ↓
PlantUML Text String
        ↓
[Download: Blob + URL + click]
        ↓
Downloaded .puml File
```

---

## 4. Cross-Cutting Concerns Implementation

### 4.1 Error Handling and Resilience

**Alert-Based User Feedback:**
```javascript
if (nodeElements.length === 0) {
    alert("Harita düğümleri bulunamadı. Lütfen haritanın ekranda açık olduğundan emin olun.");
    return;
}
```

**Resilience Strategies:**
- **Graceful defaults**: If DOM selectors fail, uses empty arrays or zero values
- **Fallback extraction**: Text extraction prefers `.node-name` but falls back to `aria-label`
- **Coordinate fallback**: If transform missing, uses default (0, 0)
- **Cycle prevention**: `visitedPuml` Set ensures infinite loops don't crash rendering

**No Exception Handling:**
- Userscripts don't support traditional try-catch (or it's deferred)
- Failures typically manifest as incomplete output rather than crashes
- Design assumes NotebookLM DOM structure is well-formed

### 4.2 DOM Stability and Change Detection

**Polling-Based Injection:**
```javascript
setInterval(addExportButton, 2000);
```

**Why Polling:**
- Tampermonkey scripts may reload when page navigates
- NotebookLM uses dynamic rendering; DOM nodes may be removed/re-created
- Periodic re-injection ensures button persists across page transitions

**Limitations:**
- 2-second interval is a heuristic (may miss rapid DOM changes)
- Creates duplicate work if button already exists (mitigated by idempotent check)

### 4.3 Text Sanitization

**Sanitization Function:**
```javascript
const text = (text || '')
    .replace(/[\[\]\*\+\_]/g, '')    // Remove markdown syntax
    .replace(/\s+/g, ' ')             // Normalize whitespace
    .trim();
```

**Why Sanitization:**
- PlantUML interprets `*`, `_`, `[]` as formatting directives
- NotebookLM nodes may contain these characters
- Sanitization prevents syntax errors in generated PlantUML output

**Trade-offs:**
- Removes semantic information (bold, italics, links)
- Improves PlantUML compatibility at the cost of content fidelity

### 4.4 Coordinate-Based Matching (Robustness)

**Edge Coordinate Strategy vs. Centerpoint:**

**Problem (v3.0 - Centerpoint):**
- Nodes have bounding boxes; centerpoint is fragile
- SVG paths endpoint may not align perfectly with calculated centers
- Small layout shifts cause mismatches

**Solution (v4.0 - Edge Coordinates):**
```javascript
// Use node edges (right, left) as matching targets
const rightEdgeX = circle ? (tX + cX) : (tX + rectX + rectW);
const leftEdgeX = tX + rectX;

// Match path endpoints to nearest edge
const dxS = Math.min(
    Math.abs(n.rightEdgeX - xStart),
    Math.abs(n.leftEdgeX - xStart)
);
```

**Why Edge-Matching is More Robust:**
- SVG paths typically connect at node edges, not centers
- Edges are well-defined by rect/circle geometry
- Hypot distance calculation handles paths in any direction
- Fallback to either edge prevents strict directional assumptions

---

## 5. Technology Stack and Dependencies

### 5.1 Core Technologies

| Technology | Version | Purpose | Status |
|---|---|---|---|
| **JavaScript (ES6+)** | Modern | Core language | Active |
| **Tampermonkey** | Latest | Browser script manager | Active |
| **SVG DOM API** | HTML5 | Element selection & attributes | Active |
| **Blob & URL API** | HTML5 | File generation & download | Active |
| **RegExp (match, replace)** | ES6 | Text parsing & sanitization | Active |
| **Array.from(), map(), filter()** | ES6 | Functional data transformation | Active |

### 5.2 Design Dependencies

- **No NPM packages**: Intentional to avoid build complexity
- **No frameworks**: Vanilla DOM manipulation (not React/Vue/Angular)
- **No build tools**: Direct script injection via Tampermonkey
- **No testing frameworks**: Manual testing in browser with real NotebookLM

### 5.3 External Service Dependencies

- **Google NotebookLM**: Target platform (DOM structure)
- **PlantUML**: Output format specification
- **Browser's SVG rendering**: Stable DOM structure

---

## 6. Architectural Decisions and Rationale

### 6.1 Single-File IIFE Architecture

**Decision:** All code in one file, wrapped in an Immediately Invoked Function Expression (IIFE).

**Rationale:**
- ✅ **Simplicity**: No build step, no module bundler, no package manager
- ✅ **Portability**: Single `.js` file copies easily to Tampermonkey
- ✅ **Isolation**: IIFE prevents global namespace pollution
- ✅ **Zero dependencies**: Self-contained, no external imports
- ❌ **Limited testability**: Functions not independently testable
- ❌ **Code organization**: No module structure as codebase grows

**When to Reconsider:**
- If extracted to multiple userscripts (then modularize)
- If backend-based extraction needed (then split into client/server)
- If test coverage required (then refactor into exported functions)

### 6.2 Coordinate-Based Parent-Child Matching (v4.0)

**Decision:** Use edge coordinates and Euclidean distance to match SVG paths to nodes.

**Alternatives Considered:**
1. **Aria-level only** (v1.0): Rely on aria-level hierarchy, ignore SVG paths
   - ❌ Doesn't match actual visual connections
   - ❌ Misses visual structure

2. **Centerpoint matching** (v3.0): Calculate node centers, match to path endpoints
   - ❌ Centers may not align with actual path endpoints
   - ❌ Fragile with layout variations

3. **Edge-coordinate matching** (v4.0): Use rect/circle edges as targets
   - ✅ Aligns with actual SVG rendering
   - ✅ Handles multi-directional paths
   - ✅ More robust to layout changes

**Implementation Cost:**
- Moderate complexity (multi-step coordinate extraction)
- Requires understanding SVG transforms and geometry
- Worth the robustness gain for reliability-critical feature

### 6.3 Orphan Node Recovery

**Decision:** Detect disconnected nodes and reattach to nearest parent.

**Rationale:**
- NotebookLM's DOM can be unstable during rendering
- SVG path extraction may miss some connections
- Level-aware recovery maintains tree integrity

**Recovery Algorithm:**
```
1. Mark all nodes reachable from root (DFS)
2. For each unreached node:
   a. Find candidates one level up
   b. Sort by Y-coordinate proximity
   c. Attach to nearest parent
```

**Design Trade-offs:**
- ✅ Recovers from rendering glitches
- ✅ Level-aware prevents invalid hierarchies
- ✅ Y-proximity is intuitive
- ❌ May create incorrect parent links if Y-coordinate misleading
- ❌ Assumes single root (fails with forest-like structures)

### 6.4 PlantUML Output Format

**Decision:** Generate PlantUML mindmap format (`@startmindmap` ... `@endmindmap`).

**Why PlantUML:**
- ✅ Widely used, well-documented format
- ✅ ASCII-based (human-readable, version-controllable)
- ✅ Large ecosystem of viewers and editors
- ✅ Can be converted to diagram images (PNG, SVG, etc.)
- ❌ Requires external tool to render (not in-browser)

**Alternative Output Formats Considered:**
- **JSON**: Machine-readable but less useful without viewer
- **Mermaid**: Browser-renderable but less feature-rich for mindmaps
- **Org-mode**: Good for Emacs but niche audience
- **Markdown**: Not hierarchical enough for deep trees

### 6.5 Client-Side Only (No Backend)

**Decision:** All processing in browser, no server component.

**Rationale:**
- ✅ Maximum privacy (no data sent to external servers)
- ✅ Works offline (no network latency)
- ✅ Easier distribution (single file)
- ❌ Limited to browser capabilities
- ❌ No persistent storage

**Previous Approach (Archived):**
- Early versions included `server.js` (Node.js backend)
- Deprecated because client-side was sufficient for core use case
- Demonstrates evolution toward minimal viable architecture

---

## 7. Implementation Patterns and Code Exemplars

### 7.1 DOM Extraction Pattern

**Exemplar: Robust multi-fallback text extraction**
```javascript
// Pattern: Try preferred source, fallback to alternative
const textEl = el.querySelector('.node-name');
const text = textEl ? textEl.textContent.trim() : el.getAttribute('aria-label');
```

**Applicability:**
- Use when DOM structure may vary
- Good for resilience to DOM changes
- Keep fallback chain short (2-3 options)

### 7.2 Coordinate Transformation Pattern

**Exemplar: Parse SVG transform matrix**
```javascript
// Pattern: Regex extraction from attribute string
const transform = el.getAttribute('transform') || "";
const m = transform.match(/translate\(([^, ]+)[, ]+([^)]+)\)/);
const tX = m ? parseFloat(m[1]) : 0;
const tY = m ? parseFloat(m[2]) : 0;
```

**Key Points:**
- SVG transforms are strings, not structured objects
- Regex handles variable spacing/formatting
- Default to 0 if parsing fails
- Cache regex match in variable `m`

### 7.3 Distance-Based Matching Pattern

**Exemplar: Find closest element using Euclidean distance**
```javascript
// Pattern: Dual-axis distance calculation
let minDist = Infinity;
let closest = null;

nodes.forEach(n => {
    const dy = Math.abs(n.tY - refY);
    const dx = Math.min(Math.abs(n.edge1 - refX), Math.abs(n.edge2 - refX));
    const dist = Math.hypot(dx, dy);
    
    if (dist < minDist) {
        minDist = dist;
        closest = n;
    }
});
```

**Why Hypot:**
- Combines X and Y distances fairly
- More accurate than Manhattan distance for continuous coordinates
- Handles multi-directional matching

### 7.4 Graph Traversal Pattern

**Exemplar: DFS traversal with cycle prevention**
```javascript
// Pattern: Track visited nodes to prevent infinite loops
const visited = new Set();

function traverse(node) {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    
    node.children.forEach(child => traverse(child));
}

traverse(root);
```

**Applicability:**
- Tree traversal
- Marking reachable nodes
- Cycle detection

### 7.5 Recursive Rendering Pattern

**Exemplar: Depth-based formatting with state tracking**
```javascript
// Pattern: Recursive rendering with metadata
function render(node, depth, metadata) {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    
    // Generate output based on depth
    const prefix = generatePrefix(depth, metadata);
    output += `${prefix}${node.text}\n`;
    
    // Update metadata for children
    node.children.forEach(child => {
        render(child, depth + 1, updateMetadata(metadata, child));
    });
}
```

**Key Points:**
- Depth parameter drives indentation/formatting
- Metadata allows context-aware rendering (left/right branches)
- Visited set prevents cycles
- Recursive calls pass updated context

### 7.6 Idempotent Injection Pattern

**Exemplar: Check existence before creating**
```javascript
// Pattern: Prevent duplicate creation with ID check
function addElement() {
    if (document.getElementById('my-id')) return;  // Already exists
    
    const el = document.createElement('div');
    el.id = 'my-id';
    // ... setup ...
    document.body.appendChild(el);
}

// Safe to call repeatedly
setInterval(addElement, 2000);
```

**Why Important:**
- Polling-based injection may trigger multiple times
- ID check is fast (O(1) with getElementById)
- Prevents memory leaks from duplicate elements

---

## 8. Extensibility and Evolution Patterns

### 8.1 Adding New Output Formats

**How to add JSON export:**
```javascript
// Step 1: Add new export function
function exportAsJSON() {
    function nodeToJSON(node) {
        return {
            text: node.text,
            level: node.level,
            children: node.children.map(child => nodeToJSON(child))
        };
    }
    return JSON.stringify(nodeToJSON(root), null, 2);
}

// Step 2: Extend download function
function download(format) {
    let content, filename;
    
    if (format === 'puml') {
        content = renderPlantUML(root);
        filename = 'export.puml';
    } else if (format === 'json') {
        content = exportAsJSON();
        filename = 'export.json';
    }
    
    const blob = new Blob([content], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
}

// Step 3: Add UI option for format selection
// (Requires adding dropdown or button to UI)
```

### 8.2 Handling DOM Structure Changes

**If NotebookLM changes SVG selectors:**

1. **Identify the change:** Use browser DevTools to find new selector
2. **Update selector constant:**
   ```javascript
   const NODE_SELECTOR = 'g.node[role="treeitem"]';  // Old
   const NODE_SELECTOR = 'div[data-node-id]';        // New
   ```
3. **Update coordinate extraction** if necessary
4. **Test with real NotebookLM mind maps**

**If aria-level is removed:**
```javascript
// Fallback: Use visual nesting (SVG parent nesting)
// Fallback: Count children count depth from root
// Fallback: Use transform Y-coordinate grouping
```

### 8.3 Performance Optimization Opportunities

**Current Bottlenecks:**
- `Array.from(nodeElements).map()` is O(n) but n typically < 100 nodes
- Distance calculation for path matching is O(paths × nodes²) but manageable
- PlantUML rendering is O(nodes) single traversal

**If Performance Becomes Issue:**
```javascript
// 1. Cache DOM queries
const nodeCache = {};
nodeElements.forEach(el => {
    nodeCache[el.id] = {
        rect: el.querySelector('rect'),
        text: el.querySelector('.node-name'),
        circle: el.querySelector('circle')
    };
});

// 2. Build spatial index for matching
const spatialIndex = {};
nodes.forEach(n => {
    const bucket = Math.floor(n.tX / 100);  // 100px grid cells
    if (!spatialIndex[bucket]) spatialIndex[bucket] = [];
    spatialIndex[bucket].push(n);
});

// 3. Query only nearby nodes for path matching
pathElements.forEach(path => {
    const startBucket = Math.floor(coords[0] / 100);
    const candidates = spatialIndex[startBucket] || [];
    // ... match only against candidates ...
});
```

### 8.4 Adding Configuration Options

**Current hardcoded values:**
```javascript
const POLLING_INTERVAL = 2000;  // Button re-injection interval
const BUTTON_Z_INDEX = 9999;    // Button stacking order
const BUTTON_COLOR = "#2e8b57";  // Green
const FILENAME = 'notebooklm_kusursuz_hiyerarsi.puml';  // Turkish name
```

**To make configurable:**
```javascript
const CONFIG = {
    polling: 2000,
    zIndex: 9999,
    buttonColor: "#2e8b57",
    filename: 'notebooklm_kusursuz_hiyerarsi.puml',
    // Add to localStorage to make persistent
};

// Use: `btn.style.zIndex = CONFIG.zIndex`
```

---

## 9. Testing Architecture

### 9.1 Current Testing Approach

**Manual Testing in Browser:**
1. Open NotebookLM in Firefox/Chrome
2. Create or open a mind map
3. Click the injected button
4. Verify PUML file downloads
5. Open PUML in PlantUML viewer
6. Check hierarchy matches visual display

**Limitations:**
- No automated regression tests
- Requires manual re-testing per change
- Relies on NotebookLM instance availability

### 9.2 Proposed Test Strategy

**Unit Tests (would require refactoring):**
```javascript
// Currently not testable because functions are in IIFE
// Refactor to export functions for testing

function testSanitizeText() {
    assert.equal(sanitizeText("Hello [*world*]"), "Hello world");
    assert.equal(sanitizeText("  multiple   spaces  "), "multiple spaces");
}

function testDistanceCalculation() {
    const dist = distance({x: 0, y: 0}, {x: 3, y: 4});
    assert.equal(dist, 5);  // 3-4-5 triangle
}
```

**Integration Tests:**
```javascript
// Load sample HTML (data/inner.html), run extraction, verify output
const sampleDOM = /* load inner.html */;
const result = extractHierarchy(sampleDOM);
assert(result.includes("@startmindmap"));
assert(result.includes("@endmindmap"));
```

**End-to-End Tests:**
```javascript
// Would require headless browser (Playwright, Puppeteer)
// 1. Navigate to NotebookLM
// 2. Inject userscript
// 3. Create test mind map
// 4. Click export button
// 5. Verify downloaded file
```

### 9.3 Test Blind Spots

- **Coordinate accuracy**: Hard to test without rendering actual SVG
- **DOM selector stability**: Breaks if NotebookLM changes structure
- **Orphan recovery edge cases**: Requires pathological DOM states
- **PlantUML syntax correctness**: Requires external validation tool

---

## 10. Deployment and Distribution

### 10.1 Current Distribution

**Method:** Tampermonkey userscript
1. User installs Tampermonkey extension
2. User imports script into Tampermonkey UI
3. Script auto-injects on `notebooklm.google.com/*` pages

**Advantages:**
- No server needed
- Works on any NotebookLM account
- User has full control (can modify locally)

**Limitations:**
- Requires Tampermonkey (not all browsers support)
- Manual installation per user
- No update mechanism (user must manually re-import)

### 10.2 Version Management

**Current:** Version 4.0 in metadata header
```javascript
// @version      4.0
```

**Versioning Strategy:**
- Semantic versioning (MAJOR.MINOR.PATCH)
- v4.0: Coordinate-based matching (current)
- v3.0: Centerpoint matching (archived)
- v2.0: ???
- v1.0: ???

**Update Process:**
- Users manually update via Tampermonkey UI
- No auto-update mechanism

---

## 11. Known Limitations and Future Considerations

### 11.1 Architectural Limitations

| Limitation | Impact | Mitigation |
|---|---|---|
| **Single IIFE scope** | No modular testing, code organization limited | Refactor to module exports if codebase grows |
| **Client-side only** | Can't handle very large mind maps (browser memory) | Consider hybrid approach with streaming |
| **DOM selector fragility** | Breaks if NotebookLM changes SVG structure | Monitor NotebookLM updates, maintain selector fallbacks |
| **Coordinate-based matching** | Sensitive to layout shifts during rendering | Add timing delays, retry logic, or visual debugging |
| **Turkish hardcoding** | Filename and button text in Turkish | Detect locale, provide i18n |
| **No error logging** | Failures are silent | Add console logging, error reporting option |

### 11.2 Design Trade-offs Made

| Trade-off | Choice | Reason |
|---|---|---|
| **Complexity vs. Reliability** | Extra complexity for orphan recovery | Reliability critical for automation tool |
| **Features vs. Simplicity** | Single output format (PlantUML) | Scope management; YAGNI principle |
| **Testing vs. Speed** | No automated tests | Speed to MVP; manual testing sufficient for single-file project |
| **Configuration vs. Hardcoding** | Hardcoded values | Simpler for userscript; most users don't need customization |

### 11.3 Future Evolution Paths

**Path A: Feature Expansion**
- Add multiple output formats (JSON, Markdown, etc.)
- Add styling/customization options
- Add search/filter on exported hierarchy

**Path B: Platform Expansion**
- Support other mind map tools (MindMeister, XMind, etc.)
- Create desktop app version
- Create API for programmatic access

**Path C: Architectural Modernization**
- Migrate to TypeScript for type safety
- Add test suite (Jest, Mocha)
- Split into modules with bundler
- Add CI/CD pipeline

---

## 12. Architecture Governance and Consistency

### 12.1 Code Review Checklist

When proposing changes:

- [ ] **DOM Selector Stability**: Are selectors overly specific? Will they break with minor DOM changes?
- [ ] **Coordinate Extraction**: If adding new coordinate parsing, use same pattern (translate regex)?
- [ ] **Text Sanitization**: Does new text content go through sanitize function?
- [ ] **Cycle Prevention**: Do new loops use visited Set?
- [ ] **File Scope**: Keep all code in IIFE (no new globals)?
- [ ] **Error Handling**: Graceful defaults for missing DOM elements?
- [ ] **Performance**: Any O(n²) loops that could be optimized?
- [ ] **PlantUML Validity**: Does output validate in PlantUML viewer?

### 12.2 Architectural Consistency Rules

**Must Follow:**
1. Keep entire codebase in single IIFE
2. All DOM queries return HTMLCollection → convert with Array.from()
3. All node text goes through sanitize function
4. All tree traversals use visited Set
5. No external dependencies (NPM packages)
6. Use PlantUML mindmap format only

**Should Follow:**
- Extract functions for > 30 lines
- Use descriptive variable names (avoid `n`, `x`, `y`)
- Add comments for non-obvious coordinate logic
- Test manually in real NotebookLM before committing

**Can Consider:**
- Performance optimizations if needed
- New output formats
- Configuration options

---

## 13. Development Workflow and Onboarding

### 13.1 Setting Up Development Environment

1. **Install Tampermonkey:**
   - Chrome/Firefox extension store
   - https://www.tampermonkey.net/

2. **Create Tampermonkey script:**
   - Click Tampermonkey icon → Dashboard
   - Create new script
   - Paste content of `src/mind-map-extractor.js`
   - Save

3. **Test Environment:**
   - Open https://notebooklm.google.com
   - Create test mind map or open existing one
   - Should see green button in bottom-right
   - Click button → downloads `.puml` file

4. **Edit and Reload:**
   - Edit script in Tampermonkey editor
   - Click "Save"
   - Reload NotebookLM page
   - Button re-injects with new code

### 13.2 Common Development Tasks

**Task: Add new configuration option**
1. Define new CONFIG value at top
2. Update button styling or behavior to use CONFIG
3. Test in NotebookLM
4. Document in AGENTS.md

**Task: Fix DOM selector breakage**
1. Use Chrome DevTools on NotebookLM to find new selector
2. Update selector string in code
3. Test extraction still works
4. Add fallback selector for robustness

**Task: Improve coordinate matching accuracy**
1. Add `console.log()` to log matched nodes and distances
2. Export test mind map, inspect console output
3. Adjust distance calculation or edge matching logic
4. Re-test with multiple mind map layouts

**Task: Add error reporting**
1. Create debug flag: `const DEBUG = false;`
2. Add conditional logging: `if (DEBUG) console.log(...)`
3. Or add UI overlay to display error messages

---

## 14. Blueprint Maintenance and Updates

### 14.1 When to Update This Blueprint

| Scenario | Action |
|---|---|
| Adding new functional component | Update Section 3.1 with component description |
| Changing major algorithm | Update Section 3.2 Data Flow and Section 6 Decisions |
| Adding new output format | Update Section 8.1 Extensibility |
| Fixing critical bug | Update Section 11.1 Limitations |
| Refactoring architecture | Major overhaul: rewrite entire blueprint |

### 14.2 Synchronization with Code

**This blueprint is authoritative** for architecture decisions and design rationale.  
**The actual code** (`src/mind-map-extractor.js`) is authoritative for implementation details.

When they diverge:
- If code changed and blueprint didn't: Update blueprint first before committing
- If blueprint shows planned feature not in code: Clarify in code comments
- If unclear: Ask in PR review: "Does this match intended architecture?"

### 14.3 Version History

| Version | Date | Key Changes |
|---|---|---|
| 4.0 | Current | Edge-coordinate matching, orphan recovery, PlantUML output |
| 3.0 | Archived | Centerpoint-based matching |
| 2.0 | Archived | Earlier iteration with server component |
| 1.0 | Archived | Initial version with aria-level only |

---

## 15. Conclusion

The NotebookLM Mind Map Extractor exemplifies a **focused, single-purpose tool** with **pragmatic design choices**:

- **Zero dependencies** for distribution simplicity
- **Procedural architecture** for directness and debuggability
- **Robust coordinate matching** for reliability in real-world DOM variance
- **Orphan recovery** for graceful degradation
- **Client-side only** for privacy and offline use

The IIFE encapsulation and functional decomposition provide a good foundation for **a growing codebase up to 500-1000 lines**. If significantly larger, consider:
- Module bundler (Webpack/esbuild)
- TypeScript for type safety
- Test framework for regression protection
- Separate backend for heavy lifting

**This blueprint captures the current architectural vision and serves as a guide for consistent evolution.**

---

## Appendix A: PlantUML Mindmap Syntax Reference

```plaintext
@startmindmap
skinparam shadowing false
* Root Node
** Right Branch 1
*** Level 3 Node
** Right Branch 2
**_ Left Branch
*** Left Child
@endmindmap
```

**Rules:**
- `*` = level 1 (root)
- `**` = level 2 (right)
- `**_` = level 2 (left)
- `***` = level 3
- Each level adds one asterisk

---

## Appendix B: SVG DOM Structure Reference

**NotebookLM SVG Node Structure:**
```html
<g class="node" role="treeitem" aria-level="1" transform="translate(100, 200)">
    <rect x="0" y="0" width="150" height="40" />
    <circle cx="165" cy="20" r="10" transform="translate(0, 0)" />
    <text class="node-name">Node Label</text>
    <!-- other elements -->
</g>
```

**SVG Path Structure (connections):**
```html
<path class="link" d="M 100 200 L 300 400 L 350 450" />
```

**Key Attributes:**
- `g.node[role="treeitem"]`: Identifies node elements
- `transform="translate(x, y)"`: Node position
- `rect x, width`: Bounding box for edge calculation
- `circle`: Visual indicator (magnify/add button)
- `path.link d`: SVG path coordinates for connections

---

**Generated:** April 25, 2026  
**Last Updated:** April 25, 2026  
**Maintainer:** NotebookLM Mind Map Extractor Team  
**Status:** Current - Describes v4.0 accurately
