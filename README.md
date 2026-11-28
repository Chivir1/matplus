# MaT+ — Math Studio

MaT+ is a responsive, red-and-black browser math workspace. Its calculator now takes inspiration from the Casio **fx-991EX ClassWiz** layout and modes, while retaining MaT+'s own theme, slide-out navigation, graphs, and other tools. This is an **initial prototype**, not an official Casio product or a complete device emulation.

## Run it

Requires Node.js 20.19 or newer in the 20.x line, or Node.js 22.12 or newer, and npm.

```bash
npm install
npm run dev
```

Open the local address printed by Vite. Run `npm test` for the mathematical core, storage, and standalone-build tests. `npm run build` creates a production build; `npm run preview` serves it. The build uses relative asset paths so `dist` can be hosted under a repository subpath.

To create a self-contained interactive HTML preview with fonts and code embedded, run `npm run build:standalone`. The resulting `MaT-plus-interactive-preview.html` opens in a browser without a server or network. In restrictive embedded viewers, browser storage and clipboard access may be unavailable; history then lasts only for the open session. A standalone file's storage is separate from a deployed website's storage.

## Calculator guide

The **MENU** key opens the 12 calculation modes. The top-left hamburger opens the existing MaT+ graph, shape, solver, converter, library, and challenge tools. Press **SHIFT** or **ALPHA** followed by a labelled key for its secondary function. **DEG/RAD** controls trigonometry, **=** or Enter saves a calculation to history and `Ans`, and the arrow controls edit the cursor or replay history. The display is linear input, not a full Natural Textbook Display.

- Enter fractions with `a⁄b` or `/`. **S⇔D** toggles between decimal and an exact fraction for expressions made solely of rational numbers and arithmetic, including small integer powers. It does not produce exact surds, π, variables, functions, or complex results. Percent addition/subtraction follows math.js's percentage-increase/decrease interpretation, e.g. `2+50%` is `3`.
- **SHIFT + ×10ˣ** inserts π; **ALPHA + ×10ˣ** inserts Euler's e. The ×10ˣ key without a modifier enters scientific notation, e.g. `1e-3`.
- **STO** stores the current result in a variable; SHIFT + STO recalls a variable. **CALC** opens the variable editor. **M+** and SHIFT + M+ add/subtract the current result from memory M. Variables begin at zero.
- **OPTN** includes additional functions and tools. ∫, SHIFT + ∫ (derivative), Σ, and SHIFT + CALC (solve) open bounded numerical tools. Their outputs are approximations; numerical solving finds at most one root near the initial guess and may not converge.

### Major modes: first working subsets

| Mode | Available now | Important limits |
|---|---|---|
| Calculate | Scientific expressions, trigonometry, powers, rational display, variables, memory, numerical tools | Linear display; not all physical key functions or exact surds. |
| Complex | Complex expressions and `i`, conjugate, real/imaginary part, argument | Uses the same expression engine as Calculate; no full polar/rectangular UI. |
| Base-N | Binary, octal, decimal, hexadecimal; +, −, ×, integer ÷, AND, OR, XOR | Signed arbitrary-precision integers with bounded input; bitwise operations use unbounded two's complement rather than the calculator's fixed-width representation. |
| Matrix | Addition, subtraction, multiplication, determinant, inverse, transpose | Square 2×2 through 4×4 only; floating-point. |
| Vector | Add, subtract, dot, 3D cross, magnitude, angle | 2D or 3D; floating-point. |
| Statistics | One-variable summary and linear regression | Additional regression models are not yet included. |
| Distribution | Normal density/cumulative/inverse, binomial and Poisson probability/cumulative | Numerical approximations with bounded parameters; discrete cumulative means P(X ≤ x). |
| Spreadsheet | A1:E10, numbers, `=A1+B1`, `SUM(A1:B2)`, `MEAN(A1:B2)` and supported arithmetic/functions | Small prototype, not the calculator's full spreadsheet; empty references count as zero; circular references show an error. Scroll the grid horizontally on narrow screens. |
| Table | Sample `f(x)` and optional `g(x)` over a range | Up to 100 rows; undefined values appear as `—`. |
| Equation / function | Linear and quadratic equations in x; 2–4 variable linear systems | Cubic/quartic and general symbolic solving remain for later. |
| Inequality | Linear and quadratic inequalities in x | Real solution intervals only; endpoints are rounded for display. |
| Ratio | Solve `A:B=C:X` or `A:B=X:D` | Floating-point; ratio denominators must be nonzero. |

These modes are **working subsets for an initial phase**, not a promise of full fx-991EX feature or keystroke parity. Later phases should expand the natural display and editing workflow, exact/symbolic results, higher-degree equations and inequalities, matrices and statistics, spreadsheet functions/capacity, and independent numerical and accessibility testing.

## Other MaT+ tools

- Up to two explicit 2D functions `y = f(x)` with pan and zoom, plus one explicit 3D surface `z = f(x,y)` with rotation and zoom. Graph trig uses **radians**.
- A shape studio for circles, rectangles, right triangles, spheres, cuboids, cylinders, and cones, with dimensions, units, measurements, and 2D sketches or 3D models.
- A separate linear/quadratic equation solver with complex roots, a brief explanation, and a graph handoff.
- Conversions for length, area, volume, mass, temperature, time, speed, angle, and pressure.
- A searchable, favoritable formula library, local calculation history, curated examples, and a small challenge carousel.

## Browser data and limitations

History, variables, mode inputs, settings, graph expressions, and favorites are stored only in the **current browser**, not synchronized. At the same browser origin (same protocol, domain, and port) as an earlier version, MaT+ reads prior local history, saved formulas, and settings and copies them to the current keys without deleting the originals. Different domains, ports, browsers, files, and devices have separate storage. If storage is blocked, state lasts only for the current session.

Graphing does not yet support arbitrary implicit equations, parametric curves, polar graphs, or multiple 3D surfaces. The shape studio uses presets rather than freehand or constrained drawing. A 3D-capable browser with WebGL is required for interactive 3D views. There is no account, cross-device sync, public deployment, project sharing, or installable offline app yet. Floating-point results have finite precision and may be rounded; check important work independently. The prototype is not verified for safety-critical, financial, medical, or engineering decisions.

See [ROADMAP.md](ROADMAP.md) for phases and the broader 30-step plan.

## Implementation and references

React + Vite; math.js for restricted mathematical expressions; Canvas for 2D plots; Three.js for interactive 3D; Lucide icons. Fonts are bundled locally. The 3D renderer is lazy-loaded.

Functional references include the [official fx-991EX user guide](https://www.casio.com/content/dam/casio/global/support/manuals/calculators/pdf/004-en/f/fx-570_991EX_EN.pdf) and [quick-start guide](https://www.casio.com/content/dam/casio/local/us/cpd/pdf/Casio-fx-991EX-QSG.pdf), plus [CalcES](https://mathda.com/calculator/). The previous black, serif-key layout was inspired by the screenshot in the project brief. MaT+ implements only the prototype scope listed above.
