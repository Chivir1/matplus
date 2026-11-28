# MaT+: the 30-step build plan

**Status:** A working first prototype covers the foundation milestones in steps 1–19. The fx-991EX-inspired phase adds an initial working subset of each major calculator mode; steps 22–24 are therefore partly underway. “Built” or “partial” means a bounded prototype, not full calculator parity or production readiness. The steps are not equally sized.

| # | Step | Status | Scope |
|---:|---|---|---|
| 1 | Define the vision and research | Built (prototype) | Learn from CalcES features without copying its interface. |
| 2 | Create an original visual language | Built (prototype) | Give MaT+ its own royal-red OLED calculator identity. |
| 3 | Build a responsive app shell | Built (prototype) | Make the calculator home and slide-out menu adapt to phones, tablets and computers. |
| 4 | Connect the math engine | Built (prototype) | Evaluate supported typed expressions and show live results. |
| 5 | Create a scientific keypad | Built (prototype) | Add numbers, operators, roots, powers and SHIFT/ALPHA function layers. |
| 6 | Add angle modes and inverse trig | Built (prototype) | Switch degrees/radians and expose inverse functions. |
| 7 | Save recent calculations | Built (prototype) | Keep local history and make the last answer reusable. |
| 8 | Draw 2D function graphs | Built (prototype) | Plot two independently editable explicit y = f(x) functions. |
| 9 | Make 2D graphs interactive | Built (prototype) | Pan, zoom and reset the coordinate plane. |
| 10 | Plot 3D surfaces | Built (prototype) | Visualize and rotate explicit z = f(x, y) functions. |
| 11 | Start a shape library | Built (prototype) | Offer circles, rectangles, right triangles and four solids. |
| 12 | Enter real dimensions | Built (prototype) | Edit measurements and convert their shared unit. |
| 13 | Calculate shape properties | Built (prototype) | Show areas, volumes, perimeters and related formulas. |
| 14 | Sketch the preset shapes | Built (prototype) | Display 2D diagrams and interactive 3D models. |
| 15 | Convert common units | Built (prototype) | Cover nine measurement families, including temperature. |
| 16 | Solve basic algebra | Built (prototype) | Solve linear and quadratic equations in x, including complex roots. |
| 17 | Build a formula library | Built (prototype) | Search and save useful formulas, with examples to try. |
| 18 | Connect the tools and add challenges | Built (prototype) | Send examples between tools and explore short challenges. |
| 19 | Test the foundations | Built (prototype) | Verify core calculations and check desktop/mobile flows. |
| 20 | Expand 2D graph types | Next | Add implicit equations, parametric curves and polar graphs. |
| 21 | Deepen 3D graphing | Next | Add multiple surfaces, configurable ranges and cross-sections. |
| 22 | Grow the equation solver | Partial | Calculator modes now include linear systems and linear/quadratic inequalities; higher-degree equations remain. |
| 23 | Add symbolic and exact maths | Partial | Exact rational display for rational-only arithmetic; surds and general symbolic simplification remain. |
| 24 | Add advanced mathematics | Partial | Initial numerical calculus, matrices, vectors, statistics and distributions; broaden and verify. |
| 25 | Create richer geometry | Next | Add more solids, freeform sketches and dimensional constraints. |
| 26 | Make math move | Next | Add parameter sliders, animation and a graph-art playground. |
| 27 | Build a learning companion | Next | Offer verifiable worked steps, contextual hints and more challenges. |
| 28 | Save across devices | Next | Add optional accounts and privacy-conscious cloud sync. |
| 29 | Share and take work offline | Next | Add project links, exports and offline installation. |
| 30 | Polish and launch | Next | Audit accessibility and security, broaden testing, optimize and deploy. |

## fx-991EX-inspired calculator phases

1. **Initial phase — built as working subsets:** a red-and-black ClassWiz-inspired keypad with SHIFT/ALPHA, mode selector, memory and rational display; initial Calculate, Complex, Base-N, Matrix, Vector, Statistics, Distribution, Spreadsheet, Table, Equation, Inequality, and Ratio modes. The limits for each are documented in [README.md](README.md).
2. **Next phase — deeper device-like workflows:** improve natural textbook-style entry and editing; expand exact output, complex/polar operations, matrix/vector operations, regression models, distributions, and spreadsheet capacity and formulas. Add higher-degree equation and inequality support where reliable.
3. **Further phase — verification and polish:** expand numerical and browser coverage, perform independent accessibility and security reviews, document differences from the physical calculator, and improve performance and data/export workflows.

These are development directions, not claims of full feature or keystroke compatibility with the fx-991EX.

## Ideas to make MaT+ more engaging

- **Graph playground:** parameter sliders and optional animation to watch a curve or surface change in real time.
- **Curiosity quests:** short, optional challenges that connect a formula, an answer, and its visual shape. No mandatory streaks.
- **Graph art gallery:** curated prompts, a way to save a creation, and exportable images or shareable links.
- **Show me why:** reliable, verifiable worked steps for supported equations, with links to the relevant formula.
- **3D discovery:** slice a solid or surface, show cross-sections, and toggle dimension overlays.
- **Personal notebook:** pin formulas and add notes to a saved calculation or project, then sync across devices when accounts exist.
- **A formula in context:** a daily or topic-based example that shows when a formula is useful, not just what it is.
- **Accessible themes and learning modes:** keyboard-first controls, higher-contrast themes, and a distraction-free mode.

These are proposals, not claims that the features already exist. The prototype already includes three optional challenges, example buttons, saved formulas, and links between tools.
