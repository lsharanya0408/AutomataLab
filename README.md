# AutomataLab — Expanded Edition

An offline, browser-based educational simulator for deterministic and nondeterministic finite automata, epsilon-NFAs, pushdown automata, and Turing machines. No framework, server, package installation, or database is required.

## Run on Windows
1. Extract `AutomataLab-Expanded.zip`.
2. Open the extracted folder and double-click `index.html` (Chrome or Edge recommended).
3. Choose a preset, edit the machine if desired, and click **Run simulation**.
4. Use Previous / Next to inspect the trace.

## Models and conventions

### DFA and NFA
Transition format: `from input to` (one transition per line). DFA requires exactly one destination for every state/input-symbol pair. NFA allows multiple destinations. NFA also supports epsilon transitions written `ε`; epsilon closure is computed at the start and after each consumed input symbol. Input alphabet symbols are single characters.

### NFA → DFA conversion
Select NFA and click **Convert ε-NFA to DFA**. The simulator applies subset construction, including epsilon-closure, and replaces the editor contents with an equivalent DFA. The subset mapping is shown in the status message. An empty subset becomes a normal dead DFA state when reached.

### NPDA and DPDA
Transition format: `from input stackTop to pushString`.
- `ε` as input means consume no input.
- `ε` as push string means push nothing (pop the current top).
- Stack strings are written top-first. For example, `AZ` pushes A above Z.
- The initial stack contains the single symbol in **Initial stack symbol**.
- Acceptance is by entering an accepting state after consuming the entire input. Empty-stack-only acceptance is not implemented.
- NPDA explores configurations breadth-first and deduplicates repeated configurations. A 5,000-configuration safety limit prevents unbounded epsilon loops; reaching it is inconclusive.
- DPDA checks deterministic transition conflicts, including epsilon/input conflicts for the same state and stack top.

### Turing machine
Transition format: `from read to write move`, where move is `L`, `R`, or `S` (stay). `_` is the blank symbol by default. The tape is represented sparsely so the head can move beyond the input in either direction. The machine accepts by entering an accepting state; a missing transition halts and rejects. A configurable step limit (maximum 5,000) prevents unbounded runs. Reaching the limit is inconclusive, not a proof of rejection.

## Included presets
- Even number of 1s (DFA)
- Contains 01 (epsilon-NFA)
- Contains 01 (NPDA demonstration)
- Balanced parentheses with `$` end marker (DPDA)
- Unary increment (Turing machine)

## Tests
Install Node.js, open PowerShell in this folder, and run:

```powershell
node test.cjs
```

Expected output: `AutomataLab expanded checks passed.`

## Known limitations
This is a teaching simulator, not a formal verification tool. PDA acceptance is final-state-only, not empty-stack acceptance. NPDA exploration is bounded. Turing-machine runs are bounded and display a compact tape window. The editor is text-based; there is no graphical state-diagram editor, multi-tape TM, PDA grammar conversion, or TM nondeterminism.

## Suggested explanation for a project demo
Explain the representation before demonstrating: finite automata use a set of active states; epsilon closure follows transitions without consuming input; subset construction makes each DFA state represent a set of NFA states; PDA configurations include state, input position, and stack; Turing-machine configurations include state, tape, and head position. Be prepared to explain the safety limits and the acceptance conventions honestly.
