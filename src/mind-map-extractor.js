// ==UserScript==
// @name         NotebookLM to PlantUML - Accurate Hierarchical Export
// @namespace    http://tampermonkey.net/
// @version      4.0
// @description  Extracts NotebookLM mind maps and converts them to PlantUML format with accurate hierarchy detection
// @author       NotebookLM Mind Map Extractor Contributors
// @match        https://notebooklm.google.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    function addExportButton() {
        if (document.getElementById('export-puml-btn')) return;
        const btn = document.createElement('button');
        btn.id = 'export-puml-btn';
        btn.textContent = '🌿 Export PUML';
        btn.style.cssText = 'position:fixed;bottom:30px;right:30px;z-index:9999;padding:12px 20px;background-color:#2e8b57;color:white;border:none;border-radius:8px;cursor:pointer;font-weight:bold;font-family:sans-serif;box-shadow:0 4px 6px rgba(0,0,0,0.2); transition: 0.3s;';
        btn.onmouseover = () => { btn.style.backgroundColor = "#246e45"; };
        btn.onmouseout = () => { btn.style.backgroundColor = "#2e8b57"; };
        btn.onclick = extractHierarchy;
        document.body.appendChild(btn);
    }

    function extractHierarchy() {
        const nodeElements = document.querySelectorAll('g.node[role="treeitem"]');
        const pathElements = document.querySelectorAll('path.link');

        if (nodeElements.length === 0) {
            alert("No mind map nodes found. Please ensure the mind map is fully loaded on screen.");
            return;
        }

        // Phase 1: Extract node coordinates (edges) from DOM
        const nodes = Array.from(nodeElements).map((el, index) => {
            const rect = el.querySelector('rect');
            const rectX = rect ? parseFloat(rect.getAttribute('x') || '0') : 0;
            const rectW = rect ? parseFloat(rect.getAttribute('width') || '0') : 0;

            const textEl = el.querySelector('.node-name');
            const text = textEl ? textEl.textContent.trim() : el.getAttribute('aria-label');
            const level = parseInt(el.getAttribute('aria-level')) || 1;
            
            // Parse X and Y transform (translate) coordinates
            const transform = el.getAttribute('transform') || "";
            const m = transform.match(/translate\(([^, ]+)[, ]+([^)]+)\)/);
            const tX = m ? parseFloat(m[1]) : 0;
            const tY = m ? parseFloat(m[2]) : 0;
            
            // Get position of magnify/add button circle (right edge reference)
            const circle = el.querySelector('circle');
            const cm = circle ? (circle.getAttribute('transform') || '').match(/translate\(([^, ]+)[, ]+([^)]+)\)/) : null;
            const cX = cm ? parseFloat(cm[1]) : 0;

            // Calculate left and right edge coordinates for path endpoint matching
            const rightEdgeX = circle ? (tX + cX) : (tX + rectX + rectW);
            const leftEdgeX = tX + rectX; 

            return {
                id: index,
                text: (text || '').replace(/[\[\]\*\+\_]/g, '').replace(/\s+/g, ' ').trim(),
                level: level,
                tX: tX,
                tY: tY,
                rightEdgeX: rightEdgeX,
                leftEdgeX: leftEdgeX,
                children: [],
                isRoot: level === 1
            };
        });

        // Phase 2: Build parent-child relationships from SVG path elements
        pathElements.forEach(path => {
            const d = path.getAttribute('d');
            // Extract all numeric coordinates from SVG path d attribute
            const coords = d.match(/[-+]?[0-9]*\.?[0-9]+/g)?.map(Number);
            if (coords && coords.length >= 4) {
                const xStart = coords[0];
                const yStart = coords[1];
                const xEnd = coords[coords.length - 2];
                const yEnd = coords[coords.length - 1];

                let source = null, target = null;
                let minDistS = Infinity, minDistT = Infinity;

                nodes.forEach(n => {
                    // Match path start to closest node edge (parent)
                    const dyS = Math.abs(n.tY - yStart);
                    const dxS = Math.min(Math.abs(n.rightEdgeX - xStart), Math.abs(n.leftEdgeX - xStart));
                    const distS = Math.hypot(dxS, dyS);

                    // Match path end to closest node edge (child)
                    const dyT = Math.abs(n.tY - yEnd);
                    const dxT = Math.min(Math.abs(n.rightEdgeX - xEnd), Math.abs(n.leftEdgeX - xEnd));
                    const distT = Math.hypot(dxT, dyT);

                    if (distS < minDistS) { minDistS = distS; source = n; }
                    if (distT < minDistT) { minDistT = distT; target = n; }
                });

                if (source && target && source !== target) {
                    if (source.level < target.level) {
                        if (!source.children.includes(target)) source.children.push(target);
                    } else if (target.level < source.level) {
                        if (!target.children.includes(source)) target.children.push(source);
                    }
                }
            }
        });

        const root = nodes.find(n => n.isRoot) || nodes[0];

        // Phase 3: Recover orphaned nodes (disconnected branches)
        const visitedInTree = new Set();
        function markVisited(node) {
            if (visitedInTree.has(node.id)) return;
            visitedInTree.add(node.id);
            node.children.forEach(child => markVisited(child));
        }
        markVisited(root);

        nodes.forEach(orphan => {
            if (!visitedInTree.has(orphan.id)) {
                // Find parent candidates one level up
                const potentialParents = nodes.filter(n => n.level === orphan.level - 1);
                if (potentialParents.length > 0) {
                    // Attach to nearest parent by Y coordinate
                    potentialParents.sort((a, b) => Math.abs(a.tY - orphan.tY) - Math.abs(b.tY - orphan.tY));
                    potentialParents[0].children.push(orphan);
                    markVisited(orphan);
                }
            }
        });

        // Phase 4: Generate PlantUML hierarchy output
        let puml = "@startmindmap\n";
        puml += "skinparam shadowing false\n";
        const visitedPuml = new Set();

        function render(node, depth, isLeft) {
            if (visitedPuml.has(node.id)) return;
            visitedPuml.add(node.id);

            let stars = "*".repeat(depth + 1);
            // PlantUML notation for left branches at depth 1
            if (depth === 1 && isLeft) stars = "**_";

            puml += `${stars} ${node.text}\n`;
            
            node.children.forEach(child => {
                // Determine if child is on left branch (x coordinate less than parent)
                const childIsLeft = depth === 0 ? (child.tX < node.tX) : isLeft;
                render(child, depth + 1, childIsLeft);
            });
        }

        render(root, 0, false);
        puml += "@endmindmap\n";

        // Phase 5: Trigger download to user's device
        const blob = new Blob([puml], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'notebooklm_mindmap.puml';
        a.click();
        URL.revokeObjectURL(a.href);
    }

    setInterval(addExportButton, 2000);
})();