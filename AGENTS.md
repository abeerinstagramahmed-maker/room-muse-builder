# Architecture rules
- Keep Studio camera presets and cutaway calculations in a shared pure module; this makes framing and visibility independently testable.
- Keep workspace view controls out of saved scene data; camera and drawer choices are navigation state, not room content.
- Use actual Studio renders for template thumbnails; previews must reflect the room shells users receive.- Keep room-shape rules (L-shaped cut-out, floor area, placement clamping) in a shared pure module; 3D, drag-drop and exports must agree on the same footprint.
- Keep furniture placement helpers (wall alignment, neighbor snapping) in a shared pure module; panel buttons and drag handlers must produce identical results.
- Keep wall-face magnetism and tabletop support placement in shared pure helpers so drag, transform, and saved-scene behavior agree.
- Keep layout audit, budget and lookbook math in pure modules (clearanceAudit, budget, lookbook); the 3D markers, panel and toolbar badge must agree on the same issues.
